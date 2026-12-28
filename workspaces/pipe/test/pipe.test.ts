import { describe, test, vi } from 'vitest';
import { strict as assert } from 'node:assert';
import { testMatch, testTool } from '@leyyo/core/testing';
import { Field, fieldsOf, parseInput, PartialType, transform } from '@leyyo/core';
import {
  AddItems,
  AddKeys,
  AppendEnd,
  AppendStart,
  CropLength,
  CropMax,
  CropMin,
  CropSize,
  Default,
  Divide,
  Extract,
  Floor,
  FromJsonString,
  Lowercase,
  Multiply,
  PadEnd,
  PadStart,
  RemoveItems,
  RemoveKeys,
  RemoveTabs,
  Replace,
  Round,
  Sort,
  SortedKeys,
  Split,
  StripEmptyLines,
  Substring,
  ToJsonString,
  Trim,
  Trunc,
  Distinct,
  Uppercase,
} from '@leyyo/rule-pipe';
import { TrimSideItems } from '@leyyo/rule';
import { collection } from '@leyyo/util-collection';
import {
  badOption as bad,
  guardTests,
  parse as run,
  wrongOption,
  type FieldDecorator,
} from '../../../test/rules.ts';

/** Runs one pipe on every value; a pipe runs again on its own result without a change. */
function each(pipe: FieldDecorator, values: readonly unknown[], type = 'unknown'): unknown[] {
  return values.map((v) => {
    const once = run(pipe, v, type);
    testMatch.same(run(pipe, once, type), once, 'idempotent');
    return once;
  });
}

describe('general', () => {
  test('[rule-t97] Default fills undefined and null before the cast', () => {
    testMatch.same(each(Default(5), [undefined, null, 0, 7], 'leyyo.core.Integer'), [5, 5, 0, 7]);
  });

  test('[rule-t98] FromJsonString reads JSON texts and leaves the rest to the cast', () => {
    testMatch.same(run(FromJsonString(), '{"a":[1]}'), { a: [1] });
    testMatch.same(run(FromJsonString(), '[1,2]', 'leyyo.core.Integer[]'), [1, 2]);
    assert.equal(run(FromJsonString(), 'not json'), 'not json');
  });

  test('[rule-t99] ToJsonString writes the value as JSON in the answer only', () => {
    class Answer {
      @Field('unknown')
      @ToJsonString()
      filter: unknown;
    }
    const answer = Object.assign(new Answer(), { filter: { a: 1 } });
    testMatch.same(transform(answer, 'response'), { filter: '{"a":1}' });
    testMatch.same(parseInput<Answer>({ filter: { a: 1 } }, Answer).filter, { a: 1 });
  });

  test('[rule-t233] a text pipe changes the input unless its use picks the answer; both may stand on one field', () => {
    class ProductView {
      @Field('leyyo.core.PlainText')
      @Lowercase()
      name!: string;
      @Field('leyyo.core.PlainText')
      @Trim()
      @Uppercase(undefined, { mode: 'response' })
      code!: string;
    }
    const given = parseInput<ProductView>({ name: 'Pen', code: ' ab ' }, ProductView);
    testMatch.same([given.name, given.code], ['pen', 'ab']);
    const view = Object.assign(new ProductView(), { name: 'Pen', code: 'ab' });
    // Lowercase without a mode never touches an answer.
    testMatch.same(transform(view, 'response'), { name: 'Pen', code: 'AB' });
    assert.equal(
      testTool.codeOf(() => Default('x', { mode: 'response' })),
      'leyyo.core.pipe.mode-not-allowed',
    );
  });
});

describe('number', () => {
  test('[rule-t100] crops into a range instead of refusing', () => {
    testMatch.same(each(CropMin(0), [-5, 3], 'number'), [0, 3]);
    testMatch.same(each(CropMax(10), [50, 3], 'number'), [10, 3]);
  });

  test('[rule-t101] rounds', () => {
    testMatch.same(each(Floor(), [2.7, -2.2], 'number'), [2, -3]);
    testMatch.same(each(Round(), [2.5, 2.4, -2.5], 'number'), [3, 2, -2]);
    testMatch.same(each(Trunc(), [2.7, -2.7], 'number'), [2, -2]);
  });

  test('[rule-t102] Multiply and Divide convert units; they are not idempotent', () => {
    assert.equal(run(Multiply(1000), 1.5, 'number'), 1500);
    assert.equal(run(Divide(100), 5000, 'number'), 50);
    assert.equal(run(Divide(100), run(Divide(100), 5000, 'number'), 'number'), 0.5);
    assert.equal(run(Multiply(2), 'x'), 'x');
  });
});

