/**
 * The Vitest reporter behind `vitest-auto-spy perf`, shipped as `dist/perf-reporter.js`.
 *
 * It reads the per-file phase timings through `TestModule.diagnostic()` — Vitest's own public
 * accessor for them — and writes one JSON file. The shapes below are structural rather than
 * `import type … from 'vitest/node'` on purpose: the Vitest that loads this file is the consumer's,
 * and a type-level dependency on ours would be a compile-time claim about a version we do not ship.
 *
 * The same reasoning is why every member it reads past `moduleId` and `diagnostic()` is optional
 * and guarded. A runner that exposes no test collection still produces a report — one without the
 * per-test rows the gate judges, which is a smaller report rather than a crash inside somebody's
 * suite.
 */
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { toPosix, writeTextFile } from './fs-scan';
import type { PerfCase, PerfConfig, PerfFile, PerfHeapStep, PerfImport, PerfRun, PerfRunEnd } from './perf-data';
import {
  AUTO_SPY_META_KEY,
  CASES_PER_FILE,
  CASE_FLOOR_MS,
  PERF_ELU_META_KEY,
  PERF_FORMAT_VERSION,
  PERF_ISOLATE_ENV,
  PERF_OUTPUT_ENV,
  PERF_PROFILE_ENV,
  eventLoopUtilizationOf,
  measurementKey,
} from './perf-data';

/** Vitest keeps the slowest modules of the whole worker; this many leaves room for the spec's own imports among them. */
const IMPORT_LIMIT = 200;

/**
 * What a measured run collects when the config collects nothing: the same top 10 Vitest keeps under
 * `print`. Measured on 208 files, it keeps the heaviest own import of 142 of 162 files that have one,
 * as 200 does, for 2.5 KB a file held by the main process instead of 16 KB; CPU stayed within noise.
 */
const MEASURED_IMPORT_LIMIT = 10;

/**
 * Under `isolate: false` the table is the worker's, so after a few files its top 10 is earlier specs
 * and a new module has to outrank all of them to be seen as a first load.
 */
const REUSED_IMPORT_LIMIT = 30;

/** A heap step under this is allocator noise rather than something a test kept. */
const HEAP_STEP_FLOOR = 1024 * 1024;

/** How often a finished file rewrites the partial report: a killed run loses at most this much. */
export const PARTIAL_WRITE_MS = 2_000;

export interface PerfDiagnostic {
  readonly environmentSetupDuration: number;
  readonly prepareDuration: number;
  readonly collectDuration: number;
  readonly setupDuration: number;
  readonly duration: number;
  /** Bytes, and only under `logHeapUsage`. */
  readonly heap?: number | undefined;
  /** Vitest 4.1+, and empty unless `experimental.importDurations` collects anything. */
  readonly importDurations?: Readonly<Record<string, PerfImportDuration>>;
  /** Vitest 5+, 1-based; 0 while the file has not run. */
  readonly concurrencyId?: number;
  readonly workerId?: number;
}

export interface PerfImportDuration {
  readonly totalTime: number;
  readonly selfTime?: number;
  readonly importer?: string | undefined;
}

/** What a finished test body reports. `undefined` from `diagnostic()` means it never ran. */
export interface PerfTestDiagnostic {
  readonly duration?: number;
  /** Passed only on a retry. */
  readonly flaky?: boolean;
  readonly retryCount?: number;
  /** Epoch milliseconds. */
  readonly startTime?: number;
  /** Bytes after the test, and only under `logHeapUsage`. */
  readonly heap?: number | undefined;
}

export interface PerfTestCase {
  readonly fullName?: string;
  readonly name?: string;
  diagnostic?(): PerfTestDiagnostic | undefined;
  /** The test's `task.meta`, where `setupAutoSpy` leaves its own hook time. */
  meta?(): Readonly<Record<string, unknown>>;
}

export interface PerfTestCollection {
  allTests?(): Iterable<PerfTestCase>;
}

export interface PerfTestModule {
  readonly moduleId: string;
  readonly project?: { readonly name: string };
  diagnostic(): PerfDiagnostic;
  readonly children?: PerfTestCollection;
  /** Vitest's own "did everything in this file pass". Absent on a runner that does not expose it. */
  ok?(): boolean;
  /** The runner's file task — what `experimental_getRunnerTask(testModule)` returns. */
  readonly task?: PerfRunnerFile;
}

