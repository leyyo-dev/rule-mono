// leyyo-define:literal
const ITEMS = [
  'camel', // fooBar
  'pascal', // FooBar
  'snake', // foo_bar
  'const', // FOO_BAR
  'kebab', // foo-bar
  'cobol', // FOO-BAR
  'train', // Foo-Bar
  'ada', // Foo_Bar
  'title', // Foo Bar
  'sentence', // Foo bar
  'regular', // foo bar
  'dot', // foo.bar
  'colon', // foo:bar
  'path', // foo/bar
] as const;
/** A text case by its name, e.g. `kebab` (`foo-bar`); its aliases are `CaseAlias`. */
export type CaseType = (typeof ITEMS)[number];
/** Every text case by its name. */
export const CaseTypeItems: readonly [CaseType, ...CaseType[]] = ITEMS;
