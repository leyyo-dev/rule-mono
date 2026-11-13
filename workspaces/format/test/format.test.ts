import { describe, expect, it, vi } from 'vitest';
import {
  DeveloperError,
  Field,
  fieldsOf,
  packageGuard,
  parseInput,
  registry,
  scopeNodeOf,
  ValidationError,
} from '@leyyo/core';
import {
  Escape,
  IsAlpha,
  IsAlphanumeric,
  IsAscii,
  IsBase32,
  IsBase58,
  IsBase64,
  IsBic,
  IsByteLength,
  IsCountry,
  IsCurrency,
  IsDataUri,
  IsDecimal,
  IsDigits,
  IsFqdn,
  IsHash,
  IsHexadecimal,
  IsHexColor,
  IsImei,
  IsIsrc,
  IsIssn,
  IsLatitude,
  IsLatLong,
  IsLocale,
  IsLongitude,
  IsLowercase,
  IsMacAddress,
  IsMimeType,
  IsMongoId,
  IsMultibyte,
  IsPassportNumber,
  IsRgbColor,
  IsSemVer,
  IsUppercase,
  StripLow,
  Unescape,
  validator,
} from '@leyyo/rule-format';
import * as rules from '@leyyo/rule-format';
import en from '../src/assets/i18n/en.json' with { type: 'json' };

type FieldDecorator = (value: undefined, context: ClassFieldDecoratorContext) => void;

/** Runs one rule on one value through the input pipeline of leyyo/core. */
function parse(rule: FieldDecorator, value: unknown): unknown {
  class Probe {
    @Field('unknown') @rule value: unknown;
  }
  return parseInput<Probe>({ value }, Probe).value;
}

/** The message of the violation of one validator, `undefined` when the value passes. */
function run(rule: FieldDecorator, value: unknown): string | undefined {
  try {
    parse(rule, value);
    return undefined;
  } catch (e) {
    if (e instanceof ValidationError) {
      return e.items[0]?.message;
    }
    throw e;
  }
}

/** The values among `values` that the validator lets through. */
function passing(rule: FieldDecorator, values: readonly unknown[]): unknown[] {
  return values.filter((v) => run(rule, v) === undefined);
}

/** The `json-schema` part the only validator of a field of `type` gives. */
function part(rule: FieldDecorator, type: string): Readonly<Record<string, unknown>> | undefined {
  class Probe {
    @Field(type) @rule value: unknown;
  }
  const [field] = fieldsOf(Probe);
  const only = field?.validators[0];
  const node =
    field === undefined || only === undefined ? undefined : scopeNodeOf(field.node, only.scope);
  if (only === undefined || node === undefined) {
    throw new TypeError('no validator');
  }
  return only.spec.properties?.['json-schema']?.(only.options, {
    direction: 'input',
    owner: Probe,
    field: 'value',
    scope: only.scope,
    node,
  });
}

/** The rule and the option a wrong option names when the decorator is made; `undefined` when it is fine. */
function wrongOption(
  make: () => FieldDecorator,
): { code: string; rule: unknown; option: unknown } | undefined {
  try {
    make();
    return undefined;
  } catch (e) {
    if (e instanceof DeveloperError) {
      return { code: e.code, rule: e.params['rule'], option: e.params['option'] };
    }
    throw e;
  }
}

const bad = (rule: string, option: string) => ({
  code: 'leyyo.rule.invalid-option',
  rule: `leyyo.rule.${rule}`,
  option,
});

describe('[4.1] codes', () => {
  it('[4.1.1] IsLocale takes BCP 47 tags', () => {
    expect(passing(IsLocale(), ['tr', 'tr-TR', 'zh-Hant-TW', 'xx-xx-xx-xx', 'tr_TR!', 5])).toEqual([
      'tr',
      'tr-TR',
      'zh-Hant-TW',
    ]);
  });

  it('[4.1.2] IsCountry takes assigned alpha-2 codes, alpha-3 with the option', () => {
    expect(passing(IsCountry(), ['TR', 'tr', 'XX', 'TUR', 90])).toEqual(['TR', 'tr']);
    expect(passing(IsCountry({ alpha: 3 }), ['TUR', 'TR', 'XXX'])).toEqual(['TUR']);
    expect(run(IsCountry(), 'XX')).toBe('Must be a country code');
  });

  it('[4.1.3] IsCurrency takes ISO 4217 codes in use', () => {
    expect(passing(IsCurrency(), ['TRY', 'EUR', 'XYZ', 'TR'])).toEqual(['TRY', 'EUR']);
  });
});

