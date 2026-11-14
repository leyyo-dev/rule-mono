import { afterEach, describe, expect, it, vi } from 'vitest';
import { Field, parseInput, registry, resolveType, ValidationError } from '@leyyo/core';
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
  RequiresEvery,
  SingleLine,
  StartsWith,
} from '@leyyo/rule-validator';
import * as rules from '@leyyo/rule-validator';
import { $leyyoZodTest } from '@leyyo/rule-validator';
import { z } from '@leyyo/rule-zod';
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

describe('[1.1] general', () => {
  it('[1.1.1] NotEmpty refuses missing values, blank texts and empty collections', () => {
    expect(run(NotEmpty(), undefined)).toBe('Must not be empty');
    expect(passing(NotEmpty(), [null, '', '  \n', [], new Set(), new Map(), {}])).toEqual([]);
    expect(passing(NotEmpty(), ['a', [1], { a: 1 }, 0, false, new Date()])).toHaveLength(6);
  });

  it('[1.1.2] IsEmpty takes blank texts and empty collections only', () => {
    expect(passing(IsEmpty(), ['', ' \t', [], new Set(), new Map(), {}])).toHaveLength(6);
    expect(passing(IsEmpty(), ['a', [1], { a: 1 }, 0, false])).toEqual([]);
    expect(run(IsEmpty(), undefined)).toBeUndefined();
  });
});

describe('[1.2] number', () => {
  it('[1.2.1] Min and Max include their limits; other types fail', () => {
    expect(passing(Min(3), [2, 3, 4, 3n, 2n, '5', Number.NaN])).toEqual([3, 4, 3n]);
    expect(passing(Max(3), [2, 3, 4, 4n])).toEqual([2, 3]);
    expect(run(Min(3), 1)).toBe('Must be at least 3');
  });

  it('[1.2.2] signs', () => {
    const values = [-1, 0, 1];
    expect(passing(IsPositive(), values)).toEqual([1]);
    expect(passing(IsNegative(), values)).toEqual([-1]);
    expect(passing(NotPositive(), values)).toEqual([-1, 0]);
    expect(passing(NotNegative(), values)).toEqual([0, 1]);
  });

  it('[1.2.3] divisibility, also for negative numbers and bigints', () => {
    expect(passing(IsDivisibleBy(3), [6, -9, 7, 1.5, 12n])).toEqual([6, -9, 12n]);
    expect(passing(NotDivisibleBy(3), [6, 7, -7, 13n])).toEqual([7, -7, 13n]);
    expect(passing(IsEven(), [2, -2, 3, -3, 2.5, 4n])).toEqual([2, -2, 4n]);
    expect(passing(IsOdd(), [3, -3, 2, 2.5, 5n])).toEqual([3, -3, 5n]);
  });

  it('[1.2.4] zod decides for numbers: no infinities, float divisors work', () => {
    expect(passing(Min(5), [Number.POSITIVE_INFINITY, 6])).toEqual([6]);
    expect(passing(IsPositive(), [Number.POSITIVE_INFINITY, 1])).toEqual([1]);
    expect(passing(IsDivisibleBy(0.1), [0.3, 0.35])).toEqual([0.3]);
    expect(passing(GreaterThan(1), [Number.POSITIVE_INFINITY, 2, 2n])).toEqual([2, 2n]);
  });
});

