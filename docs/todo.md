# Todo

## Named properties and scopes

Done with leyyo/core 4.1.15: every validator gives its `json-schema` part (`json-schema.ts`, the
mapping of leyyo/doc-mono's `docs/mfu-mapping.md`); `Default` and `ToJsonString` among the pipes.
Every rule works on `self`, `items`, `keys` and `values`; none limits its scopes.

- GraphQL: no `graphql` named properties; leyyo/graphql-mono reads the `json-schema` parts
  (decided 2026-11-06, its `docs/design.md`, "Rules and documents").
- Waiting for leyyo/core: a pipe's mode chosen at use, as `dir` was (`@Trim({ mode: 'response' })`),
  if needed; nested scopes (items of items).

## Validators on zod

Done: where zod has the check, the validator asks zod (`zod-test.ts`: one schema per use, built
on the first check and kept); the rule keeps its own message and params, zod only decides. `z`
comes from `@leyyo/rule-zod`, a peer dependency of `@leyyo/rule-validator`.

- On zod: `Min`, `Max`, `IsPositive`, `IsNegative`, `NotPositive`, `NotNegative`,
  `IsDivisibleBy`, `IsEven` (numbers; bigints stay own code, zod takes no fractional limits for
  them), `GreaterThan`, `GreaterThanOrEqualTo`, `LessThan`, `LessThanOrEqualTo` (when value and
  limit are numbers), `MinLength`, `MaxLength`, `BetweenLength`, `Matches`, `StartsWith`,
  `EndsWith`, `Contains`, `MinItems`, `MaxItems` (arrays and sets), `IsInstanceOf`, `MinDate`,
  `MaxDate`.
- What changed with zod: infinities fail the number rules; `IsDivisibleBy(0.1)` accepts `0.3`
  (zod's `multipleOf` allows for float error). Test `[1.2.4]`.
- Own code: negations, `Equals` and `IsIn` (`5` equals `5n` and objects compare deeply, which
  `z.literal` does not), objects and maps, lines and words, relative dates, date parts,
  comparisons of texts, dates and bigints.
- Format validators on zod's formats: `IsUuid`, `IsIp`, `IsPhoneNumber` (E.164), `IsIsoDate`,
  `IsIsoTime`, `IsIsoDateTime` (UTC; an offset with `{ offset: true }`). leyyo/core already has
  `Email`, `Url`, `Host` and `Port`; they are not repeated here. More of zod's formats (CIDR,
  MAC, ISO durations, JWT, ...) when a use needs them.
- For the documents, `z.toJSONSchema` can give the `json-schema` named properties of the zod ones.

## Formats on the validator library

Done: `@leyyo/rule-format` (`workspaces/format`) ports leyyo's old `type-format` as validators and
pipes, on the `validator` library (the only package that installs it); zod where it has the check
(Base64, hexadecimal, hashes, MAC addresses). It uses the JSON Schema helpers and `zodTest` of
`@leyyo/rule-validator` through their `$leyyo` exports.

- Left out: `Folder` (own path code, no library), `Utf8` (buffers), `LocaleDate` (free date
  formats), until a use needs them.
- A Turkish citizen number (TCKN) is not in the validator library; with format-based PII types
  later.

## Asserts

Done: `@leyyo/rule-assert` (`workspaces/assert`) replaces leyyo's old `assert` with one chain on
the types of leyyo/core (`parseInput` with a root `path`) and the validators (`checkRule`), both
from leyyo/core 4.1.24. The rule steps in `src/rules.ts` are one method per validator; a new
validator in `@leyyo/rule-validator` or `@leyyo/rule-format` gets its method there too.

- DTO classes are found by their FQN, not by a short name (leyyo/core resolves short names of
  registered types only).

## Shared utilities (leyyo/util-mono)

Done: the date math of `@After`, `@Before`, `@InRange` and `@NotInRange` is `dateTool` of
`@leyyo/util-date` (same results as the old code on every unit, edge and part); `TimeUnit` and
`DatePart` come from there. Amounts are whole numbers now (util-date refuses fractions).

- `isEqual` (validator and pipe) is `collection.isEqual` of `@leyyo/util-collection` 4.1.5 with
  `shouldMatchBigint`, `shouldCompareInstancesByReference` and a `compare` for invalid dates
  (only themselves); the same answers as the old code on every pair tried.
- Kept: the natural order of `@Sort` (mixed kinds by `String()` and `localeCompare`; util-collection
  puts numbers before texts) and `@Unique` on `isEqual` (`collection.deepKey` makes two invalid
  dates one).

## Texts

Done: `src/assets/i18n/en.json` in rule-zod (a text per zod issue code, `leyyo.rule.zod.error`),
rule-validator and rule-format (the message of every validator, `leyyo.rule.error`), each
registered with `packageGuard.register(name, import.meta.url)` in `src/guard.ts`, with a test that
every validator (or issue code) has its text. rule-pipe and rule-assert have no literals and only
developer errors, so no texts. Other languages later.

## Open

- `Multiply` and `Divide` are not idempotent. leyyo/core runs every pipe of a field once per
  `parseInput`, so they are safe on plain fields; a DTO inside a union may be visited for more
  than one member, so keep them off fields of such DTOs. No `idempotent` flag for now.
- `Plus` and `Minus`: not ported until a use needs them.
- `Escape` and `Unescape` of `@leyyo/rule-format` are not idempotent either, like `Multiply`.
- `Substring` and `Extract` may change their own result again (`Substring({ start: 1 })`).
