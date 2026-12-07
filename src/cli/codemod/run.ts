/**
 * `codemod` — the command, its file selection, and its report.
 *
 * Read-only by default, for the reason the rest of this CLI is read-only: trust before edit rights.
 * A run with no flags prints the diff it *would* apply and writes nothing, so the first thing a
 * repository sees from this tool is a proposal it can reject. `--write` is the opt-in, and even
 * then every span the codemod could not decide is left exactly as it was and named in the report —
 * the failure to avoid is not a crash, it is a silent wrong rewrite that still compiles.
 */
import { join, relative, resolve } from 'node:path';

import { writeFileAtomic } from '../atomic-write';
import { SCAN_CAP_ENV, readTextFile, scanCap, toPosix } from '../fs-scan';
import type { CliIo } from '../main';
import { readProfile } from '../profile';
import type { Finding } from '../report';
import { REPORT_SCHEMA, findingJson, formatFindings, sortFindings, summarize, tallyOf } from '../report';
import { ownPackageRoot, ownVersion } from '../self';
import type { FileResult, FromMode } from './codemod';
import { FROM_ACCEPTED, TRANSFORMS, residueOf, resolveFrom, runTransforms, selectTransforms, transformsFor } from './codemod';
import { unifiedDiff } from './diff';
import { note } from './edits';
import type { EntryMap } from './entry-map';
import { buildEntryMap, findPackageRoot } from './entry-map';
import { vitestGlobals } from './globals';
import type { SyntaxParser } from './syntax-check';
import { brokeSyntax, brokeSyntaxNote, loadParser } from './syntax-check';
import type { TransformSpec } from './transform-context';

export interface CodemodOptions {
  readonly write: boolean;
  readonly verify: boolean;
  readonly list: boolean;
  readonly only: string | undefined;
  readonly skip: string | undefined;
  /** `--from`, as it was typed. Resolved here so an unknown value is one error message. */
  readonly from: string | undefined;
  /** Repository-relative paths to restrict the run to. Empty means every spec file. */
  readonly paths: readonly string[];
  /** `--format`; `text` when absent. */
  readonly format?: string | undefined;
}

// JavaScript spec files count: the mask and the transforms are language-independent, and a Jest
// suite that was never TypeScript is exactly the suite with the most `jest.` in it.
const SPEC_FILE = /\.(?:spec|test)\.[cm]?[jt]sx?$/;
const SOURCE_FILE = /(?<!\.d)\.[cm]?[jt]sx?$/;

export interface Selection {
  readonly files: string[];
  /** Paths that named no file, as they were typed. A typo in CI must not read as "nothing to do". */
  readonly missing: string[];
}

/**
 * With no path, every spec file; with a path, every source file under it. The narrow default is on
 * purpose — `jest.` in a `main.ts` is not a test to migrate, and a codemod that offers to edit
 * application code on its first run does not get a second one.
 *
 * A path is resolved against `cwd` first, so an absolute path, a `../` or a Windows separator names
 * the same file the scan listed. One that names nothing is reported rather than silently dropped:
 * `--verify` over a misspelled path used to print "Nothing left to migrate" and exit 0.
 */
export function selectFiles(cwd: string, files: readonly string[], paths: readonly string[]): Selection {
  const sources = files.filter((file) => SOURCE_FILE.test(file));

  if (paths.length === 0) {
    return { files: sources.filter((file) => SPEC_FILE.test(file)), missing: [] };
  }

  const chosen = new Set<string>();
  const missing: string[] = [];

  for (const path of paths) {
    const matched = matching(sources, normalizePath(cwd, path));

    if (matched.length === 0) {
      missing.push(path);
    }

    for (const file of matched) {
      chosen.add(file);
    }
  }

  return { files: sources.filter((file) => chosen.has(file)), missing };
}

function matching(sources: readonly string[], path: string): string[] {
  // The repository root itself, written as `.` or as the absolute path of `--cwd`.
  if (path === '') {
    return [...sources];
  }

  return sources.filter((file) => file === path || file.startsWith(`${path}/`));
}

