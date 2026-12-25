import { afterEach, describe, test, vi } from 'vitest';
import { strict as assert } from 'node:assert';
import { testMatch, testTool } from '@leyyo/core/testing';
import {
  DeveloperError,
  Field,
  parseInput,
  Pii,
  redact,
  registry,
  ruleOf,
  transform,
  ValidationError,
} from '@leyyo/core';
import {
  After,
  BanKeysAny,
  BanKeysEvery,
  Before,
  Between,
  BetweenLength,
  CharAt,
  Contains,
  ContainsAny,
  ContainsEvery,
  EndsWith,
  Equals,
  GreaterThan,
  GreaterThanOrEqualTo,
  InRange,
  IsDivisibleBy,
  IsCardNumber,
  IsEmpty,
  IsEven,
  IsIban,
  IsIn,
  IsIp,
  IsIsoDate,
  IsIsoDateTime,
  IsIsoTime,
  IsPhoneNumber,
  IsUuid,
  IsInstanceOf,
  IsNegative,
  IsOdd,
  IsPositive,
  IsTrimmed,
  LessThan,
  LessThanOrEqualTo,
  Matches,
  Max,
  MaxDate,
  MaxItems,
  MaxLength,
  MaxLines,
  MaxWords,
  Min,
  MinDate,
  MinItems,
  MinLength,
  MinLines,
  MinWords,
  Multiline,
  NoEmptyLines,
  NotBetween,
  NotCharAt,
  NotContain,
  NotContainAny,
  NotContainEvery,
  NotDivisibleBy,
  NotDuplicated,
  NotEmpty,
  NotEndWith,
  NotEqual,
  NotIn,
  NotInRange,
  NotInstanceOf,
  NotMatch,
  NotNegative,
  NotPositive,
  NotStartWith,
  NoTabs,
  NoWhitespace,
  RequiresAny,
  CompareFields,
  RequiresEvery,
  SingleLine,
  StartsWith,
  email,
  iban,
  isoDate,
  phoneNumber,
  uuid,
} from '@leyyo/rule-validator';
import * as rules from '@leyyo/rule-validator';
import { z, zodTest } from '@leyyo/rule-zod';
import { collection } from '@leyyo/util-collection';
import en from '../src/assets/i18n/en.json' with { type: 'json' };
import {
  badOption as bad,
  guardTests,
  checkedSamples,
  part,
  passing,
  patternMatches,
  run,
  wrongOption,
  type FieldDecorator,
} from '../../../test/rules.ts';

describe('patterns of the code', () => {
  test('[rule-t240] Matches and NotMatch refuse a pattern that can backtrack exponentially when the rule is made', () => {
    for (const make of [
      () => Matches('^(a+)+$'),
      () => NotMatch(/^(\w+\s?)*$/),
      () => Matches('^(a|aa)*c$'),
    ]) {
      testMatch.same(wrongOption(make), {
        code: 'leyyo.rule.unsafe-pattern',
        rule: wrongOption(make)?.rule,
        option: 'value',
      });
    }
    assert.equal(
      wrongOption(() => Matches('^[a-z]+(-[a-z]+)*$')),
      undefined,
    );
    assert.equal(
      wrongOption(() => NotMatch(/^\d{1,3}(\.\d{1,3}){3}$/)),
      undefined,
    );
  });
});

describe('a pattern the developer measured', () => {
  test('[rule-t298] checked.reason lets a refused pattern run, and is needed', () => {
    const pattern = '^(a+)+$';
    const checked = { reason: 'the field takes 10 characters' };
    assert.equal(
      wrongOption(() => Matches({ pattern, checked })),
      undefined,
    );
    assert.equal(
      wrongOption(() => NotMatch({ pattern: /^(a+)+$/, checked })),
      undefined,
    );
    for (const make of [
      () => Matches({ pattern, checked: { reason: ' ' } }),
      () => Matches({ pattern } as never),
      () => NotMatch({ pattern: '(', checked }),
    ]) {
      assert.equal(wrongOption(make)?.code, 'leyyo.rule.invalid-option');
    }
    testMatch.same(passing(Matches({ pattern, checked }), ['aa', 'ab']), ['aa']);
    testMatch.same(passing(NotMatch({ pattern, checked }), ['aa', 'ab']), ['ab']);
  });
});

describe('general', () => {
  test('[rule-t142] NotEmpty refuses missing values, blank texts and empty collections', () => {
    assert.equal(run(NotEmpty(), undefined), 'Must not be empty');
    testMatch.same(passing(NotEmpty(), [null, '', '  \n', [], new Set(), new Map(), {}]), []);
    assert.equal(passing(NotEmpty(), ['a', [1], { a: 1 }, 0, false, new Date()]).length, 6);
  });

  test('[rule-t143] IsEmpty takes blank texts and empty collections only', () => {
    assert.equal(passing(IsEmpty(), ['', ' \t', [], new Set(), new Map(), {}]).length, 6);
    testMatch.same(passing(IsEmpty(), ['a', [1], { a: 1 }, 0, false]), []);
    assert.equal(run(IsEmpty(), undefined), undefined);
  });
});

