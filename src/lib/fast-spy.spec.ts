/**
 * The fast spy is only worth having if it is indistinguishable from the runner's mock, so most of
 * these assert the two side by side rather than against a hand-written expectation: a `vi.fn()` and
 * a `createFastSpy()` are put through the same steps and their `mock` state is compared. That is
 * the only form of this test that keeps meaning when Vitest changes what a mock records.
 *
 * The exception is the sweep. `vi.clearAllMocks()` walks a registry a fast spy is deliberately not
 * in, and the counters that replace the walk are what those specs pin — including the one that
 * caught a real bug: a `mockReturnValue` applied *after* a reset sweep and read before the next call
 * was undone by the sweep the spy had not answered yet.
 */
import { type Mock, type MockInstance, describe, expect, it, vi } from 'vitest';

import { type FastSpy, clearAllFastSpies, createFastSpy, resetAllFastSpies } from './fast-spy';
import { INCOMPLETE_RESULT } from './fast-spy.mock';
import { markAsMock } from './spy-mark';
import { isFastSpy } from './spy-probe';

/**
 * The one place the two types diverge: `toHaveBeenCalledBefore` takes the runner's `MockInstance` as
 * an *argument*, and a fast spy declares its own surface rather than importing the runner's. At
 * runtime the matcher reads `mock.invocationCallOrder` and nothing else, which is what this pins.
 */
function asRunnerMock(spy: FastSpy): MockInstance {
  return spy as unknown as MockInstance;
}

