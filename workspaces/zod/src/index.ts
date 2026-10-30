// @leyyo/core first: errors and the package guard come from it.
import { packageGuard } from '@leyyo/core';

packageGuard.register('@leyyo/rule-zod');

/** zod itself; import it from here, never from `zod`, so the process holds one copy. */
export { z } from 'zod';
export {
  Validator,
  validator,
  type CustomErrorCallback,
  type ZodCustomIssue,
  type ZodIssue,
} from './validator.ts';
