# Contributing

Leyyo monorepo of the field rules: the validators and the pipes of DTO fields (the leyyo `mon`
rule). `workspaces/zod` is `@leyyo/rule-zod` (the only package that installs `zod`),
`workspaces/validator` is `@leyyo/rule-validator`, `workspaces/pipe` is `@leyyo/rule-pipe`,
`workspaces/format` is `@leyyo/rule-format` (the only package that installs `validator`),
`workspaces/assert` is `@leyyo/rule-assert` (chained asserts on the types and the validators);
the root `workspaces` field lists them in build order. The developer tools (bump, commit, publish,
banner) come from the global leyyo CLI (`npm i -g @leyyo/cli-runner`); nothing a CI runs needs it.

## Dependencies

- `@leyyo/core` comes from the registry (leyyo/common-mono publishes it); it is a peer dependency
  of both packages and a dev dependency for their tests. Validators are defined with its
  `defineValidator`, pipes with its `definePipe`; the input pipeline that runs them is in the core.
- Inside this repository packages resolve to their source through the `@leyyo/rule-mono`
  condition (tsconfig `customConditions`, Vitest `resolve.conditions`), in builds to `dist/`.

## Code

The code rules of leyyo/common-mono's `CONTRIBUTING.md` apply here as they are: English, JSDoc on
every export, `.ts` extensions in relative imports, `import type`, full strictness, no `any`,
standard TC39 decorators, `@leyyo/core` imported first.

- A validator checks the value after the cast and returns the params of its message, or
  `undefined`; a value of a kind it does not check (a number for `@MinLength`) fails, never
  passes silently.
- Where zod has the check, a validator asks zod through `zodTest` (`zod-test.ts`) and keeps its
  own message and params; `z` comes from `@leyyo/rule-zod`, never from `zod`.
- A pipe never changes its input (it returns a new array, set, map or object), never throws, and
  is idempotent: running it again on its own result changes nothing. The tests check it. The
  only exceptions are `Multiply` and `Divide`, which say so in their JSDoc and README.
- A rule with options checks them in `validate` of its spec (`options.ts`): a wrong option
  (`@MinLength(-1)`, `@Divide(0)`) is the developer error `leyyo.rule.invalid-option` with
  `rule`, `option` and `expected`, thrown where the decorator is made.
- Every validator gives its JSON Schema keywords as the named property `json-schema`
  (`json-schema.ts`): `byKind` picks them by the kind of the type the rule sees (text, number,
  array, object), `always` gives them whatever it is; zod's validators take them from
  `z.toJSONSchema` (`partOf`). What JSON Schema cannot say gives `undefined`, never a keyword of
  its own. A pattern is tested with the `u` flag. The tests check that a pattern agrees with the
  validator.
- Every package registers itself with `packageGuard` of `@leyyo/core` in its `index.ts`.
- Dates are UTC; weeks are ISO (Monday first).
- FQNs are `leyyo.rule.<Name>`; the FQN tells a violation apart and is its i18n key.

## Tests

- Vitest; tests live in each package's `test/` folder as `*.test.ts`, with hierarchical ids
  (`[1.1.2] ...`). Rules run through `parseInput` of leyyo/core, as in an application.

## Before committing

`npm run check` must pass. Every commit raises the version, the same in every workspace:
`leyyo commit "<message>"` raises the build number when needed (`leyyo bump minor` and the like
for a bigger step). The pre-commit hook (`leyyo guard`) refuses a commit whose version is not
greater than the one in `HEAD`.
