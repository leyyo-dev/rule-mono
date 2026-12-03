<!-- prettier-ignore-start -->
<!-- banner:start -->
```text
                  ░██
                  ░██
░██░████░██    ░██░██ ░███████
░███    ░██    ░██░██░██    ░██
░██     ░██    ░██░██░█████████
░██     ░██   ░███░██░██
░██      ░█████░██░██ ░███████

                              ░██   ░██   ░██
                                    ░██
 ░███████  ░██████  ░████████ ░██░████████░██░█████████░███████
░██             ░██ ░██    ░██░██   ░██   ░██     ░███░██    ░██
 ░███████  ░███████ ░██    ░██░██   ░██   ░██   ░███  ░█████████
       ░██░██   ░██ ░██    ░██░██   ░██   ░██ ░███    ░██
 ░███████  ░█████░██░██    ░██░██    ░████░██░█████████░███████
```
<!-- banner:end -->
<!-- prettier-ignore-end -->

🟩 leyyo
🟩 rule
🟩 pipe
🟩 sanitize
🟩 xss
🟩 nosql-injection
🟩 stable

🟦 typescript

🟥 x-be-component
🟥 x-mr-child

Stability: stable — follows semantic versioning from 1.0.

# @leyyo/rule-sanitize

Input sanitizing of Leyyo: HTML cleaned by an allow list, and inputs with MongoDB operators or
dotted keys refused. It wraps `sanitize-html`.

```ts
import { pipeline, registry } from '@leyyo/core';
import { NoOperators, SanitizeHtml } from '@leyyo/rule-sanitize';

class CommentDto {
  @SanitizeHtml()
  @Field('leyyo.core.PlainText')
  title!: string; // no tag at all
  @SanitizeHtml({ allowedTags: ['b', 'i', 'a'], allowedAttributes: { a: ['href'] } })
  @Field('leyyo.core.PlainText')
  body!: string; // rich text
}

pipeline.use(registry.get(NoOperators)); // every call; or @NoOperators() on a route
```

- `@SanitizeHtml(options?)` is a pipe that runs before validation: tags and attributes not
  allowed are removed, scripts and event handlers always; without options no tag stays
  (rule-t120). Options that would let code through (a `script`, `style`, `iframe`, `frame`,
  `object`, `embed`, `base`, `meta` or `link` tag, an `on*` or `srcdoc` attribute, a `javascript`
  or `vbscript` link) are refused as `leyyo.rule.invalid-option` when the decorator is made
  (rule-t224). Link schemes are `http`, `https` and `mailto` unless `allowedSchemes` says otherwise.
- `@NoOperators()` is a check that runs after the input is parsed: a key that starts with `$` or
  holds a `.` anywhere in the input (`{ "password": { "$ne": "" } }`) is refused with
  `UnsafeKeyError` (400, `{ key }`); so is an object nested deeper than 32 levels, which is not
  looked into (`key` is its path). Typed fields refuse such values already; it guards the
  free-form ones (`Record<...>`, JSON objects) that reach a document store.
