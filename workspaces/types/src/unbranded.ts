import type {
  format,
  formatOptions,
  inCookie,
  inHeader,
  ruleTag,
  secret,
  serverSet,
} from './symbols.ts';

/** The primitives a brand sits on. */
type Primitive = string | number | bigint | boolean | symbol | null | undefined;

/** The primitive under a branded value: `string` of `string & { [format]: ... }`. */
type BrandBase<T> = T extends string
  ? string
  : T extends number
    ? number
    : T extends bigint
      ? bigint
      : T extends boolean
        ? boolean
        : T extends symbol
          ? symbol
          : never;

/** The keys this package puts on a primitive: the brand of a format, its tags and its marks. */
type OwnKey =
  | typeof format
  | typeof formatOptions
  | typeof ruleTag
  | typeof serverSet
  | typeof secret
  | typeof inHeader
  | typeof inCookie;

/**
 * A class of the runtime by its global name, `never` where the runtime's types do not have it:
 * this package loads neither the Node.js nor the DOM types, so it never names `Blob` itself.
 */
type GlobalOf<N extends string> =
  typeof globalThis extends Record<N, { prototype: infer P }> ? P : never;

/** Values that are carried as they are: nothing in them is read field by field. */
type Opaque =
  | ((...args: never[]) => unknown)
  | Date
  | RegExp
  | Error
  | ArrayBuffer
  | ArrayBufferView
  | GlobalOf<'Blob'>
  | GlobalOf<'ReadableStream'>
  | Promise<unknown>
  | ReadonlyMap<unknown, unknown>
  | ReadonlySet<unknown>;

/**
 * `T` as a caller writes it, before anything checked it: every primitive in it with the brand of
 * a format ({@link Format} or {@link Constrained}: `Email`, `Uuid`, an own
 * `Format<'velo.IsTaxNumber'>`) is its plain primitive, through objects, arrays, tuples and
 * unions, optional and `readonly` kept. A value of `T` still fits, so a caller that holds an
 * `Email` passes it as it is.
 *
 * Only the brand of a format is taken off. A brand of the project (`type OrderId = string & {
 * readonly [orderId]: true }`) stays: it keeps two ids apart, so a plain `string` and a `UserId`
 * are still refused where an `OrderId` is expected. A value that has both (`Email & { readonly
 * [verified]: true }`) keeps both. Literal types, `Date`, binary values, streams, maps, sets and
 * functions stay as they are; so does an object type with a brand of its own, and a type
 * parameter that is not known yet (`Unbranded<T>` of a generic function takes no plain value).
 *
 * It is the input side of a call or a message that leaves the process: the brand of a format
 * says a value was checked, and the receiver checks what arrives anyway, so asking the sender
 * for it only asks for a cast. The output side keeps its brands: the receiver made those values.
 * @example
 * interface NewRental { bike: BikeId; rider: Email; hours: Integer<{ min: 1 }> }
 * const input: Unbranded<NewRental> = { bike, rider: 'ada@velo.example', hours: 2 };
 */
export type Unbranded<T> = 0 extends 1 & T ? T : T extends unknown ? UnbrandedOne<[T], T> : never;

/**
 * One member of a union: the checks read it in a tuple (`W`) and the answer is made of `T`, so no
 * check narrows what it answers; a branded primitive (`string & { ... }`) narrowed to an object
 * would be `never`.
 */
type UnbrandedOne<W extends [unknown], T> = W extends [Primitive]
  ? W extends [object]
    ? UnbrandedPrimitive<T>
    : T
  : W extends [Opaque]
    ? T
    : W extends [object]
      ? UnbrandedFields<T>
      : T;

/**
 * A branded primitive: its plain primitive when it has the brand of a format and no key but this
 * package's; itself otherwise, so a brand of the project is still asked for.
 */
type UnbrandedPrimitive<T> = typeof format extends keyof T
  ? [Exclude<keyof T, keyof BrandBase<T> | OwnKey>] extends [never]
    ? BrandBase<T>
    : T
  : T;

/** The fields of an object, the items of an array or a tuple, each without its format brands. */
type UnbrandedFields<T> = { [K in keyof T]: Unbranded<T[K]> };
