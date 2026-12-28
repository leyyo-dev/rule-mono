// The guard comes first: a second copy of the package fails before any of its code runs.
import './leyyo/guard.ts';

export type {
  StandardJsonSchemaConverter,
  StandardSchema,
  StandardSchemaIssue,
  StandardSchemaOutput,
  StandardSchemaProps,
  StandardSchemaResult,
} from './standard-schema.ts';
export { StandardValidator, standardValidator } from './validator.ts';
