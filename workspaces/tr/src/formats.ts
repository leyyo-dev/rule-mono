import type { Constrained } from '@leyyo/rule-types';

// Constrained, not branded: none has a canonical pipe, the digits are the value.

/** A Turkish citizen number, TCKN, with right check digits (`10000000146`); `pii`. */
export type Tckn = Constrained<'leyyo.rule.tr.IsTckn'>;
/** A Turkish tax number, VKN, with a right check digit (`1234567890`); `pii`. */
export type Vkn = Constrained<'leyyo.rule.tr.IsVkn'>;
/** A number of the Turkish trade registry, MERSIS: sixteen digits (`0123456789000015`); `pii`. */
export type MersisNo = Constrained<'leyyo.rule.tr.IsMersisNo'>;