/** Vitest 5+ measures the transform wait inside collect and setup on the runner's file task. */
export interface PerfRunnerFile {
  readonly collectFetchDuration?: number;
  readonly setupFetchDuration?: number;
  readonly result?: { readonly startTime?: number };
}

/** The resolved options `perf` advice depends on. Every member is optional: each major moved some of them. */
export interface PerfResolvedConfig {
  readonly isolate?: boolean;
  readonly pool?: string;
  maxWorkers?: number;
  fileParallelism?: boolean;
  shard?: { readonly index: number; readonly count: number };
  readonly environment?: string;
  /** Vitest 5+; Vitest 4 keeps it under `experimental`. */
  readonly fsModuleCache?: boolean;
  /** Vitest 5+: which of pool, isolate, environment, fsModuleCache, silent the user set explicitly. */
  readonly providedOptions?: Readonly<Record<string, unknown>>;
  readonly coverage?: { readonly enabled?: boolean; readonly provider?: string };
  readonly experimental?: { readonly importDurations?: { limit?: number }; readonly fsModuleCache?: boolean };
}

/** A project whose `setupFiles` the profiler is added to. The array is Vitest's own, read when a worker starts. */
export interface PerfProject {
  readonly config: PerfResolvedConfig & { readonly setupFiles: string[]; isolate?: boolean };
}

export interface PerfVitest {
  readonly version?: string;
  readonly config: PerfResolvedConfig & { readonly root: string };
  readonly state: {
    /** Vitest 4 and older; Vitest 5 has no whole-run transform time. */
    readonly transformTime?: number;
    /** Vitest 5+: summed worker spawn, bundle load and environment setup. */
    readonly startupTime?: number;
    readonly workersSpawned?: number;
  };
  readonly projects?: readonly PerfProject[];
  /** Vite's resolved config holds the file Vitest loaded, on Vitest 4 and 5 alike; `configFile` is unset without one. */
  readonly vite?: { readonly config?: { readonly configFile?: string | undefined } };
}

function profiling(): boolean {
  const dir = process.env[PERF_PROFILE_ENV];

  return dir !== undefined && dir !== '';
}

interface Bodies {
  readonly count: number;
  readonly cases: readonly PerfCase[];
  readonly flaky: readonly string[];
  readonly retries: number;
  readonly start: number | undefined;
  readonly heapStep: PerfHeapStep | undefined;
  readonly autoSpy: number | undefined;
}

interface HeapReading {
  readonly test: string;
  readonly heap: number;
  readonly start: number;
}

/**
 * The largest growth one test added over the test before it that the next reading kept, the file's
 * own heap after its last test standing in for the reading after the last one. The first test is not
 * judged: its growth is the file's modules loading.
 */
function heapStepOf(readings: HeapReading[], fileHeap: number | undefined): PerfHeapStep | undefined {
  const ordered = readings.sort((a, b) => a.start - b.start);
  let step: PerfHeapStep | undefined;

  ordered.forEach(({ test, heap }, index) => {
    const before = ordered[index - 1]?.heap;
    const next = ordered[index + 1]?.heap ?? fileHeap;
    const bytes = before === undefined ? 0 : heap - before;

    if (bytes >= HEAP_STEP_FLOOR && next !== undefined && next >= heap && (step === undefined || bytes > step.bytes)) {
      step = { test, bytes };
    }
  });

  return step;
}

