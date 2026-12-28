<!-- prettier-ignore-start -->
<!-- banner:start -->
```text
                  ░██                           ░██
                  ░██
░██░████░██    ░██░██ ░███████        ░████████ ░██░████████  ░███████
░███    ░██    ░██░██░██    ░██░██████░██    ░██░██░██    ░██░██    ░██
░██     ░██    ░██░██░█████████       ░██    ░██░██░██    ░██░█████████
░██     ░██   ░███░██░██              ░███   ░██░██░███   ░██░██
░██      ░█████░██░██ ░███████        ░██░█████ ░██░██░█████  ░███████
                                      ░██          ░██
                                      ░██          ░██
```
<!-- banner:end -->
<!-- prettier-ignore-end -->

🟩 leyyo
🟩 rule
🟩 pipe
🟩 transform
🟩 stable

🟦 typescript

🟥 x-be-component
🟥 x-mr-child

Stability: stable — follows semantic versioning from 1.0.

# @leyyo/rule-pipe

Pipes of DTO fields for the Leyyo platform: they change a value instead of refusing it, in the
pipeline of `@leyyo/core`. Each pipe has its mode:

| Mode             | When                                  | Pipes                                |
| ---------------- | ------------------------------------- | ------------------------------------ |
| `beforeCast`     | on the raw input                      | `Default`, `FromJsonString`, `Split` |
| `beforeValidate` | after the cast, before the validators | the rest                             |
| `response`       | on the copy that is sent              | `ToJsonString`                       |

The text pipes (`Trim`, `Lowercase`, `Uppercase`, ..., the "text" group below) change the input
unless a use says otherwise: written as `@Lowercase('tr')` they never touch an answer. A second
argument picks the answer instead, and both may stand on one field (rule-t233):

```ts
class ProductView {
  @Field('leyyo.core.PlainText')
  @Trim() // the input, before the validators
  @Uppercase(undefined, { mode: 'response' }) // the copy that is sent
  code!: string;
}
```

The other pipes keep their one mode; a mode a pipe does not allow is a developer error where the
decorator is written (`leyyo.core.pipe.mode-not-allowed`): a `Default` has no meaning in an answer.

```bash
npm install @leyyo/rule-pipe @leyyo/rule @leyyo/util-collection @leyyo/core
```

```ts
import { Field } from '@leyyo/core';
import { Lowercase, Split, Distinct } from '@leyyo/rule-pipe';

class SearchQuery {
  @Field('leyyo.core.PlainText')
  @Lowercase('tr')
  term!: string;
  @Field('leyyo.core.PlainText[]')
  @Split(',')
  @Distinct()
  tags!: string[];
}
```

| Group   | Pipes                                                                                                                                                                |
| ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| general | `Default`, `FromJsonString`, `ToJsonString`                                                                                                                          |
| number  | `CropMin`, `CropMax`, `Floor`, `Round`, `Trunc`                                                                                                                      |
| text    | `Trim`, `Lowercase`, `Uppercase`, `Replace`, `Extract`, `Substring`, `CropLength`, `PadStart`, `PadEnd`, `AppendStart`, `AppendEnd`, `RemoveTabs`, `StripEmptyLines` |
| list    | `Split`, `Distinct`, `Sort`, `CropSize`, `RemoveItems`, `AddItems`, `RemoveKeys`, `AddKeys`, `SortedKeys`                                                            |

- A pipe never changes its input: lists, sets, maps and objects come back as new ones (rule-t221).
- A value of a kind a pipe does not change stays as it is; the cast or a validator reports it.
- The `text` type of `@leyyo/core` trims already; `Trim('start')` and `Trim('end')` matter on
  `string` fields.
- Every pipe also changes the parts of a collection: `@Trim.items()`, `@Lowercase.keys()`.
- `Default` copies an object default for every use (`structuredClone`); it takes a primitive or a
  plain object, array, date, map or set. `PartialType` of `@leyyo/core` drops `Default`, as it
  drops field initializers: a partial update (a PATCH) leaves a field it was not sent out and
  never writes the default over the stored value (rule-t217). The locale of `Lowercase` and `Uppercase` is a BCP 47
  tag; a wrong one fails where the pipe is used.
- In API documents (`@leyyo/doc`) `Default` gives the `default` of the input and `ToJsonString`
  makes the answer a JSON text; the other pipes correct values and give nothing.

### Pipes that change their own result

Most pipes give the same value when they run again (`Trim`, `Lowercase`, `Round`, `Distinct`, ...).
These do not, and change their own result once more at every run:

| Pipe                          | Again                                                |
| ----------------------------- | ---------------------------------------------------- |
| `Multiply`, `Divide`          | `@Divide(100)` turns 1250 into 12.5, then into 0.125 |
| `Substring`, `Extract`        | `Substring({ start: 1 })` drops one more character   |
| `Escape`, `Unescape` (format) | `&amp;` becomes `&amp;amp;`                          |

leyyo/core runs the pipes of a field once per `parseInput`, so they are safe on the fields of a
DTO or a record. Keep them off the fields of a DTO that stands in a union (`A | B` of
`@Field`): the parse may try the DTO for more than one member of the union, and every try runs its
pipes again. Put such a conversion on a field outside the union, or in the handler. There is no
`idempotent` flag of a pipe.

## Coming from `@leyyo/pipe-mfu`

- `type/*` (`ToInteger`, `ToDate`, ...) are gone: the field's type casts.
- The mode is the pipe's own, not an option (`dir`) of each use.
- `Multiply` and `Divide` (unit conversions: `@Divide(100)` for cents) change the value again at
  every run, unlike the other pipes; use them where a value passes the pipeline once, never on a
  value that may be read again. `Plus` and `Minus` are not here until a use needs them.
- Fixed while moving: `Plus` multiplied; `Round` rounded down; pipes changed the input in place;
  `AddItems` added the same items again at every run (it adds the missing ones now).
