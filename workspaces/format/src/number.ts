import { defineValidator } from '@leyyo/core';
import { byKind, failOption, samples } from '@leyyo/rule';
import type { DecimalNumberOptions } from '@leyyo/rule-types';
import { FQN } from './leyyo/namespace.ts';

// The basic numbers of the format types (rule-10): natural numbers, decimals of a scale,
// percentages and amounts of money in minor units. They check numbers; a numeric text is read as
// one by the cast of a `number` field or of the format type.

/** The largest `scale` of `@IsDecimalNumber`: the digits `toFixed` writes exactly. */
const MAX_SCALE = 20;

/** Whether a finite number has at most `scale` digits after the decimal point. */
function fitsScale(value: number, scale: number | undefined): boolean {
  if (scale === undefined || Number.isInteger(value)) {
    return true;
  }
  // `toFixed` rounds to the scale; a number with more digits comes back as another number.
  return Number(value.toFixed(scale)) === value;
}

/** A natural number: a safe integer, 0 or more (ISO 80000-2 counts 0 in). */
export const IsNatural = defineValidator({
  fqn: FQN.of('IsNatural'),
  primitive: 'number',
  message: 'Must be a whole number, 0 or more',
  properties: {
    ...byKind({ number: () => ({ minimum: 0, multipleOf: 1 }) }),
    ...samples({ number: () => [0, 42] }),
  },
  check: (value) =>
    typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? undefined : {},
});

/**
 * A finite number with at most `scale` digits after the decimal point: `@IsDecimalNumber({ scale:
 * 2 })` takes `19.99` and `20`, not `19.999` or `0.1 + 0.2`. Without `scale` any finite number.
 * Not `@IsDecimal`, which checks a decimal number written as a text.
 */
export const IsDecimalNumber = defineValidator<DecimalNumberOptions | undefined>({
  fqn: FQN.of('IsDecimalNumber'),
  primitive: 'number',
  validate: (options) => {
    const scale = options?.scale;
    if (scale !== undefined && !(Number.isInteger(scale) && scale >= 0 && scale <= MAX_SCALE)) {
      failOption(
        'leyyo.rule.IsDecimalNumber',
        'scale',
        `an integer from 0 to ${String(MAX_SCALE)}`,
      );
    }
  },
  message: 'Must be a number with at most {{scale}} decimal places',
  properties: {
    ...byKind({
      number: (options: DecimalNumberOptions | undefined) =>
        options?.scale === undefined ? undefined : { multipleOf: 10 ** -options.scale },
    }),
    ...samples({
      number: (options: DecimalNumberOptions | undefined) =>
        [19.99, 7, 0.5].filter((n) => fitsScale(n, options?.scale)),
    }),
  },
  check: (value, options) =>
    typeof value === 'number' && Number.isFinite(value) && fitsScale(value, options?.scale)
      ? undefined
      : { scale: options?.scale ?? '∞' },
});

/** A percentage from 0 to 100, both included: `12.5` is 12.5 %. */
export const IsPercent = defineValidator({
  fqn: FQN.of('IsPercent'),
  primitive: 'number',
  message: 'Must be a percentage from 0 to 100',
  properties: {
    ...byKind({ number: () => ({ minimum: 0, maximum: 100 }) }),
    ...samples({ number: () => [12.5, 100] }),
  },
  check: (value) => (typeof value === 'number' && value >= 0 && value <= 100 ? undefined : {}),
});

/**
 * An amount of money in the minor unit of its currency, as a safe integer: `1999` for 19.99 TRY,
 * `500` for 500 JPY (no minor unit). Negative for a refund or a debt. The currency is another
 * field; the amount never travels as a fraction, so no float error creeps into a sum.
 */
export const IsMoney = defineValidator({
  fqn: FQN.of('IsMoney'),
  primitive: 'number',
  message: 'Must be an amount in minor units, a whole number',
  properties: {
    ...byKind({ number: () => ({ multipleOf: 1 }) }),
    ...samples({ number: () => [1999, -500] }),
  },
  check: (value) => (typeof value === 'number' && Number.isSafeInteger(value) ? undefined : {}),
});

export type { DecimalNumberOptions } from '@leyyo/rule-types';
