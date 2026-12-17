import { readFileSync } from 'node:fs';
import { describe, test } from 'vitest';
import { testMatch } from '@leyyo/core/testing';
import * as core from '@leyyo/core';
import * as base from '@leyyo/rule';
import * as format from '@leyyo/rule-format';
import * as pipe from '@leyyo/rule-pipe';
import * as sanitize from '@leyyo/rule-sanitize';
import * as validator from '@leyyo/rule-validator';

/** The FQNs of the validators and pipes the packages export. */
function registered(): readonly string[] {
  const fqns = new Set<string>();
  for (const module of [core, base, format, pipe, sanitize, validator]) {
    for (const value of Object.values(module)) {
      if (typeof value !== 'function') {
        continue;
      }
      const def = core.registry.find<{ fqn: string; category?: string }>(value as never);
      if (def?.category === 'validator' || def?.category === 'pipe') {
        fqns.add(def.fqn);
      }
    }
  }
  return [...fqns].sort();
}

/** The FQNs written in a source file of the package. */
function written(file: string, pattern: RegExp): readonly string[] {
  const text = readFileSync(new URL(`../src/${file}`, import.meta.url), 'utf8');
  return [...text.matchAll(pattern)].map((m) => m[1] ?? '').sort();
}

describe('tags and formats against the registry', () => {
  test('[rule-t127] there is one tag for every validator and pipe of the core and leyyo/rule-mono', () => {
    // The class markers of the core are no validators or pipes; leyyo/text-mono checks its own.
    const markers = new Set(['leyyo.core.Strict', 'leyyo.core.AllowExtraProperties']);
    // The built-in formats of the core are written as formats (`formats.ts`), not as tags.
    const formats = new Set(['leyyo.core.PlainText', 'leyyo.core.Integer']);
    const tags = written('tags.ts', /readonly fqn: '([^']+)'/g).filter(
      (f) => !f.startsWith('leyyo.text.') && !markers.has(f),
    );
    testMatch.same(
      tags,
      registered().filter((f) => !formats.has(f)),
    );
  });

  test('[rule-t128] every format type names a validator that exists', () => {
    const known = new Set(registered());
    const formats = written('formats.ts', /(?:Format|Constrained)<\s*'([^']+)'/g);
    testMatch.same(
      // leyyo/text-mono and leyyo/caller-mono define theirs (`leyyo.text.IsCase`,
      // `leyyo.caller.IdempotencyKey`) and check them there; the core registers some it does not
      // export (`leyyo.core.TimeZone`), which `formatOf` finds.
      formats.filter(
        (f) =>
          !known.has(f) &&
          core.formatOf(f) === undefined &&
          !f.startsWith('leyyo.text.') &&
          !f.startsWith('leyyo.caller.'),
      ),
      [],
    );
  });
});
