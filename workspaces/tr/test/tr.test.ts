import { readFileSync } from 'node:fs';
import { describe, expectTypeOf, test } from 'vitest';
import { strict as assert } from 'node:assert';
import { testMatch } from '@leyyo/core/testing';
import { Field, formatOf, parseInput, Pii, redact, registry, ValidationError } from '@leyyo/core';
import type { Iban } from '@leyyo/rule-types';
import * as rules from '@leyyo/rule-tr';
import { IsMersisNo, IsTckn, IsVkn } from '@leyyo/rule-tr';
import type { MersisNo, Tckn, tr, Vkn } from '@leyyo/rule-tr/types';
import * as types from '@leyyo/rule-tr/types';
import en from '../src/assets/i18n/en.json' with { type: 'json' };
import {
  checkedSamples,
  guardTests,
  part,
  passing,
  patternMatches,
  run,
  type FieldDecorator,
} from '../../../test/rules.ts';

/** A tax number of nine digits and the check digit the published algorithm gives them. */
function vknOf(nine: string): string {
  let sum = 0;
  Array.from(nine)
    .reverse()
    .forEach((digit, index) => {
      const place = index + 1;
      const shifted = (Number(digit) + place) % 10;
      if (shifted !== 0) {
        sum += (shifted * 2 ** place) % 9 || 9;
      }
    });
  return nine + String((10 - (sum % 10)) % 10);
}

/** A citizen number of nine digits and the two check digits the published algorithm gives them. */
function tcknOf(nine: string): string {
  const digits = Array.from(nine, Number);
  // Three times the digits at odd places and once the others, taken from ten.
  const weighted = digits.reduce(
    (total, digit, index) => total + digit * (index % 2 === 0 ? 3 : 1),
    0,
  );
  const tenth = (10 - (weighted % 10)) % 10;
  const eleventh = (digits.reduce((total, digit) => total + digit, 0) + tenth) % 10;
  return nine + String(tenth) + String(eleventh);
}

/** Every text that differs from `value` in one digit. */
function oneDigitOff(value: string): string[] {
  const all: string[] = [];
  for (let index = 0; index < value.length; index++) {
    for (let digit = 0; digit < 10; digit++) {
      if (String(digit) !== value[index]) {
        all.push(value.slice(0, index) + String(digit) + value.slice(index + 1));
      }
    }
  }
  return all;
}

describe('citizen numbers', () => {
  test('[rule-t280] a TCKN is eleven digits, the first not 0, with right check digits (rule-10)', () => {
    testMatch.same(passing(IsTckn(), ['10000000146', '11111111110', '12345678950']), [
      '10000000146',
      '11111111110',
      '12345678950',
    ]);
    testMatch.same(
      passing(IsTckn(), [
        // A wrong 11th digit, a wrong 10th digit, a leading 0, ten and twelve digits.
        '10000000147',
        '10000000156',
        '01234567890',
        '1000000014',
        '100000001460',
        // Not a text, spaces, another script's digits.
        10000000146,
        ' 10000000146',
        '100 000 001 46',
        '١٠٠٠٠٠٠٠١٤٦',
        '',
      ]),
      [],
    );
    assert.equal(run(IsTckn(), '10000000147'), 'Must be a Turkish citizen number');
  });

  test('[rule-t281] a TCKN agrees with the published algorithm, and one changed digit never passes', () => {
    const made = ['100000001', '246813579', '555555555', '987654321', '900000009'].map(tcknOf);
    testMatch.same(passing(IsTckn(), made), made);
    // A check on mod 10 over all digits catches every single wrong digit.
    for (const value of made) {
      testMatch.same(
        passing(
          IsTckn(),
          oneDigitOff(value).filter((v) => !v.startsWith('0')),
        ),
        [],
        value,
      );
    }
  });
});

