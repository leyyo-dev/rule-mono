# Contributing

Leyyo monorepo of the field rules: the validators and the pipes of DTO fields (the leyyo `mon`
rule). `workspaces/types` is `@leyyo/rule-types` (the types of the rules with no runtime code and
no dependency: the format types, the rule tags, the options and the literals, for `-types`
packages and front ends). `workspaces/base` is the base package `@leyyo/rule` (`mon.3.11`): what the packages share,
the option checks (`options.ts`), the comparison (`isEqual`, `firstOfEqual`, `isPlainObject`), the
JSON Schema and sample properties (`byKind`, `samples`, `always`, `isJsonValue`) and the
`TrimSide` literal; it depends on no other workspace. `workspaces/zod` is `@leyyo/rule-zod` (the only package that installs `zod`), `workspaces/standard` is `@leyyo/rule-standard` (any Standard Schema; it installs no schema library),
`workspaces/validator` is `@leyyo/rule-validator`, `workspaces/pipe` is `@leyyo/rule-pipe`,
`workspaces/format` is `@leyyo/rule-format` (the only package that installs `validator`),
`workspaces/tr` is `@leyyo/rule-tr` (the rules of Turkey, FQNs `leyyo.rule.tr.*`; a country
package, see "Country packages" below),
`workspaces/assert` is `@leyyo/rule-assert` (chained asserts on the types and the validators),
`workspaces/sanitize` is `@leyyo/rule-sanitize` (`@SanitizeHtml`, `@NoOperators`; the only
package that installs `sanitize-html`);
the root `workspaces` field lists them in build order. The developer tools (bump, commit, publish,
banner) come from the global leyyo CLI (`npm i -g @leyyo/cli-runner`); nothing a CI runs needs it.

## Dependencies

- `@leyyo/core` comes from the registry (leyyo/common-mono publishes it); it is a peer dependency
  of every package and a dev dependency for their tests. Validators are defined with its
  `defineValidator`, pipes with its `definePipe`; the input pipeline that runs them is in the core.
- `@leyyo/rule` is a peer dependency of `@leyyo/rule-validator`, `@leyyo/rule-pipe` and
  `@leyyo/rule-format`, linked with `"*"` as a dev dependency. Code two packages need goes into
  the base, never copied into each, and no package depends on another non-base package only to
  reach shared code: `@leyyo/rule-format` takes its helpers from the base and from
  `@leyyo/rule-zod` (`zodTest`, `zodPasses`, `zodSchemaPart`), not from the validators. What needs
  zod stays in `@leyyo/rule-zod`, since the base depends on no workspace.
- Inside this repository packages resolve to their source through the `@leyyo/rule-mono`
  condition (tsconfig `customConditions`, Vitest `resolve.conditions`), in builds to `dist/`.

## Code

The code rules of leyyo/common-mono's `CONTRIBUTING.md` apply here as they are: English, JSDoc on
every export, `.ts` extensions in relative imports, `import type`, full strictness, no `any`,
standard TC39 decorators, `@leyyo/core` imported first.

- A validator checks the value after the cast and returns the params of its message, or
  `undefined`; a value of a kind it does not check (a number for `@MinLength`) fails, never
  passes silently.
- Where zod has the check, a validator asks zod through `zodTest` of `@leyyo/rule-zod` and keeps
  its own message and params; `z` comes from `@leyyo/rule-zod`, never from `zod`.
- A pipe never changes its input (it returns a new array, set, map or object), never throws, and
  is idempotent: running it again on its own result changes nothing. The tests check it. The
  only exceptions are `Multiply` and `Divide`, which say so in their JSDoc and README.
- A rule with options checks them in `validate` of its spec, with the checks of `@leyyo/rule`: a wrong option
  (`@MinLength(-1)`, `@Divide(0)`) is the developer error `leyyo.rule.invalid-option` with
  `rule`, `option` and `expected`, thrown where the decorator is made.
- Every validator gives its JSON Schema keywords as the named property `json-schema`
  (`json-schema.ts` of `@leyyo/rule`): `byKind` picks them by the kind of the type the rule sees (text, number,
  array, object), `always` gives them whatever it is; zod's validators take them from
  `z.toJSONSchema` (`zodSchemaPart` of `@leyyo/rule-zod`). What JSON Schema cannot say gives `undefined`, never a keyword of
  its own. A pattern is tested with the `u` flag. The tests check that a pattern agrees with the
  validator.
