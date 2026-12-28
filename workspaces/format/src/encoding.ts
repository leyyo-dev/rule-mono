import { defineValidator } from '@leyyo/core';
import { byKind, checkFlag, samples } from '@leyyo/rule';
import { z, zodSchemaPart as partOf, zodTest } from '@leyyo/rule-zod';
import { isUtf8 } from 'node:buffer';
import validator from 'validator';
import { onText } from './text-test.ts';
import type { Base32Options, Base64Options } from '@leyyo/rule-types';
import { FQN } from './leyyo/namespace.ts';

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
 * @see Crockford's Base32
 */
export const IsBase32 = defineValidator<Base32Options | undefined>({
  fqn: FQN.of('IsBase32'),
  primitive: 'string',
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
  fqn: FQN.of('IsBase58'),
  primitive: 'string',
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
  fqn: FQN.of('IsBase64'),
  primitive: 'string',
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
  fqn: FQN.of('IsHexadecimal'),
  primitive: 'string',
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
  fqn: FQN.of('IsDataUri'),
  primitive: 'string',
  message: 'Must be a data URI',
  properties: samples({ string: () => ['data:text/plain;base64,aGVsbG8=', 'data:,Hello'] }),
  check: (value) => (dataUri(value) ? undefined : {}),
});

/**
 * Well-formed UTF-8 (rule-3): bytes (a `Buffer`, a `Uint8Array`, an `ArrayBuffer`) that decode
 * without an error, or a text UTF-8 can carry, one with no surrogate without its pair (`'\ud800'`
 * fails). An empty value passes. A text that came through `JSON.parse` may hold a lone surrogate
 * (`"\ud800"`), which a database or a broker then refuses or replaces.
 * @see RFC 3629
 */
export const IsUtf8 = defineValidator({
  fqn: FQN.of('IsUtf8'),
  primitive: 'string',
  message: 'Must be well-formed UTF-8',
  properties: samples({ string: () => ['İstanbul', 'naïve café'] }),
  check: (value) => {
    if (typeof value === 'string') {
      return value.isWellFormed() ? undefined : {};
    }
    return (value instanceof Uint8Array || value instanceof ArrayBuffer) && isUtf8(value)
      ? undefined
      : {};
  },
});

export type { Base32Options, Base64Options } from '@leyyo/rule-types';
