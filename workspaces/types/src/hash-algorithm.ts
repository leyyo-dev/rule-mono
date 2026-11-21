// leyyo-define:literal
const ITEMS = ['md5', 'sha1', 'sha256', 'sha384', 'sha512'] as const;
/** The hash algorithms `@IsHash` knows. */
export type HashAlgorithm = (typeof ITEMS)[number];
/** The hash algorithms `@IsHash` knows. */
export const HashAlgorithmItems: readonly [HashAlgorithm, ...HashAlgorithm[]] = ITEMS;
