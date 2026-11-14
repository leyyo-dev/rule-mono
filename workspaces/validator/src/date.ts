import { defineValidator, type ErrorParams } from '@leyyo/core';
import { z } from '@leyyo/rule-zod';
import {
  dateTool,
  DatePartItems,
  TimeEdgeItems,
  TimeUnitItems,
  type DatePart,
  type TimeEdge,
  type TimeUnit,
} from '@leyyo/util-date';
import { checkDate, checkInteger, failOption } from './options.ts';
import { zodTest } from './zod-test.ts';

/**
 * The units of `@After` and `@Before` and the parts of `@InRange` and `@NotInRange`, in UTC, from
 * `@leyyo/util-date`: months, quarters and days count from 1; `day-of-week` is ISO (1 Monday ...
 * 7 Sunday); `week` is the ISO week of the year (1-53).
 */
export type { DatePart, TimeUnit } from '@leyyo/util-date';

/** Options of `@After` and `@Before`: a time measured from now, in UTC. */
export interface RelativeTime {
  /** How many units, a whole number; 0 is now. */
  readonly amount: number;
  readonly unit: TimeUnit;
  /**
   * Moves now to the start or the end of a unit first: `{ amount: 1, unit: 'day', edge:
   * ['start', 'day'] }` is tomorrow at 00:00.
   */
  readonly edge?: readonly [TimeEdge, TimeUnit];
}

/** How a part of a date is compared; exactly one of the fields. */
export type PartCondition =
  | { readonly equals: number }
  | { readonly not: number }
  | { readonly greaterThan: number }
  | { readonly lessThan: number }
  | { readonly in: readonly number[] }
  | { readonly notIn: readonly number[] }
  | { readonly between: readonly [number, number] }
  | { readonly notBetween: readonly [number, number] };

/** Options of `@InRange` and `@NotInRange`: a part of the date and how it is compared. */
export type PartRange = { readonly part: DatePart } & PartCondition;

const isDate = (value: unknown): value is Date =>
  value instanceof Date && !Number.isNaN(value.getTime());

/** Checks a valid date; any other value fails. */
function date(test: (value: Date) => boolean, params: ErrorParams = {}) {
  return (value: unknown): ErrorParams | undefined =>
    isDate(value) && test(value) ? undefined : params;
}

/** A whole amount, a known unit and, when given, a known edge. */
function checkRelative(rule: string, time: RelativeTime): void {
  checkInteger(rule, time.amount, 'amount');
  if (!(TimeUnitItems as readonly string[]).includes(time.unit)) {
    failOption(rule, 'unit', `one of ${TimeUnitItems.join(', ')}`);
  }
  const edge = time.edge;
  if (
    edge !== undefined &&
    !(
      (TimeEdgeItems as readonly string[]).includes(edge[0]) &&
      (TimeUnitItems as readonly string[]).includes(edge[1])
    )
  ) {
    failOption(rule, 'edge', '[start or end, a unit]');
  }
}

/** The fields of a condition, by the number of values each takes. */
const ONE_NUMBER = ['equals', 'not', 'greaterThan', 'lessThan'] as const;
const NUMBER_LIST = ['in', 'notIn'] as const;
const NUMBER_PAIR = ['between', 'notBetween'] as const;
const CONDITIONS: readonly string[] = [...ONE_NUMBER, ...NUMBER_LIST, ...NUMBER_PAIR];

/** A known part of a date and exactly one condition with values of its shape. */
function checkPart(rule: string, range: PartRange): void {
  if (!(DatePartItems as readonly string[]).includes(range.part)) {
    failOption(rule, 'part', `one of ${DatePartItems.join(', ')}`);
  }
  const record = range as unknown as Readonly<Record<string, unknown>>;
  const given = CONDITIONS.filter((c) => record[c] !== undefined);
  const [condition] = given;
  if (condition === undefined || given.length > 1) {
    failOption(rule, 'condition', `exactly one of ${CONDITIONS.join(', ')}`);
  }
  const value = record[condition];
  const isNumber = (v: unknown): boolean => typeof v === 'number' && Number.isFinite(v);
  if ((ONE_NUMBER as readonly string[]).includes(condition)) {
    if (!isNumber(value)) {
      failOption(rule, condition, 'a finite number');
    }
  } else if ((NUMBER_LIST as readonly string[]).includes(condition)) {
    if (!Array.isArray(value) || value.length === 0 || !value.every(isNumber)) {
      failOption(rule, condition, 'a list of finite numbers with at least one item');
    }
  } else if (
    !Array.isArray(value) ||
    value.length !== 2 ||
    !value.every(isNumber) ||
    (value[0] as number) > (value[1] as number)
  ) {
    failOption(rule, condition, 'two finite numbers, the first not above the second');
  }
}