describe('tax numbers', () => {
  test('[rule-t282] a VKN is ten digits, the last a right check digit (rule-10)', () => {
    testMatch.same(passing(IsVkn(), ['1234567890', '1111111114', '0000000001', '9999999994']), [
      '1234567890',
      '1111111114',
      '0000000001',
      '9999999994',
    ]);
    testMatch.same(
      passing(IsVkn(), [
        // A wrong check digit, nine and eleven digits, a citizen number.
        '1234567891',
        '1111111111',
        '123456789',
        '12345678901',
        '10000000146',
        // Not a text, spaces, a dash.
        1234567890,
        '1234567890 ',
        '123-456-78-90',
        '',
      ]),
      [],
    );
    assert.equal(run(IsVkn(), '1234567891'), 'Must be a Turkish tax number');
  });

  test('[rule-t283] a VKN agrees with the published algorithm; of the ten last digits only one passes', () => {
    const stems = ['123456789', '000000000', '100000000', '999999999', '864209753', '500000005'];
    const made = stems.map(vknOf);
    testMatch.same(passing(IsVkn(), made), made);
    for (const stem of stems) {
      const tails = Array.from({ length: 10 }, (_, digit) => stem + String(digit));
      testMatch.same(passing(IsVkn(), tails), [vknOf(stem)], stem);
    }
  });
});

describe('trade registry numbers', () => {
  test('[rule-t284] a MERSIS number is sixteen digits; spaces and dashes are not taken (rule-10)', () => {
    testMatch.same(passing(IsMersisNo(), ['0123456789000015', '1000000014600019']), [
      '0123456789000015',
      '1000000014600019',
    ]);
    testMatch.same(
      passing(IsMersisNo(), [
        '012345678900001',
        '01234567890000150',
        '0123-4567-8900-0015',
        '0123 4567 8900 0015',
        '012345678900001X',
        123456789000015,
        '',
      ]),
      [],
    );
    assert.equal(run(IsMersisNo(), '0123-4567-8900-0015'), 'Must be a MERSIS number');
  });
});

describe('documents', () => {
  const cases: [FieldDecorator, string, string][] = [
    [IsTckn(), '10000000146', '0000000014'],
    [IsVkn(), '1234567890', '123456789a'],
    [IsMersisNo(), '0123456789000015', '0123-4567-8900-0015'],
  ];

  test('[rule-t285] each gives a pattern for texts only, and the pattern agrees with the form', () => {
    testMatch.same(part(IsTckn(), 'leyyo.core.PlainText'), { pattern: '^[1-9][0-9]{10}$' });
    testMatch.same(part(IsVkn(), 'leyyo.core.PlainText'), { pattern: '^[0-9]{10}$' });
    testMatch.same(part(IsMersisNo(), 'leyyo.core.PlainText'), { pattern: '^[0-9]{16}$' });
    for (const [rule, good, bad] of cases) {
      const schema = part(rule, 'leyyo.core.PlainText');
      assert.equal(patternMatches(schema, good), true, good);
      assert.equal(patternMatches(schema, bad), false, bad);
      assert.equal(part(rule, 'leyyo.core.Integer'), undefined);
    }
  });

  test('[rule-t286] every sample passes its rule, and none is left out', () => {
    for (const [rule, good] of cases) {
      const { values, failing } = checkedSamples(rule, 'leyyo.core.PlainText');
      assert.equal(values.length, 2, good);
      testMatch.same(failing, [], good);
    }
  });
});

describe('format types and personal data', () => {
  test('[rule-t287] the three are format types of texts under leyyo.rule.tr, without a canonical pipe', () => {
    const names = ['leyyo.rule.tr.IsTckn', 'leyyo.rule.tr.IsVkn', 'leyyo.rule.tr.IsMersisNo'];
    testMatch.same(
      names.map((name) => formatOf(name)?.primitive),
      ['string', 'string', 'string'],
    );
    // The names they left: nothing answers to them.
    assert.equal(formatOf('leyyo.rule.IsTckn'), undefined);
    class CompanyDto {
      @Field('leyyo.rule.tr.IsVkn')
      taxNumber!: string;
      @Field('leyyo.rule.tr.IsMersisNo')
      mersisNo!: string;
    }
    const company = parseInput<CompanyDto>(
      { taxNumber: '1234567890', mersisNo: '0123456789000015' },
      CompanyDto,
    );
    // The value is kept as it came: there is one form.
    testMatch.same([company.taxNumber, company.mersisNo], ['1234567890', '0123456789000015']);
    assert.throws(
      () => parseInput<CompanyDto>({ taxNumber: '1234567891', mersisNo: '1' }, CompanyDto),
      ValidationError,
    );
  });

  test('[rule-t288] as personal data each keeps only its last digits in the log', () => {
    class PersonDto {
      @Field('leyyo.rule.tr.IsTckn')
      @Pii()
      citizenNumber!: string;
      @Field('leyyo.rule.tr.IsVkn')
      @Pii()
      taxNumber!: string;
      @Field('leyyo.rule.tr.IsMersisNo')
      @Pii()
      mersisNo!: string;
      @Field('leyyo.core.PlainText')
      @IsTckn()
      spouseNumber!: string;
    }
    const person = parseInput<PersonDto>(
      {
        citizenNumber: '10000000146',
        taxNumber: '1234567890',
        mersisNo: '0123456789000015',
        spouseNumber: '11111111110',
      },
      PersonDto,
    );
    testMatch.like(redact(person), {
      citizenNumber: '*********46',
      taxNumber: '********90',
      mersisNo: '************0015',
      // Masked by its validator, without @Pii.
      spouseNumber: '*********10',
    });
  });
});

