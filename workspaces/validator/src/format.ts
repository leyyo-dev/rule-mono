import { defineValidator } from '@leyyo/core';
import { failOption } from './options.ts';

/** Options of `@IsIban`. */
export interface IbanOptions {
  /** Countries the IBAN may belong to, as their two-letter codes: `['TR', 'DE']`; any by default. */
  readonly countries?: readonly string[];
}

const IBAN = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/;

/** Whether an IBAN's check digits are right (ISO 13616: the number mod 97 is 1). */
function ibanChecksumOk(iban: string): boolean {
  const moved = iban.slice(4) + iban.slice(0, 4);
  let rest = 0;
  for (const char of moved) {
    // Letters count as two digits: A = 10 ... Z = 35.
    const digits = /\d/.test(char) ? char : String(char.charCodeAt(0) - 55);
    for (const digit of digits) {
      rest = (rest * 10 + Number(digit)) % 97;
    }
  }
  return rest === 1;
}

/** Whether a card number's last digit is right (the Luhn check). */
function luhnOk(digits: string): boolean {
  let sum = 0;
  for (let index = 0; index < digits.length; index++) {
    let digit = Number(digits[digits.length - 1 - index]);
    if (index % 2 === 1) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }
    sum += digit;
  }
  return sum % 10 === 0;
}

/** Countries as two-letter upper-case codes, at least one, when given. */
function checkCountries(rule: string, options: IbanOptions | undefined): void {
  const countries = options?.countries;
  if (
    countries !== undefined &&
    (countries.length === 0 || !countries.every((c) => /^[A-Z]{2}$/.test(c)))
  ) {
    failOption(rule, 'countries', 'two-letter upper-case country codes, at least one');
  }
}

/**
 * An IBAN in its electronic form: upper case, no spaces (`TR330006100519786457841326`), with
 * right check digits; optionally of one of `countries`. Remove the spaces of the printed form with
 * a pipe first (`@Replace({ search: ' ' })` of `@leyyo/rule-pipe`).
 */
export const IsIban = defineValidator<IbanOptions | undefined>({
  fqn: 'leyyo.rule.IsIban',
  validate: (options) => {
    checkCountries('leyyo.rule.IsIban', options);
  },
  message: 'Must be an IBAN',
  check: (value, options) => {
    if (typeof value !== 'string' || !IBAN.test(value) || !ibanChecksumOk(value)) {
      return {};
    }
    const countries = options?.countries;
    return countries === undefined || countries.includes(value.slice(0, 2))
      ? undefined
      : { countries: countries.join(', ') };
  },
});

/**
 * A payment card number: 12 to 19 digits without spaces, with a right last digit (Luhn). It says
 * nothing about whether the card exists; never log the value (`@Secret` or `@Pii`).
 */
export const IsCardNumber = defineValidator({
  fqn: 'leyyo.rule.IsCardNumber',
  message: 'Must be a card number',
  check: (value) =>
    typeof value === 'string' && /^\d{12,19}$/.test(value) && luhnOk(value) ? undefined : {},
});
