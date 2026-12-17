import type { inCookie, inHeader, secret, serverSet } from './symbols.ts';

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

/**
 * An input field read from a request header: the header `Name`, else the field's own name (both
 * case-insensitive). The same as `@Header('Name')` of `@leyyo/common-http` on a class field; an
 * interface input takes its other fields from the path, the query or the body. The mark is
 * optional: a `T` fits it.
 * @example
 * interface ListOrders { status?: string; tenant: InHeader<string, 'Tenant-Id'> }
 */
export type InHeader<T, Name extends string = never> = T & { readonly [inHeader]?: Name };

/**
 * An input field read from a request cookie: the cookie `Name`, else the field's own name (cookie
 * names are case-sensitive). The same as `@Cookie('name')` of `@leyyo/common-http` on a class
 * field. The mark is optional: a `T` fits it.
 * @example
 * interface Cart { cartId: InCookie<string, 'cart'> }
 */
export type InCookie<T, Name extends string = never> = T & { readonly [inCookie]?: Name };
