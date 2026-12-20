#!/usr/bin/env node
// What every published entry point costs to import, measured two ways.
//
// `docs-site/core/performance.md` publishes a cold-import table, and until now nothing produced it:
// the numbers were measured by hand, once, and no committed harness could reproduce them or notice
// them getting worse. This repository has already paid for that gap — every entry point used to
// inline its own copy of the core, which is invisible in a test run and obvious in a module graph.
//
// So this measures two different things and keeps them apart, because only one of them can be gated:
//
//   A. The module graph per entry — how many modules esbuild pulls in and how many bytes they weigh,
//      read off a `metafile` with the peer dependencies external. Exact, identical on every machine,
//      and therefore gateable: `cold-import.json` holds the baseline and `--check` fails on drift.
//   B. Cold `import()` time per entry — a fresh `node` process per measurement, best and median of a
//      few runs. Useful, and a property of the machine it ran on, so it is printed and never gated.
//
// Usage:
//   node scripts/cold-import.mjs               measure and print both tables
//   node scripts/cold-import.mjs --check       compare part A against the baseline, exit 1 on drift
//   node scripts/cold-import.mjs --update      rewrite the baseline from this run
//   node scripts/cold-import.mjs --release     measure and record the release graph, without timing
//   node scripts/cold-import.mjs --check-release  check release growth without writing
//   node scripts/cold-import.mjs --no-timing   part A only, no child processes (fast, for CI)
//   node scripts/cold-import.mjs --runs <n>    timing runs per entry (default 7)
//   node scripts/cold-import.mjs --markdown    render the tables as markdown
import { build } from 'esbuild';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { argv, execPath, exit, stderr, stdout, version } from 'node:process';
import { fileURLToPath } from 'node:url';

import { renderHeading, renderTable, styleFor } from './bench-table.mjs';
import { hasSizeNote, readPendingChangelog } from './changelog-notes.mjs';
import { externalizeBareImports } from './externals.mjs';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const BASELINE = join(REPO, 'cold-import.json');

// Growth over the baseline that still passes: 2 % of the recorded value, but never less than one
// module — a graph of eight modules has no meaningful percentage.
const TOLERANCE_RATIO = 0.02;
const MIN_MODULE_SLACK = 1;

// The same threshold as scripts/size-entries.mjs, where the history behind the number is.
const NOTE_RATIO = 0.03;

const DEFAULT_RUNS = 7;

function usage() {
  // The file's own header, so the help and the comment cannot drift apart.
  stdout.write(
    readFileSync(new URL(import.meta.url), 'utf8')
      .split('\n')
      .slice(1, 25)
      .join('\n')
      .replace(/^\/\/ ?/gm, ''),
  );
  stdout.write('\n');
}

function fail(message) {
  stderr.write(`cold-import: ${message}\n`);
  exit(1);
}

/**
 * Every subpath in `exports`, in the order the package declares them, with the file each resolves
 * to. `./package.json` is exported for tools that resolve it (and for `doctor`'s own version read),
 * and it is a manifest rather than a module — there is no module graph to weigh.
 */
function readEntries() {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));

  return Object.entries(pkg.exports ?? {}).flatMap(([subpath, condition]) => {
    const target = typeof condition === 'string' ? condition : (condition.import?.default ?? condition.import ?? condition.default);

    if (typeof target !== 'string') {
      fail(`no ESM target for the "${subpath}" export — has the exports map changed shape?`);
    }

    if (!target.endsWith('.js')) {
      return [];
    }

    return {
      subpath,
      specifier: subpath === '.' ? pkg.name : `${pkg.name}${subpath.slice(1)}`,
      file: join(REPO, target),
    };
  });
}

/** Part A: the module graph of one entry, straight off esbuild's metafile. */
async function measureGraph(entry) {
  const result = await build({
    entryPoints: [entry.file],
    bundle: true,
    metafile: true,
    write: false,
    format: 'esm',
    // `node`, not `neutral`: builtins are external here rather than unresolvable, which is what a
    // consumer's graph looks like too.
    platform: 'node',
    // Every bare specifier is somebody else's code — this package ships no runtime dependencies —
    // so the graph left is this package's own. A hand-listed `external` drifted: `@angular/forms`
    // was missing, and 268 kB of it sat inside the `/signal-forms` baseline.
    plugins: [externalizeBareImports],
    logLevel: 'silent',
  });

  const inputs = Object.values(result.metafile.inputs);
  const peers = new Set();

  for (const input of inputs) {
    for (const imported of input.imports ?? []) {
      // Externals only, and no builtins: `node:fs` is already resident in every process, so
      // pre-loading it would measure nothing.
      if (imported.external && !imported.path.startsWith('node:')) {
        peers.add(imported.path);
      }
    }
  }

  return {
    modules: inputs.length,
    bytes: inputs.reduce((total, input) => total + input.bytes, 0),
    peers: [...peers],
  };
}

