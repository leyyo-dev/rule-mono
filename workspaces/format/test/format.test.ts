import { readFileSync } from 'node:fs';
import { describe, test } from 'vitest';
import { strict as assert } from 'node:assert';
import { testMatch } from '@leyyo/core/testing';
import {
  Field,
  formatOf,
  isValidFqn,
  parseInput,
  registry,
  resolveType,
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
  IsConsumerGroup,
  IsCountry,
  IsCurrency,
  IsDataUri,
  IsDecimal,
  IsDigits,
  IsDotParts,
  IsFqdn,
  IsFqn,
  IsHash,
  IsHexadecimal,
  IsHexColor,
  IsI18nKey,
  IsImei,
  IsIsrc,
  IsIssn,
  IsKafkaTopic,
  IsLatitude,
  IsLatLong,
  IsLocale,
  IsLongitude,
  IsLowercase,
  IsMacAddress,
  IsMetricName,
  IsMimeType,
  IsMongoId,
  IsMultibyte,
  IsPassportNumber,
  IsRedisKey,
  IsRgbColor,
  IsSemVer,
  IsUppercase,
  IsCronExpression,
  IsCuid2,
  IsDecimalNumber,
  IsFileName,
  IsBase64Url,
  IsCardExpiry,
  IsEan13,
  IsEmoji,
  IsFolder,
  IsGtin,
  IsHostname,
  IsHttpHeaderName,
  IsIpCidr,
  IsIsbn,
  IsIsin,
  IsJsonText,
  IsJwt,
  IsKsuid,
  IsLanguage,
  IsLei,
  IsLocaleDate,
  IsPostalCode,
  IsSubdivision,
  IsUpc,
  IsUtf8,
  IsVatNumber,
  IsXid,
  IsIsoDuration,
  IsMoney,
  IsNanoId,
  IsNatural,
  IsOtp,
  IsPassword,
  IsPercent,
  IsSafePath,
  IsUlid,
  IsUnixTimestamp,
  IsUrn,
  IsYearMonth,
  StripLow,
  Unescape,
  validator,
} from '@leyyo/rule-format';
import * as rules from '@leyyo/rule-format';
import en from '../src/assets/i18n/en.json' with { type: 'json' };
import {
  badOption as bad,
  guardTests,
  checkedSamples,
  parse,
  part,
  passing,
  patternMatches,
  run,
  wrongOption,
  type FieldDecorator,
} from '../../../test/rules.ts';

describe('codes', () => {
  test('[rule-t65] IsLocale takes BCP 47 tags', () => {
    testMatch.same(passing(IsLocale(), ['tr', 'tr-TR', 'zh-Hant-TW', 'xx-xx-xx-xx', 'tr_TR!', 5]), [
      'tr',
      'tr-TR',
      'zh-Hant-TW',
    ]);
  });

  test('[rule-t66] IsCountry takes assigned alpha-2 codes, alpha-3 with the option', () => {
    testMatch.same(passing(IsCountry(), ['TR', 'tr', 'XX', 'TUR', 90]), ['TR', 'tr']);
    testMatch.same(passing(IsCountry({ alpha: 3 }), ['TUR', 'TR', 'XXX']), ['TUR']);
    assert.equal(run(IsCountry(), 'XX'), 'Must be a country code');
  });

  test('[rule-t67] IsCurrency takes ISO 4217 codes in use', () => {
    testMatch.same(passing(IsCurrency(), ['TRY', 'EUR', 'XYZ', 'TR']), ['TRY', 'EUR']);
  });
});

describe('characters', () => {
  test('[rule-t68] IsAlpha and IsAlphanumeric follow the alphabet of a locale and ignore', () => {
    testMatch.same(passing(IsAlpha(), ['abc', 'çay', 'ab1', 'a b']), ['abc']);
    testMatch.same(passing(IsAlpha({ locale: 'tr-TR' }), ['çay', 'IŞIK', 'ab1']), ['çay', 'IŞIK']);
    testMatch.same(passing(IsAlpha({ ignore: ' -' }), ['Ada Lovelace', 'Jean-Luc', 'R2']), [
      'Ada Lovelace',
      'Jean-Luc',
    ]);
    testMatch.same(passing(IsAlphanumeric(), ['ab12', 'ab-1']), ['ab12']);
  });

  test('[rule-t69] IsAscii, IsMultibyte, IsDigits', () => {
    testMatch.same(passing(IsAscii(), ['abc~', 'çay', '']), ['abc~']);
    testMatch.same(passing(IsMultibyte(), ['çay', 'abc']), ['çay']);
    testMatch.same(passing(IsDigits(), ['007', '-1', '1.5', '١٢']), ['007']);
  });

  test('[rule-t70] IsLowercase and IsUppercase compare with the changed case', () => {
    testMatch.same(passing(IsLowercase(), ['abc-1', 'aBc']), ['abc-1']);
    testMatch.same(passing(IsUppercase(), ['ABC-1', 'AbC']), ['ABC-1']);
  });

  test('[rule-t71] IsDecimal follows the locale, the decimals and force', () => {
    testMatch.same(passing(IsDecimal(), ['1.5', '-3', '.5', '1,5', 'x']), ['1.5', '-3', '.5']);
    testMatch.same(passing(IsDecimal({ locale: 'tr-TR' }), ['1,5', '1.5']), ['1,5']);
    testMatch.same(passing(IsDecimal({ maxDecimals: 2 }), ['1.25', '1.255']), ['1.25']);
    testMatch.same(passing(IsDecimal({ force: true }), ['1.0', '1']), ['1.0']);
  });

  test('[rule-t72] IsByteLength counts UTF-8 bytes', () => {
    testMatch.same(passing(IsByteLength({ max: 2 }), ['ab', 'ç', 'abc', '€']), ['ab', 'ç']);
    assert.equal(run(IsByteLength({ min: 2, max: 3 }), 'a'), 'Must be 2 to 3 bytes long');
  });
});

describe('encodings', () => {
  test('[rule-t73] IsBase32 and IsBase58', () => {
    testMatch.same(passing(IsBase32(), ['MZXW6===', 'mzxw6===', 'MZXW6']), ['MZXW6===']);
    testMatch.same(passing(IsBase32({ crockford: true }), ['0123ABCD', 'ABCU']), ['0123ABCD']);
    testMatch.same(passing(IsBase58(), ['3yZe7d', '0OIl']), ['3yZe7d']);
  });

  test('[rule-t74] IsBase64 and IsHexadecimal ask zod', () => {
    testMatch.same(passing(IsBase64(), ['aGk=', 'aGk', 'a-_b']), ['aGk=']);
    testMatch.same(passing(IsBase64({ urlSafe: true }), ['a-_b', 'aGk', 'a+/b']), ['a-_b', 'aGk']);
    testMatch.same(passing(IsHexadecimal(), ['deadBEEF', '0x1f', 'xyz']), ['deadBEEF']);
  });

  test('[rule-t75] IsDataUri', () => {
    testMatch.same(
      passing(IsDataUri(), ['data:,Hello', 'data:image/png;base64,aGk=', 'http://x']),
      ['data:,Hello', 'data:image/png;base64,aGk='],
    );
  });
});

describe('identifiers', () => {
  test('[rule-t76] IsHash checks the length and alphabet of the algorithm and encoding', () => {
    const md5 = '900150983cd24fb0d6963f7d28e17f72';
    testMatch.same(passing(IsHash({ algorithm: 'md5' }), [md5, md5.toUpperCase(), md5.slice(1)]), [
      md5,
      md5.toUpperCase(),
    ]);
    testMatch.same(passing(IsHash({ algorithm: 'sha1' }), [md5]), []);
    assert.equal(run(IsHash({ algorithm: 'sha256' }), 'x'), 'Must be a sha256 hash');
    testMatch.same(
      passing(IsHash({ algorithm: 'md5', encoding: 'base64' }), ['kAFQmDzST7DWlj99KOF/cg==']),
      ['kAFQmDzST7DWlj99KOF/cg=='],
    );
  });

  test('[rule-t77] IsMongoId, IsSemVer, IsMimeType, IsIsrc', () => {
    testMatch.same(passing(IsMongoId(), ['507f1f77bcf86cd799439011', '507f1f77']), [
      '507f1f77bcf86cd799439011',
    ]);
    testMatch.same(passing(IsSemVer(), ['1.2.3', '1.0.0-beta.1+build.5', 'v1.2.3', '1.2']), [
      '1.2.3',
      '1.0.0-beta.1+build.5',
    ]);
    testMatch.same(
      passing(IsMimeType(), ['application/json', 'text/html; charset=utf-8', 'json']),
      ['application/json', 'text/html; charset=utf-8'],
    );
    testMatch.same(passing(IsIsrc(), ['USRC17607839', 'US-RC1']), ['USRC17607839']);
  });

  test('[rule-t78] IsIssn and IsImei check their last character', () => {
    testMatch.same(passing(IsIssn(), ['0378-5955', '03785955', '0378-5954']), [
      '0378-5955',
      '03785955',
    ]);
    testMatch.same(passing(IsIssn({ requireHyphen: true }), ['0378-5955', '03785955']), [
      '0378-5955',
    ]);
    testMatch.same(
      passing(IsImei(), ['352099001761481', '352099001761482', '35-209900-176148-1']),
      ['352099001761481'],
    );
    testMatch.same(passing(IsImei({ allowHyphens: true }), ['35-209900-176148-1']), [
      '35-209900-176148-1',
    ]);
  });

  test('[rule-t79] IsBic and IsPassportNumber', () => {
    testMatch.same(passing(IsBic(), ['TCZBTR2A', 'TCZBTR2AXXX', 'TCZBXX2A', 'TCZB']), [
      'TCZBTR2A',
      'TCZBTR2AXXX',
    ]);
    testMatch.same(passing(IsPassportNumber({ country: 'TR' }), ['U12345678', '12345']), [
      'U12345678',
    ]);
    assert.equal(run(IsPassportNumber({ country: 'TR' }), '1'), 'Must be a passport number of TR');
  });

  test('[rule-t80] IsFqdn and IsMacAddress', () => {
    testMatch.same(
      passing(IsFqdn(), ['api.example.com', 'localhost', '_x.example.com', '-a.com']),
      ['api.example.com'],
    );
    testMatch.same(
      passing(IsFqdn({ requireTld: false, allowUnderscores: true }), ['localhost', '_x.a']),
      ['localhost', '_x.a'],
    );
    testMatch.same(passing(IsMacAddress(), ['00:1a:2b:3c:4d:5e', '00-1A-2B-3C-4D-5E']), [
      '00:1a:2b:3c:4d:5e',
    ]);
    testMatch.same(passing(IsMacAddress({ delimiter: '-' }), ['00-1A-2B-3C-4D-5E']), [
      '00-1A-2B-3C-4D-5E',
    ]);
  });
});