function normalizePath(cwd: string, path: string): string {
  return toPosix(relative(cwd, resolve(cwd, path))).replace(/\/+$/, '');
}

/** `--list`: the transforms, marked for what this run would skip, and the generated table. */
export function listing(entries: EntryMap | undefined, selected: readonly TransformSpec[]): string {
  const rows = TRANSFORMS.map((transform) => {
    const mark = selected.includes(transform) ? ' ' : '-';

    return `  ${mark} ${transform.id.padEnd(26)}${transform.summary}`;
  });
  const table =
    entries === undefined
      ? ['  (no installed vitest-auto-spy found — the two import transforms will decline to run)']
      : [...entries.byName]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([name, specifiers]) => `  ${name.padEnd(30)}${specifiers.join(', ')}`);

  return ['Transforms', ...rows, '', `Entry-point table (${entries?.source ?? 'unavailable'})`, ...table].join('\n');
}

function fired(result: FileResult): string[] {
  return [...result.fired]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, count]) => `  ${id.padEnd(26)}${count} edit${count === 1 ? '' : 's'}`);
}

function reportFile(result: FileResult, io: CliIo): void {
  io.out(`\n${result.file}`);

  for (const line of fired(result)) {
    io.out(line);
  }

  for (const line of result.importLines) {
    io.out(`    ${line.replace(/\n/g, '\n    ')}`);
  }

  const diff = unifiedDiff(result.file, result.before, result.after);

  if (diff !== '') {
    io.out(`\n${diff}`);
  }
}

/**
 * The files that could be read, as `[path, text]`. A file the scan listed and something removed
 * before this line is skipped rather than treated as an empty one, which would report every
 * transform as "nothing left to do" for it.
 */
export function readAll(cwd: string, files: readonly string[]): [string, string][] {
  return files.flatMap((file): [string, string][] => {
    const text = readTextFile(join(cwd, file));

    return text === undefined ? [] : [[file, text]];
  });
}

function failureNote(file: string, error: unknown, writing: boolean): Finding {
  const reason = error instanceof Error ? error.message : String(error);

  return note({
    check: writing ? 'codemod-write-failed' : 'codemod-file-failed',
    severity: 'error',
    file,
    line: 1,
    message: writing ? `The rewrite could not be written: ${reason}` : `The codemod stopped on this file: ${reason}`,
    fix: writing
      ? 'The file on disk is unchanged. Fix the permission or the disk and run again.'
      : 'Nothing in this file was changed and the rest of the run went on. Migrate it by hand, and report the file shape that did this.',
  });
}

/** One file's work, with a failure turned into a finding so the other files still run. */
function guarded<T>(file: string, work: () => T, failed: (finding: Finding) => T): T {
  try {
    return work();
  } catch (error) {
    return failed(failureNote(file, error, false));
  }
}

function verifyCommand(cwd: string, files: readonly string[], plan: RunPlan, io: CliIo): number {
  const { selected, mode } = plan;
  const findings = readAll(cwd, files).flatMap(([file, text]) =>
    guarded(
      file,
      () => residueOf(file, text, transformsFor(mode, selected, text)),
      (finding) => [finding],
    ),
  );
  const exitCode = findings.length === 0 ? 0 : 1;

  if (plan.options.format === 'json') {
    io.out(JSON.stringify(codemodDocument(plan, cwd, { results: [], findings }, exitCode), undefined, 2));

    return exitCode;
  }

  io.out(
    `${files.length} file${files.length === 1 ? '' : 's'} matched against ${selected.length} transform pattern${selected.length === 1 ? '' : 's'}.\n`,
  );

  if (findings.length === 0) {
    io.out('Nothing left to migrate.');

    return 0;
  }

  io.out(formatFindings(findings));
  io.out(`\n${summarize(findings)}`);

  return 1;
}

interface RunTotals {
  readonly results: readonly FileResult[];
  readonly findings: readonly Finding[];
}

