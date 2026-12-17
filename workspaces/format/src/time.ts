import { defineValidator } from '@leyyo/core';
import { byKind, samples } from '@leyyo/rule';
import { z, zodPasses as passes, zodSchemaPart as partOf } from '@leyyo/rule-zod';

// The time formats of rule-10: ISO 8601 durations, months of a year, Unix times in seconds and
// cron schedules. Time zones are `TimeZone` of `@leyyo/core` (`leyyo.core.TimeZone`).

const DURATION = z.iso.duration();
/** A month of a year: four digits, a dash and `01` to `12`. */
const YEAR_MONTH = /^[0-9]{4}-(?:0[1-9]|1[0-2])$/;
/** The largest Unix time in seconds a `Date` holds: 8.64e15 ms. */
const MAX_UNIX_SECONDS = 8_640_000_000_000;
/** The macros of a cron schedule that Kubernetes CronJobs and the common cron daemons take. */
const CRON_MACROS = [
  '@yearly',
  '@annually',
  '@monthly',
  '@weekly',
  '@daily',
  '@midnight',
  '@hourly',
];
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** A field of a cron schedule: its lowest and highest value and the names of its values. */
interface CronField {
  readonly min: number;
  readonly max: number;
  /** The names of the values from `nameBase` on (`jan` is 1, `sun` is 0). */
  readonly names?: readonly string[];
  readonly nameBase?: number;
}

/** Minute, hour, day of the month, month, day of the week (0 and 7 are Sunday). */
const CRON_FIELDS: readonly CronField[] = [
  { min: 0, max: 59 },
  { min: 0, max: 23 },
  { min: 1, max: 31 },
  { min: 1, max: 12, names: MONTHS, nameBase: 1 },
  { min: 0, max: 7, names: DAYS, nameBase: 0 },
];

/** The number of one value of a cron field, by its digits or its name; `undefined` when wrong. */
function cronValueOf(text: string, field: CronField): number | undefined {
  let value: number | undefined;
  if (/^[0-9]{1,2}$/.test(text)) {
    value = Number(text);
  } else {
    const index = field.names?.indexOf(text.toLowerCase()) ?? -1;
    value = index < 0 ? undefined : index + (field.nameBase ?? 0);
  }
  return value !== undefined && value >= field.min && value <= field.max ? value : undefined;
}

/** Whether one item of a cron field is right: `*`, `5`, `1-5`, `*\/15`, `0-30/5`, `mon-fri`. */
function cronItemOk(item: string, field: CronField): boolean {
  const [range = '', step, ...rest] = item.split('/');
  if (rest.length > 0 || (step !== undefined && !/^[1-9][0-9]{0,1}$/.test(step))) {
    return false;
  }
  if (range === '*') {
    return true;
  }
  const [from = '', to, ...more] = range.split('-');
  if (more.length > 0) {
    return false;
  }
  const start = cronValueOf(from, field);
  if (to === undefined) {
    return start !== undefined;
  }
  const end = cronValueOf(to, field);
  return start !== undefined && end !== undefined && start <= end;
}

/** Whether `value` is a cron schedule of five fields or one of the macros. */
function isCron(value: unknown): boolean {
  if (typeof value !== 'string') {
    return false;
  }
  if (CRON_MACROS.includes(value)) {
    return true;
  }
  const fields = value.split(/[ \t]+/);
  return (
    fields.length === CRON_FIELDS.length &&
    fields.every((text, index) => {
      const field = CRON_FIELDS[index];
      return field !== undefined && text.split(',').every((i) => cronItemOk(i, field));
    })
  );
}

/**
 * A duration of ISO 8601: `P1DT2H`, `PT30M`, `PT1.5S`, or weeks alone (`P2W`); no sign, and only
 * the seconds take a fraction.
 * @see ISO 8601
 */
export const IsIsoDuration = defineValidator({
  fqn: 'leyyo.rule.IsIsoDuration',
  primitive: 'string',
  message: 'Must be an ISO 8601 duration',
  properties: {
    ...byKind({ string: () => partOf(DURATION) }),
    ...samples({ string: () => ['P1DT2H', 'PT30M', 'P2W'] }),
  },
  check: (value) => (passes(DURATION, value) ? undefined : {}),
});

/** A month of a year as `YYYY-MM` (`2026-12`), the form of ISO 8601 and of `<input type="month">`. */
export const IsYearMonth = defineValidator({
  fqn: 'leyyo.rule.IsYearMonth',
  primitive: 'string',
  message: 'Must be a month as YYYY-MM',
  properties: {
    ...byKind({ string: () => ({ pattern: YEAR_MONTH.source }) }),
    ...samples({ string: () => ['2026-12', '2027-01'] }),
  },
  check: (value) => (typeof value === 'string' && YEAR_MONTH.test(value) ? undefined : {}),
});

/**
 * A Unix time in whole seconds (`1767225600` is 2026-01-01T00:00:00Z), negative before 1970, as
 * far as a `Date` reaches (±8.64e12). Milliseconds are not told apart: `Date.now()` passes as a
 * time far in the future.
 */
export const IsUnixTimestamp = defineValidator({
  fqn: 'leyyo.rule.IsUnixTimestamp',
  primitive: 'number',
  message: 'Must be a Unix time in seconds',
  properties: {
    ...byKind({
      number: () => ({ minimum: -MAX_UNIX_SECONDS, maximum: MAX_UNIX_SECONDS, multipleOf: 1 }),
    }),
    ...samples({ number: () => [1767225600, 0] }),
  },
  check: (value) =>
    typeof value === 'number' && Number.isInteger(value) && Math.abs(value) <= MAX_UNIX_SECONDS
      ? undefined
      : {},
});

/**
 * A cron schedule of five fields, as Kubernetes CronJobs and the cron daemons take it: minute
 * (0-59), hour (0-23), day of the month (1-31), month (1-12 or `jan`-`dec`) and day of the week
 * (0-7, 0 and 7 are Sunday, or `sun`-`sat`). A field is `*`, a value, a range (`1-5`), any of them
 * with a step (`*\/15`, `0-30/5`), or a list of them (`1,15`). Or one of the macros `@yearly`,
 * `@annually`, `@monthly`, `@weekly`, `@daily`, `@midnight`, `@hourly`. Seconds (six fields) and
 * Quartz's `?`, `L`, `W` and `#` are not taken.
 */
export const IsCronExpression = defineValidator({
  fqn: 'leyyo.rule.IsCronExpression',
  primitive: 'string',
  message: 'Must be a cron schedule',
  properties: samples({ string: () => ['0 3 * * 1-5', '*/15 * * * *', '@daily'] }),
  check: (value) => (isCron(value) ? undefined : {}),
});
