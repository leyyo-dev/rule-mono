// @leyyo/core first: it loads the Symbol.metadata polyfill the decorators of the rules need.
import { packageGuard } from '@leyyo/core';

packageGuard.register('@leyyo/rule-assert');

export { assert, type Assert } from './assert.ts';
export { AssertChain, type AssertMode, type AssertTypeOptions } from './chain.ts';
export { type AssertErrorHandler, type AssertFailure } from './failure.ts';
