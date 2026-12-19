import { Email, Host, Port, Url, type UniversalDecorator } from '@leyyo/core';
import {
  After,
  BanKeysAny,
  BanKeysEvery,
  Before,
  Between,
  BetweenLength,
  CharAt,
  Contains,
  ContainsAny,
  ContainsEvery,
  EndsWith,
  Equals,
  GreaterThan,
  GreaterThanOrEqualTo,
  InRange,
  IsCardNumber,
  IsDivisibleBy,
  IsEmpty,
  IsEven,
  IsIban,
  IsTckn,
  IsIn,
  IsInstanceOf,
  IsIp,
  IsIsoDate,
  IsIsoDateTime,
  IsIsoTime,
  IsNegative,
  IsOdd,
  IsPhoneNumber,
  IsPositive,
  IsTrimmed,
  IsUuid,
  LessThan,
  LessThanOrEqualTo,
  Matches,
  Max,
  MaxDate,
  MaxItems,
  MaxLength,
  MaxLines,
  MaxWords,
  Min,
  MinDate,
  MinItems,
  MinLength,
  MinLines,
  MinWords,
  Multiline,
  NoEmptyLines,
  NoTabs,
  NoWhitespace,
  NotBetween,
  NotCharAt,
  NotContain,
  NotContainAny,
  NotContainEvery,
  NotDivisibleBy,
  NotDuplicated,
  NotEmpty,
  NotEndWith,
  NotEqual,
  NotIn,
  NotInRange,
  NotInstanceOf,
  NotMatch,
  NotNegative,
  NotPositive,
  NotStartWith,
  RequiresAny,
  RequiresEvery,
  SingleLine,
  StartsWith,
} from '@leyyo/rule-validator';
import {
  IsAlpha,
  IsAlphanumeric,
  IsAscii,
  IsBase32,
  IsBase58,
  IsBase64,
  IsBase64Url,
  IsBic,
  IsByteLength,
  IsCardExpiry,
  IsConsumerGroup,
  IsCountry,
  IsCronExpression,
  IsCuid2,
  IsCurrency,
  IsDataUri,
  IsDecimal,
  IsDecimalNumber,
  IsDigits,
  IsDotParts,
  IsEan13,
  IsEmoji,
  IsFileName,
  IsFolder,
  IsFqdn,
  IsFqn,
  IsGtin,
  IsHash,
  IsHexColor,
  IsHexadecimal,
  IsHostname,
  IsHttpHeaderName,
  IsI18nKey,
  IsImei,
  IsIpCidr,
  IsIsbn,
  IsIsin,
  IsIsoDuration,
  IsIsrc,
  IsIssn,
  IsJsonText,
  IsJwt,
  IsKafkaTopic,
  IsKsuid,
  IsLanguage,
  IsLatLong,
  IsLatitude,
  IsLei,
  IsLocale,
  IsLocaleDate,
  IsLongitude,
  IsLowercase,
  IsMacAddress,
  IsMetricName,
  IsMimeType,
  IsMoney,
  IsMongoId,
  IsMultibyte,
  IsNanoId,
  IsNatural,
  IsOtp,
  IsPassportNumber,
  IsPassword,
  IsPercent,
  IsPostalCode,
  IsRedisKey,
  IsRgbColor,
  IsSafePath,
  IsSemVer,
  IsSubdivision,
  IsUlid,
  IsUnixTimestamp,
  IsUpc,
  IsUppercase,
  IsUrn,
  IsUtf8,
  IsVatNumber,
  IsXid,
  IsYearMonth,
} from '@leyyo/rule-format';

/**
 * The rule steps of a chain: one per validator of leyyo/core (`Email`, `Host`, `Port`, `Url`),
 * `@leyyo/rule-validator` and `@leyyo/rule-format`, named after it without `Is` and in camelCase
 * (`MinLength` → `minLength`, `IsUuid` → `uuid`), with the same options. Each runs the
 * validator's own check; see the validator's documentation for what it accepts.
 */
export abstract class AssertRules {
  /**
   * The value passes a validator: any decorator `defineValidator` made, with its options and
   * scope (`MinLength(3)`, `MinLength.items(3)`), also the application's own.
   */
  abstract rule(decorator: UniversalDecorator): this;

