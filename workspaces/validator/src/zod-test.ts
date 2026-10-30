import type { z } from '@leyyo/rule-zod';

/**
 * A pass-or-fail test of a value against a zod schema built from the options of a rule; the
 * schema is built once per options value (a limit, or the options object of one use) and kept,
 * since decorators are fixed once the classes are defined. The rule keeps its own message and
 * params; zod only decides.
 */
export function zodTest<O>(
  build: (options: O) => z.ZodType,
): (value: unknown, options: O) => boolean {
  const schemas = new Map<O, z.ZodType>();
  return (value, options) => {
    let schema = schemas.get(options);
    if (schema === undefined) {
      schema = build(options);
      schemas.set(options, schema);
    }
    return schema.safeParse(value).success;
  };
}

/** Whether `value` fits a fixed zod schema. */
export function passes(schema: z.ZodType, value: unknown): boolean {
  return schema.safeParse(value).success;
}