describe('createFastSpy', () => {
  it('answers to the runner as one of its own mocks', () => {
    const spy = createFastSpy();

    expect(vi.isMockFunction(spy)).toBe(true);
    expect(typeof spy).toBe('function');
    expect(isFastSpy(spy)).toBe(true);
    expect(isFastSpy(vi.fn())).toBe(false);
    expect(isFastSpy('not a spy')).toBe(false);
  });

  it("keeps one own enumerable key, which Storybook's instrumented expect needs to pass a spy through", () => {
    const spy = createFastSpy();
    const descriptorOf = (target: object): PropertyDescriptor | undefined => Object.getOwnPropertyDescriptor(target, '_isMockFunction');

    expect(Object.keys(spy)).toEqual(['_isMockFunction']);
    expect(Object.keys({ ...spy })).toEqual(['_isMockFunction']);
    expect(Object.keys(vi.fn())).toEqual(expect.arrayContaining(Object.keys(spy)));
    expect(descriptorOf(spy)?.get).toBe(descriptorOf(createFastSpy())?.get);
    expect(descriptorOf(spy)).toMatchObject({ configurable: true, enumerable: true });
  });

  it("describes length as the runner's mock does", () => {
    const lengthOf = (target: object): PropertyDescriptor | undefined => Object.getOwnPropertyDescriptor(target, 'length');
    const binary = (left: number, right: number): number => left + right;
    const nullary = (): number => 0;

    expect(lengthOf(createFastSpy(binary))).toEqual(lengthOf(vi.fn(binary)));
    expect(lengthOf(createFastSpy(binary))).toEqual({ value: 2, writable: true, configurable: true, enumerable: false });
    expect(lengthOf(createFastSpy(nullary))).toEqual(lengthOf(createFastSpy()));
    expect(lengthOf(createFastSpy(nullary))?.writable).toBe(false);
  });

  it('records a call exactly as the runner does', () => {
    const ours = createFastSpy((value: unknown) => value, 'load');
    const theirs = vi.fn((value: unknown) => value);
    const context = { id: 1 };

    ours.call(context, 'a');
    theirs.call(context, 'a');

    expect(ours.mock.calls).toEqual(theirs.mock.calls);
    expect(ours.mock.results).toEqual(theirs.mock.results);
    expect(ours.mock.settledResults).toEqual(theirs.mock.settledResults);
    expect(ours.mock.contexts).toEqual(theirs.mock.contexts);
    expect(ours.mock.instances).toEqual(theirs.mock.instances);
    expect(ours.mock.lastCall).toEqual(theirs.mock.lastCall);
    expect(ours.mock.invocationCallOrder).toHaveLength(1);
  });

  it('updates the live result in place as a call returns or throws', () => {
    const spy = createFastSpy();
    const { results, invocationCallOrder } = spy.mock;
    const fail = new Error('failed');
    spy.mockImplementation(() => {
      expect(results.at(-1)).toStrictEqual(INCOMPLETE_RESULT);
      return 'done';
    });
    spy();
    spy.mockThrowOnce(fail);
    expect(() => spy()).toThrow(fail);

    expect(results).toStrictEqual([
      { type: 'return', value: 'done' },
      { type: 'throw', value: fail },
    ]);
    expect(invocationCallOrder[1]).toBe((invocationCallOrder[0] ?? 0) + 1);
  });

  it('keeps queued answers ahead of a later one-time throw', () => {
    const spy = createFastSpy().mockReturnValue('default').mockReturnValueOnce('first').mockThrowOnce(new Error('second'));

    expect(spy()).toBe('first');
    expect(() => spy()).toThrow('second');
    expect(spy()).toBe('default');
  });

  it('names the operation that replaces or restores a marked implementation', () => {
    const spy = createFastSpy();
    const replaced = vi.fn();
    markAsMock(spy, { clear: () => undefined, reset: () => undefined, implementationReplaced: replaced });
    spy.mockReturnThis().mockRejectedValue('error').mockReset();

    expect(replaced.mock.calls.map(([, via]) => via)).toEqual(['mockReturnThis', 'mockRejectedValue', 'mockReset']);
  });

  it('supports a marked spy that has no implementation hook', () => {
    const spy = createFastSpy(() => 'base');
    markAsMock(spy, { clear: () => undefined, reset: () => undefined });

    expect(spy.mockReturnValue('other')()).toBe('other');
    expect(spy.mockReset()()).toBe('base');
  });

  it('satisfies the call matchers', () => {
    const spy = createFastSpy(undefined, 'load');

    spy(1);
    spy(2);

    expect(spy).toHaveBeenCalled();
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenCalledWith(1);
    expect(spy).toHaveBeenLastCalledWith(2);
    expect(spy).toHaveBeenNthCalledWith(1, 1);
  });

  it('orders one spy against another for the call-order matchers', () => {
    const first = createFastSpy();
    const second = createFastSpy();

    first();
    second();

    expect(first).toHaveBeenCalledBefore(asRunnerMock(second));
    expect(second).toHaveBeenCalledAfter(asRunnerMock(first));
  });

  // The counter behind `invocationCallOrder` is this module's own, and `@vitest/spy` keeps its own
  // in a module-private `let` it neither exports nor lets anything advance. So the two families
  // number their calls on unrelated scales, and `toHaveBeenCalledBefore` across one of each returns
  // a verdict computed from two sequences that never met — a wrong answer rather than an error, and
  // one that used to be right under Jest, where `jest-auto-spies` built both halves with
  // `jest.fn()`. `setSpyEngine('runner')` is the fix; this pins the divergence so the day it stops
  // being true is a failing test rather than a quiet change of meaning.
  it('numbers its calls on a scale the runner never advances', () => {
    const before = createFastSpy();
    const after = createFastSpy();

    before();
    vi.fn()();
    vi.fn()();
    vi.fn()();
    after();

    expect(after.mock.invocationCallOrder).toEqual(before.mock.invocationCallOrder.map((order) => order + 1));
  });

  // The consequence, pinned as the failure it is: three earlier calls are enough to put the two
  // scales out of step, and the matcher then denies an ordering that did happen. In a real suite the
  // gap is hundreds — a double reporting `[164 … 169]` beside a `vi.fn()` reporting `[28]` for a call
  // in the same test — and there the same mechanism produces a *pass* instead, which is worse. An
  // assertion rather than a comment, so that a future change making the two comparable turns this
  // into a red test and gets read.
  it('cannot be ordered against a runner mock, and says so by giving the wrong answer', () => {
    // Both counters live for the worker, so under isolate: false an earlier file may have put either ahead.
    const probe = vi.fn();

    probe();

    const runnerOrder = probe.mock.invocationCallOrder[0] ?? 0;
    const warmup = createFastSpy();

    do {
      warmup();
    } while ((warmup.mock.invocationCallOrder.at(-1) ?? 0) <= runnerOrder + 1);

    const ours = createFastSpy();
    const theirs = vi.fn();

    ours();
    theirs();

    expect(() => expect(ours).toHaveBeenCalledBefore(theirs)).toThrow(/to have been called before/);
  });

  it('records a thrown error as the runner does, and rethrows it', () => {
    const failure = new Error('nope');
    const ours = createFastSpy(() => {
      throw failure;
    });
    const theirs = vi.fn(() => {
      throw failure;
    });

    expect(() => ours()).toThrow(failure);
    expect(() => theirs()).toThrow(failure);

    expect(ours.mock.results).toEqual(theirs.mock.results);
    expect(ours.mock.settledResults).toEqual(theirs.mock.settledResults);
  });

  it('settles a returned promise into `settledResults`', async () => {
    const resolving = createFastSpy(() => Promise.resolve('value'));
    const rejecting = createFastSpy(() => Promise.reject(new Error('no')));

    await resolving();
    await expect(rejecting()).rejects.toThrow('no');

    expect(resolving).toHaveResolved();
    expect(resolving.mock.settledResults[0]).toEqual({ type: 'fulfilled', value: 'value' });
    expect(rejecting.mock.settledResults[0]?.type).toBe('rejected');
  });

  it('leaves a thenable that is not a Promise alone, as the runner does', () => {
    // A lazy query builder's `.then` *is* the query, and the runner only settles real Promises —
    // settling any thenable executed the query from inside the spy's own call.
    const then = vi.fn();
    const thenable = { then };
    const ours = createFastSpy(() => thenable);
    const theirs = vi.fn(() => thenable);

    expect(ours()).toBe(thenable);
    expect(theirs()).toBe(thenable);

    expect(then).not.toHaveBeenCalled();
    expect(ours.mock.settledResults).toEqual(theirs.mock.settledResults);
    expect(ours.mock.settledResults[0]).toEqual({ type: 'fulfilled', value: thenable });
  });

  it('records no phantom call on another spy a configured return makes thenable', () => {
    const inner = createFastSpy(undefined, 'Query.then');
    const outer = createFastSpy(undefined, 'outer');

    outer.mockReturnValue({ then: inner });
    outer();

    expect(inner).not.toHaveBeenCalled();
  });

  it('prints in a snapshot exactly as the runner s mock does', () => {
    const ours = createFastSpy(undefined, 'load');
    const theirs = vi.fn();

    theirs.mockName('load');
    ours(1);
    theirs(1);

    // The serialiser keys on `_isMockFunction` and reads `getMockName()`, `mock.calls` and
    // `mock.results`, so a spy that gets any of those wrong shows up here rather than in a
    // consumer's committed snapshot. Inline and side by side, because the assertion is that the two
    // blocks below are the same text.
    expect(ours).toMatchInlineSnapshot(`
      [MockFunction load] {
        "calls": [
          [
            1,
          ],
        ],
        "results": [
          {
            "type": "return",
            "value": undefined,
          },
        ],
      }
    `);
    expect(theirs).toMatchInlineSnapshot(`
      [MockFunction load] {
        "calls": [
          [
            1,
          ],
        ],
        "results": [
          {
            "type": "return",
            "value": undefined,
          },
        ],
      }
    `);
  });

  it('is named for diagnostics, and defaults to the runner s own default name', () => {
    expect(createFastSpy(undefined, 'load').getMockName()).toBe('load');
    expect(createFastSpy().getMockName()).toBe('vi.fn()');
    expect(createFastSpy().mockName('renamed').getMockName()).toBe('renamed');
    // A non-string is ignored, as the runner ignores it.
    expect(
      createFastSpy(undefined, 'kept')
        .mockName(1 as unknown as string)
        .getMockName(),
    ).toBe('kept');
  });

  it('takes its `length` from the implementation, as the runner does', () => {
    const two = (first: unknown, second: unknown): unknown => [first, second];
    const spy = createFastSpy(two);

    expect(spy.length).toBe(2);
    expect(spy.length).toBe(vi.fn(two).length);
    expect(createFastSpy().length).toBe(vi.fn().length);
    expect(createFastSpy(() => undefined).length).toBe(0);

    Object.assign(spy, { length: 5 });

    expect(spy.length).toBe(5);
  });

  it('reports the implementation the next call will use', () => {
    const base = (): string => 'base';
    const once = (): string => 'once';
    const spy = createFastSpy(base);

    expect(spy.getMockImplementation()).toBe(base);

    spy.mockImplementationOnce(once);

    expect(spy.getMockImplementation()).toBe(once);
  });
});