describe('[1.3] compare', () => {
  it('[1.3.1] numbers, texts and dates against a limit of the same kind', () => {
    expect(passing(GreaterThan(5), [5, 6, 6n, '7'])).toEqual([6, 6n]);
    expect(passing(GreaterThanOrEqualTo('m'), ['a', 'm', 'z', 13])).toEqual(['m', 'z']);
    const limit = new Date('2026-01-01T00:00:00Z');
    expect(
      passing(LessThan(limit), [new Date('2025-12-31T23:59:59Z'), limit, '2025-01-01']),
    ).toHaveLength(1);
    expect(passing(LessThanOrEqualTo(limit), [limit])).toEqual([limit]);
    expect(run(GreaterThan(5), 1)).toBe('Must be greater than 5');
  });

  it('[1.3.2] Between and NotBetween include both ends', () => {
    expect(passing(Between({ min: 1, max: 3 }), [0, 1, 2, 3, 4, '2'])).toEqual([1, 2, 3]);
    expect(passing(NotBetween({ min: 1, max: 3 }), [0, 1, 3, 4, '9'])).toEqual([0, 4]);
    expect(run(Between({ min: 1, max: 3 }), 9)).toBe('Must be between 1 and 3');
  });

  it('[1.3.3] Equals and NotEqual compare deeply', () => {
    expect(
      passing(Equals({ a: [1, new Date(0)] }), [{ a: [1, new Date(0)] }, { a: [1] }]),
    ).toHaveLength(1);
    expect(passing(Equals(new Set([1, 2])), [new Set([2, 1]), new Set([1])])).toHaveLength(1);
    expect(
      passing(Equals(new Map([['a', 1]])), [new Map([['a', 1]]), new Map([['a', 2]])]),
    ).toHaveLength(1);
    expect(passing(Equals(5), [5, 5n, '5'])).toEqual([5, 5n]);
    expect(passing(Equals(/a/i), [/a/i, /a/])).toHaveLength(1);
    expect(passing(NotEqual('x'), ['x', 'y'])).toEqual(['y']);
  });

  it('[1.3.4] IsIn and NotIn check filled values', () => {
    expect(passing(IsIn(['tr', 'en']), ['tr', 'de'])).toEqual(['tr']);
    expect(passing(NotIn(['tr', 'en']), ['tr', 'de'])).toEqual(['de']);
    expect(run(IsIn(['tr', 'en']), 'de')).toBe('Must be one of tr, en');
  });
});

describe('[1.4] string', () => {
  it('[1.4.1] lengths', () => {
    expect(passing(MinLength(2), ['a', 'ab', 12])).toEqual(['ab']);
    expect(passing(MaxLength(2), ['ab', 'abc'])).toEqual(['ab']);
    expect(passing(BetweenLength({ min: 0, max: 1 }), ['', 'a', 'ab'])).toEqual(['', 'a']);
  });

  it('[1.4.2] patterns; the g flag does not carry over between checks', () => {
    const global = Matches(/^a/g);
    expect(passing(global, ['ab', 'ab', 'b'])).toEqual(['ab', 'ab']);
    expect(passing(Matches('^[0-9]+$'), ['12', '1a'])).toEqual(['12']);
    expect(passing(NotMatch(/x/), ['abc', 'xyz'])).toEqual(['abc']);
  });

  it('[1.4.3] starts, ends, contains and characters at an index', () => {
    expect(passing(StartsWith('ab'), ['abc', 'cab'])).toEqual(['abc']);
    expect(passing(NotStartWith('ab'), ['abc', 'cab'])).toEqual(['cab']);
    expect(passing(EndsWith('ab'), ['cab', 'abc'])).toEqual(['cab']);
    expect(passing(NotEndWith('ab'), ['cab', 'abc'])).toEqual(['abc']);
    expect(passing(Contains('b'), ['abc', 'ac'])).toEqual(['abc']);
    expect(passing(NotContain('b'), ['abc', 'ac'])).toEqual(['ac']);
    expect(passing(CharAt({ char: 'b', index: 1 }), ['abc', 'bac', 'a'])).toEqual(['abc']);
    expect(passing(NotCharAt({ char: 'b', index: 1 }), ['abc', 'bac', 'a'])).toEqual(['bac', 'a']);
  });

  it('[1.4.4] white space, trimming and tabs', () => {
    expect(passing(IsTrimmed(), ['a', ' a', 'a '])).toEqual(['a']);
    expect(passing(IsTrimmed('start'), ['a ', ' a'])).toEqual(['a ']);
    expect(passing(IsTrimmed('end'), [' a', 'a '])).toEqual([' a']);
    expect(passing(NoTabs(), ['a b', 'a\tb'])).toEqual(['a b']);
    expect(passing(NoWhitespace(), ['ab', 'a b', 'a\nb'])).toEqual(['ab']);
  });

  it('[1.4.5] lines: \\n, \\r\\n and \\r all break a line', () => {
    expect(passing(SingleLine(), ['a', 'a\nb', 'a\r\nb', 'a\rb'])).toEqual(['a']);
    expect(passing(Multiline(), ['a', 'a\nb'])).toEqual(['a\nb']);
    expect(passing(NoEmptyLines(), ['a\nb', 'a\n\nb', 'a\n  \nb', ''])).toEqual(['a\nb', '']);
    expect(passing(MinLines(2), ['a', 'a\nb'])).toEqual(['a\nb']);
    expect(passing(MaxLines(2), ['a\nb', 'a\nb\nc'])).toEqual(['a\nb']);
  });

  it('[1.4.6] words', () => {
    expect(passing(MinWords(2), ['one', ' one  two '])).toEqual([' one  two ']);
    expect(passing(MaxWords(2), ['one two', 'one two three'])).toEqual(['one two']);
  });
});

