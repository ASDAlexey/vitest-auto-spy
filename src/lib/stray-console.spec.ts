/**
 * The recording is driven on a stand-in console wherever the assertion is about what was recorded:
 * a guard armed on the real one fails the very test that asserts about it. The wiring through
 * `setupAutoSpy` is covered at the end, with `it.fails` for the tests whose teardown must throw.
 */
/* eslint-disable vitest-auto-spy/no-console-in-spec -- the stray-console guard is the subject: these tests print on purpose */
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import '../index';
import type { AroundEachHook } from './console-scope';
import { expectFailures } from './expected-failure.mock';
import { mockValueProp } from './prop-mock';
import { setupAutoSpy } from './setup-auto-spy';
import {
  armConsoleGuard,
  callerFrame,
  closeConsoleFile,
  describeOutput,
  describeStrayConsole,
  environmentConsole,
  finishConsoleFile,
  guardStrayConsole,
  openConsoleWindow,
  reportTestConsole,
  resolveStrayConsole,
  restoreConsoleMethods,
  scopeConsoleWindows,
  stopGuardingConsole,
  watchStrayConsole,
} from './stray-console';

const failsWith = expectFailures();

/** A console with a recorder per method, standing in for the one the runner intercepts. */
function standInConsole(): { host: Record<string, unknown>; written: string[] } {
  const written: string[] = [];
  const host: Record<string, unknown> = {};

  for (const method of ['log', 'info', 'warn', 'error', 'debug', 'trace', 'assert', 'group', 'table', 'time']) {
    host[method] = (...args: unknown[]): void => {
      written.push(`${method}: ${args.map(String).join(' ')}`);
    };
  }

  return { host, written };
}

function call(host: Record<string, unknown>, method: string, ...args: unknown[]): void {
  const fn: unknown = host[method];

  if (typeof fn === 'function') {
    Reflect.apply(fn, host, args);
  }
}

function thrownBy(run: () => void): string {
  try {
    run();
  } catch (error) {
    return String(error);
  }

  return '';
}

// The guard forwards what it records; silenced here, before anything arms it, so the run stays quiet.
const realConsole = { error: console.error, info: console.info, warn: console.warn };
// The console entry remembers the first method it ever replaced, worker-wide; one it met here would be a guard's wrapper.
const consoleOriginals = globalThis.__vitestAutoSpyConsoleOriginals__ && new Map(globalThis.__vitestAutoSpyConsoleOriginals__);

Object.assign(console, { error: () => undefined, info: () => undefined, warn: () => undefined });

afterAll(() => {
  stopGuardingConsole();
  Object.assign(console, realConsole);
  globalThis.__vitestAutoSpyConsoleOriginals__ = consoleOriginals;
});

describe('resolveStrayConsole', () => {
  it('reads a bare reaction, an object with defaults, and nothing at all', () => {
    expect(resolveStrayConsole(undefined)).toEqual({ reaction: 'off', allow: [] });
    expect(resolveStrayConsole('warn')).toEqual({ reaction: 'warn', allow: [] });
    expect(resolveStrayConsole({ allow: ['noise'] })).toEqual({ reaction: 'throw', allow: ['noise'] });
    expect(resolveStrayConsole({ reaction: 'warn' })).toEqual({ reaction: 'warn', allow: [] });
  });
});

describe('describeOutput', () => {
  it('joins the arguments the way a reader would recognise them', () => {
    const circular: Record<string, unknown> = {};

    circular['self'] = circular;

    expect(describeOutput('error', ['failed', new TypeError('boom'), { id: 1 }, undefined, circular])).toBe(
      'failed TypeError: boom {"id":1} undefined [object Object]',
    );
  });

  it('writes nothing for a passing assert or a group without a label', () => {
    expect(describeOutput('assert', [true, 'fine'])).toBeUndefined();
    expect(describeOutput('group', [])).toBeUndefined();
    expect(describeOutput('groupCollapsed', [])).toBeUndefined();
    expect(describeOutput('assert', [false, 'broken'])).toBe('Assertion failed broken');
    expect(describeOutput('group', ['section'])).toBe('section');
  });

  it('quotes three lines at most, and cuts a long one', () => {
    const text = describeOutput('log', [`${'x'.repeat(250)}\nsecond\nthird\nfourth`]);

    expect(text?.split('\n')).toEqual([`${'x'.repeat(200)}…`, 'second', 'third']);
  });
});

