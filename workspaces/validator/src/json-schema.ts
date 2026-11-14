// The pattern helpers of the text validators' JSON Schema parts.
/**
 * `text` with the characters of regular expressions escaped, for a `pattern`; only the ones the
 * `u` flag allows to escape, since JSON Schema patterns are tested as Unicode.
 */
export function escapePattern(text: string): string {
  return text.replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * The source of a pattern for the `pattern` keyword; `undefined` when it has flags JSON Schema
 * cannot write (`i`, `m`, `s`). `g` and `y` change nothing for a single test.
 */
export function sourceOf(pattern: string | RegExp): string | undefined {
  if (typeof pattern === 'string') {
    return pattern;
  }
  return pattern.flags.replaceAll(/[gyud]/g, '') === '' ? pattern.source : undefined;
}
