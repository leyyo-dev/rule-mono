import { readFileSync } from 'node:fs';
import { describe, test } from 'vitest';
import { strict as assert } from 'node:assert';
import { testMatch, testTool } from '@leyyo/core/testing';
import { DeveloperError, resolveType } from '@leyyo/core';
import { guardSuite } from '@leyyo/test/vitest';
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

/** The params of the developer error `call` throws; `undefined` when it does not throw. */
function failed(call: () => void): Readonly<Record<string, unknown>> | undefined {
  const error = testTool.errorOf(call);
  if (error === undefined) {
    return undefined;
  }
  assert.ok(error instanceof DeveloperError, 'expected a DeveloperError');
  return { code: error.code, ...error.params };
}

guardSuite(6, '@leyyo/rule', () => import('@leyyo/rule'));

describe('[6.1] package', () => {
  test('[6.1.3] depends on no other workspace of the repository but @leyyo/rule-types', () => {
    const manifest = JSON.parse(
      readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
    ) as {
      peerDependencies?: Record<string, string>;
      dependencies?: Record<string, string>;
    };
    const names = Object.keys({ ...manifest.peerDependencies, ...manifest.dependencies });
    testMatch.same(
      names.filter((n) => n.startsWith('@leyyo/rule')),
      ['@leyyo/rule-types'],
    );
  });
});

describe('[6.2] option checks', () => {
  test('[6.2.1] a wrong option is leyyo.rule.invalid-option with the rule, the option, a hint and a fix', () => {
    const params = failed(() =>
      failOption('leyyo.rule.MinLength', 'value', 'an integer, 0 or more'),
    );
    testMatch.like(params, {
      code: 'leyyo.rule.invalid-option',
      rule: 'leyyo.rule.MinLength',
      option: 'value',
      expected: 'an integer, 0 or more',
      fix: 'Give MinLength an integer, 0 or more as its value where it is used.',
    });
    assert.equal(typeof params?.['hint'], 'string');
  });

  test('[6.2.2] the checks pass good options and refuse wrong ones', () => {
    assert.equal(
      failed(() => {
        checkCount('leyyo.rule.X', 0);
      }),
      undefined,
    );
    testMatch.like(
      failed(() => {
        checkCount('leyyo.rule.X', -1);
      }),
      { option: 'value' },
    );
    testMatch.like(
      failed(() => {
        checkCountRange('leyyo.rule.X', 3, 1);
      }),
      { option: 'min' },
    );
    assert.equal(
      failed(() => {
        checkFlag('leyyo.rule.X', undefined, 'strict');
      }),
      undefined,
    );
    testMatch.like(
      failed(() => {
        checkFlag('leyyo.rule.X', 'yes', 'strict');
      }),
      {
        option: 'strict',
      },
    );
    assert.equal(
      failed(() => {
        checkOneOf('leyyo.rule.X', 3, 'alpha', [2, 3]);
      }),
      undefined,
    );
    testMatch.like(
      failed(() => {
        checkOneOf('leyyo.rule.X', 4, 'alpha', [2, 3]);
      }),
      {
        expected: 'one of 2, 3',
      },
    );
    testMatch.like(
      failed(() => {
        checkPattern('leyyo.rule.X', '(');
      }),
      {
        code: 'leyyo.rule.invalid-option',
        expected: 'a regular expression',
      },
    );
  });

  test('[6.2.3] a throw of a library check becomes the developer error of the option', () => {
    const fine = (): void => undefined;
    const unknownLocale = (): void => {
      throw new RangeError('unknown locale');
    };
    assert.equal(
      failed(() => {
        checkByCall('leyyo.rule.X', 'locale', 'a known locale', fine);
      }),
      undefined,
    );
    testMatch.like(
      failed(() => {
        checkByCall('leyyo.rule.X', 'locale', 'a known locale', unknownLocale);
      }),
      { code: 'leyyo.rule.invalid-option', option: 'locale' },
    );
  });
});

describe('[6.3] literals', () => {
  test('[6.3.1] TrimSide is registered under its FQN and has an en text for each value', () => {
    const all = en as Record<string, Record<string, string> | undefined>;
    assert.equal(resolveType('leyyo.rule.TrimSide').name, 'leyyo.rule.TrimSide');
    testMatch.same(Object.keys(all['leyyo.rule.TrimSide'] ?? {}).sort(), [...TrimSideItems].sort());
  });
});

describe('[6.4] values', () => {
  test('[6.4.1] isEqual compares deeply, 5 equals 5n, an invalid date only itself', () => {
    assert.equal(isEqual(5, 5n), true);
    assert.equal(isEqual({ a: [1, new Date(0)] }, { a: [1, new Date(0)] }), true);
    assert.equal(isEqual(new Set([1, 2]), new Set([2, 1])), true);
    assert.equal(isEqual(new Date(Number.NaN), new Date(Number.NaN)), false);
  });

  test('[6.4.2] firstOfEqual marks the first of equal values', () => {
    testMatch.same(firstOfEqual([1, 1n, { a: 1 }, { a: 1 }, 2]), [true, false, true, false, true]);
  });

  test('[6.4.3] isPlainObject takes {} and null-prototype objects only', () => {
    assert.equal(isPlainObject({}), true);
    assert.equal(isPlainObject(Object.create(null)), true);
    assert.equal(isPlainObject([]), false);
    assert.equal(isPlainObject(new Map()), false);
  });

  test('[6.4.4] isJsonValue takes what JSON writes as it is', () => {
    assert.equal(isJsonValue({ a: [1, 'x', null, true] }), true);
    assert.equal(isJsonValue(Number.NaN), false);
    assert.equal(isJsonValue(new Date(0)), false);
    assert.equal(isJsonValue(1n), false);
  });
});

describe('[6.5] json schema', () => {
  test('[6.5.1] the named properties have the names documents read', () => {
    testMatch.same(Object.keys(byKind({ string: () => ({ minLength: 1 }) })), ['json-schema']);
    testMatch.same(Object.keys(always(() => ({ minimum: 1 }))), ['json-schema']);
    testMatch.same(Object.keys(samples({ string: () => ['TR'] })), ['sample']);
  });
});
