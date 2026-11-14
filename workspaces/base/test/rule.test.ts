import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DeveloperError, resolveType } from '@leyyo/core';
import {
  always,
  byKind,
  checkByCall,
  checkCount,
  checkCountRange,
  checkFlag,
  checkOneOf,
  checkPattern,
  failOption,
  firstOfEqual,
  isEqual,
  isJsonValue,
  isPlainObject,
  samples,
  TrimSideItems,
} from '@leyyo/rule';
import en from '../src/assets/i18n/en.json' with { type: 'json' };
import { guardTests } from '../../../test/rules.ts';

/** The params of the developer error `call` throws; `undefined` when it does not throw. */
function failed(call: () => void): Readonly<Record<string, unknown>> | undefined {
  try {
    call();
    return undefined;
  } catch (e) {
    if (e instanceof DeveloperError) {
      return { code: e.code, ...e.params };
    }
    throw e;
  }
}

describe('[6.1] package', () => {
  guardTests('6.1', '@leyyo/rule', () => import('@leyyo/rule'));

  it('[6.1.3] depends on no other workspace of the repository', () => {
    const manifest = JSON.parse(
      readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
    ) as {
      peerDependencies?: Record<string, string>;
      dependencies?: Record<string, string>;
    };
    const names = Object.keys({ ...manifest.peerDependencies, ...manifest.dependencies });
    expect(names.filter((n) => n.startsWith('@leyyo/rule'))).toEqual([]);
  });
});

describe('[6.2] option checks', () => {
  it('[6.2.1] a wrong option is leyyo.rule.invalid-option with the rule, the option, a hint and a fix', () => {
    const params = failed(() =>
      failOption('leyyo.rule.MinLength', 'value', 'an integer, 0 or more'),
    );
    expect(params).toMatchObject({
      code: 'leyyo.rule.invalid-option',
      rule: 'leyyo.rule.MinLength',
      option: 'value',
      expected: 'an integer, 0 or more',
      fix: 'Give MinLength an integer, 0 or more as its value where it is used.',
    });
    expect(typeof params?.['hint']).toBe('string');
  });

  it('[6.2.2] the checks pass good options and refuse wrong ones', () => {
    expect(
      failed(() => {
        checkCount('leyyo.rule.X', 0);
      }),
    ).toBeUndefined();
    expect(
      failed(() => {
        checkCount('leyyo.rule.X', -1);
      }),
    ).toMatchObject({ option: 'value' });
    expect(
      failed(() => {
        checkCountRange('leyyo.rule.X', 3, 1);
      }),
    ).toMatchObject({ option: 'min' });
    expect(
      failed(() => {
        checkFlag('leyyo.rule.X', undefined, 'strict');
      }),
    ).toBeUndefined();
    expect(
      failed(() => {
        checkFlag('leyyo.rule.X', 'yes', 'strict');
      }),
    ).toMatchObject({
      option: 'strict',
    });
    expect(
      failed(() => {
        checkOneOf('leyyo.rule.X', 3, 'alpha', [2, 3]);
      }),
    ).toBeUndefined();
    expect(
      failed(() => {
        checkOneOf('leyyo.rule.X', 4, 'alpha', [2, 3]);
      }),
    ).toMatchObject({
      expected: 'one of 2, 3',
    });
    expect(
      failed(() => {
        checkPattern('leyyo.rule.X', '(');
      }),
    ).toMatchObject({
      code: 'leyyo.rule.invalid-option',
      expected: 'a regular expression',
    });
  });

  it('[6.2.3] a throw of a library check becomes the developer error of the option', () => {
    const fine = (): void => undefined;
    const unknownLocale = (): void => {
      throw new RangeError('unknown locale');
    };
    expect(
      failed(() => {
        checkByCall('leyyo.rule.X', 'locale', 'a known locale', fine);
      }),
    ).toBe(undefined);
    expect(
      failed(() => {
        checkByCall('leyyo.rule.X', 'locale', 'a known locale', unknownLocale);
      }),
    ).toMatchObject({ code: 'leyyo.rule.invalid-option', option: 'locale' });
  });
});

describe('[6.3] literals', () => {
  it('[6.3.1] TrimSide is registered under its FQN and has an en text for each value', () => {
    const all = en as Record<string, Record<string, string> | undefined>;
    expect(resolveType('leyyo.rule.TrimSide').name).toBe('leyyo.rule.TrimSide');
    expect(Object.keys(all['leyyo.rule.TrimSide'] ?? {}).sort()).toEqual([...TrimSideItems].sort());
  });
});

describe('[6.4] values', () => {
  it('[6.4.1] isEqual compares deeply, 5 equals 5n, an invalid date only itself', () => {
    expect(isEqual(5, 5n)).toBe(true);
    expect(isEqual({ a: [1, new Date(0)] }, { a: [1, new Date(0)] })).toBe(true);
    expect(isEqual(new Set([1, 2]), new Set([2, 1]))).toBe(true);
    expect(isEqual(new Date(Number.NaN), new Date(Number.NaN))).toBe(false);
  });

  it('[6.4.2] firstOfEqual marks the first of equal values', () => {
    expect(firstOfEqual([1, 1n, { a: 1 }, { a: 1 }, 2])).toEqual([true, false, true, false, true]);
  });

  it('[6.4.3] isPlainObject takes {} and null-prototype objects only', () => {
    expect(isPlainObject({})).toBe(true);
    expect(isPlainObject(Object.create(null))).toBe(true);
    expect(isPlainObject([])).toBe(false);
    expect(isPlainObject(new Map())).toBe(false);
  });

  it('[6.4.4] isJsonValue takes what JSON writes as it is', () => {
    expect(isJsonValue({ a: [1, 'x', null, true] })).toBe(true);
    expect(isJsonValue(Number.NaN)).toBe(false);
    expect(isJsonValue(new Date(0))).toBe(false);
    expect(isJsonValue(1n)).toBe(false);
  });
});

describe('[6.5] json schema', () => {
  it('[6.5.1] the named properties have the names documents read', () => {
    expect(Object.keys(byKind({ string: () => ({ minLength: 1 }) }))).toEqual(['json-schema']);
    expect(Object.keys(always(() => ({ minimum: 1 })))).toEqual(['json-schema']);
    expect(Object.keys(samples({ string: () => ['TR'] }))).toEqual(['sample']);
  });
});
