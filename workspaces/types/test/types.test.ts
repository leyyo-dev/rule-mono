import { describe, expectTypeOf, test } from 'vitest';
import type {
  Cased,
  Discriminated,
  DiscriminatedKeys,
  CaseOf,
  ConsumerGroup,
  CronExpression,
  Cuid2,
  Decimal,
  FileName,
  DotParts,
  Email,
  I18nKey,
  Iban,
  InCookie,
  InHeader,
  IdempotencyKey,
  Integer,
  IsoDuration,
  KafkaTopic,
  MetricName,
  Money,
  NanoId,
  Natural,
  Otp,
  Password,
  Percent,
  PlainText,
  QualifiedName,
  RedisKey,
  RuleTag,
  SafePath,
  Secret,
  ServerSet,
  Slug,
  TimeZone,
  Ulid,
  UnixTimestamp,
  Urn,
  YearMonth,
  Tckn,
  Base64Url,
  CardExpiry,
  Ean13,
  Emoji,
  Folder,
  Gtin,
  Hostname,
  HttpHeaderName,
  IpCidr,
  Isbn,
  Isin,
  JsonText,
  Jwt,
  Ksuid,
  LanguageCode,
  Lei,
  LocaleDate,
  PostalCode,
  Subdivision,
  Upc,
  Utf8,
  VatNumber,
  Xid,
  leyyo,
} from '@leyyo/rule-types';

describe('branded formats', () => {
  test('[rule-t129] a plain text is not an Iban, an Iban is a text', () => {
    expectTypeOf<string>().not.toExtend<Iban>();
    expectTypeOf<Iban>().toExtend<string>();
  });

  test('[rule-t130] an Iban of some countries is an Iban, not the other way', () => {
    expectTypeOf<Iban<{ countries: ['TR'] }>>().toExtend<Iban>();
    expectTypeOf<Iban>().not.toExtend<Iban<{ countries: ['TR'] }>>();
  });

  test('[rule-t232] a Tckn only constrains: a plain text fits it, an Iban does not', () => {
    expectTypeOf<string>().toExtend<Tckn>();
    expectTypeOf<Tckn>().toExtend<string>();
    expectTypeOf<Iban>().not.toExtend<Tckn>();
  });

  test('[rule-t131] two formats never fit each other', () => {
    expectTypeOf<Email>().not.toExtend<Iban>();
    expectTypeOf<Iban>().not.toExtend<Email>();
  });

  test('[rule-t132] a field of a format type takes only a checked value, its tag any text (site validators)', () => {
    // leyyo-sample-start: rule#1
    interface PersonDto {
      email: Email;
      emailAsSent: string & leyyo.Email;
    }
    // leyyo-sample-end
    expectTypeOf<string>().not.toExtend<PersonDto['email']>();
    expectTypeOf<string>().toExtend<PersonDto['emailAsSent']>();
    expectTypeOf<PersonDto['email']>().toExtend<string>();
  });
});

describe('constraining formats and tags', () => {
  test('[rule-t133] a plain value fits a constraining format', () => {
    expectTypeOf<string>().toExtend<PlainText<{ max: 200 }>>();
    expectTypeOf<number>().toExtend<Integer<{ min: 18 }>>();
  });

  test('[rule-t134] tags constrain without branding', () => {
    expectTypeOf<'abc'>().toExtend<string & leyyo.Trim & leyyo.MaxLength<200>>();
    expectTypeOf<5>().toExtend<number & leyyo.Min<1> & leyyo.Max<10>>();
  });

  test('[rule-t135] a tag with an option constrains a text without branding it (site validators)', () => {
    // leyyo-sample-start: rule#2
    interface BikeModelDto {
      name: string & leyyo.MaxLength<200>;
    }
    // leyyo-sample-end
    expectTypeOf<string>().toExtend<BikeModelDto['name']>();
    expectTypeOf<BikeModelDto['name']>().toExtend<string>();
  });
});

