import { defineValidator } from '@leyyo/core';
import { byKind, checkOneOf, failOption, samples } from '@leyyo/rule';
import validator from 'validator';
import { onText } from './text-test.ts';
import type {
  GtinOptions,
  IsbnOptions,
  PostalCodeOptions,
  VatNumberOptions,
} from '@leyyo/rule-types';
import { FQN } from './leyyo/namespace.ts';

// The commerce formats (rule-10): the numbers of goods (GTIN, EAN-13, UPC), books (ISBN),
// securities (ISIN) and legal entities (LEI), VAT numbers and postal codes by country, and the
// expiry of a payment card. Card numbers are `@IsCardNumber` and IBANs `@IsIban` of
// `@leyyo/rule-validator`; the security code of a card (CVV) has no rule on purpose: it is never
// stored (PCI DSS 3.3.1).

/** The lengths of a GTIN. */
const GTIN_LENGTHS = [8, 12, 13, 14] as const;
/** Digits only. */
const DIGITS = /^[0-9]+$/;
/** An LEI: 18 letters and digits, then two check digits. */
const LEI = /^[0-9A-Z]{18}[0-9]{2}$/;
/** The expiry of a card: the month `01` to `12`, `/` and two digits of the year. */
const CARD_EXPIRY = /^(?:0[1-9]|1[0-2])\/[0-9]{2}$/;

/**
 * The postal codes of the countries the validator library lacks: Turkey's five digits, the first
 * two the province (`01` to `81`).
 */
const OWN_POSTAL_CODES: Readonly<Record<string, RegExp>> = {
  TR: /^(?:0[1-9]|[1-7][0-9]|8[01])[0-9]{3}$/,
};

/**
 * The countries the validator library knows postal codes of. Its types leave the list out; the
 * library has it at run time.
 */
const LIBRARY_POSTAL_COUNTRIES = (
  validator as unknown as { isPostalCodeLocales: readonly string[] }
).isPostalCodeLocales;

/** The countries `@IsPostalCode` knows. */
const POSTAL_COUNTRIES: readonly string[] = [
  ...LIBRARY_POSTAL_COUNTRIES,
  ...Object.keys(OWN_POSTAL_CODES),
].sort();

/** The check digit of the digits of a GTIN before it: GS1's weights 3 and 1 from the right. */
function gtinCheckOf(body: string): number {
  let sum = 0;
  for (let index = 0; index < body.length; index++) {
    const digit = body.charCodeAt(body.length - 1 - index) - 48;
    sum += index % 2 === 0 ? digit * 3 : digit;
  }
  return (10 - (sum % 10)) % 10;
}

/** Whether `value` is a GTIN of one of `lengths` with a right check digit. */
function isGtin(value: unknown, lengths: readonly number[]): boolean {
  return (
    typeof value === 'string' &&
    lengths.includes(value.length) &&
    DIGITS.test(value) &&
    gtinCheckOf(value.slice(0, -1)) === Number(value.at(-1))
  );
}

/** A made-up GTIN of `length` digits under GS1's prefix for examples (952). */
function sampleGtinOf(length: number): string {
  // A GTIN-14 starts with its packaging level, a GTIN-12 leaves the leading zero of a GTIN-13 out.
  const body = { 8: '9521234', 12: '09521234567', 13: '952123456789', 14: '1952123456789' }[length];
  return body === undefined ? '' : `${body}${String(gtinCheckOf(body))}`;
}

/** The remainder of a text of letters and digits by 97, letters as 10 to 35 (ISO 7064). */
function mod97(text: string): number {
  let rest = 0;
  for (const char of text) {
    const code = char.charCodeAt(0);
    // A digit is one decimal place, a letter two.
    rest = code <= 57 ? (rest * 10 + (code - 48)) % 97 : (rest * 100 + (code - 55)) % 97;
  }
  return rest;
}

/** Whether `value` is an LEI with right check digits. */
function isLei(value: unknown): boolean {
  return typeof value === 'string' && LEI.test(value) && mod97(value) === 1;
}

/** A made-up LEI of the 18 characters of `body`, with its check digits. */
function sampleLeiOf(body: string): string {
  return `${body}${String(98 - mod97(`${body}00`)).padStart(2, '0')}`;
}

/** Whether the validator library knows the VAT numbers of `country`. */
function knowsVatOf(country: unknown): boolean {
  if (typeof country !== 'string') {
    return false;
  }
  try {
    validator.isVAT('', country as validator.VATCountryCode);
    return true;
  } catch {
    return false;
  }
}