describe('number', () => {
  test('[rule-t144] Min and Max include their limits; other types fail', () => {
    testMatch.same(passing(Min(3), [2, 3, 4, 3n, 2n, '5', Number.NaN]), [3, 4, 3n]);
    testMatch.same(passing(Max(3), [2, 3, 4, 4n]), [2, 3]);
    assert.equal(run(Min(3), 1), 'Must be at least 3');
  });

  test('[rule-t145] signs', () => {
    const values = [-1, 0, 1];
    testMatch.same(passing(IsPositive(), values), [1]);
    testMatch.same(passing(IsNegative(), values), [-1]);
    testMatch.same(passing(NotPositive(), values), [-1, 0]);
    testMatch.same(passing(NotNegative(), values), [0, 1]);
  });

  test('[rule-t146] divisibility, also for negative numbers and bigints', () => {
    testMatch.same(passing(IsDivisibleBy(3), [6, -9, 7, 1.5, 12n]), [6, -9, 12n]);
    testMatch.same(passing(NotDivisibleBy(3), [6, 7, -7, 13n]), [7, -7, 13n]);
    testMatch.same(passing(IsEven(), [2, -2, 3, -3, 2.5, 4n]), [2, -2, 4n]);
    testMatch.same(passing(IsOdd(), [3, -3, 2, 2.5, 5n]), [3, -3, 5n]);
  });

  test('[rule-t147] zod decides for numbers: no infinities, float divisors work', () => {
    testMatch.same(passing(Min(5), [Number.POSITIVE_INFINITY, 6]), [6]);
    testMatch.same(passing(IsPositive(), [Number.POSITIVE_INFINITY, 1]), [1]);
    testMatch.same(passing(IsDivisibleBy(0.1), [0.3, 0.35]), [0.3]);
    testMatch.same(passing(GreaterThan(1), [Number.POSITIVE_INFINITY, 2, 2n]), [2, 2n]);
  });
});

describe('compare', () => {
  test('[rule-t148] numbers, texts and dates against a limit of the same kind', () => {
    testMatch.same(passing(GreaterThan(5), [5, 6, 6n, '7']), [6, 6n]);
    testMatch.same(passing(GreaterThanOrEqualTo('m'), ['a', 'm', 'z', 13]), ['m', 'z']);
    const limit = new Date('2026-01-01T00:00:00Z');
    assert.equal(
      passing(LessThan(limit), [new Date('2025-12-31T23:59:59Z'), limit, '2025-01-01']).length,
      1,
    );
    testMatch.same(passing(LessThanOrEqualTo(limit), [limit]), [limit]);
    assert.equal(run(GreaterThan(5), 1), 'Must be greater than 5');
  });

  test('[rule-t149] Between and NotBetween include both ends', () => {
    testMatch.same(passing(Between({ min: 1, max: 3 }), [0, 1, 2, 3, 4, '2']), [1, 2, 3]);
    testMatch.same(passing(NotBetween({ min: 1, max: 3 }), [0, 1, 3, 4, '9']), [0, 4]);
    assert.equal(run(Between({ min: 1, max: 3 }), 9), 'Must be between 1 and 3');
  });

  test('[rule-t150] Equals and NotEqual compare deeply', () => {
    assert.equal(
      passing(Equals({ a: [1, new Date(0)] }), [{ a: [1, new Date(0)] }, { a: [1] }]).length,
      1,
    );
    assert.equal(passing(Equals(new Set([1, 2])), [new Set([2, 1]), new Set([1])]).length, 1);
    assert.equal(
      passing(Equals(new Map([['a', 1]])), [new Map([['a', 1]]), new Map([['a', 2]])]).length,
      1,
    );
    testMatch.same(passing(Equals(5), [5, 5n, '5']), [5, 5n]);
    assert.equal(passing(Equals(/a/i), [/a/i, /a/]).length, 1);
    testMatch.same(passing(NotEqual('x'), ['x', 'y']), ['y']);
  });

  test('[rule-t151] IsIn and NotIn check filled values', () => {
    testMatch.same(passing(IsIn(['tr', 'en']), ['tr', 'de']), ['tr']);
    testMatch.same(passing(NotIn(['tr', 'en']), ['tr', 'de']), ['de']);
    assert.equal(run(IsIn(['tr', 'en']), 'de'), 'Must be one of tr, en');
  });
});

describe('string', () => {
  test('[rule-t152] lengths', () => {
    testMatch.same(passing(MinLength(2), ['a', 'ab', 12]), ['ab']);
    testMatch.same(passing(MaxLength(2), ['ab', 'abc']), ['ab']);
    testMatch.same(passing(BetweenLength({ min: 0, max: 1 }), ['', 'a', 'ab']), ['', 'a']);
  });

  test('[rule-t153] patterns; the g flag does not carry over between checks', () => {
    const global = Matches(/^a/g);
    testMatch.same(passing(global, ['ab', 'ab', 'b']), ['ab', 'ab']);
    testMatch.same(passing(Matches('^[0-9]+$'), ['12', '1a']), ['12']);
    testMatch.same(passing(NotMatch(/x/), ['abc', 'xyz']), ['abc']);
  });

  test('[rule-t154] starts, ends, contains and characters at an index', () => {
    testMatch.same(passing(StartsWith('ab'), ['abc', 'cab']), ['abc']);
    testMatch.same(passing(NotStartWith('ab'), ['abc', 'cab']), ['cab']);
    testMatch.same(passing(EndsWith('ab'), ['cab', 'abc']), ['cab']);
    testMatch.same(passing(NotEndWith('ab'), ['cab', 'abc']), ['abc']);
    testMatch.same(passing(Contains('b'), ['abc', 'ac']), ['abc']);
    testMatch.same(passing(NotContain('b'), ['abc', 'ac']), ['ac']);
    testMatch.same(passing(CharAt({ char: 'b', index: 1 }), ['abc', 'bac', 'a']), ['abc']);
    testMatch.same(passing(NotCharAt({ char: 'b', index: 1 }), ['abc', 'bac', 'a']), ['bac', 'a']);
  });

  test('[rule-t155] white space, trimming and tabs', () => {
    testMatch.same(passing(IsTrimmed(), ['a', ' a', 'a ']), ['a']);
    testMatch.same(passing(IsTrimmed('start'), ['a ', ' a']), ['a ']);
    testMatch.same(passing(IsTrimmed('end'), [' a', 'a ']), [' a']);
    testMatch.same(passing(NoTabs(), ['a b', 'a\tb']), ['a b']);
    testMatch.same(passing(NoWhitespace(), ['ab', 'a b', 'a\nb']), ['ab']);
  });

  test('[rule-t156] lines: \\n, \\r\\n and \\r all break a line', () => {
    testMatch.same(passing(SingleLine(), ['a', 'a\nb', 'a\r\nb', 'a\rb']), ['a']);
    testMatch.same(passing(Multiline(), ['a', 'a\nb']), ['a\nb']);
    testMatch.same(passing(NoEmptyLines(), ['a\nb', 'a\n\nb', 'a\n  \nb', '']), ['a\nb', '']);
    testMatch.same(passing(MinLines(2), ['a', 'a\nb']), ['a\nb']);
    testMatch.same(passing(MaxLines(2), ['a\nb', 'a\nb\nc']), ['a\nb']);
  });

  test('[rule-t157] words', () => {
    testMatch.same(passing(MinWords(2), ['one', ' one  two ']), [' one  two ']);
    testMatch.same(passing(MaxWords(2), ['one two', 'one two three']), ['one two']);
  });
});