- A format validator also gives sample values for API documents as the named property `sample`
  (`samples({ string: (options) => [...] })` of `@leyyo/rule`, read as `{ values }` by
  `SampleBuilder` of `@leyyo/doc`): values that pass it with its options (filter them by the
  options when they matter), reserved or published test values only (`example.com`, test IBANs
  and card numbers, documentation IP ranges), never real data. The tests check that every sample
  passes its validator.
- Every package registers itself with `packageGuard` of `@leyyo/core` in `src/leyyo/guard.ts`, the
  first import of its `index.ts`.
- Literals have a file of their own and are registered in the package's `src/literals.ts` under
  `leyyo.rule.*` (`TrimSide` in `@leyyo/rule`, used by `@IsTrimmed` and `@Trim`; `HashAlgorithm`
  and `HashEncoding` in `@leyyo/rule-format`), with their texts in its `en.json`.
- Dates are UTC; weeks are ISO (Monday first).
- FQNs are `leyyo.rule.<Name>`; the FQN tells a violation apart and is its i18n key.

## Tests

- Vitest; tests live in each package's `test/` folder as `*.test.ts`, named by their id
  (`[rule-t12] ...`, numbers from `commands/next-id.cjs` of leyyo/common-mono).
  Rules run through `parseInput` of leyyo/core, as in an application.
- `describe`/`test` are imported from `vitest` (never `it`); assertions use `node:assert`
  (`import { strict as assert } from 'node:assert'`), and `testMatch` of `@leyyo/core/testing`
  where it has no form (`same`, `like`, `error`, `anyOf`, `text`, `someOf`). Never Vitest's
  `expect`; ESLint asks for `test` and for an assertion in every test.
- The helpers every package's tests share (`run`, `parse`, `passing`, `part`, `wrongOption`,
  `badOption`, `checkedSamples`, `guardTests`) are in `test/rules.ts` at the root; no test file
  declares its own. The zod and base packages use `guardSuite` of `@leyyo/test/vitest` instead
  of `guardTests`. The errors a call throws are read with `testTool` of `@leyyo/core/testing`.

## Before committing

`npm run check` must pass. Packages version on their own: every commit raises the version of each
package it changes and leaves the others as they are. Stage the files (`git add`), then
`leyyo commit "<message>"` raises the build number of the changed packages when needed
(`leyyo bump minor -w <workspace>` and the like for a bigger step). The pre-commit hook
(`leyyo guard`) refuses a commit that leaves a changed package at its version in `HEAD` or moves the
version of a package that did not change.

## Notes from the todo (2026-11-09)

### Named properties and scopes

- GraphQL: no `graphql` named properties; leyyo/graphql-mono reads the `json-schema` parts
  (decided 2026-11-06, its `docs/design.md`, "Rules and documents").

### Validators on zod

- On zod: `Min`, `Max`, `IsPositive`, `IsNegative`, `NotPositive`, `NotNegative`,
  `IsDivisibleBy`, `IsEven` (numbers; bigints stay own code, zod takes no fractional limits for
  them), `GreaterThan`, `GreaterThanOrEqualTo`, `LessThan`, `LessThanOrEqualTo` (when value and
  limit are numbers), `MinLength`, `MaxLength`, `BetweenLength`, `Matches`, `StartsWith`,
  `EndsWith`, `Contains`, `MinItems`, `MaxItems` (arrays and sets), `IsInstanceOf`, `MinDate`,
  `MaxDate`.
