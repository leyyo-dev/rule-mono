import type { secret, serverSet } from './symbols.ts';

/**
 * A field the server sets (`id`, `createdAt`): its input value is ignored, and it is read-only in
 * documents, so a create and a read DTO need no `Omit`. The mark is optional: a `T` fits it. The
 * same as `@ServerSet()` of `@leyyo/core` on a class field.
 * @example
 * interface Order { id: ServerSet<Uuid>; total: number }
 */
export type ServerSet<T> = T & { readonly [serverSet]?: true };

/**
 * A secret field: masked in logs and error params, never sent in answers. The mark is optional: a `T` fits it. The same as
 * `@Secret()` of `@leyyo/core` on a field.
 */
export type Secret<T> = T & { readonly [secret]?: true };