describe('names', () => {
  test('[rule-t244] IsDotParts takes kebab-case parts joined by dots, min to max of them', () => {
    const values = [
      'orders',
      'orders.order-created',
      'a.b.c',
      'Orders.x',
      'a..b',
      'a_b.c',
      'a.',
      '-a.b',
      'a.b-',
      1,
    ];
    testMatch.same(passing(IsDotParts(), values), ['orders', 'orders.order-created', 'a.b.c']);
    testMatch.same(passing(IsDotParts({ min: 2, max: 2 }), values), ['orders.order-created']);
    testMatch.same(passing(IsDotParts({ min: 3 }), values), ['a.b.c']);
    assert.equal(
      run(IsDotParts({ min: 2 }), 'orders'),
      'Must be 2 to ∞ kebab-case parts joined by dots',
    );
    testMatch.same(
      wrongOption(() => IsDotParts({ min: 0 })),
      bad('IsDotParts', 'min'),
    );
    testMatch.same(
      wrongOption(() => IsDotParts({ max: 1.5 })),
      bad('IsDotParts', 'max'),
    );
    testMatch.same(
      wrongOption(() => IsDotParts({ min: 3, max: 2 })),
      bad('IsDotParts', 'min'),
    );
  });

  test('[rule-t245] IsKafkaTopic takes two parts and a version from v2, never a dead letter topic', () => {
    testMatch.same(
      passing(IsKafkaTopic(), [
        'orders.order-created',
        'orders.order-created.v2',
        'orders.order-created.v12',
        'orders.order-created.v1',
        'orders.order-created.v0',
        'orders.order-created.dlq',
        'orders.dlq',
        'orders',
        'orders.order_created',
        'OrderCreated',
        'orders.order-created.extra',
        `orders.${'a'.repeat(243)}`,
        `orders.${'a'.repeat(242)}`,
      ]),
      [
        'orders.order-created',
        'orders.order-created.v2',
        'orders.order-created.v12',
        `orders.${'a'.repeat(242)}`,
      ],
    );
    assert.equal(run(IsKafkaTopic(), 'x'), 'Must be a Kafka topic');
  });

  test('[rule-t246] IsConsumerGroup takes two parts; the three of a broadcast consumer fail', () => {
    testMatch.same(
      passing(IsConsumerGroup(), [
        'billing-service.invoice-generator',
        'i18n-service.clear-local-cache.i18n-service-7d9f-x2k',
        'billing-service',
        'billing_service.x',
      ]),
      ['billing-service.invoice-generator'],
    );
    assert.equal(run(IsConsumerGroup(), 'x'), 'Must be a consumer group');
  });

  test('[rule-t247] IsI18nKey takes three or more parts; IsRedisKey three or more with a free last one', () => {
    testMatch.same(
      passing(IsI18nKey(), [
        'sales-ui.order.status',
        'sm.common-ng.list.empty',
        'sales-ui.order',
        'a.B.c',
      ]),
      ['sales-ui.order.status', 'sm.common-ng.list.empty'],
    );
    testMatch.same(
      passing(IsRedisKey(), [
        'user-service:session:42',
        'user-service:session:3f2a9C_x.y',
        'user-service:org:acme:member:9',
        'user-service:org:7:member:9',
        'user-service:session',
        'user-service:session:',
        'user-service:session:4 2',
        'User-Service:session:42',
        'user-service::42',
      ]),
      [
        'user-service:session:42',
        'user-service:session:3f2a9C_x.y',
        'user-service:org:acme:member:9',
      ],
    );
    assert.equal(run(IsRedisKey(), 'x'), 'Must be a Redis key');
  });

  test('[rule-t248] IsMetricName takes snake_case words and checks the suffix of its kind', () => {
    const names = [
      'orders_created_total',
      'http_request_duration_seconds',
      'request_duration_bucket',
      'queue_size',
      'up',
      'Orders_total',
      'orders-created_total',
      'orders__total',
      'orders_total_',
    ];
    testMatch.same(passing(IsMetricName(), names), [
      'orders_created_total',
      'http_request_duration_seconds',
      'request_duration_bucket',
      'queue_size',
    ]);
    testMatch.same(passing(IsMetricName({ kind: 'counter' }), names), ['orders_created_total']);
    testMatch.same(passing(IsMetricName({ kind: 'gauge' }), names), [
      'http_request_duration_seconds',
      'request_duration_bucket',
      'queue_size',
    ]);
    testMatch.same(passing(IsMetricName({ kind: 'histogram' }), names), [
      'http_request_duration_seconds',
      'queue_size',
    ]);
    assert.equal(run(IsMetricName(), 'x'), 'Must be a metric name');
    testMatch.same(
      wrongOption(() => IsMetricName({ kind: 'meter' as 'counter' })),
      bad('IsMetricName', 'kind'),
    );
  });

  test('[rule-t249] IsFqn agrees with isValidFqn of the core', () => {
    const values = [
      'velo.sales.Order',
      'leyyo.rule.IsFqn',
      'Order',
      'a-b.$c_1',
      '1a.b',
      'a..b',
      'a.',
      '-a',
      'a b',
    ];
    testMatch.same(
      passing(IsFqn(), [...values, 5]),
      values.filter((v) => isValidFqn(v)),
    );
    testMatch.same(passing(IsFqn(), values), [
      'velo.sales.Order',
      'leyyo.rule.IsFqn',
      'Order',
      'a-b.$c_1',
    ]);
    assert.equal(run(IsFqn(), 'a..b'), 'Must be a fully qualified name');
  });

  test('[rule-t250] the patterns of the names agree with their validators', () => {
    const texts = [
      'orders',
      'orders.order-created',
      'orders.order-created.v2',
      'orders.order-created.v1',
      'orders.dlq',
      'sales-ui.order.status',
      'a..b',
      'Orders.x',
      'user-service:session:42',
      'user-service:session:4 2',
      'user-service:session',
      'orders_created_total',
      'request_duration_bucket',
      'queue_size',
      'up',
    ];
    const rules: FieldDecorator[] = [
      IsDotParts(),
      IsDotParts({ min: 2, max: 3 }),
      IsKafkaTopic(),
      IsConsumerGroup(),
      IsI18nKey(),
      IsRedisKey(),
      IsMetricName(),
      IsMetricName({ kind: 'counter' }),
      IsMetricName({ kind: 'gauge' }),
      IsMetricName({ kind: 'summary' }),
    ];
    const disagree = rules.flatMap((rule, index) => {
      const schema = part(rule, 'leyyo.core.PlainText');
      return texts
        .filter((t) => patternMatches(schema, t) !== (run(rule, t) === undefined))
        .map((t) => `${String(index)}: ${t}`);
    });
    testMatch.same(disagree, []);
    testMatch.like(part(IsKafkaTopic(), 'leyyo.core.PlainText'), { maxLength: 249 });
    assert.equal(part(IsFqn(), 'leyyo.core.PlainText'), undefined);
  });
});

