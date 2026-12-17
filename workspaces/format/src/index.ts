// The guard comes first: a second copy of the package fails before any of its code runs.
import './guard.ts';
import './literals.ts';

export { HashAlgorithmItems, type HashAlgorithm } from '@leyyo/rule-types';
export { HashEncodingItems, type HashEncoding } from '@leyyo/rule-types';
export { MetricKindItems, type MetricKind } from '@leyyo/rule-types';
export { PasswordClassItems, type PasswordClass } from '@leyyo/rule-types';
export { IsCountry, IsCurrency, IsLocale, type CountryOptions } from './code.ts';
export { IsHexColor, IsRgbColor, type RgbColorOptions } from './color.ts';
export {
  IsBase32,
  IsBase58,
  IsBase64,
  IsDataUri,
  IsHexadecimal,
  type Base32Options,
  type Base64Options,
} from './encoding.ts';
export { IsLatitude, IsLatLong, IsLongitude, type LatLongOptions } from './geo.ts';
export {
  IsBic,
  IsFqdn,
  IsHash,
  IsImei,
  IsIsrc,
  IsIssn,
  IsMacAddress,
  IsMimeType,
  IsMongoId,
  IsPassportNumber,
  IsSemVer,
  type FqdnOptions,
  type HashOptions,
  type ImeiOptions,
  type IssnOptions,
  type MacOptions,
  type PassportOptions,
} from './identifier.ts';
export {
  IsConsumerGroup,
  IsDotParts,
  IsFqn,
  IsI18nKey,
  IsKafkaTopic,
  IsMetricName,
  IsRedisKey,
  type DotPartsOptions,
  type MetricNameOptions,
} from './naming.ts';
export {
  IsDecimalNumber,
  IsMoney,
  IsNatural,
  IsPercent,
  type DecimalNumberOptions,
} from './number.ts';
export {
  IsFileName,
  IsOtp,
  IsPassword,
  IsSafePath,
  type OtpOptions,
  type PasswordOptions,
} from './safety.ts';
export { IsCronExpression, IsIsoDuration, IsUnixTimestamp, IsYearMonth } from './time.ts';
export { IsCuid2, IsNanoId, IsUlid, IsUrn, type NanoIdOptions } from './uid.ts';
export { Escape, StripLow, Unescape, type StripLowOptions } from './sanitize.ts';
export {
  IsAlpha,
  IsAlphanumeric,
  IsAscii,
  IsByteLength,
  IsDecimal,
  IsDigits,
  IsLowercase,
  IsMultibyte,
  IsUppercase,
  type ByteLengthOptions,
  type DecimalOptions,
  type LetterOptions,
} from './text.ts';
/** The validator library, the only copy in the process; applications import it from here. */
export { default as validator } from 'validator';
