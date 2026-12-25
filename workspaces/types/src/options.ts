// The options of the rules of leyyo/rule-mono, moved here so -types packages and front ends can
// write them as type arguments (`Iban<{ countries: ['TR'] }>`); the rule packages import them.
import type { FieldCompareOp } from './field-compare-op.ts';
import type { HashAlgorithm } from './hash-algorithm.ts';
import type { HashEncoding } from './hash-encoding.ts';
import type { MetricKind } from './metric-kind.ts';
import type { PasswordClass } from './password-class.ts';

// @leyyo/rule-format

/** Options of `@IsCountry`. */
export interface CountryOptions {
  /**
   * `2` for `TR` (ISO 3166-1 alpha-2, the default) or `3` for `TUR` (alpha-3).
   * @see ISO 3166-1
   */
  readonly alpha?: 2 | 3;
}

/** Options of `@IsRgbColor`. */
export interface RgbColorOptions {
  /** Whether percentages pass too (`rgb(10%,20%,30%)`); `true` by default. */
  readonly percent?: boolean;
  /** Whether spaces may follow the commas (`rgb(1, 2, 3)`); `false` by default. */
  readonly spaces?: boolean;
}

/** Options of `@IsBase32`. */
export interface Base32Options {
  /**
   * Crockford's alphabet (`0-9`, `A-Z` without `I`, `L`, `O`, `U`) instead of RFC 4648's.
   * @see RFC 4648
   */
  readonly crockford?: boolean;
}

/** Options of `@IsBase64`. */
export interface Base64Options {
  /**
   * The URL-safe alphabet (`-` and `_`, padding optional) of RFC 4648; `false` by default.
   * @see RFC 4648
   */
  readonly urlSafe?: boolean;
}

/** Options of `@IsLatLong`. */
export interface LatLongOptions {
  /** Degrees, minutes and seconds (`41° 0′ 36″ N, 28° 58′ 48″ E`) instead of decimals; `false` by default. */
  readonly dms?: boolean;
}

/** Options of `@IsHash`. */
export interface HashOptions {
  readonly algorithm: HashAlgorithm;
  /** `hex` by default. */
  readonly encoding?: HashEncoding;
}

/** Options of `@IsIssn`. */
export interface IssnOptions {
  /** Whether the hyphen must be there (`0378-5955`, not `03785955`); `false` by default. */
  readonly requireHyphen?: boolean;
  /** Whether the check character `X` must be upper case; `false` by default. */
  readonly caseSensitive?: boolean;
}

/** Options of `@IsImei`. */
export interface ImeiOptions {
  /** Whether the form with hyphens (`35-209900-176148-1`) passes too; `false` by default. */
  readonly allowHyphens?: boolean;
}

/** Options of `@IsPassportNumber`. */
export interface PassportOptions {
  /** The country that issued it, as its two-letter code (`TR`); one the validator library knows. */
  readonly country: string;
}

/** Options of `@IsFqdn`. */
export interface FqdnOptions {
  /** Whether a top-level domain must be there (`example.com`, not `localhost`); `true` by default. */
  readonly requireTld?: boolean;
  /** Whether `_` may be in the labels (`_dmarc.example.com`); `false` by default. */
  readonly allowUnderscores?: boolean;
  /** Whether a dot may end it (`example.com.`); `false` by default. */
  readonly allowTrailingDot?: boolean;
  /** Whether it may start with `*.` (`*.example.com`); `false` by default. */
  readonly allowWildcard?: boolean;
}

/** Options of `@IsMacAddress`. */
export interface MacOptions {
  /** What separates the six pairs: `:` (the default) or `-`. */
  readonly delimiter?: ':' | '-';
}

/** Options of `@StripLow`. */
export interface StripLowOptions {
  /** Whether the line breaks `\n` and `\r` stay; `false` by default. */
  readonly keepNewLines?: boolean;
}

/** Options of `@IsAlpha` and `@IsAlphanumeric`. */
export interface LetterOptions {
  /** The alphabet, as the validator library names it (`tr-TR`, `de-DE`); `en-US` by default. */
  readonly locale?: string;
  /** Characters allowed besides the letters, e.g. `' -'` for names with spaces and dashes. */
  readonly ignore?: string;
}

