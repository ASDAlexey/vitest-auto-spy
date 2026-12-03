/* eslint-disable vitest-auto-spy/prefer-render-shallow -- the frames under test are requested while TestBed.createComponent runs */
import { ChangeDetectionStrategy, Component, effect, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import '../index';
import { stubAnimationFrame } from './animation-frame-stub';
import { restoreMockedProps } from './prop-mock';
import { type StopTrackingTimers, countStrayTimers, describeStrayTimers, trackStrayTimers } from './stray-timers';

@Component({ selector: 'app-measured-panel', template: '{{ width() }}', changeDetection: ChangeDetectionStrategy.OnPush })
class MeasuredPanelComponent {
  readonly width = signal(0);

  constructor() {
    effect(function measureAfterLayout(this: void) {
      requestAnimationFrame(() => undefined);
    });
  }
}

@Component({ selector: 'app-tidy-panel', template: '', changeDetection: ChangeDetectionStrategy.OnPush })
class TidyPanelComponent {
  constructor() {
    effect((onCleanup) => {
      const frame = requestAnimationFrame(() => undefined);

      onCleanup(() => cancelAnimationFrame(frame));
    });
  }
}

describe('trackStrayTimers under zoneless Angular', () => {
  let stop: StopTrackingTimers | undefined;

  afterEach(() => {
    stop?.();
    stop = undefined;
    restoreMockedProps();
  });

  it("records the scheduler's timeout and frame race at createComponent, and drops both once the fixture is stable", async () => {
    stop = trackStrayTimers();

    const fixture = TestBed.createComponent(MeasuredPanelComponent);

    expect(describeStrayTimers().map(({ kind, frames }) => [kind, frames[0]])).toEqual([
      ['timeout', expect.stringContaining('new MeasuredPanelComponent')],
      ['frame', expect.stringContaining('new MeasuredPanelComponent')],
    ]);

    await fixture.whenStable();

    expect(describeStrayTimers().map(({ kind, frames }) => [kind, frames[0]])).toEqual([
      ['frame', expect.stringContaining('measureAfterLayout')],
    ]);
  });

  it("drops the scheduler's race when the testing module is torn down before the fixture was stable", () => {
    stop = trackStrayTimers();

    TestBed.createComponent(MeasuredPanelComponent);
    TestBed.resetTestingModule();

    expect(countStrayTimers()).toBe(0);
  });

  it("keeps a component's own uncancelled frame after the fixture is destroyed", async () => {
    stop = trackStrayTimers();

    const fixture = TestBed.createComponent(MeasuredPanelComponent);

    await fixture.whenStable();
    fixture.destroy();

    expect(countStrayTimers()).toBe(1);
  });

  it('leaves that frame alone when ignore names the code that requested it', async () => {
    stop = trackStrayTimers(undefined, { ignore: ['measureAfterLayout'] });

    const fixture = TestBed.createComponent(MeasuredPanelComponent);

    await fixture.whenStable();

    expect(countStrayTimers()).toBe(0);
  });

  it('forgets a frame the effect cancels in onCleanup once the fixture is destroyed', async () => {
    stop = trackStrayTimers();

    const fixture = TestBed.createComponent(TidyPanelComponent);

    await fixture.whenStable();

    expect(countStrayTimers()).toBe(1);

    fixture.destroy();

    expect(countStrayTimers()).toBe(0);
  });

  it("keeps every frame off the tracking when a 'queued' stub is installed before createComponent", async () => {
    stop = trackStrayTimers();

    const frames = stubAnimationFrame({ mode: 'queued' });
    const fixture = TestBed.createComponent(MeasuredPanelComponent);

    await fixture.whenStable();

    expect(frames.pending).toBe(1);
    expect(countStrayTimers()).toBe(0);
  });
});
