import { describe, expect, it } from 'vitest';

import { type AroundEachHook, addAroundEach, createAsyncScope, hasConcurrentTest } from './console-scope';

describe('createAsyncScope', () => {
  it('carries a store across an await where the runtime has AsyncLocalStorage', async () => {
    const scope = createAsyncScope<string>();
    const seen = await scope?.run('first', async () => {
      await Promise.resolve();

      return scope.getStore();
    });

    expect(seen).toBe('first');
    expect(scope?.getStore()).toBeUndefined();
  });

  it('is undefined where the runtime offers no built-in module loader, or no AsyncLocalStorage in it', () => {
    expect(createAsyncScope({})).toBeUndefined();
    expect(createAsyncScope({ process: {} })).toBeUndefined();
    expect(createAsyncScope({ process: { getBuiltinModule: () => ({}) } })).toBeUndefined();
  });
});

describe('hasConcurrentTest', () => {
  it('finds a concurrent test at any depth', () => {
    expect(hasConcurrentTest({ tasks: [{ tasks: [{}, { concurrent: true }] }] })).toBe(true);
  });

  it('is false for a suite of sequential tests, and for something that is not a suite', () => {
    expect(hasConcurrentTest({ tasks: [{ tasks: [{ concurrent: false }] }, {}] })).toBe(false);
    expect(hasConcurrentTest(undefined)).toBe(false);
  });
});

describe('addAroundEach', () => {
  const hook: AroundEachHook = (runTest) => runTest();

  it("adds the hook to the suite's aroundEach list", () => {
    const aroundEach: AroundEachHook[] = [];

    expect(addAroundEach({}, hook, { TestRunner: { getSuiteHooks: () => ({ aroundEach }) } })).toBe(true);
    expect(aroundEach).toEqual([hook]);
  });

  it('declines a runner that hands out no suite hooks, and a suite it has no hooks for', () => {
    expect(addAroundEach({}, hook, {})).toBe(false);
    expect(addAroundEach({ tasks: [] }, hook)).toBe(false);
  });
});
