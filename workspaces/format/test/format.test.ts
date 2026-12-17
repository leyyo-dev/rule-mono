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
});
