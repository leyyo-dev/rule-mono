import type { TypeMismatchError } from '@leyyo/core';
import {
  BaseError,
  DeveloperError,
  RuleViolationError,
  ValidationError,
  type ErrorParams,
} from '@leyyo/core';

/**
 * What failed, as `assert.onError` gets it; never the value itself, which may be personal data.
 * @see GDPR
 */
export interface AssertFailure {
  /** The name given to `assert`, e.g. `limit`; `undefined` without one. */
  readonly name: string | undefined;
  /** Where the first problem is, e.g. `$.order.lines[0].qty`. */
  readonly path: string;
  /** A wrong type, a broken rule, or a problem inside a DTO (its fields, types or rules). */
  readonly kind: 'type' | 'rule' | 'dto';
  /** The FQN of the broken validator, for `rule` and for a broken rule inside a DTO. */
  readonly rule?: string;
  /** The type the value had to have, for `type` and `dto`. */
  readonly type?: string;
  /** The public params of the first problem. */
  readonly params: ErrorParams;
}

/**
 * Throws an error of the application instead of leyyo's: it gets the `ValidationError` leyyo
 * would throw and what failed. When it returns without throwing, leyyo's error is thrown.
 */
export type AssertErrorHandler = (error: ValidationError, failure: AssertFailure) => void;

/** One problem of a failed step: a value of a wrong type or a broken rule. */
export type AssertProblem = TypeMismatchError | RuleViolationError;
/** The handler set with `assert.onError`, and the errors of a failed step. */
export interface AssertFailures {
  /** Sets the handler once; a second call is a mistake in the setup. */
  set(handler: AssertErrorHandler): void;
  /** Removes the handler; for tests only. */
  reset(): void;
  /**
   * The error of a failed step of a throwing chain, after the handler had its chance to throw its
   * own. A handler that throws something other than a leyyo error made a mistake.
   */
  toError(problems: readonly AssertProblem[], failure: AssertFailure): BaseError;
  /**
   * The developer error of a failed step of `assert.dev`; leyyo's error is its cause. It is made
   * with its constructor, not `from`, so it takes no `$status` of the cause.
   *
   * `key` is passed through as it is: it is the application's own key, written as a literal where
   * the application calls `assert.dev('sales.order.invalid-limit', ...)`, so callers and log
   * searches compare the key they chose. It is not a key of Leyyo and has no page in Leyyo's
   * catalog of developer errors; the message, the hint and the fix below are the same for every
   * key.
   */
  toDeveloperError(
    key: string,
    problems: readonly AssertProblem[],
    failure: AssertFailure,
  ): DeveloperError;
}

class AssertFailuresImpl implements AssertFailures {
  private _handler: AssertErrorHandler | undefined;

  set(handler: AssertErrorHandler): void {
    if (typeof handler !== 'function') {
      const got = typeof handler;
      throw new DeveloperError(
        'leyyo.rule.assert.invalid-handler',
        `assert.onError takes a function, not ${got}`,
        {
          got,
          expected: 'a function',
          hint: 'assert.onError calls the handler with the ValidationError and what failed, so it takes a function.',
          fix: 'assert.onError((error, failure) => { throw new OrderInputError({ field: failure.name }); });',
        },
      );
    }
    if (this._handler !== undefined) {
      throw new DeveloperError(
        'leyyo.rule.assert.handler-set',
        'assert.onError is called a second time',
        {
          hint: 'One handler decides the error of every failed assert, so a second call would silently replace the first.',
          fix: 'Call assert.onError(handler) once at startup and decide every case in that handler; tests remove it with assert.$testReset().',
        },
      );
    }
    this._handler = handler;
  }

  reset(): void {
    this._handler = undefined;
  }

  toError(problems: readonly AssertProblem[], failure: AssertFailure): BaseError {
    const error = ValidationError.of(
      problems,
      failure.name === undefined ? {} : { name: failure.name },
    );
    if (this._handler !== undefined) {
      try {
        this._handler(error, failure);
      } catch (e) {
        if (e instanceof BaseError) {
          return e;
        }
        return DeveloperError.from(e, 'The handler of assert.onError threw a native error', {
          $code: 'leyyo.rule.assert.native-error',
          hint: 'The handler throws an error of the platform, a BaseError subclass, so handlers and logs treat it like any other.',
          fix: 'Throw a class that extends BaseError: throw new OrderInputError({ field: failure.name }); or return without throwing to keep the ValidationError.',
        });
      }
    }
    return error;
  }

  toDeveloperError(
    key: string,
    problems: readonly AssertProblem[],
    failure: AssertFailure,
  ): DeveloperError {
    // The application's key, passed through (see the interface); never a key of Leyyo.
    // eslint-disable-next-line leyyo/developer-error-key -- the key of the application, passed through
    const error = new DeveloperError(key, `${failure.path} failed a step of assert.dev`, {
      ...(failure.name === undefined ? {} : { name: failure.name }),
      path: failure.path,
      kind: failure.kind,
      ...(failure.rule === undefined ? {} : { rule: failure.rule }),
      ...(failure.type === undefined ? {} : { type: failure.type }),
      hint: 'assert.dev checks a value the code or its setup made, so a failed step is a mistake in the code, not in the input.',
      fix: 'The cause (a ValidationError) names the path and the broken rule: correct the code or the setup that made the value; use assert(...) instead when the value comes from outside.',
    });
    error.$causes.push(
      ValidationError.of(problems, failure.name === undefined ? {} : { name: failure.name }),
    );
    return error;
  }
}

/** The failures of every chain of the process. */
export const assertFailures: AssertFailures = new AssertFailuresImpl();

/** What failed in `problems`: the first one decides the kind, the rule and the params. */
export function failureOf(
  name: string | undefined,
  path: string,
  problems: readonly AssertProblem[],
  type: string | undefined,
  isDto: boolean,
): AssertFailure {
  const [first] = problems;
  const params = first?.params ?? {};
  const rule = first instanceof RuleViolationError ? String(params['rule']) : undefined;
  const firstPath = params['path'];
  return {
    name,
    path: typeof firstPath === 'string' ? firstPath : path,
    kind: isDto ? 'dto' : rule === undefined ? 'type' : 'rule',
    ...(rule === undefined ? {} : { rule }),
    ...(type === undefined ? {} : { type }),
    params,
  };
}