describe('the configured-value helpers', () => {
  it('returns, throws, resolves and rejects on demand', async () => {
    const spy = createFastSpy();

    expect(spy.mockReturnValue(1)()).toBe(1);
    expect(spy.mockReturnValueOnce(2)()).toBe(2);
    expect(spy()).toBe(1);

    await expect(spy.mockResolvedValue('r')()).resolves.toBe('r');
    await expect(spy.mockResolvedValueOnce('o')()).resolves.toBe('o');
    await expect(spy.mockRejectedValue(new Error('x'))()).rejects.toThrow('x');
    await expect(spy.mockRejectedValueOnce(new Error('y'))()).rejects.toThrow('y');

    expect(() => spy.mockThrow(new Error('t'))()).toThrow('t');
    expect(() => spy.mockThrowOnce(new Error('to'))()).toThrow('to');

    const target = { spy: spy.mockReturnThis() };

    expect(target.spy()).toBe(target);
  });

  it('calls through to an implementation, once or from then on', () => {
    const spy = createFastSpy();

    spy.mockImplementation((value: number) => value + 1);
    spy.mockImplementationOnce((value: number) => value * 10);

    expect(spy(2)).toBe(20);
    expect(spy(2)).toBe(3);
  });

  it('refuses the value shorthands when the spy is called with `new`, as the runner does', () => {
    const returning = createFastSpy().mockReturnValue(1);
    const resolving = createFastSpy().mockResolvedValue(1);
    const rejecting = createFastSpy().mockRejectedValue(1);

    expect(() => new (returning as unknown as new () => unknown)()).toThrow(/`mockReturnValue` cannot answer a construction/);
    expect(() => new (resolving as unknown as new () => unknown)()).toThrow(/`mockResolvedValue` cannot answer a construction/);
    expect(() => new (rejecting as unknown as new () => unknown)()).toThrow(/`mockRejectedValue` cannot answer a construction/);

    const returningOnce = createFastSpy().mockReturnValueOnce(1);
    const resolvingOnce = createFastSpy().mockResolvedValueOnce(1);
    const rejectingOnce = createFastSpy().mockRejectedValueOnce(1);

    expect(() => new (returningOnce as unknown as new () => unknown)()).toThrow(/`mockReturnValueOnce` cannot answer a construction/);
    expect(() => new (resolvingOnce as unknown as new () => unknown)()).toThrow(/`mockResolvedValueOnce` cannot answer a construction/);
    expect(() => new (rejectingOnce as unknown as new () => unknown)()).toThrow(/`mockRejectedValueOnce` cannot answer a construction/);

    const named = createFastSpy().mockName('PaymentSdk').mockReturnValue(1);

    expect(() => new (named as unknown as new () => unknown)()).toThrow(
      /^\[vitest-auto-spy\] PaymentSdk was called with `new`, and `mockReturnValue` cannot answer a construction\. Configure it with `mockImplementation` and a `class`, or build the double with `mockConstructor\(\(\) => instance\)`\.\nDocs: \S+#mockconstructor-factory-name$/,
    );
  });

  it('preserves the replacement class prototype as vi.fn does', () => {
    class Client {
      ping(): string {
        return 'pong';
      }
    }

    const theirs = vi.fn<typeof Client>().mockImplementation(Client);
    const ours = createFastSpy().mockImplementation(Client as unknown as () => Client);
    const expected = new theirs();
    const actual = new (ours as unknown as typeof Client)();

    expect([actual instanceof Client, actual.ping?.()]).toEqual([expected instanceof Client, expected.ping()]);
  });

  it('does not rewrite a prototype that already inherits from the implementation', () => {
    function Client(): void {}
    const spy = createFastSpy(Client);
    spy.prototype = new Proxy(Object.create(Client.prototype) as object, { setPrototypeOf: () => false });

    expect(Reflect.construct(spy, [])).toBeInstanceOf(Client);
  });

  it('can construct with a shared or missing spy prototype', () => {
    function Client(): void {}
    const spy = createFastSpy(Client);
    spy.prototype = Client.prototype;
    expect(Reflect.construct(spy, [])).toBeInstanceOf(Client);
    spy.prototype = null;
    expect(Object.getPrototypeOf(Reflect.construct(spy, []))).toBe(Object.prototype);
  });

  it('uses the spy prototype without a constructor override as vi.fn does', () => {
    const theirs = vi.fn();
    const ours = createFastSpy();

    expect(Reflect.construct(ours, []) instanceof ours).toBe(Reflect.construct(theirs, []) instanceof theirs);
  });

  it('constructs an instance of the spy when called with `new`, configured or not', () => {
    const bare = createFastSpy();
    const instance = new (bare as unknown as new () => object)();

    expect(instance).toBeInstanceOf(bare as unknown as new () => object);
    expect(bare.mock.instances[0]).toBe(instance);
    expect(bare.mock.contexts[0]).toBe(instance);

    class Built {
      readonly built = true;
    }

    const constructing = createFastSpy(Built as unknown as (...args: unknown[]) => unknown);

    expect(new (constructing as unknown as new () => Built)().built).toBe(true);
  });

  it('swaps the implementation for the length of a callback, synchronous or not', async () => {
    const spy = createFastSpy(() => 'base');

    spy.withImplementation(
      () => 'swapped',
      () => {
        expect(spy()).toBe('swapped');
      },
    );

    expect(spy()).toBe('base');

    const pending = spy.withImplementation(
      () => 'async',
      () => Promise.resolve(),
    );
    expect(spy()).toBe('async');
    await pending;

    expect(spy()).toBe('base');
  });
});