interface RunPlan {
  readonly options: CodemodOptions;
  readonly selected: readonly TransformSpec[];
  readonly mode: FromMode;
  readonly profileEntry: string;
  readonly globals: boolean | undefined;
}

/**
 * A rewrite that stopped parsing is not applied, whatever the rest of the report says.
 *
 * Every bug of this shape — a name inserted after a line comment, a rename that landed on a
 * declaration — produced a green report over a file that no longer compiled. The result is checked
 * against the consumer's own `typescript`; where there is none, this is a no-op.
 */
export function verified(parser: SyntaxParser | undefined, result: FileResult): FileResult {
  const broken =
    parser === undefined || result.before === result.after ? undefined : brokeSyntax(parser, result.file, result.before, result.after);

  if (broken === undefined) {
    return result;
  }

  return {
    ...result,
    after: result.before,
    fired: new Map(),
    importLines: [],
    notes: [...result.notes, brokeSyntaxNote(result.file, result.after, broken)],
  };
}

function failedResult(file: string, source: string, finding: Finding): FileResult {
  return { file, before: source, after: source, fired: new Map(), importLines: [], notes: [finding], residue: [] };
}

function transformOne(
  file: string,
  source: string,
  plan: RunPlan,
  entries: EntryMap | undefined,
  parser: SyntaxParser | undefined,
): FileResult[] {
  const selected = transformsFor(plan.mode, plan.selected, source);

  if (!selected.some((transform) => transform.residue.test(source))) {
    return [];
  }

  return [verified(parser, runTransforms({ file, source, entries, preferredEntry: plan.profileEntry, selected, globals: plan.globals }))];
}

/** Writes one result; a failure keeps the file as it was and says so. */
function written(cwd: string, result: FileResult): FileResult {
  try {
    writeFileAtomic(join(cwd, result.file), result.after);

    return result;
  } catch (error) {
    return {
      ...result,
      after: result.before,
      fired: new Map(),
      importLines: [],
      notes: [...result.notes, failureNote(result.file, error, true)],
    };
  }
}

function transformAll(cwd: string, files: readonly string[], plan: RunPlan): RunTotals {
  const entries = buildEntryMap(findPackageRoot(cwd, ownPackageRoot()));
  const parser = loadParser(cwd);
  const results = readAll(cwd, files).flatMap(([file, source]) =>
    guarded(
      file,
      () => transformOne(file, source, plan, entries, parser),
      (finding) => [failedResult(file, source, finding)],
    ),
  );
  const touched = results
    .filter((result) => result.before !== result.after || result.notes.length > 0 || result.residue.length > 0)
    .map((result) => (plan.options.write && result.before !== result.after ? written(cwd, result) : result));

  return { results: touched, findings: touched.flatMap((result) => [...result.notes, ...result.residue]) };
}

function editCount(result: FileResult): number {
  return [...result.fired.values()].reduce((sum, count) => sum + count, 0);
}

function summary(totals: RunTotals, write: boolean): string {
  const changed = totals.results.filter((result) => result.before !== result.after);
  const edits = changed.reduce((sum, result) => sum + editCount(result), 0);
  const verb = write ? 'written' : 'would change';

  return `${changed.length} file${changed.length === 1 ? '' : 's'} ${verb}, ${edits} edit${edits === 1 ? '' : 's'}`;
}

