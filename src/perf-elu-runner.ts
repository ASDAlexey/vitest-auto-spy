import { performance } from 'node:perf_hooks';
import type { RunnerTask, RunnerTestCase, RunnerTestFile } from 'vitest';
import { TestRunner } from 'vitest';

import { CASE_FLOOR_MS, PERF_ELU_META_KEY } from './cli/perf-data';

function hasConcurrency(task: RunnerTask): boolean {
  return task.concurrent === true || (task.type === 'suite' && task.tasks.some(hasConcurrency));
}

async function sample(test: RunnerTestCase, run: () => PromiseLike<void> | void): Promise<void> {
  const start = performance.now();
  const baseline = performance.eventLoopUtilization();

  await run();

  if (performance.now() - start >= CASE_FLOOR_MS) {
    const { utilization } = performance.eventLoopUtilization(baseline);

    Object.assign(test.meta, { [PERF_ELU_META_KEY]: utilization });
  }
}

export default class PerfEluRunner extends TestRunner {
  readonly #concurrent = new WeakMap<RunnerTestFile, boolean>();

  runTask(test: RunnerTestCase): PromiseLike<void> | void {
    const run = TestRunner.getTestFn(test);
    let concurrent = this.#concurrent.get(test.file);

    if (concurrent === undefined) {
      // A sequential child can still overlap another suite under a concurrent parent.
      concurrent = hasConcurrency(test.file);
      this.#concurrent.set(test.file, concurrent);
    }

    return concurrent || test.retry || test.repeats ? run() : sample(test, run);
  }
}
