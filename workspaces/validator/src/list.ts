import { defineValidator, type AnyClass, type ErrorParams } from '@leyyo/core';
import { z, zodTest } from '@leyyo/rule-zod';
import {
  byKind,
  checkCount,
  checkList,
  firstOfEqual,
  isJsonValue,
  type SchemaPart,
} from '@leyyo/rule';
import { includesEqual, itemsOf, keysOf, show, sizeOf } from './values.ts';
import type { NotDuplicatedOptions } from '@leyyo/rule-types';
import { FQN } from './leyyo/namespace.ts';

/** Checks the items of an array or a set; any other value fails. */
function items(test: (list: readonly unknown[]) => boolean, params: ErrorParams = {}) {
  return (value: unknown): ErrorParams | undefined => {
    const list = itemsOf(value);
    return list !== undefined && test(list) ? undefined : params;
  };
}

/** Checks the keys of a plain object or a map; any other value fails. */
function keys(test: (list: readonly unknown[]) => boolean, params: ErrorParams = {}) {
  return (value: unknown): ErrorParams | undefined => {
    const list = keysOf(value);
    return list !== undefined && test(list) ? undefined : params;
  };
}

/** Checks the number of items of a collection: array, set, map or plain object. */
function size(test: (count: number) => boolean, params: ErrorParams) {
  return (value: unknown): ErrorParams | undefined => {
    const count = sizeOf(value);
    return count !== undefined && test(count) ? undefined : params;
  };
}

/** An array that contains every one of `values`. */
function containsEvery(values: readonly unknown[]): SchemaPart {
  return { allOf: values.map((v) => ({ contains: { const: v } })) };
}

const arrayAtLeast = zodTest((min: number) => z.array(z.unknown()).min(min));
const arrayAtMost = zodTest((max: number) => z.array(z.unknown()).max(max));
const setAtLeast = zodTest((min: number) => z.set(z.unknown()).min(min));
const setAtMost = zodTest((max: number) => z.set(z.unknown()).max(max));
const instanceOfAny = zodTest((classes: readonly AnyClass[]) =>
  z.union(classes.map((c) => z.instanceof(c as unknown as Parameters<typeof z.instanceof>[0]))),
);

/**
 * Checks the number of items: arrays and sets with zod (`onArray`, `onSet`), maps and plain
 * objects with `test` on their size; any other value fails.
 */
function counted(
  value: unknown,
  limit: number,
  onArray: (value: unknown, limit: number) => boolean,
  onSet: (value: unknown, limit: number) => boolean,
  test: (count: number) => boolean,
  params: ErrorParams,
): ErrorParams | undefined {
  if (Array.isArray(value)) {
    return onArray(value, limit) ? undefined : params;
  }
  if (value instanceof Set) {
    return onSet(value, limit) ? undefined : params;
  }
  return size(test, params)(value);
}

/** At least `min` items: an array, a set, a map or a plain object (its keys). */
export const MinItems = defineValidator<number>({
  fqn: FQN.of('MinItems'),
  validate: (count) => {
    checkCount('leyyo.rule.MinItems', count);
  },
  message: 'Must have at least {{min}} items',
  properties: byKind({
    array: (min: number) => ({ minItems: min }),
    object: (min: number) => ({ minProperties: min }),
  }),
  check: (value, min) => counted(value, min, arrayAtLeast, setAtLeast, (c) => c >= min, { min }),
});

/** At most `max` items: an array, a set, a map or a plain object (its keys). */
export const MaxItems = defineValidator<number>({
  fqn: FQN.of('MaxItems'),
  validate: (count) => {
    checkCount('leyyo.rule.MaxItems', count);
  },
  message: 'Must have at most {{max}} items',
  properties: byKind({
    array: (max: number) => ({ maxItems: max }),
    object: (max: number) => ({ maxProperties: max }),
  }),
  check: (value, max) => counted(value, max, arrayAtMost, setAtMost, (c) => c <= max, { max }),
});

/** An array (or set) without two equal items, or two items with the same `by`. */
export const NotDuplicated = defineValidator<NotDuplicatedOptions | undefined>({
  fqn: FQN.of('NotDuplicated'),
  message: 'Must not have duplicate items',
  properties: byKind({
    array: (options: NotDuplicatedOptions | undefined) =>
      options?.by === undefined ? { uniqueItems: true } : undefined,
  }),
  check: (value, options) =>
    items((list) => {
      const marks = list.map((item) => (options?.by === undefined ? item : options.by(item)));
      return firstOfEqual(marks).every(Boolean);
    })(value),
});

/** An array (or set) with at least one of `values`. */
export const ContainsAny = defineValidator<readonly unknown[]>({
  fqn: FQN.of('ContainsAny'),
  validate: (values) => {
    checkList('leyyo.rule.ContainsAny', values);
  },
  message: 'Must contain one of {{values}}',
  properties: byKind({
    array: (values: readonly unknown[]) =>
      isJsonValue(values) ? { contains: { enum: values } } : undefined,
  }),
  check: (value, values) =>
    items((list) => values.some((v) => includesEqual(list, v)), { values: show(values) })(value),
});

