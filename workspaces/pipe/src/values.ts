// The comparison of leyyo/rule-validator (workspaces/validator/src/values.ts), so pipes and
// validators agree on what is equal.
import { collection, type EqualOptions } from '@leyyo/util-collection';

/** Whether a value is a plain object (`{}` or `Object.create(null)`), not an array, map or class. */
export function isPlainObject(value: unknown): value is Readonly<Record<string, unknown>> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * How rule-mono compares with `collection.isEqual`: `5` equals `5n`, class instances (and boxed
 * primitives, typed arrays) only themselves, regular expressions by source and flags, and an
 * invalid date only itself.
 */
const EQUAL: EqualOptions = {
  shouldMatchBigint: true,
  shouldCompareInstancesByReference: true,
  compare: (a, b) => {
    if (a instanceof RegExp && b instanceof RegExp) {
      return a.source === b.source && a.flags === b.flags;
    }
    return a !== b && a instanceof Date && b instanceof Date && Number.isNaN(a.getTime())
      ? false
      : undefined;
  },
};

/**
 * Whether two values are the same: primitives by `Object.is` (numbers and bigints by value),
 * dates by time, regular expressions by source and flags, arrays and sets item by item (sets in
 * any order), maps and plain objects key by key; `collection.isEqual` of `@leyyo/util-collection`.
 */
export function isEqual(a: unknown, b: unknown): boolean {
  return collection.isEqual(a, b, EQUAL);
}
