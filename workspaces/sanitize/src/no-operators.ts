import { defineCheck } from '@leyyo/core';
import { UnsafeKeyError } from './errors/unsafe-key.error.ts';
import { FQN } from './leyyo/namespace.ts';

/** The deepest level of an input that is looked into. */
const MAX_DEPTH = 32;

/**
 * The path of the first key of `value` that starts with `$` or holds a `.`; `undefined` when none.
 * An object deeper than `MAX_DEPTH` cannot be looked into, so its path is answered as unsafe.
 */
function unsafeKeyOf(value: unknown, path: string, depth: number): string | undefined {
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  if (depth > MAX_DEPTH) {
    return path;
  }
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) {
      const found = unsafeKeyOf(item, `${path}[${String(index)}]`, depth + 1);
      if (found !== undefined) {
        return found;
      }
    }
    return undefined;
  }
  for (const [key, item] of Object.entries(value)) {
    const at = path === '' ? key : `${path}.${key}`;
    if (key.startsWith('$') || key.includes('.')) {
      return at;
    }
    const found = unsafeKeyOf(item, at, depth + 1);
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
}

const def = defineCheck({
  fqn: FQN.of('NoOperators'),
  contexts: ['http', 'graphql', 'ws', 'event', 'queue', 'delayed'],
  stage: 'input',
  failure: UnsafeKeyError,
});

def.setCallback((ctx) => {
  const key = unsafeKeyOf(ctx.input, '', 0);
  if (key !== undefined) {
    throw new UnsafeKeyError({ key });
  }
  return true;
});

/**
 * Middleware that refuses an input with a key that starts with `$` or holds a `.` anywhere in it,
 * or with objects nested deeper than 32 levels (they are not looked into), so a MongoDB operator (`{ "password": { "$ne": "" } }`) never reaches a query; it runs after the
 * input is parsed. Typed fields refuse such values already; it guards the free-form ones
 * (`Record<...>`, JSON objects): `@NoOperators()` on a route, or `pipeline.use(registry.get(NoOperators))`.
 */
export const NoOperators = def.factory(() => def.decorate());