describe('[4.2] characters', () => {
  it('[4.2.1] IsAlpha and IsAlphanumeric follow the alphabet of a locale and ignore', () => {
    expect(passing(IsAlpha(), ['abc', 'çay', 'ab1', 'a b'])).toEqual(['abc']);
    expect(passing(IsAlpha({ locale: 'tr-TR' }), ['çay', 'IŞIK', 'ab1'])).toEqual(['çay', 'IŞIK']);
    expect(passing(IsAlpha({ ignore: ' -' }), ['Ada Lovelace', 'Jean-Luc', 'R2'])).toEqual([
      'Ada Lovelace',
      'Jean-Luc',
    ]);
    expect(passing(IsAlphanumeric(), ['ab12', 'ab-1'])).toEqual(['ab12']);
  });

  it('[4.2.2] IsAscii, IsMultibyte, IsDigits', () => {
    expect(passing(IsAscii(), ['abc~', 'çay', ''])).toEqual(['abc~']);
    expect(passing(IsMultibyte(), ['çay', 'abc'])).toEqual(['çay']);
    expect(passing(IsDigits(), ['007', '-1', '1.5', '١٢'])).toEqual(['007']);
  });

  it('[4.2.3] IsLowercase and IsUppercase compare with the changed case', () => {
    expect(passing(IsLowercase(), ['abc-1', 'aBc'])).toEqual(['abc-1']);
    expect(passing(IsUppercase(), ['ABC-1', 'AbC'])).toEqual(['ABC-1']);
  });

  it('[4.2.4] IsDecimal follows the locale, the decimals and force', () => {
    expect(passing(IsDecimal(), ['1.5', '-3', '.5', '1,5', 'x'])).toEqual(['1.5', '-3', '.5']);
    expect(passing(IsDecimal({ locale: 'tr-TR' }), ['1,5', '1.5'])).toEqual(['1,5']);
    expect(passing(IsDecimal({ maxDecimals: 2 }), ['1.25', '1.255'])).toEqual(['1.25']);
    expect(passing(IsDecimal({ force: true }), ['1.0', '1'])).toEqual(['1.0']);
  });

  it('[4.2.5] IsByteLength counts UTF-8 bytes', () => {
    expect(passing(IsByteLength({ max: 2 }), ['ab', 'ç', 'abc', '€'])).toEqual(['ab', 'ç']);
    expect(run(IsByteLength({ min: 2, max: 3 }), 'a')).toBe('Must be 2 to 3 bytes long');
  });
});

describe('[4.3] encodings', () => {
  it('[4.3.1] IsBase32 and IsBase58', () => {
    expect(passing(IsBase32(), ['MZXW6===', 'mzxw6===', 'MZXW6'])).toEqual(['MZXW6===']);
    expect(passing(IsBase32({ crockford: true }), ['0123ABCD', 'ABCU'])).toEqual(['0123ABCD']);
    expect(passing(IsBase58(), ['3yZe7d', '0OIl'])).toEqual(['3yZe7d']);
  });

  it('[4.3.2] IsBase64 and IsHexadecimal ask zod', () => {
    expect(passing(IsBase64(), ['aGk=', 'aGk', 'a-_b'])).toEqual(['aGk=']);
    expect(passing(IsBase64({ urlSafe: true }), ['a-_b', 'aGk', 'a+/b'])).toEqual(['a-_b', 'aGk']);
    expect(passing(IsHexadecimal(), ['deadBEEF', '0x1f', 'xyz'])).toEqual(['deadBEEF']);
  });

  it('[4.3.3] IsDataUri', () => {
    expect(passing(IsDataUri(), ['data:,Hello', 'data:image/png;base64,aGk=', 'http://x'])).toEqual(
      ['data:,Hello', 'data:image/png;base64,aGk='],
    );
  });
});