describe('types subpath', () => {
  test('[rule-t289] the format types only constrain: a plain text fits, another format does not', () => {
    expectTypeOf<string>().toExtend<Tckn>();
    expectTypeOf<Tckn>().toExtend<string>();
    expectTypeOf<string>().toExtend<Vkn>();
    expectTypeOf<string>().toExtend<MersisNo>();
    expectTypeOf<Iban>().not.toExtend<Tckn>();
    expectTypeOf<rules.Tckn>().toEqualTypeOf<Tckn>();
  });

  test('[rule-t290] a tag constrains a text and carries the FQN of its validator', () => {
    interface SellerDto {
      taxNumber: string & tr.IsVkn;
      owner: string & tr.IsTckn;
      mersisNo?: string & tr.IsMersisNo;
    }
    expectTypeOf<string>().toExtend<SellerDto['taxNumber']>();
    expectTypeOf<SellerDto['owner']>().toExtend<string>();
    expectTypeOf<rules.tr.IsVkn>().toEqualTypeOf<tr.IsVkn>();
  });

  test('[rule-t291] it has no runtime code: nothing is exported, and only types are imported', () => {
    testMatch.same(Object.keys(types), []);
    for (const file of ['types.ts', 'formats.ts', 'tags.ts']) {
      const text = readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
      const loaded = [...text.matchAll(/^(?:import|export) (?!type\b|interface\b).*$/gm)].map(
        (m) => m[0],
      );
      testMatch.same(loaded, [], file);
      const sources = [...text.matchAll(/from '([^']+)'/g)].map((m) => m[1] ?? '');
      testMatch.same(
        sources.filter((s) => !s.startsWith('./') && s !== '@leyyo/rule-types'),
        [],
        file,
      );
    }
  });

  test('[rule-t292] there is one tag and one format type for every validator of the package', () => {
    const fqns = Object.values(rules)
      .map((v) => registry.find<{ fqn: string; category: string }>(v as never))
      .filter((d) => d?.category === 'validator')
      .map((d) => String(d?.fqn))
      .sort();
    const written = (file: string, pattern: RegExp): string[] =>
      [...readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8').matchAll(pattern)]
        .map((m) => m[1] ?? '')
        .sort();
    assert.equal(fqns.length, 3);
    assert.ok(fqns.every((f) => f.startsWith('leyyo.rule.tr.')));
    testMatch.same(written('tags.ts', /readonly fqn: '([^']+)'/g), fqns);
    testMatch.same(written('formats.ts', /Constrained<\s*'([^']+)'/g), fqns);
  });
});

describe('package', () => {
  guardTests('tr', '@leyyo/rule-tr', () => import('@leyyo/rule-tr'), [
    '@leyyo/core',
    '@leyyo/rule',
  ]);

  test('[rule-t293] depends on the core, the base and the types only', () => {
    const manifest = JSON.parse(
      readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
    ) as { peerDependencies?: Record<string, string>; dependencies?: Record<string, string> };
    testMatch.same(Object.keys(manifest.peerDependencies ?? {}).sort(), [
      '@leyyo/core',
      '@leyyo/rule',
      '@leyyo/rule-types',
    ]);
    testMatch.same(Object.keys(manifest.dependencies ?? {}), []);
  });

  test('[rule-t294] every validator has an en text under its name, and no text is left over', () => {
    const texts =
      (en as Record<string, Record<string, string> | undefined>)['leyyo.rule.tr.error'] ?? {};
    const names = Object.values(rules)
      .map((v) => registry.find<{ fqn: string; category: string }>(v as never))
      .filter((d) => d?.category === 'validator')
      .map((d) => String(d?.fqn).slice('leyyo.rule.tr.'.length))
      .sort();
    testMatch.same(Object.keys(texts).sort(), names);
    testMatch.same(Object.keys(en), ['leyyo.rule.tr.error']);
  });
});