  /** `Email` of `@leyyo/core`. */
  email(...args: Parameters<typeof Email>): this {
    return this.rule(Email(...args));
  }

  /** `Host` of `@leyyo/core`. */
  host(...args: Parameters<typeof Host>): this {
    return this.rule(Host(...args));
  }

  /** `Port` of `@leyyo/core`. */
  port(...args: Parameters<typeof Port>): this {
    return this.rule(Port(...args));
  }

  /** `Url` of `@leyyo/core`. */
  url(...args: Parameters<typeof Url>): this {
    return this.rule(Url(...args));
  }

  /** `Between` of `@leyyo/rule-validator`. */
  between(...args: Parameters<typeof Between>): this {
    return this.rule(Between(...args));
  }

  /** `Equals` of `@leyyo/rule-validator`. */
  equals(...args: Parameters<typeof Equals>): this {
    return this.rule(Equals(...args));
  }

  /** `GreaterThan` of `@leyyo/rule-validator`. */
  greaterThan(...args: Parameters<typeof GreaterThan>): this {
    return this.rule(GreaterThan(...args));
  }

  /** `GreaterThanOrEqualTo` of `@leyyo/rule-validator`. */
  greaterThanOrEqualTo(...args: Parameters<typeof GreaterThanOrEqualTo>): this {
    return this.rule(GreaterThanOrEqualTo(...args));
  }

  /** `IsIn` of `@leyyo/rule-validator`. */
  in(...args: Parameters<typeof IsIn>): this {
    return this.rule(IsIn(...args));
  }

  /** `LessThan` of `@leyyo/rule-validator`. */
  lessThan(...args: Parameters<typeof LessThan>): this {
    return this.rule(LessThan(...args));
  }

  /** `LessThanOrEqualTo` of `@leyyo/rule-validator`. */
  lessThanOrEqualTo(...args: Parameters<typeof LessThanOrEqualTo>): this {
    return this.rule(LessThanOrEqualTo(...args));
  }

  /** `NotBetween` of `@leyyo/rule-validator`. */
  notBetween(...args: Parameters<typeof NotBetween>): this {
    return this.rule(NotBetween(...args));
  }

  /** `NotEqual` of `@leyyo/rule-validator`. */
  notEqual(...args: Parameters<typeof NotEqual>): this {
    return this.rule(NotEqual(...args));
  }

  /** `NotIn` of `@leyyo/rule-validator`. */
  notIn(...args: Parameters<typeof NotIn>): this {
    return this.rule(NotIn(...args));
  }

  /** `After` of `@leyyo/rule-validator`. */
  after(...args: Parameters<typeof After>): this {
    return this.rule(After(...args));
  }

  /** `Before` of `@leyyo/rule-validator`. */
  before(...args: Parameters<typeof Before>): this {
    return this.rule(Before(...args));
  }

  /** `InRange` of `@leyyo/rule-validator`. */
  inRange(...args: Parameters<typeof InRange>): this {
    return this.rule(InRange(...args));
  }

  /** `MaxDate` of `@leyyo/rule-validator`. */
  maxDate(...args: Parameters<typeof MaxDate>): this {
    return this.rule(MaxDate(...args));
  }

  /** `MinDate` of `@leyyo/rule-validator`. */
  minDate(...args: Parameters<typeof MinDate>): this {
    return this.rule(MinDate(...args));
  }

  /** `NotInRange` of `@leyyo/rule-validator`. */
  notInRange(...args: Parameters<typeof NotInRange>): this {
    return this.rule(NotInRange(...args));
  }

  /** `IsCardNumber` of `@leyyo/rule-validator`. */
  cardNumber(...args: Parameters<typeof IsCardNumber>): this {
    return this.rule(IsCardNumber(...args));
  }

  /** `IsIban` of `@leyyo/rule-validator`. */
  iban(...args: Parameters<typeof IsIban>): this {
    return this.rule(IsIban(...args));
  }

  /** `IsTckn` of `@leyyo/rule-validator`. */
  tckn(...args: Parameters<typeof IsTckn>): this {
    return this.rule(IsTckn(...args));
  }

  /** `IsIp` of `@leyyo/rule-validator`. */
  ip(...args: Parameters<typeof IsIp>): this {
    return this.rule(IsIp(...args));
  }

