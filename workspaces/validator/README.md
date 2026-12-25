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

                   ░██░██       ░██           ░██
                   ░██          ░██           ░██
░██    ░██░██████  ░██░██ ░████████ ░██████░████████░███████ ░██░████
░██    ░██     ░██ ░██░██░██    ░██      ░██  ░██  ░██    ░██░███
 ░██  ░██ ░███████ ░██░██░██    ░██ ░███████  ░██  ░██    ░██░██
  ░██░██ ░██   ░██ ░██░██░██   ░███░██   ░██  ░██  ░██    ░██░██
   ░███   ░█████░██░██░██ ░█████░██ ░█████░██  ░████░███████ ░██
```
<!-- banner:end -->
<!-- prettier-ignore-end -->

🟩 leyyo
🟩 rule
🟩 validator
🟩 validation
🟩 stable

🟦 typescript

🟥 x-be-component
🟥 x-mr-child

Stability: stable — follows semantic versioning from 1.0.

# @leyyo/rule-validator

Validators of DTO fields for the Leyyo platform. They run in the input pipeline of
`@leyyo/core` after the cast; a broken one is a `RuleViolationError` whose rule (and i18n key)
is its FQN, `leyyo.rule.<Name>`. Where zod has the check (limits of numbers, lengths and patterns
of texts, sizes of arrays and sets, dates, classes), the validator asks zod through
`@leyyo/rule-zod`; the message and the params stay its own.

```bash
npm install @leyyo/rule-validator @leyyo/rule @leyyo/rule-zod @leyyo/util-date @leyyo/util-collection @leyyo/core
```

```ts
import { Field } from '@leyyo/core';
import { Between, IsIn, MinLength, NotEmpty } from '@leyyo/rule-validator';