describe('[4.4] identifiers', () => {
  it('[4.4.1] IsHash checks the length and alphabet of the algorithm and encoding', () => {
    const md5 = '900150983cd24fb0d6963f7d28e17f72';
    expect(passing(IsHash({ algorithm: 'md5' }), [md5, md5.toUpperCase(), md5.slice(1)])).toEqual([
      md5,
      md5.toUpperCase(),
    ]);
    expect(passing(IsHash({ algorithm: 'sha1' }), [md5])).toEqual([]);
    expect(run(IsHash({ algorithm: 'sha256' }), 'x')).toBe('Must be a sha256 hash');
    expect(
      passing(IsHash({ algorithm: 'md5', encoding: 'base64' }), ['kAFQmDzST7DWlj99KOF/cg==']),
    ).toEqual(['kAFQmDzST7DWlj99KOF/cg==']);
  });

  it('[4.4.2] IsMongoId, IsSemVer, IsMimeType, IsIsrc', () => {
    expect(passing(IsMongoId(), ['507f1f77bcf86cd799439011', '507f1f77'])).toEqual([
      '507f1f77bcf86cd799439011',
    ]);
    expect(passing(IsSemVer(), ['1.2.3', '1.0.0-beta.1+build.5', 'v1.2.3', '1.2'])).toEqual([
      '1.2.3',
      '1.0.0-beta.1+build.5',
    ]);
    expect(passing(IsMimeType(), ['application/json', 'text/html; charset=utf-8', 'json'])).toEqual(
      ['application/json', 'text/html; charset=utf-8'],
    );
    expect(passing(IsIsrc(), ['USRC17607839', 'US-RC1'])).toEqual(['USRC17607839']);
  });

  it('[4.4.3] IsIssn and IsImei check their last character', () => {
    expect(passing(IsIssn(), ['0378-5955', '03785955', '0378-5954'])).toEqual([
      '0378-5955',
      '03785955',
    ]);
    expect(passing(IsIssn({ requireHyphen: true }), ['0378-5955', '03785955'])).toEqual([
      '0378-5955',
    ]);
    expect(passing(IsImei(), ['352099001761481', '352099001761482', '35-209900-176148-1'])).toEqual(
      ['352099001761481'],
    );
    expect(passing(IsImei({ allowHyphens: true }), ['35-209900-176148-1'])).toEqual([
      '35-209900-176148-1',
    ]);
  });

  it('[4.4.4] IsBic and IsPassportNumber', () => {
    expect(passing(IsBic(), ['TCZBTR2A', 'TCZBTR2AXXX', 'TCZBXX2A', 'TCZB'])).toEqual([
      'TCZBTR2A',
      'TCZBTR2AXXX',
    ]);
    expect(passing(IsPassportNumber({ country: 'TR' }), ['U12345678', '12345'])).toEqual([
      'U12345678',
    ]);
    expect(run(IsPassportNumber({ country: 'TR' }), '1')).toBe('Must be a passport number of TR');
  });

  it('[4.4.5] IsFqdn and IsMacAddress', () => {
    expect(passing(IsFqdn(), ['api.example.com', 'localhost', '_x.example.com', '-a.com'])).toEqual(
      ['api.example.com'],
    );
    expect(
      passing(IsFqdn({ requireTld: false, allowUnderscores: true }), ['localhost', '_x.a']),
    ).toEqual(['localhost', '_x.a']);
    expect(passing(IsMacAddress(), ['00:1a:2b:3c:4d:5e', '00-1A-2B-3C-4D-5E'])).toEqual([
      '00:1a:2b:3c:4d:5e',
    ]);
    expect(passing(IsMacAddress({ delimiter: '-' }), ['00-1A-2B-3C-4D-5E'])).toEqual([
      '00-1A-2B-3C-4D-5E',
    ]);
  });
});

