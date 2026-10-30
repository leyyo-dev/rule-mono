// The comparison of leyyo/rule-validator (workspaces/validator/src/values.ts), so pipes and
// validators agree on what is equal.

/** Whether a value is a plain object (`{}` or `Object.create(null)`), not an array, map or class. */
export function isPlainObject(value: unknown): value is Readonly<Record<string, unknown>> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Whether two values are the same: primitives by `Object.is` (numbers and bigints by value),
 * dates by time, regular expressions by source and flags, arrays and sets item by item (sets in
 * any order), maps and plain objects key by key.
 */
export function isEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) {
    return true;
  }
  if (
    (typeof a === 'number' || typeof a === 'bigint') &&
    (typeof b === 'number' || typeof b === 'bigint')
  ) {
    // 5 and 5n are the same number; only == compares a number with a bigint by value.
    return a == b;
  }
  if (a instanceof Date && b instanceof Date) {
    return a.getTime() === b.getTime();
  }
  if (a instanceof RegExp && b instanceof RegExp) {
    return a.source === b.source && a.flags === b.flags;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => isEqual(item, b[index]));
  }
  if (a instanceof Set && b instanceof Set) {
    const rest = [...(b as Set<unknown>)];
    return (
      a.size === b.size &&
      [...(a as Set<unknown>)].every((item) => {
        const index = rest.findIndex((other) => isEqual(item, other));
        return index >= 0 && rest.splice(index, 1).length === 1;
      })
    );
  }
  if (a instanceof Map && b instanceof Map) {
    const other = b as Map<unknown, unknown>;
    return (
      a.size === b.size &&
      [...(a as Map<unknown, unknown>)].every(
        ([key, value]) => other.has(key) && isEqual(value, other.get(key)),
      )
    );
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every((key) => Object.hasOwn(b, key) && isEqual(a[key], b[key]))
    );
  }
  return false;
}
