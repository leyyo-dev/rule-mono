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

   ░██
   ░██
░████████░██    ░██░████████  ░███████  ░███████
   ░██   ░██    ░██░██    ░██░██    ░██░██
   ░██   ░██    ░██░██    ░██░█████████ ░███████
   ░██   ░██   ░███░███   ░██░██              ░██
    ░████ ░█████░██░██░█████  ░███████  ░███████
                ░██░██
          ░███████ ░██
```
<!-- banner:end -->
<!-- prettier-ignore-end -->

🟩 leyyo
🟩 rule
🟩 types
🟩 validation
🟩 stable

🟦 typescript

🟥 x-js-component
🟥 x-mr-child

Stability: stable — follows semantic versioning from 1.0.

# @leyyo/rule-types

The types of the Leyyo field rules, with no runtime code and no dependency, so a `-types` package
and an Angular application use them without pulling Node.js code. The design is
`docs/type-reflection.md` of leyyo/common-mono.

## Format types

A field's type says its format; `leyyo gen` reads the validator's FQN and the options from it.

```ts
import type { Email, Iban, Integer, PlainText } from '@leyyo/rule-types';

export interface CreateOrderDto {
  iban: Iban<{ countries: ['TR'] }>;
  email: Email;
  name: PlainText<{ max: 200 }>;
  age?: Integer<{ min: 18 }>;
}
```

- A format with a canonical form is branded (`Format<F, O>`): `Iban`, `PhoneNumber`, `Email`,
  `IsoDate`, `Uuid`. A plain `string` does not fit; the value comes from the pipeline.
- A format that only constrains (`Constrained<F, O>`) takes a plain value: `PlainText`, `Integer`,
  `WebUrl`, `CountryCode`, `IpAddress`, `CardNumber` (personal data, like `Iban`,
  `PhoneNumber` and `Email`), ... The formats of one country are in its own package (`Tckn`,
  `Vkn` and `MersisNo` in `@leyyo/rule-tr/types`).
- The names of the platform's naming rules only constrain: `DotParts<{ min, max }>`,
  `KafkaTopic`, `ConsumerGroup`, `I18nKey`, `RedisKey`, `MetricName<{ kind: 'counter' }>` and
  `QualifiedName` (an FQN; not `Fqn`, the decorator of `@leyyo/core`), with their validators in
  `@leyyo/rule-format`.
- The basics, safety, time and identifiers only constrain, with their validators in
  `@leyyo/rule-format`: the numbers `Natural`, `Decimal<{ scale }>`, `Percent`, `Money` (minor
  units) and `UnixTimestamp`; `SafePath`, `FileName`, `Password<{ minLength, classes }>` (with
  `PasswordClass`), `Otp<{ length }>`; `IsoDuration`, `YearMonth`, `CronExpression`; `Ulid`,
  `Cuid2`, `NanoId<{ length }>`, `Urn`. `TimeZone` names `leyyo.core.TimeZone` of `@leyyo/core`,
  `Slug` names `leyyo.text.IsSlug` of `@leyyo/text-slug`.
- The network, commerce and i18n formats only constrain, with their validators in
  `@leyyo/rule-format`: `IpCidr<{ version }>`, `Hostname`, `Jwt`, `Base64Url`, `JsonText`,
  `HttpHeaderName`, `Xid`, `Ksuid`, `Emoji`; `Gtin<{ length }>`, `Ean13`, `Upc`,
  `Isbn<{ version }>`, `Isin`, `Lei`, `VatNumber<{ country }>` (the country is required),
  `PostalCode<{ country }>`, `CardExpiry`; `LanguageCode`, `Subdivision`. So do
  `Folder<{ absolute }>`, `Utf8` and `LocaleDate<{ format }>` (the format is required).
- Formats of validators defined outside the core and leyyo/rule-mono live here too, so an
  interface reaches them without their package: `Cased` (`leyyo.text.IsCase`) and
  `IdempotencyKey` (`leyyo.caller.IdempotencyKey`, the key field of a queue job or a broker
  message for `@Idempotent` of `@leyyo/caller-idempotency`).
- Names never equal a global of JavaScript, TypeScript or the DOM (`WebUrl`, not `Url`;
  `MediaType`, not `MimeType`; `LocaleTag`, not `Locale`); a test checks it (rule-t125).
- An own format: `type TaxNumber = Format<'velo.IsTaxNumber'>`.

## Rule tags

Every validator and pipe has a tag under the `leyyo` namespace, with its FQN and its options. A
tag constrains a type without branding it:

```ts
import type { leyyo } from '@leyyo/rule-types';

