import {
  catalog,
  checkRule,
  classOfNode,
  DeveloperError,
  formatPath,
  formatType,
  isDto,
  kindOf,
  parseInput,
  toNode,
  TypeMismatchError,
  ValidationError,
  type AnyClass,
  type ParseOptions,
  type TypeInput,
  type TypeNode,
  type UniversalDecorator,
} from '@leyyo/core';
import { assertFailures, failureOf, type AssertProblem } from './failure.ts';
import { AssertRules } from './rules.ts';

/** How a chain answers a failed step. */
export type AssertMode =
  | { readonly kind: 'throw' }
  | { readonly kind: 'dev'; readonly key: string }
  | { readonly kind: 'check' };

/** Options of a type step. */
export interface AssertTypeOptions {
  /** Validation groups of a DTO, as `parseInput` takes them. */
  readonly groups?: readonly string[];
}

/** What a chain and the chains of its items (`each`) share: whether a step failed, and how. */
interface ChainState {
  isFailed: boolean;
  readonly problems: AssertProblem[];
}

/** The path of a chain's value: `$` without a name, `$.limit` with one. */
function pathOf(name: string | undefined): string {
  return name === undefined ? '$' : formatPath([name]);
}

/** Whether a type has a DTO anywhere in it: its values come from JSON and are converted. */
function hasDto(node: TypeNode): boolean {
  switch (node.kind) {
    case 'ref': {
      const cls = classOfNode(node);
      return (cls !== undefined && isDto(cls)) || node.args.some(hasDto);
    }
    case 'array':
      return hasDto(node.item);
    case 'tuple':
    case 'union':
    case 'intersection':
      return node.items.some(hasDto);
    case 'literal':
      return false;
  }
}

/**
 * Runs `fn`; a type name whose module is not loaded yet but which a unit of the catalog holds is
 * a developer error that names the unit, so the caller loads it first.
 */
function withUnits<R>(fn: () => R): R {
  try {
    return fn();
  } catch (e) {
    if (e instanceof DeveloperError && e.code === 'leyyo.core.type.unknown') {
      const type = String(e.params['type']);
      const unit = catalog.unitOf(type)?.fqn;
      if (unit !== undefined) {
        throw new DeveloperError(
          'leyyo.rule.assert.unit-not-loaded',
          `The type ${type} is in the unit ${unit}, which is not loaded yet`,
          {
            type,
            unit,
            hint: 'A type of a unit exists once its module is loaded, and the unit is loaded on demand.',
            fix: `Load the unit before the assert: await catalog.resolve('${unit}');`,
          },
        );
      }
    }
    throw e;
  }
}

/**
 * A value under test: each step checks it at once and, in a throwing chain, throws on the first
 * failure; type steps narrow its type, `.value` gives it back.
 */
export class AssertChain<T = unknown> extends AssertRules {
  private _value: unknown;
  private _isSkipped = false;
  private readonly _name: string | undefined;
  private readonly _mode: AssertMode;
  private readonly _path: string;
  private readonly _state: ChainState;

  /** @internal */
  constructor(
    value: unknown,
    name: string | undefined,
    mode: AssertMode,
    path?: string,
    state?: ChainState,
  ) {
    super();
    this._value = value;
    this._name = name;
    this._mode = mode;
    this._path = path ?? pathOf(name);
    this._state = state ?? { isFailed: false, problems: [] };
  }

  /**
   * The value, typed by the type steps; for a DTO the parsed instance.
   * @throws {DeveloperError} `leyyo.rule.assert.failed-value` after a failed step of `assert.check`.
   */
  get value(): T {
    if (this._state.isFailed) {
      const path = this._path;
      throw new DeveloperError(
        'leyyo.rule.assert.failed-value',
        `.value of ${path} is read after a failed step of assert.check`,
        {
          path,
          hint: 'After a failed step of assert.check the value is not of the checked type, so .value gives nothing.',
          fix: "Read .value only when .ok is true: const limit = assert.check(input, 'limit').integer(); if (limit.ok) { use(limit.value); }",
        },
      );
    }
    return this._value as T;
  }

  /** Whether every step passed; what `assert.check` answers. */
  get ok(): boolean {
    return !this._state.isFailed;
  }

  /** Lets `undefined` pass: when the value is `undefined`, the steps after this one do nothing. */
  optional(): this {
    if (!this._state.isFailed && this._value === undefined) {
      this._isSkipped = true;
    }
    return this;
  }

  /**
   * The value is of `type`: any type expression `@Field` takes, a built-in (`integer`,
   * `List<text>`), a literal or enum by its FQN or unique short name, or a DTO by its FQN,
   * without importing it (`velo.OrderStatus`, `velo.Page<velo.OrderDto>`), or the
   * class itself. A type with a DTO runs the
   * whole input pipeline of leyyo/core (pipes, casts of JSON values, validators, nested DTOs) and
   * reports every problem; any other type is checked as it is, nothing converted (`'12'` is not
   * an `integer`).
   * @throws {DeveloperError} `leyyo.rule.assert.unit-not-loaded` for a type a unit of the catalog
   * holds that is not loaded yet; `await catalog.resolve(fqn)` loads it.
   */
  type<U>(type: TypeInput, options: AssertTypeOptions = {}): AssertChain<U> {
    if (this._isDone()) {
      return this as unknown as AssertChain<U>;
    }
    const node = withUnits(() => toNode(type));
    const isDtoType = withUnits(() => hasDto(node));
    const parseOptions: ParseOptions = {
      strict: !isDtoType,
      path: this._path,
      ...(options.groups === undefined ? {} : { groups: options.groups }),
    };
    try {
      this._value = withUnits(() => parseInput(this._value, node, parseOptions));
    } catch (e) {
      if (!(e instanceof ValidationError)) {
        throw e;
      }
      this._fail(e.items as AssertProblem[], formatType(node), isDtoType);
    }
    return this as unknown as AssertChain<U>;
  }

