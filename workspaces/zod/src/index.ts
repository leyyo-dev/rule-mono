// The guard comes first: a second copy of the package fails before any of its code runs.
import './leyyo/guard.ts';

/** zod itself; import it from here, never from `zod`, so the process holds one copy. */
export { z } from 'zod';
export {
  Validator,
  validator,
  type CustomErrorCallback,
  type ZodCustomIssue,
  type ZodIssue,
} from './validator.ts';
export { zodSchemaPart } from './schema-part.ts';
export { zodPasses, zodTest } from './zod-test.ts';
