import { z } from 'zod';

/** A part of a JSON Schema, e.g. `{ minLength: 3 }`. */
type SchemaPart = Readonly<Record<string, unknown>>;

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

/**
 * The JSON Schema zod writes for a schema, without `$schema`, `type` and formats of its own: the
 * `json-schema` part of a rule that asks zod.
 */
export function zodSchemaPart(schema: z.ZodType): SchemaPart {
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
