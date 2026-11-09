import { DeveloperError } from '@leyyo/core';

/**
 * Stops a wrong option where the rule is used, so `@IsAlpha({ locale: 'xx' })` fails when the
 * class is defined instead of failing every value.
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

/** A boolean, when given. */
export function checkFlag(rule: string, value: unknown, option: string): void {
  if (value !== undefined && typeof value !== 'boolean') {
    failOption(rule, option, 'a boolean');
  }
}

/** One of `values`, when given. */
export function checkOneOf(
  rule: string,
  value: unknown,
  option: string,
  values: readonly unknown[],
): void {
  if (value !== undefined && !values.includes(value)) {
    failOption(rule, option, `one of ${values.map(String).join(', ')}`);
  }
}

/**
 * Options the validator library checks itself: it throws on a wrong one (an unknown locale), so a
 * test call with a sample text tells it, and the throw becomes the rule's developer error.
 */
export function checkByCall(
  rule: string,
  option: string,
  expected: string,
  call: () => void,
): void {
  try {
    call();
  } catch (e) {
    throw DeveloperError.from(e, `${rule} got a wrong ${option}`, {
      $code: 'leyyo.rule.invalid-option',
      rule,
      option,
      expected,
      ...optionGuide(rule, option, expected),
    });
  }
}