  /** `IsIsoDate` of `@leyyo/rule-validator`. */
  isoDate(...args: Parameters<typeof IsIsoDate>): this {
    return this.rule(IsIsoDate(...args));
  }

  /** `IsIsoDateTime` of `@leyyo/rule-validator`. */
  isoDateTime(...args: Parameters<typeof IsIsoDateTime>): this {
    return this.rule(IsIsoDateTime(...args));
  }

  /** `IsIsoTime` of `@leyyo/rule-validator`. */
  isoTime(...args: Parameters<typeof IsIsoTime>): this {
    return this.rule(IsIsoTime(...args));
  }

  /** `IsPhoneNumber` of `@leyyo/rule-validator`. */
  phoneNumber(...args: Parameters<typeof IsPhoneNumber>): this {
    return this.rule(IsPhoneNumber(...args));
  }

  /** `IsUuid` of `@leyyo/rule-validator`. */
  uuid(...args: Parameters<typeof IsUuid>): this {
    return this.rule(IsUuid(...args));
  }

  /** `IsEmpty` of `@leyyo/rule-validator`. */
  empty(...args: Parameters<typeof IsEmpty>): this {
    return this.rule(IsEmpty(...args));
  }

  /** `NotEmpty` of `@leyyo/rule-validator`. */
  notEmpty(...args: Parameters<typeof NotEmpty>): this {
    return this.rule(NotEmpty(...args));
  }

  /** `BanKeysAny` of `@leyyo/rule-validator`. */
  banKeysAny(...args: Parameters<typeof BanKeysAny>): this {
    return this.rule(BanKeysAny(...args));
  }

  /** `BanKeysEvery` of `@leyyo/rule-validator`. */
  banKeysEvery(...args: Parameters<typeof BanKeysEvery>): this {
    return this.rule(BanKeysEvery(...args));
  }

  /** `ContainsAny` of `@leyyo/rule-validator`. */
  containsAny(...args: Parameters<typeof ContainsAny>): this {
    return this.rule(ContainsAny(...args));
  }

  /** `ContainsEvery` of `@leyyo/rule-validator`. */
  containsEvery(...args: Parameters<typeof ContainsEvery>): this {
    return this.rule(ContainsEvery(...args));
  }

  /** `IsInstanceOf` of `@leyyo/rule-validator`. */
  instanceOf(...args: Parameters<typeof IsInstanceOf>): this {
    return this.rule(IsInstanceOf(...args));
  }

  /** `MaxItems` of `@leyyo/rule-validator`. */
  maxItems(...args: Parameters<typeof MaxItems>): this {
    return this.rule(MaxItems(...args));
  }

  /** `MinItems` of `@leyyo/rule-validator`. */
  minItems(...args: Parameters<typeof MinItems>): this {
    return this.rule(MinItems(...args));
  }

  /** `NotContainAny` of `@leyyo/rule-validator`. */
  notContainAny(...args: Parameters<typeof NotContainAny>): this {
    return this.rule(NotContainAny(...args));
  }

  /** `NotContainEvery` of `@leyyo/rule-validator`. */
  notContainEvery(...args: Parameters<typeof NotContainEvery>): this {
    return this.rule(NotContainEvery(...args));
  }

  /** `NotDuplicated` of `@leyyo/rule-validator`. */
  notDuplicated(...args: Parameters<typeof NotDuplicated>): this {
    return this.rule(NotDuplicated(...args));
  }

  /** `NotInstanceOf` of `@leyyo/rule-validator`. */
  notInstanceOf(...args: Parameters<typeof NotInstanceOf>): this {
    return this.rule(NotInstanceOf(...args));
  }

  /** `RequiresAny` of `@leyyo/rule-validator`. */
  requiresAny(...args: Parameters<typeof RequiresAny>): this {
    return this.rule(RequiresAny(...args));
  }

  /** `RequiresEvery` of `@leyyo/rule-validator`. */
  requiresEvery(...args: Parameters<typeof RequiresEvery>): this {
    return this.rule(RequiresEvery(...args));
  }

