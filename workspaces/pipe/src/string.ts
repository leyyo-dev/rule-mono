import { definePipe, languageTags } from '@leyyo/core';
import { checkCount, checkText, failOption, TrimSideItems, type TrimSide } from '@leyyo/rule';
import type {
  ExtractOptions,
  PadOptions,
  ReplaceOptions,
  SubstringOptions,
} from '@leyyo/rule-types';
import { FQN } from './leyyo/namespace.ts';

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

/**
 * The modes of the text pipes: on input after the cast (the default), or, where a use says so,
 * on the copy that is sent: `@Lowercase(undefined, { mode: 'response' })`.
 */
const TEXT_MODES = ['beforeValidate', 'response'] as const;

/** Removes white space from the start, the end or both (the default) of a text. */
export const Trim = definePipe<TrimSide | undefined>({
  fqn: FQN.of('Trim'),
  validate: (side) => {
    if (side !== undefined && !(TrimSideItems as readonly unknown[]).includes(side)) {
      failOption('leyyo.rule.Trim', 'value', `one of ${TrimSideItems.join(', ')}`);
    }
  },
  modes: TEXT_MODES,
  transform: (value, side = 'both') =>
    text((v) => (side === 'start' ? v.trimStart() : side === 'end' ? v.trimEnd() : v.trim()))(
      value,
    ),
});

/**
 * A locale, when given, is a BCP 47 language tag.
 * @see BCP 47
 */
function checkLocale(rule: string, locale: unknown): void {
  if (locale === undefined) {
    return;
  }
  const isValid =
    typeof locale === 'string' && locale !== '' && languageTags.canonical(locale) !== undefined;
  if (!isValid) {
    failOption(rule, 'value', "a BCP 47 language tag, e.g. 'tr'");
  }
}

/** Turns a text to lower case, in a locale when given (`'tr'`: `I` → `ı`). */
export const Lowercase = definePipe<string | undefined>({
  fqn: FQN.of('Lowercase'),
  validate: (locale) => {
    checkLocale('leyyo.rule.Lowercase', locale);
  },
  modes: TEXT_MODES,
  transform: (value, locale) =>
    text((v) => (locale === undefined ? v.toLowerCase() : v.toLocaleLowerCase(locale)))(value),
});

/** Turns a text to upper case, in a locale when given (`'tr'`: `i` → `İ`). */
export const Uppercase = definePipe<string | undefined>({
  fqn: FQN.of('Uppercase'),
  validate: (locale) => {
    checkLocale('leyyo.rule.Uppercase', locale);
  },
  modes: TEXT_MODES,
  transform: (value, locale) =>
    text((v) => (locale === undefined ? v.toUpperCase() : v.toLocaleUpperCase(locale)))(value),
});

/** Replaces every occurrence of a text. */
export const Replace = definePipe<ReplaceOptions>({
  fqn: FQN.of('Replace'),
  validate: (options) => {
    checkText('leyyo.rule.Replace', options.search, 'search');
  },
  modes: TEXT_MODES,
  transform: (value, o) => text((v) => v.replaceAll(o.search, o.replacement ?? ''))(value),
});

/** Keeps the text between `start` and `end`; a text without them stays as it is. */
export const Extract = definePipe<ExtractOptions>({
  fqn: FQN.of('Extract'),
  validate: (options) => {
    checkText('leyyo.rule.Extract', options.start, 'start');
    checkText('leyyo.rule.Extract', options.end, 'end');
  },
  modes: TEXT_MODES,
  transform: (value, o) =>
    text((v) => {
      const from = v.indexOf(o.start);
      const to = from < 0 ? -1 : v.indexOf(o.end, from + o.start.length);
      return to < 0 ? v : v.slice(from + o.start.length, to);
    })(value),
});

/** Keeps part of a text, as `substring` does. */
export const Substring = definePipe<SubstringOptions>({
  fqn: FQN.of('Substring'),
  validate: (options) => {
    checkSubstring('leyyo.rule.Substring', options);
  },
  modes: TEXT_MODES,
  transform: (value, o) => text((v) => v.substring(o.start, o.end))(value),
});

/** Cuts a text to at most `max` characters instead of refusing it. */
export const CropLength = definePipe<number>({
  fqn: FQN.of('CropLength'),
  validate: (length) => {
    checkCount('leyyo.rule.CropLength', length);
  },
  modes: TEXT_MODES,
  transform: (value, max) => text((v) => v.slice(0, max))(value),
});

/** Fills a text at its start up to a length. */
export const PadStart = definePipe<PadOptions>({
  fqn: FQN.of('PadStart'),
  validate: (options) => {
    checkPad('leyyo.rule.PadStart', options);
  },
  modes: TEXT_MODES,
  transform: (value, o) => text((v) => v.padStart(o.length, o.fill ?? ' '))(value),
});

/** Fills a text at its end up to a length. */
export const PadEnd = definePipe<PadOptions>({
  fqn: FQN.of('PadEnd'),
  validate: (options) => {
    checkPad('leyyo.rule.PadEnd', options);
  },
  modes: TEXT_MODES,
  transform: (value, o) => text((v) => v.padEnd(o.length, o.fill ?? ' '))(value),
});

/** Puts `prefix` in front of a text that does not start with it. */
export const AppendStart = definePipe<string>({
  fqn: FQN.of('AppendStart'),
  validate: (text) => {
    checkText('leyyo.rule.AppendStart', text);
  },
  modes: TEXT_MODES,
  transform: (value, prefix) => text((v) => (v.startsWith(prefix) ? v : prefix + v))(value),
});

/** Puts `suffix` at the end of a text that does not end with it. */
export const AppendEnd = definePipe<string>({
  fqn: FQN.of('AppendEnd'),
  validate: (text) => {
    checkText('leyyo.rule.AppendEnd', text);
  },
  modes: TEXT_MODES,
  transform: (value, suffix) => text((v) => (v.endsWith(suffix) ? v : v + suffix))(value),
});

/** Replaces every tab with `replacement`, a space by default. */
export const RemoveTabs = definePipe<string | undefined>({
  fqn: FQN.of('RemoveTabs'),
  modes: TEXT_MODES,
  transform: (value, replacement = ' ') => text((v) => v.replaceAll('\t', replacement))(value),
});

/**
 * Drops the lines that are empty or only white space and joins the rest with `separator`, `\n`
 * by default; every kind of line break counts.
 */
export const StripEmptyLines = definePipe<string | undefined>({
  fqn: FQN.of('StripEmptyLines'),
  modes: TEXT_MODES,
  transform: (value, separator = '\n') =>
    text((v) =>
      v
        .split(/\r\n|\r|\n/)
        .filter((line) => line.trim() !== '')
        .join(separator),
    )(value),
});

export type {
  ExtractOptions,
  PadOptions,
  ReplaceOptions,
  SubstringOptions,
} from '@leyyo/rule-types';
