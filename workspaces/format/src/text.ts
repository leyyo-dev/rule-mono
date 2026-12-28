import { defineValidator } from '@leyyo/core';
import { byKind, checkByCall, checkFlag, failOption, samples } from '@leyyo/rule';
import { z, zodPasses as passes } from '@leyyo/rule-zod';
import validator from 'validator';
import { onText } from './text-test.ts';
import type { ByteLengthOptions, DecimalOptions, LetterOptions } from '@leyyo/rule-types';
import { FQN } from './leyyo/namespace.ts';

/** A locale the validator library knows for this check, and a text, when given. */
function checkLetters(
  rule: string,
  options: LetterOptions | undefined,
  call: (locale: string) => void,
): void {
  if (options?.locale !== undefined) {
    checkByCall(rule, 'locale', 'a locale of the validator library', () => {
      call(options.locale ?? 'en-US');
    });
  }
  if (options?.ignore !== undefined && typeof options.ignore !== 'string') {
    failOption(rule, 'ignore', 'a text');
  }
}

/** The options of the validator library for `@IsDecimal`. */
function decimalOf(options: DecimalOptions | undefined): validator.IsDecimalOptions {
  return {
    ...(options?.locale === undefined ? {} : { locale: options.locale as validator.DecimalLocale }),
    ...(options?.maxDecimals === undefined
      ? {}
      : { decimal_digits: `1,${String(options.maxDecimals)}` }),
    ...(options?.force === undefined ? {} : { force_decimal: options.force }),
  };
}

/** A count, 0 or more, when given. */
function checkCount(rule: string, value: unknown, option: string): void {
  if (value !== undefined && !(Number.isInteger(value) && (value as number) >= 0)) {
    failOption(rule, option, 'an integer, 0 or more');
  }
}

const ascii = onText((t) => validator.isAscii(t));
const multibyte = onText((t) => validator.isMultibyte(t));
const lowercase = onText((t) => validator.isLowercase(t));
const uppercase = onText((t) => validator.isUppercase(t));
const digits = onText((t) => validator.isNumeric(t, { no_symbols: true }));

/** Letters of one alphabet only (`en-US` by default), besides the characters of `ignore`. */
export const IsAlpha = defineValidator<LetterOptions | undefined>({
  fqn: FQN.of('IsAlpha'),
  validate: (options) => {
    checkLetters('leyyo.rule.IsAlpha', options, (locale) => {
      validator.isAlpha('a', locale as validator.AlphaLocale);
    });
  },
  message: 'Must contain only letters',
  properties: samples({
    string: (options: LetterOptions | undefined) =>
      ['sample', 'example'].filter((t) =>
        validator.isAlpha(t, (options?.locale ?? 'en-US') as validator.AlphaLocale),
      ),
  }),
  check: (value, options) =>
    typeof value === 'string' &&
    validator.isAlpha(
      value,
      (options?.locale ?? 'en-US') as validator.AlphaLocale,
      options?.ignore === undefined ? {} : { ignore: options.ignore },
    )
      ? undefined
      : {},
});

/** Letters of one alphabet (`en-US` by default) and digits only, besides the characters of `ignore`. */
export const IsAlphanumeric = defineValidator<LetterOptions | undefined>({
  fqn: FQN.of('IsAlphanumeric'),
  validate: (options) => {
    checkLetters('leyyo.rule.IsAlphanumeric', options, (locale) => {
      validator.isAlphanumeric('a', locale as validator.AlphanumericLocale);
    });
  },
  message: 'Must contain only letters and digits',
  properties: samples({
    string: (options: LetterOptions | undefined) =>
      ['sample1', 'example2'].filter((t) =>
        validator.isAlphanumeric(t, (options?.locale ?? 'en-US') as validator.AlphanumericLocale),
      ),
  }),
  check: (value, options) =>
    typeof value === 'string' &&
    validator.isAlphanumeric(
      value,
      (options?.locale ?? 'en-US') as validator.AlphanumericLocale,
      options?.ignore === undefined ? {} : { ignore: options.ignore },
    )
      ? undefined
      : {},
});

/** ASCII characters only (codes 0 to 127), at least one. */
export const IsAscii = defineValidator({
  fqn: FQN.of('IsAscii'),
  message: 'Must contain only ASCII characters',
  properties: {
    ...byKind({ string: () => ({ pattern: '^[\\u0000-\\u007F]+$' }) }),
    ...samples({ string: () => ['sample', 'example'] }),
  },
  check: (value) => (ascii(value) ? undefined : {}),
});

/** At least one character outside ASCII (`ç`, `€`, `日`). */
export const IsMultibyte = defineValidator({
  fqn: FQN.of('IsMultibyte'),
  message: 'Must contain a character outside ASCII',
  properties: {
    ...byKind({ string: () => ({ pattern: '[^\\u0000-\\u007F]' }) }),
    ...samples({ string: () => ['çiçek', '日本'] }),
  },
  check: (value) => (multibyte(value) ? undefined : {}),
});

