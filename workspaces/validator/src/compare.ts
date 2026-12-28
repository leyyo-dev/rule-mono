import { defineValidator, type ErrorParams } from '@leyyo/core';
import { z, zodTest } from '@leyyo/rule-zod';
import {
  always,
  byKind,
  checkList,
  failOption,
  isEqual,
  isJsonValue,
  type SchemaPart,
} from '@leyyo/rule';
import { includesEqual, show } from './values.ts';
import {
  FieldCompareOpItems,
  type Comparable,
  type FieldCompareOp,
  type FieldComparison,
  type RangeOptions,
} from '@leyyo/rule-types';
import { FQN } from './leyyo/namespace.ts';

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
  fqn: FQN.of('GreaterThan'),
  validate: (limit) => {
    checkComparable('leyyo.rule.GreaterThan', limit);
  },
  message: 'Must be greater than {{limit}}',
  properties: byKind({ number: (limit: Comparable) => numberLimit(limit, 'exclusiveMinimum') }),
  check: (value, limit) => limited(value, limit, above, (o) => o > 0),
});

/** A value of `limit` or above, of the same kind as the limit. */
export const GreaterThanOrEqualTo = defineValidator<Comparable>({
  fqn: FQN.of('GreaterThanOrEqualTo'),
  validate: (limit) => {
    checkComparable('leyyo.rule.GreaterThanOrEqualTo', limit);
  },
  message: 'Must be {{limit}} or greater',
  properties: byKind({ number: (limit: Comparable) => numberLimit(limit, 'minimum') }),
  check: (value, limit) => limited(value, limit, atLeast, (o) => o >= 0),
});

/** A value below `limit`, of the same kind as the limit. */
export const LessThan = defineValidator<Comparable>({
  fqn: FQN.of('LessThan'),
  validate: (limit) => {
    checkComparable('leyyo.rule.LessThan', limit);
  },
  message: 'Must be less than {{limit}}',
  properties: byKind({ number: (limit: Comparable) => numberLimit(limit, 'exclusiveMaximum') }),
  check: (value, limit) => limited(value, limit, below, (o) => o < 0),
});

/** A value of `limit` or below, of the same kind as the limit. */
export const LessThanOrEqualTo = defineValidator<Comparable>({
  fqn: FQN.of('LessThanOrEqualTo'),
  validate: (limit) => {
    checkComparable('leyyo.rule.LessThanOrEqualTo', limit);
  },
  message: 'Must be {{limit}} or less',
  properties: byKind({ number: (limit: Comparable) => numberLimit(limit, 'maximum') }),
  check: (value, limit) => limited(value, limit, atMost, (o) => o <= 0),
});

/** A value from `min` to `max`, both included, of the same kind as them. */
export const Between = defineValidator<RangeOptions>({
  fqn: FQN.of('Between'),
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
  fqn: FQN.of('NotBetween'),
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
  fqn: FQN.of('Equals'),
  message: 'Must be {{expected}}',
  properties: always((expected: unknown) =>
    isJsonValue(expected) ? { const: expected } : undefined,
  ),
  check: (value, expected) => (isEqual(value, expected) ? undefined : { expected: show(expected) }),
});

/** The value does not equal `unexpected` (compared as `@Equals` does). */
export const NotEqual = defineValidator<unknown>({
  fqn: FQN.of('NotEqual'),
  message: 'Must not be {{unexpected}}',
  properties: always((unexpected: unknown) =>
    isJsonValue(unexpected) ? { not: { const: unexpected } } : undefined,
  ),
  check: (value, unexpected) =>
    isEqual(value, unexpected) ? { unexpected: show(unexpected) } : undefined,
});

/** The value is one of `values` (compared as `@Equals` does). */
export const IsIn = defineValidator<readonly unknown[]>({
  fqn: FQN.of('IsIn'),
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
  fqn: FQN.of('NotIn'),
  validate: (values) => {
    checkList('leyyo.rule.NotIn', values);
  },
  message: 'Must not be one of {{values}}',
  properties: always((values: readonly unknown[]) =>
    isJsonValue(values) ? { not: { enum: values } } : undefined,
  ),
  check: (value, values) => (includesEqual(values, value) ? { values: show(values) } : undefined),
});

