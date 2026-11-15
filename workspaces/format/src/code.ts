import { defineValidator } from '@leyyo/core';
import { byKind, checkOneOf, samples } from '@leyyo/rule';
import validator from 'validator';
import { onText } from './text-test.ts';

/** Options of `@IsCountry`. */
export interface CountryOptions {
  /**
   * `2` for `TR` (ISO 3166-1 alpha-2, the default) or `3` for `TUR` (alpha-3).
   * @see ISO 3166-1
   */
  readonly alpha?: 2 | 3;
}

const isLocale = onText((t) => validator.isLocale(t));
const isAlpha2 = onText((t) => validator.isISO31661Alpha2(t));
const isAlpha3 = onText((t) => validator.isISO31661Alpha3(t));
const isCurrency = onText((t) => validator.isISO4217(t));

/**
 * A language tag as BCP 47 writes it: `tr`, `tr-TR`, `zh-Hant-TW`, `en-US-u-ca-gregory`.
 * @see BCP 47
 */
export const IsLocale = defineValidator({
  fqn: 'leyyo.rule.IsLocale',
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
  fqn: 'leyyo.rule.IsCountry',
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
  fqn: 'leyyo.rule.IsCurrency',
  message: 'Must be a currency code',
  properties: {
    ...byKind({ string: () => ({ pattern: '^[A-Za-z]{3}$' }) }),
    ...samples({ string: () => ['TRY', 'EUR', 'USD'] }),
  },
  check: (value) => (isCurrency(value) ? undefined : {}),
});
