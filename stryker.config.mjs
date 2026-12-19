import { createHash } from 'node:crypto';

// Stryker merges out-of-scope cached mutants into its score, so a targeted run needs its own cache.
const scopeIndex = process.argv.findLastIndex((arg) => arg === '--mutate' || arg.startsWith('--mutate=') || arg.startsWith('-m'));
const scope = process.argv[scopeIndex]?.replace(/^(?:--mutate=?|-m)/, '') || process.argv[scopeIndex + 1];
const scopeKey = scopeIndex < 0 ? '' : `-${createHash('sha256').update(scope).digest('hex').slice(0, 16)}`;

/**
 * Mutation testing over the spy core — the modules every spy a consumer creates runs through:
 * `npm run test:mutation`. Not part of `npm run check`: a full run takes about 20 minutes, so CI runs
 * it in `mutation.yml`, incrementally.
 *
 * @type {import('@stryker-mutator/api/core').PartialStrykerOptions}
 */
export default {
  plugins: ['@stryker-mutator/vitest-runner', './scripts/stryker-vitest-runner.mjs'],
  testRunner: 'vitest-5',
  vitest: { configFile: 'vitest.mutation.config.mts' },
  mutate: [
    'src/lib/function-spy.ts',
    'src/lib/fast-spy.ts',
    'src/lib/fast-mock-state.ts',
    'src/lib/create-spy-from-class.ts',
    'src/lib/create-spy-from-instance.ts',
    'src/lib/args-map.ts',
    'src/lib/serialize-args.ts',
    'src/lib/auto-mock.ts',
    'src/lib/create-mock.ts',
    'src/lib/mock-deep.ts',
    'src/lib/prop-mock.ts',
    'src/lib/accessor-spy.ts',
    'src/lib/constructor-spy.ts',
    'src/lib/observable-spy.ts',
    'src/lib/spy-defaults.ts',
    // Where bugs were found that the suite missed: these get the same floor as the spy core.
    'src/lib/lazy-spy-proxy.ts',
    'src/lib/reset-auto-spy.ts',
    'src/lib/jasmine-global.ts',
    'src/lib/stray-listeners.ts',
  ],
  ignorePatterns: [
    '/.agents',
    '/.claude',
    '/coverage',
    '/coverage-*',
    '/docs',
    '/docs-site/node_modules',
    '/docs-site/.vitepress/cache',
    '/docs-site/.vitepress/dist',
    '/articles',
    '/tasks',
    '/review',
    '/release-audit-surface',
    '/bench-results*.json',
    '/.cache',
    '/.vitest',
    '/reports',
    '/tools/release-checks/target',
  ],
  disableTypeChecks: 'src/**/*.ts',
  coverageAnalysis: 'perTest',
  // 91.04 % on 2026-09-29, on an idle machine. Raise the floor as survivors are killed.
  // Stryker scores the run as a whole: there is no per-file `break`, so a weak module can hide behind
  // strong ones. `npm run test:mutation:survivors` lists the survivors file by file.
  thresholds: { high: 95, low: 90, break: 90 },
  reporters: ['clear-text', 'progress', 'html', 'json'],
  htmlReporter: { fileName: 'reports/mutation/index.html' },
  jsonReporter: { fileName: 'reports/mutation/mutation.json' },
  incrementalFile: `reports/mutation/stryker-incremental${scopeKey}.json`,
  tempDirName: '.stryker-tmp',
  cleanTempDir: 'always',
};