describe('list', () => {
  test('[rule-t158] sizes of arrays, sets, maps and objects; an empty one is counted too', () => {
    assert.equal(
      passing(MinItems(1), [[], [1], new Set([1]), new Map([[1, 1]]), { a: 1 }, {}, 'a']).length,
      4,
    );
    testMatch.same(passing(MaxItems(1), [[1], [1, 2]]), [[1]]);
  });

  test('[rule-t159] duplicates, by the whole item or by a key', () => {
    testMatch.same(
      passing(NotDuplicated(), [
        [1, 2],
        [1, 1],
        [{ a: 1 }, { a: 1 }],
      ]),
      [[1, 2]],
    );
    const byId = NotDuplicated({ by: (i) => (i as { id: number }).id });
    assert.equal(
      passing(byId, [
        [{ id: 1 }, { id: 2 }],
        [{ id: 1 }, { id: 1, x: 2 }],
      ]).length,
      1,
    );
  });

  test('[rule-t160] items an array or a set contains', () => {
    assert.equal(passing(ContainsAny([1, 2]), [[2, 3], [3], new Set([1])]).length, 2);
    testMatch.same(passing(ContainsEvery([1, 2]), [[1, 2, 3], [1]]), [[1, 2, 3]]);
    testMatch.same(passing(NotContainAny([1, 2]), [[3], [2, 3]]), [[3]]);
    testMatch.same(passing(NotContainEvery([1, 2]), [[1], [1, 2]]), [[1]]);
  });

  test('[rule-t161] keys of an object or a map', () => {
    assert.equal(
      passing(RequiresAny(['a', 'b']), [{ a: 1 }, { c: 1 }, new Map([['b', 1]])]).length,
      2,
    );
    assert.equal(passing(RequiresEvery(['a', 'b']), [{ a: 1, b: 2 }, { a: 1 }]).length, 1);
    testMatch.same(passing(BanKeysAny(['a', 'b']), [{ c: 1 }, { a: 1 }]), [{ c: 1 }]);
    testMatch.same(passing(BanKeysEvery(['a', 'b']), [{ a: 1 }, { a: 1, b: 2 }]), [{ a: 1 }]);
  });

  test('[rule-t162] instances of classes', () => {
    class Animal {
      readonly legs: number = 4;
    }
    class Dog extends Animal {}
    assert.equal(passing(IsInstanceOf([Animal]), [new Dog(), {}, 'a']).length, 1);
    assert.equal(passing(NotInstanceOf([Dog]), [new Animal(), new Dog()]).length, 1);
  });
});

describe('date', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test('[rule-t163] MinDate and MaxDate include their limits; other values fail', () => {
    const limit = new Date('2026-01-01T00:00:00Z');
    testMatch.same(passing(MinDate(limit), [limit, new Date('2025-01-01'), '2027-01-01']), [limit]);
    testMatch.same(passing(MaxDate(limit), [limit, new Date('2027-01-01')]), [limit]);
  });

  test('[rule-t164] After and Before measure from now, with an optional edge', () => {
    vi.useFakeTimers({ now: new Date('2026-03-31T10:00:00Z') });
    const inAnHour = After({ amount: 1, unit: 'hour' });
    assert.equal(
      passing(inAnHour, [new Date('2026-03-31T11:00:00Z'), new Date('2026-03-31T10:59:59Z')])
        .length,
      1,
    );
    // From the start of tomorrow on.
    const tomorrow = After({ amount: 1, unit: 'day', edge: ['start', 'day'] });
    assert.equal(
      passing(tomorrow, [new Date('2026-04-01T00:00:00Z'), new Date('2026-03-31T23:59:59Z')])
        .length,
      1,
    );
    // A month back from March 31 is February 28, not March 3.
    const monthAgo = Before({ amount: 1, unit: 'month' });
    assert.equal(
      passing(monthAgo, [new Date('2026-02-28T10:00:00Z'), new Date('2026-03-01T00:00:00Z')])
        .length,
      1,
    );
    const lastWeek = Before({ amount: 0, unit: 'day', edge: ['start', 'week'] });
    // 2026-03-31 is a Tuesday; the ISO week started on Monday the 30th.
    assert.equal(
      passing(lastWeek, [new Date('2026-03-30T00:00:00Z'), new Date('2026-03-30T00:00:01Z')])
        .length,
      1,
    );
    const endOfYear = Before({ amount: 0, unit: 'day', edge: ['end', 'year'] });
    assert.equal(
      passing(endOfYear, [new Date('2026-12-31T23:59:59.999Z'), new Date('2027-01-01T00:00:00Z')])
        .length,
      1,
    );
  });

  test('[rule-t165] parts of a date in UTC, months and days from 1, weeks ISO', () => {
    const tuesday = new Date('2026-03-31T10:00:00Z');
    const part = (p: Parameters<typeof InRange>[0]['part'], value: number): boolean =>
      run(InRange({ part: p, equals: value }), tuesday) === undefined;
    assert.equal(part('month', 3), true);
    assert.equal(part('quarter', 1), true);
    assert.equal(part('month-of-quarter', 3), true);
    assert.equal(part('day-of-week', 2), true);
    assert.equal(part('day-of-year', 90), true);
    assert.equal(part('week', 14), true);
    assert.equal(part('week-of-month', 5), true);
    assert.equal(part('hour', 10), true);
    assert.equal(
      run(InRange({ part: 'week', equals: 1 }), new Date('2026-01-01T00:00:00Z')),
      undefined,
    );
    assert.equal(
      run(InRange({ part: 'week', equals: 53 }), new Date('2021-01-01T00:00:00Z')),
      undefined,
    );
  });

  test('[rule-t166] conditions on a part', () => {
    const weekday = InRange({ part: 'day-of-week', between: [1, 5] });
    assert.equal(passing(weekday, [new Date('2026-03-31'), new Date('2026-04-04')]).length, 1);
    const notNight = NotInRange({ part: 'hour', between: [0, 6] });
    assert.equal(
      passing(notNight, [new Date('2026-03-31T03:00:00Z'), new Date('2026-03-31T12:00:00Z')])
        .length,
      1,
    );
    const day = new Date('2026-03-31T10:00:00Z');
    assert.equal(run(InRange({ part: 'hour', not: 10 }), day), 'Its hour must meet the condition');
    assert.equal(run(InRange({ part: 'hour', greaterThan: 9 }), day), undefined);
    assert.notEqual(run(InRange({ part: 'hour', lessThan: 10 }), day), undefined);
    assert.equal(run(InRange({ part: 'hour', in: [9, 10] }), day), undefined);
    assert.notEqual(run(InRange({ part: 'hour', notIn: [10] }), day), undefined);
    assert.equal(run(InRange({ part: 'hour', notBetween: [11, 23] }), day), undefined);
    assert.equal(run(InRange({ part: 'year', equals: 2026 }), day), undefined);
    assert.equal(run(InRange({ part: 'day', equals: 31 }), day), undefined);
    assert.equal(run(InRange({ part: 'minute', equals: 0 }), day), undefined);
    assert.equal(run(InRange({ part: 'second', equals: 0 }), day), undefined);
    assert.equal(run(InRange({ part: 'millisecond', equals: 0 }), day), undefined);
  });
});