describe('callerFrame', () => {
  const stackOf = (stack: string) => ({
    captureStackTrace(target: { stack?: string }): void {
      target.stack = stack;
    },
  });

  it('prefers the first frame outside dependencies', () => {
    const stack = 'Error\n    at log (node_modules/pkg/index.js:1:1)\n    at load (src/cart.ts:12:5)';

    expect(callerFrame(undefined, stackOf(stack))).toBe('at load (src/cart.ts:12:5)');
  });

  it('falls back to the direct caller when every frame is a dependency, and says so when there is none', () => {
    expect(callerFrame(undefined, stackOf('Error\n    at x (node:internal/a:1:1)'))).toBe('at x (node:internal/a:1:1)');
    expect(callerFrame(undefined, stackOf('Error'))).toBe('at <unknown>');
  });

  it('reads the stack as it is on a runtime without captureStackTrace', () => {
    expect(callerFrame(undefined, {})).toMatch(/^at /);
  });
});

describe('the guard on a stand-in console', () => {
  let console$: ReturnType<typeof standInConsole>;
  let armedForRealConsole: typeof globalThis.__vitestAutoSpyStrayConsole__;

  beforeEach(() => {
    console$ = standInConsole();
    armedForRealConsole = globalThis.__vitestAutoSpyStrayConsole__;
  });

  afterEach(() => {
    // Only a guard this block armed comes off: the one on the real console belongs to the blocks below.
    // Tests here must not stop the guard themselves: a teardown after this one would stop the real console's.
    if (globalThis.__vitestAutoSpyStrayConsole__ !== armedForRealConsole) {
      stopGuardingConsole();
    }

    globalThis.__vitestAutoSpyStrayConsole__ = armedForRealConsole;
  });

  describe('in a file that runs a test concurrently', () => {
    const concurrentSuite = { tasks: [{ tasks: [{ concurrent: true }] }] };
    const contextOf = (name: string): { task: object } => ({ task: { name, suite: { filepath: 'cart.spec.ts' } } });

    function scopedGuard(): { guard: ReturnType<typeof armConsoleGuard>; around: AroundEachHook } {
      const aroundEach: AroundEachHook[] = [];
      const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

      scopeConsoleWindows(guard, concurrentSuite, { TestRunner: { getSuiteHooks: () => ({ aroundEach }) } });

      const [around] = aroundEach;

      if (around === undefined) {
        throw new Error('no aroundEach was added');
      }

      return { guard, around };
    }

    it('charges a line to the test whose async flow wrote it, not to the window opened last', async () => {
      const { guard, around } = scopedGuard();
      const reports: Record<string, string> = {};
      let secondOpened = (): void => undefined;
      const opened = new Promise<void>((resolve) => {
        secondOpened = resolve;
      });

      await Promise.all([
        around(async () => {
          openConsoleWindow(guard, contextOf('first'));
          await opened;
          call(console$.host, 'log', 'from the first test');
          reports['first'] = thrownBy(() => reportTestConsole(guard));
        }, undefined),
        around(async () => {
          openConsoleWindow(guard, contextOf('second'));
          secondOpened();
          await Promise.resolve();
          reports['second'] = thrownBy(() => reportTestConsole(guard));
        }, undefined),
      ]);

      expect(reports['first']).toContain('"first" wrote to console.log 1 time');
      expect(reports['second']).toBe('');
    });

    it('files what a window did not report: output before it opened, after it closed, and a test whose report never ran', async () => {
      const { guard, around } = scopedGuard();

      await around(async () => {
        call(console$.host, 'log', 'before the window opened');
        openConsoleWindow(guard, contextOf('reported'));
        reportTestConsole(guard);
        call(console$.host, 'log', 'after the report');
      }, undefined);
      await around(async () => {
        openConsoleWindow(guard);
        call(console$.host, 'warn', 'never reported');
      }, undefined);

      const message = thrownBy(() => finishConsoleFile(guard));

      expect(message).toContain('wrote to the console 3 times');
      expect(message).toMatch(/console\.log \(while importing\): before the window opened/);
      expect(message).toMatch(/console\.log \(after its test ended\): after the report/);
      expect(message).toContain(`(during "${expect.getState().currentTestName ?? ''}"): never reported`);
    });

    it('keeps the one slot where the runtime has no async context, the runner no hooks to add to, or no test runs concurrently', () => {
      const aroundEach: AroundEachHook[] = [];
      const runner = { TestRunner: { getSuiteHooks: () => ({ aroundEach }) } };
      const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

      scopeConsoleWindows(guard, concurrentSuite, runner, () => undefined);
      scopeConsoleWindows(guard, { tasks: [{ concurrent: false }] }, runner);
      scopeConsoleWindows(guard, concurrentSuite, {});

      expect(aroundEach).toEqual([]);

      openConsoleWindow(guard, contextOf('a concurrent sibling'));
      call(console$.host, 'log', 'in the slot');

      expect(thrownBy(() => reportTestConsole(guard))).toContain(
        `"${expect.getState().currentTestName ?? ''}" wrote to console.log 1 time`,
      );
    });
  });

  it('stops formatting once the report is full, and keeps counting', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);
    let reads = 0;
    const heavy = {
      get state(): string {
        reads += 1;

        return 'a store state nobody quotes';
      },
    };

    openConsoleWindow(guard);

    for (let i = 0; i < 8; i++) {
      call(console$.host, 'log', heavy);
    }

    // Five quoted, eight counted — and the three past the quota were never serialised.
    expect(reads).toBe(5);
    expect(thrownBy(() => reportTestConsole(guard))).toContain('wrote to the console 8 times');
  });

  it('keeps formatting past the quota while there is an allow list to match against', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: ['noise'] }, console$.host);

    openConsoleWindow(guard);

    for (let i = 0; i < 7; i++) {
      call(console$.host, 'log', i % 2 === 0 ? 'noise' : 'real output');
    }

    expect(thrownBy(() => reportTestConsole(guard))).toContain('wrote to console.log 3 times');

    // Past the quota the text is still built, because only it can answer the allow list — and the
    // call is counted without being quoted.
    openConsoleWindow(guard);

    for (let i = 0; i < 8; i++) {
      call(console$.host, 'log', 'real output');
    }

    const report = thrownBy(() => reportTestConsole(guard));

    expect(report).toContain('wrote to the console 8 times');
    expect(report).toContain('… and 3 more');
  });

  it('forwards every call, and records only what writes', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

    openConsoleWindow(guard);
    call(console$.host, 'log', 'hello');
    call(console$.host, 'assert', true, 'fine');
    call(console$.host, 'time', 'label');

    expect(console$.written).toEqual(['log: hello', 'assert: true fine', 'time: label']);
    expect(thrownBy(() => reportTestConsole(guard))).toMatch(
      /wrote to console\.log 1 time and nothing absorbed it:\n {2}- console\.log: hello/,
    );
  });

  it('lets allowed output through, by substring or by pattern, however the pattern is flagged', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: ['Download the devtools', /^noise \d+$/g] }, console$.host);

    openConsoleWindow(guard);
    call(console$.host, 'info', 'Download the devtools for a better experience');
    call(console$.host, 'warn', 'noise 1');
    call(console$.host, 'warn', 'noise 2');

    expect(() => reportTestConsole(guard)).not.toThrow();
  });

  it('quotes five calls and counts the rest', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

    openConsoleWindow(guard);

    for (let index = 0; index < 7; index += 1) {
      call(console$.host, 'debug', `line ${index}`);
    }

    const message = thrownBy(() => reportTestConsole(guard));

    expect(message).toContain('wrote to the console 7 times');
    expect(message).toContain('line 4');
    expect(message).not.toContain('line 5');
    expect(message).toContain('… and 2 more');
  });

  it('prints instead of failing under the warn grade, through the console it wrapped', () => {
    const guard = armConsoleGuard({ reaction: 'warn', allow: [] }, console$.host);

    openConsoleWindow(guard);
    call(console$.host, 'error', 'unexpected');
    reportTestConsole(guard);

    expect(console$.written.at(-1)).toMatch(/^warn: \[vitest-auto-spy\] ".*" wrote to console\.error 1 time/);
  });

  it('falls back to stderr under the warn grade when the wrapped console has no warn', () => {
    const write = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);

    delete console$.host['warn'];

    const guard = armConsoleGuard({ reaction: 'warn', allow: [] }, console$.host);

    openConsoleWindow(guard);
    call(console$.host, 'error', 'unexpected');
    reportTestConsole(guard);

    expect(write).toHaveBeenCalledWith(expect.stringContaining('nothing absorbed it'));
    write.mockRestore();
  });

  it('puts back what a test left on the console, and nothing it did not change', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);
    const sentinel = console$.host['error'];
    const silent = (): void => undefined;

    openConsoleWindow(guard);
    console$.host['error'] = silent;
    call(console$.host, 'error', 'absorbed');
    restoreConsoleMethods(guard);

    expect(console$.host['error']).toBe(sentinel);
    expect(() => reportTestConsole(guard)).not.toThrow();
  });

  it('reports output outside any test against the file, with the test a skipped teardown left behind', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

    call(console$.host, 'log', 'while importing');
    openConsoleWindow(guard);
    call(console$.host, 'warn', 'inside a test whose afterEach never ran');
    openConsoleWindow(guard);

    const message = thrownBy(() => finishConsoleFile(guard));

    expect(message).toMatch(/^Error: \[vitest-auto-spy\] src\/lib\/stray-console\.spec\.ts wrote to the console 2 times outside any test/);
    expect(message).toContain('console.log (while importing): while importing');
    expect(message).toMatch(/console\.warn \(during ".*"\): inside a test whose afterEach never ran/);
    expect(message).toContain('before any hook — no spy can absorb it');
    expect(message).toContain('Absorb what the test expects — useConsoleSpies() in the describe, then assert consoleWarnSpy');
    expect(message).toMatch(/\nDocs: \S+#_16-console-output-nothing-absorbed$/);
  });

  it('says the output came from the import, and gives the import advice alone', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

    call(console$.host, 'warn', 'from a static block');

    const message = thrownBy(() => finishConsoleFile(guard));

    expect(message).toMatch(/wrote to console\.warn 1 time while the file was being imported and nothing absorbed it/);
    expect(message).toContain('console.warn: from a static block');
    expect(message).toMatch(
      /Written while src\/lib\/stray-console\.spec\.ts was evaluated, before any hook — no spy can absorb it; fix it at src\/lib\/stray-console\.spec\.ts:\d+:\d+\./,
    );
    expect(message).toContain('Under isolate: false it is reported on the first file of the worker that imports that module.');
    expect(message).not.toContain('allow');
    expect(message).not.toContain('Absorb what the test expects');
  });

  it('says the output came from a beforeAll', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

    guard.outsidePhase = 'beforeAll';
    call(console$.host, 'log', 'seeding');

    const message = thrownBy(() => finishConsoleFile(guard));

    expect(message).toMatch(/1 time in a beforeAll, before the tests it prepares and nothing absorbed it/);
    expect(message).toContain('call installConsoleSpies() at the top of the file and assert on it');
  });

  it('says the output came after a test had ended, and starts the next file at its import again', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

    openConsoleWindow(guard);
    reportTestConsole(guard);
    call(console$.host, 'error', 'late');

    const message = thrownBy(() => finishConsoleFile(guard));

    expect(message).toMatch(/1 time after a test had ended — from a callback that outlived it, or an afterAll —/);
    expect(message).toContain('Something the test started finished after it');
    expect(guard.outsidePhase).toBe('import');
  });

  it('keeps the generic subject once calls went unquoted, since their phase is unknown', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

    for (let index = 0; index < 6; index += 1) {
      call(console$.host, 'log', `line ${String(index)}`);
    }

    const message = thrownBy(() => finishConsoleFile(guard));

    expect(message).toContain('outside any test');
    expect(message).toContain('console.log (while importing): line 0');
    expect(message).toContain('… and 1 more');
  });

  it('explains a recognised line from its whole text, past the part the report quotes', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);
    const padding = 'x'.repeat(300);

    call(console$.host, 'warn', `NG0303: ${padding} Find more at https://angular.dev/errors/NG0303`);
    call(console$.host, 'warn', 'NG0303: again Find more at https://angular.dev/errors/NG0303');

    const message = thrownBy(() => finishConsoleFile(guard));

    expect(message).toContain('Likely cause:\n  - Angular explains this error at https://angular.dev/errors/NG0303\n');
    expect(message.match(/Angular explains/g)).toHaveLength(1);
  });

  it('stops recording once the file is over, and puts the console back to the wrappers', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);
    const sentinel = console$.host['log'];

    console$.host['log'] = (): void => undefined;
    finishConsoleFile(guard);
    call(console$.host, 'log', 'between files');

    expect(console$.host['log']).toBe(sentinel);
    expect(() => finishConsoleFile(guard)).not.toThrow();
  });

  it('writes the file-level report to stderr under the warn grade', () => {
    const write = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
    const guard = armConsoleGuard({ reaction: 'warn', allow: [] }, console$.host);

    call(console$.host, 'log', 'while importing');
    finishConsoleFile(guard);

    expect(write).toHaveBeenCalledWith(expect.stringContaining('while the file was being imported'));
    write.mockRestore();
  });

  it('names "this file", and an empty test, when the runner reports neither', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);
    const key: PropertyKey = 'getState';
    const worker: { filepath?: string } = Reflect.get(globalThis, '__vitest_worker__');
    // The file goes first, so both patches are recorded as the nameless file's; the other way round the first
    // reads as a patch another file left behind, and prop-mock says so once a worker has reported before.
    const restoreFile = mockValueProp(worker, 'filepath', undefined);
    const restore = mockValueProp(expect, key, () => ({}));

    openConsoleWindow(guard);
    call(console$.host, 'log', 'in a nameless test');

    const test = thrownBy(() => reportTestConsole(guard));

    call(console$.host, 'log', 'outside');

    const file = thrownBy(() => finishConsoleFile(guard));

    restore();
    restoreFile();

    expect(test).toContain('"" wrote to console.log');
    expect(file).toContain('this file wrote to console.log');
  });

  it('forgets a sentinel the console entry remembered as the real method, and only that', () => {
    const realInfo = (): void => undefined;

    armConsoleGuard({ reaction: 'warn', allow: [] }, console$.host);

    const remembered = new Map([
      ['log', console$.host['log']],
      ['info', realInfo],
    ]);
    const restore = mockValueProp(globalThis, '__vitestAutoSpyConsoleOriginals__', remembered);

    stopGuardingConsole();
    restore();

    expect([...remembered.keys()]).toEqual(['info']);
  });

  it('stops a guard whose console the console entry never touched', () => {
    armConsoleGuard({ reaction: 'warn', allow: [] }, console$.host);

    const restore = mockValueProp(globalThis, '__vitestAutoSpyConsoleOriginals__', undefined);

    expect(() => stopGuardingConsole()).not.toThrow();
    restore();
  });

  it('arms once per console, takes installed console spies off first, and reuses the wrappers', () => {
    const detach = vi.fn();

    const restore = mockValueProp(globalThis, '__vitestAutoSpyDetachConsoleSpies__', detach);

    const first = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);
    const again = armConsoleGuard({ reaction: 'warn', allow: ['x'] }, console$.host);

    restore();

    expect(again).toBe(first);
    expect(first.reaction).toBe('warn');
    expect(detach).toHaveBeenCalledTimes(1);
  });

  it('keeps one wrapper per method, forwards through the adopted replacement and puts it back when the guard stops', () => {
    const options = { reaction: 'throw', allow: [] } as const;
    const guard = armConsoleGuard(options, console$.host);
    const firstError = console$.host['error'];
    const warn = console$.host['warn'];
    const remembered = new Map([['error', firstError]]);
    const restore = mockValueProp(globalThis, '__vitestAutoSpyConsoleOriginals__', remembered);

    onTestFinished(restore);

    const replacement = (...args: unknown[]): void => call({ error: firstError }, 'error', ...args);
    const replacementTime = (): void => undefined;

    console$.host['error'] = replacement;
    finishConsoleFile(guard);
    expect(console$.host['error']).toBe(firstError);

    Object.assign(console$.host, { error: replacement, time: replacementTime });

    const next = armConsoleGuard(options, console$.host);
    const nextError = console$.host['error'];

    expect(next).toBe(guard);
    expect(nextError).toBe(firstError);
    expect(guard.originals.get('error')).toBe(replacement);
    expect(console$.host['warn']).toBe(warn);
    expect(remembered.get('error')).toBe(firstError);

    openConsoleWindow(next);
    call(console$.host, 'error', 'delegated');
    expect(thrownBy(() => reportTestConsole(next))).toContain('wrote to console.error 1 time');
    expect(console$.written).toStrictEqual(['error: delegated']);

    Object.assign(console$.host, { error: firstError, time: undefined });
    finishConsoleFile(next);
    expect(console$.host['error']).toBe(nextError);
    expect(console$.host['time']).toBe(replacementTime);

    stopGuardingConsole();
    expect(console$.host['error']).toBe(replacement);
  });

  it('runs only the latest forwarding replacement however many files replaced the method', () => {
    const options = { reaction: 'throw', allow: [] } as const;
    const guard = armConsoleGuard(options, console$.host);
    const ran: number[] = [];

    for (const file of [1, 2, 3]) {
      finishConsoleFile(guard);

      const previous = console$.host['error'];

      console$.host['error'] = (...args: unknown[]): void => {
        ran.push(file);
        call({ error: previous }, 'error', ...args);
      };
      armConsoleGuard(options, console$.host);
    }

    openConsoleWindow(guard);
    call(console$.host, 'error', 'once');

    expect(ran).toStrictEqual([3]);
    expect(console$.written).toStrictEqual(['error: once']);
    expect(thrownBy(() => reportTestConsole(guard))).toContain('wrote to console.error 1 time');
  });

  it('records through a reference taken before a file replaced the method', () => {
    const options = { reaction: 'throw', allow: [] } as const;
    const guard = armConsoleGuard(options, console$.host);
    const saved = console$.host['error'];

    finishConsoleFile(guard);
    console$.host['error'] = (): void => undefined;
    armConsoleGuard(options, console$.host);
    openConsoleWindow(guard);
    call({ error: saved }, 'error', 'cached reference');

    expect(thrownBy(() => reportTestConsole(guard))).toContain('wrote to console.error 1 time');
  });

  it('leaves removed methods absent and wraps newly available methods on rearm', () => {
    const options = { reaction: 'throw', allow: [] } as const;
    const guard = armConsoleGuard(options, console$.host);
    const firstError = console$.host['error'];
    const count = (): void => undefined;

    finishConsoleFile(guard);
    delete console$.host['error'];
    delete console$.host['time'];
    console$.host['count'] = count;
    armConsoleGuard(options, console$.host);
    call({ error: firstError }, 'error', 'superseded wrapper');
    call(console$.host, 'count', 'added');

    const report = thrownBy(() => finishConsoleFile(guard));

    expect(report).toContain('wrote to console.count 1 time');
    expect(report).not.toContain('superseded wrapper');
    expect(console$.written).toStrictEqual(['error: superseded wrapper']);
    stopGuardingConsole();

    expect(console$.host).not.toHaveProperty('error');
    expect(console$.host).not.toHaveProperty('time');
    expect(console$.host['count']).toBe(count);
  });

  it("routes the DOM environment's own console into the guarded one, with the spec's frame", () => {
    const environment = standInConsole();
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host, environment.host);

    openConsoleWindow(guard);
    call(environment.host, 'error', 'Iframe page loading is disabled');

    expect(console$.written).toEqual(['error: Iframe page loading is disabled']);
    expect(environment.written).toEqual([]);
    expect(guard.inTest.calls[0]?.frame).toContain('stray-console.spec.ts');
    expect(thrownBy(() => reportTestConsole(guard))).toContain('happy-dom');
  });

  it('lets a silent spy on the guarded console absorb what the environment writes, and an allow pattern pass it', () => {
    const environment = standInConsole();
    const guard = armConsoleGuard({ reaction: 'throw', allow: ['allowed'] }, console$.host, environment.host);
    const silent = vi.fn();

    openConsoleWindow(guard);
    call(environment.host, 'warn', 'allowed noise');
    console$.host['error'] = silent;
    call(environment.host, 'error', 'absorbed');
    restoreConsoleMethods(guard);

    expect(silent).toHaveBeenCalledWith('absorbed');
    expect(() => reportTestConsole(guard)).not.toThrow();
  });

  it('writes to the environment console itself where the guarded one has no such method', () => {
    const environment = standInConsole();

    delete console$.host['table'];

    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host, environment.host);

    openConsoleWindow(guard);
    call(environment.host, 'table', 'rows');

    expect(environment.written).toEqual(['table: rows']);
    expect(() => reportTestConsole(guard)).not.toThrow();
  });

  it('gives the environment console back when the guard stops, and when a guard for another console replaces it', () => {
    const environment = standInConsole();
    const error = environment.host['error'];

    armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host, environment.host);

    expect(environment.host['error']).not.toBe(error);

    const next = standInConsole();
    const replacing = armConsoleGuard({ reaction: 'throw', allow: [] }, next.host, environment.host);

    openConsoleWindow(replacing);
    call(environment.host, 'error', 'once');

    expect(thrownBy(() => reportTestConsole(replacing))).toContain('once');

    expect(console$.written).toEqual([]);
    expect(next.written).toEqual(['error: once']);

    stopGuardingConsole();

    expect(environment.host['error']).toBe(error);
  });

  it('adds the console-entry advice once that entry is loaded in the worker', () => {
    const reset = vi.fn();

    const restore = mockValueProp(globalThis, '__vitestAutoSpyResetConsoleSpies__', reset);

    const message = describeStrayConsole({ calls: [], total: 1 }, 'a test');

    restore();

    // Not loaded, rather than whatever an earlier file of a shared worker left in the slot.
    const restoreUnloaded = mockValueProp(globalThis, '__vitestAutoSpyResetConsoleSpies__', undefined);
    const withoutEntry = describeStrayConsole({ calls: [], total: 1 }, undefined);

    restoreUnloaded();

    expect(message).toMatch(/Importing vitest-auto-spy\/console installs nothing under strayConsole/);
    expect(message).toContain('useConsoleSpies() in the describe, then assert its spies');
    expect(withoutEntry).not.toMatch(/installs nothing/);
  });

  it("reads a call recorded without a phase as a test's, and tags it with nothing", () => {
    const imported = { method: 'log', text: 'at import', frame: 'at a', test: undefined, phase: 'import' as const };
    const unphased = { method: 'log', text: 'by hand', frame: 'at b', test: undefined };
    const message = describeStrayConsole({ calls: [imported, unphased], total: 2 }, undefined, 'a.spec.ts');

    expect(message).toContain('console.log (while importing): at import');
    expect(message).toContain('console.log: by hand');
    expect(message).toContain('Absorb what the test expects');
  });

  it('names the spy that absorbs each method, and a silent vi.spyOn for a method the entry has none for', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

    openConsoleWindow(guard);
    call(console$.host, 'error', 'failed');
    call(console$.host, 'warn', 'careful');
    call(console$.host, 'table', 'rows');

    const message = thrownBy(() => reportTestConsole(guard));

    expect(message).toContain(
      'Absorb what the test expects — useConsoleSpies() in the describe, then assert consoleErrorSpy and consoleWarnSpy; ' +
        "vi.spyOn(console, 'table').mockImplementation(() => undefined) — or fix the code if the output is a defect.",
    );
    expect(message).not.toContain('allow');
  });

  it('names only a silent vi.spyOn when no method written has an entry spy', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

    openConsoleWindow(guard);
    call(console$.host, 'table', 'rows');

    const message = thrownBy(() => reportTestConsole(guard));

    expect(message).toContain("Absorb what the test expects — vi.spyOn(console, 'table').mockImplementation(() => undefined) — or fix");
    expect(message).not.toContain('installConsoleSpies');
  });

  it('says a vi.spyOn with no implementation calls through, and nothing else, when that is what printed', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

    openConsoleWindow(guard);
    vi.spyOn(console$.host as { error: () => void }, 'error');
    call(console$.host, 'error', 'still printed');
    restoreConsoleMethods(guard);

    const message = thrownBy(() => reportTestConsole(guard));

    expect(message).toContain("vi.spyOn(console, 'error') calls through — add .mockImplementation(() => undefined).");
    expect(message).not.toContain('Absorb');
  });

  it('keeps a link the cut dropped from a long line', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

    openConsoleWindow(guard);
    call(console$.host, 'warn', `NG0912: ${'x'.repeat(250)} Find more at https://angular.dev/errors/NG0912.`);
    call(console$.host, 'warn', `short\n2\n3\n4 https://example.test/a`);

    const message = thrownBy(() => reportTestConsole(guard));

    expect(message).toContain(`${'x'.repeat(192)}… https://angular.dev/errors/NG0912\n`);
    expect(message).toContain('3 https://example.test/a\n');
  });

  it('offers the allow list only for a line a dependency wrote while it was imported', () => {
    const imported = (frame: string, text: string) => ({ method: 'warn', text, frame, test: undefined, phase: 'import' as const });
    const dependency = describeStrayConsole(
      { calls: [imported('at init (/app/node_modules/ui-kit/chip.js:3:7)', 'NG0912: collision')], total: 1 },
      undefined,
      '/app/a.spec.ts',
    );
    const generic = describeStrayConsole(
      { calls: [imported('at /app/node_modules/x/index.js:1:1', 'noise')], total: 1 },
      undefined,
      'a.spec.ts',
    );
    const unknown = describeStrayConsole({ calls: [imported('at <unknown>', 'noise')], total: 1 }, undefined, 'a.spec.ts');

    expect(dependency).toContain('Written while /app/node_modules/ui-kit/chip.js was evaluated');
    expect(dependency).toContain('That code is a dependency: `strayConsole: { allow: [/NG0912/] }` lets this line through.');
    expect(generic).toContain('`strayConsole: { allow: [/…/] }`');
    expect(unknown).toContain('Written while a module was evaluated, before any hook — no spy can absorb it; fix the line that wrote it.');
    expect(unknown).not.toContain('allow');
  });

  it('names the file each call came from, and says why a report landed on a later file', () => {
    const late = { method: 'log', text: 'late', frame: 'at a', test: undefined, phase: 'afterTest' as const, file: '/r/a.spec.ts' };
    const carried = describeStrayConsole({ calls: [late], total: 1 }, undefined, '/r/b.spec.ts');
    const mixed = describeStrayConsole(
      {
        calls: [
          late,
          { ...late, file: '/r/b.spec.ts', test: 't' },
          { method: 'log', text: 'late', frame: 'at a', test: undefined, phase: 'test' as const },
        ],
        total: 3,
      },
      undefined,
      '/r/b.spec.ts',
    );

    expect(carried).toMatch(/^\[vitest-auto-spy\] \/r\/a\.spec\.ts wrote to console\.log 1 time after a test had ended/);
    expect(carried).toContain('It is reported at the end of /r/b.spec.ts: the file-end check of /r/a.spec.ts did not run.');
    expect(mixed).toContain('console.log (after its test ended, in /r/a.spec.ts): late');
    expect(mixed).toContain('console.log (during "t"): late');
    expect(mixed).toContain('  - console.log: late\n');
    expect(mixed).not.toContain('It is reported at the end');
  });

  it('hands the file report to a caller that sweeps it, and nothing when the file wrote nothing', () => {
    const guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);

    expect(closeConsoleFile(guard)).toBeUndefined();

    guard.recording = true;
    call(console$.host, 'log', 'at import');

    const report = closeConsoleFile(guard);

    expect(thrownBy(() => report?.())).toContain('wrote to console.log 1 time while the file was being imported');
  });

  it('forgets a guard that was never armed without complaint', () => {
    globalThis.__vitestAutoSpyStrayConsole__ = undefined;
    stopGuardingConsole();

    expect(globalThis.__vitestAutoSpyStrayConsole__).toBeUndefined();
  });
});

