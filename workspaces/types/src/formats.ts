// The format types of the validators that exist, named after what a value is. A format with a
// canonical form is branded (`Format`); one that only constrains is `Constrained`. Personal data
// is marked `pii` in its JSDoc; the catalog object of its validator carries the same mark.
import type { CaseName } from './case-alias.ts';
import type { Constrained, Format } from './format.ts';
import type {
  Base32Options,
  Base64Options,
  CountryOptions,
  DecimalOptions,
  DotPartsOptions,
  FqdnOptions,
  HashOptions,
  IbanOptions,
  ImeiOptions,
  IpOptions,
  IsoDateTimeOptions,
  IssnOptions,
  LatLongOptions,
  MacOptions,
  MetricNameOptions,
  PassportOptions,
  RgbColorOptions,
  UuidOptions,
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
