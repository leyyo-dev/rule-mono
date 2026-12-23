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

░█████████████  ░███████ ░████████  ░███████
░██   ░██   ░██░██    ░██░██    ░██░██    ░██
░██   ░██   ░██░██    ░██░██    ░██░██    ░██
░██   ░██   ░██░██    ░██░██    ░██░██    ░██
░██   ░██   ░██ ░███████ ░██    ░██ ░███████
```
<!-- banner:end -->
<!-- prettier-ignore-end -->

🟩 leyyo
🟩 monorepo

🟦 typescript

🟥 x-monorepo

# @leyyo/rule-mono

The field rules of the Leyyo platform for Node.js: validators that check a DTO field and pipes
that change it, run by the input pipeline of `@leyyo/core` (leyyo/common-mono, installed from the
registry). Each workspace versions on its own.

| Workspace | Folder                 | Package                 | What it is                                                                                                     |
| --------- | ---------------------- | ----------------------- | -------------------------------------------------------------------------------------------------------------- |
| types     | `workspaces/types`     | `@leyyo/rule-types`     | the types of the rules, no runtime code: format types, rule tags, options (`x-js-component`)                   |
| base      | `workspaces/base`      | `@leyyo/rule`           | what the rule packages share: option checks, comparison, JSON Schema parts, `TrimSide` (`x-be-component`)      |
| zod       | `workspaces/zod`       | `@leyyo/rule-zod`       | zod, the only copy; its issues as validation errors (`x-be-component`)                                         |
| standard  | `workspaces/standard`  | `@leyyo/rule-standard`  | any Standard Schema (Valibot, ArkType, zod, ...); its issues as validation errors (`x-be-component`)           |
| validator | `workspaces/validator` | `@leyyo/rule-validator` | validators of numbers, texts, lists, objects and dates (`x-be-component`)                                      |
| pipe      | `workspaces/pipe`      | `@leyyo/rule-pipe`      | pipes of numbers, texts, lists and objects (`x-be-component`)                                                  |
| sanitize  | `workspaces/sanitize`  | `@leyyo/rule-sanitize`  | `@SanitizeHtml` (sanitize-html) and `@NoOperators` (`$` and dotted keys) (`x-be-component`)                    |
| format    | `workspaces/format`    | `@leyyo/rule-format`    | format validators and pipes on the validator library (`x-be-component`)                                        |
| tr        | `workspaces/tr`        | `@leyyo/rule-tr`        | the rules of Turkey: `IsTckn`, `IsVkn`, `IsMersisNo`, their types in `@leyyo/rule-tr/types` (`x-be-component`) |
| assert    | `workspaces/assert`    | `@leyyo/rule-assert`    | chained asserts on the types and validators (`x-be-component`)                                                 |

## Commands

| Command                    | What it does                                         |
| -------------------------- | ---------------------------------------------------- |
| `npm run check`            | typecheck, lint, format check, knip and the tests    |
| `npm run build`            | builds every workspace into its `dist/`              |
| `npm test`                 | runs the tests of every workspace                    |
| `npm run test:dist`        | runs the tests against the built `dist/` output      |
| `npm run fix`              | formats and fixes lint problems                      |
| `leyyo commit "<message>"` | commits everything, raising the version when needed  |
| `leyyo publish`            | pushes and publishes every workspace Verdaccio lacks |
| `leyyo banner`             | writes the README banners                            |

`leyyo` is the global leyyo CLI (`npm i -g @leyyo/cli-runner`); nothing a CI runs needs it.
