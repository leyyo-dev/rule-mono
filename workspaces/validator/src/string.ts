import { defineValidator, type ErrorParams } from '@leyyo/core';
import { z, zodTest } from '@leyyo/rule-zod';
import {
  byKind,
  checkCount,
  checkCountRange,
  checkPattern,
  checkText,
  failOption,
  TrimSideItems,
  type SchemaPart,
  type TrimSide,
} from '@leyyo/rule';
import { escapePattern, sourceOf } from './json-schema.ts';
import { hasLineBreak, linesOf, wordCount } from './values.ts';
import type { CharAtOptions, CheckedPattern, LengthRange } from '@leyyo/rule-types';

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

/** What `@Matches` and `@NotMatch` take: a pattern, or one the developer measured. */
type PatternOption = string | RegExp | CheckedPattern;

/** The pattern of an option of `@Matches` or `@NotMatch`. */
function givenPattern(option: PatternOption): string | RegExp {
  return typeof option === 'string' || option instanceof RegExp ? option : option.pattern;
}

/** Checks the option of `@Matches` or `@NotMatch`; a measured pattern needs its reason. */
function checkPatternOption(rule: string, option: unknown): void {
  if (typeof option !== 'object' || option === null || option instanceof RegExp) {
    checkPattern(rule, option);
    return;
  }
  const { pattern, checked } = option as Partial<CheckedPattern>;
  if (typeof checked?.reason !== 'string' || checked.reason.trim() === '') {
    failOption(rule, 'checked.reason', 'a text that says how the pattern was measured');
  }
  checkPattern(rule, pattern, { isChecked: true });
}

/** One character (one UTF-16 code unit, as `charAt` gives it) and its index. */
function checkCharAt(rule: string, options: CharAtOptions): void {
  if (typeof options.char !== 'string' || options.char.length !== 1) {
    failOption(rule, 'char', 'one character');
  }
  checkCount(rule, options.index, 'index');
}

/** `{ pattern }`, when the pattern can be written. */
function patternOf(source: string | undefined): SchemaPart | undefined {
  return source === undefined ? undefined : { pattern: source };
}

/** `{ not: { pattern } }`, when the pattern can be written. */
function notPattern(source: string | undefined): SchemaPart | undefined {
  return source === undefined ? undefined : { not: { pattern: source } };
}

/** The pattern of a text with `char` at `index`. */
function charAtPattern(options: CharAtOptions): string {
  return `^[\\s\\S]{${String(options.index)}}${escapePattern(options.char)}`;
}

/** The patterns of `@IsTrimmed`; an empty text is trimmed. */
const TRIMMED: Readonly<Record<TrimSide, string>> = {
  start: '^(?!\\s)',
  end: '(?<!\\s)$',
  both: '^(?!\\s)(?![\\s\\S]*\\s$)',
};

const longEnough = zodTest((min: number) => z.string().min(min));
const shortEnough = zodTest((max: number) => z.string().max(max));
const lengthBetween = zodTest((range: LengthRange) => z.string().min(range.min).max(range.max));
const matching = zodTest((pattern: string | RegExp) => z.string().regex(regExpOf(pattern)));
const startingWith = zodTest((prefix: string) => z.string().startsWith(prefix));
const endingWith = zodTest((suffix: string) => z.string().endsWith(suffix));
const containing = zodTest((part: string) => z.string().includes(part));

/** A text of at least `min` characters (UTF-16 code units, as `length` counts them). */
export const MinLength = defineValidator<number>({
  fqn: 'leyyo.rule.MinLength',
  validate: (count) => {
    checkCount('leyyo.rule.MinLength', count);
  },
  message: 'Must be at least {{min}} characters',
  properties: byKind({ string: (min: number) => ({ minLength: min }) }),
  check: (value, min) => (longEnough(value, min) ? undefined : { min }),
});

/** A text of at most `max` characters. */
export const MaxLength = defineValidator<number>({
  fqn: 'leyyo.rule.MaxLength',
  validate: (count) => {
    checkCount('leyyo.rule.MaxLength', count);
  },
  message: 'Must be at most {{max}} characters',
  properties: byKind({ string: (max: number) => ({ maxLength: max }) }),
  check: (value, max) => (shortEnough(value, max) ? undefined : { max }),
});

/** A text of `min` to `max` characters, both included. */
export const BetweenLength = defineValidator<LengthRange>({
  fqn: 'leyyo.rule.BetweenLength',
  validate: (range) => {
    checkCountRange('leyyo.rule.BetweenLength', range.min, range.max);
  },
  message: 'Must be {{min}} to {{max}} characters',
  properties: byKind({
    string: (range: LengthRange) => ({ minLength: range.min, maxLength: range.max }),
  }),
  check: (value, range) => (lengthBetween(value, range) ? undefined : { ...range }),
});

