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
