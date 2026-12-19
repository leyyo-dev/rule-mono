import { afterEach, describe, test, vi } from 'vitest';
import { strict as strictAssert } from 'node:assert';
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
  RuleViolationError,
  ValidationError,
} from '@leyyo/core';
import { testMatch, testTool } from '@leyyo/core/testing';
import { assert, type AssertFailure } from '@leyyo/rule-assert';
import { MinLength } from '@leyyo/rule-validator';
import { guardTests } from '../../../test/rules.ts';

defineLiteral(['open', 'closed'], 'com.test.assert.OrderStatus');

@Dto()
@Fqn('com.test.assert.LineDto')
class LineDto {
  @Field('leyyo.core.PlainText')
  @MinLength(2)
  sku!: string;
  @Field('leyyo.core.Integer')
  qty!: number;
}

@Dto()
@Fqn('com.test.assert.OrderDto')
class OrderDto {
  @Field('com.test.assert.OrderStatus')
  status!: string;
  @Field('List<com.test.assert.LineDto>')
  lines!: LineDto[];
  @Field('date')
  createdAt!: Date;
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

describe('type steps', () => {
  test('[rule-t38] checks without converting and gives the value back', () => {
    strictAssert.equal(assert(12, 'limit').integer().value, 12);
    testMatch.same(problemsOf(testTool.errorOf(() => assert('12', 'limit').integer())), [
      'type $.limit',
    ]);
    strictAssert.equal(assert('a', 'name').text().value, 'a');
    testMatch.same(assert(new Date(0)).date().value, new Date(0));
    testMatch.same(problemsOf(testTool.errorOf(() => assert(1.5).integer())), ['type $']);
  });

  test('[rule-t39] type takes expressions and literals by FQN without importing them', () => {
    strictAssert.equal(assert('open', 'status').type('com.test.assert.OrderStatus').value, 'open');
    strictAssert.equal(assert('open').type('OrderStatus').value, 'open');
    testMatch.same(
      problemsOf(testTool.errorOf(() => assert('x', 's').type('com.test.assert.OrderStatus'))),
      ['type $.s'],
    );
    strictAssert.equal(
      assert(new Map([['a', 1]])).type('Map<leyyo.core.PlainText, leyyo.core.Integer>').ok,
      true,
    );
  });

  test('[rule-t40] function and class', () => {
    strictAssert.equal(assert(() => 1).function().ok, true);
    strictAssert.equal(assert(LineDto).class().value, LineDto);
    testMatch.same(problemsOf(testTool.errorOf(() => assert(String, 'c').class())), ['type $.c']);
    testMatch.same(problemsOf(testTool.errorOf(() => assert(1).function())), ['type $']);
  });

  test('[rule-t41] a type of a unit not loaded yet names the unit', () => {
    defineUnit('com.test.assert.lazy', {
      entries: { 'com.test.assert.LazyDto': () => Promise.resolve({}) },
    });
    const error = testTool.errorOf(() => assert({}).type('com.test.assert.LazyDto'));
    strictAssert.ok(error instanceof DeveloperError);
    strictAssert.equal(error.code, 'leyyo.rule.assert.unit-not-loaded');
    strictAssert.equal(error.params['unit'], 'com.test.assert.lazy');
    strictAssert.equal(
      (testTool.errorOf(() => assert({}).type('com.test.assert.Nothing')) as DeveloperError).code,
      'leyyo.core.type.unknown',
    );
  });
});

describe('DTOs', () => {
  const body = {
    status: 'open',
    lines: [{ sku: 'ab', qty: '2' }],
    createdAt: '2026-10-31T10:00:00Z',
  };

  test('[rule-t42] runs the input pipeline: JSON values are converted, the value is the instance', () => {
    const order = assert(body, 'order').type<OrderDto>('com.test.assert.OrderDto').value;
    strictAssert.ok(order instanceof OrderDto);
    strictAssert.equal(order.lines[0]?.qty, 2);
    testMatch.same(order.createdAt, new Date('2026-10-31T10:00:00Z'));
  });

  test('[rule-t43] every problem comes at its path below the name', () => {
    const error = testTool.errorOf(() =>
      assert({ ...body, status: 'x', lines: [{ sku: 'a', qty: 'z' }] }, 'order').type(OrderDto),
    );
    testMatch.same(problemsOf(error), [
      'type $.order.status',
      'type $.order.lines[0].qty',
      'rule $.order.lines[0].sku leyyo.rule.MinLength',
    ]);
  });

  test('[rule-t44] generic types and lists of DTOs', () => {
    const lines = assert([{ sku: 'ab', qty: 1 }], 'lines').type<LineDto[]>(
      'com.test.assert.LineDto[]',
    ).value;
    strictAssert.ok(lines[0] instanceof LineDto);
    testMatch.same(
      problemsOf(testTool.errorOf(() => assert([{ sku: 'ab' }], 'lines').array(LineDto))),
      ['type $.lines[0].qty'],
    );
  });
});

describe('rule steps', () => {
  test('[rule-t45] run the validators with their messages and FQNs', () => {
    strictAssert.equal(assert(5, 'limit').integer().between({ min: 1, max: 9 }).value, 5);
    const error = testTool.errorOf(() => assert(50, 'limit').integer().between({ min: 1, max: 9 }));
    testMatch.same(problemsOf(error), ['rule $.limit leyyo.rule.Between']);
    strictAssert.equal(assert('550e8400-e29b-41d4-a716-446655440000').uuid().ok, true);
    strictAssert.equal(assert('#fff').hexColor().ok, true);
    strictAssert.equal(assert('a@b.co').email().ok, true);
  });

  test('[rule-t279] the network, commerce, i18n and left-out formats have their methods, with their options', () => {
    const chain = assert('x', 'probe');
    const methods = [
      'ipCidr',
      'hostname',
      'jwt',
      'base64Url',
      'jsonText',
      'httpHeaderName',
      'xid',
      'ksuid',
      'emoji',
      'gtin',
      'ean13',
      'upc',
      'isbn',
      'isin',
      'lei',
      'vatNumber',
      'postalCode',
      'cardExpiry',
      'language',
      'subdivision',
      'folder',
      'utf8',
      'localeDate',
    ] as const;
    testMatch.same(
      methods.filter((m) => typeof chain[m] !== 'function'),
      [],
    );
    strictAssert.equal(assert('10.0.0.0/8').ipCidr({ version: 4 }).ok, true);
    strictAssert.equal(assert('34000', 'postalCode').postalCode({ country: 'TR' }).value, '34000');
    strictAssert.equal(assert('31.12.2026').localeDate({ format: 'DD.MM.YYYY' }).ok, true);
    strictAssert.equal(assert.check('/var/data').folder({ absolute: true }).language().ok, false);
    testMatch.same(problemsOf(testTool.errorOf(() => assert('9521234567890', 'barcode').ean13())), [
      'rule $.barcode leyyo.rule.IsEan13',
    ]);
    testMatch.same(
      problemsOf(
        testTool.errorOf(() => assert('82000', 'postalCode').postalCode({ country: 'TR' })),
      ),
      ['rule $.postalCode leyyo.rule.IsPostalCode'],
    );
  });

  test('[rule-t46] rule takes any validator with its scope', () => {
    testMatch.same(
      problemsOf(testTool.errorOf(() => assert(['ab', 'c'], 'tags').rule(MinLength.items(2)))),
      ['rule $.tags[1] leyyo.rule.MinLength'],
    );
    strictAssert.equal(
      (testTool.errorOf(() => assert('a').rule(Field('leyyo.core.PlainText'))) as DeveloperError)
        .code,
      'leyyo.core.rule.not-validator',
    );
  });
});

describe('optional, each, oneOf', () => {
  test('[rule-t47] optional lets undefined pass and skips the rest', () => {
    strictAssert.equal(assert(undefined, 'port').optional().integer().port().value, undefined);
    testMatch.same(problemsOf(testTool.errorOf(() => assert(null, 'port').optional().integer())), [
      'type $.port',
    ]);
  });

  test('[rule-t48] each checks every item at its own path', () => {
    strictAssert.equal(
      assert(['ab', 'cd'])
        .array()
        .each((i) => i.text().minLength(2)).ok,
      true,
    );
    testMatch.same(
      problemsOf(testTool.errorOf(() => assert(['ab', 1], 'tags').each((i) => i.text()))),
      ['type $.tags[1]'],
    );
    testMatch.same(problemsOf(testTool.errorOf(() => assert(5, 'tags').each((i) => i.text()))), [
      'type $.tags',
    ]);
    strictAssert.equal(assert.check(new Set(['a', 1])).each((i) => i.text()).ok, false);
  });

  test('[rule-t49] oneOf passes on any branch and reports every branch otherwise', () => {
    strictAssert.equal(
      assert(5).oneOf(
        (i) => i.text(),
        (i) => i.integer(),
      ).value,
      5,
    );
    testMatch.same(
      problemsOf(
        testTool.errorOf(() =>
          assert(true, 'id').oneOf(
            (i) => i.text(),
            (i) => i.integer(),
          ),
        ),
      ),
      ['type $.id', 'type $.id'],
    );
    strictAssert.equal(
      (testTool.errorOf(() => assert(1).oneOf((i) => i.text())) as DeveloperError).code,
      'leyyo.rule.assert.one-of-branches',
    );
  });
});

describe('modes', () => {
  test('[rule-t50] check answers a boolean and has no value after a failure', () => {
    strictAssert.equal(assert.check('x').integer().ok, false);
    strictAssert.equal(assert.check(1).integer().positive().ok, true);
    strictAssert.equal(
      (testTool.errorOf(() => assert.check('x').integer().value) as DeveloperError).code,
      'leyyo.rule.assert.failed-value',
    );
  });

  test('[rule-t51] dev throws a developer error with the key, without a status', () => {
    const error = testTool.errorOf(() =>
      assert.dev('sales.order.invalid-port', 'x', 'port').integer(),
    );
    strictAssert.ok(error instanceof DeveloperError);
    strictAssert.equal(error.code, 'sales.order.invalid-port');
    testMatch.like(error.params, {
      name: 'port',
      path: '$.port',
      kind: 'type',
    });
    strictAssert.equal(error.params['$status'], undefined);
    strictAssert.ok(error.$causes[0] instanceof ValidationError);
    strictAssert.equal(
      (testTool.errorOf(() => assert.dev('', 1)) as DeveloperError).code,
      'leyyo.rule.assert.invalid-key',
    );
  });
});

describe('developer errors', () => {
  test('[rule-t209] the developer errors of a chain say what happened, with a hint and a fix', () => {
    const errors = [
      testTool.errorOf(() => assert.check('x', 'limit').integer().value),
      testTool.errorOf(() => assert(1, 'id').oneOf((i) => i.text())),
      testTool.errorOf(() => assert.dev('', 1)),
      testTool.errorOf(() => {
        assert.onError('x' as never);
      }),
      testTool.errorOf(() => assert.dev('sales.order.invalid-port', 'x', 'port').integer()),
    ] as DeveloperError[];
    testMatch.same(
      errors.map((e) => [e.code, e.message]),
      [
        [
          'leyyo.rule.assert.failed-value',
          '.value of $.limit is read after a failed step of assert.check',
        ],
        ['leyyo.rule.assert.one-of-branches', 'oneOf of $.id needs two or more branches, not 1'],
        [
          'leyyo.rule.assert.invalid-key',
          'assert.dev takes a developer error key first, not an empty text',
        ],
        ['leyyo.rule.assert.invalid-handler', 'assert.onError takes a function, not string'],
        ['sales.order.invalid-port', '$.port failed a step of assert.dev'],
      ],
    );
    for (const e of errors) {
      strictAssert.equal(typeof e.params['hint'], 'string');
      strictAssert.equal(typeof e.params['fix'], 'string');
    }
  });
});

describe('onError', () => {
  class LimitError extends BadRequestError {}

  test('[rule-t52] the handler throws its own error and gets what failed, never the value', () => {
    let seen: AssertFailure | undefined;
    assert.onError((_error, failure) => {
      seen = failure;
      throw new LimitError({ field: failure.name });
    });
    strictAssert.ok(
      testTool.errorOf(() => assert(50, 'limit').between({ min: 1, max: 9 })) instanceof LimitError,
    );
    testMatch.like(seen, {
      name: 'limit',
      path: '$.limit',
      kind: 'rule',
      rule: 'leyyo.rule.Between',
      params: { rule: 'leyyo.rule.Between' },
    });
    strictAssert.ok(!JSON.stringify(seen).includes('50'));
  });

  test('[rule-t53] a handler that returns leaves leyyo error; dev and check skip it', () => {
    const handler = vi.fn();
    assert.onError(handler);
    strictAssert.ok(testTool.errorOf(() => assert('x').integer()) instanceof ValidationError);
    testTool.errorOf(() => assert.dev('sales.x', 'x').integer());
    assert.check('x').integer();
    strictAssert.equal(handler.mock.calls.length, 1);
    testMatch.like(handler.mock.calls[0]?.[1], { kind: 'type', type: 'leyyo.core.Integer' });
  });

  test('[rule-t54] set once; a native error of the handler becomes a developer error', () => {
    assert.onError(() => {
      throw new TypeError('boom');
    });
    strictAssert.equal(
      (
        testTool.errorOf(() => {
          assert.onError(() => undefined);
        }) as DeveloperError
      ).code,
      'leyyo.rule.assert.handler-set',
    );
    const error = testTool.errorOf(() => assert('x').integer());
    strictAssert.ok(error instanceof BaseError);
    strictAssert.equal((error as DeveloperError).code, 'leyyo.rule.assert.native-error');
  });

  test('[rule-t55] a DTO failure is of kind dto with its type', () => {
    const handler = vi.fn();
    assert.onError(handler);
    testTool.errorOf(() => assert({}, 'order').type(OrderDto));
    testMatch.like(handler.mock.calls[0]?.[1], {
      kind: 'dto',
      type: 'com.test.assert.OrderDto',
      path: '$.order.status',
    });
  });
});

describe('package', () => {
  guardTests('5.7', '@leyyo/rule-assert', () => import('@leyyo/rule-assert'), [
    '@leyyo/core',
    '@leyyo/rule',
    '@leyyo/rule-zod',
    '@leyyo/rule-validator',
    '@leyyo/rule-format',
  ]);
});