/**
 * No upper-case letter: the text equals its lower-case form; digits and signs pass. To change the
 * value instead, use `@Lowercase()` of `@leyyo/rule-pipe`.
 */
export const IsLowercase = defineValidator({
  fqn: FQN.of('IsLowercase'),
  message: 'Must be in lower case',
  properties: samples({ string: () => ['sample', 'example'] }),
  check: (value) => (lowercase(value) ? undefined : {}),
});

/**
 * No lower-case letter: the text equals its upper-case form; digits and signs pass. To change the
 * value instead, use `@Uppercase()` of `@leyyo/rule-pipe`.
 */
export const IsUppercase = defineValidator({
  fqn: FQN.of('IsUppercase'),
  message: 'Must be in upper case',
  properties: samples({ string: () => ['SAMPLE', 'EXAMPLE'] }),
  check: (value) => (uppercase(value) ? undefined : {}),
});

/** The digits 0 to 9 only, at least one; no sign, no separator (`007` passes). */
export const IsDigits = defineValidator({
  fqn: FQN.of('IsDigits'),
  primitive: 'string',
  message: 'Must contain only digits',
  properties: {
    ...byKind({ string: () => ({ pattern: '^[0-9]+$' }) }),
    ...samples({ string: () => ['007', '12345'] }),
  },
  check: (value) => (digits(value) ? undefined : {}),
});

/**
 * A decimal number as text, with the separator of `locale` (`-1.5`, `+3`, `.5`); for amounts read
 * as text, where a `number` would lose digits.
 */
export const IsDecimal = defineValidator<DecimalOptions | undefined>({
  fqn: FQN.of('IsDecimal'),
  primitive: 'string',
  validate: (options) => {
    const rule = 'leyyo.rule.IsDecimal';
    checkCount(rule, options?.maxDecimals, 'maxDecimals');
    if (options?.maxDecimals === 0) {
      failOption(rule, 'maxDecimals', 'an integer, 1 or more');
    }
    checkFlag(rule, options?.force, 'force');
    if (options?.locale !== undefined) {
      checkByCall(rule, 'locale', 'a locale of the validator library', () => {
        validator.isDecimal('1', decimalOf(options));
      });
    }
  },
  message: 'Must be a decimal number',
  properties: samples({
    string: (options: DecimalOptions | undefined) =>
      ['12.5', '3.75', '12,5', '3,75'].filter((t) => validator.isDecimal(t, decimalOf(options))),
  }),
  check: (value, options) =>
    typeof value === 'string' && validator.isDecimal(value, decimalOf(options)) ? undefined : {},
});

/**
 * A text whose UTF-8 form has `min` to `max` bytes (`ç` is 2, `€` 3); for columns and protocols
 * that count bytes, where `@MaxLength` counts characters.
 */
export const IsByteLength = defineValidator<ByteLengthOptions>({
  fqn: FQN.of('IsByteLength'),
  validate: (options) => {
    const rule = 'leyyo.rule.IsByteLength';
    checkCount(rule, options.min, 'min');
    checkCount(rule, options.max, 'max');
    if (options.min === undefined && options.max === undefined) {
      failOption(rule, 'min', 'min, max or both');
    }
    if (options.min !== undefined && options.max !== undefined && options.min > options.max) {
      failOption(rule, 'min', 'not above max');
    }
  },
  message: 'Must be {{min}} to {{max}} bytes long',
  properties: samples({
    string: (options: ByteLengthOptions) => [
      'x'.repeat(Math.max(options.min ?? 0, Math.min(8, options.max ?? 8))),
    ],
  }),
  check: (value, options) =>
    typeof value === 'string' &&
    validator.isByteLength(value, {
      min: options.min ?? 0,
      ...(options.max === undefined ? {} : { max: options.max }),
    })
      ? undefined
      : { min: options.min ?? 0, max: options.max ?? '∞' },
});

/** zod's emoji: pictographs and their components, with at least one pictograph, flag letter or keycap. */
const EMOJI = z.emoji();

/**
 * A text of emoji only, one or more (`👍`, `👍🏽`, `🇹🇷`, `👨‍👩‍👧`): pictographs with their skin tones,
 * joiners and variation selectors, flags and keycaps, as zod's `emoji` takes them. A digit or `#`
 * alone is no emoji. For a reaction or a status; a text that may hold emoji needs no rule.
 * @see Unicode Technical Standard 51
 */
export const IsEmoji = defineValidator({
  fqn: FQN.of('IsEmoji'),
  primitive: 'string',
  message: 'Must be emoji only',
  properties: samples({ string: () => ['👍', '🎉'] }),
  check: (value) => (passes(EMOJI, value) ? undefined : {}),
});

export type { ByteLengthOptions, DecimalOptions, LetterOptions } from '@leyyo/rule-types';
