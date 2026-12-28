// Keys of the brands and tags. Declared only: they exist in the types, never at runtime, so the
// package ships no code for them and a value never carries them.

/** The key of a format's brand: the FQN of its validator. */
export declare const format: unique symbol;
/** The key of a format's options, read by the scanner of `leyyo extract`. */
export declare const formatOptions: unique symbol;
/** The key of a rule tag: the FQN of its validator or pipe and its options. */
export declare const ruleTag: unique symbol;
/** The key of the mark of a field the server sets (`ServerSet<T>`). */
export declare const serverSet: unique symbol;
/** The key of the mark of a secret field (`Secret<T>`). */
export declare const secret: unique symbol;
/** The key of the namespace marker of an interface (`leyyo.Namespace`). */
export declare const namespaceTag: unique symbol;
/** The key of the mark of an input field read from a request header (`InHeader<T>`). */
export declare const inHeader: unique symbol;
/** The key of the mark of an input field read from a request cookie (`InCookie<T>`). */
export declare const inCookie: unique symbol;