/** Whether `code` is a postal code of `country`, or of any country the rule knows. */
function isPostalCode(code: unknown, country: string | undefined): boolean {
  if (typeof code !== 'string') {
    return false;
  }
  if (country === undefined) {
    return (
      validator.isPostalCode(code, 'any') ||
      Object.values(OWN_POSTAL_CODES).some((p) => p.test(code))
    );
  }
  const own = OWN_POSTAL_CODES[country];
  return own === undefined
    ? validator.isPostalCode(code, country as validator.PostalCodeLocale)
    : own.test(code);
}

/** Made-up VAT numbers in the forms of a few countries; `@IsVatNumber` keeps the fitting ones. */
const SAMPLE_VAT_NUMBERS = [
  'DE123456789',
  'ATU12345678',
  'FR12345678901',
  'NL123456789B01',
  '1234567890',
];
/** Postal codes of a few countries; `@IsPostalCode` keeps the fitting ones. */
const SAMPLE_POSTAL_CODES = ['34000', '10115', 'SW1A 1AA', '1012 AB'];

const isin = onText((t) => validator.isISIN(t));

/** A made-up ISIN of the 11 characters of `body`, with its check digit. */
function sampleIsinOf(body: string): string {
  return (
    Array.from({ length: 10 }, (_, digit) => `${body}${String(digit)}`).find((i) =>
      validator.isISIN(i),
    ) ?? ''
  );
}

/** The lengths `@IsGtin` takes with its options. */
const gtinLengthsOf = (options: GtinOptions | undefined): readonly number[] =>
  options?.length === undefined ? GTIN_LENGTHS : [options.length];

/**
 * A Global Trade Item Number of GS1, the number under a barcode: 8, 12, 13 or 14 digits with a
 * right check digit (`9521234567899`), optionally of one `length`. Digits only: no spaces or
 * dashes.
 * @see GS1 General Specifications 7.9
 */
export const IsGtin = defineValidator<GtinOptions | undefined>({
  fqn: FQN.of('IsGtin'),
  primitive: 'string',
  validate: (options) => {
    checkOneOf('leyyo.rule.IsGtin', options?.length, 'length', GTIN_LENGTHS);
  },
  message: 'Must be a GTIN',
  properties: {
    ...byKind({
      string: (options: GtinOptions | undefined) => ({
        pattern: `^(?:${gtinLengthsOf(options)
          .map((l) => `[0-9]{${String(l)}}`)
          .join('|')})$`,
      }),
    }),
    ...samples({
      string: (options: GtinOptions | undefined) => gtinLengthsOf(options).map(sampleGtinOf),
    }),
  },
  check: (value, options) =>
    isGtin(value, gtinLengthsOf(options))
      ? undefined
      : options?.length === undefined
        ? {}
        : { ...options },
});

/**
 * An EAN-13 (GTIN-13), the barcode of retail goods outside North America: 13 digits with a right
 * check digit (`9521234567899`).
 * @see GS1 General Specifications 7.9
 */
export const IsEan13 = defineValidator({
  fqn: FQN.of('IsEan13'),
  primitive: 'string',
  message: 'Must be an EAN-13',
  properties: {
    ...byKind({ string: () => ({ pattern: '^[0-9]{13}$' }) }),
    ...samples({ string: () => [sampleGtinOf(13)] }),
  },
  check: (value) => (isGtin(value, [13]) ? undefined : {}),
});

/**
 * A UPC-A (GTIN-12), the barcode of retail goods in North America: 12 digits with a right check
 * digit (`095212345674`). The short UPC-E is not taken.
 * @see GS1 General Specifications 7.9
 */
export const IsUpc = defineValidator({
  fqn: FQN.of('IsUpc'),
  primitive: 'string',
  message: 'Must be a UPC',
  properties: {
    ...byKind({ string: () => ({ pattern: '^[0-9]{12}$' }) }),
    ...samples({ string: () => [sampleGtinOf(12)] }),
  },
  check: (value) => (isGtin(value, [12]) ? undefined : {}),
});

/**
 * An International Standard Book Number with a right check digit: ISBN-10 (`0-306-40615-2`) or
 * ISBN-13 (`978-3-16-148410-0`), with or without its dashes or spaces; optionally of one
 * `version`.
 * @see ISO 2108
 */
export const IsIsbn = defineValidator<IsbnOptions | undefined>({
  fqn: FQN.of('IsIsbn'),
  primitive: 'string',
  validate: (options) => {
    checkOneOf('leyyo.rule.IsIsbn', options?.version, 'version', [10, 13]);
  },
  message: 'Must be an ISBN',
  // The examples of the ISBN users' manual and of the old standard.
  properties: samples({
    string: (options: IsbnOptions | undefined) =>
      ['978-3-16-148410-0', '0-306-40615-2'].filter((i) => validator.isISBN(i, options?.version)),
  }),
  check: (value, options) =>
    typeof value === 'string' && validator.isISBN(value, options?.version)
      ? undefined
      : options?.version === undefined
        ? {}
        : { ...options },
});

