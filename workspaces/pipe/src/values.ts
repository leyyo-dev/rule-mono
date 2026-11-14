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
 * primitives, typed arrays) only themselves, and an invalid date only itself.
 */
const EQUAL: EqualOptions = {
  shouldMatchBigint: true,
  shouldCompareInstancesByReference: true,
  compare: (a, b) =>
    a instanceof Date && b instanceof Date && Number.isNaN(a.getTime()) ? false : undefined,
};

/**
 * Whether two values are the same: primitives by `Object.is` (numbers and bigints by value),
 * dates by time, regular expressions by source and flags, arrays and sets item by item (sets in
 * any order), maps and plain objects key by key; `collection.isEqual` of `@leyyo/util-collection`.
 */
export function isEqual(a: unknown, b: unknown): boolean {
  return collection.isEqual(a, b, EQUAL);
}

/**
 * For each value, whether it is the first of the values equal to it (`isEqual`). Values are put
 * in buckets by `collection.deepKey`, the same for values `isEqual` finds equal, so a list is one
 * pass; `isEqual` decides only inside a bucket (two invalid dates share a key yet differ).
 */
export function firstOfEqual(values: readonly unknown[]): boolean[] {
  const key = collection.deepKey(EQUAL);
  const buckets = new Map<string, unknown[]>();
  return values.map((value) => {
    const mark = String(key(value));
    const bucket = buckets.get(mark);
    if (bucket === undefined) {
      buckets.set(mark, [value]);
      return true;
    }
    if (bucket.some((other) => isEqual(other, value))) {
      return false;
    }
    bucket.push(value);
    return true;
  });
}
