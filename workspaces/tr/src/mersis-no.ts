import { defineValidator, piiMasker } from '@leyyo/core';
import { byKind, samples } from '@leyyo/rule';
import { FQN } from './leyyo/namespace.ts';

/** Sixteen digits: the form of a MERSIS number. */
const MERSIS_NO = /^[0-9]{16}$/;

/**
 * A number of the Turkish trade registry, MERSIS (MERSİS numarası): sixteen digits
 * (`0123456789000015`). The number is built on the tax number of a company or the citizen number
 * of a person, in more than one layout, and has no check digit of its own, so only the form is
 * checked; spaces and dashes are not taken.
 */
export const IsMersisNo = defineValidator({
  fqn: FQN.of('IsMersisNo'),
  primitive: 'string',
  // As personal data (`@Pii()`): the last four digits stay, `************0015`.
  mask: (value) => piiMasker.last(value),
  message: 'Must be a MERSIS number',
  properties: {
    ...byKind({ string: () => ({ pattern: MERSIS_NO.source }) }),
    // Made up for tests, on the sample tax numbers of `IsVkn`.
    ...samples({ string: () => ['0123456789000015', '0111111111400015'] }),
  },
  check: (value) => (typeof value === 'string' && MERSIS_NO.test(value) ? undefined : {}),
});
