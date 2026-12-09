/* eslint-disable vitest-auto-spy/no-console-in-spec -- the stray-console guard is under test, so the spec prints and swaps console.error itself */
/**
 * A sibling of file a that also arms and closes a guard before replacing console.error, so its second
 * arm meets a swapped method. Under `isolate: false` (`npm run test:shared-env`) whichever of them
 * runs second meets a `vitest-auto-spy/console` the first one already evaluated — the case an
 * import-time install got wrong, silencing every later file of the worker.
 */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import type { ConsoleSpies } from '../console';
import '../index';
import { expectFailures } from './expected-failure.mock';
import { setupAutoSpy } from './setup-auto-spy';
import { armConsoleGuard, finishConsoleFile, stopGuardingConsole } from './stray-console';

const failsWith = expectFailures();

stopGuardingConsole();

const realError = console.error;
const firstGuard = armConsoleGuard({ reaction: 'throw', allow: [] });
const firstError = console.error;

finishConsoleFile(firstGuard);

const silentError = (): void => undefined;

console.error = silentError;

afterAll(() => {
  stopGuardingConsole();
  const restoredError = console.error;
  console.error = realError;

  expect(restoredError).toBe(silentError);
});

describe('the console entry under the stray-console guard (file b)', () => {
  setupAutoSpy({ duplicateCopies: 'off', strayConsole: 'throw' });

  let entry: typeof import('../console');

  beforeAll(async () => {
    // Imported once the guard is armed, as a spec file is once a setup file has called setupAutoSpy.
    entry = await import('../console');
  });

  it('wraps the replacement without installing spies on import', () => {
    expect(console.error).toBe(firstError);
    expect(globalThis.__vitestAutoSpyStrayConsole__?.originals.get('error')).toBe(silentError);
    expect(console.error).not.toBe(entry.consoleErrorSpy);
  });

  describe('with installConsoleSpies() in beforeEach and restoreConsole() in afterEach', () => {
    let consoleSpies: ConsoleSpies;

    beforeEach(() => {
      consoleSpies = entry.installConsoleSpies();
    });

    afterEach(() => {
      entry.restoreConsole();
    });

    it('absorbs what the test expects, on the bag and on the exported constant alike', () => {
      console.error('expected in file b');

      expect(consoleSpies.consoleErrorSpy).toHaveBeenCalledWith('expected in file b');
      expect(entry.consoleErrorSpy).toBe(consoleSpies.consoleErrorSpy);
    });

    it('starts the next test with nothing recorded', () => {
      expect(consoleSpies.consoleErrorSpy).not.toHaveBeenCalled();
    });
  });

  it.fails('fails a test that prints without installing the spies', () => {
    failsWith(/wrote to console\.error 1 time and nothing absorbed it/);
    console.error('unexpected in file b');
  });
});
