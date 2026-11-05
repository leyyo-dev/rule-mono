import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DeveloperError,
  packageGuard,
  RuleViolationError,
  UnprocessableContentError,
  ValidationError,
} from '@leyyo/core';
import { validator, z } from '@leyyo/rule-zod';
import en from '../src/assets/i18n/en.json' with { type: 'json' };

/** The ValidationError a failing call throws. */
function failure(fn: () => unknown): ValidationError {
  try {
    fn();
  } catch (e) {
    if (e instanceof ValidationError) {
      return e;
    }
    throw e;
  }
  throw new DeveloperError('test.no-failure');
}

afterEach(() => {
  validator.$testReset();
});

describe('[3.1] package', () => {
  it('[3.1.1] sets its key on globalThis under the shared symbol', () => {
    expect((globalThis as Record<symbol, unknown>)[Symbol.for('@leyyo/rule-zod/registry')]).toBe(
      true,
    );
    expect(packageGuard.has('@leyyo/rule-zod')).toBe(true);
  });

  it('[3.1.2] importing it again throws the duplicate error with its name', async () => {
    vi.resetModules();
    packageGuard.$testReset('@leyyo/core');
    const error = await import('@leyyo/rule-zod').then(
      () => undefined,
      (e: unknown) => e,
    );
    expect((error as DeveloperError).code).toBe('leyyo.core.package.duplicate');
    expect((error as DeveloperError).params['packageName']).toBe('@leyyo/rule-zod');
  });
});

describe('[3.2] parse', () => {
  const User = z.object({
    name: z.string().min(2),
    age: z.number().int().max(150),
    tags: z.array(z.enum(['a', 'b'])),
  });

  it('[3.2.1] gives the parsed value back', () => {
    expect(validator.parse(User, { name: 'Ada', age: 36, tags: ['a'] })).toEqual({
      name: 'Ada',
      age: 36,
      tags: ['a'],
    });
  });

  it('[3.2.2] one RuleViolationError per issue, with the path and the rule, not the value', () => {
    const error = failure(() =>
      validator.parse(User, { name: 'X', age: 'secret-value', tags: ['a', 'c'] }),
    );
    expect(error.items.every((i) => i instanceof RuleViolationError)).toBe(true);
    expect(error.items.map((i) => i.params)).toEqual([
      expect.objectContaining({
        path: '$.name',
        rule: 'leyyo.rule.zod.too_small',
        minimum: 2,
        origin: 'string',
      }),
      expect.objectContaining({ path: '$.age', rule: 'leyyo.rule.zod.invalid_type' }),
      expect.objectContaining({
        path: '$.tags[1]',
        rule: 'leyyo.rule.zod.invalid_value',
        values: ['a', 'b'],
      }),
    ]);
    expect(JSON.stringify(error.items.map((i) => i.params))).not.toContain('secret-value');
    expect(error).toBeInstanceOf(ValidationError);
    expect(error.items[0]).toBeInstanceOf(UnprocessableContentError);
  });

  it('[3.2.3] parseAsync runs async refinements', async () => {
    const Even = z.number().refine((n) => Promise.resolve(n % 2 === 0), 'Must be even');
    await expect(validator.parseAsync(Even, 4)).resolves.toBe(4);
    await expect(validator.parseAsync(Even, 3)).rejects.toBeInstanceOf(ValidationError);
  });
});

describe('[3.3] convert and custom errors', () => {
  it('[3.3.1] convert takes a ZodError caught elsewhere, and nothing else', () => {
    const result = z.string().safeParse(1);
    expect(result.success).toBe(false);
    const error = validator.convert(result.error as z.ZodError);
    expect(error.items[0]?.params).toMatchObject({ path: '$', expected: 'string' });
    expect(() => validator.convert(new Error('x') as unknown as z.ZodError)).toThrow(
      DeveloperError,
    );
  });

  it('[3.3.2] a custom rule keeps its params; onCustomError makes its own error, once', () => {
    const Code = z.string().refine((s) => s.startsWith('X'), {
      message: 'Must start with X',
      params: { prefix: 'X' },
    });
    expect(failure(() => validator.parse(Code, 'a')).items[0]?.params).toMatchObject({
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
    expect(item).not.toBeInstanceOf(RuleViolationError);
    expect(item?.message).toBe('Wrong prefix');
    expect(() => {
      validator.onCustomError(() => undefined);
    }).toThrow(DeveloperError);
  });
});

describe('[3.4] texts', () => {
  it('[3.4.1] every issue code of zod has an en text', () => {
    const texts = (en as Record<string, Record<string, string> | undefined>)[
      'leyyo.rule.zod.error'
    ];
    expect(Object.keys(texts ?? {}).sort()).toEqual([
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

  it('[3.4.2] the rules of the violations are the keys of the texts', () => {
    const error = failure(() =>
      validator.parse(z.object({ a: z.string().min(3) }).strict(), { a: 'x', b: 1 }),
    );
    const texts =
      (en as Record<string, Record<string, string> | undefined>)['leyyo.rule.zod.error'] ?? {};
    for (const item of error.items) {
      const rule = String((item as RuleViolationError).params['rule']);
      expect(rule.startsWith('leyyo.rule.zod.')).toBe(true);
      expect(texts[rule.slice('leyyo.rule.zod.'.length)]).toBeTypeOf('string');
    }
  });
});
