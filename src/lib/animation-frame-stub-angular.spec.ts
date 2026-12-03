import { ChangeDetectionStrategy, Component, effect, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';

import '../index';
import { stubAnimationFrame } from './animation-frame-stub';
import { restoreMockedProps } from './prop-mock';

@Component({ selector: 'app-measured-panel', template: '{{ width() }}', changeDetection: ChangeDetectionStrategy.OnPush })
class MeasuredPanelComponent {
  readonly columns = signal(1);
  readonly width = signal(0);

  constructor() {
    effect(() => {
      const columns = this.columns();

      requestAnimationFrame(() => this.width.set(columns * 10));
    });
  }
}

describe('stubAnimationFrame under zoneless Angular', () => {
  afterEach(() => {
    restoreMockedProps();
  });

  it("explains Angular's refusal when an 'immediate' frame runs inside the signal write that dirtied an effect", async () => {
    stubAnimationFrame();

    const fixture = TestBed.createComponent(MeasuredPanelComponent);

    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toBe('10');

    let thrown: unknown;

    try {
      fixture.componentInstance.columns.set(2);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toMatchObject({
      message: expect.stringContaining("Use stubAnimationFrame({ mode: 'queued' }) and call flush() after the change."),
      cause: new Error('Schedulers cannot synchronously execute watches while scheduling.'),
    });
  });

  it("runs the same component in 'queued' mode, with the component's own frame on flush()", async () => {
    const frames = stubAnimationFrame({ mode: 'queued' });
    const fixture = TestBed.createComponent(MeasuredPanelComponent);

    await fixture.whenStable();
    frames.flush();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toBe('10');

    fixture.componentInstance.columns.set(2);
    await fixture.whenStable();
    frames.flush();
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toBe('20');
  });

  it('passes on any other error a frame throws in immediate mode untouched', () => {
    stubAnimationFrame();

    const failure = new Error('layout failed');

    expect(() =>
      requestAnimationFrame(() => {
        throw failure;
      }),
    ).toThrow(failure);
    expect(() =>
      requestAnimationFrame(() => {
        throw 'Schedulers cannot synchronously execute watches while scheduling';
      }),
    ).toThrow('Schedulers cannot synchronously execute watches while scheduling');
  });
});
