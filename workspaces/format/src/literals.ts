// The literals of the package get their FQNs here (the literal files hold only their lists):
// their texts are under these FQNs, and they are `literal` stereotypes.
import { defineLiteral } from '@leyyo/core';
import { HashAlgorithmItems } from '@leyyo/rule-types';
import { HashEncodingItems } from '@leyyo/rule-types';
import { MetricKindItems } from '@leyyo/rule-types';
import { PasswordClassItems } from '@leyyo/rule-types';

defineLiteral(HashAlgorithmItems, 'leyyo.rule.HashAlgorithm');
defineLiteral(HashEncodingItems, 'leyyo.rule.HashEncoding');
defineLiteral(MetricKindItems, 'leyyo.rule.MetricKind');
defineLiteral(PasswordClassItems, 'leyyo.rule.PasswordClass');