describe('basics, safety, time and identifiers', () => {
  test('[rule-t252] IsNatural, IsPercent and IsMoney take numbers of their ranges (rule-10)', () => {
    const values = [0, 42, -1, 1.5, 100, 100.5, 12.5, 2 ** 53, '7', Number.NaN, Infinity];
    testMatch.same(passing(IsNatural(), values), [0, 42, 100]);
    testMatch.same(passing(IsPercent(), values), [0, 42, 1.5, 100, 12.5]);
    testMatch.same(passing(IsMoney(), [...values, -500]), [0, 42, -1, 100, -500]);
    assert.equal(run(IsNatural(), -1), 'Must be a whole number, 0 or more');
    assert.equal(run(IsMoney(), 19.99), 'Must be an amount in minor units, a whole number');
  });

  test('[rule-t253] IsDecimalNumber takes at most scale digits after the point (rule-10)', () => {
    const values = [19.99, 20, 19.999, 0.1 + 0.2, 0.3, -1.25, 1e-7, Infinity, '1.5'];
    testMatch.same(passing(IsDecimalNumber({ scale: 2 }), values), [19.99, 20, 0.3, -1.25]);
    testMatch.same(passing(IsDecimalNumber({ scale: 0 }), values), [20]);
    testMatch.same(passing(IsDecimalNumber(), values), [
      19.99,
      20,
      19.999,
      0.1 + 0.2,
      0.3,
      -1.25,
      1e-7,
    ]);
    assert.equal(
      run(IsDecimalNumber({ scale: 1 }), 1.25),
      'Must be a number with at most 1 decimal places',
    );
    testMatch.same(part(IsDecimalNumber({ scale: 2 }), 'number'), { multipleOf: 0.01 });
    assert.equal(part(IsDecimalNumber(), 'number'), undefined);
    for (const scale of [-1, 21, 1.5]) {
      testMatch.same(
        wrongOption(() => IsDecimalNumber({ scale })),
        bad('IsDecimalNumber', 'scale'),
      );
    }
  });

  test('[rule-t254] IsSafePath takes relative paths that stay in their folder (rule-10)', () => {
    testMatch.same(
      passing(IsSafePath(), [
        'reports/2026/summary.pdf',
        'a',
        '.env',
        'a/..b/c',
        '../etc/passwd',
        'a/../../b',
        './a',
        '/etc/passwd',
        'C:/Windows',
        'a\\b',
        'a//b',
        'a/',
        '',
        'a\u0000b',
        1,
      ]),
      ['reports/2026/summary.pdf', 'a', '.env', 'a/..b/c'],
    );
    assert.equal(run(IsSafePath(), '../x'), 'Must be a relative path inside its folder');
  });

  test('[rule-t255] IsFileName takes one portable file name (rule-10)', () => {
    testMatch.same(
      passing(IsFileName(), [
        'summary.pdf',
        'Rapor 2026 (son).xlsx',
        '.gitignore',
        'ğüşıöç.txt',
        'a/b',
        'a\\b',
        'a:b',
        'a?',
        '.',
        '..',
        'name.',
        'name ',
        'CON',
        'nul.txt',
        'com1',
        'console.log',
        'x'.repeat(255),
        'x'.repeat(256),
        'ı'.repeat(128),
        '',
        'a\tb',
      ]),
      [
        'summary.pdf',
        'Rapor 2026 (son).xlsx',
        '.gitignore',
        'ğüşıöç.txt',
        'console.log',
        'x'.repeat(255),
      ],
    );
    assert.equal(run(IsFileName(), 'a/b'), 'Must be a file name');
  });

  test('[rule-t256] IsPassword checks the length and the classes, and names the missing ones (rule-10)', () => {
    const values = ['short', 'longenough', 'Longenough1', 'Long-enough1', 'Şifre-2026!', 1];
    testMatch.same(passing(IsPassword(), values), [
      'longenough',
      'Longenough1',
      'Long-enough1',
      'Şifre-2026!',
    ]);
    testMatch.same(passing(IsPassword({ minLength: 11, classes: ['upper', 'digit'] }), values), [
      'Longenough1',
      'Long-enough1',
      'Şifre-2026!',
    ]);
    testMatch.same(
      passing(IsPassword({ classes: ['lower', 'upper', 'digit', 'symbol'] }), values),
      ['Long-enough1', 'Şifre-2026!'],
    );
    let params: unknown;
    try {
      parse(IsPassword({ classes: ['upper', 'digit', 'symbol'] }), 'longenough');
    } catch (e) {
      params = e instanceof ValidationError ? e.items[0]?.params : undefined;
    }
    testMatch.like(params, { minLength: 8, missing: 'upper, digit, symbol' });
    testMatch.same(
      wrongOption(() => IsPassword({ minLength: 0 })),
      bad('IsPassword', 'minLength'),
    );
    testMatch.same(
      wrongOption(() => IsPassword({ classes: ['emoji' as 'lower'] })),
      bad('IsPassword', 'classes'),
    );
  });

  test('[rule-t257] IsOtp takes a code of its length in digits (rule-10)', () => {
    const values = ['042917', '42917', '0429178', '04291a', 42917, '12345678'];
    testMatch.same(passing(IsOtp(), values), ['042917']);
    testMatch.same(passing(IsOtp({ length: 8 }), values), ['12345678']);
    assert.equal(run(IsOtp(), '1'), 'Must be a code of 6 digits');
    for (const length of [3, 11, 6.5]) {
      testMatch.same(
        wrongOption(() => IsOtp({ length })),
        bad('IsOtp', 'length'),
      );
    }
  });

  test('[rule-t258] IsIsoDuration, IsYearMonth and IsUnixTimestamp (rule-10)', () => {
    testMatch.same(
      passing(IsIsoDuration(), [
        'P1DT2H',
        'PT30M',
        'PT1.5S',
        'P2W',
        'P',
        'PT',
        'P1W2D',
        '-P1D',
        '1D',
      ]),
      ['P1DT2H', 'PT30M', 'PT1.5S', 'P2W'],
    );
    testMatch.same(
      passing(IsYearMonth(), [
        '2026-12',
        '2027-01',
        '2026-13',
        '2026-00',
        '26-12',
        '2026-1',
        202612,
      ]),
      ['2026-12', '2027-01'],
    );
    testMatch.same(
      passing(IsUnixTimestamp(), [1767225600, 0, -86400, 1.5, 8_640_000_000_001, '1767225600']),
      [1767225600, 0, -86400],
    );
  });

  test('[rule-t259] IsCronExpression takes five fields of their ranges, or a macro (rule-10)', () => {
    testMatch.same(
      passing(IsCronExpression(), [
        '0 3 * * 1-5',
        '*/15 * * * *',
        '0-30/5 0,12 1 jan-jun MON-FRI',
        '59 23 31 12 7',
        '@daily',
        '@hourly',
        '60 * * * *',
        '* 24 * * *',
        '* * 0 * *',
        '* * * 13 *',
        '* * * * 8',
        '5-1 * * * *',
        '*/0 * * * *',
        '* * * *',
        '0 * * * * *',
        ' 0 3 * * *',
        '@every',
        'a b c d e',
      ]),
      [
        '0 3 * * 1-5',
        '*/15 * * * *',
        '0-30/5 0,12 1 jan-jun MON-FRI',
        '59 23 31 12 7',
        '@daily',
        '@hourly',
      ],
    );
    assert.equal(run(IsCronExpression(), '* *'), 'Must be a cron schedule');
  });

  test('[rule-t260] IsUlid, IsCuid2, IsNanoId and IsUrn (rule-10)', () => {
    testMatch.same(
      passing(IsUlid(), [
        '01ARZ3NDEKTSV4RRFFQ69G5FAV',
        '01arz3ndektsv4rrffq69g5fav',
        '81ARZ3NDEKTSV4RRFFQ69G5FAV',
        '01ARZ3NDEKTSV4RRFFQ69G5FAI',
        '01ARZ3NDEKTSV4RRFFQ69G5FA',
      ]),
      ['01ARZ3NDEKTSV4RRFFQ69G5FAV', '01arz3ndektsv4rrffq69g5fav'],
    );
    testMatch.same(
      passing(IsCuid2(), ['tz4a98xxat96iws9zmbrgj3a', 'a1', '1abc', 'Abc', 'a', 'a'.repeat(33)]),
      ['tz4a98xxat96iws9zmbrgj3a', 'a1'],
    );
    testMatch.same(
      passing(IsNanoId(), [
        'V1StGXR8_Z5jdHi6B-myT',
        'V1StGXR8_Z5jdHi6B-my',
        'V1StGXR8+Z5jdHi6B-myT',
      ]),
      ['V1StGXR8_Z5jdHi6B-myT'],
    );
    testMatch.same(passing(IsNanoId({ length: 10 }), ['abcdefghij', 'V1StGXR8_Z5jdHi6B-myT']), [
      'abcdefghij',
    ]);
    testMatch.same(
      wrongOption(() => IsNanoId({ length: 1 })),
      bad('IsNanoId', 'length'),
    );
    testMatch.same(
      passing(IsUrn(), [
        'urn:isbn:9780141036144',
        'urn:ietf:rfc:8141',
        'URN:Example:a%2Fb/c?+r?=q#f',
        'urn:a:b',
        'urn:-ab:x',
        'urn:ab-:x',
        'urn:ab:',
        'urn:ab:/x',
        'urn:ab:a%zz',
        'isbn:9780141036144',
        'urn:ab:a b',
      ]),
      ['urn:isbn:9780141036144', 'urn:ietf:rfc:8141', 'URN:Example:a%2Fb/c?+r?=q#f'],
    );
  });

  test('[rule-t261] the patterns of the new formats agree with their validators (rule-10)', () => {
    const texts = [
      'P1DT2H',
      'P1W2D',
      'PT',
      '2026-12',
      '2026-13',
      '042917',
      '0429178',
      '01ARZ3NDEKTSV4RRFFQ69G5FAV',
      '81ARZ3NDEKTSV4RRFFQ69G5FAV',
      'tz4a98xxat96iws9zmbrgj3a',
      '1abc',
      'V1StGXR8_Z5jdHi6B-myT',
      'abcdefghij',
      'urn:isbn:9780141036144',
      'URN:Example:a%2Fb/c?+r?=q#f',
      'urn:ab:/x',
      'urn:a:b',
    ];
    const rules: FieldDecorator[] = [
      IsIsoDuration(),
      IsYearMonth(),
      IsOtp(),
      IsOtp({ length: 7 }),
      IsUlid(),
      IsCuid2(),
      IsNanoId(),
      IsNanoId({ length: 10 }),
      IsUrn(),
    ];
    const disagree = rules.flatMap((rule, index) => {
      const schema = part(rule, 'leyyo.core.PlainText');
      return texts
        .filter((t) => patternMatches(schema, t) !== (run(rule, t) === undefined))
        .map((t) => `${String(index)}: ${t}`);
    });
    testMatch.same(disagree, []);
    testMatch.same(part(IsPassword({ minLength: 12 }), 'leyyo.core.PlainText'), { minLength: 12 });
    testMatch.same(part(IsUnixTimestamp(), 'number'), {
      minimum: -8_640_000_000_000,
      maximum: 8_640_000_000_000,
      multipleOf: 1,
    });
  });
});

