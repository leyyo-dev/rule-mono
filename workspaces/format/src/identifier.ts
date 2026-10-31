import { defineValidator } from '@leyyo/core';
import {
  $leyyoByKind as byKind,
  $leyyoPartOf as partOf,
  $leyyoZodTest as zodTest,
} from '@leyyo/rule-validator';
import { z } from '@leyyo/rule-zod';
import validator from 'validator';
import { checkFlag, checkOneOf, failOption } from './options.ts';
import { onText } from './text-test.ts';

/** The hash algorithms `@IsHash` knows. */
export type HashAlgorithm = 'md5' | 'sha1' | 'sha256' | 'sha384' | 'sha512';

/** How a hash is written. */
export type HashEncoding = 'hex' | 'base64' | 'base64url';

/** Options of `@IsHash`. */
export interface HashOptions {
  readonly algorithm: HashAlgorithm;
  /** `hex` by default. */
  readonly encoding?: HashEncoding;
}

/** Options of `@IsIssn`. */
export interface IssnOptions {
  /** Whether the hyphen must be there (`0378-5955`, not `03785955`); `false` by default. */
  readonly requireHyphen?: boolean;
  /** Whether the check character `X` must be upper case; `false` by default. */
  readonly caseSensitive?: boolean;
}

/** Options of `@IsImei`. */
export interface ImeiOptions {
  /** Whether the form with hyphens (`35-209900-176148-1`) passes too; `false` by default. */
  readonly allowHyphens?: boolean;
}

/** Options of `@IsPassportNumber`. */
export interface PassportOptions {
  /** The country that issued it, as its two-letter code (`TR`); one the validator library knows. */
  readonly country: string;
}

/** Options of `@IsFqdn`. */
export interface FqdnOptions {
  /** Whether a top-level domain must be there (`example.com`, not `localhost`); `true` by default. */
  readonly requireTld?: boolean;
  /** Whether `_` may be in the labels (`_dmarc.example.com`); `false` by default. */
  readonly allowUnderscores?: boolean;
  /** Whether a dot may end it (`example.com.`); `false` by default. */
  readonly allowTrailingDot?: boolean;
  /** Whether it may start with `*.` (`*.example.com`); `false` by default. */
  readonly allowWildcard?: boolean;
}

/** Options of `@IsMacAddress`. */
export interface MacOptions {
  /** What separates the six pairs: `:` (the default) or `-`. */
  readonly delimiter?: ':' | '-';
}

const HASH_ALGORITHMS: readonly HashAlgorithm[] = ['md5', 'sha1', 'sha256', 'sha384', 'sha512'];
const HASH_ENCODINGS: readonly HashEncoding[] = ['hex', 'base64', 'base64url'];

/**
 * The countries the validator library knows passport numbers of. Its types leave the list out;
 * the library has it at run time.
 */
const PASSPORT_COUNTRIES = (validator as unknown as { passportNumberLocales: readonly string[] })
  .passportNumberLocales;

/** The zod schema of `@IsHash`. */
const hashSchemaOf = (options: HashOptions): z.ZodType =>
  z.hash(options.algorithm, { enc: options.encoding ?? 'hex' });

/** The zod schema of `@IsMacAddress`. */
const macSchemaOf = (options: MacOptions | undefined): z.ZodType =>
  z.mac({ delimiter: options?.delimiter ?? ':' });

/** The options of the validator library for `@IsFqdn`. */
const fqdnOf = (options: FqdnOptions | undefined): validator.IsFQDNOptions => ({
  require_tld: options?.requireTld ?? true,
  allow_underscores: options?.allowUnderscores ?? false,
  allow_trailing_dot: options?.allowTrailingDot ?? false,
  allow_wildcard: options?.allowWildcard ?? false,
});

const hashOf = zodTest(hashSchemaOf);
const macOf = zodTest(macSchemaOf);
const mongoId = onText((t) => validator.isMongoId(t));
const semVer = onText((t) => validator.isSemVer(t));
const mimeType = onText((t) => validator.isMimeType(t));
const isrc = onText((t) => validator.isISRC(t));
const bic = onText((t) => validator.isBIC(t));

/** Every flag of an options object is a boolean, when given. */
function checkFlags(rule: string, options: object | undefined, names: readonly string[]): void {
  for (const name of names) {
    checkFlag(rule, (options as Record<string, unknown> | undefined)?.[name], name);
  }
}

/**
 * A hash of one `algorithm` (`md5`, `sha1`, `sha256`, `sha384`, `sha512`), written as hexadecimal
 * (either case) by default, or as Base64 or Base64URL: only its length and alphabet are checked.
 */
export const IsHash = defineValidator<HashOptions>({
  fqn: 'leyyo.rule.IsHash',
  validate: (options) => {
    const rule = 'leyyo.rule.IsHash';
    if (!HASH_ALGORITHMS.includes(options.algorithm)) {
      failOption(rule, 'algorithm', `one of ${HASH_ALGORITHMS.join(', ')}`);
    }
    checkOneOf(rule, options.encoding, 'encoding', HASH_ENCODINGS);
  },
  message: 'Must be a {{algorithm}} hash',
  properties: byKind({ string: (options: HashOptions) => partOf(hashSchemaOf(options)) }),
  check: (value, options) => (hashOf(value, options) ? undefined : { ...options }),
});