describe('format', () => {
  test('[rule-t167] IBANs with right check digits, optionally of some countries', () => {
    const valid = [
      'TR330006100519786457841326',
      'DE89370400440532013000',
      'GB82WEST12345698765432',
    ];
    testMatch.same(passing(IsIban(), valid), valid);
    testMatch.same(
      passing(IsIban(), [
        'DE89370400440532013001',
        'de89370400440532013000',
        'DE89 3704 0044 0532 0130 00',
        89,
      ]),
      [],
    );
    testMatch.same(passing(IsIban({ countries: ['TR'] }), valid), ['TR330006100519786457841326']);
    assert.equal(run(IsIban({ countries: ['TR'] }), 'DE89370400440532013000'), 'Must be an IBAN');
  });

  test('[rule-t168] card numbers with a right Luhn digit', () => {
    assert.equal(passing(IsCardNumber(), ['4111111111111111', '5500005555555559']).length, 2);
    testMatch.same(
      passing(IsCardNumber(), [
        '4111111111111112',
        '4111',
        '4111 1111 1111 1111',
        4111111111111111,
      ]),
      [],
    );
  });

  test('[rule-t169] UUIDs, optionally of one version', () => {
    const v4 = '550e8400-e29b-41d4-a716-446655440000';
    const v7 = '0192f0c1-8d3a-7cc2-9b1e-3f4a5b6c7d8e';
    assert.equal(passing(IsUuid(), [v4, v4.toUpperCase(), v7]).length, 3);
    testMatch.same(
      passing(IsUuid(), ['550e8400-e29b-41d4-c716-446655440000', v4.replaceAll('-', ''), 42]),
      [],
    );
    testMatch.same(passing(IsUuid({ version: 7 }), [v4, v7]), [v7]);
    // A reserved id passes any version (util-195).
    const reserved = '00000000-0000-0000-0000-000000000001';
    testMatch.same(passing(IsUuid({ version: 7 }), [reserved]), [reserved]);
    testMatch.same(passing(IsUuid(), [reserved]), [reserved]);
  });

  test('[rule-t170] IP addresses, optionally of one version', () => {
    const v4 = '192.168.1.1';
    const v6 = '2001:db8::8a2e:370:7334';
    assert.equal(passing(IsIp(), [v4, v6, '::1', '::ffff:192.168.1.1']).length, 4);
    testMatch.same(passing(IsIp(), ['256.1.1.1', '01.1.1.1', '10.0.0.0/8', '10.0.0.1:80']), []);
    testMatch.same(passing(IsIp({ version: 4 }), [v4, v6]), [v4]);
    testMatch.same(passing(IsIp({ version: 6 }), [v4, v6]), [v6]);
  });

  test('[rule-t171] phone numbers in the E.164 form', () => {
    assert.equal(passing(IsPhoneNumber(), ['+905321234567', '+14155552671']).length, 2);
    testMatch.same(
      passing(IsPhoneNumber(), ['905321234567', '+0123456789', '+90 532 123 45 67', 905321234567]),
      [],
    );
  });

  test('[rule-t172] ISO dates, times and moments in UTC', () => {
    assert.equal(passing(IsIsoDate(), ['2026-10-30', '2024-02-29']).length, 2);
    testMatch.same(passing(IsIsoDate(), ['2025-02-29', '2026-1-3', '2026-10-30T00:00:00Z']), []);
    assert.equal(passing(IsIsoTime(), ['13:45', '13:45:10', '13:45:10.123']).length, 3);
    testMatch.same(passing(IsIsoTime(), ['24:00:00', '13:45:10Z', '1:45']), []);
    const utc = '2026-10-30T13:45:10Z';
    const istanbul = '2026-10-30T16:45:10+03:00';
    testMatch.same(passing(IsIsoDateTime(), [utc, '2026-10-30T13:45:10.123Z', istanbul]), [
      utc,
      '2026-10-30T13:45:10.123Z',
    ]);
    assert.equal(passing(IsIsoDateTime({ offset: true }), [utc, istanbul]).length, 2);
    testMatch.same(
      passing(IsIsoDateTime({ offset: true }), ['2026-10-30T13:45:10', '2026-02-30T13:45:10Z']),
      [],
    );
  });
});

