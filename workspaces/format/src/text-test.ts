/**
 * A check of the validator library on texts only: the library throws on anything else, a rule
 * fails it instead.
 */
export function onText(test: (text: string) => boolean): (value: unknown) => boolean {
  return (value) => typeof value === 'string' && test(value);
}
