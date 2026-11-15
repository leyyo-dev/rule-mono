import { describe, expect, it, vi } from 'vitest';
import { DeveloperError, Field, fieldsOf, parseInput, transform } from '@leyyo/core';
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
  Unique,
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
    expect(run(pipe, once, type), 'idempotent').toEqual(once);
    return once;
  });
}

describe('[2.1] general', () => {
  it('[2.1.1] Default fills undefined and null before the cast', () => {
    expect(each(Default(5), [undefined, null, 0, 7], 'integer')).toEqual([5, 5, 0, 7]);
  });

  it('[2.1.2] FromJsonString reads JSON texts and leaves the rest to the cast', () => {
    expect(run(FromJsonString(), '{"a":[1]}')).toEqual({ a: [1] });
    expect(run(FromJsonString(), '[1,2]', 'integer[]')).toEqual([1, 2]);
    expect(run(FromJsonString(), 'not json')).toBe('not json');
  });

  it('[2.1.3] ToJsonString writes the value as JSON in the answer only', () => {
    class Answer {
      @Field('unknown') @ToJsonString() filter: unknown;
    }
    const answer = Object.assign(new Answer(), { filter: { a: 1 } });
    expect(transform(answer, 'response')).toEqual({ filter: '{"a":1}' });
    expect(parseInput<Answer>({ filter: { a: 1 } }, Answer).filter).toEqual({ a: 1 });
  });
});

describe('[2.2] number', () => {
  it('[2.2.1] crops into a range instead of refusing', () => {
    expect(each(CropMin(0), [-5, 3], 'number')).toEqual([0, 3]);
    expect(each(CropMax(10), [50, 3], 'number')).toEqual([10, 3]);
  });

  it('[2.2.2] rounds', () => {
    expect(each(Floor(), [2.7, -2.2], 'number')).toEqual([2, -3]);
    expect(each(Round(), [2.5, 2.4, -2.5], 'number')).toEqual([3, 2, -2]);
    expect(each(Trunc(), [2.7, -2.7], 'number')).toEqual([2, -2]);
  });

  it('[2.2.3] Multiply and Divide convert units; they are not idempotent', () => {
    expect(run(Multiply(1000), 1.5, 'number')).toBe(1500);
    expect(run(Divide(100), 5000, 'number')).toBe(50);
    expect(run(Divide(100), run(Divide(100), 5000, 'number'), 'number')).toBe(0.5);
    expect(run(Multiply(2), 'x')).toBe('x');
  });
});

describe('[2.3] string', () => {
  it('[2.3.1] trims and changes case', () => {
    expect(each(Trim(), [' a ', 'b'], 'text')).toEqual(['a', 'b']);
    expect(each(Trim('start'), [' a '], 'string')).toEqual(['a ']);
    expect(each(Trim('end'), [' a '], 'string')).toEqual([' a']);
    expect(each(Lowercase(), ['AbC'], 'text')).toEqual(['abc']);
    expect(each(Lowercase('tr'), ['IŞIK'], 'text')).toEqual(['ışık']);
    expect(each(Uppercase('tr'), ['istanbul'], 'text')).toEqual(['İSTANBUL']);
  });

  it('[2.3.2] replaces, extracts and cuts', () => {
    expect(each(Replace({ search: '-' }), ['a-b-c'], 'text')).toEqual(['abc']);
    expect(each(Replace({ search: '-', replacement: '+' }), ['a-b'], 'text')).toEqual(['a+b']);
    expect(run(Extract({ start: '[', end: ']' }), 'x[ab]y', 'text')).toBe('ab');
    expect(run(Extract({ start: '[', end: ']' }), 'xab', 'text')).toBe('xab');
    expect(run(Substring({ start: 0, end: 2 }), 'abcd', 'text')).toBe('ab');
    expect(each(CropLength(3), ['abcdef', 'ab'], 'text')).toEqual(['abc', 'ab']);
  });

  it('[2.3.3] pads and appends once', () => {
    expect(each(PadStart({ length: 4, fill: '0' }), ['7', '12345'], 'text')).toEqual([
      '0007',
      '12345',
    ]);
    expect(each(PadEnd({ length: 3 }), ['a'], 'text')).toEqual(['a  ']);
    expect(each(AppendStart('+90'), ['555', '+90555'], 'text')).toEqual(['+90555', '+90555']);
    expect(each(AppendEnd('/'), ['a', 'a/'], 'text')).toEqual(['a/', 'a/']);
  });

  it('[2.3.4] tabs and empty lines', () => {
    expect(each(RemoveTabs(), ['a\tb'], 'text')).toEqual(['a b']);
    expect(each(RemoveTabs(''), ['a\tb'], 'text')).toEqual(['ab']);
    expect(each(StripEmptyLines(), ['a\n\n  \nb', 'a\r\n\r\nb'], 'text')).toEqual(['a\nb', 'a\nb']);
  });
});