describe('network, commerce and i18n formats, and the formats left out', () => {
  /** Base64URL of the JSON of a value, as a part of a JWT. */
  const jwtPart = (value: object): string =>
    Buffer.from(JSON.stringify(value)).toString('base64url');

  test('[rule-t264] IsIpCidr takes a block of one or both versions; IsHostname a name of RFC 1123 (rule-2)', () => {
    const blocks = [
      '10.0.0.0/8',
      '192.0.2.7/32',
      '0.0.0.0/0',
      '2001:db8::/32',
      '::/0',
      '10.0.0.0',
      '10.0.0.0/33',
      '010.0.0.0/8',
      '2001:db8::/129',
      '10.0.0.0/8 ',
    ];
    testMatch.same(passing(IsIpCidr(), blocks), [
      '10.0.0.0/8',
      '192.0.2.7/32',
      '0.0.0.0/0',
      '2001:db8::/32',
      '::/0',
    ]);
    testMatch.same(passing(IsIpCidr({ version: 4 }), blocks), [
      '10.0.0.0/8',
      '192.0.2.7/32',
      '0.0.0.0/0',
    ]);
    testMatch.same(passing(IsIpCidr({ version: 6 }), blocks), ['2001:db8::/32', '::/0']);
    assert.equal(run(IsIpCidr(), 42), 'Must be a block of IP addresses in CIDR notation');
    testMatch.same(
      passing(IsHostname(), [
        'api.example.com',
        'localhost',
        'db-1',
        'example.com.',
        '192.0.2.1',
        'a_b.example.com',
        '-a.example.com',
        'a..b',
        'exa mple.com',
        `${'a'.repeat(64)}.com`,
        '',
      ]),
      ['api.example.com', 'localhost', 'db-1', 'example.com.', '192.0.2.1'],
    );
  });

  test('[rule-t265] IsJwt takes three Base64URL parts whose first is a header with an alg (rule-2)', () => {
    const header = jwtPart({ alg: 'HS256', typ: 'JWT' });
    const payload = jwtPart({ sub: 'user-1' });
    testMatch.same(
      passing(IsJwt(), [
        `${header}.${payload}.c2lnbmF0dXJl`,
        `${jwtPart({ alg: 'none' })}.${payload}.`,
        `${header}.${payload}`,
        `${jwtPart({ typ: 'JWT' })}.${payload}.c2lnbmF0dXJl`,
        `${jwtPart({ alg: 'HS256', typ: 'JWE' })}.${payload}.c2lnbmF0dXJl`,
        'a.b.c',
        `${header}.${payload}.c2ln+bmF0`,
        42,
      ]),
      [`${header}.${payload}.c2lnbmF0dXJl`, `${jwtPart({ alg: 'none' })}.${payload}.`],
    );
    assert.equal(run(IsJwt(), 'a.b.c'), 'Must be a JSON Web Token');
  });

  test('[rule-t266] IsBase64Url, IsJsonText and IsHttpHeaderName (rule-10)', () => {
    testMatch.same(
      passing(IsBase64Url(), ['aGVsbG8gd29ybGQ', 'a-_b', '', 'aGk=', 'a+/b', 'a', 'a b']),
      ['aGVsbG8gd29ybGQ', 'a-_b', ''],
    );
    testMatch.same(
      passing(IsJsonText(), [
        '{"a":1}',
        '[1,2]',
        '"x"',
        '12.5',
        'null',
        'true',
        ' {"a":[]} ',
        '{a:1}',
        "{'a':1}",
        '[1,]',
        'undefined',
        '',
        { a: 1 },
      ]),
      ['{"a":1}', '[1,2]', '"x"', '12.5', 'null', 'true', ' {"a":[]} '],
    );
    // The field keeps the text: the rule never parses it for the caller.
    assert.equal(parse(IsJsonText(), '{"a":1}'), '{"a":1}');
    testMatch.same(
      passing(IsHttpHeaderName(), [
        'Content-Type',
        'request-id',
        'X_Custom.1',
        "!#$%&'*+-.^_`|~",
        'Content Type',
        'Content-Type:',
        'Başlık',
        'a(b)',
        '',
      ]),
      ['Content-Type', 'request-id', 'X_Custom.1', "!#$%&'*+-.^_`|~"],
    );
  });

  test('[rule-t267] IsXid, IsKsuid and IsEmoji (rule-2)', () => {
    testMatch.same(
      passing(IsXid(), [
        '9m4e2mr0ui3e8a215n4g',
        '9M4E2MR0UI3E8A215N4G',
        '9m4e2mr0ui3e8a215n4',
        '9m4e2mr0ui3e8a215n4w',
        '9m4e2mr0ui3e8a215n4gg',
      ]),
      ['9m4e2mr0ui3e8a215n4g', '9M4E2MR0UI3E8A215N4G'],
    );
    testMatch.same(
      passing(IsKsuid(), [
        '0ujtsYcgvSTl8PAuAdqWYSMnLOv',
        '0ujtsYcgvSTl8PAuAdqWYSMnLO',
        '0ujtsYcgvSTl8PAuAdqWYSMnLO-',
      ]),
      ['0ujtsYcgvSTl8PAuAdqWYSMnLOv'],
    );
    testMatch.same(
      passing(IsEmoji(), ['👍', '👍🏽', '🇹🇷', '👨‍👩‍👧', '🎉🎉', 'a', '👍 ', '👍a', '1', '#', '']),
      ['👍', '👍🏽', '🇹🇷', '👨‍👩‍👧', '🎉🎉'],
    );
  });

  test('[rule-t268] IsGtin, IsEan13 and IsUpc check the length and the check digit; IsIsbn and IsIsin theirs (rule-10)', () => {
    const numbers = [
      '95212340',
      '095212345674',
      '9521234567899',
      '19521234567896',
      '9521234567890',
      '952123456789',
      '95212345678',
      '9521 234567899',
      9521234567899,
    ];
    testMatch.same(passing(IsGtin(), numbers), [
      '95212340',
      '095212345674',
      '9521234567899',
      '19521234567896',
    ]);
    testMatch.same(passing(IsGtin({ length: 14 }), numbers), ['19521234567896']);
    testMatch.same(passing(IsEan13(), numbers), ['9521234567899']);
    testMatch.same(passing(IsUpc(), numbers), ['095212345674']);
    // The check digits agree with GS1's own examples: an EAN-13, an EAN-8 and a UPC-A.
    testMatch.same(passing(IsGtin(), ['4006381333931', '73513537', '036000291452']), [
      '4006381333931',
      '73513537',
      '036000291452',
    ]);
    const books = [
      '978-3-16-148410-0',
      '9783161484100',
      '0-306-40615-2',
      '030640615X',
      '978-3-16-148410-1',
    ];
    testMatch.same(passing(IsIsbn(), books), [
      '978-3-16-148410-0',
      '9783161484100',
      '0-306-40615-2',
    ]);
    testMatch.same(passing(IsIsbn({ version: 10 }), books), ['0-306-40615-2']);
    testMatch.same(passing(IsIsbn({ version: 13 }), books), ['978-3-16-148410-0', '9783161484100']);
    const [isin = ''] = checkedSamples(IsIsin(), 'leyyo.core.PlainText').values as string[];
    assert.match(isin, /^ZZ0{8}1[0-9]$/);
    const wrongDigit = `${isin.slice(0, -1)}${String((Number(isin.at(-1)) + 1) % 10)}`;
    testMatch.same(passing(IsIsin(), [isin, wrongDigit, isin.toLowerCase(), isin.slice(1)]), [
      isin,
    ]);
  });

  test('[rule-t269] IsLei checks its two digits by MOD 97-10; IsVatNumber the form of its country (rule-10)', () => {
    const [lei = ''] = checkedSamples(IsLei(), 'leyyo.core.PlainText').values as string[];
    assert.match(lei, /^TEST00EXAMPLE00000[0-9]{2}$/);
    const swapped = `${lei.slice(0, 4)}${lei.charAt(5)}${lei.charAt(4)}${lei.slice(6)}`;
    testMatch.same(
      passing(IsLei(), [
        lei,
        `${lei.slice(0, -1)}${String((Number(lei.at(-1)) + 1) % 10)}`,
        swapped === lei ? '' : swapped,
        lei.toLowerCase(),
        lei.slice(1),
      ]),
      [lei],
    );
    // The same arithmetic done the long way: letters as 10 to 35, the whole number modulo 97.
    const digits = Array.from({ length: lei.length }, (_, index) =>
      String(parseInt(lei.charAt(index), 36)),
    ).join('');
    assert.equal(BigInt(digits) % 97n, 1n);
    // The validator library takes a number without its country code too, never in lower case.
    const vat = ['DE123456789', 'ATU12345678', 'DE12345678', '123456789', 'de123456789'];
    testMatch.same(passing(IsVatNumber({ country: 'DE' }), vat), ['DE123456789', '123456789']);
    testMatch.same(passing(IsVatNumber({ country: 'AT' }), vat), ['ATU12345678']);
    assert.equal(run(IsVatNumber({ country: 'DE' }), 'x'), 'Must be a VAT number of DE');
  });

  test('[rule-t270] IsPostalCode takes the form of a country, Turkey too, or of any; IsCardExpiry MM/YY (rule-10)', () => {
    const codes = ['34000', '81999', '82000', '00100', 'SW1A 1AA', '1012 AB', '3400', 'ABCDEFGH'];
    testMatch.same(passing(IsPostalCode({ country: 'TR' }), codes), ['34000', '81999']);
    testMatch.same(passing(IsPostalCode({ country: 'GB' }), codes), ['SW1A 1AA']);
    testMatch.same(passing(IsPostalCode({ country: 'NL' }), codes), ['1012 AB']);
    testMatch.same(passing(IsPostalCode(), codes), [
      '34000',
      '81999',
      '82000',
      '00100',
      'SW1A 1AA',
      '1012 AB',
      '3400',
    ]);
    assert.equal(run(IsPostalCode({ country: 'TR' }), 34000), 'Must be a postal code');
    testMatch.same(
      passing(IsCardExpiry(), ['08/29', '12/00', '00/29', '13/29', '8/29', '08/2029', '08-29']),
      ['08/29', '12/00'],
    );
  });

  test('[rule-t271] IsLanguage takes assigned ISO 639-1 codes; IsSubdivision a code under an assigned country (rule-10)', () => {
    testMatch.same(passing(IsLanguage(), ['tr', 'en', 'TR', 'xx', 'tur', 'tr-TR']), ['tr', 'en']);
    testMatch.same(
      passing(IsSubdivision(), [
        'TR-34',
        'US-CA',
        'GB-ENG',
        'XX-34',
        'tr-34',
        'TR34',
        'TR-',
        'TR-1234',
        'TUR-34',
      ]),
      ['TR-34', 'US-CA', 'GB-ENG'],
    );
  });

  test('[rule-t272] IsFolder takes absolute and relative folder paths without dot parts (rule-3)', () => {
    const paths = [
      '/var/data',
      '/var/data/',
      '/',
      'reports/2026',
      'reports/',
      'reports',
      'Yeni Klasör/2026',
      '',
      '//',
      '/var//data',
      './reports',
      '/var/../etc',
      'reports/..',
      'C:/data',
      'reports\\2026',
      '/var/da\u0000ta',
    ];
    testMatch.same(passing(IsFolder(), paths), [
      '/var/data',
      '/var/data/',
      '/',
      'reports/2026',
      'reports/',
      'reports',
      'Yeni Klasör/2026',
    ]);
    testMatch.same(passing(IsFolder({ absolute: true }), paths), ['/var/data', '/var/data/', '/']);
    testMatch.same(passing(IsFolder({ absolute: false }), paths), [
      'reports/2026',
      'reports/',
      'reports',
      'Yeni Klasör/2026',
    ]);
    assert.equal(run(IsFolder(), 42), 'Must be the path of a folder');
  });

  test('[rule-t273] IsUtf8 takes well-formed bytes and texts without a lone surrogate (rule-3)', () => {
    const bytes = new TextEncoder().encode('İstanbul 👍');
    assert.equal(run(IsUtf8(), bytes), undefined);
    assert.equal(run(IsUtf8(), Buffer.from('naïve', 'utf8')), undefined);
    assert.equal(run(IsUtf8(), bytes.buffer), undefined);
    assert.equal(run(IsUtf8(), new Uint8Array()), undefined);
    // A start byte without its continuation, a continuation alone, an overlong form and a
    // surrogate written as bytes.
    for (const wrong of [[0xc3], [0x80], [0xc0, 0xaf], [0xed, 0xa0, 0x80], [0xff]]) {
      assert.equal(run(IsUtf8(), Uint8Array.from(wrong)), 'Must be well-formed UTF-8');
    }
    // Latin-1 bytes are no UTF-8.
    assert.equal(run(IsUtf8(), Buffer.from('naïve', 'latin1')), 'Must be well-formed UTF-8');
    testMatch.same(
      passing(IsUtf8(), ['İstanbul 👍', '', '\ud83d\udc4d', '\ud800', 'a\udc4d', 42]),
      ['İstanbul 👍', '', '\ud83d\udc4d'],
    );
  });

  test('[rule-t274] IsLocaleDate takes a date of the calendar in the order and width of its format (rule-3)', () => {
    const dates = [
      '31.12.2026',
      '29.02.2024',
      '29.02.2026',
      '31.04.2026',
      '12.31.2026',
      '1.2.2026',
      '31/12/2026',
      '31.12.26',
      '2026-12-31',
    ];
    testMatch.same(passing(IsLocaleDate({ format: 'DD.MM.YYYY' }), dates), [
      '31.12.2026',
      '29.02.2024',
    ]);
    testMatch.same(passing(IsLocaleDate({ format: 'DD/MM/YYYY' }), dates), ['31/12/2026']);
    testMatch.same(passing(IsLocaleDate({ format: 'DD.MM.YY' }), dates), ['31.12.26']);
    testMatch.same(passing(IsLocaleDate({ format: 'YYYY-MM-DD' }), dates), ['2026-12-31']);
    testMatch.same(
      passing(IsLocaleDate({ format: 'MM/DD/YYYY' }), ['12/31/2026', '31/12/2026', '02/30/2026']),
      ['12/31/2026'],
    );
    testMatch.same(
      passing(IsLocaleDate({ format: 'D.M.YYYY' }), ['5.3.2027', '05.03.2027', '15.3.2027']),
      ['5.3.2027'],
    );
    assert.equal(
      run(IsLocaleDate({ format: 'DD.MM.YYYY' }), '2026-12-31'),
      'Must be a date as DD.MM.YYYY',
    );
    testMatch.same(checkedSamples(IsLocaleDate({ format: 'D.M.YY' }), 'leyyo.core.PlainText'), {
      values: ['5.3.27'],
      failing: [],
    });
    testMatch.same(
      checkedSamples(IsLocaleDate({ format: 'MM/DD/YYYY' }), 'leyyo.core.PlainText').values,
      ['12/31/2026', '03/05/2027'],
    );
  });

  test('[rule-t275] the patterns of these formats agree with their validators', () => {
    const texts = [
      '10.0.0.0/8',
      '10.0.0.0/33',
      '2001:db8::/32',
      '2001:db8::/129',
      'api.example.com',
      'a_b.example.com',
      'aGVsbG8gd29ybGQ',
      'aGk=',
      'Content-Type',
      'Content Type',
      '9m4e2mr0ui3e8a215n4g',
      '0ujtsYcgvSTl8PAuAdqWYSMnLOv',
      '08/29',
      '13/29',
      'tr',
      'TR',
    ];
    const rules: FieldDecorator[] = [
      IsIpCidr(),
      IsIpCidr({ version: 4 }),
      IsIpCidr({ version: 6 }),
      IsHostname(),
      IsBase64Url(),
      IsHttpHeaderName(),
      IsXid(),
      IsKsuid(),
      IsCardExpiry(),
    ];
    const disagree = rules.flatMap((rule, index) => {
      const schema = part(rule, 'leyyo.core.PlainText');
      const patterns = Array.isArray(schema?.['anyOf'])
        ? (schema['anyOf'] as Readonly<Record<string, unknown>>[])
        : [schema];
      return texts
        .filter((t) => patterns.some((p) => patternMatches(p, t)) !== (run(rule, t) === undefined))
        .map((t) => `${String(index)}: ${t}`);
    });
    testMatch.same(disagree, []);
    // A pattern narrows what the check digit or the list decides: it never refuses a value that passes.
    const narrowed: [FieldDecorator, string[]][] = [
      [IsGtin(), ['95212340', '095212345674', '9521234567899', '19521234567896']],
      [IsGtin({ length: 8 }), ['95212340']],
      [IsEan13(), ['9521234567899']],
      [IsUpc(), ['095212345674']],
      [IsIsin(), checkedSamples(IsIsin(), 'leyyo.core.PlainText').values as string[]],
      [IsLei(), checkedSamples(IsLei(), 'leyyo.core.PlainText').values as string[]],
      [IsLanguage(), ['tr', 'en']],
      [IsSubdivision(), ['TR-34', 'GB-ENG']],
    ];
    for (const [rule, values] of narrowed) {
      const schema = part(rule, 'leyyo.core.PlainText');
      assert.ok(values.length > 0);
      testMatch.same(
        values.filter((v) => !patternMatches(schema, v) || run(rule, v) !== undefined),
        [],
      );
    }
    testMatch.same(part(IsGtin({ length: 8 }), 'leyyo.core.PlainText'), {
      pattern: '^(?:[0-9]{8})$',
    });
    testMatch.same(part(IsJsonText(), 'leyyo.core.PlainText'), {
      contentMediaType: 'application/json',
    });
    assert.equal(part(IsHostname(), 'leyyo.core.PlainText')?.['format'], 'hostname');
    // Nothing for the forms JSON Schema cannot say.
    for (const rule of [IsFolder(), IsUtf8(), IsLocaleDate({ format: 'DD.MM.YYYY' })]) {
      assert.equal(part(rule, 'leyyo.core.PlainText'), undefined);
    }
  });

  test('[rule-t276] wrong options of these formats fail where the rule is used', () => {
    const wrong: [() => FieldDecorator, string, string][] = [
      [() => IsIpCidr({ version: 5 as 4 }), 'IsIpCidr', 'version'],
      [() => IsGtin({ length: 10 as 8 }), 'IsGtin', 'length'],
      [() => IsIsbn({ version: 12 as 10 }), 'IsIsbn', 'version'],
      [() => IsVatNumber({ country: 'ZZ' }), 'IsVatNumber', 'country'],
      [() => IsVatNumber({} as { country: string }), 'IsVatNumber', 'country'],
      [() => IsPostalCode({ country: 'ZZ' }), 'IsPostalCode', 'country'],
      [() => IsPostalCode({ country: 'any' }), 'IsPostalCode', 'country'],
      [() => IsFolder({ absolute: 'yes' as unknown as boolean }), 'IsFolder', 'absolute'],
      [() => IsLocaleDate({ format: 'DD.MM' }), 'IsLocaleDate', 'format'],
      [() => IsLocaleDate({ format: 'DD.MM/YYYY' }), 'IsLocaleDate', 'format'],
      [() => IsLocaleDate({ format: 'YYYY.DD.MM' }), 'IsLocaleDate', 'format'],
      [() => IsLocaleDate({ format: 'dd.mm.yyyy' }), 'IsLocaleDate', 'format'],
      [() => IsLocaleDate({} as { format: string }), 'IsLocaleDate', 'format'],
    ];
    testMatch.same(
      wrong.map(([make]) => wrongOption(make)),
      wrong.map(([, rule, option]) => bad(rule, option)),
    );
    const fine = [
      () => IsPostalCode({ country: 'TR' }),
      () => IsVatNumber({ country: 'EL' }),
      () => IsLocaleDate({ format: 'YY/M/D' }),
      () => IsFolder({ absolute: false }),
    ];
    testMatch.same(
      fine.map((make) => wrongOption(make)),
      fine.map(() => undefined),
    );
  });
});

