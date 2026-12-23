<!-- prettier-ignore-start -->
<!-- banner:start -->
```text
                  ░██                 ░██
                  ░██                 ░██
░██░████░██    ░██░██ ░███████     ░████████░██░████
░███    ░██    ░██░██░██    ░██░██████░██   ░███
░██     ░██    ░██░██░█████████       ░██   ░██
░██     ░██   ░███░██░██              ░██   ░██
░██      ░█████░██░██ ░███████         ░████░██
```
<!-- banner:end -->
<!-- prettier-ignore-end -->

🟩 leyyo
🟩 rule
🟩 validator
🟩 turkey
🟩 experimental

🟦 typescript

🟥 x-be-component
🟥 x-mr-child

Stability: experimental, no stability promise yet.

# @leyyo/rule-tr

The field rules of Turkey for the Leyyo platform, everything of the country in one package: the
validators of citizen numbers (TCKN), tax numbers (VKN) and trade registry numbers (MERSIS), their
format types and their rule tags. They run in the input pipeline of `@leyyo/core` like the
validators of `@leyyo/rule-validator`; a broken one is a `RuleViolationError` whose rule (and i18n
key) is its FQN, `leyyo.rule.tr.<Name>`.

```bash
npm install @leyyo/rule-tr @leyyo/rule @leyyo/rule-types @leyyo/core
```

```ts
import { Field, Pii } from '@leyyo/core';
import { IsMersisNo, IsVkn } from '@leyyo/rule-tr';

class SellerDto {
  // As a format type: the field's type is the rule.
  @Field('leyyo.rule.tr.IsTckn')
  @Pii()
  owner!: string;
  // As a decorator on a text.
  @Field('leyyo.core.PlainText')
  @IsVkn()
  taxNumber!: string;
  @Field('leyyo.core.PlainText')
  @IsMersisNo()
  mersisNo!: string;
}
```

| Validator    | Format type | Takes                                                       | Sample             | In logs            |
| ------------ | ----------- | ----------------------------------------------------------- | ------------------ | ------------------ |
| `IsTckn`     | `Tckn`      | eleven digits, the first not 0, with two right check digits | `10000000146`      | `*********46`      |
| `IsVkn`      | `Vkn`       | ten digits, the last a right check digit                    | `1234567890`       | `********90`       |
| `IsMersisNo` | `MersisNo`  | sixteen digits                                              | `0123456789000015` | `************0015` |

- **Check digits.** The 10th digit of a TCKN is
  `(7 × (d1 + d3 + d5 + d7 + d9) − (d2 + d4 + d6 + d8)) mod 10`, the 11th the sum of the first ten
  mod 10 (rule-t280, rule-t281). For a VKN each of the first nine digits, with its place `i`
  counted from the right, gives `c = (digit + i) mod 10`; a `c` that is not 0 adds
  `(c × 2^i) mod 9`, or 9 when that is 0; the tenth digit is `(10 − sum mod 10) mod 10`
  (rule-t282, rule-t283). A MERSIS number has no check digit of its own and more than one
  layout, so only its form is checked (rule-t284).
- **The form only.** A number that passes is well formed; whether it was given to anyone is a
  question for the registry, not for a field rule. A person without a tax number of their own
  uses their citizen number: such a field is a `Tckn`.
- **One form.** The digits are the value: spaces and dashes are not taken, and there is no
  canonical pipe. Clean what a user typed with a pipe of `@leyyo/rule-pipe` before the rule if
  a form lets them in.
- **Personal data.** Each validator has a mask, so `redact` of `@leyyo/core` and the logs keep
  only the last digits, with or without `@Pii()` on the field (rule-t288); answers keep the
  value.
- **Documents.** Each gives its JSON Schema `pattern` and two sample values for API documents,
  made up with right check digits; none is a real number (rule-t285, rule-t286).
- **Texts.** The messages are in `assets/i18n/en.json` under `leyyo.rule.tr.error`; an
  application adds its languages in its own files.

## Types without code: `@leyyo/rule-tr/types`

The subpath has no runtime code and imports only the types of `@leyyo/rule-types`, so a `-types`
package or a front end can name the rules without loading `@leyyo/core` (rule-t289 to
rule-t292). It holds the format types and the rule tags, under the namespace `tr`.

```ts
import type { MersisNo, Tckn, tr } from '@leyyo/rule-tr/types';

export interface SellerDto {
  owner: Tckn;
  taxNumber: string & tr.IsVkn;
  mersisNo?: MersisNo;
}
```

The tags are generated from the definitions of the validators (`npm run x:tags` at the root of
leyyo/rule-mono); the package's entry point exports the same types.
