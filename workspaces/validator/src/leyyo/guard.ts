// @leyyo/core first: it loads the Symbol.metadata polyfill the decorators of the package need.
// The URL of this module lets leyyo/core find the package's assets (its texts in assets/i18n).
import { packageGuard } from '@leyyo/core';

packageGuard.register('@leyyo/rule-validator', import.meta.url);