describe('[1.5] list', () => {
  it('[1.5.1] sizes of arrays, sets, maps and objects; an empty one is counted too', () => {
    expect(
      passing(MinItems(1), [[], [1], new Set([1]), new Map([[1, 1]]), { a: 1 }, {}, 'a']),
    ).toHaveLength(4);
    expect(passing(MaxItems(1), [[1], [1, 2]])).toEqual([[1]]);
  });

  it('[1.5.2] duplicates, by the whole item or by a key', () => {
    expect(
      passing(NotDuplicated(), [
        [1, 2],
        [1, 1],
        [{ a: 1 }, { a: 1 }],
      ]),
    ).toEqual([[1, 2]]);
    const byId = NotDuplicated({ by: (i) => (i as { id: number }).id });
    expect(
      passing(byId, [
        [{ id: 1 }, { id: 2 }],
        [{ id: 1 }, { id: 1, x: 2 }],
      ]),
    ).toHaveLength(1);
  });

  it('[1.5.3] items an array or a set contains', () => {
    expect(passing(ContainsAny([1, 2]), [[2, 3], [3], new Set([1])])).toHaveLength(2);
    expect(passing(ContainsEvery([1, 2]), [[1, 2, 3], [1]])).toEqual([[1, 2, 3]]);
    expect(passing(NotContainAny([1, 2]), [[3], [2, 3]])).toEqual([[3]]);
    expect(passing(NotContainEvery([1, 2]), [[1], [1, 2]])).toEqual([[1]]);
  });

  it('[1.5.4] keys of an object or a map', () => {
    expect(
      passing(RequiresAny(['a', 'b']), [{ a: 1 }, { c: 1 }, new Map([['b', 1]])]),
    ).toHaveLength(2);
    expect(passing(RequiresEvery(['a', 'b']), [{ a: 1, b: 2 }, { a: 1 }])).toHaveLength(1);
    expect(passing(BanKeysAny(['a', 'b']), [{ c: 1 }, { a: 1 }])).toEqual([{ c: 1 }]);
    expect(passing(BanKeysEvery(['a', 'b']), [{ a: 1 }, { a: 1, b: 2 }])).toEqual([{ a: 1 }]);
  });

  it('[1.5.5] instances of classes', () => {
    class Animal {
      readonly legs: number = 4;
    }
    class Dog extends Animal {}
    expect(passing(IsInstanceOf([Animal]), [new Dog(), {}, 'a'])).toHaveLength(1);
    expect(passing(NotInstanceOf([Dog]), [new Animal(), new Dog()])).toHaveLength(1);
  });
});