- What changed with zod: infinities fail the number rules; `IsDivisibleBy(0.1)` accepts `0.3`
  (zod's `multipleOf` allows for float error). Test `rule-t147`.
- Own code: negations, `Equals` and `IsIn` (`5` equals `5n` and objects compare deeply, which
  `z.literal` does not), objects and maps, lines and words, relative dates, date parts,
  comparisons of texts, dates and bigints.
- Format validators on zod's formats: `IsUuid`, `IsIp`, `IsPhoneNumber` (E.164), `IsIsoDate`,
  `IsIsoTime`, `IsIsoDateTime` (UTC; an offset with `{ offset: true }`). leyyo/core already has
  `Email`, `Url`, `Host` and `Port`; they are not repeated here.
- For the documents, `z.toJSONSchema` can give the `json-schema` named properties of the zod ones.
- More of zod's formats (rule-2, 2026-12-19), in `@leyyo/rule-format`: `IsIpCidr` (`cidrv4`,
  `cidrv6`), `IsHostname`, `IsJwt`, `IsBase64Url`, `IsEmoji`; `IsXid` and `IsKsuid` are zod's
  patterns as own code, like `IsUlid` and `IsCuid2`. `IsMacAddress`, `IsIsoDuration`, `IsNanoId`,
  `IsUlid`, `IsCuid2`, `IsHash` and `IsHexadecimal` were there already. Left out on purpose:
  `cuid` (the first version, which its author replaced by CUID2) and `guid` (a UUID without the
  variant check of `IsUuid`).
- `IsJwt` adds a check zod lacks: each part is Base64URL (zod's `jwt` reads the header and takes
  any signature text). It takes no algorithm option: verifying is the work of
  `@leyyo/security-jwt`, and a field rule that names an algorithm would look like a check of the
  signature.

### Formats added without a named use (rule-2, rule-3, rule-10; 2026-12-19)

- A format type is one alias of `Format<'F'>` or `Constrained<'F'>`: `leyyo extract` reads the FQN
  from the alias and the options from where the type is used, so an alias with fixed options
  (`Gtin<{ length: 13 }>` under the name `Ean13`) would lose them. A named special case is a
  validator of its own (`IsEan13`, `IsUpc`, `IsBase64Url`), as `IsKafkaTopic` is on `IsDotParts`.
- Samples of identifiers that name something real (ISIN, LEI, GTIN) are made up with right check
  digits: ISINs under `ZZ` (a code ISO 3166-1 leaves to its users), GTINs under GS1's prefix for
  examples (952), LEIs from the text `TEST00EXAMPLE`.
- `IsPostalCode` knows the countries of the validator library and, in `OWN_POSTAL_CODES` of
  `commerce.ts`, those it lacks (Turkey so far); a country the library gets later is removed
  there.
- `IsCardExpiry` checks the form only: a rule that compares with today would refuse a stored
  value later, and the day a card is charged is what matters.
- `IsFolder` is POSIX only (`/`-separated, no drive letters), as `IsSafePath` is: the services
  run on Linux, and a Windows path in a DTO is a mistake to catch.
- `IsUtf8` has the primitive `string` (the format type `Utf8` is a text) and also takes bytes as
  a decorator on a field of bytes.
- `IsLocaleDate` is on `isDate` of the validator library in strict mode: three numeric parts,
  one delimiter. Month names, weekdays and times are not taken; a use that needs them gets a rule
  of its own on a date library, not more syntax here.

### Country packages (rule-10, decided 2026-12-23)

- Everything of one country lives in one workspace named by its ISO 3166-1 code in lower case
  (`workspaces/tr` is `@leyyo/rule-tr`): its validators, its pipes, its format types and its
  texts, with FQNs `leyyo.rule.<country>.<Name>` and texts under `leyyo.rule.<country>.error`.
  Formats that countries share stay generic in `@leyyo/rule-format` with a country option
  (`PostalCode<{ country }>`, `VatNumber`, `PhoneNumber`, `Iban<{ countries }>`).
