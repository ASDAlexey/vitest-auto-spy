import { type MockInstance, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFunctionSpy, resetLenientMissHint, resolveUnstubbedGuard, takeStrictViolations } from './function-spy';
import { type MockAdapter, type MockFn, registerMockAdapter } from './mock-adapter';
import { clearAutoSpy, resetAutoSpy } from './reset-auto-spy';
import type { Func } from './types';
import { vitestMockAdapter } from './vitest-adapter';

beforeEach(() => {
  registerMockAdapter(vitestMockAdapter);
});

function collectWarnings(): { warnings: string[] } {
  const warnings: string[] = [];
  let warn: MockInstance<typeof console.warn> | undefined;

  beforeEach(() => {
    warnings.length = 0;
    warn = vi.spyOn(console, 'warn').mockImplementation((message: unknown) => {
      warnings.push(String(message));
    });
  });

  afterEach(() => {
    warn?.mockRestore();
  });

  return { warnings };
}

describe('createFunctionSpy — how a strict call prints its arguments', () => {
  type Save = (...args: unknown[]) => unknown;

  function strictMessage(...args: unknown[]): string {
    const save = createFunctionSpy<Save>('save', resolveUnstubbedGuard('Repo', { strict: true, onUnstubbedCall: undefined }));

    try {
      save(...args);
    } catch (error) {
      return String(error instanceof Error ? error.message : error);
    } finally {
      takeStrictViolations();
    }

    throw new Error('the strict call did not throw');
  }

  it('prints a plain object as its data', () => {
    expect(strictMessage({ id: 1 })).toContain('Repo.save({id:1}) was called');
  });

  it('prints a null-prototype record as its data, not as an instance', () => {
    const record = Object.assign(Object.create(null) as object, { id: 1 });

    expect(strictMessage(record)).toContain('Repo.save({id:1}) was called');
  });

  it('prints null as null', () => {
    expect(strictMessage(null)).toContain('Repo.save(null) was called');
  });

  it('names an instance by its class, and an anonymous class as an object', () => {
    class Cart {}

    expect(strictMessage(new Cart())).toContain('Repo.save([Cart]) was called');
    expect(strictMessage(new (class {})())).toContain('Repo.save([object]) was called');
  });
});

describe('createFunctionSpy — the lenient miss hint', () => {
  const { warnings } = collectWarnings();

  beforeEach(() => {
    resetLenientMissHint();
  });

  it('separates the arguments of the missed call', () => {
    const load = createFunctionSpy<(id: number, page: number) => string>('load');

    load.calledWith(1, 2).mockReturnValue('one');
    load(1, 3);

    expect(warnings[0]).toContain('load(1, 3) matched none of its calledWith() configs ([1,2])');
  });

  it('lists exactly three configs without an ellipsis', () => {
    const load = createFunctionSpy<(id: number) => string>('load');

    for (const id of [1, 2, 3]) {
      load.calledWith(id).mockReturnValue(String(id));
    }

    load(5);

    expect(warnings[0]).toContain('configs ([1], [2], [3]) and answered undefined');
  });
});

describe('createFunctionSpy — a chain configured under a replaced dispatch', () => {
  const { warnings } = collectWarnings();

  it('points a late calledWith at the spy container, without the advice that belongs to the other order', () => {
    const load = createFunctionSpy<(id: number) => string>('load');

    load.mockReturnValue('flat');
    load.calledWith(1).mockReturnValue('configured');

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain(
      "A fallback the calledWith() still wins over goes in the spy's own container instead: the 'returns' option where the " +
        'double is built, or resolveWith/nextWith/failWith.\nDocs: ',
    );
    expect(warnings[0]).not.toContain('resetAutoSpy(spy) first');
  });

  it('names the default helpers that a later chain would supersede', () => {
    const load = createFunctionSpy<(id: number) => string>('load');

    load.mockReturnValue('flat');
    load.failWith(new Error('container'));

    expect(warnings[0]).toContain(
      "seed the earlier default with the 'returns' option or resolveWith/nextWith/failWith instead of mockReturnValue(), so the later call supersedes it.",
    );
  });

  it('names mustBeCalledWith when it is the chain opened late', () => {
    const load = createFunctionSpy<(id: number) => string>('load');

    load.mockReturnValue('flat');
    load.mustBeCalledWith(1).mockReturnValue('configured');

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("mustBeCalledWith() was configured on 'load' after mockReturnValue() had replaced its dispatch");
  });
});

describe('createFunctionSpy — helper receivers', () => {
  it('names mustBeCalledWith when it is called off its spy', () => {
    const load = createFunctionSpy<(id: number) => string>('load');
    const { mustBeCalledWith } = load;

    expect(() => mustBeCalledWith(1)).toThrow(/mustBeCalledWith was called off its spy/);
  });
});

/**
 * A runner whose mocks keep no `settledResults` and whose reset drops the implementation, as Bun's
 * `mockReset` does: the two places the library has to do the work itself.
 */
function bareAdapter(): MockAdapter {
  const implementations = new WeakMap<MockFn, Func | undefined>();
  const states = new WeakMap<MockFn, { calls: unknown[][]; results: unknown[] }>();
  const stateOf = (mock: MockFn): { calls: unknown[][]; results: unknown[] } => states.get(mock) ?? { calls: [], results: [] };

  return {
    ...vitestMockAdapter,
    createMockFn(implementation?: Func): MockFn {
      const state = { calls: [] as unknown[][], results: [] as unknown[] };
      const mock = function bare(this: unknown, ...args: unknown[]): unknown {
        state.calls.push(args);

        const value: unknown = implementations.get(mock)?.apply(this, args);
        state.results.push({ type: 'return', value });

        return value;
      };

      Object.defineProperty(mock, 'mock', { value: state });
      implementations.set(mock, implementation);
      states.set(mock, state);

      return mock;
    },
    getCalls: (mock) => stateOf(mock).calls,
    clear(mock): void {
      stateOf(mock).calls.length = 0;
      stateOf(mock).results.length = 0;
    },
    reset(mock): void {
      stateOf(mock).calls.length = 0;
      stateOf(mock).results.length = 0;
      implementations.set(mock, undefined);
    },
    restoreImplementation(mock, implementation): void {
      implementations.set(mock, implementation);
    },
  };
}

describe('createFunctionSpy — on a runner without settledResults or a dispatch-keeping reset', () => {
  beforeEach(() => {
    registerMockAdapter(bareAdapter());
  });

  afterEach(() => {
    registerMockAdapter(vitestMockAdapter);
  });

  it('empties the polyfilled settledResults on clearAutoSpy', async () => {
    const load = createFunctionSpy<(id: number) => Promise<string>>('load');

    load.resolveWith('value');
    await load(1);
    await load(2);

    expect(load.mock.settledResults).toHaveLength(2);

    clearAutoSpy({ load });

    expect(load.mock.settledResults).toEqual([]);
  });

  it('puts the library dispatch back after the runner reset dropped it', () => {
    const load = createFunctionSpy<(id: number) => string>('load');

    load.calledWith(1).mockReturnValue('one');
    resetAutoSpy({ load });
    load.calledWith(2).mockReturnValue('two');

    expect(load(2)).toBe('two');
    expect(load(1)).toBeUndefined();
  });
});
