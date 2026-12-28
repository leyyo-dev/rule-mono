// The literals of the package get their FQNs here (the literal files hold only their lists):
// their texts are under these FQNs, and they are `literal` stereotypes.
import { defineLiteral } from '@leyyo/core';
import { HashAlgorithmItems } from '@leyyo/rule-types';
import { HashEncodingItems } from '@leyyo/rule-types';
import { MetricKindItems } from '@leyyo/rule-types';
import { PasswordClassItems } from '@leyyo/rule-types';
import { FQN } from './leyyo/namespace.ts';

defineLiteral(HashAlgorithmItems, FQN.of('HashAlgorithm'));
defineLiteral(HashEncodingItems, FQN.of('HashEncoding'));
defineLiteral(MetricKindItems, FQN.of('MetricKind'));
defineLiteral(PasswordClassItems, FQN.of('PasswordClass'));
