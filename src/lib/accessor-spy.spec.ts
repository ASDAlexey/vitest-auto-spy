import { beforeAll, describe, expect, it, vi } from 'vitest';

import { createAccessorsSpies } from './accessor-spy';
import { createSpyFromClass } from './create-spy-from-class';
import { registerMockAdapter } from './mock-adapter';
import { vitestMockAdapter } from './vitest-adapter';

beforeAll(() => {
  registerMockAdapter(vitestMockAdapter);
});

describe('the accessorSpies bag', () => {
  it('is reachable but stays out of keys, spreads and equality', () => {
    const double: Record<string, unknown> = { load: 'kept' };

    createAccessorsSpies(double, ['name'], ['name']);

    expect(Object.keys(double)).toEqual(['load']);
    expect({ ...double }).toEqual({ load: 'kept' });
    expect(double).toEqual({ load: 'kept' });
    expect(Object.getOwnPropertyDescriptor(double, 'accessorSpies')).toMatchObject({
      enumerable: false,
      writable: true,
      configurable: true,
    });
    expect(double['accessorSpies']).toHaveProperty('getters.name');
  });

  it('stays out of keys on a double with no spied accessors, too', () => {
    const double: Record<string, unknown> = {};

    createAccessorsSpies(double, [], []);

    expect(Object.keys(double)).toEqual([]);
    expect(double['accessorSpies']).toEqual({ getters: {}, setters: {} });
  });

  it.each(['level', '__proto__'] as const)('records writes to the non-enumerable standalone setter %s', (name) => {
    const original = vi.fn<(value: number) => void>();
    class Sink {
      set [name](value: number) {
        original(value);
      }
    }

    const double = createSpyFromClass(Sink, { settersToSpyOn: [name] });
    const setter = double.accessorSpies.setters[name];

    expect(Object.getOwnPropertyDescriptor(double, name)).toMatchObject({
      set: setter,
      configurable: true,
      enumerable: false,
    });
    expect(setter).not.toHaveBeenCalled();
    double[name] = 8;
    expect(setter).toHaveBeenCalledExactlyOnceWith(8);
    expect(original).not.toHaveBeenCalled();
  });
});
