import { definePipe } from '@leyyo/core';
import { checkCount, checkList, checkText } from './options.ts';
import { isEqual, isPlainObject } from './values.ts';

/** Options of `@Unique`. */
export interface UniqueOptions {
  /** What makes two items the same, e.g. `(order) => order.id`; the whole item by default. */
  readonly by?: (item: unknown) => unknown;
}

/** Options of `@Sort`. */
export interface SortOptions {
  /** Orders two items as `Array.prototype.sort` does; numbers, texts and dates in their own order by default. */
  readonly compare?: (a: unknown, b: unknown) => number;
}

/** Changes an array; a set comes back as a set; any other value stays as it is. */
function list(change: (items: readonly unknown[]) => unknown[]) {
  return (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return change(value as unknown[]);
    }
    return value instanceof Set ? new Set(change([...(value as Set<unknown>)])) : value;
  };
}

/** Changes the entries of a plain object or a map; it comes back as it came. */
function entries(change: (items: readonly [unknown, unknown][]) => [unknown, unknown][]) {
  return (value: unknown): unknown => {
    if (value instanceof Map) {
      return new Map(change([...(value as Map<unknown, unknown>)]));
    }
    return isPlainObject(value)
      ? Object.fromEntries(change(Object.entries(value)) as [string, unknown][])
      : value;
  };
}

function naturalOrder(a: unknown, b: unknown): number {
  const [x, y] = [a, b].map((v) => (v instanceof Date ? v.getTime() : v)) as [unknown, unknown];
  if (
    (typeof x === 'number' || typeof x === 'bigint') &&
    (typeof y === 'number' || typeof y === 'bigint')
  ) {
    return x < y ? -1 : x > y ? 1 : 0;
  }
  return String(x).localeCompare(String(y));
}

/** Splits a text into a list at `separator` before the cast: `'a,b'` → `['a', 'b']`. */
export const Split = definePipe<string>({
  fqn: 'leyyo.rule.Split',
  validate: (separator) => {
    checkText('leyyo.rule.Split', separator);
  },
  mode: 'beforeCast',
  transform: (value, separator) =>
    typeof value === 'string' ? (value === '' ? [] : value.split(separator)) : value,
});

/** Keeps the first of equal items (or of items with the same `by`). */
export const Unique = definePipe<UniqueOptions | undefined>({
  fqn: 'leyyo.rule.Unique',
  mode: 'beforeValidate',
  transform: (value, options) =>
    list((items) => {
      const marks = items.map((item) => (options?.by === undefined ? item : options.by(item)));
      return items.filter(
        (_item, index) => marks.findIndex((m) => isEqual(m, marks[index])) === index,
      );
    })(value),
});

/** Sorts the items of an array or a set. */
export const Sort = definePipe<SortOptions | undefined>({
  fqn: 'leyyo.rule.Sort',
  mode: 'beforeValidate',
  transform: (value, options) =>
    list((items) => [...items].sort(options?.compare ?? naturalOrder))(value),
});

/** Keeps at most `max` items of an array, a set, a map or a plain object, the first ones. */
export const CropSize = definePipe<number>({
  fqn: 'leyyo.rule.CropSize',
  validate: (size) => {
    checkCount('leyyo.rule.CropSize', size);
  },
  mode: 'beforeValidate',
  transform: (value, max) => {
    const cropped = list((items) => items.slice(0, max))(value);
    return cropped === value ? entries((items) => items.slice(0, max))(value) : cropped;
  },
});

/** Removes the items equal to any of `values`. */
export const RemoveItems = definePipe<readonly unknown[]>({
  fqn: 'leyyo.rule.RemoveItems',
  validate: (values) => {
    checkList('leyyo.rule.RemoveItems', values);
  },
  mode: 'beforeValidate',
  transform: (value, values) =>
    list((items) => items.filter((item) => !values.some((v) => isEqual(v, item))))(value),
});

/** Adds the `values` an array or a set lacks, at its end; a missing value becomes the list. */
export const AddItems = definePipe<readonly unknown[]>({
  fqn: 'leyyo.rule.AddItems',
  validate: (values) => {
    checkList('leyyo.rule.AddItems', values);
  },
  mode: 'beforeValidate',
  transform: (value, values) =>
    list((items) => [...items, ...values.filter((v) => !items.some((item) => isEqual(item, v)))])(
      value ?? [],
    ),
});

/** Removes keys of a plain object or a map. */
export const RemoveKeys = definePipe<readonly string[]>({
  fqn: 'leyyo.rule.RemoveKeys',
  validate: (keys) => {
    checkList('leyyo.rule.RemoveKeys', keys);
  },
  mode: 'beforeValidate',
  transform: (value, names) =>
    entries((items) => items.filter(([key]) => !names.includes(key as string)))(value),
});

/** Sets keys of a plain object or a map; a missing value becomes the object. */
export const AddKeys = definePipe<Readonly<Record<string, unknown>>>({
  fqn: 'leyyo.rule.AddKeys',
  mode: 'beforeValidate',
  transform: (value, added) =>
    entries((items) => [
      ...items.filter(([key]) => !Object.hasOwn(added, key as string)),
      ...Object.entries(added),
    ])(value ?? {}),
});

/** Orders the keys of a plain object or a map alphabetically. */
export const SortedKeys = definePipe({
  fqn: 'leyyo.rule.SortedKeys',
  mode: 'beforeValidate',
  transform: (value) =>
    entries((items) => [...items].sort(([a], [b]) => String(a).localeCompare(String(b))))(value),
});
