import { describe, expectTypeOf, test } from 'vitest';
import type {
  Cased,
  Discriminated,
  DiscriminatedKeys,
  CaseOf,
  Email,
  Iban,
  Integer,
  PlainText,
  Secret,
  ServerSet,
  leyyo,
} from '@leyyo/rule-types';

describe('[3.1] branded formats', () => {
  test('[3.1.1] a plain text is not an Iban, an Iban is a text', () => {
    expectTypeOf<string>().not.toExtend<Iban>();
    expectTypeOf<Iban>().toExtend<string>();
  });

  test('[3.1.2] an Iban of some countries is an Iban, not the other way', () => {
    expectTypeOf<Iban<{ countries: ['TR'] }>>().toExtend<Iban>();
    expectTypeOf<Iban>().not.toExtend<Iban<{ countries: ['TR'] }>>();
  });

  test('[3.1.3] two formats never fit each other', () => {
    expectTypeOf<Email>().not.toExtend<Iban>();
    expectTypeOf<Iban>().not.toExtend<Email>();
  });
});

describe('[3.2] constraining formats and tags', () => {
  test('[3.2.1] a plain value fits a constraining format', () => {
    expectTypeOf<string>().toExtend<PlainText<{ max: 200 }>>();
    expectTypeOf<number>().toExtend<Integer<{ min: 18 }>>();
  });

  test('[3.2.2] tags constrain without branding', () => {
    expectTypeOf<'abc'>().toExtend<string & leyyo.Trim & leyyo.MaxLength<200>>();
    expectTypeOf<5>().toExtend<number & leyyo.Min<1> & leyyo.Max<10>>();
  });
});

describe('[3.3] cases', () => {
  test('[3.3.1] an alias stands for its name', () => {
    expectTypeOf<CaseOf<'dash'>>().toEqualTypeOf<'kebab'>();
    expectTypeOf<CaseOf<'header'>>().toEqualTypeOf<'train'>();
    expectTypeOf<CaseOf<'camel'>>().toEqualTypeOf<'camel'>();
  });

  test('[3.3.2] Cased takes a name or an alias, and a plain text fits it', () => {
    expectTypeOf<string>().toExtend<Cased<'kebab'>>();
    expectTypeOf<string>().toExtend<Cased<'dash'>>();
  });
});

describe('[3.4] marks', () => {
  test('[3.4.1] ServerSet and Secret keep the type and take a plain value', () => {
    expectTypeOf<string>().toExtend<ServerSet<string>>();
    expectTypeOf<ServerSet<string>>().toExtend<string>();
    expectTypeOf<string>().toExtend<Secret<string>>();
  });

  test('[3.4.2] the class markers are interfaces a type extends', () => {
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

describe('[3.5] unions', () => {
  interface Car {
    model: string;
  }
  interface Truck {
    load: number;
  }

  test('[3.5.1] Discriminated adds the field to each member, so TypeScript narrows on it', () => {
    type Vehicle = Discriminated<'type', { cr: Car; tr: Truck }>;
    expectTypeOf<Vehicle>().toEqualTypeOf<
      (Car & { readonly type: 'cr' }) | (Truck & { readonly type: 'tr' })
    >();
    const narrow = (v: Vehicle): number | string => (v.type === 'tr' ? v.load : v.model);
    expectTypeOf(narrow).returns.toEqualTypeOf<number | string>();
  });

  test('[3.5.2] DiscriminatedKeys is the union of its members', () => {
    expectTypeOf<DiscriminatedKeys<{ model: Car; load: Truck }>>().toEqualTypeOf<Car | Truck>();
  });
});
