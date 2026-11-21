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

## Precognition (user, 2026-11-15)

- [8][mid] Run the validators and the pipes of an input without running its handler, like
  Laravel's Precognition: a front end asks for one field or the whole input while the user fills a
  form and gets the same errors the real call would give.
  - The call is the handler's own route with a header (`Precognition: true`, and
    `Precognition-Validate-Only` for the fields); the server answers 204 or the validation
    errors and never reaches the handler (leyyo/server-mono).
  - Checks of the `request` stage (authentication, authorization) still run.

## Format types (user, 2026-11-15)

- [10][mid] Add the new format types and their validators (split from [9], user, 2026-11-17), in
  this order:
  - `DotParts` (kebab-case parts joined by `.`) and the named formats on it, each with its own FQN:
    `KafkaTopic` (two parts, never `.dlq`), `ConsumerGroup` (two parts), `I18nKey` (three or more);
    `RedisKey` (parts joined by `:`, three or more, the last one free); `MetricName`
    (`Cased<'snake'>` and `_total` for counters); `Fqn` with its own validator.
  - the basics (`Natural`, `Decimal<{ scale }>`, `Percent`, `Money` in minor units); safety
    (`SafePath`: relative, no `..`; `FileName`; `Password<{ minLength, classes }>`; `Otp`); time
    (`TimeZone`, `IsoDuration`, `YearMonth`, `UnixTimestamp`, `CronExpression`); identifiers
    (`Ulid`, `Cuid2`, `NanoId`, `Slug`, `Urn`, `Fqn`);
  - Everything of one country lives in one package of that country, its types, validators and
    pipes together (user, 2026-11-17): `workspaces/tr` is `@leyyo/rule-tr` (`Tckn`, `Vkn` with their
    check digits, `MersisNo`, their canonical pipes; personal data), FQNs `leyyo.rule.tr.*`; its
    types also in the dependency-free subpath `@leyyo/rule-tr/types` for `-types` packages and
    Angular. Another country is another workspace (`rule-de`, ...). Formats shared by countries
    stay generic with a country option (`PostalCode<{ country }>`, `VatNumber`, `PhoneNumber`,
    `Iban<{ countries }>`).
  - then as needed: commerce (`Gtin` / `Ean13` / `Upc`, `Isbn`, `Isin`, `Lei`, `VatNumber`,
    `PostalCode<{ country }>`, `CardExpiry`; no CVV), network (`IpCidr`, `Hostname`, `Jwt`,
    `Base64`, `Base64Url`, `JsonText`, `HttpHeaderName`), i18n (`LanguageCode`, `Subdivision`).

## Docs out of date (user, 2026-11-17)

Found while writing `docs/use-cases.md`; the code is right, the docs follow it.

- [11][mid] The READMEs of `workspaces/validator`, `pipe`, `format` and `sanitize` and the JSDoc of
  `sanitize/src/sanitize-html.ts` still write `@Field('text')` / `@Field('integer')`; use
  `leyyo.core.PlainText` / `leyyo.core.Integer`.
- [12][mid] The JSDoc of `RequiresAny` (`workspaces/validator/src/list.ts`) shows
  `@RequiresAny('email', 'phone')`; the signature takes one array, `@RequiresAny(['email',
'phone'])`.
- [13][mid] The root README and `CONTRIBUTING.md` leave `workspaces/types` (`@leyyo/rule-types`) out
  of their workspace lists.

## Standard Schema (user, 2026-11-18)

- [14][low] Add a rule that takes any **Standard Schema** value (`~standard.validate`: Valibot,
  ArkType, TypeBox, zod) and runs it in the field pipeline like `@leyyo/rule-zod`: its issues
  become items of the one `ValidationError` with their paths, and the JSON Schema comes from the
  library when it gives one. The API is not decided; `@leyyo/rule-zod` stays for zod's texts and
  its one copy.

## From the validator inventory (user, 2026-11-20)

- [15][mid] Give the validators of the format types `Base32`, `Base58` and `Base64`
  (`format/src/encoding.ts`) their `primitive`: used as a type (`Base64` of `@leyyo/rule-types`)
  `formatOf` throws `leyyo.core.format.no-primitive` (read from the code, not run); the tag form
  `string & leyyo.IsBase64` works.
- [16][low] Give `IsTrimmed` a text per side (`validator/src/string.ts` near 225,
  `validator/src/assets/i18n/en.json` near 33): with its default side `'both'` it says "Must have no
  white space at the both".
- [17][low] Write the JSDoc example of `RequiresAny` with the array option,
  `@RequiresAny(['email', 'phone'])`, not `@RequiresAny('email', 'phone')`
  (`validator/src/list.ts` near 176, `types/src/tags.ts` near 931).

## From the validator page (user, 2026-11-20)

- [18][mid] Add validators that compare two fields of one object (`confirm` equals `password`,
  `endedAt` after `startedAt`, `max` at least `min`): none exists today (`compare.ts` compares with
  constants; the key rules `RequiresAny` / `BanKeys*` look only at which keys are present), so a
  project writes its own `defineValidator` with `targets: ['field', 'class']`. With their tags in
  `@leyyo/rule-types` for the interface form, their JSON Schema part, and a card on the site's
  validator page (card 60 says leyyo has none).

## Masks of personal data (user, 2026-11-21)

- [19][hot] Give the validators of personal data their `mask` (`ValidatorSpec.mask` of `@leyyo/core`,
  built 2026-11-21 in common-mono, with `piiMasker`): `IsPhoneNumber` → `piiMasker.last(value)`
  (`*********0000`), `IsIban` → `piiMasker.ends(value, 2, 4)` (`GB****************5432`),
  `IsCardNumber` → `piiMasker.last(value)` (`************4242`); with a test per mask through
  `redact` of a DTO with `@Pii()`.
  - Waits for `@leyyo/core` with `mask` on Verdaccio; rule-mono resolves `@leyyo/core` 2.0.16 now.
  - Then decide whether a field with such a validator is masked in logs also without `@Pii`
    (`IsCardNumber` today only says "never log the value" in its JSDoc).
