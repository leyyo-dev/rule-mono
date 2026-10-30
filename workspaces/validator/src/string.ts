import { defineValidator, type ErrorParams } from '@leyyo/core';
import { hasLineBreak, linesOf, wordCount } from './values.ts';

/** Options of `@BetweenLength`; both ends belong to the range. */
export interface LengthRange {
  readonly min: number;
  readonly max: number;
}

/** Options of `@CharAt` and `@NotCharAt`. */
export interface CharAtOptions {
  /** One character. */
  readonly char: string;
  /** Its index, from 0. */
  readonly index: number;
}

/** Which ends of a text `@IsTrimmed` checks; `both` by default. */
export type TrimSide = 'start' | 'end' | 'both';

/** Checks a text; any other value fails. */
function text(test: (value: string) => boolean, params: ErrorParams = {}) {
  return (value: unknown): ErrorParams | undefined =>
    typeof value === 'string' && test(value) ? undefined : params;
}

/**
 * The regular expression of a pattern given as text or as a `RegExp`; the `g` and `y` flags are
 * dropped, since they make `test` remember where it stopped.
 */
function regExpOf(pattern: string | RegExp): RegExp {
  return typeof pattern === 'string'
    ? new RegExp(pattern)
    : new RegExp(pattern.source, pattern.flags.replaceAll(/[gy]/g, ''));
}

/** A text of at least `min` characters (UTF-16 code units, as `length` counts them). */
export const MinLength = defineValidator<number>({
  fqn: 'leyyo.rule.MinLength',
  message: 'Must be at least {{min}} characters',
  check: (value, min) => text((v) => v.length >= min, { min })(value),
});

/** A text of at most `max` characters. */
export const MaxLength = defineValidator<number>({
  fqn: 'leyyo.rule.MaxLength',
  message: 'Must be at most {{max}} characters',
  check: (value, max) => text((v) => v.length <= max, { max })(value),
});

/** A text of `min` to `max` characters, both included. */
export const BetweenLength = defineValidator<LengthRange>({
  fqn: 'leyyo.rule.BetweenLength',
  message: 'Must be {{min}} to {{max}} characters',
  check: (value, range) =>
    text((v) => v.length >= range.min && v.length <= range.max, { ...range })(value),
});

/** A text the pattern matches somewhere (anchor it with `^...$` to match the whole text). */
export const Matches = defineValidator<string | RegExp>({
  fqn: 'leyyo.rule.Matches',
  message: 'Must match {{pattern}}',
  check: (value, pattern) =>
    text((v) => regExpOf(pattern).test(v), { pattern: String(pattern) })(value),
});

/** A text the pattern matches nowhere. */
export const NotMatch = defineValidator<string | RegExp>({
  fqn: 'leyyo.rule.NotMatch',
  message: 'Must not match {{pattern}}',
  check: (value, pattern) =>
    text((v) => !regExpOf(pattern).test(v), { pattern: String(pattern) })(value),
});

/** A text that starts with `prefix`. */
export const StartsWith = defineValidator<string>({
  fqn: 'leyyo.rule.StartsWith',
  message: 'Must start with {{prefix}}',
  check: (value, prefix) => text((v) => v.startsWith(prefix), { prefix })(value),
});

/** A text that does not start with `prefix`. */
export const NotStartWith = defineValidator<string>({
  fqn: 'leyyo.rule.NotStartWith',
  message: 'Must not start with {{prefix}}',
  check: (value, prefix) => text((v) => !v.startsWith(prefix), { prefix })(value),
});

/** A text that ends with `suffix`. */
export const EndsWith = defineValidator<string>({
  fqn: 'leyyo.rule.EndsWith',
  message: 'Must end with {{suffix}}',
  check: (value, suffix) => text((v) => v.endsWith(suffix), { suffix })(value),
});

/** A text that does not end with `suffix`. */
export const NotEndWith = defineValidator<string>({
  fqn: 'leyyo.rule.NotEndWith',
  message: 'Must not end with {{suffix}}',
  check: (value, suffix) => text((v) => !v.endsWith(suffix), { suffix })(value),
});

