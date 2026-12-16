import { describe, test } from 'vitest';
import { strict as assert } from 'node:assert';
import { testMatch, testTool } from '@leyyo/core/testing';
import { DeveloperError, RuleViolationError, ValidationError } from '@leyyo/core';
import { guardSuite } from '@leyyo/test/vitest';
import { z } from '@leyyo/rule-zod';
import { standardValidator, type StandardSchema } from '@leyyo/rule-standard';

/** A schema of a library of its own: a text of at least `min` characters, checked later or at once. */
function textSchema(min: number, isAsync = false): StandardSchema<unknown, string> {
  const validate = (value: unknown) =>
    typeof value === 'string' && value.length >= min
      ? { value }
      : {
          issues: [{ message: `at least ${String(min)} characters`, path: [{ key: 'title' }, 0] }],
        };
  return {
    '~standard': {
      version: 1,
      vendor: 'acme',
      validate: (value) => (isAsync ? Promise.resolve(validate(value)) : validate(value)),
    },
  };
}

/** The violations of a failed parse, as their paths, rules and messages. */
function violationsOf(error: unknown): unknown[] {
  assert.ok(error instanceof ValidationError, 'expected a ValidationError');
  return error.items.map((item) => {
    assert.ok(item instanceof RuleViolationError);
    return [item.params['path'], item.params['rule'], item.message];
  });
}

guardSuite(4, '@leyyo/rule-standard', () => import('@leyyo/rule-standard'));

describe('standardValidator', () => {
  test('[rule-t234] parse gives the value of a schema of any library back', () => {
    assert.equal(standardValidator.parse(textSchema(2), 'ok'), 'ok');
    const Order = z.object({ id: z.string(), amount: z.coerce.number() });
    const order: { id: string; amount: number } = standardValidator.parse(Order, {
      id: 'a',
      amount: '3',
    });
    testMatch.same(order, { id: 'a', amount: 3 });
  });

  test('[rule-t235] issues become the items of one ValidationError, with their paths and the vendor as the rule', () => {
    testMatch.same(
      violationsOf(testTool.errorOf(() => standardValidator.parse(textSchema(5), 'no'))),
      [['$.title[0]', 'leyyo.rule.standard.acme', 'at least 5 characters']],
    );
    const Order = z.object({ id: z.string(), lines: z.array(z.object({ sku: z.string() })) });
    const violations = violationsOf(
      testTool.errorOf(() => standardValidator.parse(Order, { id: 1, lines: [{ sku: 2 }] })),
    );
    testMatch.same(
      violations.map((v) => (v as unknown[]).slice(0, 2)),
      [
        ['$.id', 'leyyo.rule.standard.zod'],
        ['$.lines[0].sku', 'leyyo.rule.standard.zod'],
      ],
    );
  });

  test('[rule-t236] parseAsync waits for a schema that answers a promise; parse refuses it', async () => {
    assert.equal(await standardValidator.parseAsync(textSchema(2, true), 'ok'), 'ok');
    assert.equal(await standardValidator.parseAsync(textSchema(2), 'ok'), 'ok');
    testMatch.same(
      violationsOf(
        await testTool.rejectionOf(standardValidator.parseAsync(textSchema(5, true), 'no')),
      ),
      [['$.title[0]', 'leyyo.rule.standard.acme', 'at least 5 characters']],
    );
    const error = testTool.errorOf(() => standardValidator.parse(textSchema(2, true), 'ok'));
    assert.ok(error instanceof DeveloperError);
    assert.equal(error.code, 'leyyo.rule.standard.async-schema');
  });

  test('[rule-t237] a value without ~standard.validate is a developer error', () => {
    for (const value of [undefined, null, {}, { '~standard': {} }, 'text']) {
      assert.equal(
        testTool.codeOf(() => standardValidator.parse(value as unknown as StandardSchema, 1)),
        'leyyo.rule.standard.not-standard-schema',
      );
    }
  });

  test('[rule-t238] schemaPart is the JSON Schema of a library that writes one, else undefined', () => {
    assert.equal(standardValidator.schemaPart(textSchema(2)), undefined);
    const withSchema: StandardSchema = {
      '~standard': {
        ...textSchema(2)['~standard'],
        jsonSchema: {
          input: ({ target }) => ({ $schema: target, type: 'string', minLength: 2 }),
          output: () => ({ type: 'string' }),
        },
      },
    };
    testMatch.same(standardValidator.schemaPart(withSchema), { type: 'string', minLength: 2 });
    const failing: StandardSchema = {
      '~standard': {
        ...textSchema(2)['~standard'],
        jsonSchema: {
          input: () => {
            throw new TypeError('a transform has no JSON Schema');
          },
          output: () => ({}),
        },
      },
    };
    assert.equal(standardValidator.schemaPart(failing), undefined);
  });

  test('[rule-t239] convert turns issues given elsewhere into the ValidationError; a symbol key is written out', () => {
    const error = standardValidator.convert(
      [{ message: 'bad' }, { message: 'worse', path: [Symbol('tag'), 'x'] }],
      'valibot',
    );
    testMatch.same(violationsOf(error), [
      ['$', 'leyyo.rule.standard.valibot', 'bad'],
      ['$["Symbol(tag)"].x', 'leyyo.rule.standard.valibot', 'worse'],
    ]);
  });
});
