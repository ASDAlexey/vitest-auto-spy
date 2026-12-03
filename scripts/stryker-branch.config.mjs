import { execFileSync } from 'node:child_process';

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

/**
 * Mutation testing over the lines this branch changed in the modules `stryker.config.mjs` mutates,
 * against `git merge-base` with `master` (`STRYKER_DIFF_BASE` overrides it), uncommitted edits
 * included: `npm run test:mutation:branch`.
 *
 * @type {import('@stryker-mutator/api/core').PartialStrykerOptions}
 */
export default {
  ...base,
  mutate,
  // Hybrid static mutants run against their covering tests only; measured in CONTRIBUTING.md.
  ignoreStatic: true,
  incremental: false,
  incrementalFile: 'reports/mutation/stryker-incremental-branch.json',
};