describe('[1.6] date', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('[1.6.1] MinDate and MaxDate include their limits; other values fail', () => {
    const limit = new Date('2026-01-01T00:00:00Z');
    expect(passing(MinDate(limit), [limit, new Date('2025-01-01'), '2027-01-01'])).toEqual([limit]);
    expect(passing(MaxDate(limit), [limit, new Date('2027-01-01')])).toEqual([limit]);
  });

  it('[1.6.2] After and Before measure from now, with an optional edge', () => {
    vi.useFakeTimers({ now: new Date('2026-03-31T10:00:00Z') });
    const inAnHour = After({ amount: 1, unit: 'hour' });
    expect(
      passing(inAnHour, [new Date('2026-03-31T11:00:00Z'), new Date('2026-03-31T10:59:59Z')]),
    ).toHaveLength(1);
    // From the start of tomorrow on.
    const tomorrow = After({ amount: 1, unit: 'day', edge: ['start', 'day'] });
    expect(
      passing(tomorrow, [new Date('2026-04-01T00:00:00Z'), new Date('2026-03-31T23:59:59Z')]),
    ).toHaveLength(1);
    // A month back from March 31 is February 28, not March 3.
    const monthAgo = Before({ amount: 1, unit: 'month' });
    expect(
      passing(monthAgo, [new Date('2026-02-28T10:00:00Z'), new Date('2026-03-01T00:00:00Z')]),
    ).toHaveLength(1);
    const lastWeek = Before({ amount: 0, unit: 'day', edge: ['start', 'week'] });
    // 2026-03-31 is a Tuesday; the ISO week started on Monday the 30th.
    expect(
      passing(lastWeek, [new Date('2026-03-30T00:00:00Z'), new Date('2026-03-30T00:00:01Z')]),
    ).toHaveLength(1);
    const endOfYear = Before({ amount: 0, unit: 'day', edge: ['end', 'year'] });
    expect(
      passing(endOfYear, [new Date('2026-12-31T23:59:59.999Z'), new Date('2027-01-01T00:00:00Z')]),
    ).toHaveLength(1);
  });

  it('[1.6.3] parts of a date in UTC, months and days from 1, weeks ISO', () => {
    const tuesday = new Date('2026-03-31T10:00:00Z');
    const part = (p: Parameters<typeof InRange>[0]['part'], value: number): boolean =>
      run(InRange({ part: p, equals: value }), tuesday) === undefined;
    expect(part('month', 3)).toBe(true);
    expect(part('quarter', 1)).toBe(true);
    expect(part('month-of-quarter', 3)).toBe(true);
    expect(part('day-of-week', 2)).toBe(true);
    expect(part('day-of-year', 90)).toBe(true);
    expect(part('week', 14)).toBe(true);
    expect(part('week-of-month', 5)).toBe(true);
    expect(part('hour', 10)).toBe(true);
    expect(
      run(InRange({ part: 'week', equals: 1 }), new Date('2026-01-01T00:00:00Z')),
    ).toBeUndefined();
    expect(
      run(InRange({ part: 'week', equals: 53 }), new Date('2021-01-01T00:00:00Z')),
    ).toBeUndefined();
  });

  it('[1.6.4] conditions on a part', () => {
    const weekday = InRange({ part: 'day-of-week', between: [1, 5] });
    expect(passing(weekday, [new Date('2026-03-31'), new Date('2026-04-04')])).toHaveLength(1);
    const notNight = NotInRange({ part: 'hour', between: [0, 6] });
    expect(
      passing(notNight, [new Date('2026-03-31T03:00:00Z'), new Date('2026-03-31T12:00:00Z')]),
    ).toHaveLength(1);
    const day = new Date('2026-03-31T10:00:00Z');
    expect(run(InRange({ part: 'hour', not: 10 }), day)).toBe('Its hour must meet the condition');
    expect(run(InRange({ part: 'hour', greaterThan: 9 }), day)).toBeUndefined();
    expect(run(InRange({ part: 'hour', lessThan: 10 }), day)).toBeDefined();
    expect(run(InRange({ part: 'hour', in: [9, 10] }), day)).toBeUndefined();
    expect(run(InRange({ part: 'hour', notIn: [10] }), day)).toBeDefined();
    expect(run(InRange({ part: 'hour', notBetween: [11, 23] }), day)).toBeUndefined();
    expect(run(InRange({ part: 'year', equals: 2026 }), day)).toBeUndefined();
    expect(run(InRange({ part: 'day', equals: 31 }), day)).toBeUndefined();
    expect(run(InRange({ part: 'minute', equals: 0 }), day)).toBeUndefined();
    expect(run(InRange({ part: 'second', equals: 0 }), day)).toBeUndefined();
    expect(run(InRange({ part: 'millisecond', equals: 0 }), day)).toBeUndefined();
  });
});

