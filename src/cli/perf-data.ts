/**
 * The JSON `perf` reads, and the six phases it is summed into.
 *
 * Vitest prints these numbers once, on the summary line — `Duration 8.91s (transform 26.20s, setup
 * 14.70s, import 55.27s, tests 27.24s, environment 155.65s)` — as ANSI-coloured, locale-dependent
 * prose. The same values live on every file task, which is where the shipped reporter reads them
 * from; nothing here parses terminal output.
 */
import { parseJsonc } from './fs-scan';
import { isRecord } from './profile';

/** Names the file the shipped reporter writes. A path cannot be passed to a reporter on the CLI. */
export const PERF_OUTPUT_ENV = 'VITEST_AUTO_SPY_PERF_OUT';

/**
 * Where `--command` leaves the path of the shipped reporter, so a configuration this package does
 * not own can attach it without hard-coding a path into the repository.
 */
export const PERF_REPORTER_ENV = 'VITEST_AUTO_SPY_PERF_REPORTER';

/**
 * Where a confirmation pass wants CPU profiles left. Set, the reporter adds `dist/perf-profiler.js`
 * to every project's `setupFiles` and records every test body of the file rather than the slow ones.
 */
export const PERF_PROFILE_ENV = 'VITEST_AUTO_SPY_PERF_PROFILE';

/** `--ab-isolate`: the reporter sets every project's `isolate` to this before the run starts. */
export const PERF_ISOLATE_ENV = 'VITEST_AUTO_SPY_PERF_ISOLATE';

export const PERF_ELU_META_KEY = 'vitestAutoSpyPerfElu';

/** The `task.meta` key `setupAutoSpy` adds its per-test hook time under. Kept in sync with `src/lib/perf-meta.ts`. */
export const AUTO_SPY_META_KEY = 'autoSpyMs';

export const PERF_FORMAT_VERSION = 6;

/**
 * Every version this build reads. Version 2 added the per-test data the gate judges, version 3 the
 * flaky tests and the heap, version 4 workers, lanes, fetch waits and the resolved config, version 5
 * per-test heap steps, setup-file imports, library hook time, coverage time and how the run ended, version 6
 * the Vitest config file the suite ran with; an older report simply carries none of it, which is a report
 * with fewer findings in it rather than a bad one.
 */
const READABLE_VERSIONS: readonly number[] = [1, 2, 3, 4, 5, 6];

/**
 * Below this, a test body is not evidence of anything: 40 ms is the machine rather than somebody's
 * decision, and carrying all of them would make the report of a 12 000-test suite larger than the
 * suite. It is also the floor under `--max-test-ms` — nothing below it was written down to compare.
 */
export const CASE_FLOOR_MS = 100;

/** How many slow bodies one file contributes. A file with six of them has one problem, not six. */
export const CASES_PER_FILE = 5;

/** One test body, named and timed. `name` is Vitest's `fullName`: every parent suite, then the test. */
export interface PerfCase {
  readonly name: string;
  readonly ms: number;
  /** Worker event-loop active fraction (0–1) during the callback, not CPU usage or hook time. */
  readonly eventLoopUtilization?: number;
}

export function eventLoopUtilizationOf(value: unknown): number | undefined {
  return typeof value === 'number' && value >= 0 && value <= 1 ? value : undefined;
}

/** A module the spec imported itself, with everything under it. */
export interface PerfImport {
  /** Absolute path, as Vitest resolved it. */
  readonly module: string;
  readonly ms: number;
  /** The module's own evaluation, without the modules under it. */
  readonly self?: number;
}

/** One test's heap growth that the next test did not give back. */
export interface PerfHeapStep {
  /** The test's full name. */
  readonly test: string;
  readonly bytes: number;
}

/** How Vitest said the run ended. `interrupted` is a cancelled run: Ctrl-C, `--bail`, a signal. */
export type PerfRunEnd = 'failed' | 'interrupted' | 'passed';

export function measurementKey(file: string, project?: string): string {
  return project ? `${file}\0${project}` : file;
}

export function measurementOf(key: string): { file: string; project?: string } {
  const separator = key.indexOf('\0');

  return separator < 0 ? { file: key } : { file: key.slice(0, separator), project: key.slice(separator + 1) };
}

