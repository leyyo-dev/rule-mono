import { defineValidator } from '@leyyo/core';
import { byKind, checkFlag, samples } from '@leyyo/rule';
import validator from 'validator';
import type { LatLongOptions } from '@leyyo/rule-types';
import { FQN } from './leyyo/namespace.ts';

/**
 * A latitude (`limit` 90) or longitude (180): a number from `-limit` to `limit`, or a text the
 * validator library takes as one, checked as half of a point.
 */
function inRange(value: unknown, limit: 90 | 180): boolean {
  if (typeof value === 'number') {
    return Number.isFinite(value) && Math.abs(value) <= limit;
  }
  if (typeof value !== 'string' || value.includes(',')) {
    return false;
  }
  return validator.isLatLong(limit === 90 ? `${value},0` : `0,${value}`);
}

/** A point as one text, latitude then longitude: `41.0082,28.9784`, `(41.0082, 28.9784)`. */
export const IsLatLong = defineValidator<LatLongOptions | undefined>({
  fqn: FQN.of('IsLatLong'),
  primitive: 'string',
  validate: (options) => {
    checkFlag('leyyo.rule.IsLatLong', options?.dms, 'dms');
  },
  message: 'Must be a latitude and longitude',
  properties: samples({
    string: (options: LatLongOptions | undefined) =>
      options?.dms === true ? [] : ['41.0082,28.9784', '39.9334,32.8597'],
  }),
  check: (value, options) =>
    typeof value === 'string' && validator.isLatLong(value, { checkDMS: options?.dms === true })
      ? undefined
      : {},
});

/** A latitude in decimal degrees, from -90 to 90, as a number or a text (`41.0082`). */
export const IsLatitude = defineValidator({
  fqn: FQN.of('IsLatitude'),
  // As a format type (`Latitude` of `@leyyo/rule-types`) the value is a number; a numeric text
  // is read as one by the cast.
  primitive: 'number',
  message: 'Must be a latitude',
  properties: {
    ...byKind({ number: () => ({ minimum: -90, maximum: 90 }) }),
    ...samples({ number: () => [41.0082, 39.9334], string: () => ['41.0082', '39.9334'] }),
  },
  check: (value) => (inRange(value, 90) ? undefined : {}),
});

/** A longitude in decimal degrees, from -180 to 180, as a number or a text (`28.9784`). */
export const IsLongitude = defineValidator({
  fqn: FQN.of('IsLongitude'),
  // As a format type (`Latitude` of `@leyyo/rule-types`) the value is a number; a numeric text
  // is read as one by the cast.
  primitive: 'number',
  message: 'Must be a longitude',
  properties: {
    ...byKind({ number: () => ({ minimum: -180, maximum: 180 }) }),
    ...samples({ number: () => [28.9784, 32.8597], string: () => ['28.9784', '32.8597'] }),
  },
  check: (value) => (inRange(value, 180) ? undefined : {}),
});

export type { LatLongOptions } from '@leyyo/rule-types';
