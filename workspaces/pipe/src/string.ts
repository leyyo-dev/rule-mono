import { definePipe } from '@leyyo/core';
import { checkCount, checkText, failOption } from './options.ts';

/**
 * The sides `@Trim` takes. The same values as `TrimSide` of `@leyyo/rule-validator`, which
 * registers them as a literal; the two packages do not depend on each other.
 */
const TRIM_SIDES = ['start', 'end', 'both'] as const;

/** Which ends of a text `@Trim` trims; `both` by default. */
export type TrimSide = (typeof TRIM_SIDES)[number];

/** Options of `@Replace`. */
export interface ReplaceOptions {
  /** The text to find; every occurrence is replaced. */
  readonly search: string;
  /** What comes instead; nothing by default. */
  readonly replacement?: string;
}

/** Options of `@Extract`: the text between the first `start` and the next `end`. */
export interface ExtractOptions {
  readonly start: string;
  readonly end: string;
}

/** Options of `@Substring`, as `String.prototype.substring` takes them. */
export interface SubstringOptions {
  readonly start: number;
  /** Not included; the end of the text by default. */
  readonly end?: number;
}

/** Options of `@PadStart` and `@PadEnd`. */
export interface PadOptions {
  /** The length to fill up to. */
  readonly length: number;
  /** What fills it; a space by default. */
  readonly fill?: string;
}

/** Changes a text; any other value stays as it is. */
function text(change: (value: string) => string) {
  return (value: unknown): unknown => (typeof value === 'string' ? change(value) : value);
}

/** A start and an optional end, as counts; the end not below the start. */
function checkSubstring(rule: string, options: SubstringOptions): void {
  checkCount(rule, options.start, 'start');
  if (options.end !== undefined) {
    checkCount(rule, options.end, 'end');
    if (options.end < options.start) {
      failOption(rule, 'end', 'not below start');
    }
  }
}

/** A length as a count and, when given, a fill of at least one character. */
function checkPad(rule: string, options: PadOptions): void {
  checkCount(rule, options.length, 'length');
  if (options.fill !== undefined) {
    checkText(rule, options.fill, 'fill');
  }
}

/** Removes white space from the start, the end or both (the default) of a text. */
export const Trim = definePipe<TrimSide | undefined>({
  fqn: 'leyyo.rule.Trim',
  validate: (side) => {
    if (side !== undefined && !(TRIM_SIDES as readonly unknown[]).includes(side)) {
      failOption('leyyo.rule.Trim', 'value', `one of ${TRIM_SIDES.join(', ')}`);
    }
  },
  mode: 'beforeValidate',
  transform: (value, side = 'both') =>
    text((v) => (side === 'start' ? v.trimStart() : side === 'end' ? v.trimEnd() : v.trim()))(
      value,
    ),
});

/** A locale, when given, is a BCP 47 language tag. */
function checkLocale(rule: string, locale: unknown): void {
  if (locale === undefined) {
    return;
  }
  let isValid = typeof locale === 'string' && locale !== '';
  if (isValid) {
    try {
      Intl.getCanonicalLocales(locale as string);
    } catch {
      isValid = false;
    }
  }
  if (!isValid) {
    failOption(rule, 'value', "a BCP 47 language tag, e.g. 'tr'");
  }
}

/** Turns a text to lower case, in a locale when given (`'tr'`: `I` → `ı`). */
export const Lowercase = definePipe<string | undefined>({
  fqn: 'leyyo.rule.Lowercase',
  validate: (locale) => {
    checkLocale('leyyo.rule.Lowercase', locale);
  },
  mode: 'beforeValidate',
  transform: (value, locale) =>
    text((v) => (locale === undefined ? v.toLowerCase() : v.toLocaleLowerCase(locale)))(value),
});

/** Turns a text to upper case, in a locale when given (`'tr'`: `i` → `İ`). */
export const Uppercase = definePipe<string | undefined>({
  fqn: 'leyyo.rule.Uppercase',
  validate: (locale) => {
    checkLocale('leyyo.rule.Uppercase', locale);
  },
  mode: 'beforeValidate',
  transform: (value, locale) =>
    text((v) => (locale === undefined ? v.toUpperCase() : v.toLocaleUpperCase(locale)))(value),
});