/** An array (or set) with all of `values`. */
export const ContainsEvery = defineValidator<readonly unknown[]>({
  fqn: FQN.of('ContainsEvery'),
  validate: (values) => {
    checkList('leyyo.rule.ContainsEvery', values);
  },
  message: 'Must contain all of {{values}}',
  properties: byKind({
    array: (values: readonly unknown[]) =>
      isJsonValue(values) ? containsEvery(values) : undefined,
  }),
  check: (value, values) =>
    items((list) => values.every((v) => includesEqual(list, v)), { values: show(values) })(value),
});

/** An array (or set) with none of `values`. */
export const NotContainAny = defineValidator<readonly unknown[]>({
  fqn: FQN.of('NotContainAny'),
  validate: (values) => {
    checkList('leyyo.rule.NotContainAny', values);
  },
  message: 'Must contain none of {{values}}',
  properties: byKind({
    array: (values: readonly unknown[]) =>
      isJsonValue(values) ? { not: { contains: { enum: values } } } : undefined,
  }),
  check: (value, values) =>
    items((list) => !values.some((v) => includesEqual(list, v)), { values: show(values) })(value),
});

/** An array (or set) that lacks at least one of `values`. */
export const NotContainEvery = defineValidator<readonly unknown[]>({
  fqn: FQN.of('NotContainEvery'),
  validate: (values) => {
    checkList('leyyo.rule.NotContainEvery', values);
  },
  message: 'Must not contain all of {{values}}',
  properties: byKind({
    array: (values: readonly unknown[]) =>
      isJsonValue(values) ? { not: containsEvery(values) } : undefined,
  }),
  check: (value, values) =>
    items((list) => !values.every((v) => includesEqual(list, v)), { values: show(values) })(value),
});

/**
 * A plain object (or map) with at least one of `names` among its keys; on a class it checks the
 * DTO itself: `@RequiresAny(['email', 'phone'])`.
 */
export const RequiresAny = defineValidator<readonly string[], 'field' | 'class'>({
  fqn: FQN.of('RequiresAny'),
  targets: ['field', 'class'],
  validate: (values) => {
    checkList('leyyo.rule.RequiresAny', values);
  },
  message: 'Must have one of the keys {{names}}',
  properties: byKind({
    object: (names: readonly string[]) => ({ anyOf: names.map((n) => ({ required: [n] })) }),
  }),
  check: (value, names) =>
    keys((list) => names.some((n) => list.includes(n)), { names: names.join(', ') })(value),
});

/** A plain object (or map) with all of `names` among its keys. */
export const RequiresEvery = defineValidator<readonly string[], 'field' | 'class'>({
  fqn: FQN.of('RequiresEvery'),
  targets: ['field', 'class'],
  validate: (values) => {
    checkList('leyyo.rule.RequiresEvery', values);
  },
  message: 'Must have the keys {{names}}',
  properties: byKind({ object: (names: readonly string[]) => ({ required: names }) }),
  check: (value, names) =>
    keys((list) => names.every((n) => list.includes(n)), { names: names.join(', ') })(value),
});

/** A plain object (or map) with none of `names` among its keys. */
export const BanKeysAny = defineValidator<readonly string[], 'field' | 'class'>({
  fqn: FQN.of('BanKeysAny'),
  targets: ['field', 'class'],
  validate: (values) => {
    checkList('leyyo.rule.BanKeysAny', values);
  },
  message: 'Must not have the keys {{names}}',
  properties: byKind({
    object: (names: readonly string[]) => ({
      not: { anyOf: names.map((n) => ({ required: [n] })) },
    }),
  }),
  check: (value, names) =>
    keys((list) => !names.some((n) => list.includes(n)), { names: names.join(', ') })(value),
});

/** A plain object (or map) that lacks at least one of `names` among its keys. */
export const BanKeysEvery = defineValidator<readonly string[], 'field' | 'class'>({
  fqn: FQN.of('BanKeysEvery'),
  targets: ['field', 'class'],
  validate: (values) => {
    checkList('leyyo.rule.BanKeysEvery', values);
  },
  message: 'Must not have all of the keys {{names}}',
  properties: byKind({ object: (names: readonly string[]) => ({ not: { required: names } }) }),
  check: (value, names) =>
    keys((list) => !names.every((n) => list.includes(n)), { names: names.join(', ') })(value),
});

/** An instance of one of `classes` (or of a subclass). */
export const IsInstanceOf = defineValidator<readonly AnyClass[]>({
  fqn: FQN.of('IsInstanceOf'),
  validate: (values) => {
    checkList('leyyo.rule.IsInstanceOf', values);
  },
  message: 'Must be one of {{classes}}',
  check: (value, classes) =>
    instanceOfAny(value, classes) ? undefined : { classes: classes.map((c) => c.name).join(', ') },
});

/** Not an instance of any of `classes` (or of their subclasses). */
export const NotInstanceOf = defineValidator<readonly AnyClass[]>({
  fqn: FQN.of('NotInstanceOf'),
  validate: (values) => {
    checkList('leyyo.rule.NotInstanceOf', values);
  },
  message: 'Must not be one of {{classes}}',
  check: (value, classes) =>
    classes.some((cls) => value instanceof cls)
      ? { classes: classes.map((c) => c.name).join(', ') }
      : undefined,
});

export type { NotDuplicatedOptions } from '@leyyo/rule-types';