/** A text the pattern matches somewhere (anchor it with `^...$` to match the whole text). */
export const Matches = defineValidator<string | RegExp | CheckedPattern>({
  fqn: 'leyyo.rule.Matches',
  validate: (pattern) => {
    checkPatternOption('leyyo.rule.Matches', pattern);
  },
  message: 'Must match {{pattern}}',
  properties: byKind({
    string: (option: PatternOption) => patternOf(sourceOf(givenPattern(option))),
  }),
  check: (value, option) => {
    const pattern = givenPattern(option);
    return matching(value, pattern) ? undefined : { pattern: String(pattern) };
  },
});

/** A text the pattern matches nowhere. */
export const NotMatch = defineValidator<string | RegExp | CheckedPattern>({
  fqn: 'leyyo.rule.NotMatch',
  validate: (pattern) => {
    checkPatternOption('leyyo.rule.NotMatch', pattern);
  },
  message: 'Must not match {{pattern}}',
  properties: byKind({
    string: (option: PatternOption) => notPattern(sourceOf(givenPattern(option))),
  }),
  check: (value, option) => {
    const pattern = givenPattern(option);
    return text((v) => !regExpOf(pattern).test(v), { pattern: String(pattern) })(value);
  },
});

/** A text that starts with `prefix`. */
export const StartsWith = defineValidator<string>({
  fqn: 'leyyo.rule.StartsWith',
  validate: (text) => {
    checkText('leyyo.rule.StartsWith', text);
  },
  message: 'Must start with {{prefix}}',
  properties: byKind({ string: (prefix: string) => ({ pattern: `^${escapePattern(prefix)}` }) }),
  check: (value, prefix) => (startingWith(value, prefix) ? undefined : { prefix }),
});

/** A text that does not start with `prefix`. */
export const NotStartWith = defineValidator<string>({
  fqn: 'leyyo.rule.NotStartWith',
  validate: (text) => {
    checkText('leyyo.rule.NotStartWith', text);
  },
  message: 'Must not start with {{prefix}}',
  properties: byKind({ string: (prefix: string) => notPattern(`^${escapePattern(prefix)}`) }),
  check: (value, prefix) => text((v) => !v.startsWith(prefix), { prefix })(value),
});

/** A text that ends with `suffix`. */
export const EndsWith = defineValidator<string>({
  fqn: 'leyyo.rule.EndsWith',
  validate: (text) => {
    checkText('leyyo.rule.EndsWith', text);
  },
  message: 'Must end with {{suffix}}',
  properties: byKind({ string: (suffix: string) => ({ pattern: `${escapePattern(suffix)}$` }) }),
  check: (value, suffix) => (endingWith(value, suffix) ? undefined : { suffix }),
});

/** A text that does not end with `suffix`. */
export const NotEndWith = defineValidator<string>({
  fqn: 'leyyo.rule.NotEndWith',
  validate: (text) => {
    checkText('leyyo.rule.NotEndWith', text);
  },
  message: 'Must not end with {{suffix}}',
  properties: byKind({ string: (suffix: string) => notPattern(`${escapePattern(suffix)}$`) }),
  check: (value, suffix) => text((v) => !v.endsWith(suffix), { suffix })(value),
});

/** A text that contains `part`. */
export const Contains = defineValidator<string>({
  fqn: 'leyyo.rule.Contains',
  validate: (text) => {
    checkText('leyyo.rule.Contains', text);
  },
  message: 'Must contain {{part}}',
  properties: byKind({ string: (part: string) => ({ pattern: escapePattern(part) }) }),
  check: (value, part) => (containing(value, part) ? undefined : { part }),
});

/** A text that does not contain `part`. */
export const NotContain = defineValidator<string>({
  fqn: 'leyyo.rule.NotContain',
  validate: (text) => {
    checkText('leyyo.rule.NotContain', text);
  },
  message: 'Must not contain {{part}}',
  properties: byKind({ string: (part: string) => notPattern(escapePattern(part)) }),
  check: (value, part) => text((v) => !v.includes(part), { part })(value),
});

