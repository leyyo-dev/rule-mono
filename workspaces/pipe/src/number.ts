import { definePipe } from '@leyyo/core';

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** Raises a number below `min` to `min` instead of refusing it. */
export const CropMin = definePipe<number>({
  fqn: 'leyyo.rule.CropMin',
  mode: 'beforeValidate',
  transform: (value, min) => (isNumber(value) ? Math.max(value, min) : value),
});

/** Lowers a number above `max` to `max` instead of refusing it. */
export const CropMax = definePipe<number>({
  fqn: 'leyyo.rule.CropMax',
  mode: 'beforeValidate',
  transform: (value, max) => (isNumber(value) ? Math.min(value, max) : value),
});

/** Rounds a number down to an integer. */
export const Floor = definePipe({
  fqn: 'leyyo.rule.Floor',
  mode: 'beforeValidate',
  transform: (value) => (isNumber(value) ? Math.floor(value) : value),
});

/** Rounds a number to the nearest integer; halves go up (`2.5` → `3`, `-2.5` → `-2`). */
export const Round = definePipe({
  fqn: 'leyyo.rule.Round',
  mode: 'beforeValidate',
  transform: (value) => (isNumber(value) ? Math.round(value) : value),
});

/**
 * Multiplies a number, e.g. seconds into milliseconds: `@Multiply(1000)`. Unlike the other pipes
 * it is not idempotent: use it where a value passes the pipeline once (an input DTO), never on a
 * value that may be read again.
 */
export const Multiply = definePipe<number>({
  fqn: 'leyyo.rule.Multiply',
  mode: 'beforeValidate',
  transform: (value, factor) => (isNumber(value) ? value * factor : value),
});

/**
 * Divides a number, e.g. cents into units: `@Divide(100)`; a divisor of 0 leaves the value as it
 * is. Not idempotent, like `@Multiply`.
 */
export const Divide = definePipe<number>({
  fqn: 'leyyo.rule.Divide',
  mode: 'beforeValidate',
  transform: (value, divisor) => (isNumber(value) && divisor !== 0 ? value / divisor : value),
});

/** Drops the fraction of a number (`2.7` → `2`, `-2.7` → `-2`). */
export const Trunc = definePipe({
  fqn: 'leyyo.rule.Trunc',
  mode: 'beforeValidate',
  transform: (value) => (isNumber(value) ? Math.trunc(value) : value),
});
