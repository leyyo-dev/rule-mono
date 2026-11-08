# Todo

## Named properties and scopes

- [1][low] Add, once leyyo/core has them: a pipe's mode chosen at use, as `dir` was
  (`@Trim({ mode: 'response' })`), if needed; nested scopes (items of items).

## Validators on zod

- [2][low] Add more of zod's formats (CIDR, MAC, ISO durations, JWT, ...) when a use needs them.

## Formats on the validator library

- [3][low] Add the formats left out: `Folder` (own path code, no library), `Utf8` (buffers),
  `LocaleDate` (free date formats), until a use needs them.
- [4][low] Add a Turkish citizen number (TCKN) validator: it is not in the validator library;
  with format-based PII types later.

## Texts

- [5][low] Add the texts in other languages.

## Open

- [6][low] Handle the pipes that are not idempotent. `Multiply` and `Divide`: leyyo/core runs
  every pipe of a field once per `parseInput`, so they are safe on plain fields; a DTO inside a
  union may be visited for more than one member, so keep them off fields of such DTOs. No
  `idempotent` flag for now.
  - `Escape` and `Unescape` of `@leyyo/rule-format` are not idempotent either, like `Multiply`.
  - `Substring` and `Extract` may change their own result again (`Substring({ start: 1 })`).
- [7][low] Port `Plus` and `Minus`: not ported until a use needs them.