/** Options of `@IsDecimal`. */
export interface DecimalOptions {
  /** The decimal separator of this locale (`tr-TR`: `1,5`); `en-US` (`1.5`) by default. */
  readonly locale?: string;
  /** At most this many digits after the separator; any number by default. */
  readonly maxDecimals?: number;
  /** Whether the separator and a decimal part must be there (`1` fails); `false` by default. */
  readonly force?: boolean;
}

/** Options of `@IsByteLength`; at least one of them. */
export interface ByteLengthOptions {
  readonly min?: number;
  readonly max?: number;
}

/** Options of `@IsDotParts`: how many parts; any number from 1 by default. */
export interface DotPartsOptions {
  /** At least this many parts, 1 or more. */
  readonly min?: number;
  /** At most this many parts, not below `min`. */
  readonly max?: number;
}

/** Options of `@IsMetricName`. */
export interface MetricNameOptions {
  /**
   * The kind of the metric: a `counter` ends with `_total`, the others never do; a `histogram` or
   * a `summary` never ends with `_bucket`, `_count` or `_sum`, the series its client adds. Any kind
   * by default.
   */
  readonly kind?: MetricKind;
}

/** Options of `@IsDecimalNumber`. */
export interface DecimalNumberOptions {
  /** At most this many digits after the decimal point, an integer from 0 to 20; any by default. */
  readonly scale?: number;
}

/** Options of `@IsPassword`. */
export interface PasswordOptions {
  /** At least this many characters, an integer from 1; `8` by default (NIST SP 800-63B). */
  readonly minLength?: number;
  /** The character classes that must each appear at least once; none by default. */
  readonly classes?: readonly PasswordClass[];
}

/** Options of `@IsOtp`. */
export interface OtpOptions {
  /** The number of digits, an integer from 4 to 10; `6` by default (RFC 4226). */
  readonly length?: number;
}

/** Options of `@IsNanoId`. */
export interface NanoIdOptions {
  /** The number of characters, an integer from 2 to 255; `21` by default, the library's own. */
  readonly length?: number;
}

/** Options of `@IsGtin`. */
export interface GtinOptions {
  /** The number of digits: `8`, `12`, `13` or `14`; any of them by default. */
  readonly length?: 8 | 12 | 13 | 14;
}

/** Options of `@IsIsbn`. */
export interface IsbnOptions {
  /** `10` for ISBN-10 or `13` for ISBN-13; both by default. */
  readonly version?: 10 | 13;
}

/** Options of `@IsVatNumber`. */
export interface VatNumberOptions {
  /**
   * The country whose VAT numbers are taken, as the two-letter code its numbers start with (`DE`,
   * `EL` for Greece); one the validator library knows.
   */
  readonly country: string;
}

/** Options of `@IsPostalCode`. */
export interface PostalCodeOptions {
  /**
   * The country whose postal codes are taken, as its two-letter code (`TR`, `GB`); one the rule
   * knows. Without it a code of any of those countries passes.
   * @see ISO 3166-1
   */
  readonly country?: string;
}

/** Options of `@IsFolder`. */
export interface FolderOptions {
  /**
   * `true` takes only absolute paths (`/var/data`), `false` only relative ones (`reports/2026`);
   * both by default.
   */
  readonly absolute?: boolean;
}

/** Options of `@IsLocaleDate`. */
export interface LocaleDateOptions {
  /**
   * The order and width of the parts, joined by one of `.`, `/` and `-`: `DD.MM.YYYY`,
   * `MM/DD/YYYY`, `YYYY-MM-DD`, `D.M.YY`. `YYYY` or `YY` is the year, `MM` or `M` the month, `DD`
   * or `D` the day; a part is written as wide as its letters.
   */
  readonly format: string;
}

// @leyyo/rule-pipe

/** Options of `@Unique`. */
export interface UniqueOptions {
  /** What makes two items the same, e.g. `(order) => order.id`; the whole item by default. */
  readonly by?: (item: unknown) => unknown;
}

