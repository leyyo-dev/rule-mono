// leyyo-define:literal
const ITEMS = ['eq', 'not-eq', 'gt', 'gte', 'lt', 'lte'] as const;
/** How `@CompareFields` compares two fields: equal, different, greater, at least, less, at most. */
export type FieldCompareOp = (typeof ITEMS)[number];
/** The comparisons of `@CompareFields`. */
export const FieldCompareOpItems: readonly [FieldCompareOp, ...FieldCompareOp[]] = ITEMS;
