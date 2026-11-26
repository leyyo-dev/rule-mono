import { DeveloperError } from '@leyyo/core';

// The option checks of every rule package of leyyo/rule-mono: a wrong option fails where the rule
// is used, as the developer error `leyyo.rule.invalid-option`.
/**
 * Stops a wrong option where the rule is used, so `@MinLength(-1)` fails when the class is defined
 * instead of failing every value.
 */
export function failOption(rule: string, option: string, expected: string): never {
  // The decorator is a param of its own, so every placeholder of the texts names a param.
  const decorator = rule.slice(rule.lastIndexOf('.') + 1);
  // The hint and the fix are written here as they are, so leyyo/site's catalog of the developer
  // errors reads them; optionGuide gives the same texts to the errors wrapped with `from`.
  throw new DeveloperError(
    'leyyo.rule.invalid-option',
    `Wrong ${option} of ${decorator}: it takes ${expected}`,
    {
      rule,
      decorator,
      option,
      expected,
      hint: `${decorator} checks its options where it is used, so a wrong ${option} fails when the class is defined, not on every value.`,
      fix: `Give ${decorator} ${expected} as its ${option} where it is used.`,
    },
  );
}

/** The decorator and the hint and fix of a wrong option of `rule`, as `failOption` writes them. */
function optionGuide(
  rule: string,
  option: string,
  expected: string,
): { decorator: string; hint: string; fix: string } {
  const decorator = rule.slice(rule.lastIndexOf('.') + 1);
  return {
    decorator,
    hint: `${decorator} checks its options where it is used, so a wrong ${option} fails when the class is defined, not on every value.`,
    fix: `Give ${decorator} ${expected} as its ${option} where it is used.`,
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

/** A whole number. */
export function checkInteger(rule: string, value: unknown, option = 'value'): void {
  if (!Number.isInteger(value)) {
    failOption(rule, option, 'a whole number');
  }
}

/** A finite number other than 0. */
export function checkDivisor(rule: string, value: unknown, option = 'value'): void {
  if (!Number.isFinite(value) || value === 0) {
    failOption(rule, option, 'a finite number other than 0');
  }
}

/** Two counts, the first not above the second. */
export function checkCountRange(rule: string, min: unknown, max: unknown): void {
  checkCount(rule, min, 'min');
  checkCount(rule, max, 'max');
  if ((min as number) > (max as number)) {
    failOption(rule, 'min', 'not above max');
  }
}

/** A valid date. */
export function checkDate(rule: string, value: unknown, option = 'value'): void {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    failOption(rule, option, 'a valid date');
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

/** A regular expression, or a text that is one. */
export function checkPattern(rule: string, value: unknown): void {
  if (value instanceof RegExp) {
    return;
  }
  if (typeof value === 'string') {
    try {
      new RegExp(value);
      return;
    } catch (e) {
      throw DeveloperError.from(e, `${rule} got a pattern that is not a regular expression`, {
        $code: 'leyyo.rule.invalid-option',
        rule,
        option: 'value',
        expected: 'a regular expression',
        ...optionGuide(rule, 'value', 'a regular expression'),
      });
    }
  }
  failOption(rule, 'value', 'a regular expression');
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
 * Options a library checks itself: it throws on a wrong one (an unknown locale of the validator
 * library), so a test call with a sample value tells it, and the throw becomes the rule's
 * developer error.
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