describe('colors and coordinates', () => {
  test('[rule-t81] IsHexColor and IsRgbColor', () => {
    testMatch.same(passing(IsHexColor(), ['#fff', 'a1b2c3', '#a1b2c3d4', '#ff', 'red']), [
      '#fff',
      'a1b2c3',
      '#a1b2c3d4',
    ]);
    testMatch.same(
      passing(IsRgbColor(), ['rgb(255,0,0)', 'rgba(255,0,0,0.5)', 'rgb(10%,20%,30%)']),
      ['rgb(255,0,0)', 'rgba(255,0,0,0.5)', 'rgb(10%,20%,30%)'],
    );
    testMatch.same(passing(IsRgbColor({ percent: false }), ['rgb(10%,20%,30%)']), []);
    testMatch.same(passing(IsRgbColor({ spaces: true }), ['rgb(1, 2, 3)']), ['rgb(1, 2, 3)']);
  });

  test('[rule-t82] IsLatLong, IsLatitude and IsLongitude', () => {
    testMatch.same(passing(IsLatLong(), ['41.0082,28.9784', '(41.0082, 28.9784)', '91,0']), [
      '41.0082,28.9784',
      '(41.0082, 28.9784)',
    ]);
    testMatch.same(
      passing(IsLatitude(), [41.0082, -90, '41.0082', 90.5, '91', '1,2', Number.NaN]),
      [41.0082, -90, '41.0082'],
    );
    testMatch.same(passing(IsLongitude(), [180, '-179.9', 180.1, '181']), [180, '-179.9']);
  });
});

