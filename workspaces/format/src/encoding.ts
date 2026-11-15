import { defineValidator } from '@leyyo/core';
import { byKind, checkFlag, samples } from '@leyyo/rule';
import { z, zodSchemaPart as partOf, zodTest } from '@leyyo/rule-zod';
import validator from 'validator';
import { onText } from './text-test.ts';

/** Options of `@IsBase32`. */
export interface Base32Options {
  /**
   * Crockford's alphabet (`0-9`, `A-Z` without `I`, `L`, `O`, `U`) instead of RFC 4648's.
   * @see RFC 4648
   */
  readonly crockford?: boolean;
}

/** Options of `@IsBase64`. */
export interface Base64Options {
  /**
   * The URL-safe alphabet (`-` and `_`, padding optional) of RFC 4648; `false` by default.
   * @see RFC 4648
   */
  readonly urlSafe?: boolean;
}

/** The zod schema of `@IsBase64`. */
const base64SchemaOf = (options: Base64Options | undefined): z.ZodType =>
  options?.urlSafe === true ? z.base64url() : z.base64();

const base64Of = zodTest(base64SchemaOf);
const HEX = z.hex();
const base58 = onText((t) => validator.isBase58(t));
const dataUri = onText((t) => validator.isDataURI(t));

/**
 * Base32 text of RFC 4648 (`MZXW6===`), padded to a multiple of 8; or of Crockford's alphabet.
 * @see RFC 4648
 */
export const IsBase32 = defineValidator<Base32Options | undefined>({
  fqn: 'leyyo.rule.IsBase32',
  validate: (options) => {
    checkFlag('leyyo.rule.IsBase32', options?.crockford, 'crockford');
  },
  message: 'Must be Base32',
  properties: samples({
    // `foobar` in each alphabet.
    string: (options: Base32Options | undefined) =>
      options?.crockford === true ? ['CSQPYRK1E8'] : ['MZXW6YTBOI======'],
  }),
  check: (value, options) =>
    typeof value === 'string' &&
    validator.isBase32(value, { crockford: options?.crockford === true })
      ? undefined
      : {},
});

/** Base58 text, the alphabet of Bitcoin addresses: no `0`, `O`, `I` and `l`. */
export const IsBase58 = defineValidator({
  fqn: 'leyyo.rule.IsBase58',
  message: 'Must be Base58',
  properties: samples({ string: () => ['3mJr7AoUXx2Wqd', '5Hueck2zt'] }),
  check: (value) => (base58(value) ? undefined : {}),
});

/**
 * Base64 text of RFC 4648 with its padding (`aGk=`); the URL-safe form with `urlSafe`. An empty
 * text passes (it encodes no bytes); add `@NotEmpty()` when there must be some.
 * @see RFC 4648
 */
export const IsBase64 = defineValidator<Base64Options | undefined>({
  fqn: 'leyyo.rule.IsBase64',
  validate: (options) => {
    checkFlag('leyyo.rule.IsBase64', options?.urlSafe, 'urlSafe');
  },
  message: 'Must be Base64',
  properties: {
    ...byKind({
      string: (options: Base64Options | undefined) => partOf(base64SchemaOf(options)),
    }),
    // `hello world` and `example`.
    ...samples({
      string: (options: Base64Options | undefined) =>
        options?.urlSafe === true
          ? ['aGVsbG8gd29ybGQ', 'ZXhhbXBsZQ']
          : ['aGVsbG8gd29ybGQ=', 'ZXhhbXBsZQ=='],
    }),
  },
  check: (value, options) => (base64Of(value, options) ? undefined : {}),
});

/**
 * Hexadecimal digits only, either case (`deadBEEF`), without a `0x` prefix. An empty text passes;
 * add `@NotEmpty()` when there must be some.
 */
export const IsHexadecimal = defineValidator({
  fqn: 'leyyo.rule.IsHexadecimal',
  message: 'Must be hexadecimal',
  properties: {
    ...byKind({ string: () => partOf(HEX) }),
    ...samples({ string: () => ['deadbeef', '0a1b2c3d'] }),
  },
  check: (value) => (HEX.safeParse(value).success ? undefined : {}),
});

/**
 * A data URI of RFC 2397: `data:image/png;base64,iVBORw0...`, `data:,Hello`.
 * @see RFC 2397
 */
export const IsDataUri = defineValidator({
  fqn: 'leyyo.rule.IsDataUri',
  message: 'Must be a data URI',
  properties: samples({ string: () => ['data:text/plain;base64,aGVsbG8=', 'data:,Hello'] }),
  check: (value) => (dataUri(value) ? undefined : {}),
});
