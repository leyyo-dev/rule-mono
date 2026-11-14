// The zod tests of the rule packages of leyyo/rule-mono: zod decides, the rule keeps its message.
import type { z } from 'zod';

/** The most schemas one test keeps; the least recently used one goes first. */
const MAX_SCHEMAS = 256;

/** Ids of the functions and other objects in options, which have no text of their own. */
const objectIds = new WeakMap<object, number>();
let nextObjectId = 0;

/** The id of an object or a function, the same for the same object. */
function idOf(value: object): number {
  let id = objectIds.get(value);
  if (id === undefined) {
    id = nextObjectId++;
    objectIds.set(value, id);
  }
  return id;
}

/**
 * The options as a text that is the same for equal options, so options built anew for every
 * check (`dynamic()` of leyyo/core) find the schema built for equal ones: primitives by value,
 * dates by time, regular expressions by source and flags, arrays and plain objects item by item;
 * functions (classes) and other objects by identity.
 */
function keyOf(value: unknown): string {
  if (typeof value === 'string') {
    return `s${JSON.stringify(value)}`;
  }
  if (typeof value === 'function') {
    return `#${String(idOf(value))}`;
  }
  if (typeof value === 'number' || typeof value === 'bigint' || typeof value === 'boolean') {
    return `${typeof value}:${String(value)}`;
  }
  if (typeof value === 'symbol') {
    return `y${value.toString()}`;
  }
  if (typeof value !== 'object') {
    return 'undefined';
  }
  if (value === null) {
    return 'null';
  }
  if (value instanceof Date) {
    return `d:${String(value.getTime())}`;
  }
  if (value instanceof RegExp) {
    return `r:${String(value)}`;
  }
  if (Array.isArray(value)) {
    return `[${(value as readonly unknown[]).map(keyOf).join(',')}]`;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  if (proto === Object.prototype || proto === null) {
    const record = value as Readonly<Record<string, unknown>>;
    const fields = Object.keys(record)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${keyOf(record[k])}`);
    return `{${fields.join(',')}}`;
  }
  return `#${String(idOf(value))}`;
}

/**
 * A pass-or-fail test of a value against a zod schema built from the options of a rule; the
 * schema is built once per options value (equal options share it, also when they are built anew
 * for every check) and kept, at most 256 per test, the least recently used one dropped first. The
 * rule keeps its own message and params; zod only decides.
 */
export function zodTest<O>(
  build: (options: O) => z.ZodType,
): (value: unknown, options: O) => boolean {
  const schemas = new Map<string, z.ZodType>();
  return (value, options) => {
    const key = keyOf(options);
    let schema = schemas.get(key);
    if (schema === undefined) {
      schema = build(options);
      if (schemas.size >= MAX_SCHEMAS) {
        const oldest = schemas.keys().next();
        if (oldest.done !== true) {
          schemas.delete(oldest.value);
        }
      }
    } else {
      // Moved to the end: the most recently used.
      schemas.delete(key);
    }
    schemas.set(key, schema);
    return schema.safeParse(value).success;
  };
}

/** Whether `value` fits a fixed zod schema. */
export function zodPasses(schema: z.ZodType, value: unknown): boolean {
  return schema.safeParse(value).success;
}