describe('pipes', () => {
  test('[rule-t83] Escape and Unescape turn HTML characters into entities and back', () => {
    assert.equal(
      parse(Escape(), '<b>"a" & b</b>'),
      '&lt;b&gt;&quot;a&quot; &amp; b&lt;&#x2F;b&gt;',
    );
    assert.equal(parse(Unescape(), '&lt;b&gt;'), '<b>');
    assert.equal(parse(Escape(), 5), 5);
  });

  test('[rule-t84] StripLow removes control characters, line breaks unless kept', () => {
    assert.equal(parse(StripLow(), 'a\u0000b\nc\u007F'), 'abc');
    assert.equal(parse(StripLow({ keepNewLines: true }), 'a\u0000b\nc'), 'ab\nc');
  });
});

describe('options', () => {
  test('[rule-t85] locales are checked by the validator library where the rule is used', () => {
    testMatch.same(
      wrongOption(() => IsAlpha({ locale: 'xx' })),
      bad('IsAlpha', 'locale'),
    );
    testMatch.same(
      wrongOption(() => IsAlphanumeric({ locale: 'xx' })),
      bad('IsAlphanumeric', 'locale'),
    );
    testMatch.same(
      wrongOption(() => IsDecimal({ locale: 'xx' })),
      bad('IsDecimal', 'locale'),
    );
    assert.equal(
      wrongOption(() => IsAlpha({ locale: 'tr-TR' })),
      undefined,
    );
  });

  test('[rule-t86] values, flags and lists', () => {
    testMatch.same(
      wrongOption(() => IsCountry({ alpha: 4 as 2 })),
      bad('IsCountry', 'alpha'),
    );
    testMatch.same(
      wrongOption(() => IsByteLength({})),
      bad('IsByteLength', 'min'),
    );
    testMatch.same(
      wrongOption(() => IsByteLength({ min: 3, max: 1 })),
      bad('IsByteLength', 'min'),
    );
    testMatch.same(
      wrongOption(() => IsDecimal({ maxDecimals: 0 })),
      bad('IsDecimal', 'maxDecimals'),
    );
    testMatch.same(
      wrongOption(() => IsHash({ algorithm: 'crc32' as 'md5' })),
      bad('IsHash', 'algorithm'),
    );
    testMatch.same(
      wrongOption(() => IsHash({ algorithm: 'md5', encoding: 'hex2' as 'hex' })),
      bad('IsHash', 'encoding'),
    );
    testMatch.same(
      wrongOption(() => IsPassportNumber({ country: 'XX' })),
      bad('IsPassportNumber', 'country'),
    );
    testMatch.same(
      wrongOption(() => IsMacAddress({ delimiter: '.' as ':' })),
      bad('IsMacAddress', 'delimiter'),
    );
    testMatch.same(
      wrongOption(() => IsFqdn({ requireTld: 'no' as unknown as boolean })),
      bad('IsFqdn', 'requireTld'),
    );
    testMatch.same(
      wrongOption(() => StripLow({ keepNewLines: 1 as unknown as boolean })),
      bad('StripLow', 'keepNewLines'),
    );
  });
});

