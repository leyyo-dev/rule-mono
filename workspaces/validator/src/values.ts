/** Breaks of a line: `\r\n`, `\r` or `\n`. */
const LINE_BREAK = /\r\n|\r|\n/;

/** Whether a value is a plain object (`{}` or `Object.create(null)`), not an array, map or class. */
function isPlainObject(value: unknown): value is Readonly<Record<string, unknown>> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * The number of items of a collection: an array's length, a set's or a map's size, a plain
 * object's keys; `undefined` for anything else.
 */
export function sizeOf(value: unknown): number | undefined {
  if (Array.isArray(value)) {
    return value.length;
  }
  if (value instanceof Set || value instanceof Map) {
    return value.size;
  }
  return isPlainObject(value) ? Object.keys(value).length : undefined;
}

/** The items of an array or a set; `undefined` for anything else. */
export function itemsOf(value: unknown): readonly unknown[] | undefined {
  if (Array.isArray(value)) {
    return value as unknown[];
  }
  return value instanceof Set ? [...(value as Set<unknown>)] : undefined;
}

/** The keys of a plain object or a map; `undefined` for anything else. */
export function keysOf(value: unknown): readonly unknown[] | undefined {
  if (value instanceof Map) {
    return [...(value as Map<unknown, unknown>).keys()];
  }
  return isPlainObject(value) ? Object.keys(value) : undefined;
}

/** The lines of a text, whatever its line breaks. */
export function linesOf(text: string): readonly string[] {
  return text.split(LINE_BREAK);
}

/** Whether a text has a line break. */
export function hasLineBreak(text: string): boolean {
  return LINE_BREAK.test(text);
}

/** The number of words of a text: runs of characters between white space. */
export function wordCount(text: string): number {
  return text.split(/\s+/).filter((w) => w !== '').length;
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

/** Whether a list holds a value equal to `value` (`isEqual`). */
export function includesEqual(list: readonly unknown[], value: unknown): boolean {
  return list.some((item) => isEqual(item, value));
}

/** A value as it can be shown in a message: dates as ISO text, the rest as text. */
export function show(value: unknown): string {
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map(show).join(', ');
  }
  return typeof value === 'object' && value !== null ? JSON.stringify(value) : String(value);
}
