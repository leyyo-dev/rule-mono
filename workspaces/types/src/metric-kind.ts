// leyyo-define:literal
const ITEMS = ['counter', 'gauge', 'histogram', 'summary'] as const;
/** The kinds of a Prometheus metric, the option `kind` of `@IsMetricName`. */
export type MetricKind = (typeof ITEMS)[number];
/** The kinds of a Prometheus metric, the option `kind` of `@IsMetricName`. */
export const MetricKindItems: readonly [MetricKind, ...MetricKind[]] = ITEMS;
