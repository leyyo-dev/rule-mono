import type { CaseType } from './case-type.ts';

/**
 * The aliases of the cases and the name each stands for. An alias is accepted wherever a case is
 * (`Cased<'dash'>`, `IsCase('dash')`); the catalog, OpenAPI, messages and the records of the CLI
 * write the name.
 */
export interface CaseAliases {
  readonly underscore: 'snake';
  readonly screaming: 'const';
  readonly dash: 'kebab';
  /** The form of HTTP header names, `Content-Type`. */
  readonly header: 'train';
  readonly label: 'title';
  readonly slash: 'path';
}

/** An alias of a case: `dash` for `kebab`. */
export type CaseAlias = keyof CaseAliases;

/** A case by its name or by an alias. */
export type CaseName = CaseType | CaseAlias;

/** The name of a case given by its name or by an alias: `CaseOf<'dash'>` is `'kebab'`. */
export type CaseOf<T extends CaseName> = T extends CaseAlias ? CaseAliases[T] : T;
