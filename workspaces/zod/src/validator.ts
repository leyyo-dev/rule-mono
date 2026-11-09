import {
  DeveloperError,
  formatPath,
  RuleViolationError,
  ValidationError,
  type BaseError,
  type ErrorParams,
  testResets,
} from '@leyyo/core';
import { z } from 'zod';

/** A zod issue, as `ZodError.issues` holds it. */
export type ZodIssue = z.core.$ZodIssue;

/** A failed `refine` or `superRefine` of zod. */
export type ZodCustomIssue = z.core.$ZodIssueCustom;

/**
 * Turns a failed custom rule into an error of the application: gets the issue and its path
 * (`$.user.age`), returns the error, or `undefined` for the default `RuleViolationError`.
 */
export type CustomErrorCallback = (issue: ZodCustomIssue, path: string) => BaseError | undefined;

/**
 * The fields of an issue that say what the rule wanted; everything else stays out of params. The
 * rejected value (`input`) never goes in, nor do the nested issues of unions, maps and sets, which
 * hold their own inputs.
 */
const CONSTRAINTS = [
  'expected',
  'origin',
  'minimum',
  'maximum',
  'inclusive',
  'exact',
  'format',
  'pattern',
  'divisor',
  'keys',
  'values',
  'discriminator',
  'options',
] as const;

/**
 * Validates with zod and reports its issues as the validation errors of leyyo/core: a failed
 * parse throws a `ValidationError` (422) with one `RuleViolationError` per issue, never a
 * `ZodError`. The rule of a violation is `leyyo.rule.zod.<issue code>` (`leyyo.rule.zod.too_small`), its
 * params the path and what the rule wanted, never the rejected value.
 */
export class Validator {
  private _onCustom: CustomErrorCallback | undefined;

  /**
   * The value of `input` as `schema` gives it back.
   * @throws {ValidationError} when it does not fit.
   */
  parse<S extends z.ZodType>(schema: S, input: unknown): z.output<S> {
    const result = schema.safeParse(input);
    if (!result.success) {
      throw this.convert(result.error);
    }
    return result.data;
  }

  /**
   * `parse` for schemas with async refinements or transforms.
   * @throws {ValidationError} when it does not fit.
   */
  async parseAsync<S extends z.ZodType>(schema: S, input: unknown): Promise<z.output<S>> {
    const result = await schema.safeParseAsync(input);
    if (!result.success) {
      throw this.convert(result.error);
    }
    return result.data;
  }

  /**
   * The `ValidationError` of a `ZodError` caught elsewhere, e.g. thrown by a library.
   * @throws {DeveloperError} `leyyo.rule.zod.not-zod-error` for anything else.
   */
  convert(error: z.ZodError): ValidationError {
    if (!(error instanceof z.ZodError)) {
      throw new DeveloperError('leyyo.rule.zod.not-zod-error', 'convert takes only a ZodError', {
        type: typeof error,
        hint: 'convert turns the issues of a ZodError into a ValidationError; other errors have no issues to turn.',
        fix: 'Convert only a ZodError and rethrow the rest: if (e instanceof z.ZodError) throw validator.convert(e); throw e;',
      });
    }
    return ValidationError.of(error.issues.map((i) => this._violationOf(i)));
  }

  /**
   * Sets the error a failed custom rule (`refine`, `superRefine`) becomes; once, at startup.
   * @throws {DeveloperError} `leyyo.rule.zod.custom-error-set` on a second call.
   */
  onCustomError(callback: CustomErrorCallback): void {
    if (this._onCustom !== undefined) {
      throw new DeveloperError(
        'leyyo.rule.zod.custom-error-set',
        'onCustomError is called once, at startup',
        {
          hint: 'One callback decides the error of every failed custom rule, so a second call would silently replace the first.',
          fix: 'Call validator.onCustomError(callback) once at startup, and handle every custom rule in that callback (return undefined for the default).',
        },
      );
    }
    this._onCustom = callback;
  }

  /** Only for tests: forgets the callback of `onCustomError`. */
  $testReset(): void {
    this._onCustom = undefined;
  }

  private _violationOf(issue: ZodIssue): BaseError {
    const path = formatPath(issue.path.map((s) => (typeof s === 'symbol' ? String(s) : s)));
    if (issue.code === 'custom' && this._onCustom !== undefined) {
      const custom = this._onCustom(issue, path);
      if (custom !== undefined) {
        return custom;
      }
    }
    const params: Record<string, unknown> = {};
    for (const key of CONSTRAINTS) {
      const value: unknown = Reflect.get(issue, key);
      if (value !== undefined) {
        params[key] = value;
      }
    }
    if (issue.code === 'custom' && issue.params !== undefined) {
      Object.assign(params, issue.params);
    }
    return new RuleViolationError(issue.message, {
      ...(params as ErrorParams),
      path,
      rule: `leyyo.rule.zod.${issue.code}`,
    });
  }
}

/** The validator of the process. */
export const validator: Validator = new Validator();

// Back to the start in a test: testResets.$testRun() of @leyyo/core.
testResets.register('leyyo.rule-zod.validator', () => {
  validator.$testReset();
});