export interface PerfFile {
  readonly project?: string;
  /** Absolute module id, exactly as Vitest reported it. */
  readonly file: string;
  readonly environment: number;
  readonly prepare: number;
  readonly setup: number;
  readonly imports: number;
  readonly tests: number;
  /**
   * How many test bodies in this file actually finished — a collected-but-skipped test is not one.
   * Zero means the file ran nothing, and the difference between a suite that is fast and a suite
   * that did not happen is the whole reason this number is in the report.
   */
  readonly testCount: number;
  /** The slowest bodies in the file, over `CASE_FLOOR_MS`, longest first. */
  readonly cases: readonly PerfCase[];
  /** Tests that passed only on a retry, by full name. Absent when there were none. */
  readonly flaky?: readonly string[];
  /** Heap used after the file, in bytes. Only a run with `logHeapUsage` records it. */
  readonly heap?: number;
  /** The spec's heaviest direct imports. Only a run that collects import durations records them. */
  readonly slowImports?: readonly PerfImport[];
  /** The heaviest modules the setup files imported for this file, and the setup files themselves. */
  readonly setupImports?: readonly PerfImport[];
  /** Under `logHeapUsage`: the largest step one test added to the heap and the next test kept. */
  readonly heapStep?: PerfHeapStep;
  /** Milliseconds `setupAutoSpy`'s per-test hooks took, summed over the file's tests; already inside `tests`. */
  readonly autoSpy?: number;
  /**
   * Under `isolate: false`: modules the worker evaluated for the first time during this file, heaviest
   * first, the spec itself left out. Only a run that collects import durations records them.
   */
  readonly firstLoads?: readonly PerfImport[];
  /** Vitest 5+: the id of the file's run in a worker, new for every file even when the worker is reused — groups nothing. */
  readonly workerId?: number;
  /** Vitest 5+: the concurrency slot, 1 to `maxWorkers`. */
  readonly lane?: number;
  /** When the file started, in epoch milliseconds. */
  readonly start?: number;
  /** Vitest 5+: time collect and setup spent waiting for transforms, already inside `imports`/`setup`. */
  readonly fetch?: number;
  /** Vitest 5+: the part of `fetch` spent in setup files, so `setup` and `import` both lose their own share. */
  readonly setupFetch?: number;
  /** Failed attempts before a pass, summed over the file's tests. */
  readonly retries?: number;
  /** Set only by `mergeRuns`, when the merged reports ran different configs: this file's, as `PerfRun.configFile`. */
  readonly configFile?: string;
}

/** What the run was configured with, read from Vitest's resolved config rather than the config text. */
export interface PerfConfig {
  readonly isolate?: boolean;
  readonly pool?: string;
  readonly maxWorkers?: number;
  readonly environment?: string;
  readonly fsModuleCache?: boolean;
  readonly coverage?: string;
  /** Vitest 5+: options the user set explicitly, which advice should not second-guess. */
  readonly provided?: readonly string[];
}

export interface PerfRun {
  /** Which version of this format the report was written in; 1 has no per-test data. */
  readonly version: number;
  /** Vitest's project root, so a reader can relativise `file` even from another directory. */
  readonly root: string;
  /** Transform time for the whole run, from Vitest 4 and older; Vitest 5 reports `fetch` per file instead. */
  readonly transform: number;
  /** Wall clock of the run. The phase sums are CPU time across workers and exceed it. */
  readonly wall: number;
  /**
   * How many files failed. A handed-over report is the one shape where the command cannot see the
   * suite's exit code, and the gate must refuse a red run — a failed test is measured until its
   * timeout, and 30 s of timeout looks exactly like 30 s of slow code.
   */
  readonly failed: number;
  readonly files: readonly PerfFile[];
  /** The Vitest version that ran the suite. */
  readonly vitest?: string;
  readonly config?: PerfConfig;
  /** Vitest 5+: summed worker spawn, bundle load and environment setup, and how many workers. */
  readonly startup?: { readonly ms: number; readonly workers: number };
  /** Written before the run ended — a crashed or killed run keeps the files that finished. */
  readonly partial?: boolean;
  /** Vitest 3+: how the run ended, as `onTestRunEnd` reported it. */
  readonly end?: PerfRunEnd;
  /** Vitest gave up waiting for the process to exit after the run (`onProcessTimeout`). */
  readonly hung?: boolean;
  /** Milliseconds coverage took after the last file: generating the map, then writing the reports. */
  readonly coverage?: number;
  /** The Vitest config file the run loaded, relative to `root` with `/` separators; absent without one. */
  readonly configFile?: string;
}