describe('json schema', () => {
  test('[rule-t87] patterns and formats for texts only', () => {
    testMatch.same(part(IsCountry(), 'leyyo.core.PlainText'), { pattern: '^[A-Za-z]{2}$' });
    testMatch.same(part(IsCountry({ alpha: 3 }), 'leyyo.core.PlainText'), {
      pattern: '^[A-Za-z]{3}$',
    });
    testMatch.same(part(IsMongoId(), 'leyyo.core.PlainText'), { pattern: '^[0-9a-fA-F]{24}$' });
    testMatch.same(part(IsFqdn(), 'leyyo.core.PlainText'), { format: 'hostname' });
    assert.equal(part(IsFqdn({ allowWildcard: true }), 'leyyo.core.PlainText'), undefined);
    assert.equal(part(IsMongoId(), 'leyyo.core.Integer'), undefined);
    assert.equal(part(IsSemVer(), 'leyyo.core.PlainText'), undefined);
  });

  test('[rule-t88] the zod ones without zod own format names', () => {
    testMatch.like(part(IsBase64(), 'leyyo.core.PlainText'), { contentEncoding: 'base64' });
    assert.equal(part(IsBase64(), 'leyyo.core.PlainText')?.['format'], undefined);
    testMatch.same(part(IsHash({ algorithm: 'md5' }), 'leyyo.core.PlainText'), {
      pattern: '^[0-9a-fA-F]{32}$',
    });
    testMatch.same(part(IsHexadecimal(), 'leyyo.core.PlainText'), { pattern: '^[0-9a-fA-F]*$' });
  });

  test('[rule-t89] latitudes and longitudes give limits for numbers', () => {
    testMatch.same(part(IsLatitude(), 'number'), { minimum: -90, maximum: 90 });
    testMatch.same(part(IsLongitude(), 'number'), { minimum: -180, maximum: 180 });
    assert.equal(part(IsLatitude(), 'leyyo.core.PlainText'), undefined);
  });
});

describe('package', () => {
  guardTests('4.9', '@leyyo/rule-format', () => import('@leyyo/rule-format'), [
    '@leyyo/core',
    '@leyyo/rule',
    '@leyyo/rule-zod',
  ]);

  test('[rule-t90] re-exports the validator library', () => {
    assert.equal(validator.isEmail('a@b.co'), true);
  });

  test('[rule-t91] takes its shared code from @leyyo/rule, not from the validators', () => {
    const manifest = JSON.parse(
      readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
    ) as { peerDependencies?: Record<string, string> };
    testMatch.same(Object.keys(manifest.peerDependencies ?? {}).sort(), [
      '@leyyo/core',
      '@leyyo/rule',
      '@leyyo/rule-types',
      '@leyyo/rule-zod',
    ]);
  });
});

describe('texts', () => {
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

  test('[rule-t92] every validator has an en text under its name, and no text is left over', () => {
    assert.ok(fqns.length > 0);
    testMatch.same(
      Object.keys(texts).sort(),
      fqns.map((f) => f.slice(f.lastIndexOf('.') + 1)).sort(),
    );
  });

  test('[rule-t93] every literal is registered under its FQN and has an en text for each value', () => {
    const all = en as Record<string, Record<string, string> | undefined>;
    const literals: [string, readonly string[]][] = [
      ['leyyo.rule.HashAlgorithm', rules.HashAlgorithmItems],
      ['leyyo.rule.HashEncoding', rules.HashEncodingItems],
      ['leyyo.rule.MetricKind', rules.MetricKindItems],
      ['leyyo.rule.PasswordClass', rules.PasswordClassItems],
    ];
    for (const [fqn, items] of literals) {
      assert.equal(resolveType(fqn).name, fqn, fqn);
      testMatch.same(Object.keys(all[fqn] ?? {}).sort(), [...items].sort(), fqn);
    }
  });
});

describe('samples', () => {
  test('[rule-t94] every sample of a rule passes the rule with its options', () => {
    const cases: [FieldDecorator, string][] = [
      [IsLocale(), 'leyyo.core.PlainText'],
      [IsCountry(), 'leyyo.core.PlainText'],
      [IsCountry({ alpha: 3 }), 'leyyo.core.PlainText'],
      [IsCurrency(), 'leyyo.core.PlainText'],
      [IsHexColor(), 'leyyo.core.PlainText'],
      [IsRgbColor(), 'leyyo.core.PlainText'],
      [IsRgbColor({ percent: false }), 'leyyo.core.PlainText'],
      [IsLatLong(), 'leyyo.core.PlainText'],
      [IsLatitude(), 'number'],
      [IsLatitude(), 'leyyo.core.PlainText'],
      [IsLongitude(), 'number'],
      [IsLongitude(), 'leyyo.core.PlainText'],
      [IsBase32(), 'leyyo.core.PlainText'],
      [IsBase32({ crockford: true }), 'leyyo.core.PlainText'],
      [IsBase58(), 'leyyo.core.PlainText'],
      [IsBase64(), 'leyyo.core.PlainText'],
      [IsBase64({ urlSafe: true }), 'leyyo.core.PlainText'],
      [IsHexadecimal(), 'leyyo.core.PlainText'],
      [IsDataUri(), 'leyyo.core.PlainText'],
      [IsHash({ algorithm: 'md5' }), 'leyyo.core.PlainText'],
      [IsHash({ algorithm: 'sha1', encoding: 'base64' }), 'leyyo.core.PlainText'],
      [IsHash({ algorithm: 'sha256', encoding: 'base64url' }), 'leyyo.core.PlainText'],
      [IsHash({ algorithm: 'sha384' }), 'leyyo.core.PlainText'],
      [IsHash({ algorithm: 'sha512', encoding: 'base64' }), 'leyyo.core.PlainText'],
      [IsMongoId(), 'leyyo.core.PlainText'],
      [IsSemVer(), 'leyyo.core.PlainText'],
      [IsMimeType(), 'leyyo.core.PlainText'],
      [IsIsrc(), 'leyyo.core.PlainText'],
      [IsIssn(), 'leyyo.core.PlainText'],
      [IsIssn({ requireHyphen: true, caseSensitive: true }), 'leyyo.core.PlainText'],
      [IsImei(), 'leyyo.core.PlainText'],
      [IsImei({ allowHyphens: true }), 'leyyo.core.PlainText'],
      [IsBic(), 'leyyo.core.PlainText'],
      [IsPassportNumber({ country: 'TR' }), 'leyyo.core.PlainText'],
      [IsPassportNumber({ country: 'US' }), 'leyyo.core.PlainText'],
      [IsPassportNumber({ country: 'DE' }), 'leyyo.core.PlainText'],
      [IsFqdn(), 'leyyo.core.PlainText'],
      [IsFqdn({ allowWildcard: true }), 'leyyo.core.PlainText'],
      [IsMacAddress(), 'leyyo.core.PlainText'],
      [IsMacAddress({ delimiter: '-' }), 'leyyo.core.PlainText'],
      [IsAlpha(), 'leyyo.core.PlainText'],
      [IsAlpha({ locale: 'tr-TR' }), 'leyyo.core.PlainText'],
      [IsAlphanumeric(), 'leyyo.core.PlainText'],
      [IsAscii(), 'leyyo.core.PlainText'],
      [IsMultibyte(), 'leyyo.core.PlainText'],
      [IsLowercase(), 'leyyo.core.PlainText'],
      [IsUppercase(), 'leyyo.core.PlainText'],
      [IsDigits(), 'leyyo.core.PlainText'],
      [IsDecimal(), 'leyyo.core.PlainText'],
      [IsDecimal({ locale: 'tr-TR' }), 'leyyo.core.PlainText'],
      [IsDecimal({ maxDecimals: 1 }), 'leyyo.core.PlainText'],
      [IsByteLength({ min: 10 }), 'leyyo.core.PlainText'],
      [IsByteLength({ max: 4 }), 'leyyo.core.PlainText'],
      [IsDotParts(), 'leyyo.core.PlainText'],
      [IsDotParts({ min: 3 }), 'leyyo.core.PlainText'],
      [IsDotParts({ max: 1 }), 'leyyo.core.PlainText'],
      [IsKafkaTopic(), 'leyyo.core.PlainText'],
      [IsConsumerGroup(), 'leyyo.core.PlainText'],
      [IsI18nKey(), 'leyyo.core.PlainText'],
      [IsRedisKey(), 'leyyo.core.PlainText'],
      [IsMetricName(), 'leyyo.core.PlainText'],
      [IsMetricName({ kind: 'counter' }), 'leyyo.core.PlainText'],
      [IsMetricName({ kind: 'gauge' }), 'leyyo.core.PlainText'],
      [IsMetricName({ kind: 'histogram' }), 'leyyo.core.PlainText'],
      [IsFqn(), 'leyyo.core.PlainText'],
      [IsNatural(), 'number'],
      [IsDecimalNumber(), 'number'],
      [IsDecimalNumber({ scale: 0 }), 'number'],
      [IsDecimalNumber({ scale: 2 }), 'number'],
      [IsPercent(), 'number'],
      [IsMoney(), 'number'],
      [IsSafePath(), 'leyyo.core.PlainText'],
      [IsFileName(), 'leyyo.core.PlainText'],
      [IsPassword(), 'leyyo.core.PlainText'],
      [
        IsPassword({ minLength: 12, classes: ['upper', 'digit', 'symbol'] }),
        'leyyo.core.PlainText',
      ],
      [IsOtp(), 'leyyo.core.PlainText'],
      [IsOtp({ length: 8 }), 'leyyo.core.PlainText'],
      [IsIsoDuration(), 'leyyo.core.PlainText'],
      [IsYearMonth(), 'leyyo.core.PlainText'],
      [IsUnixTimestamp(), 'number'],
      [IsCronExpression(), 'leyyo.core.PlainText'],
      [IsUlid(), 'leyyo.core.PlainText'],
      [IsCuid2(), 'leyyo.core.PlainText'],
      [IsNanoId(), 'leyyo.core.PlainText'],
      [IsNanoId({ length: 30 }), 'leyyo.core.PlainText'],
      [IsUrn(), 'leyyo.core.PlainText'],
      [IsIpCidr(), 'leyyo.core.PlainText'],
      [IsIpCidr({ version: 4 }), 'leyyo.core.PlainText'],
      [IsIpCidr({ version: 6 }), 'leyyo.core.PlainText'],
      [IsHostname(), 'leyyo.core.PlainText'],
      [IsJwt(), 'leyyo.core.PlainText'],
      [IsBase64Url(), 'leyyo.core.PlainText'],
      [IsJsonText(), 'leyyo.core.PlainText'],
      [IsHttpHeaderName(), 'leyyo.core.PlainText'],
      [IsXid(), 'leyyo.core.PlainText'],
      [IsKsuid(), 'leyyo.core.PlainText'],
      [IsEmoji(), 'leyyo.core.PlainText'],
      [IsGtin(), 'leyyo.core.PlainText'],
      [IsGtin({ length: 8 }), 'leyyo.core.PlainText'],
      [IsGtin({ length: 12 }), 'leyyo.core.PlainText'],
      [IsGtin({ length: 14 }), 'leyyo.core.PlainText'],
      [IsEan13(), 'leyyo.core.PlainText'],
      [IsUpc(), 'leyyo.core.PlainText'],
      [IsIsbn(), 'leyyo.core.PlainText'],
      [IsIsbn({ version: 10 }), 'leyyo.core.PlainText'],
      [IsIsbn({ version: 13 }), 'leyyo.core.PlainText'],
      [IsIsin(), 'leyyo.core.PlainText'],
      [IsLei(), 'leyyo.core.PlainText'],
      [IsVatNumber({ country: 'DE' }), 'leyyo.core.PlainText'],
      [IsVatNumber({ country: 'TR' }), 'leyyo.core.PlainText'],
      [IsPostalCode(), 'leyyo.core.PlainText'],
      [IsPostalCode({ country: 'TR' }), 'leyyo.core.PlainText'],
      [IsPostalCode({ country: 'GB' }), 'leyyo.core.PlainText'],
      [IsCardExpiry(), 'leyyo.core.PlainText'],
      [IsLanguage(), 'leyyo.core.PlainText'],
      [IsSubdivision(), 'leyyo.core.PlainText'],
      [IsFolder(), 'leyyo.core.PlainText'],
      [IsFolder({ absolute: true }), 'leyyo.core.PlainText'],
      [IsFolder({ absolute: false }), 'leyyo.core.PlainText'],
      [IsUtf8(), 'leyyo.core.PlainText'],
      [IsLocaleDate({ format: 'DD.MM.YYYY' }), 'leyyo.core.PlainText'],
      [IsLocaleDate({ format: 'YY-M-D' }), 'leyyo.core.PlainText'],
    ];
    // Each case by its index: one without samples, or with samples that fail.
    const wrong = cases.flatMap(([rule, type], index) => {
      const { values, failing } = checkedSamples(rule, type);
      return values.length === 0 || failing.length > 0 ? [{ index, failing }] : [];
    });
    testMatch.same(wrong, []);
  });

  test('[rule-t95] samples follow the options and the kind of the value', () => {
    testMatch.same(checkedSamples(IsCountry({ alpha: 3 }), 'leyyo.core.PlainText').values, [
      'TUR',
      'DEU',
      'USA',
    ]);
    testMatch.same(checkedSamples(IsLatitude(), 'number').values, [41.0082, 39.9334]);
    testMatch.same(
      checkedSamples(IsMacAddress({ delimiter: '-' }), 'leyyo.core.PlainText').values,
      ['00-1a-2b-3c-4d-5e', '02-00-5e-10-00-01'],
    );
    testMatch.same(checkedSamples(IsLatLong({ dms: true }), 'leyyo.core.PlainText').values, []);
  });
});

