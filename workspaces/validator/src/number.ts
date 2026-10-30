import { defineValidator, type ErrorParams } from '@leyyo/core';
import { z } from '@leyyo/rule-zod';
import { byKind } from './json-schema.ts';
import { checkDivisor, checkFinite } from './options.ts';
import { passes, zodTest } from './zod-test.ts';

type Numeric = number | bigint;

const isNumeric = (value: unknown): value is Numeric =>
  (typeof value === 'number' && !Number.isNaN(value)) || typeof value === 'bigint';

/** Checks a number or a bigint; any other value fails. */
function numeric(test: (value: Numeric) => boolean, params: ErrorParams = {}) {
  return (value: unknown): ErrorParams | undefined =>
    isNumeric(value) && test(value) ? undefined : params;
}

/**
 * Checks a number with zod (`onNumber`) and a bigint with own code (zod takes no fractional limits
 * for bigints); any other value fails. zod refuses `NaN` and the infinities.
 */
function viaZod(
  onNumber: (value: number) => boolean,
  onBigint: (value: bigint) => boolean,
  params: ErrorParams = {},
) {
  return (value: unknown): ErrorParams | undefined => {
    const isOk =
      typeof value === 'number' ? onNumber(value) : typeof value === 'bigint' && onBigint(value);
    return isOk ? undefined : params;
  };
}

const atLeast = zodTest((min: number) => z.number().gte(min));
const atMost = zodTest((max: number) => z.number().lte(max));
const multipleOf = zodTest((divisor: number) => z.number().multipleOf(divisor));
const POSITIVE = z.number().positive();
const NEGATIVE = z.number().negative();
const NON_POSITIVE = z.number().nonpositive();
const NON_NEGATIVE = z.number().nonnegative();
const EVEN = z.number().multipleOf(2);

/** The remainder of `value / divisor`, for numbers and bigints alike. */
function remainder(value: Numeric, divisor: number): Numeric | undefined {
  if (typeof value === 'bigint') {
    return Number.isInteger(divisor) && divisor !== 0 ? value % BigInt(divisor) : undefined;
  }
  return value % divisor;
}

const isZero = (value: Numeric | undefined): boolean => value !== undefined && Number(value) === 0;

/** A number (or bigint) at least `min`. */
export const Min = defineValidator<number>({
  fqn: 'leyyo.rule.Min',
  validate: (min) => {
    checkFinite('leyyo.rule.Min', min);
  },
  message: 'Must be at least {{min}}',
  properties: byKind({ number: (min: number) => ({ minimum: min }) }),
  check: (value, min) =>
    viaZod(
      (v) => atLeast(v, min),
      (v) => v >= min,
      { min },
    )(value),
});

/** A number (or bigint) at most `max`. */
export const Max = defineValidator<number>({
  fqn: 'leyyo.rule.Max',
  validate: (max) => {
    checkFinite('leyyo.rule.Max', max);
  },
  message: 'Must be at most {{max}}',
  properties: byKind({ number: (max: number) => ({ maximum: max }) }),
  check: (value, max) =>
    viaZod(
      (v) => atMost(v, max),
      (v) => v <= max,
      { max },
    )(value),
});

/** A number above 0. */
export const IsPositive = defineValidator({
  fqn: 'leyyo.rule.IsPositive',
  message: 'Must be above 0',
  properties: byKind({ number: () => ({ exclusiveMinimum: 0 }) }),
  check: viaZod(
    (v) => passes(POSITIVE, v),
    (v) => v > 0n,
  ),
});

/** A number below 0. */
export const IsNegative = defineValidator({
  fqn: 'leyyo.rule.IsNegative',
  message: 'Must be below 0',
  properties: byKind({ number: () => ({ exclusiveMaximum: 0 }) }),
  check: viaZod(
    (v) => passes(NEGATIVE, v),
    (v) => v < 0n,
  ),
});

/** A number of 0 or below. */
export const NotPositive = defineValidator({
  fqn: 'leyyo.rule.NotPositive',
  message: 'Must be 0 or below',
  properties: byKind({ number: () => ({ maximum: 0 }) }),
  check: viaZod(
    (v) => passes(NON_POSITIVE, v),
    (v) => v <= 0n,
  ),
});

/** A number of 0 or above. */
export const NotNegative = defineValidator({
  fqn: 'leyyo.rule.NotNegative',
  message: 'Must be 0 or above',
  properties: byKind({ number: () => ({ minimum: 0 }) }),
  check: viaZod(
    (v) => passes(NON_NEGATIVE, v),
    (v) => v >= 0n,
  ),
});

/** A number that `divisor` divides without a remainder (`multipleOf`); `divisor` is not 0. */
export const IsDivisibleBy = defineValidator<number>({
  fqn: 'leyyo.rule.IsDivisibleBy',
  validate: (divisor) => {
    checkDivisor('leyyo.rule.IsDivisibleBy', divisor);
  },
  message: 'Must be divisible by {{divisor}}',
  properties: byKind({ number: (divisor: number) => ({ multipleOf: divisor }) }),
  check: (value, divisor) =>
    viaZod(
      (v) => multipleOf(v, divisor),
      (v) => isZero(remainder(v, divisor)),
      { divisor },
    )(value),
});

/** A number that `divisor` does not divide without a remainder; `divisor` is not 0. */
export const NotDivisibleBy = defineValidator<number>({
  fqn: 'leyyo.rule.NotDivisibleBy',
  validate: (divisor) => {
    checkDivisor('leyyo.rule.NotDivisibleBy', divisor);
  },
  message: 'Must not be divisible by {{divisor}}',
  properties: byKind({ number: (divisor: number) => ({ not: { multipleOf: divisor } }) }),
  check: (value, divisor) =>
    numeric(
      (v) => {
        const rest = remainder(v, divisor);
        return rest !== undefined && !isZero(rest);
      },
      { divisor },
    )(value),
});

/** An even integer (negative ones too). */
export const IsEven = defineValidator({
  fqn: 'leyyo.rule.IsEven',
  message: 'Must be an even number',
  properties: byKind({ number: () => ({ multipleOf: 2 }) }),
  check: viaZod(
    (v) => passes(EVEN, v),
    (v) => v % 2n === 0n,
  ),
});

/** An odd integer (negative ones too). */
export const IsOdd = defineValidator({
  fqn: 'leyyo.rule.IsOdd',
  message: 'Must be an odd number',
  properties: byKind({ number: () => ({ multipleOf: 1, not: { multipleOf: 2 } }) }),
  check: numeric((v) => {
    const rest = remainder(v, 2);
    return rest !== undefined && Math.abs(Number(rest)) === 1;
  }),
});
