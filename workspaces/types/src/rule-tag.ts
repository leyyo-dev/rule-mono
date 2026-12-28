import type { ruleTag } from './symbols.ts';

/**
 * A rule tag: the FQN `F` of a validator or pipe and its options `O`, as the tags under the `leyyo`
 * namespace are made. A project writes its own tags in its own namespace with it, next to the
 * `defineValidator` or `definePipe` of the same FQN, and shares the options type with it, so the
 * IDE completes and checks the options of a tag and `leyyo extract` reads them from its literal:
 * @example
 * // foobar/tax-rule.ts
 * export interface TaxRuleOpt { readonly rate: number }
 * export const TaxRule = defineValidator<TaxRuleOpt>({ fqn: 'foobar.TaxRule', ... });
 * // foobar/tags.ts, exported as `export type * as foobar from './tags.ts'`
 * export type TaxRule<O extends TaxRuleOpt> = RuleTag<'foobar.TaxRule', O>;
 * // a DTO
 * interface InvoiceDto { vat: number & foobar.TaxRule<{ rate: 20 }> }
 *
 * An empty interface that extends it is the same tag
 * (`interface TaxRule<O extends TaxRuleOpt> extends RuleTag<'foobar.TaxRule', O> {}`), but
 * typescript-eslint's `no-empty-object-type` refuses it; the type alias passes. The member is
 * optional, so a tag constrains a type without branding it; a tag a DTO interface extends is a rule
 * of the whole DTO (a validator with `targets: ['class']`).
 */
export interface RuleTag<F extends string, O = undefined> {
  readonly [ruleTag]?: { readonly fqn: F; readonly options: O };
}
