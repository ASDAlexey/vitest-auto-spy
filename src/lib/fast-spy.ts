/**
 * The library's own mock function — the spy every double is built from, in place of the runner's.
 *
 * `vi.fn()` assigns some twenty-five closures as own properties of every mock it creates, allocates
 * six arrays of call state up front and registers the mock in a module-level strong `Set`. Measured
 * on Node 24, that is ~1.23 µs per method, paid by every method a double materialises — and a spec
 * that touches three methods of a forty-method service used to pay it three times for the methods it
 * uses and nothing for the rest, which is the only reason the bill was ever bearable.
 *
 * This spy puts the whole `Mock` surface on **one shared prototype**, allocates its call state on
 * the first call rather than at creation, and keeps nothing in a global set. Creating one and
 * calling it once measures ~0.11 µs against the runner's ~1.23 µs, dispatch alone is ~2.6× cheaper,
 * and a materialised method that is never called owns no arrays at all.
 *
 * It is a drop-in for the runner's mock where it counts — `vi.isMockFunction`, every `expect`
 * matcher (`toHaveBeenCalledWith`, `toHaveReturned`, `toHaveResolved`, …) and the whole
 * `mockReturnValue` / `mockResolvedValue` / `mockImplementation` family read `_isMockFunction`,
 * `mock.*` and `getMockName()`, all of which this implements with the same semantics.
 */
import { DISPOSE } from './dispose-symbol';
import * as DOCS_LINKS from './docs-links';
import { type FastMockState, FastMockStateBase, type RecordedResult } from './fast-mock-state';
import { withDocs } from './message-link';
import { type Helpers, setSharedHelperSink } from './spy-decoration';
import { hooksOf } from './spy-mark';
import { FAST_SPY_BRAND, isFastSpy, isThenable } from './spy-probe';
import type { Func } from './types';

export type { FastMockResult, FastMockSettledResult, FastMockState } from './fast-mock-state';

/**
 * How `vi.clearAllMocks()` reaches a spy that is in no registry.
 *
 * The runner's own mocks are cleared by walking a module-level `Set` that holds every one of them
 * for the life of the worker — which is why this library already ships a pruner for it. A fast spy
 * is in no such set, so a sweep cannot walk to it; instead a sweep bumps a counter here, and each
 * spy compares its own stamp against it before it records or reports anything. Clearing every spy
 * in the run is therefore one integer increment, it holds nothing alive, and a spy that is never
 * touched again never pays for it.
 *
 * The two sweeps differ — `mockReset` also puts the creation-time implementation back — so the
 * counter remembers where the last reset sweep was, and one stamp per spy answers both questions.
 */
let sweepEpoch = 0;
let lastResetSweep = 0;

/** `vi.clearAllMocks()` for every fast spy — see {@link sweepEpoch}. */
export function clearAllFastSpies(): void {
  sweepEpoch += 1;
}

/** `vi.resetAllMocks()` for every fast spy: clears the calls and reinstates the creation-time implementation. */
export function resetAllFastSpies(): void {
  sweepEpoch += 1;
  lastResetSweep = sweepEpoch;
}

/** The mutable configuration behind one spy — what it returns and what it is called. */
interface FastSpyConfig {
  implementation: Func | undefined;
  /** Absent until the first `Once` member: most spies never queue one, and an empty array each was 32 B. */
  onceImplementations: Func[] | undefined;
  name: string;
  /** What `mockReset` puts back — the implementation the spy was created with, as `vi.fn(impl)` restores its own. */
  readonly original: Func | undefined;
  /** The creation-time name, which a reset puts back over any `mockName()`, as `vi.spyOn` does. */
  readonly originalName: string;
  /** The sweep this spy has already answered — see {@link sweepEpoch}. */
  seen: number;
}

/** The internal fields a fast spy carries, kept under symbols so they never collide with a member name. */
const CONFIG = Symbol('vitest-auto-spy.fastSpy.config');
const STATE = Symbol('vitest-auto-spy.fastSpy.state');

