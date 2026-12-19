import type { PerfProject, PerfVitest } from './perf-reporter';

export const CI_SHARD = { index: 2, count: 3 };

export const vitestInit = (projects: readonly PerfProject[]): PerfVitest => ({
  config: { root: '/repo' },
  state: { transformTime: 0 },
  projects,
});

export const ELU_SUITE = {
  'package.json': '{"type":"module"}',
  'vitest.config.mjs': `export default { test: {
    pool: 'vmThreads', maxWorkers: 1, runner: './perf-elu-runner.js', reporters: ['default', './perf-reporter.js']
  } };`,
  'serial.test.js': `
    import { performance } from 'node:perf_hooks';
    import { setTimeout as wait } from 'node:timers/promises';
    import { afterAll, beforeAll, beforeEach, describe, test, vi } from 'vitest';

    describe('with a slow hook and a controlled clock', () => {
      let active = 0;
      let idle = 0;
      const block = () => { active += 120; };
      beforeAll(() => {
        vi.spyOn(performance, 'now').mockImplementation(() => active + idle);
        vi.spyOn(performance, 'eventLoopUtilization').mockImplementation((baseline) => {
          const activeDelta = active - (baseline?.active ?? 0);
          const idleDelta = idle - (baseline?.idle ?? 0);
          return { active: activeDelta, idle: idleDelta, utilization: activeDelta / (activeDelta + idleDelta) || 0 };
        });
      });
      afterAll(() => vi.restoreAllMocks());
      beforeEach(async () => {
        // The reporter's case filter also needs a slow Vitest diagnostic.
        await wait(120);
        block();
      });

      test('short callback', () => {});
      test('waits', async () => {
        await Promise.resolve();
        active += 15;
        idle += 120;
      });
      test('blocks', block);
    });
    test('waits on a real timer', () => wait(135));
  `,
  'attempts.test.js': `
    import { setTimeout as wait } from 'node:timers/promises';
    import { test } from 'vitest';
    test('retry configured', { retry: 1 }, () => wait(115));
    test('repeated', { repeats: 1 }, () => wait(115));
    test.fails('rejects', async () => {
      await wait(115);
      throw new Error('expected');
    });
  `,
  'mixed.test.js': `
    import { setTimeout as wait } from 'node:timers/promises';
    import { describe, test } from 'vitest';
    describe('outer', () => {
      describe.concurrent('one', () => {
        test('sequential child', { concurrent: false }, () => wait(115));
      });
      describe.concurrent('two', () => {
        test('another sequential child', { concurrent: false }, () => wait(115));
      });
    });
    test('serial sibling', () => wait(115));
  `,
};