describe('[2.4] list', () => {
  it('[2.4.1] Split turns a text into a list before the cast', () => {
    expect(run(Split(','), '1,2,3', 'integer[]')).toEqual([1, 2, 3]);
    expect(run(Split(','), '', 'text[]')).toEqual([]);
  });

  it('[2.4.2] unique items, sorted items; sets stay sets', () => {
    expect(each(Unique(), [[1, 2, 1, { a: 1 }, { a: 1 }]])).toEqual([[1, 2, { a: 1 }]]);
    const byId = Unique({ by: (i) => (i as { id: number }).id });
    expect(each(byId, [[{ id: 1 }, { id: 1, x: 2 }, { id: 2 }]])).toEqual([[{ id: 1 }, { id: 2 }]]);
    expect(each(Sort(), [[3, 1, 2], ['b', 'a'], new Set([2, 1])])).toEqual([
      [1, 2, 3],
      ['a', 'b'],
      new Set([1, 2]),
    ]);
    expect(each(Sort({ compare: (a, b) => (b as number) - (a as number) }), [[1, 3]])).toEqual([
      [3, 1],
    ]);
  });

  it('[2.4.3] adds and removes items without changing the input', () => {
    const input = [1, 2];
    expect(each(AddItems([2, 3]), [input, undefined])).toEqual([
      [1, 2, 3],
      [2, 3],
    ]);
    expect(input).toEqual([1, 2]);
    expect(each(RemoveItems([2]), [[1, 2, 2], new Set([2, 3])])).toEqual([[1], new Set([3])]);
    expect(
      each(CropSize(2), [
        [1, 2, 3],
        { a: 1, b: 2, c: 3 },
        new Map([
          [1, 1],
          [2, 2],
          [3, 3],
        ]),
      ]),
    ).toEqual([
      [1, 2],
      { a: 1, b: 2 },
      new Map([
        [1, 1],
        [2, 2],
      ]),
    ]);
  });

  it('[2.4.4] keys of objects and maps', () => {
    expect(each(AddKeys({ b: 2 }), [{ a: 1, b: 1 }, undefined])).toEqual([
      { a: 1, b: 2 },
      { b: 2 },
    ]);
    expect(each(RemoveKeys(['a']), [{ a: 1, b: 2 }, new Map([['a', 1]])])).toEqual([
      { b: 2 },
      new Map(),
    ]);
    expect(Object.keys(run(SortedKeys(), { b: 1, a: 2 }) as object)).toEqual(['a', 'b']);
    expect([
      ...(
        run(
          SortedKeys(),
          new Map([
            ['b', 1],
            ['a', 2],
          ]),
        ) as Map<string, number>
      ).keys(),
    ]).toEqual(['a', 'b']);
  });

  it('[2.4.5] values of another kind stay as they are', () => {
    expect(run(Trim(), 5)).toBe(5);
    expect(run(Round(), 'x')).toBe('x');
    expect(run(Unique(), 'x')).toBe('x');
    expect(run(SortedKeys(), [2, 1])).toEqual([2, 1]);
    expect(run(Split(','), 5)).toBe(5);
    expect(run(FromJsonString(), 5)).toBe(5);
  });
});

describe('[2.5] options', () => {
  it('[2.5.1] wrong options are refused where the pipe is used', () => {
    expect(wrongOption(() => Divide(0))).toEqual(bad('Divide'));
    expect(wrongOption(() => CropLength(-1))).toEqual(bad('CropLength'));
    expect(wrongOption(() => Substring({ start: 3, end: 1 }))).toEqual(bad('Substring', 'end'));
    expect(wrongOption(() => PadStart({ length: 4, fill: '' }))).toEqual(bad('PadStart', 'fill'));
    expect(wrongOption(() => Replace({ search: '' }))).toEqual(bad('Replace', 'search'));
    expect(wrongOption(() => Divide(100))).toBeUndefined();
  });
});

