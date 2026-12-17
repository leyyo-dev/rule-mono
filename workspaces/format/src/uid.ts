import { defineValidator } from '@leyyo/core';
import { byKind, failOption, samples } from '@leyyo/rule';
import type { NanoIdOptions } from '@leyyo/rule-types';

// The generated identifiers of rule-10: ULID, CUID2 and Nano ID, and URNs of RFC 8141. UUIDs are
// `@IsUuid` of `@leyyo/rule-validator`, slugs `@IsSlug` of `@leyyo/text-slug`.

/** A ULID: 26 characters of Crockford's Base32, the first from 0 to 7 (48 bits of time). */
const ULID = /^[0-7][0-9A-HJKMNP-TV-Za-hjkmnp-tv-z]{25}$/;
/** A CUID2 as its own `isCuid` takes it: a lowercase letter, then lowercase letters and digits. */
const CUID2 = /^[a-z][0-9a-z]{1,31}$/;
/** The alphabet of Nano ID's default generator. */
const NANO_ID = /^[A-Za-z0-9_-]+$/;
/**
 * A URN of RFC 8141: `urn:`, a namespace id of 2 to 32 letters, digits and inner dashes, `:`, and
 * the namespace-specific string of `pchar`s and `/`, not starting with `/`; then the optional r-,
 * q- and f-components (`?+...`, `?=...`, `#...`).
 */
const URN =
  /^[uU][rR][nN]:[A-Za-z0-9][A-Za-z0-9-]{0,30}[A-Za-z0-9]:(?:[\w\-.~!$&'()*+,;=:@]|%[0-9A-Fa-f]{2})(?:[\w\-.~!$&'()*+,;=:@/]|%[0-9A-Fa-f]{2})*(?:\?\+[^?#\s]*)?(?:\?=[^#\s]*)?(?:#\S*)?$/;

/** The length of a Nano ID, filled with the default. */
const nanoLengthOf = (options: NanoIdOptions | undefined): number => options?.length ?? 21;

/** A ULID: 26 characters of Crockford's Base32 (`01ARZ3NDEKTSV4RRFFQ69G5FAV`), either case. */
export const IsUlid = defineValidator({
  fqn: 'leyyo.rule.IsUlid',
  primitive: 'string',
  message: 'Must be a ULID',
  properties: {
    ...byKind({ string: () => ({ pattern: ULID.source }) }),
    ...samples({ string: () => ['01ARZ3NDEKTSV4RRFFQ69G5FAV', '01HZX3QW8K2V7M4N5P6R8S9T0Y'] }),
  },
  check: (value) => (typeof value === 'string' && ULID.test(value) ? undefined : {}),
});

/**
 * A CUID2 (`tz4a98xxat96iws9zmbrgj3a`): a lowercase letter, then lowercase letters and digits, 2
 * to 32 characters in all, as `isCuid` of `@paralleldrive/cuid2` takes it.
 */
export const IsCuid2 = defineValidator({
  fqn: 'leyyo.rule.IsCuid2',
  primitive: 'string',
  message: 'Must be a CUID2',
  properties: {
    ...byKind({ string: () => ({ pattern: CUID2.source }) }),
    ...samples({ string: () => ['tz4a98xxat96iws9zmbrgj3a', 'pfh0haxfpzowht3oi213cqos'] }),
  },
  check: (value) => (typeof value === 'string' && CUID2.test(value) ? undefined : {}),
});

/**
 * A Nano ID of `length` characters (21 by default) of the default alphabet: `A-Z`, `a-z`, `0-9`,
 * `_` and `-` (`V1StGXR8_Z5jdHi6B-myT`).
 */
export const IsNanoId = defineValidator<NanoIdOptions | undefined>({
  fqn: 'leyyo.rule.IsNanoId',
  primitive: 'string',
  validate: (options) => {
    const length = options?.length;
    if (length !== undefined && !(Number.isInteger(length) && length >= 2 && length <= 255)) {
      failOption('leyyo.rule.IsNanoId', 'length', 'an integer from 2 to 255');
    }
  },
  message: 'Must be a Nano ID of {{length}} characters',
  properties: {
    ...byKind({
      string: (options: NanoIdOptions | undefined) => ({
        pattern: `^[A-Za-z0-9_-]{${String(nanoLengthOf(options))}}$`,
      }),
    }),
    ...samples({
      string: (options: NanoIdOptions | undefined) => {
        const length = nanoLengthOf(options);
        return ['V1StGXR8_Z5jdHi6B-myT', 'Uakgb_J5m9g-0JDMbcJqL'].map((s) =>
          s.repeat(Math.ceil(length / s.length)).slice(0, length),
        );
      },
    }),
  },
  check: (value, options) => {
    const length = nanoLengthOf(options);
    return typeof value === 'string' && value.length === length && NANO_ID.test(value)
      ? undefined
      : { length };
  },
});

/**
 * A URN of RFC 8141 (`urn:isbn:9780141036144`, `urn:ietf:rfc:8141`): `urn:`, a namespace id
 * and a namespace-specific string, with the optional r-, q- and f-components. Whether the
 * namespace is registered is not checked.
 * @see RFC 8141
 */
export const IsUrn = defineValidator({
  fqn: 'leyyo.rule.IsUrn',
  primitive: 'string',
  message: 'Must be a URN',
  properties: {
    ...byKind({ string: () => ({ pattern: URN.source }) }),
    ...samples({ string: () => ['urn:isbn:9780141036144', 'urn:ietf:rfc:8141'] }),
  },
  check: (value) => (typeof value === 'string' && URN.test(value) ? undefined : {}),
});

export type { NanoIdOptions } from '@leyyo/rule-types';