/**
 * Part B: one cold `import()` in a process that has never seen the package.
 *
 * The timer lives inside the child and brackets the import alone, so Node's own startup — the other
 * half of what a worker pays — stays out of the number.
 */
function timeImport(specifier, peers = []) {
  // Pre-loaded before the clock starts, and only when the caller asks: with the peers resident, the
  // number left is this package's own share of the same import. A peer that will not load in Node
  // is skipped rather than fatal — it then stays inside the timed part, which understates the share
  // rather than inventing one.
  const preload = `
    for (const peer of ${JSON.stringify(peers)}) {
      try {
        await import(peer);
      } catch {}
    }
  `;
  const source = `
    ${peers.length > 0 ? preload : ''}
    const started = performance.now();
    await import(${JSON.stringify(specifier)});
    process.stdout.write(String(performance.now() - started));
  `;
  const child = spawnSync(execPath, ['--input-type=module', '-e', source], { cwd: REPO, encoding: 'utf8' });

  if (child.status !== 0) {
    // The thrown message, not the code frame above it — the frame is the source line of the `throw`.
    const lines = (child.stderr || '').split('\n');
    const thrown = lines.find((line) => /^[A-Za-z]*Error: /.test(line));
    const message = thrown ? thrown.replace(/^[A-Za-z]*Error: /, '') : (lines.find(Boolean) ?? 'import failed');
    const reason = message.replace('[vitest-auto-spy] ', '').split('. ')[0].trim();

    return { error: reason.length > 64 ? `${reason.slice(0, 64)}…` : reason };
  }

  return { milliseconds: Number(child.stdout) };
}

/** Why an entry cannot be timed in Node at all, or `undefined` when it can. */
function timingSkipReason(subpath) {
  // `bun:test` has no Node resolution, so these two throw before the import is even attempted. They
  // are still measured in part A, where the peers are external.
  return subpath === './bun' || subpath === './bun-angular' ? 'imports bun:test' : undefined;
}

function measureTimings(entries, runs) {
  return entries.map((entry) => {
    const skip = timingSkipReason(entry.subpath);

    if (skip) {
      return { ...entry, skipped: skip };
    }

    const samples = [];
    const ours = [];

    for (let run = 0; run < runs; run += 1) {
      const attempt = timeImport(entry.specifier);

      if (attempt.error) {
        return { ...entry, skipped: attempt.error };
      }

      samples.push(attempt.milliseconds);

      const withPeers = timeImport(entry.specifier, entry.peers ?? []);

      if (!withPeers.error) {
        ours.push(withPeers.milliseconds);
      }
    }

    samples.sort((left, right) => left - right);
    ours.sort((left, right) => left - right);

    return {
      ...entry,
      best: samples[0],
      median: samples[Math.floor(samples.length / 2)],
      ours: ours.length > 0 ? ours[Math.floor(ours.length / 2)] : undefined,
      runs: samples.length,
    };
  });
}

function formatBytes(bytes) {
  return `${(bytes / 1000).toFixed(1)} kB`;
}

function formatDelta(current, baseline, format) {
  const delta = current - baseline;

  if (delta === 0) {
    return '=';
  }

  const percent = baseline === 0 ? 0 : (delta / baseline) * 100;

  return `${delta > 0 ? '+' : '-'}${format(Math.abs(delta))} (${percent > 0 ? '+' : ''}${percent.toFixed(1)}%)`;
}

function readBaseline() {
  try {
    return JSON.parse(readFileSync(BASELINE, 'utf8'));
  } catch {
    return undefined;
  }
}

function baselineFrom(measurements) {
  const entries = {};

  for (const { subpath, modules, bytes } of [...measurements].sort((left, right) => left.subpath.localeCompare(right.subpath))) {
    entries[subpath] = { modules, bytes };
  }

  return {
    measuredOn: new Date().toISOString().slice(0, 10),
    node: version,
    tolerance: { ratio: TOLERANCE_RATIO, minModuleSlack: MIN_MODULE_SLACK },
    entries,
  };
}

