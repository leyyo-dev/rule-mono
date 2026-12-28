import { definePipe } from '@leyyo/core';
import { failOption, isJsonValue } from '@leyyo/rule';
import { FQN } from './leyyo/namespace.ts';

/** Whether `structuredClone` copies a value as it is: a primitive or a structured value, no class. */
function isCloneable(value: unknown): boolean {
  if (typeof value !== 'object' || value === null) {
    return typeof value !== 'function' && typeof value !== 'symbol';
  }
  const proto: unknown = Object.getPrototypeOf(value);
  const isStructured =
    proto === null ||
    proto === Object.prototype ||
    Array.isArray(value) ||
    value instanceof Date ||
    value instanceof RegExp ||
    value instanceof Map ||
    value instanceof Set;
  if (!isStructured) {
    return false;
  }
  try {
    structuredClone(value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Gives a missing value (`undefined` or `null`) a default before the cast. A field initializer
 * is the default of a whole DTO; this one also covers an explicit `null`. An object default is
 * copied for every use (`structuredClone`), so a change to one value never reaches the next; it
 * is a primitive or a value `structuredClone` copies (plain objects, arrays, dates, maps, sets).
 * `PartialType` drops it (`isDefault`), as it drops field initializers: a partial update (a PATCH)
 * leaves a field it was not sent out, never writes the default over the stored value.
 */
export const Default = definePipe<unknown>({
  fqn: FQN.of('Default'),
  isDefault: true,
  validate: (fallback) => {
    if (!isCloneable(fallback)) {
      failOption(
        'leyyo.rule.Default',
        'value',
        'a primitive, or a plain object, array, date, map or set structuredClone can copy',
      );
    }
  },
  mode: 'beforeCast',
  transform: (value, fallback) =>
    value ??
    (typeof fallback === 'object' && fallback !== null ? structuredClone(fallback) : fallback),
  properties: {
    // A client may leave the field out; the answer always has it.
    'json-schema': (fallback, ctx) =>
      ctx.direction === 'input' && isJsonValue(fallback) ? { default: fallback } : undefined,
  },
});

/**
 * Reads a JSON text into its value before the cast, e.g. a filter sent as a query parameter; a
 * text that is not JSON stays as it is and the cast reports it.
 */
export const FromJsonString = definePipe({
  fqn: FQN.of('FromJsonString'),
  mode: 'beforeCast',
  transform: (value) => {
    if (typeof value !== 'string') {
      return value;
    }
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return value;
    }
  },
});

/** Sends the value as a JSON text in the answer. */
export const ToJsonString = definePipe({
  fqn: FQN.of('ToJsonString'),
  mode: 'response',
  // A bigint goes as its decimal text, which JSON.stringify refuses. A cycle still throws: the
  // pipeline wraps it into the developer error `leyyo.core.pipe.failed` with the pipe and the field.
  transform: (value) =>
    value === undefined
      ? value
      : JSON.stringify(value, (_key, v: unknown) => (typeof v === 'bigint' ? v.toString() : v)),
  properties: {
    'json-schema': (_options, ctx) =>
      ctx.direction === 'output'
        ? { type: 'string', contentMediaType: 'application/json' }
        : undefined,
  },
});
