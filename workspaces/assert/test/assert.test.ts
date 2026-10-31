import { afterEach, describe, expect, it, vi } from 'vitest';
import type { TypeMismatchError } from '@leyyo/core';
import {
  BadRequestError,
  BaseError,
  defineLiteral,
  defineUnit,
  DeveloperError,
  Dto,
  Field,
  Fqn,
  packageGuard,
  RuleViolationError,
  ValidationError,
} from '@leyyo/core';
import { assert, type AssertFailure } from '@leyyo/rule-assert';
import { MinLength } from '@leyyo/rule-validator';

defineLiteral(['open', 'closed'], 'com.test.assert.OrderStatus');

@Dto()
@Fqn('com.test.assert.LineDto')
class LineDto {
  @Field('text') @MinLength(2) sku!: string;
  @Field('integer') qty!: number;
}

@Dto()
@Fqn('com.test.assert.OrderDto')
class OrderDto {
  @Field('com.test.assert.OrderStatus') status!: string;
  @Field('List<com.test.assert.LineDto>') lines!: LineDto[];
  @Field('date') createdAt!: Date;
}

/** The error a chain throws; fails the test when it throws nothing. */
function errorOf(run: () => unknown): unknown {
  try {
    run();
  } catch (e) {
    return e;
  }
  throw new TypeError('nothing thrown');
}

/** The problems of a `ValidationError`: class, path and rule. */
function problemsOf(error: unknown): string[] {
  if (!(error instanceof ValidationError)) {
    throw new TypeError('not a ValidationError');
  }
  return error.items.map((i) =>
    i instanceof RuleViolationError
      ? `rule ${i.path} ${String(i.params['rule'])}`
      : `type ${String((i as TypeMismatchError).params['path'])}`,
  );
}

afterEach(() => {
  assert.$testReset();
});

describe('[5.1] type steps', () => {
  it('[5.1.1] checks without converting and gives the value back', () => {
    expect(assert(12, 'limit').integer().value).toBe(12);
    expect(problemsOf(errorOf(() => assert('12', 'limit').integer()))).toEqual(['type $.limit']);
    expect(assert('a', 'name').text().value).toBe('a');
    expect(assert(new Date(0)).date().value).toEqual(new Date(0));
    expect(problemsOf(errorOf(() => assert(1.5).integer()))).toEqual(['type $']);
  });

  it('[5.1.2] type takes expressions and literals by FQN without importing them', () => {
    expect(assert('open', 'status').type('com.test.assert.OrderStatus').value).toBe('open');
    expect(assert('open').type('OrderStatus').value).toBe('open');
    expect(problemsOf(errorOf(() => assert('x', 's').type('com.test.assert.OrderStatus')))).toEqual(
      ['type $.s'],
    );
    expect(assert(new Map([['a', 1]])).type('Map<text, integer>').ok).toBe(true);
  });

  it('[5.1.3] function and class', () => {
    expect(assert(() => 1).function().ok).toBe(true);
    expect(assert(LineDto).class().value).toBe(LineDto);
    expect(problemsOf(errorOf(() => assert(String, 'c').class()))).toEqual(['type $.c']);
    expect(problemsOf(errorOf(() => assert(1).function()))).toEqual(['type $']);
  });

  it('[5.1.4] a type of a unit not loaded yet names the unit', () => {
    defineUnit('com.test.assert.lazy', {
      entries: { 'com.test.assert.LazyDto': () => Promise.resolve({}) },
    });
    const error = errorOf(() => assert({}).type('com.test.assert.LazyDto'));
    expect(error).toBeInstanceOf(DeveloperError);
    expect((error as DeveloperError).code).toBe('leyyo.rule.assert.unit-not-loaded');
    expect((error as DeveloperError).params['unit']).toBe('com.test.assert.lazy');
    expect((errorOf(() => assert({}).type('com.test.assert.Nothing')) as DeveloperError).code).toBe(
      'leyyo.core.type.unknown',
    );
  });
});