/** The command. Returns the exit code; every byte of output goes through `io`. */
export function runCodemod(cwd: string, options: CodemodOptions, io: CliIo): number {
  const selected = selectTransforms(options.only, options.skip);

  if (typeof selected === 'string') {
    io.err(selected);

    return 2;
  }

  const mode = resolveFrom(options.from);

  if (mode === undefined) {
    io.err(`Unknown --from value: ${options.from}. Accepted values: ${FROM_ACCEPTED}.`);

    return 2;
  }

  if (options.format === 'markdown') {
    io.err('codemod prints text or json; --format markdown is for doctor and perf. Nothing ran.');

    return 2;
  }

  const profile = readProfile(cwd);

  if (profile.filesTruncated) {
    io.err(
      `The repository scan stopped at its safety cap of ${scanCap()} files — part of the tree was never looked at, so a clean result here is not a migrated repository. Raise the cap with ${SCAN_CAP_ENV}, or pass the directories to migrate as arguments: \`npx vitest-auto-spy codemod src/app\`.\n`,
    );
  }

  const selection = selectFiles(cwd, profile.files, options.paths);
  const json = options.format === 'json';

  if (!json) {
    io.out(`vitest-auto-spy codemod — ${cwd}`);
  }

  if (selection.missing.length > 0 && !options.list) {
    io.err(`\nNo file under ${cwd} matches ${selection.missing.join(', ')}. Nothing was read, so nothing here is a clean result.`);

    return 2;
  }

  if (options.list) {
    // `auto` decides per file, so the listing shows every transform it might reach; a named
    // dialect narrows the table to what this run would actually apply.
    const entries = buildEntryMap(findPackageRoot(cwd, ownPackageRoot()));
    const shown = mode === 'auto' ? selected : transformsFor(mode, selected, '');

    io.out(json ? JSON.stringify(listingDocument(entries, shown), undefined, 2) : listing(entries, shown));

    return 0;
  }

  const plan: RunPlan = { options, selected, mode, profileEntry: profile.entry, globals: vitestGlobals(profile) };

  if (options.verify) {
    return verifyCommand(cwd, selection.files, plan, io);
  }

  return report(transformAll(cwd, selection.files, plan), plan, cwd, io);
}

export function listingDocument(entries: EntryMap | undefined, selected: readonly TransformSpec[]): object {
  return {
    schema: REPORT_SCHEMA,
    command: 'codemod',
    version: ownVersion(),
    transforms: TRANSFORMS.map((transform) => ({
      id: transform.id,
      family: transform.family,
      summary: transform.summary,
      selected: selected.includes(transform),
    })),
    entries:
      entries === undefined
        ? null
        : { source: entries.source, byName: Object.fromEntries([...entries.byName].sort(([a], [b]) => a.localeCompare(b))) },
  };
}

/** `--format json`: the whole run as one document, for CI to read instead of scraping the text. */
function codemodDocument(plan: RunPlan, cwd: string, totals: RunTotals, exitCode: number): object {
  return {
    schema: REPORT_SCHEMA,
    command: 'codemod',
    version: ownVersion(),
    cwd,
    run: plan.options.verify ? 'verify' : plan.options.write ? 'write' : 'dry-run',
    exitCode,
    tally: tallyOf(totals.findings),
    files: totals.results.map((result) => ({
      file: result.file,
      changed: result.before !== result.after,
      edits: editCount(result),
      fired: Object.fromEntries([...result.fired].sort(([a], [b]) => a.localeCompare(b))),
      imports: result.importLines,
      diff: unifiedDiff(result.file, result.before, result.after),
    })),
    findings: sortFindings(totals.findings).map(findingJson),
  };
}

function report(totals: RunTotals, plan: RunPlan, cwd: string, io: CliIo): number {
  const { options } = plan;
  // Every note this command produces is a warning or an error — it only writes one when a span was
  // left alone — so a non-empty report is always something a person still has to do.
  const exitCode = totals.findings.length === 0 ? 0 : 1;

  if (options.format === 'json') {
    io.out(JSON.stringify(codemodDocument(plan, cwd, totals, exitCode), undefined, 2));

    return exitCode;
  }

  io.out(options.write ? 'Writing files.\n' : 'Dry run — nothing is written. Re-run with --write to apply.\n');

  for (const result of totals.results) {
    reportFile(result, io);
  }

  io.out(`\n${summary(totals, options.write)}`);

  if (exitCode === 0) {
    return 0;
  }

  io.out(`\n${formatFindings(totals.findings)}`);
  io.out(`\n${summarize(totals.findings)}`);

  return exitCode;
}
