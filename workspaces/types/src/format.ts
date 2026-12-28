import type { format, formatOptions } from './symbols.ts';

/**
 * A branded format: a value of primitive `P` (a `string` by default) that its validator checked
 * and its canonical pipe normalized. The brand is the validator's FQN, so an unchecked `P` or a
 * value of another format does not fit, while the value is still usable as a `P` everywhere.
 * `O` is the validator's options, written as a type argument (`Iban<{ countries: ['TR'] }>`) and
 * read into the rule's options by `leyyo extract`.
 *
 * Only a format with a canonical form is branded; one that only constrains a value is a
 * {@link Constrained} type.
 * @example
 * type TaxNumber = Format<'velo.IsTaxNumber'>;
 */
export type Format<F extends string, O = undefined, P = string> = P & {
  readonly [format]: F;
  readonly [formatOptions]?: O;
};

/**
 * A format that only constrains a value of primitive `P` and never changes it (`PlainText`,
 * `Integer`): its brand is optional, so a plain `P` fits, while `leyyo extract` still reads the
 * validator's FQN `F` and the options `O` from it.
 */
export type Constrained<F extends string, O = undefined, P = string> = P & {
  readonly [format]?: F;
  readonly [formatOptions]?: O;
};