export type PhaseName = 'environment' | 'import' | 'prepare' | 'setup' | 'tests' | 'transform';

export interface Phase {
  readonly name: PhaseName;
  readonly ms: number;
  /** Fraction of the summed phase time, 0–1. */
  readonly share: number;
}

/** The five phases Vitest measures per file. `transform` is the sixth and is a whole-run number. */
type FileKey = 'environment' | 'imports' | 'prepare' | 'setup' | 'tests';

/** `environment` is not among them: it is measured once per worker, not once per file — see `environmentOf`. */
const OPTIONAL_FILE_NUMBERS = ['workerId', 'lane', 'start', 'fetch', 'setupFetch', 'retries', 'autoSpy'] as const;

const FILE_PHASES: readonly (readonly [PhaseName, FileKey])[] = [
  ['import', 'imports'],
  ['tests', 'tests'],
  ['setup', 'setup'],
  ['prepare', 'prepare'],
];

function numberAt(record: Record<string, unknown>, key: string): number | undefined {
  const value = record[key];

  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function parseCases(value: unknown): PerfCase[] {
  if (!Array.isArray(value)) {
    return [];
  }

  const cases: PerfCase[] = [];

  for (const entry of value) {
    if (isRecord(entry) && typeof entry['name'] === 'string') {
      const eventLoopUtilization = eventLoopUtilizationOf(entry['eventLoopUtilization']);

      cases.push({
        name: entry['name'],
        ms: numberAt(entry, 'ms') ?? 0,
        ...(eventLoopUtilization === undefined ? {} : { eventLoopUtilization }),
      });
    }
  }

  return cases;
}

function parseImports(value: unknown): PerfImport[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((entry): entry is Record<string, unknown> => isRecord(entry) && typeof entry['module'] === 'string')
    .map((entry) => {
      const self = numberAt(entry, 'self');

      return { module: String(entry['module']), ms: numberAt(entry, 'ms') ?? 0, ...(self === undefined ? {} : { self }) };
    });
}

function parseHeapStep(value: unknown): PerfHeapStep | undefined {
  const bytes = isRecord(value) ? numberAt(value, 'bytes') : undefined;

  return isRecord(value) && typeof value['test'] === 'string' && bytes !== undefined ? { test: value['test'], bytes } : undefined;
}

function parseNames(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];
}

function parseFile(value: unknown): PerfFile | undefined {
  if (!isRecord(value) || typeof value['file'] !== 'string') {
    return undefined;
  }

  const flaky = parseNames(value['flaky']);
  const heap = numberAt(value, 'heap');
  const slowImports = parseImports(value['slowImports']);
  const firstLoads = parseImports(value['firstLoads']);
  const setupImports = parseImports(value['setupImports']);
  const heapStep = parseHeapStep(value['heapStep']);
  const optional = Object.fromEntries(
    OPTIONAL_FILE_NUMBERS.flatMap((key) => {
      const number = numberAt(value, key);

      return number === undefined ? [] : [[key, number]];
    }),
  );

  return {
    file: value['file'],
    ...(typeof value['project'] === 'string' && value['project'] !== '' ? { project: value['project'] } : {}),
    ...(typeof value['configFile'] === 'string' ? { configFile: value['configFile'] } : {}),
    environment: numberAt(value, 'environment') ?? 0,
    prepare: numberAt(value, 'prepare') ?? 0,
    setup: numberAt(value, 'setup') ?? 0,
    imports: numberAt(value, 'imports') ?? 0,
    tests: numberAt(value, 'tests') ?? 0,
    testCount: numberAt(value, 'testCount') ?? 0,
    cases: parseCases(value['cases']),
    ...(flaky.length === 0 ? {} : { flaky }),
    ...(heap === undefined ? {} : { heap }),
    ...(slowImports.length === 0 ? {} : { slowImports }),
    ...(firstLoads.length === 0 ? {} : { firstLoads }),
    ...(setupImports.length === 0 ? {} : { setupImports }),
    ...(heapStep === undefined ? {} : { heapStep }),
    ...optional,
  };
}