/**
 * A callable this module created — the runner's `Mock` surface, declared here rather than imported.
 *
 * Declaring it is what keeps this module free of any runner import, which is the whole point of
 * having it: the same spy backs the Vitest, Bun and `node:test` entries. The two symbol fields are
 * internal — the symbols are module-private, so nothing outside can reach them.
 */
export interface FastSpy extends Func {
  readonly _isMockFunction: true;
  readonly mock: FastMockState;
  getMockImplementation(): Func | undefined;
  mockImplementation(implementation: Func): FastSpy;
  mockImplementationOnce(implementation: Func): FastSpy;
  withImplementation<Result>(implementation: Func, callback: () => Result): Result extends Promise<unknown> ? Promise<FastSpy> : FastSpy;
  mockReturnThis(): FastSpy;
  mockReturnValue(value: unknown): FastSpy;
  mockReturnValueOnce(value: unknown): FastSpy;
  mockThrow(value: unknown): FastSpy;
  mockThrowOnce(value: unknown): FastSpy;
  mockResolvedValue(value: unknown): FastSpy;
  mockResolvedValueOnce(value: unknown): FastSpy;
  mockRejectedValue(value: unknown): FastSpy;
  mockRejectedValueOnce(value: unknown): FastSpy;
  mockClear(): FastSpy;
  mockReset(): FastSpy;
  mockRestore(): void;
  mockName(name: string): FastSpy;
  getMockName(): string;
  /** `using spy = …` disposes it the way the runner's mock does — a full reset. */
  [DISPOSE](): void;
  [CONFIG]: FastSpyConfig;
  [STATE]: FastMockStateImpl | undefined;
}

/**
 * The call counter, shared by every fast spy so `mock.invocationCallOrder` orders one against
 * another — the scale `toHaveBeenCalledBefore` compares on.
 */
let invocationCallCounter = 1;

class FastMockStateImpl extends FastMockStateBase {
  readonly #owner: FastSpy;

  constructor(owner: FastSpy) {
    super();
    this.#owner = owner;
  }