describe('options', () => {
  test('[rule-t173] counts, numbers and divisors are checked where the rule is used', () => {
    testMatch.same(
      wrongOption(() => MinLength(-1)),
      bad('MinLength'),
    );
    testMatch.same(
      wrongOption(() => MaxItems(1.5)),
      bad('MaxItems'),
    );
    testMatch.same(
      wrongOption(() => Min(Number.NaN)),
      bad('Min'),
    );
    testMatch.same(
      wrongOption(() => IsDivisibleBy(0)),
      bad('IsDivisibleBy'),
    );
    testMatch.same(
      wrongOption(() => BetweenLength({ min: 5, max: 2 })),
      bad('BetweenLength', 'min'),
    );
    assert.equal(
      wrongOption(() => MinLength(0)),
      undefined,
    );
  });

  test('[rule-t174] ranges, lists, texts, patterns, dates and countries', () => {
    testMatch.same(
      wrongOption(() => Between({ min: 1, max: 'z' })),
      bad('Between', 'max'),
    );
    testMatch.same(
      wrongOption(() => Between({ min: 9, max: 1 })),
      bad('Between', 'min'),
    );
    testMatch.same(
      wrongOption(() => IsIn([])),
      bad('IsIn'),
    );
    testMatch.same(
      wrongOption(() => StartsWith('')),
      bad('StartsWith'),
    );
    testMatch.same(
      wrongOption(() => Matches('(')),
      bad('Matches'),
    );
    testMatch.same(
      wrongOption(() => CharAt({ char: 'ab', index: 0 })),
      bad('CharAt', 'char'),
    );
    testMatch.same(
      wrongOption(() => MinDate(new Date('x'))),
      bad('MinDate'),
    );
    testMatch.same(
      wrongOption(() => IsIban({ countries: ['tr'] })),
      bad('IsIban', 'countries'),
    );
    assert.equal(
      wrongOption(() => Between({ min: 'a', max: 'z' })),
      undefined,
    );
  });

  test('[rule-t175] versions and flags of the formats', () => {
    testMatch.same(
      wrongOption(() => IsUuid({ version: 9 })),
      bad('IsUuid', 'version'),
    );
    testMatch.same(
      wrongOption(() => IsIp({ version: 5 as 4 })),
      bad('IsIp', 'version'),
    );
    testMatch.same(
      wrongOption(() => IsIsoDateTime({ offset: 'yes' as unknown as boolean })),
      bad('IsIsoDateTime', 'offset'),
    );
    assert.equal(
      wrongOption(() => IsUuid({ version: 4 })),
      undefined,
    );
  });

  test('[rule-t176] relative times take whole amounts, known units and edges; ranges known parts', () => {
    testMatch.same(
      wrongOption(() => After({ amount: 1.5, unit: 'hour' })),
      bad('After', 'amount'),
    );
    testMatch.same(
      wrongOption(() => Before({ amount: 1, unit: 'decade' as 'year' })),
      bad('Before', 'unit'),
    );
    testMatch.same(
      wrongOption(() => After({ amount: 1, unit: 'day', edge: ['middle' as 'start', 'day'] })),
      bad('After', 'edge'),
    );
    testMatch.same(
      wrongOption(() => InRange({ part: 'era' as 'year', equals: 1 })),
      bad('InRange', 'part'),
    );
    assert.equal(
      wrongOption(() => NotInRange({ part: 'hour', between: [0, 6] })),
      undefined,
    );
  });
});

describe('package', () => {
  guardTests('1.9', '@leyyo/rule-validator', () => import('@leyyo/rule-validator'), [
    '@leyyo/core',
    '@leyyo/rule',
    '@leyyo/rule-zod',
  ]);
});

