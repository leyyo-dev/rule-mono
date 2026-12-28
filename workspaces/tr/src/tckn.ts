import { defineValidator, piiMasker } from '@leyyo/core';
import { byKind, samples } from '@leyyo/rule';
import { FQN } from './leyyo/namespace.ts';

/** Eleven digits, the first not 0: the form of a Turkish citizen number. */
const TCKN = /^[1-9][0-9]{10}$/;

/**
 * Whether the two check digits of a Turkish citizen number are right: the 10th is
 * `(7 × (d1 + d3 + d5 + d7 + d9) − (d2 + d4 + d6 + d8)) mod 10`, the 11th the sum of the first ten
 * mod 10.
 */
const tcknChecksumOk = (value: string): boolean => {
  const d = Array.from(value, Number);
  const at = (index: number): number => d[index] ?? 0;
  const odd = at(0) + at(2) + at(4) + at(6) + at(8);
  const even = at(1) + at(3) + at(5) + at(7);
  const tenth = (((odd * 7 - even) % 10) + 10) % 10;
  const sum = d.slice(0, 10).reduce((total, digit) => total + digit, 0);
  return at(9) === tenth && at(10) === sum % 10;
};

/**
 * A Turkish citizen number, TCKN (kimlik numarası): eleven digits, the first not 0, with right
 * check digits (`10000000146`). It says nothing about whether the number was given to anyone.
 */
export const IsTckn = defineValidator({
  fqn: FQN.of('IsTckn'),
  primitive: 'string',
  // As personal data (`@Pii()`): the last two digits stay, `*********46`.
  mask: (value) => piiMasker.last(value, 2),
  message: 'Must be a Turkish citizen number',
  properties: {
    ...byKind({ string: () => ({ pattern: TCKN.source }) }),
    // Numbers with right check digits, kept for tests.
    ...samples({ string: () => ['10000000146', '11111111110'] }),
  },
  check: (value) =>
    typeof value === 'string' && TCKN.test(value) && tcknChecksumOk(value) ? undefined : {},
});
