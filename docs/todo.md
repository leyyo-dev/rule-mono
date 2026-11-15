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

- [9][hot] Add `@leyyo/rule-types` (types only, no runtime code, no dependency,
  environment-agnostic, for `-types` packages and Angular): the format types, branded with their
  validator's FQN only when they have a canonical form (`Iban`, `PhoneNumber`, `Email`; not
  `leyyo.Text`, `leyyo.Integer`, `leyyo.Percent`, which only constrain and live under the `leyyo`
  namespace; a top-level `Text` would hide the DOM's `Text`) (`Iban = Format<'leyyo.rule.IsIban'>`), taking the validator's
  options as an optional type argument (`Iban<{ countries: ['TR'] }>`, `leyyo.Text<{ max: 200 }>`,
  `leyyo.Integer<{ min: 18, default: 10 }>`, a `default` filled by a pipe), names clear of JavaScript,
  the DOM and TypeScript (`PhoneNumber`, `IsoDate`, `LocaleTag`, `WebUrl`), `pii` on personal
  data; and a tag for every validator and pipe under the `leyyo` namespace, with its FQN and an
  optional member so it constrains without branding (`string & leyyo.Trim &
leyyo.MaxLength<200>`, `interface X extends leyyo.Strict`); pipe tags read in written order, a
  warning on the pipes that are not idempotent. In the validator packages: the canonical pipe of a
  format named on its definition by FQN, `parse` and `of` to make values, and the object
  validators (`RequiresAny`, `RequiresEvery`, `BanKeysAny`, `BanKeysEvery`, `SortedKeys`) with
  `class` among their targets, also as tags an interface extends. Value types are PascalCase and
  top-level (`Email`, `PlainText<{ max: 200 }>`, `Integer<{ min: 18 }>`, `Cased<'camel'>`), the
  `leyyo` namespace only for rules; a name equal to a global of JavaScript, TypeScript or the DOM
  gets a word saying what it is (`PlainText`, `WebUrl`, `IsoDate`, `FileName`, `NumberRange`,
  `IsoDuration`, `LocaleTag`), and a test of `@leyyo/rule-types` fails on such a clash, ignoring
  case. `Cased<T>` on `IsCase` of leyyo/text-mono, checking only (no `ToCase` implied), after
  text-mono's `CaseType` takes the short names, with `header` renamed `title`, the new `dot`,
  `colon` and `path`, and aliases accepted and written back as the name (`underscore`,
  `screaming`, `dash`, `header` for `train`, `label` for `title`, `slash`; the table in
  `docs/type-reflection.md` of leyyo/common-mono, "The cases"); `CaseType` moves into
  `@leyyo/rule-types` (its only runtime value, `CaseTypeItems`) and `@leyyo/text-case` takes it
  from there. `Integer`'s JSDoc
  and catalog object say it is a safe integer (±2⁵³ − 1).
  - `DotParts` (kebab-case parts joined by `.`) and the named formats on it, each with its own FQN:
    `KafkaTopic` (two parts, never `.dlq`), `ConsumerGroup` (two parts), `I18nKey` (three or
    more); `RedisKey` (parts joined by `:`, three or more, the last one free); `MetricName`
    (`Cased<'snake'>` and `_total` for counters); `Fqn` with its own validator.
  - New format types (user, 2026-11-15), in this order: the basics under the `leyyo`
    namespace (`leyyo.Text<{ min, max, singleLine }>` and `leyyo.Integer` on the core's `text` and
    `integer`, `leyyo.Natural`, `leyyo.Decimal<{ scale }>`, `leyyo.Percent`, `leyyo.Money` in minor
    units), safety (`SafePath`: relative, no `..`; `FileName`; `Password<{ minLength, classes }>`;
    `Otp`), Turkey (`Tckn`, `Vkn` with their check digits, `MersisNo`; personal data), then time
    (`TimeZone`, `IsoDuration`, `YearMonth`, `UnixTimestamp`, `CronExpression`) and identifiers
    (`Ulid`, `Cuid2`, `NanoId`, `Slug`, `Urn`, `Fqn`), then as needed: commerce (`Gtin` / `Ean13`
    / `Upc`, `Isbn`, `Isin`, `Lei`, `VatNumber`, `PostalCode<{ country }>`, `CardExpiry`; no CVV),
    network (`IpCidr`, `Hostname`, `Jwt`, `Base64`, `Base64Url`, `JsonText`, `HttpHeaderName`),
    i18n (`LanguageCode`, `Subdivision`), and the cases through `Cased<T>`. The design is `docs/type-reflection.md` of leyyo/common-mono
    ([62] there).
