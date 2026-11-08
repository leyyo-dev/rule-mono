import { definePipe } from '@leyyo/core';
import sanitize from 'sanitize-html';

/** What `@SanitizeHtml` keeps; everything else is removed. */
export interface SanitizeHtmlOptions {
  /** Tags kept (`['b', 'i', 'a']`); none by default, so every tag is removed. */
  readonly allowedTags?: readonly string[];
  /** Attributes kept, by tag (`{ a: ['href'] }`); none by default. */
  readonly allowedAttributes?: Readonly<Record<string, readonly string[]>>;
  /** URL schemes kept in links; `http`, `https` and `mailto` by default. */
  readonly allowedSchemes?: readonly string[];
}

/**
 * Cleans HTML of a text field before it is validated, by an allow list (`sanitize-html`): every
 * tag and attribute not allowed is removed, scripts and event handlers always. Without options the
 * text keeps no tag at all: `@SanitizeHtml() @Field('text') comment!: string`; with them, a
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
