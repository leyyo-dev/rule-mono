// The format types of the validators that exist, named after what a value is. A format with a
// canonical form is branded (`Format`); one that only constrains is `Constrained`. Personal data
// is marked `pii` in its JSDoc; the catalog object of its validator carries the same mark.
import type { CaseName } from './case-alias.ts';
import type { Constrained, Format } from './format.ts';
import type {
  Base32Options,
  Base64Options,
  CountryOptions,
  DecimalNumberOptions,
  DecimalOptions,
  DotPartsOptions,
  FolderOptions,
  FqdnOptions,
  GtinOptions,
  HashOptions,
  IbanOptions,
  ImeiOptions,
  IpOptions,
  IsbnOptions,
  IsoDateTimeOptions,
  IssnOptions,
  LatLongOptions,
  LocaleDateOptions,
  MacOptions,
  MetricNameOptions,
  NanoIdOptions,
  OtpOptions,
  PassportOptions,
  PasswordOptions,
  PostalCodeOptions,
  RgbColorOptions,
  UuidOptions,
  VatNumberOptions,
} from './options.ts';

/** Options of `WebUrl`, the validator `Url` of `@leyyo/core`. */
export interface UrlOptions {
  /** Allowed protocols without the colon, e.g. `['https']`; any by default. */
  readonly protocols?: readonly string[];
}

/** Options of `PlainText`, the format `leyyo.core.PlainText` (leyyo/common-mono [105]). */
export interface PlainTextOptions {
  /** At least this many characters. */
  readonly min?: number;
  /** At most this many characters. */
  readonly max?: number;
  /** Whether a line break is refused; `false` by default. */
  readonly singleLine?: boolean;
  /** The value a pipe fills in when it is missing. */
  readonly default?: string;
}

/** Options of `Integer`, the format `leyyo.core.Integer` (leyyo/common-mono [105]). */
export interface IntegerOptions {
  /** The smallest value allowed. */
  readonly min?: number;
  /** The largest value allowed. */
  readonly max?: number;
  /** The value a pipe fills in when it is missing. */
  readonly default?: number;
}

// Branded: a value of these went through the validator and its canonical pipe.

/** An email address in its canonical form; `pii`. */
export type Email = Format<'leyyo.core.Email'>;
/** An IBAN in its electronic form, without spaces and in upper case (`TR33...`); `pii`. */
export type Iban<O extends IbanOptions | undefined = IbanOptions | undefined> = Format<
  'leyyo.rule.IsIban',
  O
>;
/** A phone number in the E.164 form (`+905551234567`); `pii`. */
export type PhoneNumber = Format<'leyyo.rule.IsPhoneNumber'>;
/** A date as `YYYY-MM-DD`, never a JavaScript `Date`. */
export type IsoDate = Format<'leyyo.rule.IsIsoDate'>;
/** A UUID in lower case (RFC 9562). */
export type Uuid<O extends UuidOptions | undefined = UuidOptions | undefined> = Format<
  'leyyo.rule.IsUuid',
  O
>;

// Constrained: a plain value fits, the rule only checks it.

/** A text with no surrounding spaces and at least one character. */
export type PlainText<O extends PlainTextOptions | undefined = PlainTextOptions | undefined> =
  Constrained<'leyyo.core.PlainText', O>;
/** A safe integer, from -(2⁵³ − 1) to 2⁵³ − 1 (`Number.isSafeInteger`); larger values are `bigint`. */
export type Integer<O extends IntegerOptions | undefined = IntegerOptions | undefined> =
  Constrained<'leyyo.core.Integer', O, number>;
/** A URL, of the given protocols when they are set. */
export type WebUrl<O extends UrlOptions | undefined = UrlOptions | undefined> = Constrained<
  'leyyo.core.Url',
  O
>;
/** A host name (RFC 1123) or an IP address. */
export type Host = Constrained<'leyyo.core.Host'>;
/** A port number, from 1 to 65535. */
export type Port = Constrained<'leyyo.core.Port', undefined, number>;
/** A BIC / SWIFT code of a bank. */
export type Bic = Constrained<'leyyo.rule.IsBic'>;
/** A payment card number that passes the Luhn check; `pii`. */
export type CardNumber = Constrained<'leyyo.rule.IsCardNumber'>;
/**
 * A Turkish citizen number (T.C. kimlik numarası) with right check digits (`10000000146`); `pii`.
 * Constrained, not branded: `IsTckn` has no canonical pipe, the eleven digits are the value.
 */
