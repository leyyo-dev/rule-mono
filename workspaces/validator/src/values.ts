import { collection, type EqualOptions } from '@leyyo/util-collection';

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

/** Whether a list holds a value equal to `value` (`isEqual`). */
export function includesEqual(list: readonly unknown[], value: unknown): boolean {
  return list.some((item) => isEqual(item, value));
}

/**
 * A value as it can be shown in a message: dates as ISO text, the rest as text; objects as JSON
 * with bigints as their digits, sets and maps as lists, and a repeated object as `[Circular]`.
 * It never throws.
 */
export function show(value: unknown): string {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? 'Invalid Date' : value.toISOString();
  }
  if (Array.isArray(value)) {
    return value.map(show).join(', ');
  }
  if (typeof value !== 'object' || value === null) {
    return String(value);
  }
  const seen = new WeakSet<object>();
  try {
    return JSON.stringify(value, (_key, item: unknown) => {
      if (typeof item === 'bigint') {
        return item.toString();
      }
      if (item instanceof Set) {
        return [...(item as Set<unknown>)];
      }
      if (item instanceof Map) {
        return [...(item as Map<unknown, unknown>)];
      }
      if (typeof item === 'object' && item !== null) {
        if (seen.has(item)) {
          return '[Circular]';
        }
        seen.add(item);
      }
      return item;
    });
  } catch {
    return Object.prototype.toString.call(value);
  }
}
