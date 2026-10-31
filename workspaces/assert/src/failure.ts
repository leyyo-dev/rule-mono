import type { TypeMismatchError } from '@leyyo/core';
import {
  BaseError,
  DeveloperError,
  RuleViolationError,
  ValidationError,
  type ErrorParams,
} from '@leyyo/core';

/** What failed, as `assert.onError` gets it; never the value itself, which may be personal data. */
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
class AssertFailures {
  private _handler: AssertErrorHandler | undefined;

  /** Sets the handler once; a second call is a mistake in the setup. */
  set(handler: AssertErrorHandler): void {
    if (typeof handler !== 'function') {
      throw new DeveloperError('leyyo.rule.assert.invalid-handler', { expected: 'a function' });
    }
    if (this._handler !== undefined) {
      throw new DeveloperError('leyyo.rule.assert.handler-set');
    }
    this._handler = handler;
  }

  /** Removes the handler; for tests only. */
  reset(): void {
    this._handler = undefined;
  }

  /**
   * The error of a failed step of a throwing chain, after the handler had its chance to throw its
   * own. A handler that throws something other than a leyyo error made a mistake.
   */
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
        });
      }
    }
    return error;
  }

  /**
   * The developer error of a failed step of `assert.dev`; leyyo's error is its cause. It is made
   * with its constructor, not `from`, so it takes no `$status` of the cause.
   */
  toDeveloperError(
    key: string,
    problems: readonly AssertProblem[],
    failure: AssertFailure,
  ): DeveloperError {
    const error = new DeveloperError(key, {
      ...(failure.name === undefined ? {} : { name: failure.name }),
      path: failure.path,
      kind: failure.kind,
      ...(failure.rule === undefined ? {} : { rule: failure.rule }),
      ...(failure.type === undefined ? {} : { type: failure.type }),
    });
    error.$causes.push(
      ValidationError.of(problems, failure.name === undefined ? {} : { name: failure.name }),
    );
    return error;
  }
}

/** The failures of every chain of the process. */
export const assertFailures = new AssertFailures();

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
