/**
 * The interface of Standard Schema, version 1, copied as its specification allows, so the package
 * depends on no schema library: a value with `~standard` is a schema of any of them (zod, Valibot,
 * ArkType, ...).
 * @see https://standardschema.dev
 */
export interface StandardSchema<Input = unknown, Output = Input> {
  readonly '~standard': StandardSchemaProps<Input, Output>;
}

/** What a schema says of itself under `~standard`. */
export interface StandardSchemaProps<Input = unknown, Output = Input> {
  readonly version: 1;
  /** The library of the schema (`zod`, `valibot`, `arktype`). */
  readonly vendor: string;
  /** Checks a value; a library with async checks answers a promise. */
  readonly validate: (
    value: unknown,
  ) => StandardSchemaResult<Output> | Promise<StandardSchemaResult<Output>>;
  /** Only for the types; never read. */
  readonly types?: { readonly input: Input; readonly output: Output } | undefined;
  /** Standard JSON Schema: the JSON Schema of the schema, by a library that writes one. */
  readonly jsonSchema?: StandardJsonSchemaConverter | undefined;
}

/** The value as the schema gives it back, or the issues of a value that does not fit. */
export type StandardSchemaResult<Output> =
  | { readonly value: Output; readonly issues?: undefined }
  | { readonly issues: readonly StandardSchemaIssue[] };

/** An issue of a value: its text and where it is. */
export interface StandardSchemaIssue {
  readonly message: string;
  readonly path?: readonly (PropertyKey | { readonly key: PropertyKey })[] | undefined;
}

/** The converter of Standard JSON Schema (`~standard.jsonSchema`). */
export interface StandardJsonSchemaConverter {
  readonly input: (options: { readonly target: string }) => Record<string, unknown>;
  readonly output: (options: { readonly target: string }) => Record<string, unknown>;
}

/** The type a schema gives back. */
export type StandardSchemaOutput<S extends StandardSchema> = NonNullable<
  S['~standard']['types']
>['output'];
