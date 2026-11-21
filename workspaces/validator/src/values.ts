import { isPlainObject } from '@leyyo/core';
import { isEqual } from '@leyyo/rule';

/** Breaks of a line: `\r\n`, `\r` or `\n`. */
const LINE_BREAK = /\r\n|\r|\n/;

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

/** The keys of a plain object, a DTO or a map; `undefined` for anything else. */
export function keysOf(value: unknown): readonly unknown[] | undefined {
  if (value instanceof Map) {
    return [...(value as Map<unknown, unknown>).keys()];
  }
  // A plain object, or a DTO when the rule is on its class (`@RequiresAny(['email', 'phone'])`): a
  // key whose value is `undefined` is not there, as in JSON; a DTO has every field as a key.
  if (isPlainObject(value) || isDtoValue(value)) {
    const record = value as Readonly<Record<string, unknown>>;
    return Object.keys(record).filter((k) => record[k] !== undefined);
  }
  return undefined;
}

/** An instance of a class that is no built-in collection, date or buffer: a DTO. */
function isDtoValue(value: unknown): boolean {
  return (
    typeof value === 'object' &&
    value !== null &&
    !Array.isArray(value) &&
    !(value instanceof Set) &&
    !(value instanceof Date) &&
    !(value instanceof RegExp) &&
    !ArrayBuffer.isView(value)
  );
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