  /** `IsDivisibleBy` of `@leyyo/rule-validator`. */
  divisibleBy(...args: Parameters<typeof IsDivisibleBy>): this {
    return this.rule(IsDivisibleBy(...args));
  }

  /** `IsEven` of `@leyyo/rule-validator`. */
  even(...args: Parameters<typeof IsEven>): this {
    return this.rule(IsEven(...args));
  }

  /** `IsNegative` of `@leyyo/rule-validator`. */
  negative(...args: Parameters<typeof IsNegative>): this {
    return this.rule(IsNegative(...args));
  }

  /** `IsOdd` of `@leyyo/rule-validator`. */
  odd(...args: Parameters<typeof IsOdd>): this {
    return this.rule(IsOdd(...args));
  }

  /** `IsPositive` of `@leyyo/rule-validator`. */
  positive(...args: Parameters<typeof IsPositive>): this {
    return this.rule(IsPositive(...args));
  }

  /** `Max` of `@leyyo/rule-validator`. */
  max(...args: Parameters<typeof Max>): this {
    return this.rule(Max(...args));
  }

  /** `Min` of `@leyyo/rule-validator`. */
  min(...args: Parameters<typeof Min>): this {
    return this.rule(Min(...args));
  }

  /** `NotDivisibleBy` of `@leyyo/rule-validator`. */
  notDivisibleBy(...args: Parameters<typeof NotDivisibleBy>): this {
    return this.rule(NotDivisibleBy(...args));
  }

  /** `NotNegative` of `@leyyo/rule-validator`. */
  notNegative(...args: Parameters<typeof NotNegative>): this {
    return this.rule(NotNegative(...args));
  }

  /** `NotPositive` of `@leyyo/rule-validator`. */
  notPositive(...args: Parameters<typeof NotPositive>): this {
    return this.rule(NotPositive(...args));
  }

  /** `BetweenLength` of `@leyyo/rule-validator`. */
  betweenLength(...args: Parameters<typeof BetweenLength>): this {
    return this.rule(BetweenLength(...args));
  }

  /** `CharAt` of `@leyyo/rule-validator`. */
  charAt(...args: Parameters<typeof CharAt>): this {
    return this.rule(CharAt(...args));
  }

  /** `Contains` of `@leyyo/rule-validator`. */
  contains(...args: Parameters<typeof Contains>): this {
    return this.rule(Contains(...args));
  }

  /** `EndsWith` of `@leyyo/rule-validator`. */
  endsWith(...args: Parameters<typeof EndsWith>): this {
    return this.rule(EndsWith(...args));
  }

  /** `IsTrimmed` of `@leyyo/rule-validator`. */
  trimmed(...args: Parameters<typeof IsTrimmed>): this {
    return this.rule(IsTrimmed(...args));
  }

  /** `Matches` of `@leyyo/rule-validator`. */
  matches(...args: Parameters<typeof Matches>): this {
    return this.rule(Matches(...args));
  }

  /** `MaxLength` of `@leyyo/rule-validator`. */
  maxLength(...args: Parameters<typeof MaxLength>): this {
    return this.rule(MaxLength(...args));
  }

  /** `MaxLines` of `@leyyo/rule-validator`. */
  maxLines(...args: Parameters<typeof MaxLines>): this {
    return this.rule(MaxLines(...args));
  }

  /** `MaxWords` of `@leyyo/rule-validator`. */
  maxWords(...args: Parameters<typeof MaxWords>): this {
    return this.rule(MaxWords(...args));
  }

  /** `MinLength` of `@leyyo/rule-validator`. */
  minLength(...args: Parameters<typeof MinLength>): this {
    return this.rule(MinLength(...args));
  }

  /** `MinLines` of `@leyyo/rule-validator`. */
  minLines(...args: Parameters<typeof MinLines>): this {
    return this.rule(MinLines(...args));
  }

  /** `MinWords` of `@leyyo/rule-validator`. */
  minWords(...args: Parameters<typeof MinWords>): this {
    return this.rule(MinWords(...args));
  }

  /** `Multiline` of `@leyyo/rule-validator`. */
  multiline(...args: Parameters<typeof Multiline>): this {
    return this.rule(Multiline(...args));
  }

  /** `NoEmptyLines` of `@leyyo/rule-validator`. */
  noEmptyLines(...args: Parameters<typeof NoEmptyLines>): this {
    return this.rule(NoEmptyLines(...args));
  }