describe('[4.5] colors and coordinates', () => {
  it('[4.5.1] IsHexColor and IsRgbColor', () => {
    expect(passing(IsHexColor(), ['#fff', 'a1b2c3', '#a1b2c3d4', '#ff', 'red'])).toEqual([
      '#fff',
      'a1b2c3',
      '#a1b2c3d4',
    ]);
    expect(
      passing(IsRgbColor(), ['rgb(255,0,0)', 'rgba(255,0,0,0.5)', 'rgb(10%,20%,30%)']),
    ).toEqual(['rgb(255,0,0)', 'rgba(255,0,0,0.5)', 'rgb(10%,20%,30%)']);
    expect(passing(IsRgbColor({ percent: false }), ['rgb(10%,20%,30%)'])).toEqual([]);
    expect(passing(IsRgbColor({ spaces: true }), ['rgb(1, 2, 3)'])).toEqual(['rgb(1, 2, 3)']);
  });

  it('[4.5.2] IsLatLong, IsLatitude and IsLongitude', () => {
    expect(passing(IsLatLong(), ['41.0082,28.9784', '(41.0082, 28.9784)', '91,0'])).toEqual([
      '41.0082,28.9784',
      '(41.0082, 28.9784)',
    ]);
    expect(passing(IsLatitude(), [41.0082, -90, '41.0082', 90.5, '91', '1,2', Number.NaN])).toEqual(
      [41.0082, -90, '41.0082'],
    );
    expect(passing(IsLongitude(), [180, '-179.9', 180.1, '181'])).toEqual([180, '-179.9']);
  });
});

describe('[4.6] pipes', () => {
  it('[4.6.1] Escape and Unescape turn HTML characters into entities and back', () => {
    expect(parse(Escape(), '<b>"a" & b</b>')).toBe('&lt;b&gt;&quot;a&quot; &amp; b&lt;&#x2F;b&gt;');
    expect(parse(Unescape(), '&lt;b&gt;')).toBe('<b>');
    expect(parse(Escape(), 5)).toBe(5);
  });

  it('[4.6.2] StripLow removes control characters, line breaks unless kept', () => {
    expect(parse(StripLow(), 'a\u0000b\nc\u007F')).toBe('abc');
    expect(parse(StripLow({ keepNewLines: true }), 'a\u0000b\nc')).toBe('ab\nc');
  });
});

describe('[4.7] options', () => {
  it('[4.7.1] locales are checked by the validator library where the rule is used', () => {
    expect(wrongOption(() => IsAlpha({ locale: 'xx' }))).toEqual(bad('IsAlpha', 'locale'));
    expect(wrongOption(() => IsAlphanumeric({ locale: 'xx' }))).toEqual(
      bad('IsAlphanumeric', 'locale'),
    );
    expect(wrongOption(() => IsDecimal({ locale: 'xx' }))).toEqual(bad('IsDecimal', 'locale'));
    expect(wrongOption(() => IsAlpha({ locale: 'tr-TR' }))).toBeUndefined();
  });

  it('[4.7.2] values, flags and lists', () => {
    expect(wrongOption(() => IsCountry({ alpha: 4 as 2 }))).toEqual(bad('IsCountry', 'alpha'));
    expect(wrongOption(() => IsByteLength({}))).toEqual(bad('IsByteLength', 'min'));
    expect(wrongOption(() => IsByteLength({ min: 3, max: 1 }))).toEqual(bad('IsByteLength', 'min'));
    expect(wrongOption(() => IsDecimal({ maxDecimals: 0 }))).toEqual(
      bad('IsDecimal', 'maxDecimals'),
    );
    expect(wrongOption(() => IsHash({ algorithm: 'crc32' as 'md5' }))).toEqual(
      bad('IsHash', 'algorithm'),
    );
    expect(wrongOption(() => IsHash({ algorithm: 'md5', encoding: 'hex2' as 'hex' }))).toEqual(
      bad('IsHash', 'encoding'),
    );
    expect(wrongOption(() => IsPassportNumber({ country: 'XX' }))).toEqual(
      bad('IsPassportNumber', 'country'),
    );
    expect(wrongOption(() => IsMacAddress({ delimiter: '.' as ':' }))).toEqual(
      bad('IsMacAddress', 'delimiter'),
    );
    expect(wrongOption(() => IsFqdn({ requireTld: 'no' as unknown as boolean }))).toEqual(
      bad('IsFqdn', 'requireTld'),
    );
    expect(wrongOption(() => StripLow({ keepNewLines: 1 as unknown as boolean }))).toEqual(
      bad('StripLow', 'keepNewLines'),
    );
  });
});