describe('[1.7] format', () => {
  it('[1.7.1] IBANs with right check digits, optionally of some countries', () => {
    const valid = [
      'TR330006100519786457841326',
      'DE89370400440532013000',
      'GB82WEST12345698765432',
    ];
    expect(passing(IsIban(), valid)).toEqual(valid);
    expect(
      passing(IsIban(), [
        'DE89370400440532013001',
        'de89370400440532013000',
        'DE89 3704 0044 0532 0130 00',
        89,
      ]),
    ).toEqual([]);
    expect(passing(IsIban({ countries: ['TR'] }), valid)).toEqual(['TR330006100519786457841326']);
    expect(run(IsIban({ countries: ['TR'] }), 'DE89370400440532013000')).toBe('Must be an IBAN');
  });

  it('[1.7.2] card numbers with a right Luhn digit', () => {
    expect(passing(IsCardNumber(), ['4111111111111111', '5500005555555559'])).toHaveLength(2);
    expect(
      passing(IsCardNumber(), [
        '4111111111111112',
        '4111',
        '4111 1111 1111 1111',
        4111111111111111,
      ]),
    ).toEqual([]);
  });

  it('[1.7.3] UUIDs, optionally of one version', () => {
    const v4 = '550e8400-e29b-41d4-a716-446655440000';
    const v7 = '0192f0c1-8d3a-7cc2-9b1e-3f4a5b6c7d8e';
    expect(passing(IsUuid(), [v4, v4.toUpperCase(), v7])).toHaveLength(3);
    expect(
      passing(IsUuid(), ['550e8400-e29b-41d4-c716-446655440000', v4.replaceAll('-', ''), 42]),
    ).toEqual([]);
    expect(passing(IsUuid({ version: 7 }), [v4, v7])).toEqual([v7]);
  });

  it('[1.7.4] IP addresses, optionally of one version', () => {
    const v4 = '192.168.1.1';
    const v6 = '2001:db8::8a2e:370:7334';
    expect(passing(IsIp(), [v4, v6, '::1', '::ffff:192.168.1.1'])).toHaveLength(4);
    expect(passing(IsIp(), ['256.1.1.1', '01.1.1.1', '10.0.0.0/8', '10.0.0.1:80'])).toEqual([]);
    expect(passing(IsIp({ version: 4 }), [v4, v6])).toEqual([v4]);
    expect(passing(IsIp({ version: 6 }), [v4, v6])).toEqual([v6]);
  });

  it('[1.7.5] phone numbers in the E.164 form', () => {
    expect(passing(IsPhoneNumber(), ['+905321234567', '+14155552671'])).toHaveLength(2);
    expect(
      passing(IsPhoneNumber(), ['905321234567', '+0123456789', '+90 532 123 45 67', 905321234567]),
    ).toEqual([]);
  });

  it('[1.7.6] ISO dates, times and moments in UTC', () => {
    expect(passing(IsIsoDate(), ['2026-10-30', '2024-02-29'])).toHaveLength(2);
    expect(passing(IsIsoDate(), ['2025-02-29', '2026-1-3', '2026-10-30T00:00:00Z'])).toEqual([]);
    expect(passing(IsIsoTime(), ['13:45', '13:45:10', '13:45:10.123'])).toHaveLength(3);
    expect(passing(IsIsoTime(), ['24:00:00', '13:45:10Z', '1:45'])).toEqual([]);
    const utc = '2026-10-30T13:45:10Z';
    const istanbul = '2026-10-30T16:45:10+03:00';
    expect(passing(IsIsoDateTime(), [utc, '2026-10-30T13:45:10.123Z', istanbul])).toEqual([
      utc,
      '2026-10-30T13:45:10.123Z',
    ]);
    expect(passing(IsIsoDateTime({ offset: true }), [utc, istanbul])).toHaveLength(2);
    expect(
      passing(IsIsoDateTime({ offset: true }), ['2026-10-30T13:45:10', '2026-02-30T13:45:10Z']),
    ).toEqual([]);
  });
});

