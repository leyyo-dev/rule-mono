import { defineValidator } from '@leyyo/core';
import { $leyyoByKind as byKind, $leyyoSamples as samples } from '@leyyo/rule-validator';
import validator from 'validator';
import { checkFlag } from './options.ts';
import { onText } from './text-test.ts';

/** Options of `@IsRgbColor`. */
export interface RgbColorOptions {
  /** Whether percentages pass too (`rgb(10%,20%,30%)`); `true` by default. */
  readonly percent?: boolean;
  /** Whether spaces may follow the commas (`rgb(1, 2, 3)`); `false` by default. */
  readonly spaces?: boolean;
}

const hexColor = onText((t) => validator.isHexColor(t));

/** A color in CSS hexadecimal form, with or without `#`: `#fff`, `#ffff`, `#a1b2c3`, `#a1b2c3d4`. */
export const IsHexColor = defineValidator({
  fqn: 'leyyo.rule.IsHexColor',
  message: 'Must be a hexadecimal color',
  properties: {
    ...byKind({
      string: () => ({
        pattern: '^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$',
      }),
    }),
    ...samples({ string: () => ['#1e88e5', '#43a047'] }),
  },
  check: (value) => (hexColor(value) ? undefined : {}),
});

/** A color in CSS `rgb(...)` or `rgba(...)` form: `rgb(255,0,0)`, `rgba(255,0,0,0.5)`. */
export const IsRgbColor = defineValidator<RgbColorOptions | undefined>({
  fqn: 'leyyo.rule.IsRgbColor',
  validate: (options) => {
    checkFlag('leyyo.rule.IsRgbColor', options?.percent, 'percent');
    checkFlag('leyyo.rule.IsRgbColor', options?.spaces, 'spaces');
  },
  message: 'Must be an RGB color',
  properties: samples({ string: () => ['rgb(30,136,229)', 'rgba(67,160,71,0.5)'] }),
  check: (value, options) =>
    typeof value === 'string' &&
    validator.isRgbColor(value, {
      includePercentValues: options?.percent ?? true,
      allowSpaces: options?.spaces ?? false,
    })
      ? undefined
      : {},
});
