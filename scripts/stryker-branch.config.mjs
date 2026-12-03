import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import base from '../stryker.config.mjs';

const diffBase = process.env.STRYKER_DIFF_BASE ?? 'master';
const diff = execFileSync('git', ['diff', '-U0', '--no-color', '--no-ext-diff', '--merge-base', diffBase, '--', ...base.mutate], {
  encoding: 'utf8',
});

const mutate = [];
let file;
for (const line of diff.split('\n')) {
  if (line.startsWith('+++ ')) file = line.startsWith('+++ b/') ? line.slice(6) : undefined;
  const hunk = /^@@ -\S+ \+(\d+)(?:,(\d+))? @@/.exec(line);
  const count = Number(hunk?.[2] ?? 1);
  if (file && hunk && count > 0) mutate.push(`${file}:${hunk[1]}-${Number(hunk[1]) + count - 1}`);
}

if (mutate.length === 0) {
  console.log(`No line of the mutated modules differs from ${diffBase}: nothing to run.`);
  process.exit(0);
}

const REPORT = 'reports/mutation/mutation.json';
const RECHECK_REPORT = 'reports/mutation/mutation-static.json';
const pass = process.env.STRYKER_BRANCH_PASS;

const mutantKey = (mutant) => `${mutant.mutatorName}@${mutant.location.start.line}:${mutant.location.start.column}=${mutant.replacement}`;

function stryker(env, args) {
  return spawnSync(process.execPath, [process.argv[1], 'run', fileURLToPath(import.meta.url), ...args], {
    stdio: 'inherit',
    env: { ...process.env, ...env },
  }).status;
}

function score(report) {
  const statuses = Object.values(report.files).flatMap((entry) => entry.mutants.map((mutant) => mutant.status));
  const detected = statuses.filter((status) => status === 'Killed' || status === 'Timeout').length;
  const undetected = statuses.filter((status) => status === 'Survived' || status === 'NoCoverage').length;
  return detected + undetected === 0 ? 100 : (100 * detected) / (detected + undetected);
}

// `ignoreStatic` runs a static mutant only against the tests that loaded its module, often just the spec
// that imports a second copy of the engine, so a static survivor is rerun against the whole suite.
if (pass === undefined) {
  rmSync(REPORT, { force: true });
  rmSync(RECHECK_REPORT, { force: true });
  const runAt = process.argv.indexOf('run');
  const firstStatus = stryker({ STRYKER_BRANCH_PASS: 'scoped' }, process.argv.slice(runAt + 2));
  if (firstStatus !== 0 || !existsSync(REPORT)) process.exit(firstStatus || 2);

  const report = JSON.parse(readFileSync(REPORT, 'utf8'));
  const recheck = Object.entries(report.files).flatMap(([name, entry]) =>
    entry.mutants
      .filter((mutant) => mutant.static && mutant.status === 'Survived')
      .map((mutant) => `${name}:${mutant.location.start.line}-${mutant.location.end.line}`),
  );

  if (recheck.length > 0) {
    console.log(`\nRechecking ${recheck.length} static survivor(s) against the whole suite: ${recheck.join(' ')}\n`);
    const recheckStatus = stryker({ STRYKER_BRANCH_PASS: 'static', STRYKER_BRANCH_RECHECK: [...new Set(recheck)].join('\n') }, []);
    if (recheckStatus !== 0 || !existsSync(RECHECK_REPORT)) process.exit(recheckStatus || 2);

    const rechecked = new Map(
      Object.entries(JSON.parse(readFileSync(RECHECK_REPORT, 'utf8')).files).flatMap(([name, entry]) =>
        entry.mutants.map((mutant) => [`${name}#${mutantKey(mutant)}`, mutant]),
      ),
    );
    for (const [name, entry] of Object.entries(report.files)) {
      entry.mutants = entry.mutants.map((mutant) => {
        const exact = rechecked.get(`${name}#${mutantKey(mutant)}`);
        if (exact && mutant.status !== exact.status) {
          console.log(
            `${name}:${mutant.location.start.line}:${mutant.location.start.column}  ${mutant.mutatorName}  ${mutant.status} → ${exact.status}`,
          );
        }
        return exact ?? mutant;
      });
    }
    writeFileSync(REPORT, JSON.stringify(report));
  }

  const final = score(report);
  const floor = base.thresholds.break;
  console.log(`\nBranch mutation score: ${final.toFixed(2)} % (floor ${floor} %).`);
  process.exit(final < floor ? 1 : 0);
}

/**
 * Mutation testing over the lines this branch changed in the modules `stryker.config.mjs` mutates,
 * against `git merge-base` with `master` (`STRYKER_DIFF_BASE` overrides it), uncommitted edits
 * included: `npm run test:mutation:branch`. Loaded without `STRYKER_BRANCH_PASS`, this module only
 * launches the passes and merges their reports.
 *
 * @type {import('@stryker-mutator/api/core').PartialStrykerOptions}
 */
export default pass === 'static'
  ? {
      ...base,
      mutate: process.env.STRYKER_BRANCH_RECHECK.split('\n'),
      reporters: ['clear-text', 'progress', 'json'],
      jsonReporter: { fileName: RECHECK_REPORT },
      thresholds: { ...base.thresholds, break: null },
      incremental: false,
      incrementalFile: 'reports/mutation/stryker-incremental-branch-static.json',
    }
  : {
      ...base,
      mutate,
      // Hybrid static mutants run against their covering tests only; measured in CONTRIBUTING.md.
      ignoreStatic: true,
      thresholds: { ...base.thresholds, break: null },
      incremental: false,
      incrementalFile: 'reports/mutation/stryker-incremental-branch.json',
    };