- A country package has a `types` subpath (`@leyyo/rule-tr/types`, `src/types.ts`) with no
  runtime code: the format types (`src/formats.ts`) and the generated tags (`src/tags.ts`, under
  the country's namespace, `tr.IsTckn`). It imports only the types of `@leyyo/rule-types`
  (`Constrained`, `ruleTag`), so `-types` packages and front ends can use it.
  `commands/rule-types.cjs` writes the tags of every country package from its `TARGETS`; a new
  country is one more entry there.
- `IsTckn` and `Tckn` left `@leyyo/rule-validator` and `@leyyo/rule-types` for
  `leyyo.rule.tr.IsTckn` without an alias (nothing was published to npm).
- `Tckn` and `Vkn` have no canonical pipe: eleven and ten digits have one form. `IsMersisNo`
  takes sixteen digits only, no spaces or dashes, so it has none either; a pipe comes only if a
  spaced or dashed form is ever taken.
- A MERSIS number has no check digit of its own and more than one layout (on the tax number of a
  company or the citizen number of a person), so `IsMersisNo` checks the form only.
- The check digits follow the published algorithms (the same as python-stdnum's `tr.tckimlik`
  and `tr.vkn`); the tests compute their samples with them. Samples are made up, never a real
  person's or company's number.
- `@leyyo/rule-assert` has no methods for country rules (it would install every country): a chain
  takes them with `.rule(IsTckn())`.

### `Unbranded` lives in `@leyyo/rule-types` (2026-12-23, todo cli-884 of leyyo/common-mono)

- `Unbranded<T>` takes off only the brands of formats (`Format`, `Constrained`) and leaves a
  project's own brands (`UserId`, `OrderId`), which keep two ids apart (decided by the user,
  2026-12-23). It moved here from `@leyyo/http`, which re-exports it: the key of the brand is the
  `format` symbol of `src/symbols.ts`, a `unique symbol` nothing outside this package can match,
  and this package has no dependency, so `@leyyo/http`, publishers, producers and front ends all
  reach one definition (the agent's choice of place, 2026-12-23).
- A primitive is unbranded only when every key on it is one of this package's (`format`,
  `formatOptions`, `ruleTag`, the marks); with any other key it stays whole, so a project's brand
  on a format is not lost with it.
- The package loads neither Node.js nor DOM types, so `Blob` and `ReadableStream` are read from
  `typeof globalThis` and are `never` where the runtime's types lack them.
- Its tests are in `test/remote-contract.test.ts` of `@leyyo/http` (leyyo/http-mono), which
  already had them; none here yet.

### Asserts

- A new validator in `@leyyo/rule-validator` or `@leyyo/rule-format` gets its method in
  `src/rules.ts` of `@leyyo/rule-assert` too (one method per validator).
- DTO classes are found by their FQN, not by a short name (leyyo/core resolves short names of
  registered types only).

### Shared utilities (leyyo/util-mono)

- `isEqual` (of `@leyyo/rule`, used by validator and pipe) is `collection.isEqual` of `@leyyo/util-collection` 4.1.5 with
  `shouldMatchBigint`, `shouldCompareInstancesByReference` and a `compare` for invalid dates
  (only themselves); the same answers as the old code on every pair tried.
- Kept: the natural order of `@Sort` (mixed kinds by `String()` and `localeCompare`;
  util-collection puts numbers before texts) and `@Distinct` on `isEqual` (`collection.deepKey`
  makes two invalid dates one).
- Amounts of the date rules are whole numbers (util-date refuses fractions).

### Field rules are synchronous and pure (decided 2026-11-26, the user; was common-1391)

A field rule (`ValidatorSpec.check`) never awaits, never reads a database or another service and
never gets anything from DI. A check like "this e-mail is already taken" is not validation but a
business error of the write:

- The service writes; the unique constraint of the database is the real guard. On a clash the
  driver's error (`SqlDuplicateError` of `@leyyo/sql`, `DocumentExistsError` of
  `@leyyo/document`, 409) becomes the service's own error with the field in its params, one class
  for the kind and the field as a param (`err.1.2`): `{ field: 'email' }`. A front end shows it
  under that field.
- The drivers name the field, so a service never parses constraint names: `error.fields` of
  `SqlDuplicateError` (the columns the database tells, or `.uniques(...)` of the SQL setup for
  MySQL and SQL Server) and of `DocumentExistsError` (the broken unique index), never the values;
  an entity repository throws `UniqueConflictError` with `{ entity, field }` itself.
- Why: a check before the write races (two requests both pass it, so the constraint is needed
  anyway); pure rules can later run in the browser too (common-66); and an async check that
  answers "this e-mail exists" tells strangers which accounts exist before sign-up.
- NestJS has async class-validator constraints with awkward DI (nest#528); Leyyo has none on
  purpose.
- To be reconsidered only for a concrete case of a side-effect-free async check before the write
  (a coupon code checked against an outside service): then an async check stage of the DTO whose
  errors join the same 422 with their field paths, not async field rules.