interface CreateUserDto {
  name: string & leyyo.Trim & leyyo.MaxLength<200>;
  age: number & leyyo.Min<18> & leyyo.Max<120>;
}
```

The tags are generated from the definitions of the rules by `commands/rule-types.cjs`
(`npm run x:tags`); `npm run check` fails when they are out of date. Never edit `src/tags.ts`.

## Own tags

A project writes its own tags with `RuleTag<F, O>`, in its own namespace, next to the
`defineValidator` (or `definePipe`) of the same FQN; the options type is shared, so the IDE
completes and checks a tag's options and `leyyo gen` reads them from the literal:

```ts
// src/rules/tax-rule.ts
export interface TaxRuleOpt {
  readonly max: number;
}
export const TaxRule = defineValidator<TaxRuleOpt>({ fqn: 'foobar.TaxRule', ... });
export const SameCurrency = defineValidator({ fqn: 'foobar.SameCurrency', targets: ['class'], ... });

// src/rules/tags.ts, exported as `export type * as foobar from './tags.ts'`
import type { RuleTag } from '@leyyo/rule-types';
import type { TaxRuleOpt } from './tax-rule.ts';

export type TaxRule<O extends TaxRuleOpt> = RuleTag<'foobar.TaxRule', O>;
export type SameCurrency = RuleTag<'foobar.SameCurrency'>;

// a DTO
export interface InvoiceDto extends foobar.SameCurrency {
  rate: number & foobar.TaxRule<{ max: 20 }>;
}
```

- An empty interface that extends `RuleTag` is the same tag, but typescript-eslint's
  `no-empty-object-type` refuses it; the type alias passes.
- A tag an interface extends is a rule of the whole DTO: its validator has `targets: ['class']`.
- A tag whose FQN no loaded module defines is the developer error
  `leyyo.core.types.unknown-rule`, naming the field and the FQN: at the start for the records
  read by then, else at the first use of the type.
- `ruleTag` is the key of the tag's member, exported for a tag written by hand.

## Marks

- `ServerSet<T>`: a field the server sets (`id`, `createdAt`); its input value is ignored and it
  is read-only in documents. `@ServerSet()` of `@leyyo/core` is the same on a class field.
- `Secret<T>`: masked in logs and error params, never sent in answers, like `@Secret()`.
- `InHeader<T, 'Name'>` and `InCookie<T, 'name'>`: an input field read from a request header or
  a cookie, like `@Header('Name')` and `@Cookie('name')` of `@leyyo/common-http`; without a name,
  the field's own name. An interface input takes its other fields from the path, the query or the
  body.
- `interface X extends leyyo.Strict` refuses the input fields it does not declare,
  `leyyo.AllowExtraProperties` keeps them; without either the application's `INPUT_EXTRA` decides
  (dropped with a log by default).
- `interface Abc extends leyyo.Namespace<'velo.Sales'>` puts the interface into a namespace: its
  FQN is `velo.Sales.Abc`, not the package's prefix and its name (`leyyo gen`). Its key is its
  own, so it stands next to `leyyo.Strict` and the rule tags.

## Options

The options of the rules of leyyo/rule-mono (`IbanOptions`, `CountryOptions`, ...) live here; the
rule packages import them. The literals `TrimSide`, `HashAlgorithm` and `HashEncoding` live here
too, with their lists; the rule packages register them.
