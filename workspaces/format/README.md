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

    ░████                                           ░██
   ░██                                              ░██
░████████░███████ ░██░████░█████████████  ░██████░████████
   ░██  ░██    ░██░███    ░██   ░██   ░██      ░██  ░██
   ░██  ░██    ░██░██     ░██   ░██   ░██ ░███████  ░██
   ░██  ░██    ░██░██     ░██   ░██   ░██░██   ░██  ░██
   ░██   ░███████ ░██     ░██   ░██   ░██ ░█████░██  ░████
```
<!-- banner:end -->
<!-- prettier-ignore-end -->

🟩 leyyo
🟩 rule
🟩 validator
🟩 format
🟩 stable

🟦 typescript

🟥 x-be-component
🟥 x-mr-child

Stability: stable — follows semantic versioning from 1.0.

# @leyyo/rule-format

Format validators and pipes of DTO fields for the Leyyo platform, on the
[validator](https://www.npmjs.com/package/validator) library: language, country and currency
codes, alphabets, encodings, identifiers, colors and coordinates. They run in the input pipeline
of `@leyyo/core` like the validators of `@leyyo/rule-validator`; a broken one is a
`RuleViolationError` whose rule (and i18n key) is its FQN, `leyyo.rule.<Name>`. Where zod has the
check (Base64, hexadecimal, hashes, MAC addresses), the validator asks zod through
`@leyyo/rule-zod` instead.

```bash
npm install @leyyo/rule-format @leyyo/rule @leyyo/rule-zod @leyyo/util-collection @leyyo/core
```

```ts
import { Field } from '@leyyo/core';
import { IsCountry, IsHexColor, IsSemVer, StripLow } from '@leyyo/rule-format';

class ReleaseDto {
  @Field('leyyo.core.PlainText')
  @IsSemVer()
  version!: string;
  @Field('leyyo.core.PlainText')
  @IsCountry()
  country!: string;
  @Field('leyyo.core.PlainText')
  @IsHexColor()
  color!: string;
  @Field('leyyo.core.PlainText')
  @StripLow({ keepNewLines: true })
  notes!: string;
}
```

| Group       | Validators                                                                                                                           |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| codes       | `IsLocale`, `IsCountry`, `IsCurrency`                                                                                                |
| characters  | `IsAlpha`, `IsAlphanumeric`, `IsAscii`, `IsMultibyte`, `IsLowercase`, `IsUppercase`, `IsDigits`, `IsDecimal`, `IsByteLength`         |
| encodings   | `IsBase32`, `IsBase58`, `IsBase64`, `IsHexadecimal`, `IsDataUri`                                                                     |
| identifiers | `IsHash`, `IsMongoId`, `IsSemVer`, `IsMimeType`, `IsIsrc`, `IsIssn`, `IsImei`, `IsBic`, `IsPassportNumber`, `IsFqdn`, `IsMacAddress` |
| colors      | `IsHexColor`, `IsRgbColor`                                                                                                           |
| coordinates | `IsLatLong`, `IsLatitude`, `IsLongitude`                                                                                             |
| pipes       | `Escape`, `Unescape`, `StripLow`                                                                                                     |

- The validators check texts; any other value fails. `IsLatitude` and `IsLongitude` also take
  numbers; as format types (`Latitude`, `Longitude` of `@leyyo/rule-types`) the value is a number,
  and a numeric text is read as one.
- Locales are the validator library's (`tr-TR`, `de-DE`); a locale it does not know fails where
  the rule is used, as a `DeveloperError` with the key `leyyo.rule.invalid-option`.
- `IsBase64` and `IsHexadecimal` let an empty text pass; add `@NotEmpty()` of
  `@leyyo/rule-validator` when there must be some.
- `IsImei` and `IsPassportNumber` check personal data: mark such fields `@Pii`.
- `Escape` and `Unescape` are not idempotent (`&amp;` becomes `&amp;amp;`); a field is escaped
  once. They run before the validators.
- E-mail addresses, URLs, hosts and ports are checked by `Email`, `Url`, `Host` and `Port` of
  `@leyyo/core`; IBANs, card numbers, UUIDs, IP addresses, phone numbers and ISO dates by
  `@leyyo/rule-validator`.
- API documents read each rule's JSON Schema keywords: `format: 'hostname'` of `IsFqdn`,
  `contentEncoding` of `IsBase64`, patterns where the check is one, limits of `IsLatitude` and
  `IsLongitude` on numbers.
- Every format rule except `IsLatLong` with `dms` also gives sample values for the documents'
  examples (`sample`), fitting its options: reserved or published test values only.
- The library itself is re-exported, the only copy in the process:
  `import { validator } from '@leyyo/rule-format'`. Applications never install `validator`.

- Texts: `src/assets/i18n/en.json` holds the message of every validator under `leyyo.rule.error`, by
  its name (`IsSemVer`), the key leyyo/core looks up for a broken rule (the leyyo `txt` rule).

## Coming from `@leyyo/type-format`

- The formats are validators now, used next to the field's type (`@Field('leyyo.core.PlainText') @IsSemVer()`);
  the casts are gone.
- Left out: `Email`, `Url`, `Port`, `Host` (in `@leyyo/core`); `Ip`, `Iban`, `CreditCard` (in
  `@leyyo/rule-validator`); `Md5` (`IsHash({ algorithm: 'md5' })`); `Lower` and `Upper` as casts
  (`Lowercase` and `Uppercase` of `@leyyo/rule-pipe` change the value, `IsLowercase` and
  `IsUppercase` check it); `HostScheme` (`Url` of `@leyyo/core`); `Folder`, `Utf8` and `LocaleDate`.
