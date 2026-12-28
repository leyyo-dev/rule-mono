/**
 * A union of object types told apart by a field (`docs/type-reflection.md` of leyyo/common-mono,
 * "Unions"): each key of `M` is the value of `K` that names its type. It expands to
 * `(Car & { type: 'cr' }) | (Truck & { type: 'tr' })`, so TypeScript narrows on the field; `leyyo
 * gen` reads the map from the type argument, for classes, interfaces and type aliases alike. The
 * same as `@Discriminator('type', { cr: Car, tr: Truck })` of `@leyyo/core` on a class field.
 * @example
 * interface Garage { vehicle: Discriminated<'type', { cr: Car; tr: Truck }> }
 */
export type Discriminated<K extends string, M extends Readonly<Record<string, object>>> = {
  [V in keyof M & string]: M[V] & Readonly<Record<K, V>>;
}[keyof M & string];

/**
 * A union of object types told apart by a key only each has: with `type` the value is a `Car`,
 * with `passengers` a `Bus`. It expands to `Car | Bus` and adds no field, since the keys are in the
 * members; `leyyo extract` reads the map, which overrides or writes out the keys it computes. The same
 * as `@DiscriminatorKeys({ type: Car, passengers: Bus })` of `@leyyo/core` on a class field.
 * @example
 * interface Garage { vehicle: DiscriminatedKeys<{ type: Car; passengers: Bus }> }
 */
export type DiscriminatedKeys<M extends Readonly<Record<string, object>>> = M[keyof M];