describe('clearing and resetting one spy', () => {
  it('drops the recorded calls but keeps the configuration on `mockClear`', () => {
    const spy = createFastSpy().mockReturnValue(7);

    spy();
    spy.mockClear();

    expect(spy.mock.calls).toEqual([]);
    expect(spy()).toBe(7);
  });

  it('puts the creation-time implementation back on `mockReset`', () => {
    const original = (): string => 'original';
    const spy = createFastSpy(original);

    spy.mockReturnValue('configured');
    spy.mockReset();

    expect(spy()).toBe('original');

    const bare = createFastSpy();

    bare.mockReturnValue('configured');
    bare.mockRestore();

    expect(bare()).toBeUndefined();
  });

  it('keeps the name a reset would otherwise wipe', () => {
    const spy = createFastSpy(undefined, 'load');

    spy.mockReset();

    // Deliberate, and the same rule `vi.spyOn` follows for a *named* mock: the name a spy was
    // created with is diagnostics, not configuration, and every matcher message in the suite prints
    // it. A bare `vi.fn()` has no creation-time name to keep, which is why it falls back to
    // `vi.fn()` there.
    expect(spy.getMockName()).toBe('load');
  });

  it('drops a name given by `mockName()` on a reset, as the runner does', () => {
    const named = createFastSpy(undefined, 'load').mockName('renamed');
    const bare = createFastSpy().mockName('renamed');

    named.mockReset();
    bare.mockReset();

    expect(named.getMockName()).toBe('load');
    expect(bare.getMockName()).toBe(vi.fn().mockName('renamed').mockReset().getMockName());

    const swept = createFastSpy(undefined, 'save').mockName('renamed');

    resetAllFastSpies();

    expect(swept.getMockName()).toBe('save');

    resetAllFastSpies();
    swept.mockName('after the sweep');

    expect(swept.getMockName()).toBe('after the sweep');
  });

  it('resets through `Symbol.dispose`, so `using` works on a spy', () => {
    const spy = createFastSpy();

    spy.mockReturnValue('configured');
    (spy as unknown as Record<symbol, () => void>)[Symbol.dispose]?.();

    expect(spy()).toBeUndefined();
  });
});

