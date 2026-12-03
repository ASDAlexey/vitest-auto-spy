/**
 * Stray-timer tracking against Bun's native fake timers.
 *
 * Bun fakes the clock underneath the global `setTimeout` instead of assigning over it, so the
 * tracking wrapper still sees every fake timer; `useRealTimers()` must not leave them counted.
 */
import { afterAll, afterEach, beforeAll, describe, expect, it, jest } from 'bun:test';

import { type StopTrackingTimers, cancelStrayTimers, countStrayTimers, describeStrayTimers, trackStrayTimers } from '../lib/stray-timers';

function sweep(): { cancelled: number; reported: number } {
  const reported = describeStrayTimers().length;

  return { cancelled: cancelStrayTimers(), reported };
}

describe('trackStrayTimers with bun:test fake timers', () => {
  let stop: StopTrackingTimers;

  beforeAll(() => {
    stop = trackStrayTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    cancelStrayTimers();
  });

  afterAll(() => stop());

  it('stops counting a fake timeout once useRealTimers() discards it', () => {
    jest.useFakeTimers();
    setTimeout(() => undefined, 1000);

    jest.useRealTimers();

    expect(countStrayTimers()).toBe(0);
    expect(sweep()).toEqual({ cancelled: 0, reported: 0 });
  });

  it('stops counting a fake interval once useRealTimers() discards it', () => {
    jest.useFakeTimers();
    setInterval(() => undefined, 50);

    jest.useRealTimers();

    expect(countStrayTimers()).toBe(0);
    expect(sweep()).toEqual({ cancelled: 0, reported: 0 });
  });

  it('still counts and sweeps a real timeout scheduled after useRealTimers()', () => {
    jest.useFakeTimers();
    setTimeout(() => undefined, 1000);
    jest.useRealTimers();

    setTimeout(() => undefined, 60_000);

    expect(countStrayTimers()).toBe(1);
    expect(sweep()).toEqual({ cancelled: 1, reported: 1 });
    expect(countStrayTimers()).toBe(0);
  });
});
