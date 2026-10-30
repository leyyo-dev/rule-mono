import { defineValidator, type ErrorParams } from '@leyyo/core';
import { z } from '@leyyo/rule-zod';
import { checkDate, checkFinite } from './options.ts';
import { zodTest } from './zod-test.ts';

/** A unit of time for `@After` and `@Before`. */
export type TimeUnit =
  'year' | 'quarter' | 'month' | 'week' | 'day' | 'hour' | 'minute' | 'second' | 'millisecond';

/**
 * A part of a date for `@InRange` and `@NotInRange`, in UTC. Months, quarters and days count from
 * 1; `day-of-week` is ISO (1 Monday ... 7 Sunday); `week` is the ISO week of the year (1-53).
 */
export type DatePart =
  | 'year'
  | 'quarter'
  | 'month'
  | 'month-of-quarter'
  | 'week'
  | 'week-of-month'
  | 'day'
  | 'day-of-week'
  | 'day-of-year'
  | 'hour'
  | 'minute'
  | 'second'
  | 'millisecond';

/** Options of `@After` and `@Before`: a time measured from now, in UTC. */
export interface RelativeTime {
  /** How many units; 0 is now. */
  readonly amount: number;
  readonly unit: TimeUnit;
  /**
   * Moves now to the start or the end of a unit first: `{ amount: 1, unit: 'day', edge:
   * ['start', 'day'] }` is tomorrow at 00:00.
   */
  readonly edge?: readonly ['start' | 'end', TimeUnit];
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

const DAY_MS = 86_400_000;

const isDate = (value: unknown): value is Date =>
  value instanceof Date && !Number.isNaN(value.getTime());

/** Checks a valid date; any other value fails. */
function date(test: (value: Date) => boolean, params: ErrorParams = {}) {
  return (value: unknown): ErrorParams | undefined =>
    isDate(value) && test(value) ? undefined : params;
}

/** Adds months in UTC, keeping the day inside the month: Jan 31 + 1 month is Feb 28 (or 29). */
function addMonths(time: Date, months: number): Date {
  const result = new Date(time);
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const last = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(day, last));
  return result;
}

const FIXED_MS: Partial<Record<TimeUnit, number>> = {
  week: 7 * DAY_MS,
  day: DAY_MS,
  hour: 3_600_000,
  minute: 60_000,
  second: 1000,
  millisecond: 1,
};

function add(time: Date, amount: number, unit: TimeUnit): Date {
  switch (unit) {
    case 'year':
      return addMonths(time, amount * 12);
    case 'quarter':
      return addMonths(time, amount * 3);
    case 'month':
      return addMonths(time, amount);
    case 'week':
    case 'day':
    case 'hour':
    case 'minute':
    case 'second':
    case 'millisecond':
      return new Date(time.getTime() + amount * (FIXED_MS[unit] ?? 1));
  }
}

/** The start of the unit that holds `time`, in UTC; weeks start on Monday (ISO). */
function startOf(time: Date, unit: TimeUnit): Date {
  const y = time.getUTCFullYear();
  const m = time.getUTCMonth();
  const d = time.getUTCDate();
  switch (unit) {
    case 'year':
      return new Date(Date.UTC(y, 0, 1));
    case 'quarter':
      return new Date(Date.UTC(y, m - (m % 3), 1));
    case 'month':
      return new Date(Date.UTC(y, m, 1));
    case 'week':
      return new Date(Date.UTC(y, m, d - ((time.getUTCDay() + 6) % 7)));
    case 'day':
    case 'hour':
    case 'minute':
    case 'second':
    case 'millisecond': {
      const size = FIXED_MS[unit] ?? 1;
      return new Date(Math.floor(time.getTime() / size) * size);
    }
  }
}

/** The last millisecond of the unit that holds `time`, in UTC. */
function endOf(time: Date, unit: TimeUnit): Date {
  return new Date(add(startOf(time, unit), 1, unit).getTime() - 1);
}

/** The time `relative` points at, from `now`; `sign` -1 goes back. */
function resolve(relative: RelativeTime, sign: 1 | -1, now: Date): Date {
  const edge = relative.edge;
  const base =
    edge === undefined ? now : edge[0] === 'start' ? startOf(now, edge[1]) : endOf(now, edge[1]);
  return add(base, sign * relative.amount, relative.unit);
}

/** The ISO week of the year (1-53) of a date. */
function isoWeek(time: Date): number {
  // The week of the Thursday of the date's week is the date's week (ISO 8601).
  const day = (time.getUTCDay() + 6) % 7;
  const thursday = Date.UTC(time.getUTCFullYear(), time.getUTCMonth(), time.getUTCDate() - day + 3);
  const yearStart = Date.UTC(new Date(thursday).getUTCFullYear(), 0, 1);
  return Math.floor((thursday - yearStart) / DAY_MS / 7) + 1;
}

/** A part of a date, in UTC. */
function datePart(time: Date, part: DatePart): number {
  const month = time.getUTCMonth();
  switch (part) {
    case 'year':
      return time.getUTCFullYear();
    case 'quarter':
      return Math.floor(month / 3) + 1;
    case 'month':
      return month + 1;
    case 'month-of-quarter':
      return (month % 3) + 1;
    case 'week':
      return isoWeek(time);
    case 'week-of-month':
      return Math.ceil(time.getUTCDate() / 7);
    case 'day':
      return time.getUTCDate();
    case 'day-of-week':
      return ((time.getUTCDay() + 6) % 7) + 1;
    case 'day-of-year':
      return Math.floor((time.getTime() - Date.UTC(time.getUTCFullYear(), 0, 1)) / DAY_MS) + 1;
    case 'hour':
      return time.getUTCHours();
    case 'minute':
      return time.getUTCMinutes();
    case 'second':
      return time.getUTCSeconds();
    case 'millisecond':
      return time.getUTCMilliseconds();
  }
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
    checkFinite('leyyo.rule.After', time.amount, 'amount');
  },
  message: 'Must be {{after}} or later',
  check: (value, relative) => {
    const after = resolve(relative, 1, new Date());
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
    checkFinite('leyyo.rule.Before', time.amount, 'amount');
  },
  message: 'Must be {{before}} or earlier',
  check: (value, relative) => {
    const before = resolve(relative, -1, new Date());
    return date((v) => v.getTime() <= before.getTime(), { before: before.toISOString() })(value);
  },
});

/** A date whose part meets the condition: `@InRange({ part: 'day-of-week', between: [1, 5] })`. */
export const InRange = defineValidator<PartRange>({
  fqn: 'leyyo.rule.InRange',
  message: 'Its {{part}} must meet the condition',
  check: (value, range) =>
    date((v) => meets(datePart(v, range.part), range), { part: range.part })(value),
});

/** A date whose part does not meet the condition: `@NotInRange({ part: 'hour', between: [0, 6] })`. */
export const NotInRange = defineValidator<PartRange>({
  fqn: 'leyyo.rule.NotInRange',
  message: 'Its {{part}} must not meet the condition',
  check: (value, range) =>
    date((v) => !meets(datePart(v, range.part), range), { part: range.part })(value),
});
