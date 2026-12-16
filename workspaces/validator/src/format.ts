import { defineValidator, piiMasker } from '@leyyo/core';
import { z, zodPasses as passes, zodSchemaPart as partOf, zodTest } from '@leyyo/rule-zod';
import { byKind, failOption, samples } from '@leyyo/rule';
import type { IbanOptions, IpOptions, IsoDateTimeOptions, UuidOptions } from '@leyyo/rule-types';
import { uuidTool } from '@leyyo/util-uuid';

const IBAN = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/;

/**
 * Whether an IBAN's check digits are right (ISO 13616: the number mod 97 is 1).
 * @see ISO 13616
 */
function ibanChecksumOk(iban: string): boolean {
  const moved = iban.slice(4) + iban.slice(0, 4);
  let rest = 0;
  for (const char of moved) {
    // Letters count as two digits: A = 10 ... Z = 35.
    const digits = /\d/.test(char) ? char : String(char.charCodeAt(0) - 55);
    for (const digit of digits) {
      rest = (rest * 10 + Number(digit)) % 97;
    }
  }
  return rest === 1;
}

/** Whether a card number's last digit is right (the Luhn check). */
function luhnOk(digits: string): boolean {
  let sum = 0;
  for (let index = 0; index < digits.length; index++) {
    let digit = Number(digits[digits.length - 1 - index]);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

/** Countries as two-letter upper-case codes, at least one, when given. */
function checkCountries(rule: string, options: IbanOptions | undefined): void {
  const countries = options?.countries;
  if (
    countries !== undefined &&
    (countries.length === 0 || !countries.every((c) => /^[A-Z]{2}$/.test(c)))
  ) {
    failOption(rule, 'countries', 'two-letter upper-case country codes, at least one');
  }
}

/** A version from 1 to 8, when given. */
function checkUuidVersion(rule: string, options: UuidOptions | undefined): void {
  const version = options?.version;
  if (version !== undefined && !(Number.isInteger(version) && version >= 1 && version <= 8)) {
    failOption(rule, 'version', 'an integer from 1 to 8');
  }
}

/** `4` or `6`, when given. */
function checkIpVersion(rule: string, options: IpOptions | undefined): void {
  const version: unknown = options?.version;
  if (version !== undefined && version !== 4 && version !== 6) {
    failOption(rule, 'version', '4 or 6');
  }
}

/** A boolean, when given. */
function checkOffset(rule: string, options: IsoDateTimeOptions | undefined): void {
  const offset: unknown = options?.offset;
  if (offset !== undefined && typeof offset !== 'boolean') {
    failOption(rule, 'offset', 'a boolean');
  }
}

/** The zod schema of `@IsUuid`. */
const uuidSchemaOf = (options: UuidOptions | undefined): z.ZodType =>
  options?.version === undefined
    ? z.uuid()
    : z.uuid({ version: `v${String(options.version)}` as `v${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8}` });

/** The zod schema of `@IsIp`. */
const ipSchemaOf = (options: IpOptions | undefined): z.ZodType => {
  const version = options?.version;
  if (version === undefined) {
    return z.union([z.ipv4(), z.ipv6()]);
  }
  return version === 4 ? z.ipv4() : z.ipv6();
};

/** The zod schema of `@IsIsoDateTime`. */
const isoDateTimeSchemaOf = (options: IsoDateTimeOptions | undefined): z.ZodType =>
  z.iso.datetime({ offset: options?.offset === true });

/** Example IBANs that banks publish for tests; none is an account. */
const SAMPLE_IBANS = [
  'TR330006100519786457841326',
  'DE89370400440532013000',
  'GB82WEST12345698765432',
  'NL91ABNA0417164300',
];

/**
 * Two UUIDs of the version of `options`, with the variant of RFC 9562; none without a version:
 * the `uuid` format of the schema says enough, and a document makes a new one per field.
 * @see RFC 9562
 */
const sampleUuidsOf = (options: UuidOptions | undefined): readonly string[] => {
  if (options?.version === undefined) {
    return [];
  }
  const version = String(options.version);
  return [
    `3f2b8c1e-9d4a-${version}c7e-8b21-5a6d0e9f4c13`,
    `a71e0c52-4b3f-${version}e98-9a10-2c4d6e8f0b17`,
  ];
};

const uuidOf = zodTest(uuidSchemaOf);
const ipOf = zodTest(ipSchemaOf);
const isoDateTimeOf = zodTest(isoDateTimeSchemaOf);
const E164 = z.e164();
const ISO_DATE = z.iso.date();
const ISO_TIME = z.iso.time();

/**
 * A UUID in its text form (`550e8400-e29b-41d4-a716-446655440000`, either case) with the variant
 * of RFC 9562; optionally of one `version`. The nil and max UUIDs pass when no version is given,
 * the reserved UUIDs of `@leyyo/util-uuid` always.
 * @see RFC 9562
 */
export const IsUuid = defineValidator<UuidOptions | undefined>({
  fqn: 'leyyo.rule.IsUuid',
  primitive: 'string',
  canonical: 'leyyo.rule.ToUuid',
  validate: (options) => {
    checkUuidVersion('leyyo.rule.IsUuid', options);
  },
  message: 'Must be a UUID',
  properties: {
    ...byKind({
      string: (options: UuidOptions | undefined) => partOf(uuidSchemaOf(options)),
    }),
    ...samples({ string: sampleUuidsOf }),
  },
  // A reserved id (`uuidTool.reserved(n)` of `@leyyo/util-uuid`) passes any version: a project
  // seeds its fixed records with them, and their own checks must take them (util-195).
  check: (value, options) =>
    uuidOf(value, options) || uuidTool.isReserved(value)
      ? undefined
      : options?.version === undefined
        ? {}
        : { ...options },
});

/**
 * An IP address: IPv4 in dotted decimal without leading zeros (`192.168.1.1`), IPv6 in any of its
 * forms (`::1`, `2001:db8::8a2e:370:7334`, `::ffff:192.168.1.1`); optionally of one `version`.
 * No ranges (`/24`) and no ports.
 */
export const IsIp = defineValidator<IpOptions | undefined>({
  fqn: 'leyyo.rule.IsIp',
  primitive: 'string',
  validate: (options) => {
    checkIpVersion('leyyo.rule.IsIp', options);
  },
  message: 'Must be an IP address',
  // No samples: the `ipv4` and `ipv6` formats say enough.
  properties: byKind({ string: (options: IpOptions | undefined) => partOf(ipSchemaOf(options)) }),
  check: (value, options) =>
    ipOf(value, options) ? undefined : options?.version === undefined ? {} : { ...options },
});

/**
 * A phone number in the E.164 form: `+`, the country code and the number, 7 to 15 digits, no
 * spaces (`+905321234567`). Remove the spaces and dashes with a pipe first. It says nothing about
 * whether the number exists.
 * @see ITU-T E.164
 */
export const IsPhoneNumber = defineValidator({
  fqn: 'leyyo.rule.IsPhoneNumber',
  primitive: 'string',
  canonical: 'leyyo.rule.ToPhoneNumber',
  // As personal data (`@Pii()`): the last four digits stay, `*********0123`.
  mask: (value) => piiMasker.last(value),
  message: 'Must be a phone number in the E.164 form',
  properties: {
    ...byKind({ string: () => partOf(E164) }),
    // Numbers kept for fiction: 555-01xx in North America, 020 7946 0xxx in London.
    ...samples({ string: () => ['+15555550123', '+442079460321'] }),
  },
  check: (value) => (passes(E164, value) ? undefined : {}),
});

/** Eleven digits, the first not 0: the form of a Turkish citizen number. */
const TCKN = /^[1-9][0-9]{10}$/;

/**
 * Whether the two check digits of a Turkish citizen number are right: the 10th is
 * `(7 × (d1 + d3 + d5 + d7 + d9) − (d2 + d4 + d6 + d8)) mod 10`, the 11th the sum of the first ten
 * mod 10.
 */
const tcknChecksumOk = (value: string): boolean => {
  const d = Array.from(value, Number);
  const at = (index: number): number => d[index] ?? 0;
  const odd = at(0) + at(2) + at(4) + at(6) + at(8);
  const even = at(1) + at(3) + at(5) + at(7);
  const tenth = (((odd * 7 - even) % 10) + 10) % 10;
  const sum = d.slice(0, 10).reduce((total, digit) => total + digit, 0);
  return at(9) === tenth && at(10) === sum % 10;
};

/**
 * A Turkish citizen number (T.C. kimlik numarası): eleven digits, the first not 0, with right
 * check digits (`10000000146`). It says nothing about whether the number was given to anyone.
 */
export const IsTckn = defineValidator({
  fqn: 'leyyo.rule.IsTckn',
  primitive: 'string',
  // As personal data (`@Pii()`): the last two digits stay, `*********46`.
  mask: (value) => piiMasker.last(value, 2),
  message: 'Must be a Turkish citizen number',
  properties: {
    ...byKind({ string: () => ({ pattern: TCKN.source }) }),
    // Numbers with right check digits, kept for tests.
    ...samples({ string: () => ['10000000146', '11111111110'] }),
  },
  check: (value) =>
    typeof value === 'string' && TCKN.test(value) && tcknChecksumOk(value) ? undefined : {},
});

/**
 * A day as ISO 8601 text, `YYYY-MM-DD`, that exists in the calendar (`2024-02-29`, not `2025-02-29`).
 * @see ISO 8601
 */
export const IsIsoDate = defineValidator({
  fqn: 'leyyo.rule.IsIsoDate',
  primitive: 'string',
  canonical: 'leyyo.rule.ToIsoDate',
  message: 'Must be a date as YYYY-MM-DD',
  // No samples: the `date` format says enough.
  properties: byKind({ string: () => partOf(ISO_DATE) }),
  check: (value) => (passes(ISO_DATE, value) ? undefined : {}),
});

/**
 * A time of day as ISO 8601 text, `HH:MM`, `HH:MM:SS` or with fractions of a second
 * (`13:45:10.123`), without an offset.
 * @see ISO 8601
 */
export const IsIsoTime = defineValidator({
  fqn: 'leyyo.rule.IsIsoTime',
  primitive: 'string',
  message: 'Must be a time as HH:MM:SS',
  properties: {
    ...byKind({ string: () => partOf(ISO_TIME) }),
    // The schema has no format (JSON Schema's `time` needs an offset this rule refuses).
    ...samples({ string: () => ['09:30:00', '13:45:10'] }),
  },
  check: (value) => (passes(ISO_TIME, value) ? undefined : {}),
});

/**
 * A moment as ISO 8601 text in UTC, `2026-10-30T13:45:10Z`, with optional fractions of a second;
 * with `offset`, also `2026-10-30T13:45:10+03:00`. A text without `Z` or an offset fails: it
 * names no moment.
 * @see ISO 8601
 */
export const IsIsoDateTime = defineValidator<IsoDateTimeOptions | undefined>({
  fqn: 'leyyo.rule.IsIsoDateTime',
  primitive: 'string',
  validate: (options) => {
    checkOffset('leyyo.rule.IsIsoDateTime', options);
  },
  message: 'Must be a date and time as ISO 8601 in UTC',
  // No samples: the `date-time` format says enough.
  properties: byKind({
    string: (options: IsoDateTimeOptions | undefined) => partOf(isoDateTimeSchemaOf(options)),
  }),
  check: (value, options) => (isoDateTimeOf(value, options) ? undefined : {}),
});

/**
 * An IBAN in its electronic form: upper case, no spaces (`TR330006100519786457841326`), with
 * right check digits; optionally of one of `countries`. Remove the spaces of the printed form with
 * a pipe first (`@Replace({ search: ' ' })` of `@leyyo/rule-pipe`).
 */
export const IsIban = defineValidator<IbanOptions | undefined>({
  fqn: 'leyyo.rule.IsIban',
  primitive: 'string',
  canonical: 'leyyo.rule.ToIban',
  // As personal data (`@Pii()`): the country and the last four characters stay, `TR**…1326`.
  mask: (value) => piiMasker.ends(value, 2, 4),
  validate: (options) => {
    checkCountries('leyyo.rule.IsIban', options);
  },
  message: 'Must be an IBAN',
  properties: {
    ...byKind({ string: () => ({ pattern: IBAN.source }) }),
    ...samples({
      string: (options: IbanOptions | undefined) =>
        SAMPLE_IBANS.filter(
          (iban) =>
            options?.countries === undefined || options.countries.includes(iban.slice(0, 2)),
        ),
    }),
  },
  check: (value, options) => {
    if (typeof value !== 'string' || !IBAN.test(value) || !ibanChecksumOk(value)) {
      return {};
    }
    const countries = options?.countries;
    return countries === undefined || countries.includes(value.slice(0, 2))
      ? undefined
      : { countries: countries.join(', ') };
  },
});

/**
 * A payment card number: 12 to 19 digits without spaces, with a right last digit (Luhn). It says
 * nothing about whether the card exists. Never log the value: mark the field `@Pii()`, which masks
 * it to its last four digits (`************1111`, as PCI DSS allows), or `@Secret()`.
 * @see PCI DSS 4.0.1 3.4.1
 */
export const IsCardNumber = defineValidator({
  fqn: 'leyyo.rule.IsCardNumber',
  primitive: 'string',
  mask: (value) => piiMasker.last(value),
  message: 'Must be a card number',
  properties: {
    ...byKind({ string: () => ({ pattern: '^\\d{12,19}$' }) }),
    // The test numbers card schemes publish.
    ...samples({ string: () => ['4111111111111111', '5555555555554444'] }),
  },
  check: (value) =>
    typeof value === 'string' && /^\d{12,19}$/.test(value) && luhnOk(value) ? undefined : {},
});

export type { IbanOptions, IpOptions, IsoDateTimeOptions, UuidOptions } from '@leyyo/rule-types';