  /** `NotCharAt` of `@leyyo/rule-validator`. */
  notCharAt(...args: Parameters<typeof NotCharAt>): this {
    return this.rule(NotCharAt(...args));
  }

  /** `NotContain` of `@leyyo/rule-validator`. */
  notContain(...args: Parameters<typeof NotContain>): this {
    return this.rule(NotContain(...args));
  }

  /** `NotEndWith` of `@leyyo/rule-validator`. */
  notEndWith(...args: Parameters<typeof NotEndWith>): this {
    return this.rule(NotEndWith(...args));
  }

  /** `NoTabs` of `@leyyo/rule-validator`. */
  noTabs(...args: Parameters<typeof NoTabs>): this {
    return this.rule(NoTabs(...args));
  }

  /** `NotMatch` of `@leyyo/rule-validator`. */
  notMatch(...args: Parameters<typeof NotMatch>): this {
    return this.rule(NotMatch(...args));
  }

  /** `NotStartWith` of `@leyyo/rule-validator`. */
  notStartWith(...args: Parameters<typeof NotStartWith>): this {
    return this.rule(NotStartWith(...args));
  }

  /** `NoWhitespace` of `@leyyo/rule-validator`. */
  noWhitespace(...args: Parameters<typeof NoWhitespace>): this {
    return this.rule(NoWhitespace(...args));
  }

  /** `SingleLine` of `@leyyo/rule-validator`. */
  singleLine(...args: Parameters<typeof SingleLine>): this {
    return this.rule(SingleLine(...args));
  }

  /** `StartsWith` of `@leyyo/rule-validator`. */
  startsWith(...args: Parameters<typeof StartsWith>): this {
    return this.rule(StartsWith(...args));
  }

  /** `IsCountry` of `@leyyo/rule-format`. */
  country(...args: Parameters<typeof IsCountry>): this {
    return this.rule(IsCountry(...args));
  }

  /** `IsCurrency` of `@leyyo/rule-format`. */
  currency(...args: Parameters<typeof IsCurrency>): this {
    return this.rule(IsCurrency(...args));
  }

  /** `IsLocale` of `@leyyo/rule-format`. */
  locale(...args: Parameters<typeof IsLocale>): this {
    return this.rule(IsLocale(...args));
  }

  /** `IsHexColor` of `@leyyo/rule-format`. */
  hexColor(...args: Parameters<typeof IsHexColor>): this {
    return this.rule(IsHexColor(...args));
  }

  /** `IsRgbColor` of `@leyyo/rule-format`. */
  rgbColor(...args: Parameters<typeof IsRgbColor>): this {
    return this.rule(IsRgbColor(...args));
  }

  /** `IsBase32` of `@leyyo/rule-format`. */
  base32(...args: Parameters<typeof IsBase32>): this {
    return this.rule(IsBase32(...args));
  }

  /** `IsBase58` of `@leyyo/rule-format`. */
  base58(...args: Parameters<typeof IsBase58>): this {
    return this.rule(IsBase58(...args));
  }

  /** `IsBase64` of `@leyyo/rule-format`. */
  base64(...args: Parameters<typeof IsBase64>): this {
    return this.rule(IsBase64(...args));
  }

  /** `IsDataUri` of `@leyyo/rule-format`. */
  dataUri(...args: Parameters<typeof IsDataUri>): this {
    return this.rule(IsDataUri(...args));
  }

  /** `IsHexadecimal` of `@leyyo/rule-format`. */
  hexadecimal(...args: Parameters<typeof IsHexadecimal>): this {
    return this.rule(IsHexadecimal(...args));
  }

  /** `IsLatitude` of `@leyyo/rule-format`. */
  latitude(...args: Parameters<typeof IsLatitude>): this {
    return this.rule(IsLatitude(...args));
  }

  /** `IsLatLong` of `@leyyo/rule-format`. */
  latLong(...args: Parameters<typeof IsLatLong>): this {
    return this.rule(IsLatLong(...args));
  }

  /** `IsLongitude` of `@leyyo/rule-format`. */
  longitude(...args: Parameters<typeof IsLongitude>): this {
    return this.rule(IsLongitude(...args));
  }

