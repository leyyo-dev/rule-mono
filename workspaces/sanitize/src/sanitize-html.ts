import { definePipe } from '@leyyo/core';
import sanitize from 'sanitize-html';
import type { SanitizeHtmlOptions } from '@leyyo/rule-types';

/**
 * Cleans HTML of a text field before it is validated, by an allow list (`sanitize-html`): every
 * tag and attribute not allowed is removed, scripts and event handlers too unless the options list
 * them (`sanitize-html` keeps an allowed `script` tag or `onclick` attribute). Without options the
 * text keeps no tag at all: `@SanitizeHtml() @Field('leyyo.core.PlainText') comment!: string`; with them, a
 * rich text: `@SanitizeHtml({ allowedTags: ['b', 'i', 'a'], allowedAttributes: { a: ['href'] } })`.
 */
export const SanitizeHtml = definePipe<SanitizeHtmlOptions | undefined>({
  fqn: 'leyyo.rule.SanitizeHtml',
  mode: 'beforeValidate',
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