describe('string', () => {
  test('[rule-t103] trims and changes case', () => {
    testMatch.same(each(Trim(), [' a ', 'b'], 'leyyo.core.PlainText'), ['a', 'b']);
    testMatch.same(each(Trim('start'), [' a '], 'string'), ['a ']);
    testMatch.same(each(Trim('end'), [' a '], 'string'), [' a']);
    testMatch.same(each(Lowercase(), ['AbC'], 'leyyo.core.PlainText'), ['abc']);
    testMatch.same(each(Lowercase('tr'), ['IŞIK'], 'leyyo.core.PlainText'), ['ışık']);
    testMatch.same(each(Uppercase('tr'), ['istanbul'], 'leyyo.core.PlainText'), ['İSTANBUL']);
  });

  test('[rule-t104] replaces, extracts and cuts', () => {
    testMatch.same(each(Replace({ search: '-' }), ['a-b-c'], 'leyyo.core.PlainText'), ['abc']);
    testMatch.same(
      each(Replace({ search: '-', replacement: '+' }), ['a-b'], 'leyyo.core.PlainText'),
      ['a+b'],
    );
    assert.equal(run(Extract({ start: '[', end: ']' }), 'x[ab]y', 'leyyo.core.PlainText'), 'ab');
    assert.equal(run(Extract({ start: '[', end: ']' }), 'xab', 'leyyo.core.PlainText'), 'xab');
    assert.equal(run(Substring({ start: 0, end: 2 }), 'abcd', 'leyyo.core.PlainText'), 'ab');
    testMatch.same(each(CropLength(3), ['abcdef', 'ab'], 'leyyo.core.PlainText'), ['abc', 'ab']);
  });

  test('[rule-t105] pads and appends once', () => {
    testMatch.same(
      each(PadStart({ length: 4, fill: '0' }), ['7', '12345'], 'leyyo.core.PlainText'),
      ['0007', '12345'],
    );
    testMatch.same(each(PadEnd({ length: 3 }), ['a'], 'leyyo.core.PlainText'), ['a  ']);
    testMatch.same(each(AppendStart('+90'), ['555', '+90555'], 'leyyo.core.PlainText'), [
      '+90555',
      '+90555',
    ]);
    testMatch.same(each(AppendEnd('/'), ['a', 'a/'], 'leyyo.core.PlainText'), ['a/', 'a/']);
  });

  test('[rule-t106] tabs and empty lines', () => {
    testMatch.same(each(RemoveTabs(), ['a\tb'], 'leyyo.core.PlainText'), ['a b']);
    testMatch.same(each(RemoveTabs(''), ['a\tb'], 'leyyo.core.PlainText'), ['ab']);
    testMatch.same(each(StripEmptyLines(), ['a\n\n  \nb', 'a\r\n\r\nb'], 'leyyo.core.PlainText'), [
      'a\nb',
      'a\nb',
    ]);
  });
});