describe('the run-wide sweeps', () => {
  it('clears every spy at once, including one a spec is holding the state of', () => {
    const spy = createFastSpy();
    const state = spy.mock;

    spy(1);
    clearAllFastSpies();

    expect(state.calls).toEqual([]);
    expect(spy.mock.calls).toEqual([]);
  });

  it('leaves the configuration alone when it only clears', () => {
    const spy = createFastSpy().mockReturnValue(3);

    spy();
    clearAllFastSpies();

    expect(spy()).toBe(3);
    expect(spy.mock.calls).toHaveLength(1);
  });

  it('reinstates the creation-time implementation when it resets', () => {
    const spy = createFastSpy(() => 'original');

    spy.mockReturnValue('configured');
    resetAllFastSpies();

    expect(spy()).toBe('original');
  });

  it('does not undo a configuration applied after the sweep', () => {
    const spy = createFastSpy(() => 'original');

    resetAllFastSpies();
    spy.mockReturnValue('configured');

    expect(spy()).toBe('configured');
    expect(spy.getMockImplementation()).not.toBe(undefined);
  });

  it('lets the state fields be assigned over, as the runner lets its own be', () => {
    const spy = createFastSpy();

    spy();

    const state = spy.mock;

    state.calls = [];
    state.contexts = [];
    state.instances = [];
    state.invocationCallOrder = [];
    state.results = [];
    state.settledResults = [];

    expect(state.calls).toEqual([]);
    expect(state.contexts).toEqual([]);
    expect(state.instances).toEqual([]);
    expect(state.invocationCallOrder).toEqual([]);
    expect(state.results).toEqual([]);
    expect(state.settledResults).toEqual([]);
  });

  it('costs an untouched spy nothing — it owns no call state until something asks', () => {
    const spy = createFastSpy();

    clearAllFastSpies();
    resetAllFastSpies();

    expect(spy.mock.calls).toEqual([]);
  });
});