describe('format types', () => {
  test('[rule-t96] Latitude and Longitude are numbers; a numeric text is read as one', () => {
    class Point {
      @Field('leyyo.rule.IsLatitude')
      lat!: number;
      @Field('leyyo.rule.IsLongitude')
      long!: number;
    }
    const point = parseInput<Point>({ lat: '41.0082', long: 28.9784 }, Point);
    testMatch.same([point.lat, point.long], [41.0082, 28.9784]);
    assert.throws(() => parseInput<Point>({ lat: 91, long: 0 }, Point), ValidationError);
  });

  test('[rule-t211] Base32, Base58 and Base64 are texts, so they work as format types', () => {
    testMatch.same(
      ['leyyo.rule.IsBase32', 'leyyo.rule.IsBase58', 'leyyo.rule.IsBase64'].map(
        (name) => formatOf(name)?.primitive,
      ),
      ['string', 'string', 'string'],
    );
    class Blob {
      @Field('leyyo.rule.IsBase32')
      b32!: string;
      @Field('leyyo.rule.IsBase58')
      b58!: string;
      @Field('leyyo.rule.IsBase64')
      b64!: string;
    }
    const blob = parseInput<Blob>({ b32: 'MZXW6YTBOI======', b58: '5Hueck2zt', b64: 'aGk=' }, Blob);
    testMatch.same([blob.b32, blob.b58, blob.b64], ['MZXW6YTBOI======', '5Hueck2zt', 'aGk=']);
    assert.throws(
      () => parseInput<Blob>({ b32: 'MZXW6YTBOI======', b58: '5Hueck2zt', b64: 'a!' }, Blob),
      ValidationError,
    );
  });

  test('[rule-t262] the numbers of rule-10 are numbers as format types; TimeZone is the one of the core', () => {
    testMatch.same(
      [
        'leyyo.rule.IsNatural',
        'leyyo.rule.IsDecimalNumber',
        'leyyo.rule.IsPercent',
        'leyyo.rule.IsMoney',
        'leyyo.rule.IsUnixTimestamp',
        'leyyo.rule.IsYearMonth',
      ].map((name) => formatOf(name)?.primitive),
      ['number', 'number', 'number', 'number', 'number', 'string'],
    );
    class Plan {
      @Field('leyyo.rule.IsPercent')
      discount!: number;
      @Field('leyyo.core.TimeZone')
      zone!: string;
    }
    const plan = parseInput<Plan>({ discount: '12.5', zone: 'Europe/Istanbul' }, Plan);
    testMatch.same([plan.discount, plan.zone], [12.5, 'Europe/Istanbul']);
    assert.throws(
      () => parseInput<Plan>({ discount: 101, zone: 'Europe/Istanbul' }, Plan),
      ValidationError,
    );
    assert.throws(
      () => parseInput<Plan>({ discount: 1, zone: 'Mars/Base' }, Plan),
      ValidationError,
    );
  });

  test('[rule-t277] the network, commerce, i18n and left-out formats are texts as format types, with their options', () => {
    const names = [
      'IsIpCidr',
      'IsHostname',
      'IsJwt',
      'IsBase64Url',
      'IsJsonText',
      'IsHttpHeaderName',
      'IsXid',
      'IsKsuid',
      'IsEmoji',
      'IsGtin',
      'IsEan13',
      'IsUpc',
      'IsIsbn',
      'IsIsin',
      'IsLei',
      'IsVatNumber',
      'IsPostalCode',
      'IsCardExpiry',
      'IsLanguage',
      'IsSubdivision',
      'IsFolder',
      'IsUtf8',
      'IsLocaleDate',
    ];
    testMatch.same(
      names.filter((name) => formatOf(`leyyo.rule.${name}`)?.primitive !== 'string'),
      [],
    );
    class Shipment {
      @Field('leyyo.rule.IsEan13')
      barcode!: string;
      @Field('leyyo.rule.IsPostalCode')
      @IsPostalCode({ country: 'TR' })
      postalCode!: string;
      @Field('leyyo.rule.IsIpCidr')
      allowedFrom!: string;
      @Field('leyyo.rule.IsLanguage')
      language!: string;
    }
    const input = {
      barcode: '9521234567899',
      postalCode: '34000',
      allowedFrom: '192.0.2.0/24',
      language: 'tr',
    };
    const shipment = parseInput<Shipment>(input, Shipment);
    testMatch.same(
      [shipment.barcode, shipment.postalCode, shipment.allowedFrom, shipment.language],
      ['9521234567899', '34000', '192.0.2.0/24', 'tr'],
    );
    for (const wrong of [
      { barcode: '9521234567890' },
      { postalCode: '82000' },
      { allowedFrom: '192.0.2.0' },
      { language: 'TR' },
    ]) {
      assert.throws(() => parseInput<Shipment>({ ...input, ...wrong }, Shipment), ValidationError);
    }
  });
});