export type { Comparable, RangeOptions } from '@leyyo/rule-types';

/** The words of each comparison in the message of `@CompareFields`. */
const RELATIONS: Readonly<Record<FieldCompareOp, string>> = {
  eq: 'equal to',
  'not-eq': 'different from',
  gt: 'greater than',
  gte: 'at least',
  lt: 'less than',
  lte: 'at most',
};

/** Whether the order of two fields passes `op`. */
const ORDERS: Readonly<Record<'gt' | 'gte' | 'lt' | 'lte', (order: number) => boolean>> = {
  gt: (o) => o > 0,
  gte: (o) => o >= 0,
  lt: (o) => o < 0,
  lte: (o) => o <= 0,
};

/** The value of `key` in a plain object, a DTO or a map; `undefined` for anything else. */
function fieldOf(value: unknown, key: string): unknown {
  if (value instanceof Map) {
    return (value as Map<unknown, unknown>).get(key);
  }
  return typeof value === 'object' && value !== null
    ? (value as Readonly<Record<string, unknown>>)[key]
    : undefined;
}

/** Why `comparison` fails on `value`; `undefined` when it holds. */
function comparedFields(value: unknown, comparison: FieldComparison): ErrorParams | undefined {
  const { field, op, other } = comparison;
  const params = { field, relation: RELATIONS[op], other };
  const left = fieldOf(value, field);
  const right = fieldOf(value, other);
  if (left === undefined || right === undefined) {
    return typeof value === 'object' && value !== null ? undefined : params;
  }
  if (op === 'eq' || op === 'not-eq') {
    return isEqual(left, right) === (op === 'eq') ? undefined : params;
  }
  const order = kindOf(right) === undefined ? undefined : compare(left, right as Comparable);
  return order !== undefined && ORDERS[op](order) ? undefined : params;
}

/** The comparisons of `@CompareFields`: one, or a list. */
function comparisonsOf(
  options: FieldComparison | readonly FieldComparison[],
): readonly FieldComparison[] {
  return Array.isArray(options)
    ? (options as readonly FieldComparison[])
    : [options as FieldComparison];
}

/** Checks one comparison of `@CompareFields`. */
function checkComparison(comparison: FieldComparison): void {
  const rule = 'leyyo.rule.CompareFields';
  const { field, op, other } = comparison;
  if (typeof field !== 'string' || field === '') {
    failOption(rule, 'field', 'the name of a field');
  }
  if (typeof other !== 'string' || other === '' || other === field) {
    failOption(rule, 'other', 'the name of another field');
  }
  if (!(FieldCompareOpItems as readonly string[]).includes(op)) {
    failOption(rule, 'op', FieldCompareOpItems.join(', '));
  }
}

/**
 * Two fields of one object compared, on the DTO's class or on an object field:
 * `@CompareFields({ field: 'confirm', op: 'eq', other: 'password' })`; several comparisons in a
 * list, as the rule is given once per target:
 * `@CompareFields([{ field: 'confirm', op: 'eq', other: 'password' }, { field: 'endedAt', op: 'gt', other: 'startedAt' }])`.
 * A field left out passes (`@IsDefined` asks for it); an order of values of two kinds (a text and
 * a number) fails, and the first comparison that fails names its fields. It has no JSON Schema
 * part: the standard cannot compare two fields.
 */
export const CompareFields = defineValidator<
  FieldComparison | readonly FieldComparison[],
  'field' | 'class'
>({
  fqn: FQN.of('CompareFields'),
  targets: ['field', 'class'],
  validate: (options) => {
    const list = comparisonsOf(options);
    if (list.length === 0) {
      failOption('leyyo.rule.CompareFields', 'options', 'a comparison or a list of them');
    }
    list.forEach(checkComparison);
  },
  message: 'Field {{field}} must be {{relation}} field {{other}}',
  check: (value, options) => {
    const list = comparisonsOf(options);
    for (const comparison of list) {
      const failed = comparedFields(value, comparison);
      if (failed !== undefined) {
        return failed;
      }
    }
    return undefined;
  },
});
