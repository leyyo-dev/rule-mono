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
```
<!-- banner:end -->
<!-- prettier-ignore-end -->

🟩 leyyo
🟩 rule
🟩 validation
🟩 stable

🟦 typescript

🟥 x-be-component
🟥 x-mr-child

Stability: stable — follows semantic versioning from 1.0.

# @leyyo/rule

The base of the Leyyo field rules: what `@leyyo/rule-validator`, `@leyyo/rule-pipe` and
`@leyyo/rule-format` share. Applications install it with them; they rarely call it themselves,
except for writing a rule of their own that behaves like these.

```bash
npm install @leyyo/rule @leyyo/util-collection @leyyo/core
```

| Need                                                     | Use                                                                                                                                                                                           |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Refuse a wrong option where the rule is used             | `failOption`, `checkCount`, `checkCountRange`, `checkFinite`, `checkInteger`, `checkDivisor`, `checkDate`, `checkList`, `checkText`, `checkPattern`, `checkFlag`, `checkOneOf`, `checkByCall` |
| Compare values as the rules do                           | `isEqual` (`5` equals `5n`, deep, an invalid date only itself), `firstOfEqual`                                                                                                                |
| Give the `json-schema` and `sample` named properties     | `byKind`, `always`, `samples`, `isJsonValue`                                                                                                                                                  |
| The ends of a text `@IsTrimmed` checks and `@Trim` trims | `TrimSide`, `TrimSideItems` (the literal `leyyo.rule.TrimSide`, texts in `src/assets/i18n/en.json`)                                                                                           |

- A wrong option is the developer error `leyyo.rule.invalid-option` with `rule`, `option`,
  `expected`, a `hint` and a `fix`, thrown when the decorator is made, never on every value (rule-t57, rule-t173).
- The base depends on no other package of leyyo/rule-mono; what needs zod is in
  `@leyyo/rule-zod` (`zodTest`, `zodPasses`, `zodSchemaPart`).

## One copy

The package registers itself with `packageGuard` of `@leyyo/core`; a second copy in the process
fails at import. Force one version with `overrides` in the application.
