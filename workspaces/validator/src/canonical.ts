import { definePipe } from '@leyyo/core';
import { FQN } from './leyyo/namespace.ts';

/** Characters a person writes inside a phone number: spaces, dashes, dots and parentheses. */
const PHONE_SEPARATORS = /[\s\-.()]/g;
/** The start of a date-time of ISO 8601, after its date part. */
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T/;
/** The offset at the end of a date-time of ISO 8601: `Z`, `+03:00`, `-0300` or `+03`. */
const OFFSET = /(?:Z|[+-]\d{2}(?::?\d{2})?)$/i;

/**
 * An IBAN in its electronic form: no spaces, upper case (`tr33 0006 1005` → `TR3300061005`). The
 * canonical pipe of `IsIban`.
 */
export const ToIban = definePipe({
  fqn: FQN.of('ToIban'),
  mode: 'beforeValidate',
  transform: (value) =>
    typeof value === 'string' ? value.replace(/\s+/g, '').toUpperCase() : value,
});

/** A UUID in lower case, without surrounding spaces. The canonical pipe of `IsUuid`. */
export const ToUuid = definePipe({
  fqn: FQN.of('ToUuid'),
  mode: 'beforeValidate',
  transform: (value) => (typeof value === 'string' ? value.trim().toLowerCase() : value),
});

/**
 * A phone number with its separators taken out (`+90 (555) 123-45-67` → `+905551234567`); a
 * national form without `+` stays as it is and fails `IsPhoneNumber`. The canonical pipe of
 * `IsPhoneNumber`.
 */
export const ToPhoneNumber = definePipe({
  fqn: FQN.of('ToPhoneNumber'),
  mode: 'beforeValidate',
  transform: (value) =>
    typeof value === 'string' ? value.trim().replace(PHONE_SEPARATORS, '') : value,
});

/**
 * A date as `YYYY-MM-DD`: a `Date` and a date-time of ISO 8601 become their date in UTC
 * (`2026-11-17T23:30:00-03:00` → `2026-11-18`); a text that is no date-time is only trimmed. A
 * date-time without an offset (`2026-11-17T23:30`) is read as UTC, never in the time zone of the
 * server, since the backend speaks UTC. The canonical pipe of `IsIsoDate`.
 */
export const ToIsoDate = definePipe({
  fqn: FQN.of('ToIsoDate'),
  mode: 'beforeValidate',
  transform: (value) => {
    if (value instanceof Date) {
      return Number.isNaN(value.getTime()) ? value : value.toISOString().slice(0, 10);
    }
    if (typeof value !== 'string') {
      return value;
    }
    const text = value.trim();
    if (!DATE_TIME.test(text)) {
      return text;
    }
    const time = Date.parse(OFFSET.test(text) ? text : `${text}Z`);
    return Number.isNaN(time) ? text : new Date(time).toISOString().slice(0, 10);
  },
});