export type Tckn = Constrained<'leyyo.rule.IsTckn'>;
/** A country code of ISO 3166-1, alpha-2 by default. */
export type CountryCode<O extends CountryOptions | undefined = CountryOptions | undefined> =
  Constrained<'leyyo.rule.IsCountry', O>;
/** A currency code of ISO 4217 (`TRY`, `EUR`). */
export type CurrencyCode = Constrained<'leyyo.rule.IsCurrency'>;
/** A `data:` URI (RFC 2397). */
export type DataUri = Constrained<'leyyo.rule.IsDataUri'>;
/** A fully qualified domain name (`example.com`). */
export type Fqdn<O extends FqdnOptions | undefined = FqdnOptions | undefined> = Constrained<
  'leyyo.rule.IsFqdn',
  O
>;
/** A color as `#rgb` or `#rrggbb`. */
export type HexColor = Constrained<'leyyo.rule.IsHexColor'>;
/** A color as `rgb(...)` or `rgba(...)`. */
export type RgbColor<O extends RgbColorOptions | undefined = RgbColorOptions | undefined> =
  Constrained<'leyyo.rule.IsRgbColor', O>;
/** A hash digest of the given algorithm, hex by default. */
export type HashDigest<O extends HashOptions = HashOptions> = Constrained<'leyyo.rule.IsHash', O>;
/** An IMEI number of a mobile device; `pii`. */
export type Imei<O extends ImeiOptions | undefined = ImeiOptions | undefined> = Constrained<
  'leyyo.rule.IsImei',
  O
>;
/** An IPv4 or IPv6 address. */
export type IpAddress<O extends IpOptions | undefined = IpOptions | undefined> = Constrained<
  'leyyo.rule.IsIp',
  O
>;
/** A date and time of ISO 8601 in UTC (`2026-11-17T10:00:00Z`). */
export type IsoDateTime<O extends IsoDateTimeOptions | undefined = IsoDateTimeOptions | undefined> =
  Constrained<'leyyo.rule.IsIsoDateTime', O>;
/** A time of day as `HH:mm` or `HH:mm:ss`. */
export type IsoTime = Constrained<'leyyo.rule.IsIsoTime'>;
/** An ISRC code of a recording. */
export type Isrc = Constrained<'leyyo.rule.IsIsrc'>;
/** An ISSN of a serial publication. */
export type Issn<O extends IssnOptions | undefined = IssnOptions | undefined> = Constrained<
  'leyyo.rule.IsIssn',
  O
>;
/** A latitude and a longitude in one text. */
export type LatLong<O extends LatLongOptions | undefined = LatLongOptions | undefined> =
  Constrained<'leyyo.rule.IsLatLong', O>;
/** A latitude in decimal degrees, from -90 to 90; a numeric text is read as a number. */
export type Latitude = Constrained<'leyyo.rule.IsLatitude', undefined, number>;
/** A longitude in decimal degrees, from -180 to 180; a numeric text is read as a number. */
export type Longitude = Constrained<'leyyo.rule.IsLongitude', undefined, number>;
/** A language tag of BCP 47 (`tr-TR`). */
export type LocaleTag = Constrained<'leyyo.rule.IsLocale'>;
/** A MAC address. */
export type MacAddress<O extends MacOptions | undefined = MacOptions | undefined> = Constrained<
  'leyyo.rule.IsMacAddress',
  O
>;
/** A media type of RFC 6838 (`application/json`); not `MimeType`, a name of the DOM. */
export type MediaType = Constrained<'leyyo.rule.IsMimeType'>;
/** A MongoDB ObjectId as 24 hex digits. */
export type MongoId = Constrained<'leyyo.rule.IsMongoId'>;
/** A passport number of the given country; `pii`. */
export type PassportNumber<O extends PassportOptions = PassportOptions> = Constrained<
  'leyyo.rule.IsPassportNumber',
  O
>;
/** A version of Semantic Versioning 2.0.0 (`1.2.3-beta.1`). */
export type SemVer = Constrained<'leyyo.rule.IsSemVer'>;
/** A text in Base32 (RFC 4648 or Crockford). */
export type Base32<O extends Base32Options | undefined = Base32Options | undefined> = Constrained<
  'leyyo.rule.IsBase32',
  O
>;
/** A text in Base58. */
export type Base58 = Constrained<'leyyo.rule.IsBase58'>;
/** A text in Base64 (RFC 4648), URL-safe when asked. */
export type Base64<O extends Base64Options | undefined = Base64Options | undefined> = Constrained<
  'leyyo.rule.IsBase64',
  O
