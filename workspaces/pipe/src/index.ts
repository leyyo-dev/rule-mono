// @leyyo/core first: it loads the Symbol.metadata polyfill the decorators below need.
import { packageGuard } from '@leyyo/core';

packageGuard.register('@leyyo/rule-pipe');

export { Default, FromJsonString, ToJsonString } from './general.ts';
export {
  AddItems,
  AddKeys,
  CropSize,
  RemoveItems,
  RemoveKeys,
  Sort,
  SortedKeys,
  Split,
  Unique,
  type SortOptions,
  type UniqueOptions,
} from './list.ts';
export { CropMax, CropMin, Divide, Floor, Multiply, Round, Trunc } from './number.ts';
export {
  AppendEnd,
  AppendStart,
  CropLength,
  Extract,
  Lowercase,
  PadEnd,
  PadStart,
  RemoveTabs,
  Replace,
  StripEmptyLines,
  Substring,
  Trim,
  Uppercase,
  type ExtractOptions,
  type PadOptions,
  type ReplaceOptions,
  type SubstringOptions,
  type TrimSide,
} from './string.ts';
