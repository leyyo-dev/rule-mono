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
| codes       | `IsLocale`, `IsCountry`, `IsCurrency`, `IsLanguage`, `IsSubdivision`                                                                 |
| characters  | `IsAlpha`, `IsAlphanumeric`, `IsAscii`, `IsMultibyte`, `IsLowercase`, `IsUppercase`, `IsDigits`, `IsDecimal`, `IsByteLength`         |
| encodings   | `IsBase32`, `IsBase58`, `IsBase64`, `IsBase64Url`, `IsHexadecimal`, `IsDataUri`, `IsUtf8`, `IsJsonText`, `IsEmoji`                   |
| identifiers | `IsHash`, `IsMongoId`, `IsSemVer`, `IsMimeType`, `IsIsrc`, `IsIssn`, `IsImei`, `IsBic`, `IsPassportNumber`, `IsFqdn`, `IsMacAddress` |
| names       | `IsDotParts`, `IsKafkaTopic`, `IsConsumerGroup`, `IsI18nKey`, `IsRedisKey`, `IsMetricName`, `IsFqn`                                  |
| numbers     | `IsNatural`, `IsDecimalNumber`, `IsPercent`, `IsMoney`                                                                               |
| safety      | `IsSafePath`, `IsFileName`, `IsFolder`, `IsPassword`, `IsOtp`                                                                        |
| time        | `IsIsoDuration`, `IsYearMonth`, `IsUnixTimestamp`, `IsCronExpression`, `IsLocaleDate`                                                |
| generated   | `IsUlid`, `IsCuid2`, `IsNanoId`, `IsXid`, `IsKsuid`, `IsUrn`                                                                         |
| network     | `IsIpCidr`, `IsHostname`, `IsJwt`, `IsHttpHeaderName`                                                                                |
| commerce    | `IsGtin`, `IsEan13`, `IsUpc`, `IsIsbn`, `IsIsin`, `IsLei`, `IsVatNumber`, `IsPostalCode`, `IsCardExpiry`                             |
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
- The names follow the platform's naming rules, each validator with its FQN and format type of
  `@leyyo/rule-types` (`DotParts`, `KafkaTopic`, `ConsumerGroup`, `I18nKey`, `RedisKey`,
  `MetricName`, `QualifiedName`):
  - `IsDotParts({ min, max })`: lowercase kebab-case parts joined by `.`, any number from 1 by
    default.
  - `IsKafkaTopic`: `<domain>.<event-name>` (`orders.order-created`) with an optional version
    segment from `v2`; never a dead letter topic (`.dlq`), at most 249 characters.
  - `IsConsumerGroup`: `<service-name>.<purpose>`. The three-part group of a broadcast consumer is
    built by the broker library from the pod's name, never given, so it fails.
  - `IsI18nKey`: three or more kebab-case parts (`sales-ui.order.status`).
  - `IsRedisKey`: three or more parts joined by `:`, kebab-case but the last one, which is free
    text without spaces (`user-service:session:42`).
  - `IsMetricName({ kind })`: two or more snake_case words; a `counter` ends with `_total`, the
    other kinds never do, and a `histogram` or `summary` never ends with `_bucket`, `_count` or
    `_sum`. Base units are not checked.
  - `IsFqn`: an FQN as `isValidFqn` of `@leyyo/core` takes it; the type is `QualifiedName`, since
    `Fqn` is the core's decorator.
- The numbers (`Natural`, `Decimal`, `Percent`, `Money`, `UnixTimestamp` of `@leyyo/rule-types`)
  check numbers; as format types or on a `number` field a numeric text is read as one:
  - `IsNatural`: a safe integer, 0 or more.
  - `IsDecimalNumber({ scale })`: at most `scale` digits after the point (0 to 20); `0.1 + 0.2`
    fails `{ scale: 2 }`. Not `IsDecimal`, which checks a decimal number written as a text.
  - `IsPercent`: from 0 to 100, both included.
  - `IsMoney`: an amount in the minor unit of its currency, a safe integer (`1999` for 19.99);
    the currency is another field.
- Safety (`SafePath`, `FileName`, `Password`, `Otp`):
  - `IsSafePath`: a relative path of `/`-separated names that cannot leave the folder it is joined
    to: no leading `/`, no drive letter, no `\`, no empty, `.` or `..` part, no control characters.
  - `IsFileName`: one name portable to Linux, macOS and Windows: at most 255 bytes, none of
    `/ \ < > : " | ? *`, not `.` or `..`, not ending with a space or a dot, not a device name of
    Windows (`CON`, `nul.txt`, `COM1`).
  - `IsPassword({ minLength, classes })`: at least `minLength` characters (8 by default, as NIST SP
    800-63B asks) with each of `classes` (`lower`, `upper`, `digit`, `symbol`; none by default, as
    NIST advises); the violation's `missing` param names the classes it lacks. Mark the field
    `@Secret()` too.
  - `IsOtp({ length })`: a code of `length` digits, 6 by default (4 to 10), as a text.
- Time (`IsoDuration`, `YearMonth`, `UnixTimestamp`, `CronExpression`; `TimeZone` is the
  validator `leyyo.core.TimeZone` of `@leyyo/core`):
  - `IsIsoDuration`: an ISO 8601 duration (`P1DT2H`, `PT30M`, `P2W`), on zod.
  - `IsYearMonth`: `YYYY-MM`.
  - `IsUnixTimestamp`: whole seconds, negative before 1970, as far as a `Date` reaches; a time in
    milliseconds passes as one far in the future.
  - `IsCronExpression`: the five fields of Kubernetes CronJobs and the cron daemons, with names
    (`jan`, `mon`), ranges, steps and lists, or a macro (`@daily`); no seconds field, none of
    Quartz's `?`, `L`, `W`, `#`.
