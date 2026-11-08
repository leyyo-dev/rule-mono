import { packageGuard } from '@leyyo/core';

// Imported first by index.ts: a second copy fails before it defines its rules again; the URL
// finds the texts of its error in `assets`.
packageGuard.register('@leyyo/rule-sanitize', import.meta.url);