describe('the arrays a spec holds', () => {
  const fields = ['calls', 'contexts', 'instances', 'invocationCallOrder', 'results', 'settledResults'] as const;

  function arraysOf(spy: FastSpy): unknown[][] {
    return fields.map((field) => spy.mock[field]);
  }

  function expectSameArrays(spy: FastSpy, held: unknown[][], length: number): void {
    fields.forEach((field, index) => {
      expect(spy.mock[field]).toBe(held[index]);
      expect(held[index]).toHaveLength(length);
    });
  }

  it('records into the arrays read before the first call', () => {
    const spy = createFastSpy();
    const held = arraysOf(spy);

    for (let call = 0; call < 6; call++) {
      spy(call);
    }

    expectSameArrays(spy, held, 6);
    expect(held[0]).toEqual([[0], [1], [2], [3], [4], [5]]);
  });

  it('keeps recording into the arrays read after one call, past the first growth', () => {
    const spy = createFastSpy();

    spy(0);

    const held = arraysOf(spy);

    for (let call = 1; call < 20; call++) {
      spy(call);
    }

    expectSameArrays(spy, held, 20);
  });

  it('records every call in order when nothing reads the state until the end', () => {
    const theirs = vi.fn((value: number) => value * 2);
    const ours = createFastSpy((value: number) => value * 2);
    const receiver = { theirs, ours };

    for (let call = 0; call < 20; call++) {
      receiver.theirs(call);
      receiver.ours(call);
    }

    expect(ours.mock.calls).toEqual(theirs.mock.calls);
    expect(ours.mock.results).toEqual(theirs.mock.results);
    expect(ours.mock.settledResults).toEqual(theirs.mock.settledResults);
    expect(ours.mock.contexts).toEqual(theirs.mock.contexts);
    expect(ours.mock.instances).toEqual(theirs.mock.instances);
    expect(ours.mock.invocationCallOrder).toHaveLength(20);
    expect(ours.mock.invocationCallOrder).toEqual([...ours.mock.invocationCallOrder].sort((a, b) => a - b));
  });

  it('records into the arrays read after `mockClear`, and after a sweep', () => {
    const spy = createFastSpy();

    spy(0);
    spy.mockClear();

    const afterClear = arraysOf(spy);

    for (let call = 0; call < 6; call++) {
      spy(call);
    }

    expectSameArrays(spy, afterClear, 6);

    clearAllFastSpies();

    const afterSweep = arraysOf(spy);

    for (let call = 0; call < 6; call++) {
      spy(call);
    }

    expectSameArrays(spy, afterSweep, 6);
  });

  it('seeds the other fields when one is assigned before the first call', () => {
    const spy = createFastSpy();
    const calls: unknown[][] = [];

    spy.mock.calls = calls;
    spy(1);

    expect(spy.mock.calls).toBe(calls);
    expect(calls).toEqual([[1]]);
    expect(spy.mock.invocationCallOrder).toHaveLength(1);
  });

  it('records the instance of every construction, past the first growth', () => {
    const Spy = createFastSpy();
    const built: unknown[] = [];

    for (let call = 0; call < 6; call++) {
      built.push(Reflect.construct(Spy, []));
    }

    expect(Spy.mock.instances).toEqual(built);
    expect(Spy.mock.instances[5]).toBe(built[5]);
    expect(Spy.mock.contexts[5]).toBe(built[5]);
  });

  it('leaves nothing behind when a constructor clears its own spy', () => {
    const Spy: FastSpy = createFastSpy(function build(): void {
      Spy.mockClear();
    });

    Reflect.construct(Spy, []);

    expect(Spy.mock.instances).toEqual([]);
    expect(Object.keys(createFastSpy().mock.instances)).toEqual([]);
  });
});