describe('[1.8] options', () => {
  it('[1.8.1] counts, numbers and divisors are checked where the rule is used', () => {
    expect(wrongOption(() => MinLength(-1))).toEqual(bad('MinLength'));
    expect(wrongOption(() => MaxItems(1.5))).toEqual(bad('MaxItems'));
    expect(wrongOption(() => Min(Number.NaN))).toEqual(bad('Min'));
    expect(wrongOption(() => IsDivisibleBy(0))).toEqual(bad('IsDivisibleBy'));
    expect(wrongOption(() => BetweenLength({ min: 5, max: 2 }))).toEqual(
      bad('BetweenLength', 'min'),
    );
    expect(wrongOption(() => MinLength(0))).toBeUndefined();
  });

  it('[1.8.2] ranges, lists, texts, patterns, dates and countries', () => {
    expect(wrongOption(() => Between({ min: 1, max: 'z' }))).toEqual(bad('Between', 'max'));
    expect(wrongOption(() => Between({ min: 9, max: 1 }))).toEqual(bad('Between', 'min'));
    expect(wrongOption(() => IsIn([]))).toEqual(bad('IsIn'));
    expect(wrongOption(() => StartsWith(''))).toEqual(bad('StartsWith'));
    expect(wrongOption(() => Matches('('))).toEqual(bad('Matches'));
    expect(wrongOption(() => CharAt({ char: 'ab', index: 0 }))).toEqual(bad('CharAt', 'char'));
    expect(wrongOption(() => MinDate(new Date('x')))).toEqual(bad('MinDate'));
    expect(wrongOption(() => IsIban({ countries: ['tr'] }))).toEqual(bad('IsIban', 'countries'));
    expect(wrongOption(() => Between({ min: 'a', max: 'z' }))).toBeUndefined();
  });

  it('[1.8.3] versions and flags of the formats', () => {
    expect(wrongOption(() => IsUuid({ version: 9 }))).toEqual(bad('IsUuid', 'version'));
    expect(wrongOption(() => IsIp({ version: 5 as 4 }))).toEqual(bad('IsIp', 'version'));
    expect(wrongOption(() => IsIsoDateTime({ offset: 'yes' as unknown as boolean }))).toEqual(
      bad('IsIsoDateTime', 'offset'),
    );
    expect(wrongOption(() => IsUuid({ version: 4 }))).toBeUndefined();
  });

  it('[1.8.4] relative times take whole amounts, known units and edges; ranges known parts', () => {
    expect(wrongOption(() => After({ amount: 1.5, unit: 'hour' }))).toEqual(bad('After', 'amount'));
    expect(wrongOption(() => Before({ amount: 1, unit: 'decade' as 'year' }))).toEqual(
      bad('Before', 'unit'),
    );
    expect(
      wrongOption(() => After({ amount: 1, unit: 'day', edge: ['middle' as 'start', 'day'] })),
    ).toEqual(bad('After', 'edge'));
    expect(wrongOption(() => InRange({ part: 'era' as 'year', equals: 1 }))).toEqual(
      bad('InRange', 'part'),
    );
    expect(wrongOption(() => NotInRange({ part: 'hour', between: [0, 6] }))).toBeUndefined();
  });
});

describe('[1.9] package', () => {
  guardTests('1.9', '@leyyo/rule-validator', () => import('@leyyo/rule-validator'), [
    '@leyyo/core',
    '@leyyo/rule-zod',
  ]);
});

