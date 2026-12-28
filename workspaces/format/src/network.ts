import { defineValidator } from '@leyyo/core';
import { byKind, checkOneOf, samples } from '@leyyo/rule';
import { z, zodPasses as passes, zodSchemaPart as partOf, zodTest } from '@leyyo/rule-zod';
import type { IpOptions } from '@leyyo/rule-types';
import { FQN } from './leyyo/namespace.ts';

// The network formats (rule-2, rule-10): blocks of IP addresses, host names, JSON Web Tokens,
// Base64URL, JSON texts and the names of HTTP headers. IP addresses are `@IsIp` of
// `@leyyo/rule-validator`, domain names `@IsFqdn`, MAC addresses `@IsMacAddress`.

/** The zod schema of `@IsIpCidr`. */
const cidrSchemaOf = (options: IpOptions | undefined): z.ZodType => {
  const version = options?.version;
  if (version === undefined) {
    return z.union([z.cidrv4(), z.cidrv6()]);
  }
  return version === 4 ? z.cidrv4() : z.cidrv6();
};

const cidrOf = zodTest(cidrSchemaOf);
const HOSTNAME = z.hostname();
const JWT = z.jwt();
/** The compact form of a JWT: a header, a payload and a signature (empty when unsigned) in Base64URL. */
const JWT_FORM = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/;
const BASE64_URL = z.base64url();
/** A token of RFC 9110: the visible characters of ASCII but the delimiters. */
const TOKEN = /^[!#$%&'*+\-.^_`|~0-9A-Za-z]+$/;

/** The blocks of the documentation ranges (RFC 5737, RFC 3849) and of a private network. */
const SAMPLE_CIDRS = ['192.0.2.0/24', '10.0.0.0/8', '2001:db8::/32'];

/** Whether `value` is a text that holds one JSON value. */
function isJsonText(value: unknown): boolean {
  if (typeof value !== 'string') {
    return false;
  }
  try {
    JSON.parse(value);
    return true;
  } catch {
    return false;
  }
}

/** Base64URL of the JSON of `value`, as a part of a JWT is written. */
const jwtPartOf = (value: object): string =>
  btoa(JSON.stringify(value)).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');

/**
 * A block of IP addresses in CIDR notation: an address, `/` and the length of its prefix, 0 to 32
 * for IPv4 (`10.0.0.0/8`) and 0 to 128 for IPv6 (`2001:db8::/32`); optionally of one `version`.
 * The address is not asked to be the first of its block (`10.1.2.3/8` passes). An address alone
 * is `@IsIp` of `@leyyo/rule-validator`.
 * @see RFC 4632
 * @see RFC 4291 2.3
 */
export const IsIpCidr = defineValidator<IpOptions | undefined>({
  fqn: FQN.of('IsIpCidr'),
  primitive: 'string',
  validate: (options) => {
    checkOneOf('leyyo.rule.IsIpCidr', options?.version, 'version', [4, 6]);
  },
  message: 'Must be a block of IP addresses in CIDR notation',
  properties: {
    ...byKind({ string: (options: IpOptions | undefined) => partOf(cidrSchemaOf(options)) }),
    ...samples({
      string: (options: IpOptions | undefined) => SAMPLE_CIDRS.filter((c) => cidrOf(c, options)),
    }),
  },
  check: (value, options) =>
    cidrOf(value, options) ? undefined : options?.version === undefined ? {} : { ...options },
});

/**
 * A host name of RFC 1123 (`api.example.com`, `localhost`, `db-1`): labels of letters, digits and
 * inner dashes, 63 characters each and 253 in all, with an optional dot at the end. No top-level
 * domain is asked for (`@IsFqdn` does), and labels of digits pass, so the text of an IPv4 address
 * does too; a host that may be an IP address or carry a port is `@Host` of `@leyyo/core`.
 * @see RFC 1123 2.1
 */
export const IsHostname = defineValidator({
  fqn: FQN.of('IsHostname'),
  primitive: 'string',
  message: 'Must be a host name',
  properties: {
    ...byKind({ string: () => partOf(HOSTNAME) }),
    ...samples({ string: () => ['api.example.com', 'localhost'] }),
  },
  check: (value) => (passes(HOSTNAME, value) ? undefined : {}),
});

/**
 * A JSON Web Token in its compact form: three Base64URL parts joined by dots (the signature may
 * be empty), the first the JSON of an object with an `alg` (and `typ: 'JWT'` when it has a `typ`). Its form only: the signature
 * is not verified and the claims are not read, which `@leyyo/security-jwt` does. A token is a
 * secret: mark the field `@Secret()`.
 * @see RFC 7519
 */
export const IsJwt = defineValidator({
  fqn: FQN.of('IsJwt'),
  primitive: 'string',
  message: 'Must be a JSON Web Token',
  properties: {
    ...byKind({ string: () => ({ pattern: JWT_FORM.source }) }),
    // Made here, signed by nobody: the header of HS256, a subject and the text `signature`.
    ...samples({
      string: () => [
        `${jwtPartOf({ alg: 'HS256', typ: 'JWT' })}.${jwtPartOf({ sub: 'user-1' })}.c2lnbmF0dXJl`,
      ],
    }),
  },
  check: (value) =>
    typeof value === 'string' && JWT_FORM.test(value) && passes(JWT, value) ? undefined : {},
});

/**
 * Base64URL text of RFC 4648 (`aGVsbG8gd29ybGQ`): the alphabet with `-` and `_`, without padding.
 * The same check as `@IsBase64({ urlSafe: true })`, with a name of its own so that `Base64Url`
 * is a format type. An empty text passes; add `@NotEmpty()` when there must be some.
 * @see RFC 4648 5
 */
export const IsBase64Url = defineValidator({
  fqn: FQN.of('IsBase64Url'),
  primitive: 'string',
  message: 'Must be Base64URL',
  properties: {
    ...byKind({ string: () => partOf(BASE64_URL) }),
    // `hello world` and `example`.
    ...samples({ string: () => ['aGVsbG8gd29ybGQ', 'ZXhhbXBsZQ'] }),
  },
  check: (value) => (passes(BASE64_URL, value) ? undefined : {}),
});

/**
 * A text that holds one JSON value, as `JSON.parse` reads it: an object, an array, a text in
 * quotes, a number, `true`, `false` or `null` (`{"a":1}`, `[1,2]`, `"x"`). The value is not
 * parsed for the field: it stays the text.
 * @see RFC 8259
 */
export const IsJsonText = defineValidator({
  fqn: FQN.of('IsJsonText'),
  primitive: 'string',
  message: 'Must be a JSON text',
  properties: {
    ...byKind({ string: () => ({ contentMediaType: 'application/json' }) }),
    ...samples({ string: () => ['{"name":"example"}', '[1,2,3]'] }),
  },
  check: (value) => (isJsonText(value) ? undefined : {}),
});

/**
 * The name of an HTTP header (`Content-Type`, `request-id`): a token of RFC 9110, the letters and
 * digits of ASCII and ``!#$%&'*+-.^_`|~``, in either case; no colon, no space.
 * @see RFC 9110 5.1
 */
export const IsHttpHeaderName = defineValidator({
  fqn: FQN.of('IsHttpHeaderName'),
  primitive: 'string',
  message: 'Must be the name of an HTTP header',
  properties: {
    ...byKind({ string: () => ({ pattern: TOKEN.source }) }),
    ...samples({ string: () => ['Content-Type', 'Request-Id'] }),
  },
  check: (value) => (typeof value === 'string' && TOKEN.test(value) ? undefined : {}),
});
