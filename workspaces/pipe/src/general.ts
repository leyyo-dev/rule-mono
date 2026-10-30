import { definePipe } from '@leyyo/core';

/** Whether a value can be written in JSON as it is: no dates, bigints, classes or functions. */
function isJsonValue(value: unknown): boolean {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return true;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value);
  }
  if (Array.isArray(value)) {
    return value.every(isJsonValue);
  }
  if (typeof value !== 'object') {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return (proto === null || proto === Object.prototype) && Object.values(value).every(isJsonValue);
}

/**
 * Gives a missing value (`undefined` or `null`) a default before the cast. A field initializer
 * is the default of a whole DTO; this one also covers an explicit `null`.
 */
export const Default = definePipe<unknown>({
  fqn: 'leyyo.rule.Default',
  mode: 'beforeCast',
  transform: (value, fallback) => value ?? fallback,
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
  fqn: 'leyyo.rule.FromJsonString',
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
  fqn: 'leyyo.rule.ToJsonString',
  mode: 'response',
  transform: (value) => (value === undefined ? value : JSON.stringify(value)),
  properties: {
    'json-schema': (_options, ctx) =>
      ctx.direction === 'output'
        ? { type: 'string', contentMediaType: 'application/json' }
        : undefined,
  },
});
