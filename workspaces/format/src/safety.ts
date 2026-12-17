import { defineValidator } from '@leyyo/core';
import { byKind, failOption, samples } from '@leyyo/rule';
import {
  PasswordClassItems,
  type OtpOptions,
  type PasswordClass,
  type PasswordOptions,
} from '@leyyo/rule-types';

// The formats that keep a service safe (rule-10): paths and file names that cannot leave their
// folder or break a file system, passwords and one-time codes.

/** The control characters of ASCII and the delete character. */
// eslint-disable-next-line no-control-regex -- the control characters are what it looks for
const CONTROL = /[\u0000-\u001f\u007f]/;
/** The characters a file name never holds on one of Linux, macOS and Windows. */
const NOT_IN_NAME = /[/\\<>:"|?*]/;
/** The device names of Windows, with or without an extension: `CON`, `nul.txt`, `COM1`. */
const DEVICE = /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\..*)?$/i;
/** The longest file name of the common file systems, in bytes (ext4, APFS, NTFS by characters). */
const MAX_NAME_BYTES = 255;
/** A drive letter at the start of a Windows path: `C:`. */
const DRIVE = /^[A-Za-z]:/;
/** Digits only. */
const DIGITS = /^[0-9]+$/;

/** Each character class as a test of one character. */
const CLASS_TESTS: Readonly<Record<PasswordClass, RegExp>> = {
  lower: /\p{Ll}/u,
  upper: /\p{Lu}/u,
  digit: /\p{Nd}/u,
  symbol: /[^\p{L}\p{N}\s]/u,
};

/** Whether `name` is one portable file name. */
function isFileName(name: unknown): boolean {
  return (
    typeof name === 'string' &&
    name.length > 0 &&
    Buffer.byteLength(name, 'utf8') <= MAX_NAME_BYTES &&
    name !== '.' &&
    name !== '..' &&
    !CONTROL.test(name) &&
    !NOT_IN_NAME.test(name) &&
    !/[ .]$/.test(name) &&
    !DEVICE.test(name)
  );
}

/** Whether `path` is a relative path that cannot leave the folder it is joined to. */
function isSafePath(path: unknown): boolean {
  if (
    typeof path !== 'string' ||
    path.length === 0 ||
    path.startsWith('/') ||
    DRIVE.test(path) ||
    path.includes('\\') ||
    CONTROL.test(path)
  ) {
    return false;
  }
  return path.split('/').every((p) => p !== '' && p !== '.' && p !== '..');
}

/** The minimum length and the classes of a password, filled with the defaults. */
function passwordRule(options: PasswordOptions | undefined): {
  minLength: number;
  classes: readonly PasswordClass[];
} {
  return { minLength: options?.minLength ?? 8, classes: options?.classes ?? [] };
}

/** The classes of `rule` that `password` lacks. */
function missingClasses(password: string, classes: readonly PasswordClass[]): PasswordClass[] {
  return classes.filter((c) => !CLASS_TESTS[c].test(password));
}

/**
 * A relative path of `/`-separated names (`reports/2026/summary.pdf`) that cannot leave the folder
 * it is joined to: no leading `/`, no drive letter (`C:`), no `\`, no empty, `.` or `..` part
 * (path traversal), no control characters. It says nothing about whether the file exists.
 */
export const IsSafePath = defineValidator({
  fqn: 'leyyo.rule.IsSafePath',
  primitive: 'string',
  message: 'Must be a relative path inside its folder',
  properties: samples({ string: () => ['reports/2026/summary.pdf', 'avatar.png'] }),
  check: (value) => (isSafePath(value) ? undefined : {}),
});

/**
 * The name of one file, portable to Linux, macOS and Windows (`summary.pdf`): at most 255 bytes in
 * UTF-8, none of `/ \ < > : " | ? *` and no control characters, not `.` or `..`, not ending with a
 * space or a dot, not a device name of Windows (`CON`, `nul.txt`, `COM1`).
 */
export const IsFileName = defineValidator({
  fqn: 'leyyo.rule.IsFileName',
  primitive: 'string',
  message: 'Must be a file name',
  properties: samples({ string: () => ['summary.pdf', 'Rapor 2026 (son).xlsx'] }),
  check: (value) => (isFileName(value) ? undefined : {}),
});

/**
 * A password of at least `minLength` characters (8 by default, as NIST SP 800-63B asks) with each
 * of `classes` (`lower`, `upper`, `digit`, `symbol`; none by default, as NIST advises). The
 * violation gives the classes it lacks as `missing`. Mark the field `@Secret()` too, so the value
 * never reaches a log or an answer.
 * @see NIST SP 800-63B
 */
export const IsPassword = defineValidator<PasswordOptions | undefined>({
  fqn: 'leyyo.rule.IsPassword',
  primitive: 'string',
  validate: (options) => {
    const rule = 'leyyo.rule.IsPassword';
    const minLength = options?.minLength;
    if (minLength !== undefined && !(Number.isInteger(minLength) && minLength >= 1)) {
      failOption(rule, 'minLength', 'an integer, 1 or more');
    }
    const classes = options?.classes;
    if (
      classes !== undefined &&
      (!Array.isArray(classes) ||
        !classes.every((c) => (PasswordClassItems as readonly unknown[]).includes(c)))
    ) {
      failOption(rule, 'classes', `a list of ${PasswordClassItems.join(', ')}`);
    }
  },
  message:
    'Must be a password of at least {{minLength}} characters, with each of its character classes',
  properties: {
    ...byKind({
      string: (options: PasswordOptions | undefined) => ({
        minLength: passwordRule(options).minLength,
      }),
    }),
    ...samples({
      string: (options: PasswordOptions | undefined) => {
        const { minLength, classes } = passwordRule(options);
        return ['Example-Passw0rd', 'correct horse battery staple'].filter(
          (p) => p.length >= minLength && missingClasses(p, classes).length === 0,
        );
      },
    }),
  },
  check: (value, options) => {
    const { minLength, classes } = passwordRule(options);
    const missing = typeof value === 'string' ? missingClasses(value, classes) : classes;
    return typeof value === 'string' && value.length >= minLength && missing.length === 0
      ? undefined
      : { minLength, missing: missing.join(', ') };
  },
});

/**
 * A one-time code of `length` digits, 6 by default (`042917`), as TOTP and HOTP give them
 * (RFC 4226, RFC 6238). A text, so leading zeros stay.
 * @see RFC 4226
 * @see RFC 6238
 */
export const IsOtp = defineValidator<OtpOptions | undefined>({
  fqn: 'leyyo.rule.IsOtp',
  primitive: 'string',
  validate: (options) => {
    const length = options?.length;
    if (length !== undefined && !(Number.isInteger(length) && length >= 4 && length <= 10)) {
      failOption('leyyo.rule.IsOtp', 'length', 'an integer from 4 to 10');
    }
  },
  message: 'Must be a code of {{length}} digits',
  properties: {
    ...byKind({
      string: (options: OtpOptions | undefined) => ({
        pattern: `^[0-9]{${String(options?.length ?? 6)}}$`,
      }),
    }),
    ...samples({
      string: (options: OtpOptions | undefined) => {
        const length = options?.length ?? 6;
        return ['0429178153'.slice(0, length), '7310569428'.slice(0, length)];
      },
    }),
  },
  check: (value, options) => {
    const length = options?.length ?? 6;
    return typeof value === 'string' && value.length === length && DIGITS.test(value)
      ? undefined
      : { length };
  },
});

export type { OtpOptions, PasswordOptions } from '@leyyo/rule-types';
