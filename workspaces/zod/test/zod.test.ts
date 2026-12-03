import { afterEach, describe, test } from 'vitest';
import { strict as assert } from 'node:assert';
import { readdirSync, readFileSync } from 'node:fs';
import { testMatch, testTool } from '@leyyo/core/testing';
import {
  DeveloperError,
  RuleViolationError,
  UnprocessableContentError,
  ValidationError,
} from '@leyyo/core';
import { guardSuite } from '@leyyo/test/vitest';
import { validator, z } from '@leyyo/rule-zod';
import en from '../src/assets/i18n/en.json' with { type: 'json' };

/** The ValidationError a failing call throws. */
function failure(fn: () => unknown): ValidationError {
  const error = testTool.errorOf(fn);
  assert.ok(error instanceof ValidationError, 'expected a ValidationError');
  return error;
}

afterEach(() => {
  validator.$testReset();
});

guardSuite(3, '@leyyo/rule-zod', () => import('@leyyo/rule-zod'));

describe('parse', () => {
  const User = z.object({
    name: z.string().min(2),
    age: z.number().int().max(150),
    tags: z.array(z.enum(['a', 'b'])),
  });

  test('[rule-t200] gives the parsed value back', () => {
    testMatch.same(validator.parse(User, { name: 'Ada', age: 36, tags: ['a'] }), {
      name: 'Ada',
      age: 36,
      tags: ['a'],
    });
  });

  test('[rule-t201] one RuleViolationError per issue, with the path and the rule, not the value', () => {
    const error = failure(() =>
      validator.parse(User, { name: 'X', age: 'secret-value', tags: ['a', 'c'] }),
    );
    assert.equal(
      error.items.every((i) => i instanceof RuleViolationError),
      true,
    );
    testMatch.like(
      error.items.map((i) => i.params),
      [
        {
          path: '$.name',
          rule: 'leyyo.rule.zod.too_small',
          minimum: 2,
          origin: 'string',
        },
        { path: '$.age', rule: 'leyyo.rule.zod.invalid_type' },
        {
          path: '$.tags[1]',
          rule: 'leyyo.rule.zod.invalid_value',
          values: ['a', 'b'],
        },
      ],
    );
    assert.ok(!JSON.stringify(error.items.map((i) => i.params)).includes('secret-value'));
    assert.ok(error instanceof ValidationError);
    assert.ok(error.items[0] instanceof UnprocessableContentError);
  });

  test('[rule-t202] parseAsync runs async refinements', async () => {
    const Even = z.number().refine((n) => Promise.resolve(n % 2 === 0), 'Must be even');
    assert.equal(await validator.parseAsync(Even, 4), 4);
    await assert.rejects(validator.parseAsync(Even, 3), ValidationError);
  });
});

describe('convert and custom errors', () => {
  test('[rule-t203] convert takes a ZodError caught elsewhere, and nothing else', () => {
    const result = z.string().safeParse(1);
    assert.equal(result.success, false);
    const error = validator.convert(result.error);
    testMatch.like(error.items[0]?.params, { path: '$', expected: 'string' });
    assert.throws(() => validator.convert(new Error('x') as unknown as z.ZodError), DeveloperError);
  });

  test('[rule-t204] a custom rule keeps its params; onCustomError makes its own error, once', () => {
    const Code = z.string().refine((s) => s.startsWith('X'), {
      message: 'Must start with X',
      params: { prefix: 'X' },
    });
    testMatch.like(failure(() => validator.parse(Code, 'a')).items[0]?.params, {
      rule: 'leyyo.rule.zod.custom',
      prefix: 'X',
      path: '$',
    });
    validator.onCustomError((issue, path) =>
      issue.params?.['prefix'] === 'X'
        ? new UnprocessableContentError('Wrong prefix', { path })
        : undefined,
    );
    const item = failure(() => validator.parse(Code, 'a')).items[0];
    assert.ok(!(item instanceof RuleViolationError));
    assert.equal(item?.message, 'Wrong prefix');
    assert.throws(() => {
      validator.onCustomError(() => undefined);
    }, DeveloperError);
  });
});

describe('texts', () => {
  test('[rule-t205] every issue code of zod has an en text', () => {
    const texts = (en as Record<string, Record<string, string> | undefined>)[
      'leyyo.rule.zod.error'
    ];
    testMatch.same(Object.keys(texts ?? {}).sort(), [
      'custom',
      'invalid_element',
      'invalid_format',
      'invalid_key',
      'invalid_type',
      'invalid_union',
      'invalid_value',
      'not_multiple_of',
      'too_big',
      'too_small',
      'unrecognized_keys',
    ]);
  });

  test('[rule-t206] the rules of the violations are the keys of the texts', () => {
    const error = failure(() =>
      validator.parse(z.object({ a: z.string().min(3) }).strict(), { a: 'x', b: 1 }),
    );
    const texts =
      (en as Record<string, Record<string, string> | undefined>)['leyyo.rule.zod.error'] ?? {};
    for (const item of error.items) {
      const rule = String((item as RuleViolationError).params['rule']);
      assert.equal(rule.startsWith('leyyo.rule.zod.'), true);
      assert.equal(typeof texts[rule.slice('leyyo.rule.zod.'.length)], 'string');
    }
  });
});

describe('package', () => {
  test('[rule-t222] is the only workspace that installs or imports zod', () => {
    const root = new URL('../../../', import.meta.url);
    const workspaces = (
      JSON.parse(readFileSync(new URL('package.json', root), 'utf8')) as { workspaces: string[] }
    ).workspaces;
    const others = workspaces.filter((w) => w !== 'workspaces/zod');
    assert.ok(others.length > 0);
    const fromZod = /from\s+'zod(?:\/[^']*)?'|import\(\s*'zod(?:\/[^']*)?'\s*\)/;
    for (const workspace of others) {
      const dir = new URL(`${workspace}/`, root);
      const manifest = JSON.parse(readFileSync(new URL('package.json', dir), 'utf8')) as Record<
        string,
        Record<string, string> | undefined
      >;
      for (const section of ['dependencies', 'peerDependencies', 'devDependencies']) {
        assert.equal(manifest[section]?.['zod'], undefined, `${workspace} ${section}`);
      }
      const files = readdirSync(new URL('src/', dir), { recursive: true, encoding: 'utf8' });
      for (const file of files.filter((f) => f.endsWith('.ts'))) {
        const text = readFileSync(new URL(`src/${file}`, dir), 'utf8');
        assert.equal(fromZod.test(text), false, `${workspace}/src/${file} imports zod`);
      }
    }
    const rootManifest = JSON.parse(readFileSync(new URL('package.json', root), 'utf8')) as Record<
      string,
      Record<string, string> | undefined
    >;
    assert.equal(rootManifest['devDependencies']?.['zod'], undefined);
  });
});
