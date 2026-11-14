// samet-define:literal
const ITEMS = ['start', 'end', 'both'] as const;
/** Which ends of a text `@IsTrimmed` checks; `both` by default. */
export type TrimSide = (typeof ITEMS)[number];
/** The ends of a text `@IsTrimmed` checks. */
export const TrimSideItems: readonly [TrimSide, ...TrimSide[]] = ITEMS;