class BikeDto {
  @Field('leyyo.core.PlainText')
  @NotEmpty()
  @MinLength(2)
  name!: string;
  @Field('leyyo.core.Integer')
  @Between({ min: 1, max: 99 })
  quantity!: number;
  @Field('leyyo.core.PlainText')
  @IsIn(['tr', 'en'])
  language!: string;
}
```

| Group   | Validators                                                                                                                                                                                                                                                                                                  |
| ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| general | `NotEmpty`, `IsEmpty`                                                                                                                                                                                                                                                                                       |
| number  | `Min`, `Max`, `IsPositive`, `IsNegative`, `NotPositive`, `NotNegative`, `IsDivisibleBy`, `NotDivisibleBy`, `IsEven`, `IsOdd`                                                                                                                                                                                |
| compare | `GreaterThan`, `GreaterThanOrEqualTo`, `LessThan`, `LessThanOrEqualTo`, `Between`, `NotBetween`, `Equals`, `NotEqual`, `IsIn`, `NotIn`, `CompareFields`                                                                                                                                                     |
| text    | `MinLength`, `MaxLength`, `BetweenLength`, `Matches`, `NotMatch`, `StartsWith`, `NotStartWith`, `EndsWith`, `NotEndWith`, `Contains`, `NotContain`, `CharAt`, `NotCharAt`, `IsTrimmed`, `SingleLine`, `Multiline`, `NoTabs`, `NoWhitespace`, `NoEmptyLines`, `MinLines`, `MaxLines`, `MinWords`, `MaxWords` |
| list    | `MinItems`, `MaxItems`, `NotDuplicated`, `ContainsAny`, `ContainsEvery`, `NotContainAny`, `NotContainEvery`, `RequiresAny`, `RequiresEvery`, `BanKeysAny`, `BanKeysEvery`, `IsInstanceOf`, `NotInstanceOf`                                                                                                  |
| date    | `MinDate`, `MaxDate`, `After`, `Before`, `InRange`, `NotInRange`                                                                                                                                                                                                                                            |
| format  | `IsIban`, `IsCardNumber`, `IsUuid`, `IsIp`, `IsPhoneNumber`, `IsIsoDate`, `IsIsoTime`, `IsIsoDateTime`                                                                                                                                                                                                      |

The patterns of `Matches` and `NotMatch` run on the callers' text in the backtracking engine of
JavaScript, so one that can take a time exponential in the text lets a short input block the event
loop (ReDoS). Such a pattern is refused when the rule is made, with the developer error
`leyyo.rule.unsafe-pattern` (rule-226, `patternSafety` of `@leyyo/core`): nested repeats of the
same characters (`(a+)+`, `^([a-z]+-?)*$`), a repeat of something that matches nothing (`(a*)*`),
repeated alternatives that start alike (`(a|ab)*`) and backreferences. Everyday patterns pass:
`^[a-z]+(-[a-z]+)*$`, `^\d{1,3}(\.\d{1,3}){3}$`. Repeats side by side that take the same
characters (`^\d+\.?\d*$`) are polynomial and pass: 80,000 characters take seconds. A `MaxLength` on the
field bounds them only with a `@leyyo/core` that checks length rules before patterns (its behaviour
change of 2026-12-25): there a text a length rule refuses is never matched, whatever the order the
rules are written in. With an older one every rule of a field runs, so the pattern still reads the
whole text. Bounded repeats in the pattern itself (`^\d{1,20}(\.\d{1,20})?$`) hold with both.
For an exponential pattern no length limit is enough: 30 characters can already take minutes.

The check is a help, not a proof. Up to the `@leyyo/core` of 2026-12-24 it looks only at where a
repeated part starts and ends, and misses a repeat in the middle of the part that also takes what
follows it (`^(.*,)*$`, `^(\w+\d)+$`) and a counted repeat with an exact count (`^(a+){20}$`); the
next one refuses these too, and weighs a repeat with a count by the time its worst text takes:
`^(\d+){1,3}$` passes, `^(\d+,?){10}$` does not. Write the parts so they cannot take each other's characters (`^([^,]*,)*$`).

A pattern the check refuses though you measured it runs with the reason next to it (rule-t298):
`@Matches({ pattern: /.../, checked: { reason: '2 ms on 100,000 characters that almost match' } })`.
Measure with a long text that matches up to its last character; the reason is needed.

- `undefined` and `null` are left to the field's type (`'text | undefined'`); only `NotEmpty`
  checks them.
- A value of a kind a validator does not check fails: `@MinLength(2)` on a number, `@GreaterThan(5)`
  on a text.
- `Equals`, `IsIn`, `ContainsAny`, `NotDuplicated`, ... compare deeply: dates by time, arrays,
  sets, maps and plain objects item by item; `5` equals `5n`.
- `CompareFields` compares two fields of one object, on the DTO's class (checked after its fields)
  or on an object field: `@CompareFields({ field: 'confirm', op: 'eq', other: 'password' })`, or
  a list of comparisons, as the rule is given once per target: `@CompareFields([{ field: 'max',
op: 'gte', other: 'min' }, { field: 'endedAt', op: 'gt', other: 'startedAt' }])`. `op` is `eq`,
  `not-eq`, `gt`, `gte`, `lt` or `lte` (`FieldCompareOp` of `@leyyo/rule-types`); a field left out
  passes, values of two kinds fail, and the first comparison that fails names its fields. JSON
  Schema has no keyword for it.
- The date math (units, edges, parts) is `dateTool` of `@leyyo/util-date`; amounts are whole
  numbers, and a wrong amount, unit, edge or part fails where the rule is used.
- Dates are UTC: `After({ amount: 1, unit: 'day', edge: ['start', 'day'] })` is tomorrow at
  00:00 UTC or later; weeks start on Monday; `InRange({ part: 'day-of-week', between: [1, 5] })`
  is Monday to Friday. `InRange` and `NotInRange` take exactly one condition, with finite numbers
  (`between` and `notBetween` in order); a wrong one fails where the rule is used.
- The format validators check texts. `IsIsoDateTime` takes UTC (`...Z`) only, an offset with
  `{ offset: true }`; a `date` field is cast to a `Date` before the validators run, so use them on
  `text` fields. E-mail addresses, URLs, hosts and ports are checked by `Email`, `Url`, `Host` and
  `Port` of `@leyyo/core`.
- Every validator also checks the parts of a collection: `@MinLength.items(3)` each item of an
  array, a `List` or a `Set`, `@Min.values(1)` each value and `@StartsWith.keys('x-')` each key of a
  `Map` or a `Record`. `@MinLength(2)` and `@MinLength.items(3)` may sit on the same field.
- API documents (`@leyyo/doc`) read each validator's JSON Schema keywords, chosen by the type it
  sees: `NotEmpty` is `minLength: 1` on a text, `minItems: 1` on an array. A validator JSON Schema
  cannot express (words, lines, dates, classes, regular expressions with flags, values JSON cannot
  write) gives none.
- The format validators whose schema says less than they check (`IsUuid` with a version,
  `IsPhoneNumber`, `IsIsoTime`, `IsIban`, `IsCardNumber`) also give sample values for the
  documents' examples (`sample`), fitting their options: test IBANs, test card numbers, numbers
  kept for fiction. The others have a standard format (`uuid`, `ipv4`, `date`, `date-time`), from
  which the document makes a new value for every field.

- Texts: `src/assets/i18n/en.json` holds the message of every validator under `leyyo.rule.error`, by
  its name (`MinLength`), the key leyyo/core looks up for a broken rule (the leyyo `txt` rule).

## Canonical forms and format values

The format validators with a canonical form name the pipe that turns a value into it
(`canonical` of their definition): `IsIban` → `ToIban` (no spaces, upper case), `IsUuid` →
`ToUuid` (lower case), `IsPhoneNumber` → `ToPhoneNumber` (the separators taken out; a national
form without `+` still fails), `IsIsoDate` → `ToIsoDate` (a `Date` or a date-time as its date in
UTC; a date-time without an offset, `2026-11-17T23:30`, is read as UTC, never in the time zone of
the server, since the backend speaks UTC; rule-t219), and the core's `Email` → `ToEmail` (trimmed, the domain
in lower case).

Values of the branded format types of `@leyyo/rule-types` are made in code the same way, with an
object per format: `email`, `iban`, `phoneNumber`, `isoDate`, `uuid`.

```ts
import { iban } from '@leyyo/rule-validator';

const value = iban.parse(' tr33 0006 1005 1978 6457 8413 26 '); // 'TR330006100519786457841326'
iban.parse(text, { countries: ['TR'] }); // a ValidationError (422) when it does not pass
iban.of('TR330006100519786457841326'); // in tests and constants: a developer error when wrong
iban.is(value); // whether it already is one, in its canonical form
```

## Coming from `@leyyo/validator-mfu`

- `type/*` (`IsString`, `IsInteger`, ...) are gone: the field's type casts and checks.
  `IsNull` and `NotNull` too: the type says whether `null` and `undefined` are allowed.
- Options are values, not functions run at every call; two or more of them are an object:
  `Between({ min, max })`, `CharAt({ char, index })`, `InRange({ part, between })`.
- `IsInstanceOf` and `NotInstanceOf` take classes only, not names.
- Fixed while moving: `IsIn` and `NotIn` checked only empty values; `IsEven` let negative odd
  numbers pass; `MinItems` let an empty list pass; lines counted only `\r\n`; comparisons of
  values and limits of different kinds passed silently; `CharAt` took a negative index;
  months and quarters of `InRange` counted from 0; `Matches` with a `g` flag passed every other
  call.