  /** `IsBic` of `@leyyo/rule-format`. */
  bic(...args: Parameters<typeof IsBic>): this {
    return this.rule(IsBic(...args));
  }

  /** `IsFqdn` of `@leyyo/rule-format`. */
  fqdn(...args: Parameters<typeof IsFqdn>): this {
    return this.rule(IsFqdn(...args));
  }

  /** `IsHash` of `@leyyo/rule-format`. */
  hash(...args: Parameters<typeof IsHash>): this {
    return this.rule(IsHash(...args));
  }

  /** `IsImei` of `@leyyo/rule-format`. */
  imei(...args: Parameters<typeof IsImei>): this {
    return this.rule(IsImei(...args));
  }

  /** `IsIsrc` of `@leyyo/rule-format`. */
  isrc(...args: Parameters<typeof IsIsrc>): this {
    return this.rule(IsIsrc(...args));
  }

  /** `IsIssn` of `@leyyo/rule-format`. */
  issn(...args: Parameters<typeof IsIssn>): this {
    return this.rule(IsIssn(...args));
  }

  /** `IsMacAddress` of `@leyyo/rule-format`. */
  macAddress(...args: Parameters<typeof IsMacAddress>): this {
    return this.rule(IsMacAddress(...args));
  }

  /** `IsMimeType` of `@leyyo/rule-format`. */
  mimeType(...args: Parameters<typeof IsMimeType>): this {
    return this.rule(IsMimeType(...args));
  }

  /** `IsMongoId` of `@leyyo/rule-format`. */
  mongoId(...args: Parameters<typeof IsMongoId>): this {
    return this.rule(IsMongoId(...args));
  }

  /** `IsPassportNumber` of `@leyyo/rule-format`. */
  passportNumber(...args: Parameters<typeof IsPassportNumber>): this {
    return this.rule(IsPassportNumber(...args));
  }

  /** `IsSemVer` of `@leyyo/rule-format`. */
  semVer(...args: Parameters<typeof IsSemVer>): this {
    return this.rule(IsSemVer(...args));
  }

  /** `IsDotParts` of `@leyyo/rule-format`. */
  dotParts(...args: Parameters<typeof IsDotParts>): this {
    return this.rule(IsDotParts(...args));
  }

  /** `IsKafkaTopic` of `@leyyo/rule-format`. */
  kafkaTopic(...args: Parameters<typeof IsKafkaTopic>): this {
    return this.rule(IsKafkaTopic(...args));
  }

  /** `IsConsumerGroup` of `@leyyo/rule-format`. */
  consumerGroup(...args: Parameters<typeof IsConsumerGroup>): this {
    return this.rule(IsConsumerGroup(...args));
  }

  /** `IsI18nKey` of `@leyyo/rule-format`. */
  i18nKey(...args: Parameters<typeof IsI18nKey>): this {
    return this.rule(IsI18nKey(...args));
  }

  /** `IsRedisKey` of `@leyyo/rule-format`. */
  redisKey(...args: Parameters<typeof IsRedisKey>): this {
    return this.rule(IsRedisKey(...args));
  }

  /** `IsMetricName` of `@leyyo/rule-format`. */
  metricName(...args: Parameters<typeof IsMetricName>): this {
    return this.rule(IsMetricName(...args));
  }

  /** `IsFqn` of `@leyyo/rule-format`. */
  fqn(...args: Parameters<typeof IsFqn>): this {
    return this.rule(IsFqn(...args));
  }

  /** `IsNatural` of `@leyyo/rule-format`. */
  natural(...args: Parameters<typeof IsNatural>): this {
    return this.rule(IsNatural(...args));
  }

  /** `IsDecimalNumber` of `@leyyo/rule-format`. */
  decimalNumber(...args: Parameters<typeof IsDecimalNumber>): this {
    return this.rule(IsDecimalNumber(...args));
  }

  /** `IsPercent` of `@leyyo/rule-format`. */
  percent(...args: Parameters<typeof IsPercent>): this {
    return this.rule(IsPercent(...args));
  }

  /** `IsMoney` of `@leyyo/rule-format`. */
  money(...args: Parameters<typeof IsMoney>): this {
    return this.rule(IsMoney(...args));
  }

