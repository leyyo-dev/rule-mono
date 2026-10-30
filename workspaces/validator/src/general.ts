import { defineValidator } from '@leyyo/core';
import { sizeOf } from './values.ts';

/**
 * Whether a value is empty: `undefined`, `null`, a text of only white space, or a collection
 * (array, set, map, plain object) without items; `undefined` for a value that is neither.
 */
function emptiness(value: unknown): boolean | undefined {
  if (value === undefined || value === null) {
    return true;
  }
  if (typeof value === 'string') {
    return value.trim() === '';
  }
  const size = sizeOf(value);
  return size === undefined ? undefined : size === 0;
}

/**
 * The value is not empty: not `undefined` or `null`, not a text of only white space, not a
 * collection (array, set, map, plain object) without items. Numbers, booleans and dates are never
 * empty.
 */
export const NotEmpty = defineValidator({
  fqn: 'leyyo.rule.NotEmpty',
  message: 'Must not be empty',
  runOnEmpty: true,
  check: (value) => (emptiness(value) === true ? {} : undefined),
});

/**
 * The value is empty: a text of only white space, or a collection (array, set, map, plain
 * object) without items. `undefined` and `null` are left to the field's type; other values fail.
 */
export const IsEmpty = defineValidator({
  fqn: 'leyyo.rule.IsEmpty',
  message: 'Must be empty',
  check: (value) => (emptiness(value) === true ? undefined : {}),
});
