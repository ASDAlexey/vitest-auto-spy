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
    import { beforeEach, describe, test } from 'vitest';
    const block = () => {
      const until = performance.now() + 120;
      while (performance.now() < until) {}
    };
    describe('with a slow hook', () => {
      beforeEach(block);
      test('short callback', () => {});
      test('waits', () => wait(135));
    });
    test('blocks', block);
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