function writeBaseline(measurements) {
  const baseline = { ...baselineFrom(measurements), released: readBaseline()?.released };

  writeFileSync(BASELINE, `${JSON.stringify(baseline, undefined, 2)}\n`);
}

function markReleased(measurements) {
  const pkg = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));
  const tool = spawnSync(
    'cargo',
    ['run', '--quiet', '--locked', '--manifest-path', 'tools/release-checks/Cargo.toml', '--', 'graph-release-baseline', pkg.version],
    { cwd: REPO, input: JSON.stringify(baselineFrom(measurements)), stdio: ['pipe', 'inherit', 'inherit'] },
  );

  if (tool.status !== 0) {
    fail(tool.error?.message ?? 'could not record the measured release baseline.');
  }
}

/** The size gate's rule applied to the module graph — see scripts/changelog-notes.mjs. */
function unexplainedGrowth(measurements, baseline, stamping = false) {
  const released = baseline.released;

  if (!released?.entries) {
    return ['cold-import.json has no `released` block — run `node scripts/cold-import.mjs --release` once.'];
  }

  const { pending } = readPendingChangelog(REPO, { exact: stamping });

  return measurements.flatMap(({ subpath, modules, bytes }) => {
    const before = released.entries[subpath];
    const grew = before && (modules > before.modules || bytes > before.bytes * (1 + NOTE_RATIO));

    if (!grew || hasSizeNote(pending, subpath)) {
      return [];
    }

    return [`${subpath}: ${before.modules} -> ${modules} modules, ${before.bytes} -> ${bytes} B since ${released.version}`];
  });
}

/** Compare one metric against its baseline; `undefined` when it is inside tolerance. */
function violation(label, current, recorded, slack) {
  const allowance = Math.max(recorded * TOLERANCE_RATIO, slack);

  if (current > recorded + allowance) {
    return `${label} grew ${recorded} -> ${current}`;
  }

  if (current < recorded - allowance) {
    return `${label} shrank ${recorded} -> ${current}`;
  }

  return undefined;
}

function checkAgainstBaseline(measurements, baseline) {
  const recorded = baseline.entries ?? {};
  const problems = [];

  for (const measurement of measurements) {
    const entry = recorded[measurement.subpath];

    if (!entry) {
      problems.push(`${measurement.subpath}: not in the baseline`);
      continue;
    }

    const found = [
      violation('modules', measurement.modules, entry.modules, MIN_MODULE_SLACK),
      violation('bytes', measurement.bytes, entry.bytes, 0),
    ].filter(Boolean);

    if (found.length > 0) {
      problems.push(`${measurement.subpath}: ${found.join(', ')}`);
    }
  }

  for (const subpath of Object.keys(recorded)) {
    if (!measurements.some((measurement) => measurement.subpath === subpath)) {
      problems.push(`${subpath}: in the baseline but no longer exported`);
    }
  }

  return problems;
}

function printGraphTable(measurements, baseline, style) {
  const compare = Boolean(baseline);
  const headers = compare ? ['Entry', 'Modules', 'Δ modules', 'Bytes', 'Δ bytes'] : ['Entry', 'Modules', 'Bytes'];
  const rows = measurements.map((measurement) => {
    const entry = baseline?.entries?.[measurement.subpath];

    if (!compare) {
      return [measurement.subpath, String(measurement.modules), formatBytes(measurement.bytes)];
    }

    return [
      measurement.subpath,
      String(measurement.modules),
      entry ? formatDelta(measurement.modules, entry.modules, (value) => String(value)) : 'new',
      formatBytes(measurement.bytes),
      entry ? formatDelta(measurement.bytes, entry.bytes, formatBytes) : 'new',
    ];
  });

  stdout.write(`${renderHeading('Module graph per entry (deterministic, gated)', style).join('\n')}\n`);
  stdout.write(`${renderTable(headers, rows, { style }).join('\n')}\n`);
}

/** The package's own share of one entry's cold import — the rest is the peers it re-exports from. */
function formatShare(timing) {
  if (timing.ours === undefined || timing.median === 0) {
    return ['—', '—'];
  }

  return [timing.ours.toFixed(1), `${((timing.ours / timing.median) * 100).toFixed(1)}%`];
}