describe('[5.2] DTOs', () => {
  const body = {
    status: 'open',
    lines: [{ sku: 'ab', qty: '2' }],
    createdAt: '2026-10-31T10:00:00Z',
  };

  it('[5.2.1] runs the input pipeline: JSON values are converted, the value is the instance', () => {
    const order = assert(body, 'order').type<OrderDto>('com.test.assert.OrderDto').value;
    expect(order).toBeInstanceOf(OrderDto);
    expect(order.lines[0]?.qty).toBe(2);
    expect(order.createdAt).toEqual(new Date('2026-10-31T10:00:00Z'));
  });

  it('[5.2.2] every problem comes at its path below the name', () => {
    const error = errorOf(() =>
      assert({ ...body, status: 'x', lines: [{ sku: 'a', qty: 'z' }] }, 'order').type(OrderDto),
    );
    expect(problemsOf(error)).toEqual([
      'type $.order.status',
      'type $.order.lines[0].qty',
      'rule $.order.lines[0].sku leyyo.rule.MinLength',
    ]);
  });

  it('[5.2.3] generic types and lists of DTOs', () => {
    const lines = assert([{ sku: 'ab', qty: 1 }], 'lines').type<LineDto[]>(
      'com.test.assert.LineDto[]',
    ).value;
    expect(lines[0]).toBeInstanceOf(LineDto);
    expect(problemsOf(errorOf(() => assert([{ sku: 'ab' }], 'lines').array(LineDto)))).toEqual([
      'type $.lines[0].qty',
    ]);
  });
});

describe('[5.3] rule steps', () => {
  it('[5.3.1] run the validators with their messages and FQNs', () => {
    expect(assert(5, 'limit').integer().between({ min: 1, max: 9 }).value).toBe(5);
    const error = errorOf(() => assert(50, 'limit').integer().between({ min: 1, max: 9 }));
    expect(problemsOf(error)).toEqual(['rule $.limit leyyo.rule.Between']);
    expect(assert('550e8400-e29b-41d4-a716-446655440000').uuid().ok).toBe(true);
    expect(assert('#fff').hexColor().ok).toBe(true);
    expect(assert('a@b.co').email().ok).toBe(true);
  });

  it('[5.3.2] rule takes any validator with its scope', () => {
    expect(problemsOf(errorOf(() => assert(['ab', 'c'], 'tags').rule(MinLength.items(2))))).toEqual(
      ['rule $.tags[1] leyyo.rule.MinLength'],
    );
    expect((errorOf(() => assert('a').rule(Field('text'))) as DeveloperError).code).toBe(
      'leyyo.core.rule.not-validator',
    );
  });
});

describe('[5.4] optional, each, oneOf', () => {
  it('[5.4.1] optional lets undefined pass and skips the rest', () => {
    expect(assert(undefined, 'port').optional().integer().port().value).toBeUndefined();
    expect(problemsOf(errorOf(() => assert(null, 'port').optional().integer()))).toEqual([
      'type $.port',
    ]);
  });

  it('[5.4.2] each checks every item at its own path', () => {
    expect(
      assert(['ab', 'cd'])
        .array()
        .each((i) => i.text().minLength(2)).ok,
    ).toBe(true);
    expect(problemsOf(errorOf(() => assert(['ab', 1], 'tags').each((i) => i.text())))).toEqual([
      'type $.tags[1]',
    ]);
    expect(problemsOf(errorOf(() => assert(5, 'tags').each((i) => i.text())))).toEqual([
      'type $.tags',
    ]);
    expect(assert.check(new Set(['a', 1])).each((i) => i.text()).ok).toBe(false);
  });

  it('[5.4.3] oneOf passes on any branch and reports every branch otherwise', () => {
    expect(
      assert(5).oneOf(
        (i) => i.text(),
        (i) => i.integer(),
      ).value,
    ).toBe(5);
    expect(
      problemsOf(
        errorOf(() =>
          assert(true, 'id').oneOf(
            (i) => i.text(),
            (i) => i.integer(),
          ),
        ),
      ),
    ).toEqual(['type $.id', 'type $.id']);
    expect((errorOf(() => assert(1).oneOf((i) => i.text())) as DeveloperError).code).toBe(
      'leyyo.rule.assert.one-of-branches',
    );
  });
});