/** A text that contains `part`. */
export const Contains = defineValidator<string>({
  fqn: 'leyyo.rule.Contains',
  message: 'Must contain {{part}}',
  check: (value, part) => text((v) => v.includes(part), { part })(value),
});

/** A text that does not contain `part`. */
export const NotContain = defineValidator<string>({
  fqn: 'leyyo.rule.NotContain',
  message: 'Must not contain {{part}}',
  check: (value, part) => text((v) => !v.includes(part), { part })(value),
});

/** A text with `char` at `index`. */
export const CharAt = defineValidator<CharAtOptions>({
  fqn: 'leyyo.rule.CharAt',
  message: 'Must have {{char}} at {{index}}',
  check: (value, o) => text((v) => v.charAt(o.index) === o.char, { ...o })(value),
});

/** A text without `char` at `index` (a shorter text has nothing there and passes). */
export const NotCharAt = defineValidator<CharAtOptions>({
  fqn: 'leyyo.rule.NotCharAt',
  message: 'Must not have {{char}} at {{index}}',
  check: (value, o) => text((v) => v.charAt(o.index) !== o.char, { ...o })(value),
});

/** A text without white space at its start, its end or both (the default). */
export const IsTrimmed = defineValidator<TrimSide | undefined>({
  fqn: 'leyyo.rule.IsTrimmed',
  message: 'Must have no white space at the {{side}}',
  check: (value, side = 'both') =>
    text(
      (v) =>
        side === 'start'
          ? v.trimStart() === v
          : side === 'end'
            ? v.trimEnd() === v
            : v.trim() === v,
      { side },
    )(value),
});

/** A text without line breaks (`\n`, `\r\n` or `\r`). */
export const SingleLine = defineValidator({
  fqn: 'leyyo.rule.SingleLine',
  message: 'Must be a single line',
  check: text((v) => !hasLineBreak(v)),
});

/** A text with at least one line break. */
export const Multiline = defineValidator({
  fqn: 'leyyo.rule.Multiline',
  message: 'Must have more than one line',
  check: text(hasLineBreak),
});

/** A text without tabs. */
export const NoTabs = defineValidator({
  fqn: 'leyyo.rule.NoTabs',
  message: 'Must not contain tabs',
  check: text((v) => !v.includes('\t')),
});

/** A text without white space of any kind (spaces, tabs, line breaks, ...). */
export const NoWhitespace = defineValidator({
  fqn: 'leyyo.rule.NoWhitespace',
  message: 'Must not contain white space',
  check: text((v) => !/\s/u.test(v)),
});

/** A text of several lines none of which is empty or only white space. */
export const NoEmptyLines = defineValidator({
  fqn: 'leyyo.rule.NoEmptyLines',
  message: 'Must not contain empty lines',
  check: text((v) => !hasLineBreak(v) || linesOf(v).every((line) => line.trim() !== '')),
});

/** A text of at least `min` lines. */
export const MinLines = defineValidator<number>({
  fqn: 'leyyo.rule.MinLines',
  message: 'Must have at least {{min}} lines',
  check: (value, min) => text((v) => linesOf(v).length >= min, { min })(value),
});

/** A text of at most `max` lines. */
export const MaxLines = defineValidator<number>({
  fqn: 'leyyo.rule.MaxLines',
  message: 'Must have at most {{max}} lines',
  check: (value, max) => text((v) => linesOf(v).length <= max, { max })(value),
});

/** A text of at least `min` words (runs of characters between white space). */
export const MinWords = defineValidator<number>({
  fqn: 'leyyo.rule.MinWords',
  message: 'Must have at least {{min}} words',
  check: (value, min) => text((v) => wordCount(v) >= min, { min })(value),
});

/** A text of at most `max` words. */
export const MaxWords = defineValidator<number>({
  fqn: 'leyyo.rule.MaxWords',
  message: 'Must have at most {{max}} words',
  check: (value, max) => text((v) => wordCount(v) <= max, { max })(value),
});