describe('list', () => {
  test('[rule-t107] Split turns a text into a list before the cast', () => {
    testMatch.same(run(Split(','), '1,2,3', 'leyyo.core.Integer[]'), [1, 2, 3]);
    testMatch.same(run(Split(','), '', 'leyyo.core.PlainText[]'), []);
  });

  test('[rule-t108] unique items, sorted items; sets stay sets', () => {
    testMatch.same(each(Distinct(), [[1, 2, 1, { a: 1 }, { a: 1 }]]), [[1, 2, { a: 1 }]]);
    const byId = Distinct({ by: (i) => (i as { id: number }).id });
    testMatch.same(each(byId, [[{ id: 1 }, { id: 1, x: 2 }, { id: 2 }]]), [[{ id: 1 }, { id: 2 }]]);
    testMatch.same(each(Sort(), [[3, 1, 2], ['b', 'a'], new Set([2, 1])]), [
      [1, 2, 3],
      ['a', 'b'],
      new Set([1, 2]),
    ]);
    testMatch.same(each(Sort({ compare: (a, b) => (b as number) - (a as number) }), [[1, 3]]), [
      [3, 1],
    ]);
  });

  test('[rule-t221] never changes its input: lists, sets, maps and objects come back as new ones', () => {
    const cases: [FieldDecorator, () => unknown, string?][] = [
      [Sort(), () => [3, 1, 2]],
      [Sort(), () => new Set([2, 1])],
      [Distinct(), () => [1, 2, 1]],
      [CropSize(1), () => ({ a: 1, b: 2 })],
      [
        CropSize(1),
        () =>
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
      ],
      [RemoveItems([1]), () => new Set([1, 2])],
      [AddItems([3]), () => [1, 2]],
      [RemoveKeys(['a']), () => ({ a: 1, b: 2 })],
      [
        RemoveKeys(['a']),
        () =>
          new Map([
            ['a', 1],
            ['b', 2],
          ]),
      ],
      [AddKeys({ c: 3 }), () => ({ a: 1 })],
      [SortedKeys(), () => ({ b: 1, a: 2 })],
      [Trim.items(), () => [' a ', 'b '], 'string[]'],
      [Lowercase.keys(), () => ({ A: 1 }), 'Record<string, unknown>'],
    ];
    for (const [pipe, make, type] of cases) {
      const input = make();
      const result = run(pipe, input, type);
      testMatch.same(input, make(), 'the input is unchanged');
      assert.notEqual(result, input, 'the result is a new value');
    }
  });

  test('[rule-t109] adds and removes items without changing the input', () => {
    const input = [1, 2];
    testMatch.same(each(AddItems([2, 3]), [input, undefined]), [
      [1, 2, 3],
      [2, 3],
    ]);
    testMatch.same(input, [1, 2]);
    testMatch.same(each(RemoveItems([2]), [[1, 2, 2], new Set([2, 3])]), [[1], new Set([3])]);
    testMatch.same(
      each(CropSize(2), [
        [1, 2, 3],
        { a: 1, b: 2, c: 3 },
        new Map([
          [1, 1],
          [2, 2],
          [3, 3],
        ]),
      ]),
      [
        [1, 2],
        { a: 1, b: 2 },
        new Map([
          [1, 1],
          [2, 2],
        ]),
      ],
    );
  });

  test('[rule-t110] keys of objects and maps', () => {
    testMatch.same(each(AddKeys({ b: 2 }), [{ a: 1, b: 1 }, undefined]), [
      { a: 1, b: 2 },
      { b: 2 },
    ]);
    testMatch.same(each(RemoveKeys(['a']), [{ a: 1, b: 2 }, new Map([['a', 1]])]), [
      { b: 2 },
      new Map(),
    ]);
    testMatch.same(Object.keys(run(SortedKeys(), { b: 1, a: 2 }) as object), ['a', 'b']);
    testMatch.same(
      [
        ...(
          run(
            SortedKeys(),
            new Map([
              ['b', 1],
              ['a', 2],
            ]),
          ) as Map<string, number>
        ).keys(),
      ],
      ['a', 'b'],
    );
  });

  test('[rule-t111] values of another kind stay as they are', () => {
    assert.equal(run(Trim(), 5), 5);
    assert.equal(run(Round(), 'x'), 'x');
    assert.equal(run(Distinct(), 'x'), 'x');
    testMatch.same(run(SortedKeys(), [2, 1]), [2, 1]);
    assert.equal(run(Split(','), 5), 5);
    assert.equal(run(FromJsonString(), 5), 5);
  });
});

describe('options', () => {
  test('[rule-t112] wrong options are refused where the pipe is used', () => {
    testMatch.same(
      wrongOption(() => Divide(0)),
      bad('Divide'),
    );
    testMatch.same(
      wrongOption(() => CropLength(-1)),
      bad('CropLength'),
    );
    testMatch.same(
      wrongOption(() => Substring({ start: 3, end: 1 })),
      bad('Substring', 'end'),
    );
    testMatch.same(
      wrongOption(() => PadStart({ length: 4, fill: '' })),
      bad('PadStart', 'fill'),
    );
    testMatch.same(
      wrongOption(() => Replace({ search: '' })),
      bad('Replace', 'search'),
    );
    assert.equal(
      wrongOption(() => Divide(100)),
      undefined,
    );
  });
});

describe('package', () => {
  guardTests('2.6', '@leyyo/rule-pipe', () => import('@leyyo/rule-pipe'), [
    '@leyyo/core',
    '@leyyo/rule',
  ]);

  test('[rule-t113] Trim takes the sides of TrimSide of @leyyo/rule, and nothing else', () => {
    for (const side of TrimSideItems) {
      assert.equal(
        wrongOption(() => Trim(side)),
        undefined,
      );
    }
    testMatch.same(
      wrongOption(() => Trim('middle' as never)),
      bad('Trim'),
    );
  });
});