  /** `IsSafePath` of `@leyyo/rule-format`. */
  safePath(...args: Parameters<typeof IsSafePath>): this {
    return this.rule(IsSafePath(...args));
  }

  /** `IsFileName` of `@leyyo/rule-format`. */
  fileName(...args: Parameters<typeof IsFileName>): this {
    return this.rule(IsFileName(...args));
  }

  /** `IsPassword` of `@leyyo/rule-format`. */
  password(...args: Parameters<typeof IsPassword>): this {
    return this.rule(IsPassword(...args));
  }

  /** `IsOtp` of `@leyyo/rule-format`. */
  otp(...args: Parameters<typeof IsOtp>): this {
    return this.rule(IsOtp(...args));
  }

  /** `IsIsoDuration` of `@leyyo/rule-format`. */
  isoDuration(...args: Parameters<typeof IsIsoDuration>): this {
    return this.rule(IsIsoDuration(...args));
  }

  /** `IsYearMonth` of `@leyyo/rule-format`. */
  yearMonth(...args: Parameters<typeof IsYearMonth>): this {
    return this.rule(IsYearMonth(...args));
  }

  /** `IsUnixTimestamp` of `@leyyo/rule-format`. */
  unixTimestamp(...args: Parameters<typeof IsUnixTimestamp>): this {
    return this.rule(IsUnixTimestamp(...args));
  }

  /** `IsCronExpression` of `@leyyo/rule-format`. */
  cronExpression(...args: Parameters<typeof IsCronExpression>): this {
    return this.rule(IsCronExpression(...args));
  }

  /** `IsUlid` of `@leyyo/rule-format`. */
  ulid(...args: Parameters<typeof IsUlid>): this {
    return this.rule(IsUlid(...args));
  }

  /** `IsCuid2` of `@leyyo/rule-format`. */
  cuid2(...args: Parameters<typeof IsCuid2>): this {
    return this.rule(IsCuid2(...args));
  }

  /** `IsNanoId` of `@leyyo/rule-format`. */
  nanoId(...args: Parameters<typeof IsNanoId>): this {
    return this.rule(IsNanoId(...args));
  }

  /** `IsUrn` of `@leyyo/rule-format`. */
  urn(...args: Parameters<typeof IsUrn>): this {
    return this.rule(IsUrn(...args));
  }

  /** `IsIpCidr` of `@leyyo/rule-format`. */
  ipCidr(...args: Parameters<typeof IsIpCidr>): this {
    return this.rule(IsIpCidr(...args));
  }

  /** `IsHostname` of `@leyyo/rule-format`. */
  hostname(...args: Parameters<typeof IsHostname>): this {
    return this.rule(IsHostname(...args));
  }

  /** `IsJwt` of `@leyyo/rule-format`. */
  jwt(...args: Parameters<typeof IsJwt>): this {
    return this.rule(IsJwt(...args));
  }

  /** `IsBase64Url` of `@leyyo/rule-format`. */
  base64Url(...args: Parameters<typeof IsBase64Url>): this {
    return this.rule(IsBase64Url(...args));
  }

  /** `IsJsonText` of `@leyyo/rule-format`. */
  jsonText(...args: Parameters<typeof IsJsonText>): this {
    return this.rule(IsJsonText(...args));
  }

  /** `IsHttpHeaderName` of `@leyyo/rule-format`. */
  httpHeaderName(...args: Parameters<typeof IsHttpHeaderName>): this {
    return this.rule(IsHttpHeaderName(...args));
  }

  /** `IsXid` of `@leyyo/rule-format`. */
  xid(...args: Parameters<typeof IsXid>): this {
    return this.rule(IsXid(...args));
  }

  /** `IsKsuid` of `@leyyo/rule-format`. */
  ksuid(...args: Parameters<typeof IsKsuid>): this {
    return this.rule(IsKsuid(...args));
  }

  /** `IsEmoji` of `@leyyo/rule-format`. */
  emoji(...args: Parameters<typeof IsEmoji>): this {
    return this.rule(IsEmoji(...args));
  }

  /** `IsGtin` of `@leyyo/rule-format`. */
  gtin(...args: Parameters<typeof IsGtin>): this {
    return this.rule(IsGtin(...args));
  }

