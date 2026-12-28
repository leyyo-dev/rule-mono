// The guard comes first: a second copy of the package fails before any of its code runs.
import './leyyo/guard.ts';

export { IsTckn } from './tckn.ts';
export { IsVkn } from './vkn.ts';
export { IsMersisNo } from './mersis-no.ts';
export type { MersisNo, Tckn, Vkn, tr } from './types.ts';