describe('json schema', () => {
  test('[rule-t177] the keyword follows the kind of the value the rule sees', () => {
    testMatch.same(part(NotEmpty(), 'leyyo.core.PlainText'), { minLength: 1, pattern: '\\S' });
    testMatch.same(part(NotEmpty(), 'string[]'), { minItems: 1 });
    testMatch.same(part(NotEmpty(), 'Record<string, number>'), { minProperties: 1 });
    testMatch.same(part(MinItems(2), 'Set<string>'), { minItems: 2 });
    testMatch.same(part(MaxItems(3), 'Map<string, number> | undefined'), { maxProperties: 3 });
    testMatch.same(part(Min(1), 'leyyo.core.Integer'), { minimum: 1 });
    testMatch.same(part(MinLength(2), "'red' | 'green'"), { minLength: 2 });
    assert.equal(part(Min(1), 'bigint'), undefined);
    assert.equal(part(MinLength(2), 'date'), undefined);
    assert.equal(part(GreaterThan('m'), 'leyyo.core.PlainText'), undefined);
    testMatch.same(part(GreaterThan(5), 'number'), { exclusiveMinimum: 5 });
    testMatch.same(part(NotBetween({ min: 1, max: 9 }), 'leyyo.core.Integer'), {
      anyOf: [{ exclusiveMaximum: 1 }, { exclusiveMinimum: 9 }],
    });
    testMatch.same(part(IsOdd(), 'leyyo.core.Integer'), { multipleOf: 1, not: { multipleOf: 2 } });
  });

  test('[rule-t178] patterns of texts say what the validator checks', () => {
    const starts = part(StartsWith('a.b'), 'leyyo.core.PlainText');
    testMatch.same(starts, { pattern: '^a\\.b' });
    assert.equal(patternMatches(starts, 'a.bc'), true);
    assert.equal(patternMatches(starts, 'axbc'), false);
    testMatch.same(part(NotContain('x'), 'leyyo.core.PlainText'), { not: { pattern: 'x' } });
    testMatch.same(part(Matches(/^\d+$/), 'leyyo.core.PlainText'), { pattern: '^\\d+$' });
    assert.equal(part(Matches(/^a/i), 'leyyo.core.PlainText'), undefined);
    const charAt = part(CharAt({ char: '-', index: 3 }), 'leyyo.core.PlainText');
    assert.equal(patternMatches(charAt, 'abc-d'), true);
    assert.equal(patternMatches(charAt, 'ab-cd'), false);
    const trimmed = part(IsTrimmed(), 'leyyo.core.PlainText');
    testMatch.same(
      ['', 'a', 'a b'].map((t) => patternMatches(trimmed, t)),
      [true, true, true],
    );
    testMatch.same(
      [' a', 'a ', '\na'].map((t) => patternMatches(trimmed, t)),
      [false, false, false],
    );
    assert.equal(part(MaxWords(5), 'leyyo.core.PlainText'), undefined);
  });

  test('[rule-t179] formats come from zod, without its own format names', () => {
    const uuid = part(IsUuid({ version: 7 }), 'leyyo.core.PlainText');
    assert.equal(uuid?.['format'], 'uuid');
    assert.equal(patternMatches(uuid, '0192f0c1-8d3a-7cc2-9b1e-3f4a5b6c7d8e'), true);
    assert.equal(patternMatches(uuid, '550e8400-e29b-41d4-a716-446655440000'), false);
    const phone = part(IsPhoneNumber(), 'leyyo.core.PlainText');
    testMatch.same(phone, { pattern: '^\\+[1-9]\\d{6,14}$' });
    assert.equal(part(IsIp({ version: 4 }), 'leyyo.core.PlainText')?.['format'], 'ipv4');
    assert.equal(
      (part(IsIp(), 'leyyo.core.PlainText')?.['anyOf'] as unknown[] | undefined)?.length,
      2,
    );
    assert.equal(part(IsIsoDate(), 'leyyo.core.PlainText')?.['format'], 'date');
    assert.ok(!('format' in (part(IsIsoTime(), 'leyyo.core.PlainText') ?? {})));
    assert.equal(
      patternMatches(part(IsIban(), 'leyyo.core.PlainText'), 'TR330006100519786457841326'),
      true,
    );
  });

  test('[rule-t180] values, lists and keys; values JSON cannot write give nothing', () => {
    testMatch.same(part(Equals('a'), 'leyyo.core.PlainText'), { const: 'a' });
    testMatch.same(part(NotIn([1, 2]), 'leyyo.core.Integer'), { not: { enum: [1, 2] } });
    assert.equal(part(Equals(new Date(0)), 'date'), undefined);
    assert.equal(part(IsIn([1n]), 'bigint'), undefined);
    testMatch.same(part(ContainsEvery(['a', 'b']), 'string[]'), {
      allOf: [{ contains: { const: 'a' } }, { contains: { const: 'b' } }],
    });
    testMatch.same(part(NotContainAny(['x']), 'string[]'), {
      not: { contains: { enum: ['x'] } },
    });
    testMatch.same(part(NotDuplicated(), 'string[]'), { uniqueItems: true });
    assert.equal(part(NotDuplicated({ by: (i) => i }), 'string[]'), undefined);
    testMatch.same(part(RequiresAny(['a', 'b']), 'Record<string, string>'), {
      anyOf: [{ required: ['a'] }, { required: ['b'] }],
    });
    assert.equal(part(IsInstanceOf([Date]), 'unknown'), undefined);
    assert.equal(part(MinDate(new Date(0)), 'date'), undefined);
  });

  test('[rule-t181] a scoped rule sees the item, key or value type, and checks each part', () => {
    testMatch.same(part(MinLength.items(3), 'string[] | undefined'), { minLength: 3 });
    testMatch.same(part(Min.values(1), 'Record<string, leyyo.core.Integer>'), { minimum: 1 });
    testMatch.same(part(StartsWith.keys('x-'), 'Map<string, number>'), { pattern: '^x-' });
    class Tags {
      @Field('string[]')
      @MinLength.items(3)
      tags!: string[];
    }
    testMatch.same(parseInput<Tags>({ tags: ['abc', 'abcd'] }, Tags).tags, ['abc', 'abcd']);
    assert.throws(() => parseInput({ tags: ['abc', 'ab'] }, Tags), ValidationError);
  });

  test('[rule-t182] a decorator on a field checks the input and gives its keyword (site validators)', () => {
    // leyyo-sample-start: rule#3
    class BikeModelDto {
      @Field('string')
      @MaxLength(200)
      name!: string;
    }
    // leyyo-sample-end
    assert.equal(
      parseInput<BikeModelDto>({ name: 'a'.repeat(200) }, BikeModelDto).name.length,
      200,
    );
    assert.throws(() => parseInput({ name: 'a'.repeat(201) }, BikeModelDto), ValidationError);
    testMatch.same(part(MaxLength(200), 'string'), { maxLength: 200 });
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

  test('[rule-t183] every validator has an en text under its name, and no text is left over', () => {
    assert.ok(fqns.length > 0);
    const names = fqns.map((f) => f.slice(f.lastIndexOf('.') + 1)).sort();
    const keys = Object.keys(texts);
    testMatch.same(keys.filter((k) => !k.includes('#')).sort(), names);
    // A text of a variant (`IsTrimmed#start`) belongs to a validator of the package.
    for (const key of keys.filter((k) => k.includes('#'))) {
      assert.ok(names.includes(key.slice(0, key.indexOf('#'))), key);
    }
  });
});

describe('samples', () => {
  test('[rule-t184] every sample of a format rule passes the rule with its options', () => {
    const cases: [FieldDecorator, string][] = [
      [IsUuid({ version: 7 }), 'leyyo.core.PlainText'],
      [IsPhoneNumber(), 'leyyo.core.PlainText'],
      [IsIsoTime(), 'leyyo.core.PlainText'],
      [IsIban(), 'leyyo.core.PlainText'],
      [IsIban({ countries: ['TR'] }), 'leyyo.core.PlainText'],
      [IsCardNumber(), 'leyyo.core.PlainText'],
    ];
    // Each case by its index: one without samples, or with samples that fail.
    const wrong = cases.flatMap(([rule, type], index) => {
      const { values, failing } = checkedSamples(rule, type);
      return values.length === 0 || failing.length > 0 ? [{ index, failing }] : [];
    });
    testMatch.same(wrong, []);
  });

  test('[rule-t185] samples follow the options and the kind of the value', () => {
    testMatch.same(checkedSamples(IsIban({ countries: ['TR'] }), 'leyyo.core.PlainText').values, [
      'TR330006100519786457841326',
    ]);
    testMatch.same(
      checkedSamples(IsIban({ countries: ['FR'] }), 'leyyo.core.PlainText').values,
      [],
    );
    // A standard format says enough: the document makes a value per field.
    testMatch.same(checkedSamples(IsUuid(), 'leyyo.core.PlainText').values, []);
    testMatch.same(checkedSamples(IsIp(), 'leyyo.core.PlainText').values, []);
    testMatch.same(checkedSamples(IsIsoDateTime(), 'leyyo.core.PlainText').values, []);
    testMatch.same(checkedSamples(IsUuid({ version: 7 }), 'string[]').values, []);
  });
});

describe('hardening', () => {
  test('[rule-t186] the zod schemas are kept by equal options, at most 256 of them', () => {
    const build = vi.fn((range: { min: number }) => z.number().gte(range.min));
    const test = zodTest(build);
    for (let index = 0; index < 1000; index++) {
      assert.equal(test(5, { min: 1 }), true);
    }
    assert.equal(build.mock.calls.length, 1);
    for (let index = 0; index < 300; index++) {
      test(5, { min: index + 2 });
    }
    assert.equal(build.mock.calls.length, 301);
    test(5, { min: 1 });
    assert.equal(build.mock.calls.length, 302);
  });

  test('[rule-t187] NotDuplicated compares in one pass, also for objects', () => {
    const list = Array.from({ length: 2000 }, (_v, index) => ({ id: index }));
    const isEqual = vi.spyOn(collection, 'isEqual');
    try {
      assert.equal(run(NotDuplicated(), list), undefined);
      assert.ok(isEqual.mock.calls.length < list.length);
      assert.equal(run(NotDuplicated(), [...list, { id: 7 }]), 'Must not have duplicate items');
    } finally {
      isEqual.mockRestore();
    }
    // Two invalid dates share a deep key, yet differ.
    assert.equal(run(NotDuplicated(), [new Date(Number.NaN), new Date(Number.NaN)]), undefined);
    assert.equal(run(NotDuplicated(), [5, 5n]), 'Must not have duplicate items');
  });

  test('[rule-t188] messages show bigints, sets and maps inside objects without failing', () => {
    assert.equal(
      run(ContainsAny([{ a: 1n, s: new Set([1]), m: new Map([['k', 2]]) }]), []),
      'Must contain one of {"a":"1","s":[1],"m":[["k",2]]}',
    );
  });

  test('[rule-t189] InRange and NotInRange take exactly one condition of the right shape', () => {
    const range = (options: object) => () => InRange({ part: 'hour', ...options } as never);
    testMatch.same(wrongOption(range({})), bad('InRange', 'condition'));
    testMatch.same(wrongOption(range({ equals: 1, not: 2 })), bad('InRange', 'condition'));
    testMatch.same(wrongOption(range({ equals: '1' })), bad('InRange', 'equals'));
    testMatch.same(wrongOption(range({ in: [] })), bad('InRange', 'in'));
    testMatch.same(wrongOption(range({ between: [6, 1] })), bad('InRange', 'between'));
    testMatch.same(
      wrongOption(() => NotInRange({ part: 'hour', notBetween: [1] as never })),
      bad('NotInRange', 'notBetween'),
    );
    assert.equal(wrongOption(range({ notIn: [1, 2] })), undefined);
  });

  test('[rule-t228] IsTrimmed says which side its text names (rule-16)', () => {
    assert.equal(run(IsTrimmed(), ' a'), 'Must have no white space at the start or the end');
    assert.equal(run(IsTrimmed('start'), ' a'), 'Must have no white space at the start');
    assert.equal(run(IsTrimmed('end'), 'a '), 'Must have no white space at the end');
  });

  test('[rule-t190] IsTrimmed takes only start, end or both', () => {
    testMatch.same(
      wrongOption(() => IsTrimmed('x' as never)),
      bad('IsTrimmed', 'value'),
    );
    assert.equal(
      wrongOption(() => IsTrimmed('start')),
      undefined,
    );
  });
});

describe('canonical forms', () => {
  test('[rule-t191] the format validators name their canonical pipes', () => {
    const canonicalOf = (decorator: unknown): unknown =>
      (ruleOf(decorator)?.spec as { canonical?: string } | undefined)?.canonical;
    testMatch.same([IsIban(), IsUuid(), IsPhoneNumber(), IsIsoDate()].map(canonicalOf), [
      'leyyo.rule.ToIban',
      'leyyo.rule.ToUuid',
      'leyyo.rule.ToPhoneNumber',
      'leyyo.rule.ToIsoDate',
    ]);
  });

  test('[rule-t192] iban.parse takes the spaces out and upper-cases it; a wrong one fails', () => {
    testMatch.same(iban.parse(' tr33 0006 1005 1978 6457 8413 26 '), 'TR330006100519786457841326');
    assert.throws(() => iban.parse('TR00 0000'), ValidationError);
    assert.throws(
      () => iban.parse('TR330006100519786457841326', { countries: ['DE'] }),
      ValidationError,
    );
  });

  test('[rule-t193] phoneNumber.parse strips the separators; a national form still fails', () => {
    testMatch.same(phoneNumber.parse('+90 (555) 123-45-67'), '+905551234567');
    assert.throws(() => phoneNumber.parse('0555 123 45 67'), ValidationError);
  });

  test('[rule-t194] isoDate.parse takes a Date or a date-time as its date in UTC', () => {
    testMatch.same(isoDate.parse(new Date(Date.UTC(2026, 10, 17, 23, 30))), '2026-11-17');
    testMatch.same(isoDate.parse('2026-11-17T23:30:00-03:00'), '2026-11-18');
    testMatch.same(isoDate.parse(' 2026-11-17 '), '2026-11-17');
  });

  test('[rule-t219] isoDate.parse reads a date-time without an offset as UTC, whatever the server zone', () => {
    const zone = process.env['TZ'];
    process.env['TZ'] = 'America/Sao_Paulo';
    try {
      testMatch.same(isoDate.parse('2026-11-17T23:30'), '2026-11-17');
      testMatch.same(isoDate.parse('2026-11-17T23:30:00.000'), '2026-11-17');
      testMatch.same(isoDate.parse('2026-11-17T23:30:00+0300'), '2026-11-17');
    } finally {
      if (zone === undefined) {
        delete process.env['TZ'];
      } else {
        process.env['TZ'] = zone;
      }
    }
  });

  test('[rule-t195] uuid.parse lower-cases; is answers only for the canonical form', () => {
    const value = '0190A3E2-7B6C-7C3D-9E4F-1A2B3C4D5E6F';
    testMatch.same(uuid.parse(value), value.toLowerCase());
    assert.equal(uuid.is(value), false);
    assert.equal(uuid.is(value.toLowerCase()), true);
  });

  test('[rule-t196] email.parse lower-cases only the domain; of fails as a developer error', () => {
    testMatch.same(email.parse(' Ali@Example.COM'), 'Ali@example.com');
    assert.throws(() => email.of('nope'), DeveloperError);
  });
});

describe('object validators on a class', () => {
  test('[rule-t197] RequiresAny on a class checks the DTO after its fields', () => {
    @RequiresAny(['email', 'phone'])
    class Contact {
      @Field('string | undefined')
      email?: string;
      @Field('string | undefined')
      phone?: string;
    }
    testMatch.same(parseInput<Contact>({ email: 'a@b.co' }, Contact).email, 'a@b.co');
    assert.throws(() => parseInput({}, Contact), ValidationError);
  });

  test('[rule-t198] BanKeysEvery on a class refuses a DTO with all of the keys', () => {
    @BanKeysEvery(['card', 'iban'])
    class Payment {
      @Field('string | undefined')
      card?: string;
      @Field('string | undefined')
      iban?: string;
    }
    testMatch.same(parseInput<Payment>({ card: '4' }, Payment).card, '4');
    assert.throws(() => parseInput({ card: '4', iban: 'TR' }, Payment), ValidationError);
  });
});

describe('two fields compared', () => {
  test('[rule-t230] CompareFields on a class compares two fields of the DTO; a field left out passes', () => {
    @CompareFields([
      { field: 'confirm', op: 'eq', other: 'password' },
      { field: 'endedAt', op: 'gt', other: 'startedAt' },
    ])
    class SignUp {
      @Field('string | undefined')
      password?: string;
      @Field('string | undefined')
      confirm?: string;
      @Field('date | undefined')
      startedAt?: Date;
      @Field('date | undefined')
      endedAt?: Date;
    }
    const fits = parseInput<SignUp>(
      {
        password: 'p',
        confirm: 'p',
        startedAt: '2026-01-01T00:00:00Z',
        endedAt: '2026-01-02T00:00:00Z',
      },
      SignUp,
    );
    testMatch.same(fits.confirm, 'p');
    testMatch.same(parseInput<SignUp>({ password: 'p' }, SignUp).password, 'p');
    const error = testTool.errorOf(() => parseInput({ password: 'p', confirm: 'q' }, SignUp));
    assert.ok(error instanceof ValidationError);
    assert.match(
      JSON.stringify(error.toJSON().items),
      /Field confirm must be equal to field password/,
    );
    assert.throws(
      () =>
        parseInput({ startedAt: '2026-01-02T00:00:00Z', endedAt: '2026-01-02T00:00:00Z' }, SignUp),
      ValidationError,
    );
  });

  test('[rule-t231] CompareFields orders numbers and texts, refuses two kinds and wrong options', () => {
    const atLeast = CompareFields({ field: 'max', op: 'gte', other: 'min' });
    testMatch.same(
      passing(atLeast, [
        { min: 1, max: 1 },
        { min: 2, max: 1 },
        { min: '1', max: 2 },
        new Map([
          ['min', 0],
          ['max', 3],
        ]),
      ]).length,
      2,
    );
    const different = CompareFields({ field: 'to', op: 'not-eq', other: 'from' });
    testMatch.same(
      passing(different, [{ from: 'a', to: 'b' }, { from: 'a', to: 'a' }, 'text']).length,
      1,
    );
    for (const options of [
      { field: '', op: 'eq', other: 'b' },
      { field: 'a', op: 'eq', other: 'a' },
      { field: 'a', op: 'same', other: 'b' },
      [],
    ]) {
      assert.throws(() => CompareFields(options as never), DeveloperError);
    }
  });
});

describe('masks of personal data', () => {
  test('[rule-t199] a phone, an IBAN and a card number keep only what a reader needs in the log', () => {
    class SupplierDto {
      @Field('leyyo.rule.IsPhoneNumber')
      @Pii()
      phone!: string;
      @Field('leyyo.rule.IsIban')
      @Pii()
      iban!: string;
      @Field('leyyo.core.PlainText')
      @IsCardNumber()
      @Pii()
      card!: string;
      @Field('leyyo.rule.IsIban')
      @Pii({ mask: 'none' })
      shownIban!: string;
      @Field('leyyo.core.PlainText')
      @IsCardNumber()
      backupCard!: string;
    }
    const supplier = parseInput<SupplierDto>(
      {
        phone: '+442079460321',
        iban: 'GB82 WEST 1234 5698 7654 32',
        card: '4111111111111111',
        shownIban: 'GB82WEST12345698765432',
        backupCard: '5555555555554444',
      },
      SupplierDto,
    );
    testMatch.like(redact(supplier), {
      phone: '*********0321',
      iban: 'GB****************5432',
      card: '************1111',
      // Kept on purpose with mask: 'none'; masked by its validator without @Pii.
      shownIban: 'GB82WEST12345698765432',
      backupCard: '************4444',
    });
    // The answer keeps them: the record is the caller's own.
    testMatch.like(transform(supplier, 'response'), { phone: '+442079460321' });
  });
});
