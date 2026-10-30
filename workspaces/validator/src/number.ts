import { defineValidator, type ErrorParams } from '@leyyo/core';
import { checkDivisor, checkFinite } from './options.ts';

type Numeric = number | bigint;

const isNumeric = (value: unknown): value is Numeric =>
  (typeof value === 'number' && !Number.isNaN(value)) || typeof value === 'bigint';

/** Checks a number or a bigint; any other value fails. */
function numeric(test: (value: Numeric) => boolean, params: ErrorParams = {}) {
  return (value: unknown): ErrorParams | undefined =>
    isNumeric(value) && test(value) ? undefined : params;
}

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
  check: (value, min) => numeric((v) => v >= min, { min })(value),
});

/** A number (or bigint) at most `max`. */
export const Max = defineValidator<number>({
  fqn: 'leyyo.rule.Max',
  validate: (max) => {
    checkFinite('leyyo.rule.Max', max);
  },
  message: 'Must be at most {{max}}',
  check: (value, max) => numeric((v) => v <= max, { max })(value),
});

/** A number above 0. */
export const IsPositive = defineValidator({
  fqn: 'leyyo.rule.IsPositive',
  message: 'Must be above 0',
  check: numeric((v) => v > 0),
});

/** A number below 0. */
export const IsNegative = defineValidator({
  fqn: 'leyyo.rule.IsNegative',
  message: 'Must be below 0',
  check: numeric((v) => v < 0),
});

/** A number of 0 or below. */
export const NotPositive = defineValidator({
  fqn: 'leyyo.rule.NotPositive',
  message: 'Must be 0 or below',
  check: numeric((v) => v <= 0),
});

/** A number of 0 or above. */
export const NotNegative = defineValidator({
  fqn: 'leyyo.rule.NotNegative',
  message: 'Must be 0 or above',
  check: numeric((v) => v >= 0),
});

/** A number that `divisor` divides without a remainder (`multipleOf`); `divisor` is not 0. */
export const IsDivisibleBy = defineValidator<number>({
  fqn: 'leyyo.rule.IsDivisibleBy',
  validate: (divisor) => {
    checkDivisor('leyyo.rule.IsDivisibleBy', divisor);
  },
  message: 'Must be divisible by {{divisor}}',
  check: (value, divisor) => numeric((v) => isZero(remainder(v, divisor)), { divisor })(value),
});

/** A number that `divisor` does not divide without a remainder; `divisor` is not 0. */
export const NotDivisibleBy = defineValidator<number>({
  fqn: 'leyyo.rule.NotDivisibleBy',
  validate: (divisor) => {
    checkDivisor('leyyo.rule.NotDivisibleBy', divisor);
  },
  message: 'Must not be divisible by {{divisor}}',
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
  check: numeric((v) => isZero(remainder(v, 2))),
});

/** An odd integer (negative ones too). */
export const IsOdd = defineValidator({
  fqn: 'leyyo.rule.IsOdd',
  message: 'Must be an odd number',
  check: numeric((v) => {
    const rest = remainder(v, 2);
    return rest !== undefined && Math.abs(Number(rest)) === 1;
  }),
});
