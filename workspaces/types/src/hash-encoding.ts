// leyyo-define:literal
const ITEMS = ['hex', 'base64', 'base64url'] as const;
/** How a hash is written. */
export type HashEncoding = (typeof ITEMS)[number];
/** The ways a hash is written. */
export const HashEncodingItems: readonly [HashEncoding, ...HashEncoding[]] = ITEMS;
