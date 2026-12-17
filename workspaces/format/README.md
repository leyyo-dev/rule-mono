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
| names       | `IsDotParts`, `IsKafkaTopic`, `IsConsumerGroup`, `IsI18nKey`, `IsRedisKey`, `IsMetricName`, `IsFqn`                                  |
| numbers     | `IsNatural`, `IsDecimalNumber`, `IsPercent`, `IsMoney`                                                                               |
| safety      | `IsSafePath`, `IsFileName`, `IsPassword`, `IsOtp`                                                                                    |
| time        | `IsIsoDuration`, `IsYearMonth`, `IsUnixTimestamp`, `IsCronExpression`                                                                |
| generated   | `IsUlid`, `IsCuid2`, `IsNanoId`, `IsUrn`                                                                                             |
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