/** Replaces every occurrence of a text. */
export const Replace = definePipe<ReplaceOptions>({
  fqn: 'leyyo.rule.Replace',
  validate: (options) => {
    checkText('leyyo.rule.Replace', options.search, 'search');
  },
  mode: 'beforeValidate',
  transform: (value, o) => text((v) => v.replaceAll(o.search, o.replacement ?? ''))(value),
});

/** Keeps the text between `start` and `end`; a text without them stays as it is. */
export const Extract = definePipe<ExtractOptions>({
  fqn: 'leyyo.rule.Extract',
  validate: (options) => {
    checkText('leyyo.rule.Extract', options.start, 'start');
    checkText('leyyo.rule.Extract', options.end, 'end');
  },
  mode: 'beforeValidate',
  transform: (value, o) =>
    text((v) => {
      const from = v.indexOf(o.start);
      const to = from < 0 ? -1 : v.indexOf(o.end, from + o.start.length);
      return to < 0 ? v : v.slice(from + o.start.length, to);
    })(value),
});

/** Keeps part of a text, as `substring` does. */
export const Substring = definePipe<SubstringOptions>({
  fqn: 'leyyo.rule.Substring',
  validate: (options) => {
    checkSubstring('leyyo.rule.Substring', options);
  },
  mode: 'beforeValidate',
  transform: (value, o) => text((v) => v.substring(o.start, o.end))(value),
});

/** Cuts a text to at most `max` characters instead of refusing it. */
export const CropLength = definePipe<number>({
  fqn: 'leyyo.rule.CropLength',
  validate: (length) => {
    checkCount('leyyo.rule.CropLength', length);
  },
  mode: 'beforeValidate',
  transform: (value, max) => text((v) => v.slice(0, max))(value),
});

/** Fills a text at its start up to a length. */
export const PadStart = definePipe<PadOptions>({
  fqn: 'leyyo.rule.PadStart',
  validate: (options) => {
    checkPad('leyyo.rule.PadStart', options);
  },
  mode: 'beforeValidate',
  transform: (value, o) => text((v) => v.padStart(o.length, o.fill ?? ' '))(value),
});

/** Fills a text at its end up to a length. */
export const PadEnd = definePipe<PadOptions>({
  fqn: 'leyyo.rule.PadEnd',
  validate: (options) => {
    checkPad('leyyo.rule.PadEnd', options);
  },
  mode: 'beforeValidate',
  transform: (value, o) => text((v) => v.padEnd(o.length, o.fill ?? ' '))(value),
});

/** Puts `prefix` in front of a text that does not start with it. */
export const AppendStart = definePipe<string>({
  fqn: 'leyyo.rule.AppendStart',
  validate: (text) => {
    checkText('leyyo.rule.AppendStart', text);
  },
  mode: 'beforeValidate',
  transform: (value, prefix) => text((v) => (v.startsWith(prefix) ? v : prefix + v))(value),
});

/** Puts `suffix` at the end of a text that does not end with it. */
export const AppendEnd = definePipe<string>({
  fqn: 'leyyo.rule.AppendEnd',
  validate: (text) => {
    checkText('leyyo.rule.AppendEnd', text);
  },
  mode: 'beforeValidate',
  transform: (value, suffix) => text((v) => (v.endsWith(suffix) ? v : v + suffix))(value),
});

/** Replaces every tab with `replacement`, a space by default. */
export const RemoveTabs = definePipe<string | undefined>({
  fqn: 'leyyo.rule.RemoveTabs',
  mode: 'beforeValidate',
  transform: (value, replacement = ' ') => text((v) => v.replaceAll('\t', replacement))(value),
});

/**
 * Drops the lines that are empty or only white space and joins the rest with `separator`, `\n`
 * by default; every kind of line break counts.
 */
export const StripEmptyLines = definePipe<string | undefined>({
  fqn: 'leyyo.rule.StripEmptyLines',
  mode: 'beforeValidate',
  transform: (value, separator = '\n') =>
    text((v) =>
      v
        .split(/\r\n|\r|\n/)
        .filter((line) => line.trim() !== '')
        .join(separator),
    )(value),
});
