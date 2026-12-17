import {
  DeveloperError,
  formatPath,
  parseInput,
  RuleViolationError,
  ValidationError,
  type BaseError,
  type ParseOptions,
  type TypeInput,
} from '@leyyo/core';
import type {
  StandardSchema,
  StandardSchemaIssue,
  StandardSchemaOutput,
  StandardSchemaProps,
  StandardSchemaResult,
} from './standard-schema.ts';

/**
 * Validates with any Standard Schema (`~standard.validate`: zod, Valibot, ArkType, ...) and
 * reports its issues as the validation errors of leyyo/core: a value that does not fit throws a
 * `ValidationError` (422) with one `RuleViolationError` per issue, never the library's own error.
 * The rule of a violation is `leyyo.rule.standard.<vendor>` (`leyyo.rule.standard.valibot`), its
 * params the path; the message is the library's, and the rejected value never goes in.
 */
export class StandardValidator {
  /**
   * The value of `input` as `schema` gives it back.
   * @throws {ValidationError} when it does not fit.
   * @throws {DeveloperError} `leyyo.rule.standard.not-standard-schema` for a value without
   * `~standard.validate`, `leyyo.rule.standard.async-schema` for a schema that answers a promise.
   */
  parse<S extends StandardSchema>(schema: S, input: unknown): StandardSchemaOutput<S> {
    const props = this._propsOf(schema);
    const result = props.validate(input);
    if (result instanceof Promise) {
      // The promise is dropped: its rejection must not end the process.
      result.catch(() => undefined);
      throw new DeveloperError(
        'leyyo.rule.standard.async-schema',
        `The ${props.vendor} schema answers a promise; parse takes only its answer at once`,
        {
          vendor: props.vendor,
          hint: 'A schema with an async check (a refinement that waits) answers a promise from ~standard.validate, which a sync parse cannot wait for.',
          fix: 'Await it: await standardValidator.parseAsync(schema, input).',
        },
      );
    }
    return this._valueOf(props, result);
  }

  /**
   * `parse` for schemas with async checks; a sync schema works too.
   * @throws {ValidationError} when it does not fit.
   * @throws {DeveloperError} `leyyo.rule.standard.not-standard-schema`.
   */
  async parseAsync<S extends StandardSchema>(
    schema: S,
    input: unknown,
  ): Promise<StandardSchemaOutput<S>> {
    const props = this._propsOf(schema);
    return this._valueOf(props, await props.validate(input));
  }

  /** The `ValidationError` of issues a schema gave elsewhere, of the library `vendor`. */
  convert(issues: readonly StandardSchemaIssue[], vendor: string): ValidationError {
    return ValidationError.of(issues.map((i) => this._violationOf(i, vendor)));
  }

  /**
   * The JSON Schema of what a schema takes, from a library that writes one (Standard JSON Schema,
   * `~standard.jsonSchema`), without `$schema`; `undefined` from a library that writes none, or
   * that cannot say this schema.
   * @see JSON Schema 2020-12
   */
  schemaPart(schema: StandardSchema): Readonly<Record<string, unknown>> | undefined {
    const converter = this._propsOf(schema).jsonSchema;
    if (converter === undefined) {
      return undefined;
    }
    try {
      const part = converter.input({ target: 'draft-2020-12' });
      return Object.fromEntries(Object.entries(part).filter(([key]) => key !== '$schema'));
    } catch {
      // A schema JSON Schema cannot say (a transform, a custom check): no part, as a rule
      // without one.
      return undefined;
    }
  }

  /**
   * A DTO class or a type expression as a Standard Schema (vendor `leyyo`): a form library or a
   * typed client that takes one runs the same rules as the server's input pipeline
   * (`parseInput`), and a value that does not fit answers one issue per item of the
   * `ValidationError`, with its message and its path as segments (`$.lines[0].sku` ->
   * `['lines', 0, 'sku']`). Errors that are no validation error (a developer error) are thrown.
   * @see https://standardschema.dev
   */

  /**
   *
   */
  schemaOf<T = unknown>(type: TypeInput, options: ParseOptions = {}): StandardSchema<unknown, T> {
    return {
      '~standard': {
        version: 1,
        vendor: 'leyyo',
        validate: (value: unknown): StandardSchemaResult<T> => {
          try {
            return { value: parseInput<T>(value, type, options) };
          } catch (e) {
            if (!(e instanceof ValidationError)) {
              throw e;
            }
            return {
              issues: e.items.map((i) => {
                const path = i.params['path'];
                return typeof path === 'string'
                  ? { message: i.message, path: this._segmentsOf(path) }
                  : { message: i.message };
              }),
            };
          }
        },
      },
    };
  }

  private _propsOf(schema: StandardSchema): StandardSchemaProps {
    const props = (schema as Partial<StandardSchema> | null | undefined)?.['~standard'];
    if (props === undefined || typeof props.validate !== 'function') {
      throw new DeveloperError(
        'leyyo.rule.standard.not-standard-schema',
        'The value is no Standard Schema: it has no ~standard.validate',
        {
          type: typeof schema,
          hint: 'A Standard Schema is a schema of a library that implements the specification (zod 3.24+, Valibot 1+, ArkType 2+): it carries ~standard with validate.',
          fix: 'Pass the schema itself (v.object({ ... }), type({ ... })), from a version of its library that implements Standard Schema.',
        },
      );
    }
    return props;
  }

  private _valueOf(props: StandardSchemaProps, result: StandardSchemaResult<unknown>): unknown {
    if (result.issues !== undefined) {
      throw this.convert(result.issues, props.vendor);
    }
    return result.value;
  }

  /**
   * The segments of a path of leyyo/core (`formatPath`): `$.a[0]["b c"](k:x)` ->
   * `['a', 0, 'b c', 'x']`; a map key (`(k:x)`) is its key.
   */
  private _segmentsOf(path: string): PropertyKey[] {
    const segments: PropertyKey[] = [];
    const pattern = /\.([A-Za-z_$][\w$]*)|\[(\d+)\]|\[("(?:[^"\\]|\\.)*")\]|\(k:([^)]*)\)/gy;
    pattern.lastIndex = path.startsWith('$') ? 1 : 0;
    for (let match = pattern.exec(path); match !== null; match = pattern.exec(path)) {
      const [, name, index, quoted, key] = match;
      if (name !== undefined) {
        segments.push(name);
      } else if (index !== undefined) {
        segments.push(Number(index));
      } else if (quoted !== undefined) {
        segments.push(JSON.parse(quoted) as string);
      } else {
        segments.push(key ?? '');
      }
    }
    return segments;
  }

  private _violationOf(issue: StandardSchemaIssue, vendor: string): BaseError {
    const path = formatPath(
      (issue.path ?? []).map((segment) => {
        const key = typeof segment === 'object' ? segment.key : segment;
        return typeof key === 'symbol' ? String(key) : key;
      }),
    );
    return new RuleViolationError(issue.message, { path, rule: `leyyo.rule.standard.${vendor}` });
  }
}

/** The Standard Schema validator of the process. */
export const standardValidator: StandardValidator = new StandardValidator();
