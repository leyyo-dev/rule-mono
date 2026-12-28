import type { namespaceTag } from './symbols.ts';

/**
 * Puts an interface into a namespace: its FQN is the namespace and its name, in place of the
 * package's prefix. Read by `leyyo extract`; nothing at runtime. The key is its own, so the marker
 * stands next to a rule tag (`extends leyyo.Namespace<'velo.Sales'>, leyyo.Strict`).
 * @example
 * interface Abc extends leyyo.Namespace<'velo.Sales'> {} // velo.Sales.Abc
 */
export interface Namespace<N extends string> {
  readonly [namespaceTag]?: N;
}
