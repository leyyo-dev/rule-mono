// @leyyo/core first: errors and the package guard come from it.
// The URL of this module lets leyyo/core find the package's assets (its texts in assets/i18n).
import { packageGuard } from '@leyyo/core';

packageGuard.register('@leyyo/rule-zod', import.meta.url);