/** A MongoDB ObjectId: 24 hexadecimal digits, either case. */
export const IsMongoId = defineValidator({
  fqn: 'leyyo.rule.IsMongoId',
  message: 'Must be a MongoDB ObjectId',
  properties: byKind({ string: () => ({ pattern: '^[0-9a-fA-F]{24}$' }) }),
  check: (value) => (mongoId(value) ? undefined : {}),
});

/** A version of Semantic Versioning 2.0: `1.2.3`, `1.0.0-beta.1+build.5`; no `v` in front. */
export const IsSemVer = defineValidator({
  fqn: 'leyyo.rule.IsSemVer',
  message: 'Must be a semantic version',
  check: (value) => (semVer(value) ? undefined : {}),
});

/**
 * A media type of RFC 2045 (`application/json`, `text/html; charset=utf-8`): its form only, not
 * whether it is registered.
 */
export const IsMimeType = defineValidator({
  fqn: 'leyyo.rule.IsMimeType',
  message: 'Must be a MIME type',
  check: (value) => (mimeType(value) ? undefined : {}),
});

/** An International Standard Recording Code (ISO 3901): `USRC17607839`, without hyphens. */
export const IsIsrc = defineValidator({
  fqn: 'leyyo.rule.IsIsrc',
  message: 'Must be an ISRC',
  check: (value) => (isrc(value) ? undefined : {}),
});

/** An International Standard Serial Number with a right check character: `0378-5955`, `2049-3630`. */
export const IsIssn = defineValidator<IssnOptions | undefined>({
  fqn: 'leyyo.rule.IsIssn',
  validate: (options) => {
    checkFlags('leyyo.rule.IsIssn', options, ['requireHyphen', 'caseSensitive']);
  },
  message: 'Must be an ISSN',
  check: (value, options) =>
    typeof value === 'string' &&
    validator.isISSN(value, {
      require_hyphen: options?.requireHyphen === true,
      case_sensitive: options?.caseSensitive === true,
    })
      ? undefined
      : {},
});

/**
 * An IMEI of a mobile device: 15 digits with a right last digit (Luhn). Never log it as it is
 * (`@Pii`): it identifies a device and so its owner.
 */
export const IsImei = defineValidator<ImeiOptions | undefined>({
  fqn: 'leyyo.rule.IsImei',
  validate: (options) => {
    checkFlags('leyyo.rule.IsImei', options, ['allowHyphens']);
  },
  message: 'Must be an IMEI',
  check: (value, options) =>
    typeof value === 'string' &&
    validator.isIMEI(value, { allow_hyphens: options?.allowHyphens === true })
      ? undefined
      : {},
});

/**
 * A bank's BIC (SWIFT code, ISO 9362): 8 or 11 characters with an assigned country
 * (`TCZBTR2A`, `TCZBTR2AXXX`).
 */
export const IsBic = defineValidator({
  fqn: 'leyyo.rule.IsBic',
  message: 'Must be a BIC',
  properties: byKind({
    string: () => ({ pattern: '^[A-Za-z]{6}[A-Za-z0-9]{2}([A-Za-z0-9]{3})?$' }),
  }),
  check: (value) => (bic(value) ? undefined : {}),
});

/**
 * A passport number in the form `country` issues (`TR`: `U12345678`): the form only, not whether
 * it exists. Personal data: never log it as it is (`@Pii`).
 */
export const IsPassportNumber = defineValidator<PassportOptions>({
  fqn: 'leyyo.rule.IsPassportNumber',
  validate: (options) => {
    if (!PASSPORT_COUNTRIES.includes(options.country)) {
      failOption(
        'leyyo.rule.IsPassportNumber',
        'country',
        'a two-letter country code the validator library knows',
      );
    }
  },
  message: 'Must be a passport number of {{country}}',
  check: (value, options) =>
    typeof value === 'string' && validator.isPassportNumber(value, options.country)
      ? undefined
      : { country: options.country },
});

/**
 * A fully qualified domain name: `api.example.com`, labels of letters, digits and inner dashes,
 * with a top-level domain unless `requireTld` is `false`. For a host that may also be an IP
 * address or have a port, use `@Host` of `@leyyo/core`.
 */
export const IsFqdn = defineValidator<FqdnOptions | undefined>({
  fqn: 'leyyo.rule.IsFqdn',
  validate: (options) => {
    checkFlags('leyyo.rule.IsFqdn', options, [
      'requireTld',
      'allowUnderscores',
      'allowTrailingDot',
      'allowWildcard',
    ]);
  },
  message: 'Must be a domain name',
  properties: byKind({
    // `hostname` of JSON Schema allows neither underscores nor wildcards.
    string: (options: FqdnOptions | undefined) =>
      options?.allowUnderscores === true || options?.allowWildcard === true
        ? undefined
        : { format: 'hostname' },
  }),
  check: (value, options) =>
    typeof value === 'string' && validator.isFQDN(value, fqdnOf(options)) ? undefined : {},
});

/**
 * A MAC address (EUI-48): six pairs of hexadecimal digits separated by `:` (the default) or `-`,
 * all in one case (`00:1a:2b:3c:4d:5e`, `00-1A-2B-3C-4D-5E`).
 */
export const IsMacAddress = defineValidator<MacOptions | undefined>({
  fqn: 'leyyo.rule.IsMacAddress',
  validate: (options) => {
    checkOneOf('leyyo.rule.IsMacAddress', options?.delimiter, 'delimiter', [':', '-']);
  },
  message: 'Must be a MAC address',
  properties: byKind({
    string: (options: MacOptions | undefined) => partOf(macSchemaOf(options)),
  }),
  check: (value, options) => (macOf(value, options) ? undefined : {}),
});
