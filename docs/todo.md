# Todo

## Waiting for leyyo/core

- Named properties of validators and pipes, asked by name with the field's type and the
  direction: `json-schema` for leyyo/doc-mono (see its `docs/mfu-mapping.md`), `graphql` in the
  GraphQL phase. Then each rule here gives its keywords.
- Scope of a rule: the value itself, each item of a list, the keys or the values of a record
  (`self`, `in-array`, `record-key`, `record-value` in the earlier packages).
- A pipe's mode chosen at use, as `dir` was (`@Trim({ mode: 'response' })`), if needed.

## Validators on zod

Decided: where zod has the check, the validator runs zod; where it has not, it keeps its own code.
`z` comes from `@leyyo/rule-zod` (`workspaces/zod`, the leyyo `zod` rule), never from `zod`. The
package is here; the validators have not moved yet. `@leyyo/rule-validator` then has
`@leyyo/rule-zod` as a peer dependency.

- To zod: `Min`, `Max`, `GreaterThan`, `GreaterThanOrEqualTo`, `LessThan`, `LessThanOrEqualTo`
  (numbers), `IsPositive`, `IsNegative`, `NotPositive`, `NotNegative`, `IsDivisibleBy`,
  `IsEven` (`multipleOf`), `MinLength`, `MaxLength`, `BetweenLength`, `Matches`, `StartsWith`,
  `EndsWith`, `Contains`, `MinItems`, `MaxItems` (arrays and sets), `Equals`, `IsIn` (primitive
  values), `IsInstanceOf`, `MinDate`, `MaxDate`.
- Own code: the rest (negations, deep equality, objects and maps, lines and words, relative dates,
  date parts, comparisons of texts and dates).
- New format validators on zod's formats: email, UUID, URL, IPv4, IPv6, E.164 phone, ISO date
  and time. IBAN and card numbers are not in zod: they are own code (`IsIban`, `IsCardNumber`).
- Each one schema per use, built when the decorator is used, not at every check; a zod issue
  becomes the validator's params, never a `ZodError`.
- The tests stay as they are: they check behaviour, not the engine. Where zod differs (its email
  pattern, `multipleOf` on floats), the test says which one wins.
- For the documents, `z.toJSONSchema` gives the `json-schema` named properties of the zod ones.

## Open

- `Multiply` and `Divide` are not idempotent. leyyo/core runs every pipe of a field once per
  `parseInput`, so they are safe on plain fields; a DTO inside a union may be visited for more
  than one member, so keep them off fields of such DTOs. No `idempotent` flag for now.
- `Plus` and `Minus`: not ported until a use needs them.
- `Substring` and `Extract` may change their own result again (`Substring({ start: 1 })`).
