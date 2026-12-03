import { beforeAll, describe, expect, it } from 'vitest';

import { registerMockAdapter } from './mock-adapter';
import { mockDeep } from './mock-deep';
import { asSpy } from './spy-typing';
import { vitestMockAdapter } from './vitest-adapter';

beforeAll(() => {
  registerMockAdapter(vitestMockAdapter);
});

interface Query {
  where: Where;
  limit(count: number): Query;
  run(): Promise<string[]>;
}

interface Where {
  (field: string): Where;
  limit(count: number): Query;
}

interface Counter {
  (): number;
  total(): number;
}

interface Api {
  repo: { query: Query; count: Counter };
}

describe('mockDeep spy methods that return the spy', () => {
  it('returns the node from mockReturnValue, so the chain reaches its children', () => {
    const api = mockDeep<Api>();
    const configured = api.repo.count.mockReturnValue(3);

    expect(configured).toBe(api.repo.count);
    expect(configured()).toBe(3);

    asSpy<Counter>(configured).total.mockReturnValue(7);

    expect(api.repo.count.total()).toBe(7);
  });

  it('returns the node from mockImplementation, mockResolvedValue and their once variants', async () => {
    const api = mockDeep<Api>();
    const { run } = api.repo.query;

    expect(run.mockImplementation(async () => ['a'])).toBe(run);
    expect(run.mockResolvedValueOnce(['b'])).toBe(run);
    expect(run.mockResolvedValue(['c'])).toBe(run);
    expect(run.mockReturnValueOnce(Promise.resolve(['d'])).mockClear()).toBe(run);

    await expect(run()).resolves.toEqual(['b']);
    await expect(run()).resolves.toEqual(['d']);
    await expect(run()).resolves.toEqual(['c']);
  });

  it('keeps selfReturning on a node reached through a configuring call', () => {
    const query = mockDeep<Query>({}, { selfReturning: true });
    const where = query.where.mockName('where');

    expect(where('id')).toBe(query.where);
    expect(where('id').limit(1)).toBe(query.where.limit);
    expect(query.where.limit).toHaveBeenCalledWith(1);
  });

  it('keeps answering whatever a method returns when it is not the spy', () => {
    const api = mockDeep<Api>();
    const implementation = (): number => 5;

    api.repo.count.mockImplementation(implementation);

    expect(api.repo.count.getMockImplementation()).toBe(implementation);
    expect(api.repo.count.getMockName()).toBe('mockDeep.repo.count');
  });
});