function printTimingTable(timings, runs, style) {
  const headers = ['Entry', 'Best, ms', 'Median, ms', 'This package, ms', 'Its share', 'Runs'];
  const rows = timings.map((timing) =>
    timing.skipped
      ? [timing.subpath, 'skipped', timing.skipped, '—', '—', '—']
      : [timing.subpath, timing.best.toFixed(1), timing.median.toFixed(1), ...formatShare(timing), String(timing.runs)],
  );

  stdout.write(`${renderHeading(`Cold import, ${runs} runs per entry (machine-local, never gated)`, style).join('\n')}\n`);
  stdout.write(`${renderTable(headers, rows, { style }).join('\n')}\n`);
  stdout.write(`\nThese milliseconds describe this machine and this ${version} only — they are documentation, not a\n`);
  stdout.write('gate, and a number from another machine is not comparable. Only the table above is checked.\n');
  stdout.write('"This package" is the same import measured again with the peer dependencies already resident, so\n');
  stdout.write('the difference is Angular, Vitest and rxjs loading — not this package. Read the share, not the total.\n');
}

async function main() {
  if (argv.includes('--help') || argv.includes('-h')) {
    usage();

    return;
  }

  const check = argv.includes('--check');
  const update = argv.includes('--update');
  const release = argv.includes('--release');
  const checkRelease = argv.includes('--check-release');
  const timing = !argv.includes('--no-timing') && !check && !release && !checkRelease;
  const runsFlag = argv.indexOf('--runs');
  const runs = runsFlag === -1 ? DEFAULT_RUNS : Number(argv[runsFlag + 1]);

  if (!Number.isInteger(runs) || runs < 1) {
    fail('--runs needs a positive integer');
  }

  const entries = readEntries();
  const missing = entries.filter((entry) => {
    try {
      readFileSync(entry.file);

      return false;
    } catch {
      return true;
    }
  });

  if (missing.length > 0) {
    fail(`dist/ is missing ${missing.map((entry) => entry.subpath).join(', ')} — run \`npm run build\` first.`);
  }

  const style = styleFor(stdout, argv);
  const measurements = [];

  for (const entry of entries) {
    measurements.push({ ...entry, ...(await measureGraph(entry)) });
  }

  if (release || checkRelease) {
    const baseline = readBaseline();

    if (!baseline?.entries) {
      fail('no readable cold-import.json to use for the release baseline.');
    }

    const unexplained = baseline.released?.entries ? unexplainedGrowth(measurements, baseline, true) : [];

    if (unexplained.length > 0) {
      fail(`explain graph growth in CHANGELOG.md before recording the release baseline:\n${unexplained.join('\n')}`);
    }

    if (release) {
      markReleased(measurements);
    }

    return;
  }

  if (update) {
    writeBaseline(measurements);
    printGraphTable(measurements, undefined, style);
    stdout.write(`\ncold-import: baseline written to cold-import.json (${measurements.length} entries, ${version}).\n`);

    return;
  }

  const baseline = readBaseline();

  if (check && !baseline) {
    fail('no cold-import.json to check against — run `node scripts/cold-import.mjs --update` first.');
  }

  printGraphTable(measurements, baseline, style);

  if (check) {
    const problems = checkAgainstBaseline(measurements, baseline);
    const unexplained = unexplainedGrowth(measurements, baseline);

    if (unexplained.length > 0) {
      stderr.write(`\ncold-import: grown past ${NOTE_RATIO * 100}% or a module since the last release, with no CHANGELOG note:\n`);

      for (const problem of unexplained) {
        stderr.write(`  - ${problem}\n`);
      }

      stderr.write('cold-import: explain it in the pending CHANGELOG section; `cold-import:update` does not clear this.\n');
    }

    if (problems.length > 0) {
      stderr.write(`\ncold-import: the module graph moved beyond tolerance (${TOLERANCE_RATIO * 100}% or one module):\n`);

      for (const problem of problems) {
        stderr.write(`  - ${problem}\n`);
      }

      stderr.write('cold-import: if the change is intended, run `npm run cold-import:update` and commit the baseline.\n');
    }

    if (problems.length > 0 || unexplained.length > 0) {
      exit(1);
    }

    stdout.write(`\ncold-import: ${measurements.length} entries within tolerance of the baseline.\n`);

    return;
  }

  if (timing) {
    stdout.write('\n');
    printTimingTable(measureTimings(measurements, runs), runs, style);
  }
}

await main();
