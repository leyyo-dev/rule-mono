import { defineValidator } from '@leyyo/core';
import { byKind, checkOneOf, samples } from '@leyyo/rule';
import validator from 'validator';
import { onText } from './text-test.ts';
import type { CountryOptions } from '@leyyo/rule-types';
import { FQN } from './leyyo/namespace.ts';

const isLocale = onText((t) => validator.isLocale(t));
const isAlpha2 = onText((t) => validator.isISO31661Alpha2(t));
const isAlpha3 = onText((t) => validator.isISO31661Alpha3(t));
const isCurrency = onText((t) => validator.isISO4217(t));
const isLanguage = onText((t) => validator.isISO6391(t));
/** The form of a subdivision code: two letters, a dash and one to three letters or digits. */
const SUBDIVISION = /^[A-Z]{2}-[0-9A-Z]{1,3}$/;

/**
 * A language tag as BCP 47 writes it: `tr`, `tr-TR`, `zh-Hant-TW`, `en-US-u-ca-gregory`.
 * @see BCP 47
 */
export const IsLocale = defineValidator({
  fqn: FQN.of('IsLocale'),
  primitive: 'string',
  message: 'Must be a locale',
  properties: samples({ string: () => ['en-US', 'tr-TR', 'de-DE'] }),
  check: (value) => (isLocale(value) ? undefined : {}),
});

/**
 * A country code of ISO 3166-1 that is assigned: `TR` by default, `TUR` with `{ alpha: 3 }`.
 * Lower case passes too (`tr`); add `@Uppercase()` of `@leyyo/rule-pipe` to store one form.
 * @see ISO 3166-1
 */
export const IsCountry = defineValidator<CountryOptions | undefined>({
  fqn: FQN.of('IsCountry'),
  primitive: 'string',
  validate: (options) => {
    checkOneOf('leyyo.rule.IsCountry', options?.alpha, 'alpha', [2, 3]);
  },
  message: 'Must be a country code',
  properties: {
    ...byKind({
      string: (options: CountryOptions | undefined) => ({
        pattern: `^[A-Za-z]{${String(options?.alpha ?? 2)}}$`,
      }),
    }),
    ...samples({
      string: (options: CountryOptions | undefined) =>
        options?.alpha === 3 ? ['TUR', 'DEU', 'USA'] : ['TR', 'DE', 'US'],
    }),
  },
  check: (value, options) =>
    (options?.alpha === 3 ? isAlpha3(value) : isAlpha2(value))
      ? undefined
      : { alpha: options?.alpha ?? 2 },
});

/**
 * A currency code of ISO 4217 that is in use: `TRY`, `EUR`; lower case passes too, as for `@IsCountry`.
 * @see ISO 4217
 */
export const IsCurrency = defineValidator({
  fqn: FQN.of('IsCurrency'),
  primitive: 'string',
  message: 'Must be a currency code',
  properties: {
    ...byKind({ string: () => ({ pattern: '^[A-Za-z]{3}$' }) }),
    ...samples({ string: () => ['TRY', 'EUR', 'USD'] }),
  },
  check: (value) => (isCurrency(value) ? undefined : {}),
});

/**
 * A language code of ISO 639-1 that is assigned: two lowercase letters (`tr`, `en`). A language
 * with its region or script (`tr-TR`) is `@IsLocale`.
 * @see ISO 639-1
 */
export const IsLanguage = defineValidator({
  fqn: FQN.of('IsLanguage'),
  primitive: 'string',
  message: 'Must be a language code',
  properties: {
    ...byKind({ string: () => ({ pattern: '^[a-z]{2}$' }) }),
    ...samples({ string: () => ['tr', 'en', 'de'] }),
  },
  check: (value) => (isLanguage(value) ? undefined : {}),
});

/**
 * A subdivision code of ISO 3166-2 (a province, a state): an assigned alpha-2 country code, a
 * dash and one to three letters or digits, in upper case (`TR-34`, `US-CA`, `GB-ENG`). The
 * country is looked up, the subdivision is not: its lists change several times a year.
 * @see ISO 3166-2
 */
export const IsSubdivision = defineValidator({
  fqn: FQN.of('IsSubdivision'),
  primitive: 'string',
  message: 'Must be a subdivision code',
  properties: {
    ...byKind({ string: () => ({ pattern: SUBDIVISION.source }) }),
    ...samples({ string: () => ['TR-34', 'US-CA', 'DE-BE'] }),
  },
  check: (value) =>
    typeof value === 'string' && SUBDIVISION.test(value) && isAlpha2(value.slice(0, 2))
      ? undefined
      : {},
});

export type { CountryOptions } from '@leyyo/rule-types';