describe('[1.10] json schema', () => {
  it('[1.10.1] the keyword follows the kind of the value the rule sees', () => {
    expect(part(NotEmpty(), 'text')).toEqual({ minLength: 1, pattern: '\\S' });
    expect(part(NotEmpty(), 'string[]')).toEqual({ minItems: 1 });
    expect(part(NotEmpty(), 'Record<string, number>')).toEqual({ minProperties: 1 });
    expect(part(MinItems(2), 'Set<string>')).toEqual({ minItems: 2 });
    expect(part(MaxItems(3), 'Map<string, number> | undefined')).toEqual({ maxProperties: 3 });
    expect(part(Min(1), 'integer')).toEqual({ minimum: 1 });
    expect(part(MinLength(2), "'red' | 'green'")).toEqual({ minLength: 2 });
    expect(part(Min(1), 'bigint')).toBeUndefined();
    expect(part(MinLength(2), 'date')).toBeUndefined();
    expect(part(GreaterThan('m'), 'text')).toBeUndefined();
    expect(part(GreaterThan(5), 'number')).toEqual({ exclusiveMinimum: 5 });
    expect(part(NotBetween({ min: 1, max: 9 }), 'integer')).toEqual({
      anyOf: [{ exclusiveMaximum: 1 }, { exclusiveMinimum: 9 }],
    });
    expect(part(IsOdd(), 'integer')).toEqual({ multipleOf: 1, not: { multipleOf: 2 } });
  });

  it('[1.10.2] patterns of texts say what the validator checks', () => {
    const starts = part(StartsWith('a.b'), 'text');
    expect(starts).toEqual({ pattern: '^a\\.b' });
    expect(patternMatches(starts, 'a.bc')).toBe(true);
    expect(patternMatches(starts, 'axbc')).toBe(false);
    expect(part(NotContain('x'), 'text')).toEqual({ not: { pattern: 'x' } });
    expect(part(Matches(/^\d+$/), 'text')).toEqual({ pattern: '^\\d+$' });
    expect(part(Matches(/^a/i), 'text')).toBeUndefined();
    const charAt = part(CharAt({ char: '-', index: 3 }), 'text');
    expect(patternMatches(charAt, 'abc-d')).toBe(true);
    expect(patternMatches(charAt, 'ab-cd')).toBe(false);
    const trimmed = part(IsTrimmed(), 'text');
    expect(['', 'a', 'a b'].map((t) => patternMatches(trimmed, t))).toEqual([true, true, true]);
    expect([' a', 'a ', '\na'].map((t) => patternMatches(trimmed, t))).toEqual([
      false,
      false,
      false,
    ]);
    expect(part(MaxWords(5), 'text')).toBeUndefined();
  });

  it('[1.10.3] formats come from zod, without its own format names', () => {
    const uuid = part(IsUuid({ version: 7 }), 'text');
    expect(uuid?.['format']).toBe('uuid');
    expect(patternMatches(uuid, '0192f0c1-8d3a-7cc2-9b1e-3f4a5b6c7d8e')).toBe(true);
    expect(patternMatches(uuid, '550e8400-e29b-41d4-a716-446655440000')).toBe(false);
    const phone = part(IsPhoneNumber(), 'text');
    expect(phone).toEqual({ pattern: '^\\+[1-9]\\d{6,14}$' });
    expect(part(IsIp({ version: 4 }), 'text')?.['format']).toBe('ipv4');
    expect(part(IsIp(), 'text')?.['anyOf']).toHaveLength(2);
    expect(part(IsIsoDate(), 'text')?.['format']).toBe('date');
    expect(part(IsIsoTime(), 'text')).not.toHaveProperty('format');
    expect(patternMatches(part(IsIban(), 'text'), 'TR330006100519786457841326')).toBe(true);
  });

  it('[1.10.4] values, lists and keys; values JSON cannot write give nothing', () => {
    expect(part(Equals('a'), 'text')).toEqual({ const: 'a' });
    expect(part(NotIn([1, 2]), 'integer')).toEqual({ not: { enum: [1, 2] } });
    expect(part(Equals(new Date(0)), 'date')).toBeUndefined();
    expect(part(IsIn([1n]), 'bigint')).toBeUndefined();
    expect(part(ContainsEvery(['a', 'b']), 'string[]')).toEqual({
      allOf: [{ contains: { const: 'a' } }, { contains: { const: 'b' } }],
    });
    expect(part(NotContainAny(['x']), 'string[]')).toEqual({
      not: { contains: { enum: ['x'] } },
    });
    expect(part(NotDuplicated(), 'string[]')).toEqual({ uniqueItems: true });
    expect(part(NotDuplicated({ by: (i) => i }), 'string[]')).toBeUndefined();
    expect(part(RequiresAny(['a', 'b']), 'Record<string, string>')).toEqual({
      anyOf: [{ required: ['a'] }, { required: ['b'] }],
    });
    expect(part(IsInstanceOf([Date]), 'unknown')).toBeUndefined();
    expect(part(MinDate(new Date(0)), 'date')).toBeUndefined();
  });

  it('[1.10.5] a scoped rule sees the item, key or value type, and checks each part', () => {
    expect(part(MinLength.items(3), 'string[] | undefined')).toEqual({ minLength: 3 });
    expect(part(Min.values(1), 'Record<string, integer>')).toEqual({ minimum: 1 });
    expect(part(StartsWith.keys('x-'), 'Map<string, number>')).toEqual({ pattern: '^x-' });
    class Tags {
      @Field('string[]') @MinLength.items(3) tags!: string[];
    }
    expect(parseInput<Tags>({ tags: ['abc', 'abcd'] }, Tags).tags).toEqual(['abc', 'abcd']);
    expect(() => parseInput({ tags: ['abc', 'ab'] }, Tags)).toThrow(ValidationError);
  });
});

describe('[1.11] texts', () => {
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

  it('[1.11.1] every validator has an en text under its name, and no text is left over', () => {
    expect(fqns.length).toBeGreaterThan(0);
    expect(Object.keys(texts).sort()).toEqual(
      fqns.map((f) => f.slice(f.lastIndexOf('.') + 1)).sort(),
    );
  });

  it('[1.11.2] every literal is registered under its FQN and has an en text for each value', () => {
    const all = en as Record<string, Record<string, string> | undefined>;
    expect(resolveType('leyyo.rule.TrimSide').name).toBe('leyyo.rule.TrimSide');
    expect(Object.keys(all['leyyo.rule.TrimSide'] ?? {}).sort()).toEqual(
      [...rules.TrimSideItems].sort(),
    );
  });
});

