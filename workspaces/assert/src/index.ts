// The guard comes first: a second copy of the package fails before any of its code runs.
import './leyyo/guard.ts';

export { assert, type Assert } from './assert.ts';
export { AssertChain, type AssertMode, type AssertTypeOptions } from './chain.ts';
export { type AssertErrorHandler, type AssertFailure } from './failure.ts';
