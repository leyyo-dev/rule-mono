<!-- prettier-ignore-start -->
<!-- banner:start -->
```text
                  ░██                                      ░██
                  ░██                                      ░██
░██░████░██    ░██░██ ░███████   ░█████████░███████  ░████████
░███    ░██    ░██░██░██    ░██░██████░███░██    ░██░██    ░██
░██     ░██    ░██░██░█████████     ░███  ░██    ░██░██    ░██
░██     ░██   ░███░██░██          ░███    ░██    ░██░██   ░███
░██      ░█████░██░██ ░███████   ░█████████░███████  ░█████░██
```
<!-- banner:end -->
<!-- prettier-ignore-end -->

🟩 leyyo
🟩 rule
🟩 zod
🟩 validation
🟩 experimental

🟦 typescript

🟥 x-be-component
🟥 x-mr-child

Stability: experimental, no stability promise yet.

# @leyyo/rule-zod

zod for the Leyyo platform, for Node.js. It is the only package that installs `zod`: projects
import `z` from here, never from `zod` or one of its subpaths, so the process holds one copy (rule-t222). Its
issues become the validation errors of `@leyyo/core`.

```bash
npm install @leyyo/rule-zod @leyyo/core
```

```ts
import { validator, z } from '@leyyo/rule-zod';

const Order = z.object({ id: z.uuid(), amount: z.number().positive() });

const order = validator.parse(Order, input); // z.output<typeof Order>
```

| Need                                                  | Use                                                  |
| ----------------------------------------------------- | ---------------------------------------------------- |
| Validate a value                                      | `validator.parse(schema, input)`                     |
| Async refinements or transforms                       | `validator.parseAsync(schema, input)`                |
| A `ZodError` caught elsewhere (e.g. from a library)   | `validator.convert(error)`                           |
| Own error for a custom rule (`refine`, `superRefine`) | `validator.onCustomError(callback)`, once at startup |

- For the rule packages: `zodTest(build)` is a pass-or-fail test on a schema built once per
  options value (at most 256 kept; rule-t186), `zodPasses(schema, value)` the same on a fixed schema, and
  `zodSchemaPart(schema)` the JSON Schema zod writes for it without `$schema`, `type` and zod's own
  formats; a rule keeps its own message and asks zod only to decide.
- Texts: `src/assets/i18n/en.json` holds a text per zod issue code under `leyyo.rule.zod.error`
  (`too_small`), the key leyyo/core looks up for a violation `leyyo.rule.zod.<code>` (the leyyo
  `txt` rule).

## Errors

- A value that does not fit throws `ValidationError` of `@leyyo/core` (422) with one
  `RuleViolationError` per issue; never a `ZodError` (rule-t201). Catch `ValidationError`.
- Each violation has `path` (`$.user.tags[2]`, as `@leyyo/core` writes paths), `rule`
  (`leyyo.rule.zod.<issue code>`, e.g. `leyyo.rule.zod.too_small`, also the i18n key) and what the
  rule wanted: `minimum`, `maximum`, `inclusive`, `origin`, `expected`, `format`, `pattern`,
  `divisor`, `keys`, `values`, `discriminator`, `options`. The rejected value never goes in (rule-t201).
- Unions, maps and sets give one violation at their own path; their nested issues stay out,
  since they carry the rejected values.
- A custom rule keeps its `params` (`refine(fn, { params: { prefix: 'X' } })`). With
  `onCustomError`, a callback gets the issue and its path and returns the error to use instead,
  or `undefined` for the default. It is set once; a second call is the developer error
  `leyyo.rule.zod.custom-error-set`.
- `convert` takes only a `ZodError`; anything else is the developer error
  `leyyo.rule.zod.not-zod-error`.

## One copy

The package registers itself with `packageGuard` of `@leyyo/core`; a second copy in the process
fails at import. Force one version with `overrides` in the application.

Tests reset the custom error callback with `validator.$testReset()`.
