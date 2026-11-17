import { describe, expectTypeOf, test } from 'vitest';
import type { Cased, CaseOf, Email, Iban, Integer, PlainText, leyyo } from '@leyyo/rule-types';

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
