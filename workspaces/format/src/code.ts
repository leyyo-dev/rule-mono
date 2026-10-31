import { defineValidator } from '@leyyo/core';
import { $leyyoByKind as byKind } from '@leyyo/rule-validator';
import validator from 'validator';
import { checkOneOf } from './options.ts';
import { onText } from './text-test.ts';

/** Options of `@IsCountry`. */
export interface CountryOptions {
  /** `2` for `TR` (ISO 3166-1 alpha-2, the default) or `3` for `TUR` (alpha-3). */
  readonly alpha?: 2 | 3;
}

const isLocale = onText((t) => validator.isLocale(t));
const isAlpha2 = onText((t) => validator.isISO31661Alpha2(t));
const isAlpha3 = onText((t) => validator.isISO31661Alpha3(t));
const isCurrency = onText((t) => validator.isISO4217(t));

/** A language tag as BCP 47 writes it: `tr`, `tr-TR`, `zh-Hant-TW`, `en-US-u-ca-gregory`. */
export const IsLocale = defineValidator({
  fqn: 'leyyo.rule.IsLocale',
  message: 'Must be a locale',
  check: (value) => (isLocale(value) ? undefined : {}),
});

/**
 * A country code of ISO 3166-1 that is assigned: `TR` by default, `TUR` with `{ alpha: 3 }`.
 * Lower case passes too (`tr`); add `@Uppercase()` of `@leyyo/rule-pipe` to store one form.
 */
export const IsCountry = defineValidator<CountryOptions | undefined>({
  fqn: 'leyyo.rule.IsCountry',
  validate: (options) => {
    checkOneOf('leyyo.rule.IsCountry', options?.alpha, 'alpha', [2, 3]);
  },
  message: 'Must be a country code',
  properties: byKind({
    string: (options: CountryOptions | undefined) => ({
      pattern: `^[A-Za-z]{${String(options?.alpha ?? 2)}}$`,
    }),
  }),
  check: (value, options) =>
    (options?.alpha === 3 ? isAlpha3(value) : isAlpha2(value))
      ? undefined
      : { alpha: options?.alpha ?? 2 },
});

/** A currency code of ISO 4217 that is in use: `TRY`, `EUR`; lower case passes too, as for `@IsCountry`. */
export const IsCurrency = defineValidator({
  fqn: 'leyyo.rule.IsCurrency',
  message: 'Must be a currency code',
  properties: byKind({ string: () => ({ pattern: '^[A-Za-z]{3}$' }) }),
  check: (value) => (isCurrency(value) ? undefined : {}),
});
