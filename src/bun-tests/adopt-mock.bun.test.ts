/**
 * `adoptMock` on Bun's own `mock()`: the mock a `mock.module` factory would build keeps its history,
 * and answers what it answered before until the test configures it.
 */
import { describe, expect, it, mock } from 'bun:test';

import { adoptMock, createDeferred, moduleNamespace, resetAutoSpy } from '../bun';

describe('adoptMock on bun:test', () => {
  it('takes over a mock in place, keeping its calls and its implementation', () => {
    const load = mock((id: number) => `real ${id}`);

    load(0);

    const adopted = adoptMock(load);

    expect(Object.is(adopted, load)).toBe(true);
    expect(load(1)).toBe('real 1');

    adopted.calledWith(2).mockReturnValue('two');

    expect(load(2)).toBe('two');
    expect(load).toHaveBeenCalledTimes(3);
  });

  it('keeps mock.settledResults aligned with the calls recorded before adoption', async () => {
    const reason = new Error('boom');
    const deferred = createDeferred<number>();
    const load = mock((id: number): number | Promise<number> => {
      if (id === 1) {
        throw reason;
      }

      return id === 2 ? deferred.promise : id;
    });

    load(0);
    expect(() => load(1)).toThrow('boom');
    const pending = load(2);

    const adopted = adoptMock(load);

    adopted.calledWith(3).mockReturnValue(30);
    load(3);

    expect(adopted.mock.settledResults).toEqual([
      { type: 'fulfilled', value: 0 },
      { type: 'rejected', value: reason },
      { type: 'incomplete', value: undefined },
      { type: 'fulfilled', value: 30 },
    ]);

    deferred.resolve(20);
    await pending;

    expect(adopted.mock.settledResults[2]).toEqual({ type: 'fulfilled', value: 20 });
  });

  it('reverts to the previous implementation on resetAutoSpy', () => {
    const load = mock((id: number) => `real ${id}`);

    adoptMock(load).calledWith(5).mockReturnValue('five');

    expect(load(5)).toBe('five');

    resetAutoSpy(load);

    expect(load(5)).toBe('real 5');
  });

  it('runs the kept implementation and a passthrough export with the receiver of the call', () => {
    const label = mock(function label(this: { name: string }): string {
      return this.name;
    });

    adoptMock(label);

    const namespace = moduleNamespace(
      {
        shout(this: { name: string }): string {
          return this.name.toUpperCase();
        },
      },
      { passthrough: true },
    );

    const ada = { name: 'ada', label };

    expect(ada.label()).toBe('ada');
    expect(namespace.shout.call({ name: 'ada' })).toBe('ADA');
  });
});
