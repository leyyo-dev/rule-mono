// leyyo-define:literal
const ITEMS = ['lower', 'upper', 'digit', 'symbol'] as const;
/** The character classes of a password, the option `classes` of `@IsPassword`. */
export type PasswordClass = (typeof ITEMS)[number];
/** The character classes of a password, the option `classes` of `@IsPassword`. */
export const PasswordClassItems: readonly [PasswordClass, ...PasswordClass[]] = ITEMS;
