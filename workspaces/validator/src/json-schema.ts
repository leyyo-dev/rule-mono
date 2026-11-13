import {
  classOfNode,
  resolveType,
  type RuleProperty,
  type RulePropertyContext,
  type TypeNode,
} from '@leyyo/core';
import { z } from '@leyyo/rule-zod';

/** A part of a JSON Schema, e.g. `{ minLength: 3 }`. */
export type SchemaPart = Readonly<Record<string, unknown>>;

/**
 * What a value of a type is in JSON, as far as the keywords of a rule care: a text, a number, an
 * array, an object, or something else (a date, a bigint, a union of kinds, an unknown type).
 */
type ValueKind = 'string' | 'number' | 'array' | 'object' | 'other';

/** The `json-schema` property of a rule: its part for each kind of value it gives one for. */
type KindParts<O> = Partial<Record<ValueKind, (options: O) => SchemaPart | undefined>>;

const ARRAYS = ['Array', 'List', 'Set'];
const OBJECTS = ['Map', 'Record', 'object'];

/** The node itself, or the one member of an optional union (`string | undefined`). */
function unwrapOptional(node: TypeNode): TypeNode {
  if (node.kind !== 'union') {
    return node;
  }
  const members = node.items.filter(
    (i) =>
      !(i.kind === 'literal' && i.value === null) &&
      !(i.kind === 'ref' && (i.name === 'undefined' || i.name === 'null')),
  );
  const [only] = members;
  return members.length === 1 && only !== undefined ? only : node;
}

/** The kind of the values of a list (literals, enum values); `other` when they differ. */
function kindOfValues(values: readonly unknown[]): ValueKind {
  if (values.length > 0 && values.every((v) => typeof v === 'string')) {
    return 'string';
  }
  return values.length > 0 && values.every((v) => typeof v === 'number') ? 'number' : 'other';
}

/** The kind a named type gives itself in its own `json-schema` property. */
function kindOfType(name: string): ValueKind {
  let part: SchemaPart | undefined;
  try {
    part = resolveType(name).properties?.['json-schema']?.([], { direction: 'input' });
  } catch {
    // An unknown name (an unbound type parameter) says nothing about its values.
    return 'other';
  }
  if (part === undefined) {
    return 'other';
  }
  const type = part['type'];
  if (type === 'string') {
    // A date is a text in JSON, but text keywords are not what a date rule means.
    return part['format'] === undefined ? 'string' : 'other';
  }
  if (type === 'number' || type === 'integer') {
    return 'number';
  }
  if (type === 'array' || type === 'object') {
    return type;
  }
  const values = part['enum'];
  return Array.isArray(values) ? kindOfValues(values) : 'other';
}

/** The kind of the values of a type, as JSON has them. */
function kindOf(node: TypeNode): ValueKind {
  const inner = unwrapOptional(node);
  switch (inner.kind) {
    case 'array':
    case 'tuple':
      return 'array';
    case 'literal':
      return kindOfValues([inner.value]);
    case 'union':
      return inner.items.every((i) => i.kind === 'literal')
        ? kindOfValues(inner.items.map((i) => i.value))
        : 'other';
    case 'intersection':
      return 'other';
    case 'ref':
      if (ARRAYS.includes(inner.name)) {
        return 'array';
      }
      if (OBJECTS.includes(inner.name) || classOfNode(inner) !== undefined) {
        return 'object';
      }
      return kindOfType(inner.name);
  }
}

/**
 * The named properties of a rule whose JSON Schema part depends on the kind of the value it sees:
 * `byKind({ string: () => ({ minLength: 1 }), array: () => ({ minItems: 1 }) })`. A kind without
 * a part gives nothing; the document lists such a rule by its name.
 */
export function byKind<O>(parts: KindParts<O>): { readonly 'json-schema': RuleProperty<O> } {
  return {
    'json-schema': (options: O, ctx: RulePropertyContext) => parts[kindOf(ctx.node)]?.(options),
  };
}

/**
 * The `sample` property of a rule: values a document may show for a field it is used on, by the
 * kind of value the field has (`samples({ string: () => ['TR'] })`), read as `{ values }` by
 * `SampleBuilder` of `@leyyo/doc`. Every value passes the rule with its options; reserved and
 * test values only (`example.com`, test card numbers), never real data. Spread it next to the
 * `json-schema` property: `properties: { ...byKind({ ... }), ...samples({ ... }) }`.
 */
export function samples<O>(
  values: Partial<Record<ValueKind, (options: O) => readonly unknown[]>>,
): {
  readonly sample: RuleProperty<O>;
} {
  return {
    sample: (options: O, ctx: RulePropertyContext) => {
      const given = values[kindOf(ctx.node)]?.(options) ?? [];
      return given.length === 0 ? undefined : { values: given };
    },
  };
}

/** The named properties of a rule with one JSON Schema part, whatever the value is. */
export function always<O>(part: (options: O) => SchemaPart | undefined): {
  readonly 'json-schema': RuleProperty<O>;
} {
  return { 'json-schema': (options: O) => part(options) };
}

/** Whether a value can be written in JSON as it is: no dates, bigints, classes or functions. */
export function isJsonValue(value: unknown): boolean {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') {
    return true;
  }
  if (typeof value === 'number') {
    return Number.isFinite(value);
  }
  if (Array.isArray(value)) {
    return value.every(isJsonValue);
  }
  if (typeof value !== 'object') {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return (proto === null || proto === Object.prototype) && Object.values(value).every(isJsonValue);
}

/**
 * `text` with the characters of regular expressions escaped, for a `pattern`; only the ones the
 * `u` flag allows to escape, since JSON Schema patterns are tested as Unicode.
 */
export function escapePattern(text: string): string {
  return text.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * The source of a pattern for the `pattern` keyword; `undefined` when it has flags JSON Schema
 * cannot write (`i`, `m`, `s`). `g` and `y` change nothing for a single test.
 */
export function sourceOf(pattern: string | RegExp): string | undefined {
  if (typeof pattern === 'string') {
    return pattern;
  }
  return pattern.flags.replaceAll(/[gyud]/g, '') === '' ? pattern.source : undefined;
}

/** The standard formats of JSON Schema 2020-12; zod writes some of its own (`e164`). */
const FORMATS = new Set([
  'date-time',
  'date',
  'time',
  'duration',
  'email',
  'hostname',
  'ipv4',
  'ipv6',
  'uri',
  'uuid',
]);

/** Keywords of zod's schema the rule does not give: the field's type and dialect say them. */
const DROPPED = new Set(['$schema', 'type', 'format', 'anyOf']);

/** The JSON Schema zod writes for a schema, without `$schema`, `type` and formats of its own. */
export function partOf(schema: z.ZodType): SchemaPart {
  const strip = (part: Record<string, unknown>): SchemaPart => {
    const rest = Object.fromEntries(Object.entries(part).filter(([key]) => !DROPPED.has(key)));
    const { format, anyOf } = part;
    return {
      ...rest,
      ...(typeof format === 'string' && FORMATS.has(format) ? { format } : {}),
      ...(Array.isArray(anyOf)
        ? { anyOf: anyOf.map((i) => strip(i as Record<string, unknown>)) }
        : {}),
    };
  };
  return strip(z.toJSONSchema(schema));
}
