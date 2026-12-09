import { of, timer } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { advanceTimers, setupFakeTimers, withFakeTimers } from './fake-timers';
import { setupAutoSpy } from './setup-auto-spy';
import { expectUnhandledObservableErrors, flushUnhandledObservableErrors } from './stray-timers';

const error = new TypeError('Cannot reconnect without a stream');

function failReconnect(): never {
  throw error;
}

function failAfterDelay(): Promise<void> {
  timer(100).subscribe(failReconnect);

  return advanceTimers(100);
}

describe(setupAutoSpy, () => {
  setupAutoSpy({ preset: 'strict', strayTimers: true });

  it.fails('fails a real-timer test on an exception in a subscribe callback', () => {
    of(0).subscribe(failReconnect);
  });

  it.fails('fails after a temporary fake clock has already been restored', () => withFakeTimers(failAfterDelay));

  it('retains the original exception once after restoring a temporary clock', async () => {
    await withFakeTimers(failAfterDelay);
    const { clearInterval, clearTimeout, setInterval, setTimeout } = globalThis;

    expect(flushUnhandledObservableErrors({ clearInterval, clearTimeout, setInterval, setTimeout })).toStrictEqual([]);
    expect(expectUnhandledObservableErrors([error])[0]?.error).toBe(error);
    expect(expectUnhandledObservableErrors()).toStrictEqual([]);
  });

  describe('with scoped fake timers', () => {
    setupFakeTimers();

    it.fails('fails when advancing time leaves a pending subscribe exception', failAfterDelay);

    it('lets a test consume an expected subscribe exception', async () => {
      await failAfterDelay();

      expect(expectUnhandledObservableErrors([error])[0]?.error).toBe(error);
    });
  });

  it('restores the real clock after the scoped tests', () => {
    expect(vi.isFakeTimers()).toBe(false);
  });
});
