import { defineValidator } from '@leyyo/core';
import { byKind, failOption, samples } from '@leyyo/rule';
import validator from 'validator';
import type { LocaleDateOptions } from '@leyyo/rule-types';
import { z, zodPasses as passes, zodSchemaPart as partOf } from '@leyyo/rule-zod';
import { FQN } from './leyyo/namespace.ts';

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

/**
 * A format of `@IsLocaleDate`: a day, a month and a year in one of the three common orders, each
 * as `D` or `DD`, `M` or `MM`, `YY` or `YYYY`, joined by the same one of `.`, `/` and `-`.
 */
const DATE_FORMAT =
  /^(?:Y{4}|Y{2})([./-])M{1,2}\1D{1,2}$|^M{1,2}([./-])D{1,2}\2(?:Y{4}|Y{2})$|^D{1,2}([./-])M{1,2}\3(?:Y{4}|Y{2})$/;

/** The delimiter of a format of `@IsLocaleDate`. */
const delimiterOf = (format: string): string => /[./-]/.exec(format)?.[0] ?? '/';

/** Whether `value` is a date of the calendar written as `format`. */
function isLocaleDate(value: unknown, format: string): boolean {
  return (
    typeof value === 'string' &&
    validator.isDate(value, { format, strictMode: true, delimiters: [delimiterOf(format)] })
  );
}

/**
 * 31 December 2026 and 5 March 2027 written as `format`; a date whose day or month is wider than
 * its part (`31` as `D`) is left out.
 */
function sampleDatesOf(format: string): string[] {
  const delimiter = delimiterOf(format);
  const parts = format.split(delimiter);
  return [
    [2026, 12, 31],
    [2027, 3, 5],
  ].flatMap(([year = 0, month = 0, day = 0]) => {
    const texts = parts.map((part) =>
      part.startsWith('Y')
        ? String(year).slice(-part.length)
        : String(part.startsWith('M') ? month : day).padStart(part.length, '0'),
    );
    return texts.every((text, index) => text.length === parts[index]?.length)
      ? [texts.join(delimiter)]
      : [];
  });
}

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
  fqn: FQN.of('IsIsoDuration'),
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
  fqn: FQN.of('IsYearMonth'),
  primitive: 'string',
  message: 'Must be a month as YYYY-MM',
  properties: {
    ...byKind({ string: () => ({ pattern: YEAR_MONTH.source }) }),
    ...samples({ string: () => ['2026-12', '2027-01'] }),
  },
  check: (value) => (typeof value === 'string' && YEAR_MONTH.test(value) ? undefined : {}),
});

/**
 * A date of the calendar written the way a country writes it (rule-3), in the order and width of
 * `format`: `DD.MM.YYYY` takes `31.12.2026`, `MM/DD/YYYY` takes `12/31/2026`, `D.M.YY` takes
 * `5.3.27`. Each part is as wide as its letters (`D` and `M` are one digit, so they fit only the
 * first nine), the day exists in its month (`29.02.2026` fails), and a two-digit year is one of
 * 2000 to 2099. What users type and files of other systems hold; between services a date is
 * `@IsIsoDate` of `@leyyo/rule-validator`.
 */
export const IsLocaleDate = defineValidator<LocaleDateOptions>({
  fqn: FQN.of('IsLocaleDate'),
  primitive: 'string',
  validate: (options) => {
    const format: unknown = options.format;
    if (typeof format !== 'string' || !DATE_FORMAT.test(format)) {
      failOption(
        'leyyo.rule.IsLocaleDate',
        'format',
        'a day (D, DD), a month (M, MM) and a year (YY, YYYY) in the order DMY, MDY or YMD, joined by one of . / -',
      );
    }
  },
  message: 'Must be a date as {{format}}',
  properties: samples({
    string: (options: LocaleDateOptions) =>
      sampleDatesOf(options.format).filter((d) => isLocaleDate(d, options.format)),
  }),
  check: (value, options) =>
    isLocaleDate(value, options.format) ? undefined : { format: options.format },
});

/**
 * A Unix time in whole seconds (`1767225600` is 2026-01-01T00:00:00Z), negative before 1970, as
 * far as a `Date` reaches (±8.64e12). Milliseconds are not told apart: `Date.now()` passes as a
 * time far in the future.
 */
export const IsUnixTimestamp = defineValidator({
  fqn: FQN.of('IsUnixTimestamp'),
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
  fqn: FQN.of('IsCronExpression'),
  primitive: 'string',
  message: 'Must be a cron schedule',
  properties: samples({ string: () => ['0 3 * * 1-5', '*/15 * * * *', '@daily'] }),
  check: (value) => (isCron(value) ? undefined : {}),
});

export type { LocaleDateOptions } from '@leyyo/rule-types';
