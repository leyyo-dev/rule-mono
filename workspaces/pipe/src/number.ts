import { definePipe } from '@leyyo/core';
import { checkDivisor, checkFinite } from '@leyyo/rule';
import { FQN } from './leyyo/namespace.ts';

const isNumber = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/** Raises a number below `min` to `min` instead of refusing it. */
export const CropMin = definePipe<number>({
  fqn: FQN.of('CropMin'),
  validate: (min) => {
    checkFinite('leyyo.rule.CropMin', min);
  },
  mode: 'beforeValidate',
  transform: (value, min) => (isNumber(value) ? Math.max(value, min) : value),
});

/** Lowers a number above `max` to `max` instead of refusing it. */
export const CropMax = definePipe<number>({
  fqn: FQN.of('CropMax'),
  validate: (max) => {
    checkFinite('leyyo.rule.CropMax', max);
  },
  mode: 'beforeValidate',
  transform: (value, max) => (isNumber(value) ? Math.min(value, max) : value),
});

/** Rounds a number down to an integer. */
export const Floor = definePipe({
  fqn: FQN.of('Floor'),
  mode: 'beforeValidate',
  transform: (value) => (isNumber(value) ? Math.floor(value) : value),
});

/** Rounds a number to the nearest integer; halves go up (`2.5` → `3`, `-2.5` → `-2`). */
export const Round = definePipe({
  fqn: FQN.of('Round'),
  mode: 'beforeValidate',
  transform: (value) => (isNumber(value) ? Math.round(value) : value),
});

/**
 * Multiplies a number, e.g. seconds into milliseconds: `@Multiply(1000)`. Unlike the other pipes
 * it is not idempotent: use it where a value passes the pipeline once (an input DTO), never on a
 * value that may be read again.
 */
export const Multiply = definePipe<number>({
  fqn: FQN.of('Multiply'),
  validate: (factor) => {
    checkFinite('leyyo.rule.Multiply', factor);
  },
  mode: 'beforeValidate',
  transform: (value, factor) => (isNumber(value) ? value * factor : value),
});

/**
 * Divides a number, e.g. cents into units: `@Divide(100)`; a divisor of 0 is refused where the
 * decorator is made. Not idempotent, like `@Multiply`.
 */
export const Divide = definePipe<number>({
  fqn: FQN.of('Divide'),
  validate: (divisor) => {
    checkDivisor('leyyo.rule.Divide', divisor);
  },
  mode: 'beforeValidate',
  transform: (value, divisor) => (isNumber(value) ? value / divisor : value),
});

/** Drops the fraction of a number (`2.7` → `2`, `-2.7` → `-2`). */
export const Trunc = definePipe({
  fqn: FQN.of('Trunc'),
  mode: 'beforeValidate',
  transform: (value) => (isNumber(value) ? Math.trunc(value) : value),
});
