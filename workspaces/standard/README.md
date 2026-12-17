<!-- prettier-ignore-start -->
<!-- banner:start -->
```text
                  ░██
                  ░██
░██░████░██    ░██░██ ░███████
░███    ░██    ░██░██░██    ░██
░██     ░██    ░██░██░█████████
░██     ░██   ░███░██░██
░██      ░█████░██░██ ░███████

            ░██                             ░██                        ░██
            ░██                             ░██                        ░██
 ░███████░████████░██████  ░████████  ░████████ ░██████  ░██░████░████████
░██         ░██        ░██ ░██    ░██░██    ░██      ░██ ░███   ░██    ░██
 ░███████   ░██   ░███████ ░██    ░██░██    ░██ ░███████ ░██    ░██    ░██
       ░██  ░██  ░██   ░██ ░██    ░██░██   ░███░██   ░██ ░██    ░██   ░███
 ░███████    ░████░█████░██░██    ░██ ░█████░██ ░█████░██░██     ░█████░██
```
<!-- banner:end -->
<!-- prettier-ignore-end -->

🟩 leyyo
🟩 rule
🟩 standard-schema
🟩 validation
🟩 experimental

🟦 typescript

🟥 x-be-component
🟥 x-mr-child

Stability: experimental, no stability promise yet.

# @leyyo/rule-standard

Standard Schema for the Leyyo platform: a schema of any library that implements
[Standard Schema](https://standardschema.dev) (Valibot, ArkType, zod, ...) is run through
`~standard.validate`, and its issues become the validation errors of `@leyyo/core`. The package
installs no schema library: the interface of the specification is copied, as it allows.

```bash
npm install @leyyo/rule-standard @leyyo/core
```

```ts
import * as v from 'valibot';
import { standardValidator } from '@leyyo/rule-standard';

const Order = v.object({ id: v.pipe(v.string(), v.uuid()), amount: v.number() });

const order = standardValidator.parse(Order, input); // the output type of the schema
```

- **One error.** A value that does not fit throws one `ValidationError` (422) with a
  `RuleViolationError` per issue, never the library's own error (rule-t235). The message is the
  library's; the params are the `path` (`$.lines[0].sku`) and the `rule`,
  `leyyo.rule.standard.<vendor>` (`leyyo.rule.standard.valibot`, from `~standard.vendor`). The
  rejected value never goes in.
- **Async schemas.** `await standardValidator.parseAsync(schema, input)` waits for a schema with
  async checks; `parse` refuses a schema that answers a promise
  (`leyyo.rule.standard.async-schema`, rule-t236).
- **Issues from elsewhere.** `standardValidator.convert(issues, vendor)` gives the
  `ValidationError` of issues a schema gave outside `parse` (rule-t239).
- **JSON Schema.** `standardValidator.schemaPart(schema)` is the JSON Schema (2020-12, without
  `$schema`) of what the schema takes, from a library that writes one (`~standard.jsonSchema`,
  Standard JSON Schema); `undefined` from a library that writes none or cannot say this schema
  (rule-t238).
- **Leyyo's DTOs outward.** `standardValidator.schemaOf(OrderDto)` (or a type expression,
  `schemaOf('List<OrderDto>')`) is a Standard Schema of vendor `leyyo`: a form library or a typed
  client that takes one runs the server's own rules (`parseInput`), and gets one issue per item of
  the `ValidationError`, with its message and its path as segments (`$.lines[0].quantity` ->
  `['lines', 0, 'quantity']`) (rule-t241, rule-t242). The `ParseOptions` of `parseInput` go as
  its second argument.

  ```ts
  const schema = standardValidator.schemaOf<OrderDto>(OrderDto);
  const result = await schema['~standard'].validate(formValue);
  ```

- **Not a schema.** A value without `~standard.validate` is a developer error
  (`leyyo.rule.standard.not-standard-schema`, rule-t237).
- `@leyyo/rule-zod` stays the way for zod: it keeps the process on one copy of zod, gives its
  issues their own rules (`leyyo.rule.zod.too_small`) with what the rule wanted in the params, and
  its texts.