describe('cases', () => {
  test('[rule-t136] an alias stands for its name', () => {
    expectTypeOf<CaseOf<'dash'>>().toEqualTypeOf<'kebab'>();
    expectTypeOf<CaseOf<'header'>>().toEqualTypeOf<'train'>();
    expectTypeOf<CaseOf<'camel'>>().toEqualTypeOf<'camel'>();
  });

  test('[rule-t137] Cased takes a name or an alias, and a plain text fits it', () => {
    expectTypeOf<string>().toExtend<Cased<'kebab'>>();
    expectTypeOf<string>().toExtend<Cased<'dash'>>();
  });

  test('[rule-t220] IdempotencyKey only constrains a text: a plain string fits it and it is a string', () => {
    expectTypeOf<string>().toExtend<IdempotencyKey>();
    expectTypeOf<IdempotencyKey>().toExtend<string>();
  });

  test('[rule-t251] the names only constrain a text and carry their options', () => {
    expectTypeOf<string>().toExtend<DotParts<{ min: 2; max: 3 }>>();
    expectTypeOf<string>().toExtend<KafkaTopic>();
    expectTypeOf<string>().toExtend<ConsumerGroup>();
    expectTypeOf<string>().toExtend<I18nKey>();
    expectTypeOf<string>().toExtend<RedisKey>();
    expectTypeOf<string>().toExtend<MetricName<{ kind: 'counter' }>>();
    expectTypeOf<QualifiedName>().toExtend<string>();
    // @ts-expect-error -- a kind outside MetricKind
    expectTypeOf<MetricName<{ kind: 'meter' }>>().toExtend<string>();
  });
  test('[rule-t263] the formats of rule-10 only constrain and carry their options', () => {
    expectTypeOf<number>().toExtend<Natural>();
    expectTypeOf<number>().toExtend<Decimal<{ scale: 2 }>>();
    expectTypeOf<number>().toExtend<Percent>();
    expectTypeOf<number>().toExtend<Money>();
    expectTypeOf<number>().toExtend<UnixTimestamp>();
    expectTypeOf<Money>().toExtend<number>();
    expectTypeOf<string>().toExtend<SafePath>();
    expectTypeOf<string>().toExtend<FileName>();
    expectTypeOf<string>().toExtend<Password<{ minLength: 12; classes: ['upper', 'digit'] }>>();
    expectTypeOf<string>().toExtend<Otp<{ length: 8 }>>();
    expectTypeOf<string>().toExtend<TimeZone>();
    expectTypeOf<string>().toExtend<IsoDuration>();
    expectTypeOf<string>().toExtend<YearMonth>();
    expectTypeOf<string>().toExtend<CronExpression>();
    expectTypeOf<string>().toExtend<Ulid>();
    expectTypeOf<string>().toExtend<Cuid2>();
    expectTypeOf<string>().toExtend<NanoId<{ length: 10 }>>();
    expectTypeOf<string>().toExtend<Slug>();
    expectTypeOf<string>().toExtend<Urn>();
    // @ts-expect-error -- a class outside PasswordClass
    expectTypeOf<Password<{ classes: ['emoji'] }>>().toExtend<string>();
    // @ts-expect-error -- a number is not a text format
    expectTypeOf<number>().toExtend<SafePath>();
  });
});

describe('network, commerce, i18n and left-out formats', () => {
  test('[rule-t278] they only constrain a text and carry their options (rule-2, rule-3, rule-10)', () => {
    expectTypeOf<string>().toExtend<IpCidr>();
    expectTypeOf<string>().toExtend<IpCidr<{ version: 4 }>>();
    expectTypeOf<string>().toExtend<Hostname>();
    expectTypeOf<string>().toExtend<Jwt>();
    expectTypeOf<string>().toExtend<Base64Url>();
    expectTypeOf<string>().toExtend<JsonText>();
    expectTypeOf<string>().toExtend<HttpHeaderName>();
    expectTypeOf<string>().toExtend<Xid>();
    expectTypeOf<string>().toExtend<Ksuid>();
    expectTypeOf<string>().toExtend<Emoji>();
    expectTypeOf<string>().toExtend<Gtin<{ length: 14 }>>();
    expectTypeOf<string>().toExtend<Ean13>();
    expectTypeOf<string>().toExtend<Upc>();
    expectTypeOf<string>().toExtend<Isbn<{ version: 13 }>>();
    expectTypeOf<string>().toExtend<Isin>();
    expectTypeOf<string>().toExtend<Lei>();
    expectTypeOf<string>().toExtend<VatNumber<{ country: 'DE' }>>();
    expectTypeOf<string>().toExtend<PostalCode>();
    expectTypeOf<string>().toExtend<PostalCode<{ country: 'TR' }>>();
    expectTypeOf<string>().toExtend<CardExpiry>();
    expectTypeOf<string>().toExtend<LanguageCode>();
    expectTypeOf<string>().toExtend<Subdivision>();
    expectTypeOf<string>().toExtend<Folder<{ absolute: true }>>();
    expectTypeOf<string>().toExtend<Utf8>();
    expectTypeOf<string>().toExtend<LocaleDate<{ format: 'DD.MM.YYYY' }>>();
    expectTypeOf<Lei>().toExtend<string>();
    // The tags carry the same options.
    expectTypeOf<string>().toExtend<string & leyyo.IsGtin<{ length: 13 }>>();
    expectTypeOf<string>().toExtend<string & leyyo.IsLocaleDate<{ format: 'D.M.YY' }>>();
    // @ts-expect-error -- a length no GTIN has
    expectTypeOf<Gtin<{ length: 10 }>>().toExtend<string>();
    // @ts-expect-error -- a VAT number is of a country
    expectTypeOf<VatNumber<undefined>>().toExtend<string>();
    // @ts-expect-error -- a date is written in a format
    expectTypeOf<LocaleDate<{ order: 'dmy' }>>().toExtend<string>();
    // @ts-expect-error -- a number is not a text format
    expectTypeOf<number>().toExtend<PostalCode>();
  });
});