>;
/** A text of hexadecimal digits. */
export type Hexadecimal = Constrained<'leyyo.rule.IsHexadecimal'>;
/** A decimal number written as a text, in the separator of a locale. */
export type DecimalText<O extends DecimalOptions | undefined = DecimalOptions | undefined> =
  Constrained<'leyyo.rule.IsDecimal', O>;
/** A text of the digits 0-9 only. */
export type Digits = Constrained<'leyyo.rule.IsDigits'>;
/**
 * Lowercase kebab-case parts joined by `.` (`orders.order-created`), `min` to `max` of them; the
 * base of `KafkaTopic`, `ConsumerGroup` and `I18nKey`.
 */
export type DotParts<O extends DotPartsOptions | undefined = DotPartsOptions | undefined> =
  Constrained<'leyyo.rule.IsDotParts', O>;
/**
 * A Kafka event or command topic: `<domain>.<event-name>` in kebab-case (`orders.order-created`),
 * with an optional version segment from `v2` (`orders.order-created.v2`); never a dead letter
 * topic (`.dlq`), which only the broker library names.
 */
export type KafkaTopic = Constrained<'leyyo.rule.IsKafkaTopic'>;
/**
 * A Kafka consumer group: `<service-name>.<purpose>` in kebab-case
 * (`billing-service.invoice-generator`). The group of a broadcast consumer, with the instance as
 * a third part, is built by the broker library only, never given.
 */
export type ConsumerGroup = Constrained<'leyyo.rule.IsConsumerGroup'>;
/** A translation key: three or more kebab-case parts joined by `.` (`sales-ui.order.status`). */
export type I18nKey = Constrained<'leyyo.rule.IsI18nKey'>;
/**
 * A Redis key: three or more parts joined by `:`, kebab-case but the last one, which is free text
 * without spaces (`user-service:session:42`).
 */
export type RedisKey = Constrained<'leyyo.rule.IsRedisKey'>;
/**
 * A Prometheus metric name: two or more snake_case words (`orders_created_total`); a counter ends
 * with `_total` (`MetricName<{ kind: 'counter' }>`). Base units (`_seconds`, `_bytes`) are not
 * checked.
 */
export type MetricName<O extends MetricNameOptions | undefined = MetricNameOptions | undefined> =
  Constrained<'leyyo.rule.IsMetricName', O>;
/**
 * A fully qualified name of the core (`leyyo.rule.IsFqn`, `velo.sales.Order`): dot-separated
 * segments of letters, digits, `_`, `$` and `-`, each not starting with a digit or `-`. Not
 * `Fqn`, the decorator of `@leyyo/core`.
 */
export type QualifiedName = Constrained<'leyyo.rule.IsFqn'>;
// The basics, safety, time and identifiers (rule-10): they only constrain.

/** A natural number: a safe integer, 0 or more (ISO 80000-2 counts 0 in). */
export type Natural = Constrained<'leyyo.rule.IsNatural', undefined, number>;
/**
 * A finite number with at most `scale` digits after the decimal point (`Decimal<{ scale: 2 }>`
 * takes `19.99`, not `19.999`). Not `DecimalText`, a decimal number written as a text.
 */
export type Decimal<O extends DecimalNumberOptions | undefined = DecimalNumberOptions | undefined> =
  Constrained<'leyyo.rule.IsDecimalNumber', O, number>;
/** A percentage from 0 to 100, both included (`12.5` is 12.5 %). */
export type Percent = Constrained<'leyyo.rule.IsPercent', undefined, number>;
/**
 * An amount of money in the minor unit of its currency, as a safe integer (`1999` for 19.99 TRY);
 * negative for a refund or a debt. The currency is another field (`CurrencyCode`).
 */
export type Money = Constrained<'leyyo.rule.IsMoney', undefined, number>;
/**
 * A relative path of `/`-separated names (`reports/2026/summary.pdf`): no leading `/`, no drive
 * letter, no `\`, no empty, `.` or `..` part, no control characters; it cannot leave the folder it
 * is joined to.
 */
export type SafePath = Constrained<'leyyo.rule.IsSafePath'>;
/**
 * The name of one file, portable to Linux, macOS and Windows (`summary.pdf`): at most 255 bytes,
 * none of `/ \ < > : " | ? *` and no control characters, not `.` or `..`, not ending with a space or
 * a dot, not a reserved device name of Windows (`CON`, `NUL`, `COM1`, ...).
 */
export type FileName = Constrained<'leyyo.rule.IsFileName'>;
/**
 * A password of at least `minLength` characters (8 by default) with each of `classes`
 * (`Password<{ minLength: 12, classes: ['upper', 'digit'] }>`). Mark the field `Secret` too.
 */
