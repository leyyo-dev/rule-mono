import { definePipe } from '@leyyo/core';
import validator from 'validator';
import { checkFlag } from './options.ts';

/** Options of `@StripLow`. */
export interface StripLowOptions {
  /** Whether the line breaks `\n` and `\r` stay; `false` by default. */
  readonly keepNewLines?: boolean;
}

/** Changes a text; any other value stays as it is. */
function text(change: (value: string) => string) {
  return (value: unknown): unknown => (typeof value === 'string' ? change(value) : value);
}

/**
 * Replaces `<`, `>`, `&`, `'`, `"`, `/`, `\` and `` ` `` with HTML entities, for text that is put
 * into HTML as it is. Not idempotent: `&amp;` becomes `&amp;amp;`, so a value is escaped once.
 */
export const Escape = definePipe({
  fqn: 'leyyo.rule.Escape',
  mode: 'beforeValidate',
  transform: text((v) => validator.escape(v)),
});

/** Turns the HTML entities `@Escape` writes back into their characters; not idempotent either. */
export const Unescape = definePipe({
  fqn: 'leyyo.rule.Unescape',
  mode: 'beforeValidate',
  transform: text((v) => validator.unescape(v)),
});

/**
 * Removes the control characters (codes 0 to 31 and 127), with the line breaks unless
 * `keepNewLines` (`\n`, `\r` stay).
 */
export const StripLow = definePipe<StripLowOptions | undefined>({
  fqn: 'leyyo.rule.StripLow',
  validate: (options) => {
    checkFlag('leyyo.rule.StripLow', options?.keepNewLines, 'keepNewLines');
  },
  mode: 'beforeValidate',
  transform: (value, options) =>
    text((v) => validator.stripLow(v, options?.keepNewLines === true))(value),
});