- Generated identifiers (`Ulid`, `Cuid2`, `NanoId`, `Urn`; `Slug` is `IsSlug` of
  `@leyyo/text-slug`): `IsUlid` (Crockford's Base32, the first character 0 to 7, either case),
  `IsCuid2` (as `isCuid` of `@paralleldrive/cuid2` takes it), `IsNanoId({ length })` (21
  characters of the default alphabet by default), `IsUrn` (RFC 8141, with its r-, q- and
  f-components; the namespace is not looked up).
- The network (`IpCidr`, `Hostname`, `Jwt`, `Base64Url`, `JsonText`, `HttpHeaderName` of
  `@leyyo/rule-types`):
  - `IsIpCidr({ version })`: an address and the length of its prefix (`10.0.0.0/8`,
    `2001:db8::/32`), of IPv4, IPv6 or both, on zod. The address need not be the first of its
    block. An address alone is `IsIp` of `@leyyo/rule-validator`.
  - `IsHostname`: a host name of RFC 1123 (`api.example.com`, `localhost`, `db-1`), on zod: no
    top-level domain is asked for (`IsFqdn` does), no underscores. The text of an IPv4 address
    passes, as its labels are digits.
  - `IsJwt`: the compact form of a JSON Web Token: three Base64URL parts, the first a header with
    an `alg`, on zod. Its form only: nothing is verified (`@leyyo/security-jwt` does). Mark the
    field `@Secret()`.
  - `IsBase64Url`: the same check as `IsBase64({ urlSafe: true })`, under a name of its own, so
    `Base64Url` is a format type.
  - `IsJsonText`: a text `JSON.parse` reads (an object, an array, or a single value such as
    `"x"`, `12` or `null`). The field keeps the text.
  - `IsHttpHeaderName`: a token of RFC 9110 (`Content-Type`), either case.
  - `IsXid` and `IsKsuid` take the forms zod's `xid` and `ksuid` take; `IsEmoji` a text of emoji
    only (zod's `emoji`: skin tones, flags, keycaps and joined families pass; a digit alone does
    not). zod's `cuid` (the first version, replaced by CUID2) and `guid` (a UUID of any variant)
    have no rule.
- Commerce (`Gtin`, `Ean13`, `Upc`, `Isbn`, `Isin`, `Lei`, `VatNumber`, `PostalCode`, `CardExpiry`):
  - `IsGtin({ length })`: 8, 12, 13 or 14 digits with GS1's check digit; `IsEan13` and `IsUpc`
    (UPC-A, 12 digits) are the two common lengths as formats of their own. Own code: the
    validator library's `isEAN` takes no 12 digits.
  - `IsIsbn({ version })`: ISBN-10 or ISBN-13 with its check digit, with or without dashes.
  - `IsIsin`: two letters, nine letters or digits and a check digit, upper case.
  - `IsLei`: 18 letters and digits and two check digits (MOD 97-10 of ISO 7064), own code.
  - `IsVatNumber({ country })`: the form of one country, by the code its numbers start with (`EL`
    for Greece), as the validator library knows it; most countries' numbers pass without the code
    too. The country is required: a wrong one fails where the rule is used.
  - `IsPostalCode({ country })`: the form of one country, or of any without the option. The
    countries are the validator library's and Turkey (five digits, the province `01` to `81`
    first), which the library lacks.
  - `IsCardExpiry`: `MM/YY`, its form only; whether it has passed is checked when the card is
    charged. A card's security code (CVV) has no rule on purpose: it is never stored.
- `IsLanguage` takes an assigned ISO 639-1 code in lower case (`tr`); `IsSubdivision` an ISO
  3166-2 code (`TR-34`, `US-CA`) under an assigned country, in upper case. The subdivision itself
  is not looked up.
- The formats the old `@leyyo/type-format` had and this package had left out:
  - `IsFolder({ absolute })`: the path of a folder as POSIX writes it, absolute (`/var/data`) or
    relative (`reports/2026`), with an optional `/` at its end; `absolute: true` or `false`
    takes only one kind. No `.` or `..` part, no `\`, no drive letter. Own code, no library. A path
    a caller gives to be joined to a folder is `IsSafePath`.
  - `IsUtf8`: well-formed UTF-8: bytes (`Buffer`, `Uint8Array`, `ArrayBuffer`) that decode
    without an error, or a text without a lone surrogate (which JSON can carry and UTF-8 cannot).
  - `IsLocaleDate({ format })`: a date of the calendar in the order and width of `format`
    (`DD.MM.YYYY`, `MM/DD/YYYY`, `YYYY-MM-DD`, `D.M.YY`): day, month and year in one of the three
    common orders, joined by one of `.`, `/` and `-`. `29.02.2026` fails. The format is required.
    Between services a date is `IsIsoDate` of `@leyyo/rule-validator`.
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
  `IsUppercase` check it); `HostScheme` (`Url` of `@leyyo/core`).
- `Folder`, `Utf8` and `LocaleDate` are back as the validators `IsFolder`, `IsUtf8` and
  `IsLocaleDate`; they check and never cast.
