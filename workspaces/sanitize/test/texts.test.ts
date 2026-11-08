import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BaseError, DeveloperError } from '@leyyo/core';
import * as sanitize from '@leyyo/rule-sanitize';

const en = JSON.parse(
  readFileSync(new URL('../src/assets/i18n/en.json', import.meta.url), 'utf8'),
) as Record<string, Record<string, unknown>>;

describe('[2.1] en texts', () => {
  it('[2.1.1] every exported error class has a text', () => {
    const texts = en['leyyo.rule.error'] ?? {};
    const exported: unknown[] = Object.values(sanitize);
    const errors = exported.filter(
      (v): v is typeof BaseError =>
        typeof v === 'function' &&
        v.prototype instanceof BaseError &&
        !(v.prototype instanceof DeveloperError),
    );
    expect(errors.length).toBeGreaterThan(0);
    for (const error of errors) {
      expect(typeof texts[error.name] === 'string' && texts[error.name] !== '', error.name).toBe(
        true,
      );
    }
  });
});