export type Password<O extends PasswordOptions | undefined = PasswordOptions | undefined> =
  Constrained<'leyyo.rule.IsPassword', O>;
/** A one-time code of `length` digits, 6 by default (`042917`); a text, so leading zeros stay. */
export type Otp<O extends OtpOptions | undefined = OtpOptions | undefined> = Constrained<
  'leyyo.rule.IsOtp',
  O
>;
/**
 * A time zone of the IANA database (`Europe/Istanbul`) or `UTC`, as the runtime knows it. The
 * validator `leyyo.core.TimeZone` of `@leyyo/core`.
 */
export type TimeZone = Constrained<'leyyo.core.TimeZone'>;
/** A duration of ISO 8601 (`P1DT2H`, `PT30M`, `P2W`). */
export type IsoDuration = Constrained<'leyyo.rule.IsIsoDuration'>;
/** A month of a year as `YYYY-MM` (`2026-12`). */
export type YearMonth = Constrained<'leyyo.rule.IsYearMonth'>;
/** A Unix time in whole seconds (`1767225600`), negative before 1970, as far as a `Date` reaches. */
export type UnixTimestamp = Constrained<'leyyo.rule.IsUnixTimestamp', undefined, number>;
/**
 * A cron schedule of five fields, minute, hour, day of the month, month and day of the week
 * (`0 3 * * 1-5`), or one of the macros `@hourly`, `@daily`, `@weekly`, `@monthly`, `@yearly`.
 */
export type CronExpression = Constrained<'leyyo.rule.IsCronExpression'>;
/** A ULID: 26 characters of Crockford's Base32, the first from `0` to `7`. */
export type Ulid = Constrained<'leyyo.rule.IsUlid'>;
/** A CUID2: a lowercase letter, then lowercase letters and digits, 2 to 32 characters in all. */
export type Cuid2 = Constrained<'leyyo.rule.IsCuid2'>;
/** A Nano ID of `length` characters (21 by default) of `A-Z`, `a-z`, `0-9`, `_` and `-`. */
export type NanoId<O extends NanoIdOptions | undefined = NanoIdOptions | undefined> = Constrained<
  'leyyo.rule.IsNanoId',
  O
>;
/**
 * A slug: lowercase letters and digits in parts joined by `-` (`summer-sale-2026`). The validator
 * `leyyo.text.IsSlug` of `@leyyo/text-slug`.
 */
export type Slug = Constrained<'leyyo.text.IsSlug'>;
/** A URN of RFC 8141 (`urn:isbn:9780141036144`, `urn:ietf:rfc:8141`). */
export type Urn = Constrained<'leyyo.rule.IsUrn'>;
// The network, commerce and i18n formats (rule-10), more of zod's formats (rule-2) and the
// formats left out of the old format package (rule-3): they only constrain.

/**
 * A block of IP addresses in CIDR notation: an address and the length of its prefix
 * (`10.0.0.0/8`, `2001:db8::/32`); of one version when asked (`IpCidr<{ version: 4 }>`).
 */
export type IpCidr<O extends IpOptions | undefined = IpOptions | undefined> = Constrained<
  'leyyo.rule.IsIpCidr',
  O
>;
/**
 * A host name of RFC 1123 (`api.example.com`, `localhost`): labels of letters, digits and inner
 * dashes, 253 characters at most; a top-level domain is not asked for, unlike `Fqdn`, and an IP
 * address is `IpAddress` (`Host` takes both).
 */
export type Hostname = Constrained<'leyyo.rule.IsHostname'>;
/**
 * A JSON Web Token in its compact form: three Base64URL parts joined by dots, the first a JSON
 * object with an `alg`. Its form only: the signature is not verified. A secret: mark the field
 * `Secret` too.
 */
export type Jwt = Constrained<'leyyo.rule.IsJwt'>;
/** A text in Base64URL (RFC 4648 section 5): `-` and `_`, no padding. */
export type Base64Url = Constrained<'leyyo.rule.IsBase64Url'>;
/** A text that is one JSON value (RFC 8259): an object, an array, a text, a number, `true`, `false` or `null`. */
export type JsonText = Constrained<'leyyo.rule.IsJsonText'>;
/** The name of an HTTP header (`Content-Type`, `request-id`): a token of RFC 9110. */
export type HttpHeaderName = Constrained<'leyyo.rule.IsHttpHeaderName'>;
/** An XID: 20 characters of Base32hex (`9m4e2mr0ui3e8a215n4g`). */
export type Xid = Constrained<'leyyo.rule.IsXid'>;
/** A KSUID: 27 letters and digits (`0ujtsYcgvSTl8PAuAdqWYSMnLOv`). */
export type Ksuid = Constrained<'leyyo.rule.IsKsuid'>;
/** A text of emoji only (`👍`, `🇹🇷`), one or more. */
export type Emoji = Constrained<'leyyo.rule.IsEmoji'>;
/**
 * A Global Trade Item Number of GS1 with a right check digit: 8, 12, 13 or 14 digits, or of one
 * length (`Gtin<{ length: 14 }>`). `Ean13` and `Upc` are the common ones.
 */