describe('json schema', () => {
  /** The `json-schema` part the only pipe of a field gives in `direction`. */
  function part(pipe: FieldDecorator, direction: 'input' | 'output'): unknown {
    class Probe {
      @Field('string[]')
      @pipe
      value: unknown;
    }
    const [field] = fieldsOf(Probe);
    const [only] = [...(field?.pipes.values() ?? [])].flat();
    if (field === undefined || only === undefined) {
      throw new TypeError('no pipe');
    }
    return only.spec.properties?.['json-schema']?.(only.options, {
      direction,
      owner: Probe,
      field: 'value',
      scope: only.scope,
      node: field.node,
    });
  }

  test('[rule-t114] Default gives the default of the input; ToJsonString the text of the answer', () => {
    testMatch.same(part(Default(['a']), 'input'), { default: ['a'] });
    assert.equal(part(Default(['a']), 'output'), undefined);
    assert.equal(part(Default(new Date(0)), 'input'), undefined);
    testMatch.same(part(ToJsonString(), 'output'), {
      type: 'string',
      contentMediaType: 'application/json',
    });
    assert.equal(part(ToJsonString(), 'input'), undefined);
    assert.equal(part(Trim.items(), 'input'), undefined);
  });
});

describe('hardening', () => {
  test('[rule-t115] Default gives every use its own copy of an object default', () => {
    const pipe = Default({ tags: ['a'] });
    const first = run(pipe, undefined) as { tags: string[] };
    first.tags.push('changed');
    testMatch.same(run(pipe, null), { tags: ['a'] });
    assert.notEqual(run(pipe, undefined), first);
    assert.equal(
      wrongOption(() => Default(new Map([['a', 1]]))),
      undefined,
    );
    testMatch.same(
      wrongOption(() => Default(() => 1)),
      bad('Default'),
    );
    testMatch.same(
      wrongOption(() =>
        Default(
          new (class Box {
            size = 1;
          })(),
        ),
      ),
      bad('Default'),
    );
  });

  test('[rule-t217] PartialType drops Default, so a partial update leaves a missing field out', () => {
    class Settings {
      @Field('leyyo.core.Integer')
      @Default(10)
      limit!: number;
      @Field('string')
      @Default('x')
      @Trim()
      name!: string;
    }
    const Patch = PartialType(Settings);
    testMatch.same(parseInput({}, Settings), { limit: 10, name: 'x' });
    const patch = parseInput<Partial<Settings>>({ name: ' y ' }, Patch);
    assert.equal('limit' in patch, false);
    assert.equal(patch.name, 'y');
    assert.equal(parseInput<Partial<Settings>>({ limit: 3 }, Patch).limit, 3);
  });

  test('[rule-t116] Distinct compares in one pass, also for objects', () => {
    const list = Array.from({ length: 2000 }, (_v, index) => ({ id: index % 1000 }));
    const isEqual = vi.spyOn(collection, 'isEqual');
    try {
      assert.equal((run(Distinct(), list) as unknown[]).length, 1000);
      assert.ok(isEqual.mock.calls.length <= 1000);
    } finally {
      isEqual.mockRestore();
    }
    const invalid = [new Date(Number.NaN), new Date(Number.NaN)];
    assert.equal((run(Distinct(), invalid) as unknown[]).length, 2);
  });

  test('[rule-t117] Lowercase and Uppercase take a BCP 47 locale', () => {
    testMatch.same(
      wrongOption(() => Lowercase('not a locale!')),
      bad('Lowercase'),
    );
    testMatch.same(
      wrongOption(() => Uppercase('')),
      bad('Uppercase'),
    );
    assert.equal(
      wrongOption(() => Lowercase('tr')),
      undefined,
    );
    assert.equal(run(Uppercase('tr'), 'i'), 'İ');
  });

  test('[rule-t118] Trim takes only start, end or both', () => {
    testMatch.same(
      wrongOption(() => Trim('x' as never)),
      bad('Trim'),
    );
    assert.equal(
      wrongOption(() => Trim('end')),
      undefined,
    );
    assert.equal(
      wrongOption(() => Trim()),
      undefined,
    );
  });
  test('[rule-t119] ToJsonString writes a bigint as a text; a cycle is a developer error, never a native one', () => {
    class Answer {
      @Field('unknown')
      @ToJsonString()
      filter: unknown;
    }
    const counted = Object.assign(new Answer(), { filter: { total: 12345678901234567890n } });
    testMatch.same(transform(counted, 'response'), { filter: '{"total":"12345678901234567890"}' });
    const cycle: Record<string, unknown> = {};
    cycle['self'] = cycle;
    assert.equal(
      testTool.codeOf(() => transform(Object.assign(new Answer(), { filter: cycle }), 'response')),
      'leyyo.core.pipe.failed',
    );
  });
});