describe('marks', () => {
  test('[rule-t138] ServerSet and Secret keep the type and take a plain value', () => {
    expectTypeOf<string>().toExtend<ServerSet<string>>();
    expectTypeOf<ServerSet<string>>().toExtend<string>();
    expectTypeOf<string>().toExtend<Secret<string>>();
  });

  test('[rule-t243] InHeader and InCookie keep the type and take a plain value, with or without a name', () => {
    expectTypeOf<string>().toExtend<InHeader<string>>();
    expectTypeOf<string>().toExtend<InHeader<string, 'Tenant-Id'>>();
    expectTypeOf<InHeader<string, 'Tenant-Id'>>().toExtend<string>();
    expectTypeOf<string>().toExtend<InCookie<string, 'cart'>>();
    expectTypeOf<InCookie<number>>().toExtend<number>();
  });

  test('[rule-t139] the class markers are interfaces a type extends', () => {
    interface Closed extends leyyo.Strict {
      a: string;
    }
    interface Open extends leyyo.AllowExtraProperties {
      a: string;
    }
    const closed: Closed = { a: 'x' };
    const open: Open = { a: 'y' };
    expectTypeOf(closed).toExtend<leyyo.Strict>();
    expectTypeOf(open.a).toEqualTypeOf<string>();
  });
});

describe('unions', () => {
  interface Car {
    model: string;
  }
  interface Truck {
    load: number;
  }

  test('[rule-t140] Discriminated adds the field to each member, so TypeScript narrows on it', () => {
    type Vehicle = Discriminated<'type', { cr: Car; tr: Truck }>;
    expectTypeOf<Vehicle>().toEqualTypeOf<
      (Car & { readonly type: 'cr' }) | (Truck & { readonly type: 'tr' })
    >();
    const narrow = (v: Vehicle): number | string => (v.type === 'tr' ? v.load : v.model);
    expectTypeOf(narrow).returns.toEqualTypeOf<number | string>();
  });

  test('[rule-t141] DiscriminatedKeys is the union of its members', () => {
    expectTypeOf<DiscriminatedKeys<{ model: Car; load: Truck }>>().toEqualTypeOf<Car | Truck>();
  });
});

describe('own tags', () => {
  test('[rule-t212] a project writes its own tags with RuleTag, sharing the options type', () => {
    interface TaxRuleOpt {
      readonly rate: number;
    }
    // A type alias is the same tag as an empty interface that extends RuleTag, and passes the
    // `no-empty-object-type` rule of typescript-eslint.
    type TaxRule<O extends TaxRuleOpt> = RuleTag<'foobar.TaxRule', O>;
    type SameCurrency = RuleTag<'foobar.SameCurrency'>;
    interface InvoiceDto extends SameCurrency {
      vat: number & TaxRule<{ rate: 20 }>;
    }
    const invoice: InvoiceDto = { vat: 12 };
    expectTypeOf(invoice.vat).toExtend<number>();
    expectTypeOf<number>().toExtend<InvoiceDto['vat']>();
    expectTypeOf<TaxRule<{ rate: 20 }>>().toExtend<RuleTag<'foobar.TaxRule', TaxRuleOpt>>();
    expectTypeOf<SameCurrency>().not.toExtend<RuleTag<'foobar.TaxRule', TaxRuleOpt>>();
    // @ts-expect-error -- the options of the tag are checked against the options type
    expectTypeOf<TaxRule<{ ratio: 20 }>>().toBeObject();
  });
});
