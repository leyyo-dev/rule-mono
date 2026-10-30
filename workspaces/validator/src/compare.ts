import { defineValidator, type ErrorParams } from '@leyyo/core';
import { z } from '@leyyo/rule-zod';
import { always, byKind, isJsonValue, type SchemaPart } from './json-schema.ts';
import { checkList, failOption } from './options.ts';
import { zodTest } from './zod-test.ts';
import { includesEqual, isEqual, show } from './values.ts';

/** A value that can be ordered: a number or bigint, a text, or a date. */
export type Comparable = number | bigint | string | Date;

/** Options of `@Between` and `@NotBetween`; both ends belong to the range. */
export interface RangeOptions<T extends Comparable = Comparable> {
  readonly min: T;
  readonly max: T;
}

type Kind = 'number' | 'string' | 'date';

function kindOf(value: unknown): Kind | undefined {
  if ((typeof value === 'number' && !Number.isNaN(value)) || typeof value === 'bigint') {
    return 'number';
  }
  if (typeof value === 'string') {
    return 'string';
  }
  return value instanceof Date && !Number.isNaN(value.getTime()) ? 'date' : undefined;
}

/**
 * `value` compared with `limit`: below 0, 0 or above 0; `undefined` when they are not of the
 * same kind (a text is never compared with a number). Texts compare by code units, dates by time.
 */
function compare(value: unknown, limit: Comparable): number | undefined {
  const kind = kindOf(value);
  if (kind === undefined || kind !== kindOf(limit)) {
    return undefined;
  }
  const [a, b] =
    kind === 'date'
      ? [(value as Date).getTime(), (limit as Date).getTime()]
      : [value as number | bigint | string, limit as number | bigint | string];
  return a < b ? -1 : a > b ? 1 : 0;
}

/** A check of `value` against `limit` with `test` on the comparison; values of another kind fail. */
function against(
  value: unknown,
  limit: Comparable,
  test: (order: number) => boolean,
  params: ErrorParams,
): ErrorParams | undefined {
  const order = compare(value, limit);
  return order !== undefined && test(order) ? undefined : params;
}

function inRange(value: unknown, range: RangeOptions): boolean | undefined {
  const low = compare(value, range.min);
  const high = compare(value, range.max);
  return low === undefined || high === undefined ? undefined : low >= 0 && high <= 0;
}

/** A limit of a kind that can be compared. */
function checkComparable(rule: string, limit: unknown, option = 'value'): void {
  if (kindOf(limit) === undefined) {
    failOption(rule, option, 'a number, bigint, text or valid date');
  }
}

/** Two ends of the same kind, `min` not above `max`. */
function checkRange(rule: string, range: RangeOptions): void {
  checkComparable(rule, range.min, 'min');
  checkComparable(rule, range.max, 'max');
  const order = compare(range.min, range.max);
  if (order === undefined) {
    failOption(rule, 'max', 'of the same kind as min');
  }
  if (order > 0) {
    failOption(rule, 'min', 'not above max');
  }
}

/** The JSON Schema limit of a number field; a limit of another kind has no keyword. */
function numberLimit(limit: Comparable, keyword: string): SchemaPart | undefined {
  return typeof limit === 'number' ? { [keyword]: limit } : undefined;
}

const above = zodTest((limit: number) => z.number().gt(limit));
const atLeast = zodTest((limit: number) => z.number().gte(limit));
const below = zodTest((limit: number) => z.number().lt(limit));
const atMost = zodTest((limit: number) => z.number().lte(limit));

/**
 * A check of `value` against `limit`: zod (`onNumbers`) when both are numbers, otherwise `test` on
 * the comparison; values of another kind fail.
 */
function limited(
  value: unknown,
  limit: Comparable,
  onNumbers: (value: number, limit: number) => boolean,
  test: (order: number) => boolean,
): ErrorParams | undefined {
  const params = { limit: show(limit) };
  if (typeof value === 'number' && typeof limit === 'number') {
    return onNumbers(value, limit) ? undefined : params;
  }
  return against(value, limit, test, params);
}

/** A value above `limit`: a number or bigint, a text, or a date of the same kind as the limit. */
export const GreaterThan = defineValidator<Comparable>({
  fqn: 'leyyo.rule.GreaterThan',
  validate: (limit) => {
    checkComparable('leyyo.rule.GreaterThan', limit);
  },
  message: 'Must be greater than {{limit}}',
  properties: byKind({ number: (limit: Comparable) => numberLimit(limit, 'exclusiveMinimum') }),
  check: (value, limit) => limited(value, limit, above, (o) => o > 0),
});

