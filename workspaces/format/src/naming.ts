import { defineValidator, isValidFqn } from '@leyyo/core';
import { byKind, checkCount, checkOneOf, failOption, samples } from '@leyyo/rule';
import {
  MetricKindItems,
  type DotPartsOptions,
  type MetricKind,
  type MetricNameOptions,
} from '@leyyo/rule-types';
import { FQN } from './leyyo/namespace.ts';

// The names of the platform's naming rules: topics, consumer groups, translation keys, Redis keys,
// metric names and FQNs. Each is a validator of its own, so a format type names it by its FQN.

/** A part of lowercase kebab-case, starting with a letter: `order-created`, `v2`. */
const KEBAB = '[a-z][a-z0-9]*(?:-[a-z0-9]+)*';
const KEBAB_PART = new RegExp(`^${KEBAB}$`);
/** A word of snake_case: `orders`, `created`, `total`. */
const SNAKE_NAME = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)+$/;
/** The version segment of a topic: `v2` and up; the first version has none. */
const TOPIC_VERSION = /^v(?:[2-9]|[1-9][0-9]+)$/;
const TOPIC_VERSION_PATTERN = 'v(?:[2-9]|[1-9][0-9]+)';
/** The longest topic name Kafka takes. */
const MAX_TOPIC_LENGTH = 249;
/** The series a histogram or a summary client adds to its name. */
const SERIES_SUFFIXES = ['_bucket', '_count', '_sum'];

/** Whether `value` is a text of `min` to `max` kebab-case parts joined by `.`. */
function hasKebabParts(value: unknown, min: number, max = Number.POSITIVE_INFINITY): boolean {
  if (typeof value !== 'string') {
    return false;
  }
  const parts = value.split('.');
  return parts.length >= min && parts.length <= max && parts.every((p) => KEBAB_PART.test(p));
}

/** The JSON Schema pattern of `min` to `max` kebab-case parts joined by `.`. */
function dotPattern(min: number, max?: number): string {
  const rest = `{${String(min - 1)},${max === undefined ? '' : String(max - 1)}}`;
  return `^${KEBAB}(?:\\.${KEBAB})${rest}$`;
}

/** Whether a metric name fits its kind. */
function fitsKind(name: string, kind: MetricKind | undefined): boolean {
  if (kind === undefined) {
    return true;
  }
  if (kind === 'counter') {
    return name.endsWith('_total');
  }
  if (name.endsWith('_total')) {
    return false;
  }
  return kind === 'gauge' || !SERIES_SUFFIXES.some((s) => name.endsWith(s));
}

/** The JSON Schema pattern of a metric name of `kind`. */
function metricPattern(kind: MetricKind | undefined): string {
  const base = '[a-z][a-z0-9]*(?:_[a-z0-9]+)+$';
  switch (kind) {
    case undefined:
      return `^${base}`;
    case 'counter':
      return `^(?=.*_total$)${base}`;
    case 'gauge':
      return `^(?!.*_total$)${base}`;
    case 'histogram':
    case 'summary':
      return `^(?!.*_(?:total|bucket|count|sum)$)${base}`;
  }
}

/**
 * Lowercase kebab-case parts joined by `.`: `orders.order-created`, `sales-ui.order.status`;
 * `min` to `max` of them (any number from 1 by default). The base of `@IsKafkaTopic`,
 * `@IsConsumerGroup` and `@IsI18nKey`, which name the platform's own forms.
 */
export const IsDotParts = defineValidator<DotPartsOptions | undefined>({
  fqn: FQN.of('IsDotParts'),
  primitive: 'string',
  validate: (options) => {
    const rule = 'leyyo.rule.IsDotParts';
    for (const name of ['min', 'max'] as const) {
      const count = options?.[name];
      if (count !== undefined) {
        checkCount(rule, count, name);
        if (count < 1) {
          failOption(rule, name, 'an integer, 1 or more');
        }
      }
    }
    if ((options?.min ?? 1) > (options?.max ?? Number.POSITIVE_INFINITY)) {
      failOption(rule, 'min', 'not above max');
    }
  },
  message: 'Must be {{min}} to {{max}} kebab-case parts joined by dots',
  properties: {
    ...byKind({
      string: (options: DotPartsOptions | undefined) => ({
        pattern: dotPattern(options?.min ?? 1, options?.max),
      }),
    }),
    ...samples({
      string: (options: DotPartsOptions | undefined) =>
        ['orders', 'orders.order-created', 'sales-ui.order.status', 'a.b.c.d.e'].filter((s) =>
          hasKebabParts(s, options?.min ?? 1, options?.max),
        ),
    }),
  },
  check: (value, options) =>
    hasKebabParts(value, options?.min ?? 1, options?.max)
      ? undefined
      : { min: options?.min ?? 1, max: options?.max ?? '∞' },
});

/**
 * A Kafka event or command topic: `<domain>.<event-name>` in kebab-case (`orders.order-created`,
 * `notifications.send-email`), with an optional version segment from `v2` for a breaking change
 * (`orders.order-created.v2`), at most 249 characters. Never a dead letter topic (`.dlq`): only
 * the broker library names those.
 */
