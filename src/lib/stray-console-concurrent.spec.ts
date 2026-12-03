/**
 * The stray-console guard under `test.concurrent`: each line is charged to the test whose async
 * flow wrote it, not to whichever test opened its window last. The two tests gate each other, so
 * this file deadlocks under a runner that cannot overlap them.
 */
/* eslint-disable vitest-auto-spy/no-console-in-spec -- the stray-console guard is the subject: these tests print on purpose */
import { afterAll, describe, expect, it } from 'vitest';

import { guardStrayConsole, stopGuardingConsole } from './stray-console';

// Silenced before the guard wraps it, so the output the failing test forwards stays out of the log.
const realInfo = console.info;

console.info = (): void => undefined;

afterAll(() => {
  stopGuardingConsole();
  console.info = realInfo;
});

guardStrayConsole('throw');

const failures = new Map<string, string>();
let secondOpened = (): void => undefined;
let firstFinished = (): void => undefined;
const opened = new Promise<void>((resolve) => {
  secondOpened = resolve;
});
const finished = new Promise<void>((resolve) => {
  firstFinished = resolve;
});

describe('two tests in flight at once', { concurrent: true }, () => {
  it.fails('writes while its sibling is open', async ({ onTestFailed, onTestFinished, task }) => {
    onTestFailed(() => {
      failures.set(task.name, (task.result?.errors ?? []).map((error) => String(error.message)).join(' | '));
    });
    onTestFinished(firstFinished);
    await opened;
    console.info('written by the first test');
  });

  it('opens after it and writes nothing, staying open until the first test has been judged', async () => {
    secondOpened();
    await finished;
  });
});

describe('after the overlap', () => {
  it('charged the line to the test that wrote it, and only to that test', () => {
    expect([...failures.keys()]).toEqual(['writes while its sibling is open']);
    expect(failures.get('writes while its sibling is open')).toMatch(
      /"two tests in flight at once > writes while its sibling is open" wrote to console\.info 1 time/,
    );
  });
});
