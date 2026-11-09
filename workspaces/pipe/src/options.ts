// The option checks of @leyyo/rule-validator that the pipes need; the packages do not depend on each other.
import { DeveloperError } from '@leyyo/core';

/**
 * Stops a wrong option where the rule is used, so `@MinLength(-1)` fails when the class is defined
 * instead of failing every value.
 */
export function failOption(rule: string, option: string, expected: string): never {
  throw new DeveloperError('leyyo.rule.invalid-option', {
    rule,
    option,
    expected,
    ...optionGuide(rule, option, expected),
  });
}

/** The hint and the fix of a wrong option of `rule`. */
function optionGuide(
  rule: string,
  option: string,
  expected: string,
): { hint: string; fix: string } {
  const short = rule.slice(rule.lastIndexOf('.') + 1);
  return {
    hint: `${short} checks its options where it is used, so a wrong ${option} fails when the class is defined, not on every value.`,
    fix: `Give ${short} ${expected} as its ${option} where it is used.`,
  };
}

/** A count or a length: an integer, 0 or more. */
export function checkCount(rule: string, value: unknown, option = 'value'): void {
  if (!Number.isInteger(value) || (value as number) < 0) {
    failOption(rule, option, 'an integer, 0 or more');
  }
}

/** A finite number. */
export function checkFinite(rule: string, value: unknown, option = 'value'): void {
  if (!Number.isFinite(value)) {
    failOption(rule, option, 'a finite number');
  }
}

/** A finite number other than 0. */
export function checkDivisor(rule: string, value: unknown, option = 'value'): void {
  if (!Number.isFinite(value) || value === 0) {
    failOption(rule, option, 'a finite number other than 0');
  }
}

/** An array with at least one item. */
export function checkList(rule: string, value: unknown, option = 'value'): void {
  if (!Array.isArray(value) || value.length === 0) {
    failOption(rule, option, 'a list with at least one item');
  }
}

/** A text with at least one character. */
export function checkText(rule: string, value: unknown, option = 'value'): void {
  if (typeof value !== 'string' || value.length === 0) {
    failOption(rule, option, 'a text with at least one character');
  }
}
