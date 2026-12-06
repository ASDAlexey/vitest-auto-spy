import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { ArgsMap } from './args-map';
import { serializeMatchKey, serializePrimitive } from './serialize-args';

// Under isolate: false an earlier file may have evaluated args-map against the real serializer.
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock('./serialize-args', async (importOriginal) => {
  const real = await importOriginal<typeof import('./serialize-args')>();

  return { ...real, serializeMatchKey: vi.fn(real.serializeMatchKey), serializePrimitive: vi.fn(real.serializePrimitive) };
});

describe('ArgsMap fast paths', () => {
  beforeEach(() => {
    vi.mocked(serializeMatchKey).mockClear();
    vi.mocked(serializePrimitive).mockClear();
  });

  it('renders a deep argument list through the deep serializer', () => {
    const map = new ArgsMap();
    map.set([{ id: 1 }, 'a'], 'object');

    expect(map.get([{ id: 1 }, 'a'])).toBe('object');
    expect(serializeMatchKey).toHaveBeenCalledTimes(2);
  });

  it('answers a single primitive argument without rendering a key', () => {
    const map = new ArgsMap();
    const args = [1, 0, 'id', null, undefined, true];
    args.forEach((arg, index) => map.set([arg], index));
    vi.mocked(serializePrimitive).mockClear();

    expect(args.map((arg) => map.get([arg]))).toEqual([0, 1, 2, 3, 4, 5]);
    expect(serializePrimitive).not.toHaveBeenCalled();
    expect(serializeMatchKey).not.toHaveBeenCalled();
  });

  it('renders an argument list of only primitives without the deep serializer', () => {
    const map = new ArgsMap();
    map.set([1, 'a'], 'pair');

    expect(map.get([1, 'a'])).toBe('pair');
    expect(map.configuredFor([1, 'a'])).toBe('pair');
    expect(map.get([1, 'b'])).toBeUndefined();
    expect(serializeMatchKey).not.toHaveBeenCalled();
  });
});
