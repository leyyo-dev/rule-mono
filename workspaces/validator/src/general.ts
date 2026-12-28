import { defineValidator } from '@leyyo/core';
import { byKind } from '@leyyo/rule';
import { sizeOf } from './values.ts';
import { FQN } from './leyyo/namespace.ts';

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
  fqn: FQN.of('NotEmpty'),
  message: 'Must not be empty',
  properties: byKind({
    string: () => ({ minLength: 1, pattern: '\\S' }),
    array: () => ({ minItems: 1 }),
    object: () => ({ minProperties: 1 }),
  }),
  runOnEmpty: true,
  check: (value) => (emptiness(value) === true ? {} : undefined),
});

/**
 * The value is empty: a text of only white space, or a collection (array, set, map, plain
 * object) without items. `undefined` and `null` are left to the field's type; other values fail.
 */
export const IsEmpty = defineValidator({
  fqn: FQN.of('IsEmpty'),
  message: 'Must be empty',
  properties: byKind({
    string: () => ({ pattern: '^\\s*$' }),
    array: () => ({ maxItems: 0 }),
    object: () => ({ maxProperties: 0 }),
  }),
  check: (value) => (emptiness(value) === true ? undefined : {}),
});