function parseConfig(value: unknown): PerfConfig | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const maxWorkers = numberAt(value, 'maxWorkers');

  return {
    ...(typeof value['isolate'] === 'boolean' ? { isolate: value['isolate'] } : {}),
    ...(typeof value['pool'] === 'string' ? { pool: value['pool'] } : {}),
    ...(maxWorkers === undefined ? {} : { maxWorkers }),
    ...(typeof value['environment'] === 'string' ? { environment: value['environment'] } : {}),
    ...(typeof value['fsModuleCache'] === 'boolean' ? { fsModuleCache: value['fsModuleCache'] } : {}),
    ...(typeof value['coverage'] === 'string' ? { coverage: value['coverage'] } : {}),
    ...(Array.isArray(value['provided']) ? { provided: parseNames(value['provided']) } : {}),
  };
}

function parseStartup(value: unknown): PerfRun['startup'] {
  if (!isRecord(value)) {
    return undefined;
  }

  const ms = numberAt(value, 'ms');
  const workers = numberAt(value, 'workers');

  return ms === undefined || workers === undefined ? undefined : { ms, workers };
}

/** Why a text is not a report this build reads, worded to follow the file name. */
export function whyNotAPerfRun(text: string | undefined): string {
  if (text === undefined) {
    return 'does not exist';
  }

  const parsed = parseJsonc(text);

  if (parsed === undefined) {
    return 'is not valid JSON';
  }

  if (!isRecord(parsed) || !Array.isArray(parsed['files'])) {
    return 'is JSON, but not a perf report: it has no `files` list';
  }

  return `is version ${String(numberAt(parsed, 'version') ?? 'unknown')} of the perf report format, and this build reads versions ${READABLE_VERSIONS.join(', ')}`;
}

/**
 * A perf report, or `undefined` when the text is not one. Validated field by field rather than
 * trusted: `--json` points at a file somebody else wrote, possibly with a different version.
 */
export function parsePerfRun(text: string): PerfRun | undefined {
  const parsed = parseJsonc(text);

  if (!isRecord(parsed) || !Array.isArray(parsed['files'])) {
    return undefined;
  }

  const version = numberAt(parsed, 'version');

  if (version === undefined || !READABLE_VERSIONS.includes(version)) {
    return undefined;
  }

  const files: PerfFile[] = [];

  for (const entry of parsed['files']) {
    const file = parseFile(entry);

    if (file !== undefined) {
      files.push(file);
    }
  }

  const config = parseConfig(parsed['config']);
  const startup = parseStartup(parsed['startup']);
  const end = parsed['end'];
  const coverage = numberAt(parsed, 'coverage');

  return {
    version,
    root: typeof parsed['root'] === 'string' ? parsed['root'] : '',
    transform: numberAt(parsed, 'transform') ?? 0,
    wall: numberAt(parsed, 'wall') ?? 0,
    failed: numberAt(parsed, 'failed') ?? 0,
    files,
    ...(typeof parsed['vitest'] === 'string' ? { vitest: parsed['vitest'] } : {}),
    ...(config === undefined ? {} : { config }),
    ...(startup === undefined ? {} : { startup }),
    ...(parsed['partial'] === true ? { partial: true } : {}),
    ...(end === 'failed' || end === 'interrupted' || end === 'passed' ? { end } : {}),
    ...(parsed['hung'] === true ? { hung: true } : {}),
    ...(coverage === undefined ? {} : { coverage }),
    ...(typeof parsed['configFile'] === 'string' && parsed['configFile'] !== '' ? { configFile: parsed['configFile'] } : {}),
  };
}

function sumOf(run: PerfRun, key: FileKey): number {
  return run.files.reduce((total, file) => total + file[key], 0);
}

/** How many test bodies the run finished. Zero is the difference between fast and not run at all. */
export function testsRunOf(run: PerfRun): number {
  return run.files.reduce((total, file) => total + file.testCount, 0);
}

/**
 * Whether the report describes a run that measured nothing.
 *
 * The case it exists for is a bare `vitest run` in a repository whose suite is built by something
 * else: every file is collected, every one of them fails on `describe is not defined` or an
 * unresolved alias, and the phase table then shows a plausible-looking 55 s of CPU time that is
 * entirely transform and environment. Timings of a run in which no test body executed are not a
 * measurement of anything, and printing them as one is worse than printing nothing.
 *
 * A version 1 report carries no test counts, so it is judged by the only evidence it has.
 */
