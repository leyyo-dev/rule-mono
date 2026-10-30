import { definePipe } from '@leyyo/core';

/**
 * Gives a missing value (`undefined` or `null`) a default before the cast. A field initializer
 * is the default of a whole DTO; this one also covers an explicit `null`.
 */
export const Default = definePipe<unknown>({
  fqn: 'leyyo.rule.Default',
  mode: 'beforeCast',
  transform: (value, fallback) => value ?? fallback,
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
});
