// The types of the package with no runtime code: the format types and the rule tags of Turkey.
// `-types` packages and front ends import `@leyyo/rule-tr/types`, which loads neither Node.js code
// nor `@leyyo/core`; its only import is the types of `@leyyo/rule-types`.

export type * from './formats.ts';
/** The rule tags of Turkey, one per validator: `string & tr.IsTckn`. */
export type * as tr from './tags.ts';
