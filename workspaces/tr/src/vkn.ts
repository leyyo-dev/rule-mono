import { defineValidator, piiMasker } from '@leyyo/core';
import { byKind, samples } from '@leyyo/rule';
import { FQN } from './leyyo/namespace.ts';

/** Ten digits: the form of a Turkish tax number. */
const VKN = /^[0-9]{10}$/;

/**
 * Whether the check digit of a Turkish tax number is right. Each of the first nine digits, with
 * its place `i` counted from the right (9 for the first, 1 for the ninth), gives
 * `c = (digit + i) mod 10`; a `c` that is not 0 adds `(c × 2^i) mod 9`, or 9 when that is 0. The
 * tenth digit is `(10 − sum mod 10) mod 10`.
 */
const vknChecksumOk = (value: string): boolean => {
  let sum = 0;
  for (let index = 0; index < 9; index++) {
    const place = 9 - index;
    const shifted = (Number(value[index]) + place) % 10;
    if (shifted !== 0) {
      const part = (shifted * 2 ** place) % 9;
      sum += part === 0 ? 9 : part;
    }
  }
  return Number(value[9]) === (10 - (sum % 10)) % 10;
};

/**
 * A Turkish tax number, VKN (vergi kimlik numarası): ten digits, the last a right check digit
 * (`1234567890`). It says nothing about whether the number was given to anyone. A person without
 * a tax number of their own uses their citizen number, which is `IsTckn`.
 */
export const IsVkn = defineValidator({
  fqn: FQN.of('IsVkn'),
  primitive: 'string',
  // As personal data (`@Pii()`): the last two digits stay, `********90`.
  mask: (value) => piiMasker.last(value, 2),
  message: 'Must be a Turkish tax number',
  properties: {
    ...byKind({ string: () => ({ pattern: VKN.source }) }),
    // Numbers with a right check digit, made up for tests.
    ...samples({ string: () => ['1234567890', '1111111114'] }),
  },
  check: (value) =>
    typeof value === 'string' && VKN.test(value) && vknChecksumOk(value) ? undefined : {},
});