/** A value of `limit` or above, of the same kind as the limit. */
export const GreaterThanOrEqualTo = defineValidator<Comparable>({
  fqn: 'leyyo.rule.GreaterThanOrEqualTo',
  validate: (limit) => {
    checkComparable('leyyo.rule.GreaterThanOrEqualTo', limit);
  },
  message: 'Must be {{limit}} or greater',
  properties: byKind({ number: (limit: Comparable) => numberLimit(limit, 'minimum') }),
  check: (value, limit) => limited(value, limit, atLeast, (o) => o >= 0),
});

/** A value below `limit`, of the same kind as the limit. */
export const LessThan = defineValidator<Comparable>({
  fqn: 'leyyo.rule.LessThan',
  validate: (limit) => {
    checkComparable('leyyo.rule.LessThan', limit);
  },
  message: 'Must be less than {{limit}}',
  properties: byKind({ number: (limit: Comparable) => numberLimit(limit, 'exclusiveMaximum') }),
  check: (value, limit) => limited(value, limit, below, (o) => o < 0),
});

/** A value of `limit` or below, of the same kind as the limit. */
export const LessThanOrEqualTo = defineValidator<Comparable>({
  fqn: 'leyyo.rule.LessThanOrEqualTo',
  validate: (limit) => {
    checkComparable('leyyo.rule.LessThanOrEqualTo', limit);
  },
  message: 'Must be {{limit}} or less',
  properties: byKind({ number: (limit: Comparable) => numberLimit(limit, 'maximum') }),
  check: (value, limit) => limited(value, limit, atMost, (o) => o <= 0),
});

/** A value from `min` to `max`, both included, of the same kind as them. */
export const Between = defineValidator<RangeOptions>({
  fqn: 'leyyo.rule.Between',
  validate: (range) => {
    checkRange('leyyo.rule.Between', range);
  },
  message: 'Must be between {{min}} and {{max}}',
  properties: byKind({
    number: (range: RangeOptions) =>
      typeof range.min === 'number' && typeof range.max === 'number'
        ? { minimum: range.min, maximum: range.max }
        : undefined,
  }),
  check: (value, range) =>
    inRange(value, range) === true ? undefined : { min: show(range.min), max: show(range.max) },
});

/** A value below `min` or above `max`, of the same kind as them. */
export const NotBetween = defineValidator<RangeOptions>({
  fqn: 'leyyo.rule.NotBetween',
  validate: (range) => {
    checkRange('leyyo.rule.NotBetween', range);
  },
  message: 'Must not be between {{min}} and {{max}}',
  properties: byKind({
    number: (range: RangeOptions) =>
      typeof range.min === 'number' && typeof range.max === 'number'
        ? { anyOf: [{ exclusiveMaximum: range.min }, { exclusiveMinimum: range.max }] }
        : undefined,
  }),
  check: (value, range) =>
    inRange(value, range) === false ? undefined : { min: show(range.min), max: show(range.max) },
});

/**
 * The value equals `expected`: primitives by value, dates by time, arrays, sets, maps and plain
 * objects item by item.
 */
export const Equals = defineValidator<unknown>({
  fqn: 'leyyo.rule.Equals',
  message: 'Must be {{expected}}',
  properties: always((expected: unknown) =>
    isJsonValue(expected) ? { const: expected } : undefined,
  ),
  check: (value, expected) => (isEqual(value, expected) ? undefined : { expected: show(expected) }),
});

/** The value does not equal `unexpected` (compared as `@Equals` does). */
export const NotEqual = defineValidator<unknown>({
  fqn: 'leyyo.rule.NotEqual',
  message: 'Must not be {{unexpected}}',
  properties: always((unexpected: unknown) =>
    isJsonValue(unexpected) ? { not: { const: unexpected } } : undefined,
  ),
  check: (value, unexpected) =>
    isEqual(value, unexpected) ? { unexpected: show(unexpected) } : undefined,
});

/** The value is one of `values` (compared as `@Equals` does). */
export const IsIn = defineValidator<readonly unknown[]>({
  fqn: 'leyyo.rule.IsIn',
  validate: (values) => {
    checkList('leyyo.rule.IsIn', values);
  },
  message: 'Must be one of {{values}}',
  properties: always((values: readonly unknown[]) =>
    isJsonValue(values) ? { enum: values } : undefined,
  ),
  check: (value, values) => (includesEqual(values, value) ? undefined : { values: show(values) }),
});

/** The value is none of `values` (compared as `@Equals` does). */
export const NotIn = defineValidator<readonly unknown[]>({
  fqn: 'leyyo.rule.NotIn',
  validate: (values) => {
    checkList('leyyo.rule.NotIn', values);
  },
  message: 'Must not be one of {{values}}',
  properties: always((values: readonly unknown[]) =>
    isJsonValue(values) ? { not: { enum: values } } : undefined,
  ),
  check: (value, values) => (includesEqual(values, value) ? { values: show(values) } : undefined),
});