  protected sync(): void {
    syncEpochs(this.#owner);
  }
}

/**
 * Bring a spy up to date with the sweeps that happened since it was last touched.
 *
 * Called at the top of every call and of every read — which is what makes a sweep O(1): the work it
 * describes is done here, per spy, and only for a spy something still uses.
 */
function syncEpochs(spy: FastSpy): void {
  const config = spy[CONFIG];

  if (config.seen === sweepEpoch) {
    return;
  }

  const resetSince = lastResetSweep > config.seen;

  config.seen = sweepEpoch;

  if (resetSince) {
    reinstateOriginal(spy, config);
  }

  spy[STATE]?.empty();
}

/**
 * The spy's configuration, brought up to date with the sweeps first.
 *
 * Every mutator goes through this rather than reading {@link CONFIG} directly: a sweep is only
 * *described* when it happens, so a `mockReturnValue` applied after one and read before the spy is
 * next called would otherwise be undone by the sweep it never answered.
 */
function configOf(spy: FastSpy): FastSpyConfig {
  syncEpochs(spy);

  return spy[CONFIG];
}

/** The spy's call state, created on demand — an untouched method owns no arrays at all. */
function stateOf(spy: FastSpy): FastMockStateImpl {
  const existing = spy[STATE];

  if (existing) {
    return existing;
  }

  const created = new FastMockStateImpl(spy);
  spy[STATE] = created;

  return created;
}

/**
 * The shorthand configurators cannot answer a construction — Vitest refuses the same way. The
 * message names the mock and the two configurations that can.
 */
function throwConstructorError(shorthand: string, spy: FastSpy): never {
  throw new TypeError(
    withDocs(
      `[vitest-auto-spy] ${spy.getMockName()} was called with \`new\`, and \`${shorthand}\` cannot answer a construction. ` +
        'Configure it with `mockImplementation` and a `class`, or build the double with `mockConstructor(() => instance)`.',
      DOCS_LINKS.mockConstructor,
    ),
  );
}

/** `this` as the spy the shared prototype methods were called on. */
function self(value: unknown): FastSpy {
  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- every prototype method here is reached through a fast spy; the cast is the price of sharing one function across all of them.
  return value as FastSpy;
}

/**
 * The whole `Mock` surface, shared by every spy.
 *
 * Its own prototype is `Function.prototype`, so a fast spy keeps `call` / `apply` / `bind` and reads
 * as an ordinary function everywhere — including `typeof`, which is what `isMockFunction` checks
 * first.
 */
const FAST_SPY_PROTOTYPE: Record<PropertyKey, unknown> = Object.create(Function.prototype);

/** Attach one shared method to a prototype, non-enumerable so a spread or `Object.keys` stays one key wide. */
function defineMember(prototype: object, key: PropertyKey, value: unknown): void {
  Object.defineProperty(prototype, key, { value, writable: true, configurable: true, enumerable: false });
}

/** {@link defineMember} against this module's own prototype, which is what all but one caller wants. */
function definePrototypeMember(key: PropertyKey, value: unknown): void {
  defineMember(FAST_SPY_PROTOTYPE, key, value);
}

definePrototypeMember(FAST_SPY_BRAND, true);
definePrototypeMember('_isMockFunction', true);

/**
 * Where the record of "which bundle owns which key on this prototype" lives: on the prototype.
 *
 * Not in this module's scope, and that is the whole correctness argument. The package is routinely
 * loaded as more than one copy — `dist/index.js` and `dist/angular.js` are each built unsplit, so
 * each carries its own copy of this module and its own `FAST_SPY_PROTOTYPE`, while the mock adapter
 * every spy is built through is pinned to the single `dist/shared-state.js`. So a spy reaches the
 * `attachHelpers` — and the sink — of a copy that does not own the prototype it inherits from, and
 * anything a copy remembers privately is blind to what the others have already written there. 5.4.0
 * remembered only "this bundle has been shared", against no prototype at all, and wrote it onto its
 * own prototype: every spy in an Angular consumer lost `calledWith`, `mustBeCalledWith` and
 * `resolveWith`, while the observable bundle survived because the copy that recorded it did happen
 * to own the prototype. Remembering it per prototype but still per copy only moves the blindness —
 * two copies then both believe they own the prototype and the second overwrites the first, which
 * trades a missing helper for one that rejects the spy it was called on. The prototype is the one
 * object every copy holds, so the record goes on it, under a `Symbol.for` they all resolve alike.
 */
const SHARED_HELPERS = Symbol.for('vitest-auto-spy.sharedHelpers');

/**
 * The prototype's key-to-bundle record, created on first use.
 *
 * `undefined` when the property is there but is not a record this understands — a prototype
 * something else has written to is left alone, and the bundle is copied onto the spy instead.
 */
function ownersOf(prototype: object): Map<string, Helpers> | undefined {
  if (Object.hasOwn(prototype, SHARED_HELPERS)) {
    const existing: unknown = Reflect.get(prototype, SHARED_HELPERS);

    return existing instanceof Map ? existing : undefined;
  }

  const created = new Map<string, Helpers>();

  defineMember(prototype, SHARED_HELPERS, created);

  return created;
}

/**
 * The prototype a bundle may be shared on, or `undefined` when the target has none of ours.
 *
 * The brand has to be the prototype's **own** property. {@link isFastSpy} reads it through the
 * chain, and a spy something re-parented would otherwise have a bundle written onto an object this
 * module hands to nobody — where the write is both invisible to every spy and visible to whatever
 * else inherits from it.
 */
function shareablePrototypeOf(target: object): object | undefined {
  if (!isFastSpy(target)) {
    return undefined;
  }

  const prototype: unknown = Object.getPrototypeOf(target);

  if (typeof prototype !== 'object' || prototype === null || !Object.hasOwn(prototype, FAST_SPY_BRAND)) {
    return undefined;
  }

  return prototype;
}

/**
 * Put a bundle of helper methods on the prototype `target` inherits from, once per prototype.
 *
 * The alternative is `Object.assign` per spy, which is what a runner-backed mock still gets: it has
 * no prototype of ours to share. Six own property slots on every materialised method spy is not a
 * closure each — the functions were already shared — but it is six slots, and a wide double in a
 * large suite has thousands of them.
 *
 * Answers `false` where the bundle cannot be shared safely, and the caller then copies it onto the
 * spy. Two copies of the package have two `SPY_HELPERS` objects whose `calledWith` reads the spy
 * through that copy's own internals class, so a helper of the wrong copy throws at a perfectly
 * attached call: the first bundle to claim a key keeps it and every later one is refused, which is
 * exactly what every spy had before the bundles were shared at all.
 */
function shareFastSpyHelpers(target: object, helpers: Helpers): boolean {
  const prototype = shareablePrototypeOf(target);

  if (prototype === undefined) {
    return false;
  }

  const keys = Object.keys(helpers);
  const firstKey = keys[0];

  if (firstKey === undefined) {
    return true;
  }

  const owners = ownersOf(prototype);

  if (owners === undefined) {
    return false;
  }

  // A bundle is installed all-or-nothing, so the first key answers for the whole of it — which keeps
  // the path every spy after the first takes at one map lookup.
  const owner = owners.get(firstKey);

  if (owner === helpers) {
    return true;
  }

  if (owner !== undefined) {
    return false;
  }

  for (const key of keys) {
    if (owners.has(key)) {
      return false;
    }
  }

  for (const key of keys) {
    owners.set(key, helpers);
    defineMember(prototype, key, helpers[key]);
  }

  return true;
}

// Registered rather than imported: `spy-decoration` is reached from every entry, and this module is
// not — see the note on `setSharedHelperSink`.
setSharedHelperSink(shareFastSpyHelpers);

Object.defineProperty(FAST_SPY_PROTOTYPE, 'mock', {
  get(this: unknown): FastMockState {
    const spy = self(this);
    syncEpochs(spy);

    return stateOf(spy);
  },
  configurable: true,
  enumerable: true,
});

/**
 * The spy whose implementation `getMockImplementation()` last handed out, until the next microtask.
 *
 * Reading the implementation and installing a new one in the same synchronous step is how a wrapper
 * delegates — `vi.when` in Vitest 5 does exactly that, answering its own rows and passing every
 * other call to what it read. A wrapper like that does not take the decision away from the spy.
 */
let handedOutBy: FastSpy | undefined;
let handedOutImplementation: Func | undefined;

function forgetHandOut(): void {
  handedOutBy = undefined;
  handedOutImplementation = undefined;
}

definePrototypeMember('getMockImplementation', function getMockImplementation(this: unknown): Func | undefined {
  const spy = self(this);
  const config = configOf(spy);
  const implementation = config.onceImplementations?.[0] ?? config.implementation;

  if (handedOutBy === undefined) {
    queueMicrotask(forgetHandOut);
  }

  handedOutBy = spy;
  handedOutImplementation = implementation;

  return implementation;
});

/** Whether `implementation` arrives right after the spy handed out the one it replaces — see {@link handedOutBy}. */
function delegatesToCurrent(spy: FastSpy, config: FastSpyConfig): boolean {
  const delegates = handedOutBy === spy && handedOutImplementation === config.implementation;

  forgetHandOut();

  return delegates;
}

/**
 * Every member that installs a whole implementation goes through here, so the double behind the spy
 * is told once rather than in six places.
 *
 * What it is told about is a replacement that decides the spy's answer on its own: a `calledWith`
 * chain on the same method then matches nothing, and a chain configured afterwards never runs at
 * all. The `Once` members are deliberately not here — their queue drains back onto whatever was
 * installed, so they suspend the dispatch rather than take it away.
 */
function replaceImplementation(spy: FastSpy, implementation: Func, via: string, delegating = false): void {
  const config = configOf(spy);

  if (!delegating) {
    hooksOf(spy)?.implementationReplaced?.(implementation, via);
  }

  config.implementation = implementation;
}

definePrototypeMember('mockImplementation', function mockImplementation(this: unknown, implementation: Func): unknown {
  const spy = self(this);

  replaceImplementation(spy, implementation, 'mockImplementation', delegatesToCurrent(spy, configOf(spy)));

  return this;
});

definePrototypeMember('mockImplementationOnce', function mockImplementationOnce(this: unknown, implementation: Func): unknown {
  (configOf(self(this)).onceImplementations ??= []).push(implementation);

  return this;
});

definePrototypeMember(
  'withImplementation',
  function withImplementation(this: unknown, implementation: Func, callback: () => unknown): unknown {
    const spy = self(this);
    const config = configOf(spy);
    const previousImplementation = config.implementation;
    const previousOnce = config.onceImplementations;
    const hooks = hooksOf(spy);
    const previousReplacedBy = hooks?.replacedBy;

    // Not a report on the way out: what comes back is what was there, already reported or not.
    const restore = (): void => {
      config.implementation = previousImplementation;
      config.onceImplementations = previousOnce;

      if (hooks) {
        hooks.replacedBy = previousReplacedBy;
      }
    };

    try {
      replaceImplementation(spy, implementation, 'withImplementation');
    } catch (error) {
      restore();

      throw error;
    }

    config.onceImplementations = undefined;

    const returned = callback();

    if (isThenable(returned)) {
      return returned.then(() => {
        restore();

        return spy;
      });
    }

    restore();

    return spy;
  },
);

definePrototypeMember('mockReturnThis', function mockReturnThis(this: unknown): unknown {
  replaceImplementation(
    self(this),
    function returnThis(this: unknown): unknown {
      return this;
    },
    'mockReturnThis',
  );

  return this;
});

definePrototypeMember('mockReturnValue', function mockReturnValue(this: unknown, value: unknown): unknown {
  const spy = self(this);

  replaceImplementation(
    spy,
    function returnValue(this: unknown): unknown {
      if (new.target) {
        throwConstructorError('mockReturnValue', spy);
      }

      return value;
    },
    'mockReturnValue',
  );

  return this;
});

definePrototypeMember('mockReturnValueOnce', function mockReturnValueOnce(this: unknown, value: unknown): unknown {
  const spy = self(this);

  (configOf(spy).onceImplementations ??= []).push(function returnValueOnce(this: unknown): unknown {
    if (new.target) {
      throwConstructorError('mockReturnValueOnce', spy);
    }

    return value;
  });

  return this;
});

definePrototypeMember('mockThrow', function mockThrow(this: unknown, value: unknown): unknown {
  replaceImplementation(
    self(this),
    function throwValue(): never {
      throw value;
    },
    'mockThrow',
  );

  return this;
});

definePrototypeMember('mockThrowOnce', function mockThrowOnce(this: unknown, value: unknown): unknown {
  (configOf(self(this)).onceImplementations ??= []).push(function throwValueOnce(): never {
    throw value;
  });

  return this;
});

definePrototypeMember('mockResolvedValue', function mockResolvedValue(this: unknown, value: unknown): unknown {
  const spy = self(this);

  replaceImplementation(
    spy,
    function resolvedValue(this: unknown): unknown {
      if (new.target) {
        throwConstructorError('mockResolvedValue', spy);
      }

      return Promise.resolve(value);
    },
    'mockResolvedValue',
  );

  return this;
});

definePrototypeMember('mockResolvedValueOnce', function mockResolvedValueOnce(this: unknown, value: unknown): unknown {
  const spy = self(this);

  (configOf(spy).onceImplementations ??= []).push(function resolvedValueOnce(this: unknown): unknown {
    if (new.target) {
      throwConstructorError('mockResolvedValueOnce', spy);
    }

    return Promise.resolve(value);
  });

  return this;
});

definePrototypeMember('mockRejectedValue', function mockRejectedValue(this: unknown, value: unknown): unknown {
  const spy = self(this);

  replaceImplementation(
    spy,
    function rejectedValue(this: unknown): unknown {
      if (new.target) {
        throwConstructorError('mockRejectedValue', spy);
      }

      return Promise.reject(value);
    },
    'mockRejectedValue',
  );

  return this;
});

definePrototypeMember('mockRejectedValueOnce', function mockRejectedValueOnce(this: unknown, value: unknown): unknown {
  const spy = self(this);

  (configOf(spy).onceImplementations ??= []).push(function rejectedValueOnce(this: unknown): unknown {
    if (new.target) {
      throwConstructorError('mockRejectedValueOnce', spy);
    }

    return Promise.reject(value);
  });

  return this;
});

/** Drop what the spy recorded, keeping what configured it — `mockClear`, and half of `mockReset`. */
function clearSpy(spy: FastSpy): void {
  syncEpochs(spy);
  spy[STATE]?.empty();
}

/** Clear the spy and put the creation-time implementation back — `mockReset`, and all of `mockRestore`. */
function resetSpy(spy: FastSpy): void {
  spy[STATE]?.empty();
  reinstateOriginal(spy, configOf(spy));
}

/**
 * Put the creation-time implementation back, and tell the double: for a library spy that is its
 * dispatch, so a `calledWith` configured afterwards must not be reported as decided by nothing.
 */
function reinstateOriginal(spy: FastSpy, config: FastSpyConfig): void {
  config.implementation = config.original;
  config.name = config.originalName;
  config.onceImplementations = undefined;
  hooksOf(spy)?.implementationReplaced?.(config.original, 'mockReset');
}

definePrototypeMember('mockClear', function mockClear(this: unknown): unknown {
  clearSpy(self(this));

  return this;
});

definePrototypeMember('mockReset', function mockReset(this: unknown): unknown {
  resetSpy(self(this));

  return this;
});

definePrototypeMember('mockRestore', function mockRestore(this: unknown): unknown {
  resetSpy(self(this));

  return undefined;
});

definePrototypeMember('mockName', function mockName(this: unknown, name: string): unknown {
  if (typeof name === 'string') {
    configOf(self(this)).name = name;
  }

  return this;
});

definePrototypeMember('getMockName', function getMockName(this: unknown): string {
  return configOf(self(this)).name || 'vi.fn()';
});

// `DISPOSE` rather than `Symbol.dispose`: the realm may not have one (Node 22 under `jsdom`), and
// the shared constant is the shim that stands in for it there — so this needs no branch.
definePrototypeMember(DISPOSE, function dispose(this: unknown): void {
  resetSpy(self(this));
});

/**
 * Fill in a call's settled result — now for a plain value, on settlement for a real Promise.
 *
 * A thenable is deliberately not enough, and the runner agrees (`returnValue instanceof Promise`):
 * a lazy query builder's `.then` *is* the query, and `then` can be a member another spy owns, so
 * settling it recorded a call nobody made.
 */
function settleInto(settled: RecordedResult, returned: unknown): void {
  if (returned instanceof Promise) {
    returned.then(
      (value: unknown): void => {
        settled.type = 'fulfilled';
        settled.value = value;
      },
      (reason: unknown): void => {
        settled.type = 'rejected';
        settled.value = reason;
      },
    );

    return;
  }

  settled.type = 'fulfilled';
  settled.value = returned;
}

/** Run whatever the next call is configured to run. */
function callThrough(spy: FastSpy, thisArg: unknown, args: unknown[], newTarget: Func | undefined): unknown {
  const config = spy[CONFIG];
  const implementation = config.onceImplementations?.shift() ?? config.implementation;

  if (!newTarget) {
    return implementation?.apply(thisArg, args);
  }

  const parent: object = implementation?.prototype ?? Object.prototype;

  if (spy.prototype && spy.prototype !== parent && Object.getPrototypeOf(spy.prototype) !== parent) {
    Object.setPrototypeOf(spy.prototype, parent);
  }

  return Reflect.construct(implementation ?? Object, args, newTarget);
}

/**
 * One call of a spy on a state something has read: record both entries as objects and complete
 * them in place, as the runner does.
 */
function invokeLive(spy: FastSpy, state: FastMockStateImpl, thisArg: unknown, args: unknown[], newTarget: Func | undefined): unknown {
  const result: RecordedResult = { type: 'incomplete', value: undefined };
  const settled: RecordedResult = { type: 'incomplete', value: undefined };

  state.recordLive(args, invocationCallCounter++, newTarget ? undefined : thisArg, result, settled);

  let returned: unknown;

  try {
    returned = callThrough(spy, thisArg, args, newTarget);
  } catch (error) {
    result.type = 'throw';
    result.value = error;
    settled.type = 'rejected';
    settled.value = error;

    throw error;
  }

  result.type = 'return';
  result.value = returned;

  if (newTarget) {
    state.recordInstance(returned);
  }

  settleInto(settled, returned);

  return returned;
}

/**
 * One call of a spy: record it, run whatever is configured, complete what the recording left open.
 *
 * A module-level function rather than the body of the spy itself, because the body is allocated per
 * spy and a wide double allocates forty of them — everything that can be shared is shared. Until
 * something reads the state, a call allocates no result entry at all — see `FastMockStateBase`.
 */
function invoke(spy: FastSpy, thisArg: unknown, args: unknown[], newTarget: Func | undefined): unknown {
  const config = spy[CONFIG];

  if (config.seen !== sweepEpoch) {
    syncEpochs(spy);
  }

  const state = spy[STATE] ?? stateOf(spy);

  // Two paths rather than one with branches: sharing one let a spy that is never read slow down every read one.
  if (state.live) {
    return invokeLive(spy, state, thisArg, args, newTarget);
  }

  const index = state.recordedCalls.length;

  // Not the accessors: the sweep check above has already run, and they would repeat it six times.
  state.record(args, invocationCallCounter++, newTarget ? undefined : thisArg);

  let returned: unknown;

  try {
    returned = callThrough(spy, thisArg, args, newTarget);
  } catch (error) {
    // A read inside the call may have made the state live and derived this entry as incomplete.
    const settled = state.complete(index, true, error);

    if (settled) {
      settled.type = 'rejected';
      settled.value = error;
    }

    throw error;
  }

  if (newTarget) {
    state.recordInstance(returned);
  }

  // Settling happens later, so it cannot be derived: a `Promise` needs its entry recorded now.
  if (returned instanceof Promise) {
    state.goLive();
  }

  const settled = state.complete(index, false, returned);

  if (settled) {
    settleInto(settled, returned);
  }

  return returned;
}

// Own and enumerable because Storybook's instrumented `expect` wraps a function argument with no own
// enumerable key, and the wrapper is not a spy. An accessor lives on the shared map, not in a slot per spy.
const OWN_MOCK_MARK: PropertyDescriptor = { get: () => true, configurable: true, enumerable: true };

/**
 * Create a fast spy wrapping `implementation`.
 *
 * @param implementation What the spy calls through to; a spy without one answers `undefined`.
 * @param name The name `getMockName()` reports, and the one every matcher message prints.
 */
export function createFastSpy(implementation?: Func, name?: string): FastSpy {
  const config: FastSpyConfig = {
    implementation,
    onceImplementations: undefined,
    name: name ?? '',
    original: implementation,
    originalName: name ?? '',
    seen: sweepEpoch,
  };

  // Reaches itself by its own name: closing over `spy` cost every spy a context object of its own.
  const callable = function Mock(this: unknown, ...args: unknown[]): unknown {
    return invoke(self(Mock), this, args, new.target);
  };

  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the `Mock` surface arrives from the prototype installed on the next line, which no expression type can describe; this is the one place the two views of the same object are joined.
  const spy = callable as FastSpy;

  Object.setPrototypeOf(spy, FAST_SPY_PROTOTYPE);
  spy[CONFIG] = config;
  spy[STATE] = undefined;
  Object.defineProperty(spy, '_isMockFunction', OWN_MOCK_MARK);

  // Only when it differs: redefining `length` costs every spy a map transition, and a method spy's
  // implementation is the dispatch, whose rest parameter already makes it 0.
  if (implementation !== undefined && implementation.length !== 0) {
    Object.defineProperty(spy, 'length', { value: implementation.length, writable: true, configurable: true, enumerable: false });
  }

  return spy;
}
