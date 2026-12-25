import { DeveloperError, patternSafety } from '@leyyo/core';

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

/**
 * A regular expression, or a text that is one, that the backtracking engine runs in a time
 * linear or polynomial in the text: a pattern that can take an exponential time (nested repeats,
 * as in `(a+)+`) runs on the callers' text and lets a short input block the event loop, so it is
 * refused when the rule is made (`patternSafety` of `@leyyo/core`, rule-226), unless the developer
 * measured it (`isChecked`).
 * @throws {DeveloperError} `leyyo.rule.invalid-option`, `leyyo.rule.unsafe-pattern`.
 */
export function checkPattern(
  rule: string,
  value: unknown,
  { isChecked = false }: { readonly isChecked?: boolean } = {},
): void {
  if (value instanceof RegExp) {
    checkSafety(rule, value, isChecked);
    return;
  }
  if (typeof value === 'string') {
    try {
      new RegExp(value);
    } catch (e) {
      throw DeveloperError.from(e, `${rule} got a pattern that is not a regular expression`, {
        $code: 'leyyo.rule.invalid-option',
        rule,
        option: 'value',
        expected: 'a regular expression',
        ...optionGuide(rule, 'value', 'a regular expression'),
      });
    }
    checkSafety(rule, value, isChecked);
    return;
  }
  failOption(rule, 'value', 'a regular expression');
}

/** Refuses a pattern that can take a time exponential in the text (rule-226). */
function checkSafety(rule: string, pattern: string | RegExp, isChecked: boolean): void {
  const problem = isChecked ? undefined : patternSafety.problemOf(pattern);
  if (problem === undefined) {
    return;
  }
  throw new DeveloperError(
    'leyyo.rule.unsafe-pattern',
    `${rule} got a pattern that can block the event loop: ${problem}`,
    {
      rule,
      option: 'value',
      pattern: String(pattern),
      hint: "The pattern runs on the callers' text in the backtracking engine of JavaScript; with nested repeats or overlapping alternatives a short input can take minutes, a length limit before it does not help.",
      fix: 'Write each part of a repeat so the next iteration cannot start with what its last repeat takes: ^[a-z]+(-[a-z]+)*$ instead of ^([a-z]+-?)*$, (a|b)* instead of (a|ab)*, and no backreferences. When you measured the pattern with long texts that almost match, say so: { pattern, checked: { reason: "2 ms on 100,000 characters that almost match" } }.',
    },
  );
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