describe('the two arrays derived until the state is read', () => {
  it('derives settledResults and instances that match the runner s', () => {
    const fail = new Error('fail');
    const implementation = (value: number): number => {
      if (value < 0) {
        throw fail;
      }

      return value;
    };
    const ours = createFastSpy(implementation as (...args: unknown[]) => unknown);
    const theirs = vi.fn(implementation);
    const receiver = { ours, theirs };

    for (const value of [1, -1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      expect(() => receiver.ours(value)).not.toThrow(TypeError);
      expect(() => receiver.theirs(value)).not.toThrow(TypeError);
    }

    expect(ours.mock.settledResults).toEqual(theirs.mock.settledResults);
    expect(ours.mock.instances).toEqual(theirs.mock.instances);
    expect(ours.mock.results).toEqual(theirs.mock.results);
  });

  it('settles a promise returned before anything read the state, past every growth step', async () => {
    const ours = createFastSpy((value: unknown) => (value === 0 ? Promise.reject(new Error('zero')) : Promise.resolve(value)));
    const theirs = vi.fn((value: unknown) => (value === 0 ? Promise.reject(new Error('zero')) : Promise.resolve(value)));

    for (let call = 0; call < 20; call++) {
      ours(call).catch(() => undefined);
      theirs(call).catch(() => undefined);
    }

    expect(ours.mock.settledResults[1]).toEqual(INCOMPLETE_RESULT);

    await Promise.resolve();

    expect(ours.mock.settledResults).toEqual(theirs.mock.settledResults);
    expect(ours.mock.instances).toEqual(theirs.mock.instances);
  });

  it('completes an entry derived by a read inside the call', () => {
    const fail = new Error('fail');
    const seen: unknown[] = [];
    const spy: FastSpy = createFastSpy((value: unknown) => {
      seen.push(structuredClone(spy.mock.settledResults));

      if (value === 'throw') {
        throw fail;
      }

      return value;
    });

    spy('first');

    expect(() => spy('throw')).toThrow(fail);
    expect(seen).toEqual([[INCOMPLETE_RESULT], [{ type: 'fulfilled', value: 'first' }, INCOMPLETE_RESULT]]);
    expect(spy.mock.settledResults).toEqual([
      { type: 'fulfilled', value: 'first' },
      { type: 'rejected', value: fail },
    ]);
  });

  it('derives from what was recorded before the first read, then records all six', () => {
    const spy = createFastSpy((value: unknown) => value);

    spy(1);
    spy(2);

    expect(spy.mock.settledResults).toEqual([
      { type: 'fulfilled', value: 1 },
      { type: 'fulfilled', value: 2 },
    ]);

    spy(3);

    expect(spy.mock.settledResults).toHaveLength(3);
    expect(spy.mock.instances).toEqual([undefined, undefined, undefined]);
  });

  it('records nothing for a call whose promise arrives after the call cleared its own spy', async () => {
    let clears = true;
    const spy: FastSpy = createFastSpy(() => {
      if (clears) {
        spy.mockClear();
      }

      return Promise.resolve('late');
    });

    await spy();
    clears = false;
    await spy();

    expect(spy.mock.settledResults).toEqual([{ type: 'fulfilled', value: 'late' }]);
    expect(spy.mock.instances).toEqual([undefined]);
  });

  it('records the instance of a construction before and after the state goes live', () => {
    const Spy = createFastSpy();
    const before = Reflect.construct(Spy, []);

    expect(Spy.mock.instances).toEqual([before]);

    const after = Reflect.construct(Spy, []);

    expect(Spy.mock.instances[1]).toBe(after);
    expect(Spy.mock.settledResults).toEqual([
      { type: 'fulfilled', value: before },
      { type: 'fulfilled', value: after },
    ]);
  });

  it('builds results that match the runner s for any returned or thrown value', () => {
    const outcomes: unknown[] = [undefined, null, 0, 1.5, 'text', { type: 'throw', value: 1 }, Object.freeze({})];
    const implementation = (index: number, throws: boolean): unknown => {
      if (throws) {
        throw outcomes[index];
      }

      return outcomes[index];
    };
    const ours = createFastSpy(implementation as (...args: unknown[]) => unknown);
    const theirs = vi.fn(implementation);

    const attempt = (call: () => unknown): void => {
      try {
        call();
      } catch {
        // Thrown on purpose; only the recorded result matters.
      }
    };

    for (const throws of [false, true]) {
      outcomes.forEach((_, index) => {
        attempt(() => ours(index, throws));
        attempt(() => theirs(index, throws));
      });
    }

    expect(ours.mock.results).toEqual(theirs.mock.results);
    expect(ours.mock.results[5]?.value).toBe(outcomes[5]);
    expect(ours.mock.settledResults).toEqual(theirs.mock.settledResults);
  });

  it('shows a running call as incomplete to a recursive read, then completes the same entry', () => {
    const record =
      (spy: FastSpy | Mock, seen: unknown[][], held: unknown[]) =>
      (depth: unknown): unknown => {
        if (typeof depth === 'number' && depth > 0) {
          spy(depth - 1);

          return depth;
        }

        seen.push(structuredClone(spy.mock.results));
        held.push(spy.mock.results[0]);

        return 'bottom';
      };
    const oursSeen: unknown[][] = [];
    const oursHeld: unknown[] = [];
    const ours: FastSpy = createFastSpy((depth: unknown) => record(ours, oursSeen, oursHeld)(depth));
    const theirsSeen: unknown[][] = [];
    const theirsHeld: unknown[] = [];
    const theirs: Mock = vi.fn((depth: unknown) => record(theirs, theirsSeen, theirsHeld)(depth));

    ours(2);
    theirs(2);

    expect(oursSeen).toEqual(theirsSeen);
    expect(oursSeen[0]).toContainEqual(INCOMPLETE_RESULT);
    expect(oursHeld[0]).toBe(ours.mock.results[0]);
    expect(ours.mock.results).toEqual(theirs.mock.results);
    expect(ours.mock.settledResults).toEqual(theirs.mock.settledResults);
  });

  it('completes a throw on the call whose own read made the state live', () => {
    const fail = new Error('fail');
    const seen: unknown[] = [];
    const spy: FastSpy = createFastSpy(() => {
      seen.push(structuredClone(spy.mock.results));

      throw fail;
    });

    expect(() => spy()).toThrow(fail);
    expect(seen).toEqual([[INCOMPLETE_RESULT]]);
    expect(spy.mock.results).toEqual([{ type: 'throw', value: fail }]);
    expect(spy.mock.settledResults).toEqual([{ type: 'rejected', value: fail }]);
  });

  it('leaves nothing behind when a call clears its own spy and then reads it', () => {
    const spy: FastSpy = createFastSpy(() => {
      spy.mockClear();

      return spy.mock.results.length;
    });

    expect(spy()).toBe(0);
    expect(spy.mock.results).toEqual([]);
    expect(spy.mock.settledResults).toEqual([]);
  });

  it('leaves a later call s entry alone when an earlier running call finishes', () => {
    const spy: FastSpy = createFastSpy((nested: unknown) => {
      if (nested === true) {
        spy.mockClear();
        spy(false);
      }

      return nested;
    });

    spy(true);

    expect(spy.mock.results).toEqual([{ type: 'return', value: false }]);
    expect(spy.mock.calls).toEqual([[false]]);
  });
});

describe('the growth steps', () => {
  const fields = ['calls', 'contexts', 'instances', 'invocationCallOrder', 'results', 'settledResults'] as const;

  it.each([4, 5, 8, 9])('keeps recording into the arrays read after %i calls', (before) => {
    const spy = createFastSpy();

    for (let call = 0; call < before; call++) {
      spy(call);
    }

    const held = fields.map((field) => spy.mock[field]);

    for (let call = before; call < 20; call++) {
      spy(call);
    }

    fields.forEach((field, index) => {
      expect(spy.mock[field]).toBe(held[index]);
      expect(held[index]).toHaveLength(20);
    });
    expect(spy.mock.calls.map(([value]) => value)).toEqual(Array.from({ length: 20 }, (_, index) => index));
  });
});