  /**
   * The value passes a validator: any decorator `defineValidator` made, with its options and
   * scope (`MinLength(3)`, `MinLength.items(3)`), also the application's own. An `undefined` or
   * `null` passes the validators that skip empty values, as on a DTO field; put a type step
   * first.
   * @throws {DeveloperError} `leyyo.core.rule.not-validator` for a pipe or any other value.
   */
  rule(decorator: UniversalDecorator): this {
    if (this._isDone()) {
      return this;
    }
    const violations = checkRule(decorator, this._value, { path: this._path });
    if (violations.length > 0) {
      this._fail(violations, undefined, false);
    }
    return this;
  }

  /** A text (`text` of leyyo/core). */
  text(): AssertChain<string> {
    return this.type<string>('leyyo.core.PlainText');
  }

  /** An integer. */
  integer(): AssertChain<number> {
    return this.type<number>('leyyo.core.Integer');
  }

  /** A finite number. */
  number(): AssertChain<number> {
    return this.type<number>('number');
  }

  /** `true` or `false`. */
  boolean(): AssertChain<boolean> {
    return this.type<boolean>('boolean');
  }

  /** A bigint. */
  bigint(): AssertChain<bigint> {
    return this.type<bigint>('bigint');
  }

  /** A valid `Date`. */
  date(): AssertChain<Date> {
    return this.type<Date>('date');
  }

  /** An array; of `item` when given (`array('leyyo.core.PlainText')`). */
  array<U = unknown>(item?: TypeInput): AssertChain<U[]> {
    return this.type<U[]>(item === undefined ? 'unknown[]' : `Array<${formatType(toNode(item))}>`);
  }

  /** A plain object. */
  object(): AssertChain<Record<string, unknown>> {
    return this.type<Record<string, unknown>>('object');
  }

  /** A function, a class included. */
  function(): AssertChain<(...args: never[]) => unknown> {
    return this._own('function', (v) => typeof v === 'function') as AssertChain<
      (...args: never[]) => unknown
    >;
  }

  /** A class: a function written with `class`. */
  class(): AssertChain<AnyClass> {
    return this._own(
      'class',
      (v) => typeof v === 'function' && /^class\b/.test(Function.prototype.toString.call(v)),
    ) as AssertChain<AnyClass>;
  }

  /**
   * Every item of an array or a set (or value of a map) passes `steps`, each with its own path
   * (`$.tags[1]`); the value must be one of them.
   */
  each(steps: (item: AssertChain) => unknown): this {
    if (this._isDone()) {
      return this;
    }
    const value = this._value;
    const entries: [string | number, unknown][] = Array.isArray(value)
      ? value.map((v, index) => [index, v])
      : value instanceof Set
        ? [...value].map((v, index) => [index, v])
        : value instanceof Map
          ? [...value].map(([k, v]) => [String(k), v])
          : [];
    if (!Array.isArray(value) && !(value instanceof Set) && !(value instanceof Map)) {
      return this._own('Array', () => false);
    }
    for (const [segment, item] of entries) {
      const itemPath = `${this._path}${formatPath([segment]).slice(1)}`;
      steps(new AssertChain(item, this._name, this._mode, itemPath, this._state));
    }
    return this;
  }

  /**
   * The value passes the steps of at least one of the branches (`oneOf((i) => i.integer(),
   * (i) => i.uuid())`); otherwise the problems of every branch are reported.
   */
  oneOf(...branches: readonly ((value: AssertChain) => unknown)[]): this {
    if (this._isDone()) {
      return this;
    }
    if (branches.length < 2) {
      const path = this._path;
      const count = branches.length;
      throw new DeveloperError(
        'leyyo.rule.assert.one-of-branches',
        `oneOf of ${path} needs two or more branches, not ${String(count)}`,
        {
          path,
          count,
          expected: 'two or more',
          hint: 'oneOf passes when one of its branches passes, so it needs at least two; one branch is a plain step.',
          fix: 'Give two or more branches, oneOf((i) => i.integer(), (i) => i.uuid()), or call the steps of a single branch directly.',
        },
      );
    }
    const problems: AssertProblem[] = [];
    for (const branch of branches) {
      const state: ChainState = { isFailed: false, problems };
      const probe = new AssertChain(this._value, this._name, { kind: 'check' }, this._path, state);
      branch(probe);
      if (!state.isFailed) {
        this._value = probe._value;
        return this;
      }
    }
    this._fail(problems, undefined, false);
    return this;
  }

  /** Whether the steps after a failure (in `check`) or after `optional()` do nothing. */
  private _isDone(): boolean {
    return this._state.isFailed || this._isSkipped;
  }

  /** A type step of this package: a test of its own, reported as a type mismatch. */
  private _own(expected: string, test: (value: unknown) => boolean): this {
    if (this._isDone() || test(this._value)) {
      return this;
    }
    this._fail(
      [new TypeMismatchError(this._path, expected, kindOf(this._value), this._value)],
      expected,
      false,
    );
    return this;
  }

  /** Answers a failed step as the mode says. */
  private _fail(
    problems: readonly AssertProblem[],
    type: string | undefined,
    isDto: boolean,
  ): void {
    const failure = failureOf(this._name, this._path, problems, type, isDto);
    switch (this._mode.kind) {
      case 'check':
        this._state.isFailed = true;
        this._state.problems.push(...problems);
        return;
      case 'dev':
        throw assertFailures.toDeveloperError(this._mode.key, problems, failure);
      case 'throw':
        throw assertFailures.toError(problems, failure);
    }
  }
}