describe('[4.8] json schema', () => {
  it('[4.8.1] patterns and formats for texts only', () => {
    expect(part(IsCountry(), 'text')).toEqual({ pattern: '^[A-Za-z]{2}$' });
    expect(part(IsCountry({ alpha: 3 }), 'text')).toEqual({ pattern: '^[A-Za-z]{3}$' });
    expect(part(IsMongoId(), 'text')).toEqual({ pattern: '^[0-9a-fA-F]{24}$' });
    expect(part(IsFqdn(), 'text')).toEqual({ format: 'hostname' });
    expect(part(IsFqdn({ allowWildcard: true }), 'text')).toBeUndefined();
    expect(part(IsMongoId(), 'integer')).toBeUndefined();
    expect(part(IsSemVer(), 'text')).toBeUndefined();
  });

  it('[4.8.2] the zod ones without zod own format names', () => {
    expect(part(IsBase64(), 'text')).toMatchObject({ contentEncoding: 'base64' });
    expect(part(IsBase64(), 'text')?.['format']).toBeUndefined();
    expect(part(IsHash({ algorithm: 'md5' }), 'text')).toEqual({ pattern: '^[0-9a-fA-F]{32}$' });
    expect(part(IsHexadecimal(), 'text')).toEqual({ pattern: '^[0-9a-fA-F]*$' });
  });

  it('[4.8.3] latitudes and longitudes give limits for numbers', () => {
    expect(part(IsLatitude(), 'number')).toEqual({ minimum: -90, maximum: 90 });
    expect(part(IsLongitude(), 'number')).toEqual({ minimum: -180, maximum: 180 });
    expect(part(IsLatitude(), 'text')).toBeUndefined();
  });
});

describe('[4.9] package', () => {
  it('[4.9.1] sets its key on globalThis under the shared symbol', () => {
    expect((globalThis as Record<symbol, unknown>)[Symbol.for('@leyyo/rule-format/registry')]).toBe(
      true,
    );
    expect(packageGuard.has('@leyyo/rule-format')).toBe(true);
  });

  it('[4.9.2] importing it again throws the duplicate error with its name', async () => {
    vi.resetModules();
    for (const name of ['@leyyo/core', '@leyyo/rule-zod', '@leyyo/rule-validator']) {
      packageGuard.$testReset(name);
    }
    const error = await import('@leyyo/rule-format').then(
      () => undefined,
      (e: unknown) => e,
    );
    expect((error as DeveloperError).code).toBe('leyyo.core.package.duplicate');
    expect((error as DeveloperError).params['packageName']).toBe('@leyyo/rule-format');
  });

  it('[4.9.3] re-exports the validator library', () => {
    expect(validator.isEmail('a@b.co')).toBe(true);
  });
});

describe('[4.10] texts', () => {
  const texts =
    (en as Record<string, Record<string, string> | undefined>)['leyyo.rule.error'] ?? {};
  const fqns = Object.values(rules)
    .map((v) =>
      typeof v === 'function'
        ? registry.find<{ fqn: string; category: string }>(v as never)
        : undefined,
    )
    .filter((d) => d?.category === 'validator')
    .map((d) => String(d?.fqn));

  it('[4.10.1] every validator has an en text under its name, and no text is left over', () => {
    expect(fqns.length).toBeGreaterThan(0);
    expect(Object.keys(texts).sort()).toEqual(
      fqns.map((f) => f.slice(f.lastIndexOf('.') + 1)).sort(),
    );
  });
});

/** The `sample` values of a rule on a field of `type`, and whether each passes the rule there. */
function checkedSamples(
  rule: FieldDecorator,
  type: string,
): { readonly values: readonly unknown[]; readonly failing: readonly unknown[] } {
  class Probe {
    @Field(type) @rule value: unknown;
  }
  const [field] = fieldsOf(Probe);
  const found = field?.validators[0];
  if (field === undefined || found === undefined) {
    throw new TypeError('no validator');
  }
  const given = found.spec.properties?.['sample']?.(found.options, {
    direction: 'input',
    owner: Probe,
    field: 'value',
    scope: found.scope,
    node: field.node,
  });
  const values = Array.isArray(given?.['values']) ? (given['values'] as unknown[]) : [];
  const failing = values.filter((value) => {
    try {
      parseInput<Probe>({ value }, Probe);
      return false;
    } catch (e) {
      if (e instanceof ValidationError) {
        return true;
      }
      throw e;
    }
  });
  return { values, failing };
}