function autoSpyOf(meta: Readonly<Record<string, unknown>> | undefined): number | undefined {
  const value = meta?.[AUTO_SPY_META_KEY];

  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

/**
 * The test bodies of one file: how many finished, and the slowest few by name.
 *
 * A test with no diagnostic did not run — collected and skipped, or the file died during collection
 * — and is not counted. That is what makes `testCount` the honest answer to "did this measure
 * anything", which the whole `measuredNothing` guard rests on.
 */
function bodiesOf(module: PerfTestModule, floorMs: number): Bodies {
  const tests = module.children?.allTests?.();

  if (tests === undefined) {
    return { count: 0, cases: [], flaky: [], retries: 0, start: undefined, heapStep: undefined, autoSpy: undefined };
  }

  const cases: PerfCase[] = [];
  const flaky = new Set<string>();
  const heaps: HeapReading[] = [];
  let count = 0;
  let retries = 0;
  let start: number | undefined;
  let autoSpy: number | undefined;

  for (const test of tests) {
    const diagnostic = test.diagnostic?.();

    if (diagnostic?.duration === undefined) {
      continue;
    }

    const duration = diagnostic.duration;

    const name = test.fullName ?? test.name ?? '(unnamed test)';
    const meta = test.meta?.();

    count += 1;

    if (duration >= floorMs) {
      const eventLoopUtilization = eventLoopUtilizationOf(meta?.[PERF_ELU_META_KEY]);

      cases.push({ name, ms: duration, ...(eventLoopUtilization === undefined ? {} : { eventLoopUtilization }) });
    }

    if (diagnostic.flaky === true) {
      flaky.add(name);
      retries += diagnostic.retryCount ?? 0;
    }

    if (diagnostic.startTime !== undefined && (start === undefined || diagnostic.startTime < start)) {
      start = diagnostic.startTime;
    }

    if (diagnostic.heap !== undefined) {
      heaps.push({ test: name, heap: diagnostic.heap, start: diagnostic.startTime ?? count });
    }

    const hooks = autoSpyOf(meta);

    autoSpy = hooks === undefined ? autoSpy : (autoSpy ?? 0) + hooks;
  }

  const heapStep = heapStepOf(heaps, module.diagnostic().heap);

  return {
    count,
    cases: slowestByName(cases, floorMs === 0 ? cases.length : CASES_PER_FILE),
    flaky: [...flaky].sort(),
    retries,
    start,
    heapStep,
    autoSpy,
  };
}

/**
 * The slowest bodies, one per name.
 *
 * A name is not unique in Vitest and is not unusual to repeat: `it.each([...])('renders', …)` with
 * no placeholder in the title gives every case the same `fullName`, and so does a copied title.
 * Anything downstream that finds a body by name then finds the first of them, so a report carrying
 * several would report one problem N times and attach the wrong second measurement to N−1 of them.
 * Collapsing here costs a genuinely slow twin — which shares a name with a slow body and therefore
 * shares its verdict anyway.
 */
function slowestByName(cases: readonly PerfCase[], limit: number): PerfCase[] {
  const slowest = new Map<string, PerfCase>();

  for (const entry of cases) {
    const seen = slowest.get(entry.name);

    if (seen === undefined || entry.ms > seen.ms) {
      slowest.set(entry.name, entry);
    }
  }

  return [...slowest.values()].sort((a, b) => b.ms - a.ms || a.name.localeCompare(b.name)).slice(0, limit);
}

function importOf(path: string, duration: PerfImportDuration): PerfImport {
  return { module: path, ms: duration.totalTime, ...(duration.selfTime === undefined ? {} : { self: duration.selfTime }) };
}

/** The heaviest of the imports `keep` selects. A module another file imported first was paid for there. */
function heaviestImports(
  durations: Readonly<Record<string, PerfImportDuration>> | undefined,
  keep: (path: string, duration: PerfImportDuration) => boolean,
): PerfImport[] {
  return Object.entries(durations ?? {})
    .filter(([path, duration]) => keep(path, duration))
    .map(([path, duration]) => importOf(path, duration))
    .sort((a, b) => b.ms - a.ms || a.module.localeCompare(b.module))
    .slice(0, CASES_PER_FILE);
}

interface Measured {
  readonly module: PerfTestModule;
  readonly file: PerfFile;
}

/**
 * Vitest reads a reused worker's one module table after each file's collection, and a module evaluated
 * once stays in it, so a key the lane's previous file did not have is one this file evaluated first.
 */
function withFirstLoads(measured: readonly Measured[]): PerfFile[] {
  const lanes = new Map<number, (Measured & { readonly start: number })[]>();

  for (const { module, file } of measured) {
    const { lane, start } = file;

    if (lane !== undefined && start !== undefined) {
      lanes.set(lane, [...(lanes.get(lane) ?? []), { module, file, start }]);
    }
  }

  const loaded = new Map<PerfFile, PerfImport[]>();

  for (const lane of lanes.values()) {
    lane
      .sort((a, b) => a.start - b.start)
      .reduce((before, after) => {
        const seen = new Set(Object.keys(before.module.diagnostic().importDurations ?? {}));
        const first = Object.entries(after.module.diagnostic().importDurations ?? {})
          .filter(([path]) => !seen.has(path) && path !== after.module.moduleId)
          .map(([path, duration]) => importOf(path, duration))
          .sort((a, b) => b.ms - a.ms || a.module.localeCompare(b.module))
          .slice(0, CASES_PER_FILE);

        loaded.set(after.file, first);

        return after;
      });
  }

  return measured.map(({ file }) => {
    const firstLoads = loaded.get(file) ?? [];

    return firstLoads.length === 0 ? file : { ...file, firstLoads };
  });
}

/** A worker or lane id of 0 means the file never reached a worker, which is no id at all. */
function idOf(value: number | undefined): number | undefined {
  return value === undefined || value === 0 ? undefined : value;
}

function runnerFields(module: PerfTestModule, bodies: Bodies): Partial<PerfFile> {
  const diagnostic = module.diagnostic();
  const workerId = idOf(diagnostic.workerId);
  const lane = idOf(diagnostic.concurrencyId);
  const task = module.task;
  const start = task?.result?.startTime ?? bodies.start;
  const collectFetch = task?.collectFetchDuration;
  const setupFetch = task?.setupFetchDuration;
  const fetch = collectFetch === undefined && setupFetch === undefined ? undefined : (collectFetch ?? 0) + (setupFetch ?? 0);

  return {
    ...(workerId === undefined ? {} : { workerId }),
    ...(lane === undefined ? {} : { lane }),
    ...(start === undefined ? {} : { start }),
    ...(fetch === undefined ? {} : { fetch, setupFetch: setupFetch ?? 0 }),
    ...(bodies.retries === 0 ? {} : { retries: bodies.retries }),
    ...(bodies.heapStep === undefined ? {} : { heapStep: bodies.heapStep }),
    ...(bodies.autoSpy === undefined ? {} : { autoSpy: bodies.autoSpy }),
  };
}

function toPerfFile(module: PerfTestModule, setupFiles: ReadonlySet<string>): PerfFile {
  const diagnostic = module.diagnostic();
  // A profiled pass is a few suspect files, and the reader wants their slowest bodies whatever they cost.
  const bodies = bodiesOf(module, profiling() ? 0 : CASE_FLOOR_MS);
  const imports = heaviestImports(diagnostic.importDurations, (_path, duration) => duration.importer === module.moduleId);
  const setupImports =
    setupFiles.size === 0
      ? []
      : heaviestImports(
          diagnostic.importDurations,
          (path, duration) => setupFiles.has(path) || (duration.importer !== undefined && setupFiles.has(duration.importer)),
        );

  return {
    file: module.moduleId,
    ...(module.project?.name ? { project: module.project.name } : {}),
    environment: diagnostic.environmentSetupDuration,
    prepare: diagnostic.prepareDuration,
    setup: diagnostic.setupDuration,
    imports: diagnostic.collectDuration,
    tests: diagnostic.duration,
    testCount: bodies.count,
    cases: bodies.cases,
    ...(bodies.flaky.length === 0 ? {} : { flaky: bodies.flaky }),
    ...(diagnostic.heap === undefined ? {} : { heap: diagnostic.heap }),
    ...(imports.length === 0 ? {} : { slowImports: imports }),
    ...(setupImports.length === 0 ? {} : { setupImports }),
    ...runnerFields(module, bodies),
  };
}

/** The resolved options of the first project, which is the root config when there are no projects. */
function configOf(vitest: PerfVitest): PerfConfig {
  const config = vitest.projects?.[0]?.config ?? vitest.config;
  const fsModuleCache = config.fsModuleCache ?? config.experimental?.fsModuleCache;
  const coverage = vitest.config.coverage;
  const provided = config.providedOptions;

  return {
    ...(typeof config.isolate === 'boolean' ? { isolate: config.isolate } : {}),
    ...(typeof config.pool === 'string' ? { pool: config.pool } : {}),
    ...(typeof config.maxWorkers === 'number' ? { maxWorkers: config.maxWorkers } : {}),
    ...(typeof config.environment === 'string' ? { environment: config.environment } : {}),
    ...(typeof fsModuleCache === 'boolean' ? { fsModuleCache } : {}),
    ...(coverage?.enabled === true && typeof coverage.provider === 'string' ? { coverage: coverage.provider } : {}),
    ...(provided === undefined ? {} : { provided: Object.keys(provided).filter((key) => provided[key] === true) }),
  };
}

/** Relative to the root, so a report read in another checkout still names a config that exists there. */
function configFileOf(vitest: PerfVitest): string | undefined {
  const file = vitest.vite?.config?.configFile;

  return file === undefined ? undefined : toPosix(relative(vitest.config.root, file));
}

function startupOf(vitest: PerfVitest): PerfRun['startup'] {
  const { startupTime, workersSpawned } = vitest.state;

  return startupTime === undefined || workersSpawned === undefined ? undefined : { ms: startupTime, workers: workersSpawned };
}

function target(): string | undefined {
  const path = process.env[PERF_OUTPUT_ENV];

  return path === undefined || path === '' ? undefined : path;
}

function isolateOverride(): boolean | undefined {
  const value = process.env[PERF_ISOLATE_ENV];

  return value === 'true' ? true : value === 'false' ? false : undefined;
}

interface Ended {
  readonly modules: readonly PerfTestModule[];
  readonly at: number;
  readonly end: PerfRunEnd | undefined;
}

export default class PerfReporter {
  #vitest: PerfVitest | undefined;

  #start = Date.now();

  readonly #finished = new Map<string, PerfTestModule>();

  #lastWrite = 0;

  #pending: ReturnType<typeof setTimeout> | undefined;

  readonly #setupFiles = new Set<string>();

  #lastModuleEnd: number | undefined;

  #coverageAt: number | undefined;

  #ended: Ended | undefined;

  #coverage: number | undefined;

  #hung = false;

  #configFile: string | undefined;

  onInit(vitest: PerfVitest): void {
    this.#vitest = vitest;
    this.#start = Date.now();
    this.#configFile = configFileOf(vitest);

    if (target() === undefined && !profiling()) {
      return;
    }

    const profiler = profiling() ? join(dirname(fileURLToPath(import.meta.url)), 'perf-profiler.js') : undefined;
    const isolate = isolateOverride();

    if (profiler !== undefined) {
      // A confirmation must not make its suspects compete with one another. The pool reads these
      // resolved options after onInit, so this also works for builders that own the CLI arguments.
      vitest.config.maxWorkers = 1;
      vitest.config.fileParallelism = false;
      // The original CI shard is a slice of the whole suite, not of the suspects being confirmed.
      delete vitest.config.shard;
    }

    for (const project of vitest.projects ?? []) {
      for (const file of project.config.setupFiles) {
        this.#setupFiles.add(toPosix(file));
      }

      // Read by the pool when it starts a file, so a value set before the run is the one it runs with.
      if (isolate !== undefined) {
        project.config.isolate = isolate;
      }

      const limit = profiler !== undefined ? IMPORT_LIMIT : project.config.isolate === false ? REUSED_IMPORT_LIMIT : MEASURED_IMPORT_LIMIT;

      if (profiler !== undefined) {
        project.config.maxWorkers = 1;
        project.config.fileParallelism = false;
        delete project.config.shard;
        project.config.setupFiles.push(profiler);
      }

      // Vitest 4.1+ resolves this object. An ordinary run only fills an unset limit; a profiled pass
      // raises any limit below its own.
      const importDurations = project.config.experimental?.importDurations;
      const current = importDurations?.limit ?? 0;

      if (importDurations !== undefined && current < limit && (profiler !== undefined || current === 0)) {
        importDurations.limit = limit;
      }
    }
  }

  /**
   * Rewrites the report as files finish, marked `partial`, so a run killed by CI's timeout or an
   * out-of-memory worker still leaves the files it finished. Throttled: a 12 000-file suite would
   * otherwise serialise the whole report 12 000 times. A file finishing inside the interval is
   * written when it ends, so a run that then hangs on one file still keeps it.
   */
  onTestModuleEnd(module: PerfTestModule): void {
    const path = target();

    if (path === undefined) {
      return;
    }

    this.#finished.set(measurementKey(module.moduleId, module.project?.name), module);
    this.#lastModuleEnd = Date.now();

    const wait = this.#lastWrite + PARTIAL_WRITE_MS - Date.now();

    if (wait <= 0) {
      this.#writePartial(path);
    } else {
      this.#pending ??= setTimeout(() => this.#writePartial(path), wait);
    }
  }

  #writePartial(path: string): void {
    clearTimeout(this.#pending);
    this.#pending = undefined;
    this.#lastWrite = Date.now();
    writeTextFile(path, JSON.stringify(this.report([...this.#finished.values()], true), undefined, 2));
  }

  /**
   * Writes the report, or does nothing at all.
   *
   * Nothing at all is the important half: a repository whose runner configuration cannot be
   * rewritten per run — an Angular builder that owns its `reporters`, a config generated by a
   * script — declares this reporter permanently and pays nothing on the runs that are not
   * measuring anything. `perf` is what notices a missing report, and it says exactly why.
   */
  onTestRunEnd(modules: readonly PerfTestModule[], _errors?: readonly unknown[], end?: PerfRunEnd): void {
    clearTimeout(this.#pending);

    const path = target();

    if (path === undefined) {
      return;
    }

    const at = Date.now();

    this.#ended = { modules, at, end };
    this.#coverage =
      this.#coverageAt === undefined || this.#lastModuleEnd === undefined ? undefined : Math.max(this.#coverageAt - this.#lastModuleEnd, 0);
    this.#write(path, this.#ended);
  }

  /** Called just before `onTestRunEnd` with the coverage map, which is when generating it has finished. */
  onCoverage(): void {
    this.#coverageAt = Date.now();
  }

  /** Called after the coverage reports are written, which Vitest does after `onTestRunEnd`: the report is rewritten with that time added. */
  onFinishedReportCoverage(): void {
    const ended = this.#ended;
    const path = target();

    if (ended === undefined || path === undefined) {
      return;
    }

    this.#coverage = (this.#coverage ?? 0) + Math.max(Date.now() - ended.at, 0);
    this.#write(path, ended);
  }

  /** Vitest gave up waiting for the process to exit after the run and is about to force it. */
  onProcessTimeout(): void {
    const ended = this.#ended;
    const path = target();

    this.#hung = true;

    if (ended !== undefined && path !== undefined) {
      this.#write(path, ended);
    }
  }

  #write(path: string, ended: Ended): void {
    writeTextFile(path, JSON.stringify(this.report(ended.modules, ended.end === 'interrupted'), undefined, 2));
  }

  /** Exposed so the report can be asserted without a run; the reporter itself only writes it. */
  report(modules: readonly PerfTestModule[], partial = false): PerfRun {
    const vitest = this.#vitest;
    const startup = vitest === undefined ? undefined : startupOf(vitest);
    const config = vitest === undefined ? undefined : configOf(vitest);
    const measured = modules.map((module) => ({ module, file: toPerfFile(module, this.#setupFiles) }));
    const end = this.#ended?.end;

    return {
      version: PERF_FORMAT_VERSION,
      root: vitest?.config.root ?? '',
      transform: vitest?.state.transformTime ?? 0,
      failed: modules.filter((module) => module.ok?.() === false).length,
      wall: (this.#ended?.at ?? Date.now()) - this.#start,
      files: config?.isolate === false ? withFirstLoads(measured) : measured.map(({ file }) => file),
      ...(vitest?.version === undefined ? {} : { vitest: vitest.version }),
      ...(config === undefined ? {} : { config }),
      ...(startup === undefined ? {} : { startup }),
      ...(partial ? { partial: true } : {}),
      ...(end === undefined ? {} : { end }),
      ...(this.#hung ? { hung: true } : {}),
      ...(this.#coverage === undefined ? {} : { coverage: this.#coverage }),
      ...(this.#configFile === undefined ? {} : { configFile: this.#configFile }),
    };
  }
}