describe('[2.6] package', () => {
  guardTests('2.6', '@leyyo/rule-pipe', () => import('@leyyo/rule-pipe'), [
    '@leyyo/core',
    '@leyyo/rule',
  ]);

  it('[2.6.3] Trim takes the sides of TrimSide of @leyyo/rule, and nothing else', () => {
    for (const side of TrimSideItems) {
      expect(wrongOption(() => Trim(side))).toBeUndefined();
    }
    expect(wrongOption(() => Trim('middle' as never))).toEqual(bad('Trim'));
  });
});

describe('[2.7] json schema', () => {
  /** The `json-schema` part the only pipe of a field gives in `direction`. */
  function part(pipe: FieldDecorator, direction: 'input' | 'output'): unknown {
    class Probe {
      @Field('string[]') @pipe value: unknown;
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

  it('[2.7.1] Default gives the default of the input; ToJsonString the text of the answer', () => {
    expect(part(Default(['a']), 'input')).toEqual({ default: ['a'] });
    expect(part(Default(['a']), 'output')).toBeUndefined();
    expect(part(Default(new Date(0)), 'input')).toBeUndefined();
    expect(part(ToJsonString(), 'output')).toEqual({
      type: 'string',
      contentMediaType: 'application/json',
    });
    expect(part(ToJsonString(), 'input')).toBeUndefined();
    expect(part(Trim.items(), 'input')).toBeUndefined();
  });
});

describe('[2.8] hardening', () => {
  it('[2.8.1] Default gives every use its own copy of an object default', () => {
    const pipe = Default({ tags: ['a'] });
    const first = run(pipe, undefined) as { tags: string[] };
    first.tags.push('changed');
    expect(run(pipe, null)).toEqual({ tags: ['a'] });
    expect(run(pipe, undefined)).not.toBe(first);
    expect(wrongOption(() => Default(new Map([['a', 1]])))).toBeUndefined();
    expect(wrongOption(() => Default(() => 1))).toEqual(bad('Default'));
    expect(
      wrongOption(() =>
        Default(
          new (class Box {
            size = 1;
          })(),
        ),
      ),
    ).toEqual(bad('Default'));
  });

  it('[2.8.2] Unique compares in one pass, also for objects', () => {
    const list = Array.from({ length: 2000 }, (_v, index) => ({ id: index % 1000 }));
    const isEqual = vi.spyOn(collection, 'isEqual');
    try {
      expect(run(Unique(), list)).toHaveLength(1000);
      expect(isEqual.mock.calls.length).toBeLessThanOrEqual(1000);
    } finally {
      isEqual.mockRestore();
    }
    const invalid = [new Date(Number.NaN), new Date(Number.NaN)];
    expect(run(Unique(), invalid)).toHaveLength(2);
  });

  it('[2.8.3] Lowercase and Uppercase take a BCP 47 locale', () => {
    expect(wrongOption(() => Lowercase('not a locale!'))).toEqual(bad('Lowercase'));
    expect(wrongOption(() => Uppercase(''))).toEqual(bad('Uppercase'));
    expect(wrongOption(() => Lowercase('tr'))).toBeUndefined();
    expect(run(Uppercase('tr'), 'i')).toBe('İ');
  });

  it('[2.8.4] Trim takes only start, end or both', () => {
    expect(wrongOption(() => Trim('x' as never))).toEqual(bad('Trim'));
    expect(wrongOption(() => Trim('end'))).toBeUndefined();
    expect(wrongOption(() => Trim())).toBeUndefined();
  });
  it('[2.8.5] ToJsonString writes a bigint as a text; a cycle is a developer error, never a native one', () => {
    class Answer {
      @Field('unknown') @ToJsonString() filter: unknown;
    }
    const counted = Object.assign(new Answer(), { filter: { total: 12345678901234567890n } });
    expect(transform(counted, 'response')).toEqual({ filter: '{"total":"12345678901234567890"}' });
    const cycle: Record<string, unknown> = {};
    cycle['self'] = cycle;
    let thrown: unknown;
    try {
      transform(Object.assign(new Answer(), { filter: cycle }), 'response');
    } catch (e) {
      thrown = e;
    }
    expect(thrown).toBeInstanceOf(DeveloperError);
    expect((thrown as DeveloperError).code).toBe('leyyo.core.pipe.failed');
  });
});