/** Options of `@Sort`. */
export interface SortOptions {
  /** Orders two items as `Array.prototype.sort` does; numbers, texts and dates in their own order by default. */
  readonly compare?: (a: unknown, b: unknown) => number;
}

/** Options of `@Replace`. */
export interface ReplaceOptions {
  /** The text to find; every occurrence is replaced. */
  readonly search: string;
  /** What comes instead; nothing by default. */
  readonly replacement?: string;
}

/** Options of `@Extract`: the text between the first `start` and the next `end`. */
export interface ExtractOptions {
  readonly start: string;
  readonly end: string;
}

/** Options of `@Substring`, as `String.prototype.substring` takes them. */
export interface SubstringOptions {
  readonly start: number;
  /** Not included; the end of the text by default. */
  readonly end?: number;
}

/** Options of `@PadStart` and `@PadEnd`. */
export interface PadOptions {
  /** The length to fill up to. */
  readonly length: number;
  /** What fills it; a space by default. */
  readonly fill?: string;
}

// @leyyo/rule-sanitize

/** What `@SanitizeHtml` keeps; everything else is removed. */
export interface SanitizeHtmlOptions {
  /** Tags kept (`['b', 'i', 'a']`); none by default, so every tag is removed. */
  readonly allowedTags?: readonly string[];
  /** Attributes kept, by tag (`{ a: ['href'] }`); none by default. */
  readonly allowedAttributes?: Readonly<Record<string, readonly string[]>>;
  /** URL schemes kept in links; `http`, `https` and `mailto` by default. */
  readonly allowedSchemes?: readonly string[];
}

// @leyyo/rule-validator

/** A value that can be ordered: a number or bigint, a text, or a date. */
export type Comparable = number | bigint | string | Date;

/** Options of `@Between` and `@NotBetween`; both ends belong to the range. */
export interface RangeOptions<T extends Comparable = Comparable> {
  readonly min: T;
  readonly max: T;
}

/**
 * Options of `@CompareFields`: `field` compared with `other` of the same object by `op`
 * (`{ field: 'endedAt', op: 'gt', other: 'startedAt' }`).
 */
export interface FieldComparison {
  readonly field: string;
  readonly op: FieldCompareOp;
  readonly other: string;
}

/** Options of `@IsIban`. */
export interface IbanOptions {
  /** Countries the IBAN may belong to, as their two-letter codes: `['TR', 'DE']`; any by default. */
  readonly countries?: readonly string[];
}

/** Options of `@IsUuid`. */
export interface UuidOptions {
  /**
   * The version the UUID must have, 1 to 8 (RFC 9562); any by default.
   * @see RFC 9562
   */
  readonly version?: number;
}

/** Options of `@IsIp`. */
export interface IpOptions {
  /** `4` or `6`; both by default. */
  readonly version?: 4 | 6;
}

/** Options of `@IsIsoDateTime`. */
export interface IsoDateTimeOptions {
  /** Whether an offset such as `+03:00` is allowed besides `Z`; `false` by default. */
  readonly offset?: boolean;
}

/** Options of `@NotDuplicated`. */
export interface NotDuplicatedOptions {
  /** What makes two items the same, e.g. `(order) => order.id`; the whole item by default. */
  readonly by?: (item: unknown) => unknown;
}

/** Options of `@BetweenLength`; both ends belong to the range. */
export interface LengthRange {
  readonly min: number;
  readonly max: number;
}

/** A pattern of `@Matches` and `@NotMatch` that the developer measured. */
export interface CheckedPattern {
  /** The regular expression, or its text. */
  readonly pattern: string | RegExp;
  /**
   * Lets a pattern run that the check of patterns refuses, with the reason: how it was shown that
   * no text makes it slow (`'2 ms on 100,000 characters that almost match'`).
   */
  readonly checked: { readonly reason: string };
}

/** Options of `@CharAt` and `@NotCharAt`. */
export interface CharAtOptions {
  /** One character. */
  readonly char: string;
  /** Its index, from 0. */
  readonly index: number;
}
