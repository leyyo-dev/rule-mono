# Todo

## Named properties and scopes

Done with leyyo/core 4.1.15: every validator gives its `json-schema` part (`json-schema.ts`, the
mapping of leyyo/doc-mono's `docs/mfu-mapping.md`); `Default` and `ToJsonString` among the pipes.
Every rule works on `self`, `items`, `keys` and `values`; none limits its scopes.

- Later: `graphql` named properties, in the GraphQL phase.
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

## Open

- `Multiply` and `Divide` are not idempotent. leyyo/core runs every pipe of a field once per
  `parseInput`, so they are safe on plain fields; a DTO inside a union may be visited for more
  than one member, so keep them off fields of such DTOs. No `idempotent` flag for now.
- `Plus` and `Minus`: not ported until a use needs them.
- `Substring` and `Extract` may change their own result again (`Substring({ start: 1 })`).
