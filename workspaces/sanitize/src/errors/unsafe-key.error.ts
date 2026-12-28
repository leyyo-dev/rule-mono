import { BadRequestError, ErrorDef } from '@leyyo/core';
import { FQN } from '../leyyo/namespace.ts';

/**
 * The input has a key that starts with `$` or holds a `.` (a MongoDB operator, a dotted path), at
 * `key`. 400.
 */
@ErrorDef(FQN, { message: 'Unsafe key {{key}}' })
export class UnsafeKeyError extends BadRequestError {}