  /** `IsEan13` of `@leyyo/rule-format`. */
  ean13(...args: Parameters<typeof IsEan13>): this {
    return this.rule(IsEan13(...args));
  }

  /** `IsUpc` of `@leyyo/rule-format`. */
  upc(...args: Parameters<typeof IsUpc>): this {
    return this.rule(IsUpc(...args));
  }

  /** `IsIsbn` of `@leyyo/rule-format`. */
  isbn(...args: Parameters<typeof IsIsbn>): this {
    return this.rule(IsIsbn(...args));
  }

  /** `IsIsin` of `@leyyo/rule-format`. */
  isin(...args: Parameters<typeof IsIsin>): this {
    return this.rule(IsIsin(...args));
  }

  /** `IsLei` of `@leyyo/rule-format`. */
  lei(...args: Parameters<typeof IsLei>): this {
    return this.rule(IsLei(...args));
  }

  /** `IsVatNumber` of `@leyyo/rule-format`. */
  vatNumber(...args: Parameters<typeof IsVatNumber>): this {
    return this.rule(IsVatNumber(...args));
  }

  /** `IsPostalCode` of `@leyyo/rule-format`. */
  postalCode(...args: Parameters<typeof IsPostalCode>): this {
    return this.rule(IsPostalCode(...args));
  }

  /** `IsCardExpiry` of `@leyyo/rule-format`. */
  cardExpiry(...args: Parameters<typeof IsCardExpiry>): this {
    return this.rule(IsCardExpiry(...args));
  }

  /** `IsLanguage` of `@leyyo/rule-format`. */
  language(...args: Parameters<typeof IsLanguage>): this {
    return this.rule(IsLanguage(...args));
  }

  /** `IsSubdivision` of `@leyyo/rule-format`. */
  subdivision(...args: Parameters<typeof IsSubdivision>): this {
    return this.rule(IsSubdivision(...args));
  }

  /** `IsFolder` of `@leyyo/rule-format`. */
  folder(...args: Parameters<typeof IsFolder>): this {
    return this.rule(IsFolder(...args));
  }

  /** `IsUtf8` of `@leyyo/rule-format`. */
  utf8(...args: Parameters<typeof IsUtf8>): this {
    return this.rule(IsUtf8(...args));
  }

  /** `IsLocaleDate` of `@leyyo/rule-format`. */
  localeDate(...args: Parameters<typeof IsLocaleDate>): this {
    return this.rule(IsLocaleDate(...args));
  }

  /** `IsAlpha` of `@leyyo/rule-format`. */
  alpha(...args: Parameters<typeof IsAlpha>): this {
    return this.rule(IsAlpha(...args));
  }

  /** `IsAlphanumeric` of `@leyyo/rule-format`. */
  alphanumeric(...args: Parameters<typeof IsAlphanumeric>): this {
    return this.rule(IsAlphanumeric(...args));
  }

  /** `IsAscii` of `@leyyo/rule-format`. */
  ascii(...args: Parameters<typeof IsAscii>): this {
    return this.rule(IsAscii(...args));
  }

  /** `IsByteLength` of `@leyyo/rule-format`. */
  byteLength(...args: Parameters<typeof IsByteLength>): this {
    return this.rule(IsByteLength(...args));
  }

  /** `IsDecimal` of `@leyyo/rule-format`. */
  decimal(...args: Parameters<typeof IsDecimal>): this {
    return this.rule(IsDecimal(...args));
  }

  /** `IsDigits` of `@leyyo/rule-format`. */
  digits(...args: Parameters<typeof IsDigits>): this {
    return this.rule(IsDigits(...args));
  }

  /** `IsLowercase` of `@leyyo/rule-format`. */
  lowercase(...args: Parameters<typeof IsLowercase>): this {
    return this.rule(IsLowercase(...args));
  }

  /** `IsMultibyte` of `@leyyo/rule-format`. */
  multibyte(...args: Parameters<typeof IsMultibyte>): this {
    return this.rule(IsMultibyte(...args));
  }

  /** `IsUppercase` of `@leyyo/rule-format`. */
  uppercase(...args: Parameters<typeof IsUppercase>): this {
    return this.rule(IsUppercase(...args));
  }
}