/**
 * An International Securities Identification Number: two letters of a country, nine letters or
 * digits and a right check digit (Luhn, letters as 10 to 35), in upper case. Whether the security
 * exists is not checked.
 * @see ISO 6166
 */
export const IsIsin = defineValidator({
  fqn: FQN.of('IsIsin'),
  primitive: 'string',
  message: 'Must be an ISIN',
  properties: {
    ...byKind({ string: () => ({ pattern: '^[A-Z]{2}[0-9A-Z]{9}[0-9]$' }) }),
    // Under `ZZ`, a code ISO 3166-1 leaves to its users: no security has them.
    ...samples({ string: () => [sampleIsinOf('ZZ000000001'), sampleIsinOf('ZZ000EXAMPL')] }),
  },
  check: (value) => (isin(value) ? undefined : {}),
});

/**
 * A Legal Entity Identifier: 18 letters and digits and two check digits (ISO 7064, MOD 97-10), in
 * upper case. Whether the entity is registered is not checked.
 * @see ISO 17442
 */
export const IsLei = defineValidator({
  fqn: FQN.of('IsLei'),
  primitive: 'string',
  message: 'Must be an LEI',
  properties: {
    ...byKind({ string: () => ({ pattern: LEI.source }) }),
    // Made up, with right check digits; no entity has them.
    ...samples({
      string: () => [sampleLeiOf('TEST00EXAMPLE00000'), sampleLeiOf('TEST00EXAMPLE00001')],
    }),
  },
  check: (value) => (isLei(value) ? undefined : {}),
});

/**
 * A VAT number in the form `country` gives them (`DE`: `DE123456789`), by the two-letter code its
 * numbers start with (`EL` for Greece), in upper case; most countries' numbers pass without that
 * code too (`123456789`). The form only, and the check digits where the validator library knows
 * them. Whether the number is registered is not checked (the EU's VIES tells).
 */
export const IsVatNumber = defineValidator<VatNumberOptions>({
  fqn: FQN.of('IsVatNumber'),
  primitive: 'string',
  validate: (options) => {
    if (!knowsVatOf(options.country)) {
      failOption(
        'leyyo.rule.IsVatNumber',
        'country',
        'a two-letter country code the validator library knows VAT numbers of',
      );
    }
  },
  message: 'Must be a VAT number of {{country}}',
  properties: samples({
    string: (options: VatNumberOptions) =>
      SAMPLE_VAT_NUMBERS.filter((v) =>
        validator.isVAT(v, options.country as validator.VATCountryCode),
      ),
  }),
  check: (value, options) =>
    typeof value === 'string' && validator.isVAT(value, options.country as validator.VATCountryCode)
      ? undefined
      : { country: options.country },
});

/**
 * A postal code in the form of `country` (`TR`: `34000`, `GB`: `SW1A 1AA`), or of any country the
 * rule knows when none is given: those of the validator library, and Turkey. The form only, not
 * whether the code is in use.
 */
export const IsPostalCode = defineValidator<PostalCodeOptions | undefined>({
  fqn: FQN.of('IsPostalCode'),
  primitive: 'string',
  validate: (options) => {
    const country: unknown = options?.country;
    if (country !== undefined && !POSTAL_COUNTRIES.includes(country as string)) {
      failOption('leyyo.rule.IsPostalCode', 'country', `one of ${POSTAL_COUNTRIES.join(', ')}`);
    }
  },
  message: 'Must be a postal code',
  properties: samples({
    string: (options: PostalCodeOptions | undefined) =>
      SAMPLE_POSTAL_CODES.filter((c) => isPostalCode(c, options?.country)),
  }),
  check: (value, options) =>
    isPostalCode(value, options?.country)
      ? undefined
      : options?.country === undefined
        ? {}
        : { country: options.country },
});

/**
 * The expiry of a payment card as it is printed: `MM/YY` (`08/29`). The form only: whether the
 * month has passed depends on the day it is asked, which the service checks when it charges.
 */
export const IsCardExpiry = defineValidator({
  fqn: FQN.of('IsCardExpiry'),
  primitive: 'string',
  message: 'Must be a card expiry as MM/YY',
  properties: {
    ...byKind({ string: () => ({ pattern: CARD_EXPIRY.source }) }),
    ...samples({ string: () => ['12/30', '01/32'] }),
  },
  check: (value) => (typeof value === 'string' && CARD_EXPIRY.test(value) ? undefined : {}),
});

export type {
  GtinOptions,
  IsbnOptions,
  PostalCodeOptions,
  VatNumberOptions,
} from '@leyyo/rule-types';