describe('environmentConsole', () => {
  it("is the worker's own console, which the runner swapped for the one on globalThis", async () => {
    const { default: own } = await import('node:console');

    expect(environmentConsole()).toBe(own);
  });

  it('is nothing where the runner left the console alone, or the runtime cannot hand the builtin over', () => {
    const lookup = vi.spyOn(process, 'getBuiltinModule').mockReturnValue(console);

    expect(environmentConsole()).toBeUndefined();

    lookup.mockReturnValue(undefined);

    expect(environmentConsole()).toBeUndefined();
    lookup.mockRestore();
  });
});

describe('watchStrayConsole', () => {
  it('registers nothing when the reaction is off', () => {
    expect(watchStrayConsole('off')).toBeUndefined();
    expect(watchStrayConsole(undefined)).toBeUndefined();
  });
});

// These blocks arm the guard on the real console during collection; each relies on the one before it.
describe('the guard on the real console, in file order', { shuffle: false }, () => {
  describe('a nested beforeAll that runs after a test of the file', () => {
    const console$ = standInConsole();
    let armed: typeof globalThis.__vitestAutoSpyStrayConsole__;
    let guard: ReturnType<typeof armConsoleGuard>;

    it('ends a test first', () => {
      armed = globalThis.__vitestAutoSpyStrayConsole__;
      guard = armConsoleGuard({ reaction: 'throw', allow: [] }, console$.host);
      openConsoleWindow(guard);
      reportTestConsole(guard);

      expect(guard.outsidePhase).toBe('afterTest');
    });

    describe('inner', () => {
      let message = '';

      beforeAll(() => {
        call(console$.host, 'log', 'seeding');
        message = thrownBy(() => finishConsoleFile(guard));
        stopGuardingConsole();
        globalThis.__vitestAutoSpyStrayConsole__ = armed;
      });

      it('is reported as a beforeAll, not as a callback after the test', () => {
        expect(message).toContain('1 time in a beforeAll, before the tests it prepares');
      });
    });
  });

  describe('guardStrayConsole, registered on its own', () => {
    guardStrayConsole('throw');

    it('absorbs what a silent spy takes', () => {
      vi.spyOn(console, 'warn').mockImplementation(() => undefined);

      console.warn('absorbed');
    });

    it.fails('fails a test that prints', () => {
      failsWith(/fails a test that prints" wrote to console\.info 1 time and nothing absorbed it/);
      console.info('printed');
    });
  });

  describe('guardStrayConsole, off', () => {
    it('registers nothing, which is why it can be called from inside a test', () => {
      expect(() => guardStrayConsole('off')).not.toThrow();
    });
  });

  describe('setupAutoSpy({ strayConsole: "throw" })', () => {
    setupAutoSpy({ duplicateCopies: 'off', strayConsole: 'throw' });

    it.fails('fails the test that printed', () => {
      failsWith(/fails the test that printed" wrote to console\.error 1 time/);
      console.error('nobody asserted on this');
    });

    it.fails('counts a vi.spyOn with no implementation, which calls through and prints', () => {
      failsWith(/calls through and prints" wrote to console\.error 1 time/);
      // eslint-disable-next-line vitest-auto-spy/no-passthrough-console-spy -- the passthrough spy is the case under test
      const spy = vi.spyOn(console, 'error');

      // eslint-disable-next-line vitest-auto-spy/no-self-called-spy -- the spec's own print is what the guard must count
      console.error('still printed');

      expect(spy).toHaveBeenCalledWith('still printed');
    });

    it('absorbs a vi.spyOn that replaces the implementation', () => {
      const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      console.error('absorbed');

      expect(spy).toHaveBeenCalledWith('absorbed');
    });

    it('absorbs the console-entry spies a test installs, and takes them off after it', async () => {
      const { consoleErrorSpy, installConsoleSpies } = await import('../console');

      expect(console.error).not.toBe(consoleErrorSpy);

      installConsoleSpies();
      console.error('absorbed by the entry');

      expect(consoleErrorSpy).toHaveBeenCalledWith('absorbed by the entry');
    });

    it('found the console-entry spies gone once that test was over', async () => {
      const { consoleErrorSpy } = await import('../console');

      expect(console.error).not.toBe(consoleErrorSpy);
    });

    it.fails('fails on a library warning, which is console output like any other', () => {
      failsWith(/console output like any other" wrote to console\.warn 1 time/);
      console.warn('[vitest-auto-spy] a misconfiguration report');
    });

    it.fails("fails on what the DOM environment wrote through the console it captured at start-up, not the runner's", () => {
      failsWith(/not the runner's" wrote to console\.error 1 time/);
      appendRefusedFrameOrNavigate();
    });

    it("absorbs that output in the test's console spies, which can assert on it", async () => {
      const { consoleErrorSpy, installConsoleSpies } = await import('../console');

      installConsoleSpies();
      appendRefusedFrameOrNavigate();

      expect(consoleErrorSpy).toHaveBeenCalledTimes(1);
    });
  });

  /** The line each DOM environment writes for itself: happy-dom refusing an iframe, jsdom refusing to navigate. */
  function appendRefusedFrameOrNavigate(): void {
    const happyDOM: { settings: object } | undefined = Reflect.get(window, 'happyDOM');

    if (happyDOM === undefined) {
      window.location.assign('https://example.com/elsewhere');

      return;
    }

    mockValueProp(happyDOM.settings, 'disableIframePageLoading', true);

    const frame = document.createElement('iframe');

    frame.src = 'https://example.com/frame';
    document.body.append(frame);
    frame.remove();
  }
});
