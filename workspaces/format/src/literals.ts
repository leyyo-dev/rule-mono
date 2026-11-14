// The literals of the package get their FQNs here (the literal files hold only their lists):
// their texts are under these FQNs, and they are `literal` stereotypes.
import { defineLiteral } from '@leyyo/core';
import { HashAlgorithmItems } from './hash-algorithm.ts';
import { HashEncodingItems } from './hash-encoding.ts';

defineLiteral(HashAlgorithmItems, 'leyyo.rule.HashAlgorithm');
defineLiteral(HashEncodingItems, 'leyyo.rule.HashEncoding');