export const IsKafkaTopic = defineValidator({
  fqn: FQN.of('IsKafkaTopic'),
  primitive: 'string',
  message: 'Must be a Kafka topic',
  properties: {
    ...byKind({
      string: () => ({
        pattern: `^(?!.*\\.dlq$)${KEBAB}\\.${KEBAB}(?:\\.${TOPIC_VERSION_PATTERN})?$`,
        maxLength: MAX_TOPIC_LENGTH,
      }),
    }),
    ...samples({ string: () => ['orders.order-created', 'payments.refund-requested'] }),
  },
  check: (value) => {
    if (typeof value !== 'string' || value.length > MAX_TOPIC_LENGTH) {
      return {};
    }
    const parts = value.split('.');
    const version = parts.length === 3 ? parts[2] : undefined;
    const fits =
      (parts.length === 2 || (version !== undefined && TOPIC_VERSION.test(version))) &&
      hasKebabParts(parts.slice(0, 2).join('.'), 2, 2) &&
      parts[parts.length - 1] !== 'dlq';
    return fits ? undefined : {};
  },
});

/**
 * A Kafka consumer group: `<service-name>.<purpose>` in kebab-case
 * (`billing-service.invoice-generator`). The group of a broadcast consumer
 * (`<service-name>.<purpose>.<instance>`) is built by the broker library from the pod's name and
 * never given, so it fails here.
 */
export const IsConsumerGroup = defineValidator({
  fqn: FQN.of('IsConsumerGroup'),
  primitive: 'string',
  message: 'Must be a consumer group',
  properties: {
    ...byKind({ string: () => ({ pattern: dotPattern(2, 2) }) }),
    ...samples({
      string: () => ['billing-service.invoice-generator', 'order-service.stock-reserver'],
    }),
  },
  check: (value) => (hasKebabParts(value, 2, 2) ? undefined : {}),
});

/**
 * A translation key: three or more kebab-case parts joined by `.`, the namespace, the entity and
 * the text (`sales-ui.order.status`, `sm.common-ng.list.empty`).
 */
export const IsI18nKey = defineValidator({
  fqn: FQN.of('IsI18nKey'),
  primitive: 'string',
  message: 'Must be a translation key',
  properties: {
    ...byKind({ string: () => ({ pattern: dotPattern(3) }) }),
    ...samples({ string: () => ['sales-ui.order.status', 'sm.common-ng.list.empty'] }),
  },
  check: (value) => (hasKebabParts(value, 3) ? undefined : {}),
});

/**
 * A Redis key: three or more parts joined by `:`, `<service>:<entity>:<id>`
 * (`user-service:session:42`). Every part but the last is kebab-case; the last one is free text
 * without spaces (`user-service:session:3f2a9C`).
 */
export const IsRedisKey = defineValidator({
  fqn: FQN.of('IsRedisKey'),
  primitive: 'string',
  message: 'Must be a Redis key',
  properties: {
    ...byKind({ string: () => ({ pattern: `^${KEBAB}(?::${KEBAB})+:[^\\s:]+$` }) }),
    ...samples({ string: () => ['user-service:session:42', 'order-service:order:A1-b2'] }),
  },
  check: (value) => {
    if (typeof value !== 'string') {
      return {};
    }
    const parts = value.split(':');
    const last = parts.pop() ?? '';
    return parts.length >= 2 && parts.every((p) => KEBAB_PART.test(p)) && /^\S+$/.test(last)
      ? undefined
      : {};
  },
});

/**
 * A Prometheus metric name: two or more snake_case words, `<area>_<name>_<unit>`
 * (`orders_created_total`, `http_request_duration_seconds`). With `kind`, a `counter` ends with
 * `_total` and the other kinds never do; a `histogram` or a `summary` never ends with `_bucket`,
 * `_count` or `_sum`, the series its client adds. Whether the unit is a base unit (`_seconds`, not
 * `_ms`) is not checked.
 */
export const IsMetricName = defineValidator<MetricNameOptions | undefined>({
  fqn: FQN.of('IsMetricName'),
  primitive: 'string',
  validate: (options) => {
    checkOneOf('leyyo.rule.IsMetricName', options?.kind, 'kind', MetricKindItems);
  },
  message: 'Must be a metric name',
  properties: {
    ...byKind({
      string: (options: MetricNameOptions | undefined) => ({
        pattern: metricPattern(options?.kind),
      }),
    }),
    ...samples({
      string: (options: MetricNameOptions | undefined) =>
        ['orders_created_total', 'http_request_duration_seconds', 'queue_size_bytes'].filter((n) =>
          fitsKind(n, options?.kind),
        ),
    }),
  },
  check: (value, options) =>
    typeof value === 'string' && SNAKE_NAME.test(value) && fitsKind(value, options?.kind)
      ? undefined
      : {},
});

/**
 * A fully qualified name as the core takes it (`velo.sales.Order`, `leyyo.rule.IsFqn`):
 * dot-separated segments of letters, digits, `_`, `$` and `-`, none starting with a digit or `-`.
 * The check is `isValidFqn` of `@leyyo/core`, so both always agree.
 */
export const IsFqn = defineValidator({
  fqn: FQN.of('IsFqn'),
  primitive: 'string',
  message: 'Must be a fully qualified name',
  properties: samples({ string: () => ['velo.sales.Order', 'leyyo.rule.IsFqn'] }),
  check: (value) => (typeof value === 'string' && isValidFqn(value) ? undefined : {}),
});

export type { DotPartsOptions, MetricNameOptions } from '@leyyo/rule-types';
