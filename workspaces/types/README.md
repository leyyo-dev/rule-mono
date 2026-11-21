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

🟦 typescript

🟥 x-js-component
🟥 x-mr-child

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
  `WebUrl`, `CountryCode`, `IpAddress`, ...
- Names never equal a global of JavaScript, TypeScript or the DOM (`WebUrl`, not `Url`;
  `MediaType`, not `MimeType`; `LocaleTag`, not `Locale`); a test checks it.
- An own format: `type TaxNumber = Format<'com.acme.IsTaxNumber'>`.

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

## Marks

- `ServerSet<T>`: a field the server sets (`id`, `createdAt`); its input value is ignored and it
  is read-only in documents. `@ServerSet()` of `@leyyo/core` is the same on a class field.
- `Secret<T>`: masked in logs and error params, never sent in answers, like `@Secret()`.
- `interface X extends leyyo.Strict` refuses the input fields it does not declare,
  `leyyo.AllowExtraProperties` keeps them; without either the application's `INPUT_EXTRA` decides
  (dropped with a log by default).

## Options

The options of the rules of leyyo/rule-mono (`IbanOptions`, `CountryOptions`, ...) live here; the
rule packages import them. The literals `TrimSide`, `HashAlgorithm` and `HashEncoding` live here
too, with their lists; the rule packages register them.