/** The time `relative` points at, from now; `sign` -1 goes back. */
function resolve(relative: RelativeTime, sign: 1 | -1): Date {
  return dateTool.resolve({ ...relative, amount: sign * relative.amount });
}

/** Whether a number meets a condition. */
function meets(value: number, condition: PartCondition): boolean {
  if ('equals' in condition) {
    return value === condition.equals;
  }
  if ('not' in condition) {
    return value !== condition.not;
  }
  if ('greaterThan' in condition) {
    return value > condition.greaterThan;
  }
  if ('lessThan' in condition) {
    return value < condition.lessThan;
  }
  if ('in' in condition) {
    return condition.in.includes(value);
  }
  if ('notIn' in condition) {
    return !condition.notIn.includes(value);
  }
  if ('between' in condition) {
    return value >= condition.between[0] && value <= condition.between[1];
  }
  return value < condition.notBetween[0] || value > condition.notBetween[1];
}

const notBefore = zodTest((min: Date) => z.date().min(min));
const notAfter = zodTest((max: Date) => z.date().max(max));

/** A date at `min` or later. */
export const MinDate = defineValidator<Date>({
  fqn: 'leyyo.rule.MinDate',
  validate: (min) => {
    checkDate('leyyo.rule.MinDate', min);
  },
  message: 'Must be {{min}} or later',
  check: (value, min) => (notBefore(value, min) ? undefined : { min: min.toISOString() }),
});

/** A date at `max` or earlier. */
export const MaxDate = defineValidator<Date>({
  fqn: 'leyyo.rule.MaxDate',
  validate: (max) => {
    checkDate('leyyo.rule.MaxDate', max);
  },
  message: 'Must be {{max}} or earlier',
  check: (value, max) => (notAfter(value, max) ? undefined : { max: max.toISOString() }),
});

/**
 * A date at the given time from now or later: `@After({ amount: 1, unit: 'hour' })` is at least
 * an hour ahead. The time is worked out at every check.
 */
export const After = defineValidator<RelativeTime>({
  fqn: 'leyyo.rule.After',
  validate: (time) => {
    checkRelative('leyyo.rule.After', time);
  },
  message: 'Must be {{after}} or later',
  check: (value, relative) => {
    const after = resolve(relative, 1);
    return date((v) => v.getTime() >= after.getTime(), { after: after.toISOString() })(value);
  },
});

/**
 * A date at the given time before now or earlier: `@Before({ amount: 18, unit: 'year' })` is at
 * least 18 years back.
 */
export const Before = defineValidator<RelativeTime>({
  fqn: 'leyyo.rule.Before',
  validate: (time) => {
    checkRelative('leyyo.rule.Before', time);
  },
  message: 'Must be {{before}} or earlier',
  check: (value, relative) => {
    const before = resolve(relative, -1);
    return date((v) => v.getTime() <= before.getTime(), { before: before.toISOString() })(value);
  },
});

/** A date whose part meets the condition: `@InRange({ part: 'day-of-week', between: [1, 5] })`. */
export const InRange = defineValidator<PartRange>({
  fqn: 'leyyo.rule.InRange',
  validate: (range) => {
    checkPart('leyyo.rule.InRange', range);
  },
  message: 'Its {{part}} must meet the condition',
  check: (value, range) =>
    date((v) => meets(dateTool.part(v, range.part), range), { part: range.part })(value),
});

/** A date whose part does not meet the condition: `@NotInRange({ part: 'hour', between: [0, 6] })`. */
export const NotInRange = defineValidator<PartRange>({
  fqn: 'leyyo.rule.NotInRange',
  validate: (range) => {
    checkPart('leyyo.rule.NotInRange', range);
  },
  message: 'Its {{part}} must not meet the condition',
  check: (value, range) =>
    date((v) => !meets(dateTool.part(v, range.part), range), { part: range.part })(value),
});