describe('[1.12] samples', () => {
  it('[1.12.1] every sample of a format rule passes the rule with its options', () => {
    const cases: [FieldDecorator, string][] = [
      [IsUuid({ version: 7 }), 'text'],
      [IsPhoneNumber(), 'text'],
      [IsIsoTime(), 'text'],
      [IsIban(), 'text'],
      [IsIban({ countries: ['TR'] }), 'text'],
      [IsCardNumber(), 'text'],
    ];
    // Each case by its index: one without samples, or with samples that fail.
    const wrong = cases.flatMap(([rule, type], index) => {
      const { values, failing } = checkedSamples(rule, type);
      return values.length === 0 || failing.length > 0 ? [{ index, failing }] : [];
    });
    expect(wrong).toEqual([]);
  });

  it('[1.12.2] samples follow the options and the kind of the value', () => {
    expect(checkedSamples(IsIban({ countries: ['TR'] }), 'text').values).toEqual([
      'TR330006100519786457841326',
    ]);
    expect(checkedSamples(IsIban({ countries: ['FR'] }), 'text').values).toEqual([]);
    // A standard format says enough: the document makes a value per field.
    expect(checkedSamples(IsUuid(), 'text').values).toEqual([]);
    expect(checkedSamples(IsIp(), 'text').values).toEqual([]);
    expect(checkedSamples(IsIsoDateTime(), 'text').values).toEqual([]);
    expect(checkedSamples(IsUuid({ version: 7 }), 'string[]').values).toEqual([]);
  });
});

describe('[1.13] hardening', () => {
  it('[1.13.1] the zod schemas are kept by equal options, at most 256 of them', () => {
    const build = vi.fn((range: { min: number }) => z.number().gte(range.min));
    const test = $leyyoZodTest(build);
    for (let index = 0; index < 1000; index++) {
      expect(test(5, { min: 1 })).toBe(true);
    }
    expect(build).toHaveBeenCalledTimes(1);
    for (let index = 0; index < 300; index++) {
      test(5, { min: index + 2 });
    }
    expect(build).toHaveBeenCalledTimes(301);
    test(5, { min: 1 });
    expect(build).toHaveBeenCalledTimes(302);
  });

  it('[1.13.2] NotDuplicated compares in one pass, also for objects', () => {
    const list = Array.from({ length: 2000 }, (_v, index) => ({ id: index }));
    const isEqual = vi.spyOn(collection, 'isEqual');
    try {
      expect(run(NotDuplicated(), list)).toBeUndefined();
      expect(isEqual.mock.calls.length).toBeLessThan(list.length);
      expect(run(NotDuplicated(), [...list, { id: 7 }])).toBe('Must not have duplicate items');
    } finally {
      isEqual.mockRestore();
    }
    // Two invalid dates share a deep key, yet differ.
    expect(run(NotDuplicated(), [new Date(Number.NaN), new Date(Number.NaN)])).toBeUndefined();
    expect(run(NotDuplicated(), [5, 5n])).toBe('Must not have duplicate items');
  });

  it('[1.13.3] messages show bigints, sets and maps inside objects without failing', () => {
    expect(run(ContainsAny([{ a: 1n, s: new Set([1]), m: new Map([['k', 2]]) }]), [])).toBe(
      'Must contain one of {"a":"1","s":[1],"m":[["k",2]]}',
    );
  });

  it('[1.13.4] InRange and NotInRange take exactly one condition of the right shape', () => {
    const range = (options: object) => () => InRange({ part: 'hour', ...options } as never);
    expect(wrongOption(range({}))).toEqual(bad('InRange', 'condition'));
    expect(wrongOption(range({ equals: 1, not: 2 }))).toEqual(bad('InRange', 'condition'));
    expect(wrongOption(range({ equals: '1' }))).toEqual(bad('InRange', 'equals'));
    expect(wrongOption(range({ in: [] }))).toEqual(bad('InRange', 'in'));
    expect(wrongOption(range({ between: [6, 1] }))).toEqual(bad('InRange', 'between'));
    expect(wrongOption(() => NotInRange({ part: 'hour', notBetween: [1] as never }))).toEqual(
      bad('NotInRange', 'notBetween'),
    );
    expect(wrongOption(range({ notIn: [1, 2] }))).toBeUndefined();
  });

  it('[1.13.5] IsTrimmed takes only start, end or both', () => {
    expect(wrongOption(() => IsTrimmed('x' as never))).toEqual(bad('IsTrimmed', 'value'));
    expect(wrongOption(() => IsTrimmed('start'))).toBeUndefined();
  });
});
