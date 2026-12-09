import { of, timer } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';

import { advanceTimers, setupFakeTimers } from './fake-timers';
import { setupAutoSpy } from './setup-auto-spy';
import { expectUnhandledObservableErrors } from './stray-timers';

const error = new TypeError('Cannot reconnect without a stream');

function failReconnect(): never {
  throw error;
}

function failAfterDelay(): Promise<void> {
  timer(100).subscribe(failReconnect);

  return advanceTimers(100);
}

describe(setupAutoSpy, () => {
  setupAutoSpy({ strayTimers: true });

  it.fails('fails a real-timer test on an exception in a subscribe callback', () => {
    of(0).subscribe(failReconnect);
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