export type Gtin<O extends GtinOptions | undefined = GtinOptions | undefined> = Constrained<
  'leyyo.rule.IsGtin',
  O
>;
/** An EAN-13 (GTIN-13), the barcode of retail goods outside North America: 13 digits. */
export type Ean13 = Constrained<'leyyo.rule.IsEan13'>;
/** A UPC-A (GTIN-12), the barcode of retail goods in North America: 12 digits. */
export type Upc = Constrained<'leyyo.rule.IsUpc'>;
/** An ISBN of a book with a right check digit, ISBN-10 or ISBN-13 (`Isbn<{ version: 13 }>`). */
export type Isbn<O extends IsbnOptions | undefined = IsbnOptions | undefined> = Constrained<
  'leyyo.rule.IsIsbn',
  O
>;
/** An ISIN of a security (ISO 6166): two letters, nine letters or digits and a check digit. */
export type Isin = Constrained<'leyyo.rule.IsIsin'>;
/** A Legal Entity Identifier (ISO 17442): 18 letters and digits and two check digits. */
export type Lei = Constrained<'leyyo.rule.IsLei'>;
/** A VAT number of one country, in that country's form (`VatNumber<{ country: 'DE' }>`). */
export type VatNumber<O extends VatNumberOptions = VatNumberOptions> = Constrained<
  'leyyo.rule.IsVatNumber',
  O
>;
/** A postal code, of one country when asked (`PostalCode<{ country: 'TR' }>`). */
export type PostalCode<O extends PostalCodeOptions | undefined = PostalCodeOptions | undefined> =
  Constrained<'leyyo.rule.IsPostalCode', O>;
/**
 * The expiry of a payment card as `MM/YY` (`08/29`): its form only, not whether it has passed.
 * The security code of a card (CVV) has no format on purpose: it is never stored.
 */
export type CardExpiry = Constrained<'leyyo.rule.IsCardExpiry'>;
/** A language code of ISO 639-1: two lowercase letters (`tr`, `en`). */
export type LanguageCode = Constrained<'leyyo.rule.IsLanguage'>;
/**
 * A subdivision code of ISO 3166-2: an assigned country code, a dash and one to three letters or
 * digits (`TR-34`, `US-CA`); the subdivision itself is not looked up.
 */
export type Subdivision = Constrained<'leyyo.rule.IsSubdivision'>;
/**
 * The path of a folder, parts joined by `/`: absolute (`/var/data`) or relative (`reports/2026`),
 * or one of them (`Folder<{ absolute: true }>`); no `.` or `..` part, no `\`, no drive letter.
 */
export type Folder<O extends FolderOptions | undefined = FolderOptions | undefined> = Constrained<
  'leyyo.rule.IsFolder',
  O
>;
/** A text that UTF-8 can carry: no surrogate without its pair. */
export type Utf8 = Constrained<'leyyo.rule.IsUtf8'>;
/**
 * A calendar date written in the order and width of `format`
 * (`LocaleDate<{ format: 'DD.MM.YYYY' }>` takes `31.12.2026`). Between systems use `IsoDate`.
 */
export type LocaleDate<O extends LocaleDateOptions = LocaleDateOptions> = Constrained<
  'leyyo.rule.IsLocaleDate',
  O
>;
/**
 * A text in the case `T`, by its name or an alias (`Cased<'camel'>`, `Cased<'dash'>`); it only
 * checks, so a wrong input is never turned into another valid value. Who wants the conversion too
 * writes `Cased<'camel'> & leyyo.ToCase<'camel'>`.
 */
export type Cased<T extends CaseName> = Constrained<'leyyo.text.IsCase', T>;
/**
 * The idempotency key of a queue job or a broker message, written into its data by the producer:
 * printable ASCII. The validator `leyyo.caller.IdempotencyKey` of `@leyyo/caller-idempotency`,
 * whose `@Idempotent` reads the field as the key when no `Idempotency-Key` header came.
 */
export type IdempotencyKey = Constrained<'leyyo.caller.IdempotencyKey'>;
