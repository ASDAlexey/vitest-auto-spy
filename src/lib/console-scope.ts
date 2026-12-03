import * as vitest from 'vitest';

/** The part of `AsyncLocalStorage` the console windows use. */
export interface AsyncScope<Store> {
  run<Result>(store: Store, callback: () => Result): Result;
  getStore(): Store | undefined;
}

/** The `aroundEach` callback, as the runner invokes a hook it reads off a suite. */
export type AroundEachHook = (runTest: () => Promise<void>, context: unknown) => Promise<void>;

/** Where the built-in modules come from: `globalThis`, or a stand-in for a runtime that has none. */
export interface ScopeHost {
  readonly process?: { readonly getBuiltinModule?: (id: 'node:async_hooks') => unknown };
}

/** `undefined` where the runtime has no `AsyncLocalStorage` to offer: Vitest browser mode, a runtime without `getBuiltinModule`. */
export function createAsyncScope<Store>(host: ScopeHost = globalThis): AsyncScope<Store> | undefined {
  const Storage: unknown = Reflect.get(Object(host.process?.getBuiltinModule?.('node:async_hooks')), 'AsyncLocalStorage');

  return typeof Storage === 'function' ? Reflect.construct(Storage, []) : undefined;
}

/** Whether any test under `suite` runs as `test.concurrent`, including through `sequence.concurrent`. */
export function hasConcurrentTest(suite: unknown): boolean {
  const tasks: unknown = Reflect.get(Object(suite), 'tasks');

  return Array.isArray(tasks) && tasks.some((task) => Reflect.get(Object(task), 'concurrent') === true || hasConcurrentTest(task));
}

/**
 * Add an `aroundEach` to a suite the runner has already collected, so a file with no concurrent test
 * pays nothing per test. `false` where the runner does not hand out a suite's hooks.
 */
export function addAroundEach(suite: unknown, hook: AroundEachHook, runner: object = vitest): boolean {
  const testRunner: unknown = Reflect.get(runner, 'TestRunner');
  const getSuiteHooks: unknown = Reflect.get(Object(testRunner), 'getSuiteHooks');

  if (typeof getSuiteHooks !== 'function') {
    return false;
  }

  const hooks: unknown = Reflect.get(Object(Reflect.apply(getSuiteHooks, testRunner, [suite])), 'aroundEach');

  if (!Array.isArray(hooks)) {
    return false;
  }

  hooks.push(hook);

  return true;
}