describe('[4.11] samples', () => {
  it('[4.11.1] every sample of a rule passes the rule with its options', () => {
    const cases: [FieldDecorator, string][] = [
      [IsLocale(), 'text'],
      [IsCountry(), 'text'],
      [IsCountry({ alpha: 3 }), 'text'],
      [IsCurrency(), 'text'],
      [IsHexColor(), 'text'],
      [IsRgbColor(), 'text'],
      [IsRgbColor({ percent: false }), 'text'],
      [IsLatLong(), 'text'],
      [IsLatitude(), 'number'],
      [IsLatitude(), 'text'],
      [IsLongitude(), 'number'],
      [IsLongitude(), 'text'],
      [IsBase32(), 'text'],
      [IsBase32({ crockford: true }), 'text'],
      [IsBase58(), 'text'],
      [IsBase64(), 'text'],
      [IsBase64({ urlSafe: true }), 'text'],
      [IsHexadecimal(), 'text'],
      [IsDataUri(), 'text'],
      [IsHash({ algorithm: 'md5' }), 'text'],
      [IsHash({ algorithm: 'sha1', encoding: 'base64' }), 'text'],
      [IsHash({ algorithm: 'sha256', encoding: 'base64url' }), 'text'],
      [IsHash({ algorithm: 'sha384' }), 'text'],
      [IsHash({ algorithm: 'sha512', encoding: 'base64' }), 'text'],
      [IsMongoId(), 'text'],
      [IsSemVer(), 'text'],
      [IsMimeType(), 'text'],
      [IsIsrc(), 'text'],
      [IsIssn(), 'text'],
      [IsIssn({ requireHyphen: true, caseSensitive: true }), 'text'],
      [IsImei(), 'text'],
      [IsImei({ allowHyphens: true }), 'text'],
      [IsBic(), 'text'],
      [IsPassportNumber({ country: 'TR' }), 'text'],
      [IsPassportNumber({ country: 'US' }), 'text'],
      [IsPassportNumber({ country: 'DE' }), 'text'],
      [IsFqdn(), 'text'],
      [IsFqdn({ allowWildcard: true }), 'text'],
      [IsMacAddress(), 'text'],
      [IsMacAddress({ delimiter: '-' }), 'text'],
      [IsAlpha(), 'text'],
      [IsAlpha({ locale: 'tr-TR' }), 'text'],
      [IsAlphanumeric(), 'text'],
      [IsAscii(), 'text'],
      [IsMultibyte(), 'text'],
      [IsLowercase(), 'text'],
      [IsUppercase(), 'text'],
      [IsDigits(), 'text'],
      [IsDecimal(), 'text'],
      [IsDecimal({ locale: 'tr-TR' }), 'text'],
      [IsDecimal({ maxDecimals: 1 }), 'text'],
      [IsByteLength({ min: 10 }), 'text'],
      [IsByteLength({ max: 4 }), 'text'],
    ];
    // Each case by its index: one without samples, or with samples that fail.
    const wrong = cases.flatMap(([rule, type], index) => {
      const { values, failing } = checkedSamples(rule, type);
      return values.length === 0 || failing.length > 0 ? [{ index, failing }] : [];
    });
    expect(wrong).toEqual([]);
  });

  it('[4.11.2] samples follow the options and the kind of the value', () => {
    expect(checkedSamples(IsCountry({ alpha: 3 }), 'text').values).toEqual(['TUR', 'DEU', 'USA']);
    expect(checkedSamples(IsLatitude(), 'number').values).toEqual([41.0082, 39.9334]);
    expect(checkedSamples(IsMacAddress({ delimiter: '-' }), 'text').values).toEqual([
      '00-1a-2b-3c-4d-5e',
      '02-00-5e-10-00-01',
    ]);
    expect(checkedSamples(IsLatLong({ dms: true }), 'text').values).toEqual([]);
  });
});