export function measuredNothing(run: PerfRun): boolean {
  if (run.files.length === 0) {
    return true;
  }

  /**
   * Both, not either. A version 2 report can honestly carry no per-test rows — the reporter treats
   * the test collection as optional on purpose, so a runner that exposes none still produces a
   * report — and a run of nothing but skipped files finishes no body either. Accusing those of not
   * having happened is the same class of mistake as printing a failure as a measurement, in the
   * other direction; the case this guard exists for has zero of both.
   */
  return testsRunOf(run) === 0 && sumOf(run, 'tests') === 0;
}

/**
 * The middle value, or the mean of the two middle ones. An empty list has no median and answers 0,
 * through the same two fallbacks rather than through a branch of its own.
 */
export function medianOf(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const high = sorted[middle] ?? 0;
  const low = sorted[sorted.length % 2 === 1 ? middle : middle - 1] ?? 0;

  return (high + low) / 2;
}

/**
 * What the run spent building environments, counted once per worker rather than once per file.
 *
 * Vitest measures it once: `_environmentTime` is a module-scope variable set inside
 * `setupBaseEnvironment`, which runs per worker, and `runBaseTests` then copies it into
 * `state.durations.environment` for **every** file that worker runs. Summing the per-file numbers
 * therefore multiplies one start-up by the files behind it — on a 672-file shard across 13 workers
 * that is 126.4 s against the 2.44 s actually spent, inflated 51.7×, which is enough to make the
 * phase dominate any report with many files per worker.
 *
 * Files of one worker carry the identical float, so the distinct values stand in for the workers;
 * two workers landing on the same `performance.now()` difference are counted once, which undercounts
 * by one environment where the alternative overcounts by the file count. On Vitest 5 the lane splits
 * such a collision: a lane runs one worker at a time. `workerId` cannot group them — it is new for
 * every file, even when `isolate: false` reuses the worker.
 */
export function environmentOf(files: readonly PerfFile[]): number {
  const workers = new Map<string, number>();

  for (const file of files) {
    workers.set(`${String(file.lane)}:${file.environment}`, file.environment);
  }

  return [...workers.values()].reduce((total, ms) => total + ms, 0);
}

/**
 * Vitest 5+: transform waits measured per file. Collect and setup include the time the worker spent
 * waiting for the server to transform modules, so that wait is taken out of both and reported as
 * `transform` — Vitest 5's own `computeDurationBreakdown` split. Without it on every file the
 * whole-run `transform` stands, and `import`/`setup` stay as measured.
 */
function fetchSplit(run: PerfRun): { readonly transform: number; readonly import: number; readonly setup: number } | undefined {
  const measured = run.files.filter((file): file is PerfFile & { readonly fetch: number } => file.fetch !== undefined);

  if (run.files.length === 0 || measured.length < run.files.length) {
    return undefined;
  }

  let transform = 0;
  let imports = 0;
  let setup = 0;

  for (const file of measured) {
    const setupFetch = Math.min(file.setupFetch ?? 0, file.fetch);

    transform += file.fetch;
    setup += Math.max(file.setup - setupFetch, 0);
    imports += Math.max(file.imports - (file.fetch - setupFetch), 0);
  }

  return { transform, import: imports, setup };
}

/** The six phases, largest share first. A phase with no time is kept — its absence is information. */
export function phasesOf(run: PerfRun): Phase[] {
  const split = fetchSplit(run);
  const raw: readonly (readonly [PhaseName, number])[] = [
    ['environment', environmentOf(run.files)],
    ...FILE_PHASES.map(([name, key]): readonly [PhaseName, number] => [
      name,
      split !== undefined && (name === 'import' || name === 'setup') ? split[name] : sumOf(run, key),
    ]),
    ['transform', split?.transform ?? run.transform],
  ];
  const total = raw.reduce((sum, [, ms]) => sum + ms, 0);

  return raw
    .map(([name, ms]) => ({ name, ms, share: total === 0 ? 0 : ms / total }))
    .sort((a, b) => b.ms - a.ms || a.name.localeCompare(b.name));
}

export function totalOf(phases: readonly Phase[]): number {
  return phases.reduce((sum, phase) => sum + phase.ms, 0);
}

export function shareOf(phases: readonly Phase[], name: PhaseName): number {
  return phases.find((phase) => phase.name === name)?.share ?? 0;
}

/** Milliseconds the way Vitest prints them, so the two reports can be read side by side. */
export function formatMs(ms: number): string {
  return ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(2)}s`;
}

export function formatShare(share: number): string {
  return `${(share * 100).toFixed(1)}%`;
}
