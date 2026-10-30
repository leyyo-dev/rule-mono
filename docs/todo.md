# Todo

## Waiting for leyyo/core

- Named properties of validators and pipes, asked by name with the field's type and the
  direction: `json-schema` for leyyo/doc-mono (see its `docs/mfu-mapping.md`), `graphql` in the
  GraphQL phase. Then each rule here gives its keywords.
- Scope of a rule: the value itself, each item of a list, the keys or the values of a record
  (`self`, `in-array`, `record-key`, `record-value` in the earlier packages).
- A check of the options when the decorator is used (`MinLength(-1)`, `IsDivisibleBy(0)`), so a
  wrong option stops the start instead of failing every value.
- A pipe's mode chosen at use, as `dir` was (`@Trim({ mode: 'response' })`), if needed.

## Waiting for `@leyyo/error-zod`

Decided: where zod has the check, the validator runs zod; where it has not, it keeps its own code.
`z` comes from `@leyyo/error-zod` (the leyyo `zod` rule), never from `zod`; the package is not in
the registry yet, so nothing has moved.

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

- `Multiply` and `Divide` are here, not idempotent. Ask leyyo/core whether a pipe runs exactly
  once per `parseInput`; then a flag such as `idempotent: false` on the pipe spec marks them.
- `Plus` and `Minus`: not ported until a use needs them.
- `Substring` and `Extract` may change their own result again (`Substring({ start: 1 })`).
