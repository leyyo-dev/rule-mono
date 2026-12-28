// @leyyo/core first: errors and the package guard come from it.
import { packageGuard } from '@leyyo/core';

packageGuard.register('@leyyo/rule-standard', import.meta.url);