/** A text with `char` at `index`. */
export const CharAt = defineValidator<CharAtOptions>({
  fqn: 'leyyo.rule.CharAt',
  validate: (options) => {
    checkCharAt('leyyo.rule.CharAt', options);
  },
  message: 'Must have {{char}} at {{index}}',
  properties: byKind({ string: (o: CharAtOptions) => ({ pattern: charAtPattern(o) }) }),
  check: (value, o) => text((v) => v.charAt(o.index) === o.char, { ...o })(value),
});

/** A text without `char` at `index` (a shorter text has nothing there and passes). */
export const NotCharAt = defineValidator<CharAtOptions>({
  fqn: 'leyyo.rule.NotCharAt',
  validate: (options) => {
    checkCharAt('leyyo.rule.NotCharAt', options);
  },
  message: 'Must not have {{char}} at {{index}}',
  properties: byKind({ string: (o: CharAtOptions) => notPattern(charAtPattern(o)) }),
  check: (value, o) => text((v) => v.charAt(o.index) !== o.char, { ...o })(value),
});

/** A text without white space at its start, its end or both (the default). */
export const IsTrimmed = defineValidator<TrimSide | undefined>({
  fqn: 'leyyo.rule.IsTrimmed',
  validate: (side) => {
    if (side !== undefined && !(TrimSideItems as readonly unknown[]).includes(side)) {
      failOption('leyyo.rule.IsTrimmed', 'value', `one of ${TrimSideItems.join(', ')}`);
    }
  },
  message: 'Must have no white space at the start or the end',
  // A text per side, so the default `both` never reads "at the both" (rule-16).
  variants: {
    start: 'Must have no white space at the start',
    end: 'Must have no white space at the end',
  },
  properties: byKind({
    string: (side: TrimSide | undefined) => ({ pattern: TRIMMED[side ?? 'both'] }),
  }),
  check: (value, side = 'both') =>
    text(
      (v) =>
        side === 'start'
          ? v.trimStart() === v
          : side === 'end'
            ? v.trimEnd() === v
            : v.trim() === v,
      side === 'both' ? { side } : { side, $variant: side },
    )(value),
});

/** A text without line breaks (`\n`, `\r\n` or `\r`). */
export const SingleLine = defineValidator({
  fqn: 'leyyo.rule.SingleLine',
  message: 'Must be a single line',
  properties: byKind({ string: () => ({ pattern: '^[^\\n\\r]*$' }) }),
  check: text((v) => !hasLineBreak(v)),
});

/** A text with at least one line break. */
export const Multiline = defineValidator({
  fqn: 'leyyo.rule.Multiline',
  message: 'Must have more than one line',
  properties: byKind({ string: () => ({ pattern: '[\\n\\r]' }) }),
  check: text(hasLineBreak),
});

/** A text without tabs. */
export const NoTabs = defineValidator({
  fqn: 'leyyo.rule.NoTabs',
  message: 'Must not contain tabs',
  properties: byKind({ string: () => ({ pattern: '^[^\\t]*$' }) }),
  check: text((v) => !v.includes('\t')),
});

/** A text without white space of any kind (spaces, tabs, line breaks, ...). */
export const NoWhitespace = defineValidator({
  fqn: 'leyyo.rule.NoWhitespace',
  message: 'Must not contain white space',
  properties: byKind({ string: () => ({ pattern: '^\\S*$' }) }),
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
  validate: (count) => {
    checkCount('leyyo.rule.MinLines', count);
  },
  message: 'Must have at least {{min}} lines',
  check: (value, min) => text((v) => linesOf(v).length >= min, { min })(value),
});

/** A text of at most `max` lines. */
export const MaxLines = defineValidator<number>({
  fqn: 'leyyo.rule.MaxLines',
  validate: (count) => {
    checkCount('leyyo.rule.MaxLines', count);
  },
  message: 'Must have at most {{max}} lines',
  check: (value, max) => text((v) => linesOf(v).length <= max, { max })(value),
});

/** A text of at least `min` words (runs of characters between white space). */
export const MinWords = defineValidator<number>({
  fqn: 'leyyo.rule.MinWords',
  validate: (count) => {
    checkCount('leyyo.rule.MinWords', count);
  },
  message: 'Must have at least {{min}} words',
  check: (value, min) => text((v) => wordCount(v) >= min, { min })(value),
});

/** A text of at most `max` words. */
export const MaxWords = defineValidator<number>({
  fqn: 'leyyo.rule.MaxWords',
  validate: (count) => {
    checkCount('leyyo.rule.MaxWords', count);
  },
  message: 'Must have at most {{max}} words',
  check: (value, max) => text((v) => wordCount(v) <= max, { max })(value),
});

export type { CharAtOptions, CheckedPattern, LengthRange } from '@leyyo/rule-types';
