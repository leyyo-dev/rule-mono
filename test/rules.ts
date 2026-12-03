// The helpers the tests of every rule package share: they run a rule through the input pipeline
// of leyyo/core and read what it gives. Only test files import this file.
import { test, vi } from 'vitest';
import { strict as assert } from 'node:assert';
import {
  DeveloperError,
  Field,
  fieldsOf,
  packageGuard,
  parseInput,
  scopeNodeOf,
  ValidationError,
} from '@leyyo/core';
import { testTool } from '@leyyo/core/testing';

/** A field rule (a validator or a pipe) as the tests use it. */
export type FieldDecorator = (value: undefined, context: ClassFieldDecoratorContext) => void;

/** Runs one rule on one value of a field of `type` through the input pipeline; gives the value. */
export function parse(rule: FieldDecorator, value: unknown, type = 'unknown'): unknown {
  class Probe {
    @Field(type)
    @rule
    value: unknown;
  }
  return parseInput<Probe>({ value }, Probe).value;
}

/** The message of the violation of one validator, `undefined` when the value passes. */
export function run(rule: FieldDecorator, value: unknown): string | undefined {
  try {
    parse(rule, value);
    return undefined;
  } catch (e) {
    if (e instanceof ValidationError) {
      return e.items[0]?.message;
    }
    throw e;
  }
}

/** The values among `values` that the validator lets through. */
export function passing(rule: FieldDecorator, values: readonly unknown[]): unknown[] {
  return values.filter((v) => run(rule, v) === undefined);
}

/** The only validator of a field of `type` with `rule`, its field and its node. */
function onlyValidator(rule: FieldDecorator, type: string) {
  class Probe {
    @Field(type)
    @rule
    value: unknown;
  }
  const [field] = fieldsOf(Probe);
  const validator = field?.validators[0];
  const node =
    field === undefined || validator === undefined
      ? undefined
      : scopeNodeOf(field.node, validator.scope);
  if (field === undefined || validator === undefined || node === undefined) {
    throw new TypeError('no validator');
  }
  const context = {
    direction: 'input' as const,
    owner: Probe,
    field: 'value',
    scope: validator.scope,
  };
  return { field, validator, node, context };
}

/** The `json-schema` part the only validator of a field of `type` gives. */
export function part(
  rule: FieldDecorator,
  type: string,
): Readonly<Record<string, unknown>> | undefined {
  const { validator, node, context } = onlyValidator(rule, type);
  return validator.spec.properties?.['json-schema']?.(validator.options, { ...context, node });
}

/** Whether the `pattern` of a part matches `text`, as a JSON Schema validator would test it. */
export function patternMatches(
  schema: Readonly<Record<string, unknown>> | undefined,
  text: string,
): boolean {
  return new RegExp(String(schema?.['pattern']), 'u').test(text);
}

/** The `sample` values of a rule on a field of `type`, and which of them fail the rule there. */
export function checkedSamples(
  rule: FieldDecorator,
  type: string,
): { readonly values: readonly unknown[]; readonly failing: readonly unknown[] } {
  const { field, validator, context } = onlyValidator(rule, type);
  const given = validator.spec.properties?.['sample']?.(validator.options, {
    ...context,
    node: field.node,
  });
  const values = Array.isArray(given?.['values']) ? (given['values'] as unknown[]) : [];
  const failing = values.filter((value) => {
    try {
      parseInput({ value }, context.owner);
      return false;
    } catch (e) {
      if (e instanceof ValidationError) {
        return true;
      }
      throw e;
    }
  });
  return { values, failing };
}

/** What `wrongOption` gives for a wrong `option` of the rule `leyyo.rule.{rule}`. */
export function badOption(
  rule: string,
  option = 'value',
): { code: string; rule: string; option: string } {
  return { code: 'leyyo.rule.invalid-option', rule: `leyyo.rule.${rule}`, option };
}

/** The rule and the option a wrong option names when the decorator is made; `undefined` when it is fine. */
export function wrongOption(
  make: () => FieldDecorator,
): { code: string; rule: unknown; option: unknown } | undefined {
  try {
    make();
    return undefined;
  } catch (e) {
    if (e instanceof DeveloperError) {
      return { code: e.code, rule: e.params['rule'], option: e.params['option'] };
    }
    throw e;
  }
}

/**
 * The two guard tests of a package (`src/guard.ts`, the first import of its entry point), as
 * `[suite.1]` and `[suite.2]` of the calling `describe`: the package is registered under its
 * shared symbol, and a second copy fails with `leyyo.core.package.duplicate`. `resets` are the
 * packages whose registration is forgotten before loading again (the core and the packages of
 * this repository the package loads first).
 */
export function guardTests(
  _suite: string,
  packageName: string,
  load: () => Promise<unknown>,
  resets: readonly string[] = ['@leyyo/core'],
): void {
  test(`[rule-t36] sets its key on globalThis under the shared symbol`, async () => {
    await load();
    assert.equal(
      (globalThis as Record<symbol, unknown>)[Symbol.for(`${packageName}/registry`)],
      true,
    );
    assert.equal(packageGuard.has(packageName), true);
  });

  test(`[rule-t37] importing it again throws the duplicate error with its name`, async () => {
    await load();
    vi.resetModules();
    for (const name of resets) {
      packageGuard.$testReset(name);
    }
    const error = await testTool.rejectionOf(load);
    assert.ok(error instanceof DeveloperError);
    assert.equal(error.code, 'leyyo.core.package.duplicate');
    assert.equal(error.params['packageName'], packageName);
  });
}