describe('[5.5] modes', () => {
  it('[5.5.1] check answers a boolean and has no value after a failure', () => {
    expect(assert.check('x').integer().ok).toBe(false);
    expect(assert.check(1).integer().positive().ok).toBe(true);
    expect((errorOf(() => assert.check('x').integer().value) as DeveloperError).code).toBe(
      'leyyo.rule.assert.failed-value',
    );
  });

  it('[5.5.2] dev throws a developer error with the key, without a status', () => {
    const error = errorOf(() => assert.dev('sales.order.invalid-port', 'x', 'port').integer());
    expect(error).toBeInstanceOf(DeveloperError);
    expect((error as DeveloperError).code).toBe('sales.order.invalid-port');
    expect((error as DeveloperError).params).toMatchObject({
      name: 'port',
      path: '$.port',
      kind: 'type',
    });
    expect((error as DeveloperError).params['$status']).toBeUndefined();
    expect((error as DeveloperError).$causes[0]).toBeInstanceOf(ValidationError);
    expect((errorOf(() => assert.dev('', 1)) as DeveloperError).code).toBe(
      'leyyo.rule.assert.invalid-key',
    );
  });
});

describe('[5.6] onError', () => {
  class LimitError extends BadRequestError {}

  it('[5.6.1] the handler throws its own error and gets what failed, never the value', () => {
    let seen: AssertFailure | undefined;
    assert.onError((_error, failure) => {
      seen = failure;
      throw new LimitError({ field: failure.name });
    });
    expect(errorOf(() => assert(50, 'limit').between({ min: 1, max: 9 }))).toBeInstanceOf(
      LimitError,
    );
    expect(seen).toEqual({
      name: 'limit',
      path: '$.limit',
      kind: 'rule',
      rule: 'leyyo.rule.Between',
      params: expect.objectContaining({ rule: 'leyyo.rule.Between' }) as unknown,
    });
    expect(JSON.stringify(seen)).not.toContain('50');
  });

  it('[5.6.2] a handler that returns leaves leyyo error; dev and check skip it', () => {
    const handler = vi.fn();
    assert.onError(handler);
    expect(errorOf(() => assert('x').integer())).toBeInstanceOf(ValidationError);
    errorOf(() => assert.dev('sales.x', 'x').integer());
    assert.check('x').integer();
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0]?.[1]).toMatchObject({ kind: 'type', type: 'integer' });
  });

  it('[5.6.3] set once; a native error of the handler becomes a developer error', () => {
    assert.onError(() => {
      throw new TypeError('boom');
    });
    expect(
      (
        errorOf(() => {
          assert.onError(() => undefined);
        }) as DeveloperError
      ).code,
    ).toBe('leyyo.rule.assert.handler-set');
    const error = errorOf(() => assert('x').integer());
    expect(error).toBeInstanceOf(BaseError);
    expect((error as DeveloperError).code).toBe('leyyo.rule.assert.native-error');
  });

  it('[5.6.4] a DTO failure is of kind dto with its type', () => {
    const handler = vi.fn();
    assert.onError(handler);
    errorOf(() => assert({}, 'order').type(OrderDto));
    expect(handler.mock.calls[0]?.[1]).toMatchObject({
      kind: 'dto',
      type: 'com.test.assert.OrderDto',
      path: '$.order.status',
    });
  });
});

describe('[5.7] package', () => {
  it('[5.7.1] sets its key on globalThis under the shared symbol', () => {
    expect((globalThis as Record<symbol, unknown>)[Symbol.for('@leyyo/rule-assert/registry')]).toBe(
      true,
    );
  });

  it('[5.7.2] importing it again throws the duplicate error with its name', async () => {
    vi.resetModules();
    for (const name of [
      '@leyyo/core',
      '@leyyo/rule-zod',
      '@leyyo/rule-validator',
      '@leyyo/rule-format',
    ]) {
      packageGuard.$testReset(name);
    }
    const error = await import('@leyyo/rule-assert').then(
      () => undefined,
      (e: unknown) => e,
    );
    expect((error as DeveloperError).code).toBe('leyyo.core.package.duplicate');
    expect((error as DeveloperError).params['packageName']).toBe('@leyyo/rule-assert');
  });
});
