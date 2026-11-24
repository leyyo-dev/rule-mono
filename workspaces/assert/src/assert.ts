import { DeveloperError, testResets } from '@leyyo/core';
import { AssertChain } from './chain.ts';
import { assertFailures, type AssertErrorHandler } from './failure.ts';

/**
 * Chained asserts on the types of leyyo/core and the validators of leyyo/rule-mono:
 * `assert(query.limit, 'limit').integer().between({ min: 1, max: 100 }).value`. A failed step
 * throws the same `ValidationError` (422) as DTO validation, with one item per problem at its
 * path (`$.limit`).
 */
export interface Assert {
  /** Starts a chain on `value`; `name` gives the path of its problems (`$.limit`). */
  <T>(value: T, name?: string): AssertChain<T>;
  /**
   * Starts a chain that throws a `DeveloperError` with `key` instead (`sales.order.invalid-port`),
   * for mistakes in the code or its setup; leyyo's error is its cause. `onError` is not called.
   * Write `key` as a literal, as for any developer error; it is passed to the error as it is.
   */
  dev<T>(key: string, value: T, name?: string): AssertChain<T>;
  /** Starts a chain that never throws: `assert.check(value).uuid().ok`. `onError` is not called. */
  check<T>(value: T, name?: string): AssertChain<T>;
  /**
   * Sets, once at startup, a handler that throws an error of the application instead of leyyo's
   * (`throw new OrderInputError(...)`, a `BaseError` subclass). It gets leyyo's error and what
   * failed, never the value.
   * @throws {DeveloperError} `leyyo.rule.assert.handler-set` on a second call.
   */
  onError(handler: AssertErrorHandler): void;
  /** Removes the handler of `onError`; only for tests. */
  $testReset(): void;
}

/** A key of `assert.dev`: a text with at least one character. */
function checkKey(key: unknown): void {
  if (typeof key !== 'string' || key.length === 0) {
    const got = typeof key === 'string' ? 'an empty text' : typeof key;
    throw new DeveloperError(
      'leyyo.rule.assert.invalid-key',
      `assert.dev takes a developer error key first, not ${got}`,
      {
        got,
        expected: 'a developer error key',
        hint: 'assert.dev throws a DeveloperError with this key, so the key is a non-empty text.',
        fix: "Pass the key first: assert.dev('sales.order.invalid-limit', limit, 'limit').integer();",
      },
    );
  }
}

/** The chained asserts of leyyo/rule-mono; see `Assert`. */
export const assert: Assert = Object.assign(
  <T>(value: T, name?: string): AssertChain<T> =>
    new AssertChain<T>(value, name, { kind: 'throw' }),
  {
    dev<T>(key: string, value: T, name?: string): AssertChain<T> {
      checkKey(key);
      return new AssertChain<T>(value, name, { kind: 'dev', key });
    },
    check<T>(value: T, name?: string): AssertChain<T> {
      return new AssertChain<T>(value, name, { kind: 'check' });
    },
    onError(handler: AssertErrorHandler): void {
      assertFailures.set(handler);
    },
    $testReset(): void {
      assertFailures.reset();
    },
  },
);

// Back to the start in a test: testResets.$testRun() of @leyyo/core.
testResets.register('leyyo.rule-assert.assert', () => {
  assert.$testReset();
});
