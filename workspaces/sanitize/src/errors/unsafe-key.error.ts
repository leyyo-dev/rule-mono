import { BadRequestError, ErrorDef } from '@leyyo/core';

/**
 * The input has a key that starts with `$` or holds a `.` (a MongoDB operator, a dotted path), at
 * `key`. 400.
 */
@ErrorDef({ fqn: 'leyyo.rule.UnsafeKeyError', message: 'Unsafe key {{key}}' })
export class UnsafeKeyError extends BadRequestError {}
