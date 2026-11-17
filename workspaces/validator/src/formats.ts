import { defineFormat, Email, ToEmail, type FormatTool } from '@leyyo/core';
import type {
  Email as EmailValue,
  Iban,
  IbanOptions,
  IsoDate,
  PhoneNumber,
  Uuid,
  UuidOptions,
} from '@leyyo/rule-types';
import { ToIban, ToIsoDate, ToPhoneNumber, ToUuid } from './canonical.ts';
import { IsIban, IsIsoDate, IsPhoneNumber, IsUuid } from './format.ts';

// Values of the branded formats of @leyyo/rule-types, made in code the way the pipeline makes
// them from input: `iban.parse(text)` for a value from outside, `iban.of('TR33...')` in tests.
// `email` is here and not in the core, so the core does not depend on @leyyo/rule-types.

/** Makes `Email` values: trimmed, the domain in lower case, then checked. */
export const email: FormatTool<EmailValue> = defineFormat<EmailValue>({
  validator: Email,
  pipe: ToEmail,
});

/** Makes `Iban` values: no spaces, upper case, then checked (of the given countries). */
export const iban: FormatTool<Iban, IbanOptions | undefined> = defineFormat<
  Iban,
  IbanOptions | undefined
>({ validator: IsIban, pipe: ToIban });

/** Makes `PhoneNumber` values: the separators taken out, then checked as E.164. */
export const phoneNumber: FormatTool<PhoneNumber> = defineFormat<PhoneNumber>({
  validator: IsPhoneNumber,
  pipe: ToPhoneNumber,
});

/** Makes `IsoDate` values: a `Date` or a date-time as its date in UTC, then checked. */
export const isoDate: FormatTool<IsoDate> = defineFormat<IsoDate>({
  validator: IsIsoDate,
  pipe: ToIsoDate,
});

/** Makes `Uuid` values: lower case, then checked (of the given version). */
export const uuid: FormatTool<Uuid, UuidOptions | undefined> = defineFormat<
  Uuid,
  UuidOptions | undefined
>({ validator: IsUuid, pipe: ToUuid });
