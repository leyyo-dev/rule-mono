import { definePipe } from '@leyyo/core';
import { failOption } from '@leyyo/rule';
import sanitize from 'sanitize-html';
import type { SanitizeHtmlOptions } from '@leyyo/rule-types';
import { FQN } from './leyyo/namespace.ts';

const RULE = FQN.of('SanitizeHtml');
/** Tags that run code or pull in another page; never allowed. */
const UNSAFE_TAGS = new Set([
  'script',
  'style',
  'iframe',
  'frame',
  'frameset',
  'object',
  'embed',
  'base',
  'meta',
  'link',
]);
/** Link schemes that run code; never allowed. */
const UNSAFE_SCHEMES = new Set(['javascript', 'vbscript']);

/** Refuses options that would let code through: an unsafe tag, an `on*` attribute, a script scheme. */
function checkSafe(options: SanitizeHtmlOptions | undefined): void {
  if (options === undefined) {
    return;
  }
  for (const tag of options.allowedTags ?? []) {
    if (UNSAFE_TAGS.has(tag.toLowerCase())) {
      failOption(RULE, 'allowedTags', `no ${[...UNSAFE_TAGS].join(', ')}`);
    }
  }
  for (const names of Object.values(options.allowedAttributes ?? {})) {
    for (const name of names) {
      const lower = name.toLowerCase();
      if (lower.startsWith('on') || lower === 'srcdoc' || lower === '*') {
        failOption(RULE, 'allowedAttributes', 'no event handler (on...), srcdoc or *');
      }
    }
  }
  for (const scheme of options.allowedSchemes ?? []) {
    if (UNSAFE_SCHEMES.has(scheme.toLowerCase())) {
      failOption(RULE, 'allowedSchemes', 'no javascript or vbscript');
    }
  }
}

/**
 * Cleans HTML of a text field before it is validated, by an allow list (`sanitize-html`): every
 * tag and attribute not allowed is removed, scripts and event handlers always. Options that would
 * allow them (a `script`, `style`, `iframe`, `object`, `embed`, `base`, `meta` or `link` tag, an
 * `on*` or `srcdoc` attribute, a `javascript` or `vbscript` link) are refused as
 * `leyyo.rule.invalid-option` when the decorator is made. Without options the
 * text keeps no tag at all: `@SanitizeHtml() @Field('leyyo.core.PlainText') comment!: string`; with them, a
 * rich text: `@SanitizeHtml({ allowedTags: ['b', 'i', 'a'], allowedAttributes: { a: ['href'] } })`.
 */
export const SanitizeHtml = definePipe<SanitizeHtmlOptions | undefined>({
  fqn: FQN.of('SanitizeHtml'),
  mode: 'beforeValidate',
  validate: checkSafe,
  transform: (value, options) =>
    typeof value === 'string'
      ? sanitize(value, {
          allowedTags: [...(options?.allowedTags ?? [])],
          allowedAttributes: Object.fromEntries(
            Object.entries(options?.allowedAttributes ?? {}).map(([tag, names]) => [
              tag,
              [...names],
            ]),
          ),
          allowedSchemes: [...(options?.allowedSchemes ?? ['http', 'https', 'mailto'])],
        })
      : value,
});

export type { SanitizeHtmlOptions } from '@leyyo/rule-types';
