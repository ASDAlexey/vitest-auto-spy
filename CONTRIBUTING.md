# Contributing

Thanks for taking the time to contribute! 🎉

## Getting started

```bash
git clone https://github.com/ASDAlexey/vitest-auto-spy.git
cd vitest-auto-spy
npm ci
```

## Development workflow

Install a stable Rust toolchain with Cargo for `npm run rule-counts:check` in the gate and for the
docs site's accessibility check. These checks do not run when consumers install the npm package.

| Command                           | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm test`                        | Run the test suite once                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `npm run test:watch`              | Run tests in watch mode                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `npm run test:coverage`           | Run tests with coverage (100% thresholds enforced)                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `npm run typecheck`               | Type-check the project with TypeScript 7 (`typescript-7`, an npm alias): `tsc --noEmit`, about 6× faster than 6. Everything else — tsup, ESLint, Analog, `test:types`, `types:budget`, editors — stays on `typescript` 6                                                                                                                                                                                                                                                    |
| `npm run typecheck:configs`       | The other programs the root `typecheck` does not cover: `tsconfig.zone.json`, `tsconfig.spec.json` and both bench configs, each under its own options, also on TypeScript 7                                                                                                                                                                                                                                                                                                 |
| `npm run check`                   | Every step the CI `test`, `static` and `bun` jobs run, on one Node, in waves (`scripts/check.mjs`): all static checks at once, then the suites side by side, then `build` and the checks that read `dist/`, then the invariants alone. The first failure stops the rest and prints that stage's output; `-- --serial` runs one stage at a time, `-- --verbose` prints passing stages too, `-- --no-cache` skips the local prettier / tsc / ESLint caches in `.cache/check/` |
| `npm run deps:check`              | Fail when `node_modules` drifted from `package-lock.json`, so the gate tests the versions `npm ci` installs                                                                                                                                                                                                                                                                                                                                                                 |
| `npm run test:types`              | Assert what callers **infer** — `expectTypeOf` cases under `src/type-tests`                                                                                                                                                                                                                                                                                                                                                                                                 |
| `npm run types:budget`            | Count the type instantiations `Spy<T>` costs `tsc` on a generated fixture; fails past the budget in `scripts/check-type-budget.mjs` (`--measure` prints the numbers, `--print` the fixture). Stays on TypeScript 6: 7 counts differently                                                                                                                                                                                                                                    |
| `npm run test:node`               | Run `src/node-tests/` on the real `node --test`, the only place the `node:test` adapter is not a stub                                                                                                                                                                                                                                                                                                                                                                       |
| `npm run test:shared-env`         | Re-run the suite the way `setupAutoSpy()` promises to survive: `isolate: false` on `threads`, 4 workers, each running a long line of files in one module graph and one global, `setupAutoSpy()` in the setup file, files shuffled with a fixed seed (`-- --sequence.seed=<n>` tries another order)                                                                                                                                                                          |
| `npm run test:zone`               | Run `src/zone-tests/` — the zone / `fakeAsync` suites behind `src/zone.ts`                                                                                                                                                                                                                                                                                                                                                                                                  |
| `npm run test:happy-dom`          | Re-run the suite on real happy-dom, where the DOM stubs meet the environment they repair                                                                                                                                                                                                                                                                                                                                                                                    |
| `npm run test:invariants`         | Run `src/invariants/` — the heap-plateau and teardown-shape invariants every spy has to hold                                                                                                                                                                                                                                                                                                                                                                                |
| `npm run test:mutation`           | Mutation-test the spy core with Stryker; see [Mutation testing](#mutation-testing). Not in `npm run check`                                                                                                                                                                                                                                                                                                                                                                  |
| `npm run test:mutation:survivors` | List the mutants the last run left alive as `file:line:column` links; `-- args-map` narrows it to matching files                                                                                                                                                                                                                                                                                                                                                            |
| `npm run test:bun`                | Run the core, rxjs and jasmine suites on real `bun test` (`src/bun-tests/`); the Vitest suite can only reach the Bun adapter through a stub, because `bun:test` does not resolve outside Bun                                                                                                                                                                                                                                                                                |
| `npm run test:bun:angular`        | Run the bun suites with the Angular preload (`src/bun-angular.ts`)                                                                                                                                                                                                                                                                                                                                                                                                          |
| `npm run test:rstest`             | Run the Rstest suites on real `rstest run`                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `npm run build`                   | Build the ESM + CJS bundles and type declarations                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `npm run smoke:dist`              | Prove the _package_, not the sources — every entry point loads from `dist/`, each in its own child process, and a helper from one entry still understands a double built by another                                                                                                                                                                                                                                                                                         |
| `npm run export-map:check`        | Fail when `src/cli/checks/export-map.generated.ts` (what the `doctor` wrong-entry checks read) drifts from the `exports` map — `npm run export-map` regenerates it                                                                                                                                                                                                                                                                                                          |
| `npm run ru:sync`                 | Create a placeholder for an English page with no Russian twin and delete orphans; `-- --anchors` writes the explicit `{#…}` ids translated headings must keep                                                                                                                                                                                                                                                                                                               |
| `npm run ru:check`                | The `--check` twin the gate runs — fails on placeholders, translated headings that lost the English anchor, and links that drop out of `/ru/`                                                                                                                                                                                                                                                                                                                               |
| `npm run release:notes`           | Print the GitHub Release body for a tag from the changelog — `node scripts/release-notes.mjs v3.0.0` — derived from Conventional Commits when the section is missing                                                                                                                                                                                                                                                                                                        |
| `npm run bench`                   | Micro-benchmark this package only (`bench/auto-spy.bench.ts`) — runs in any checkout, no extra install                                                                                                                                                                                                                                                                                                                                                                      |
| `npm run bench:vs`                | Head-to-head micro-benchmark against `@bugsplat/vitest-auto-spies`, `vitest-mock-extended`, `@golevelup/ts-vitest` and a hand-written `vi.fn()` control (`bench/vs-libraries.bench.ts`) — needs `npm ci --prefix bench` first                                                                                                                                                                                                                                               |
| `npm run bench:suite`             | Suite-scale harness: generates synthetic suites (1 000 / 3 000 / 10 000 tests) and measures wall-clock and peak RSS per arm. `npm run bench:suite --help` prints every option; a full run at 10 000 tests takes tens of minutes, so start with `--sizes 100 --repeats 1` to smoke-test                                                                                                                                                                                      |

For linting a few files, run `rtk proxy npx eslint <files>` from the repository root (or
`npm exec -- eslint <files>` without RTK). `npm run lint -- <files>` still passes `.` to ESLint
and scans the whole project. Leave the full lint run to `npm run check`.

### What `npm run build` checks

After tsup, the build runs `scripts/portable-dts.mjs` and `scripts/check-dist.mjs` over `dist/`. The
header of `check-dist.mjs` lists every invariant with its reason; the ones that are easy to break
by accident:

- **`node:fs` stays in the entries that need it:** the CLI, the perf reporter and profiler, the Bun
  Angular preload (it inlines `templateUrl` / `styleUrl` from disk) and `dist/setup.js`, which reads
  one `node_modules/@angular/build/package.json` for the builder-version notice. Nothing else in the
  library may read the disk.
- **Runner-free entries never name `vitest`.** `/node`, `/bun`, `/bun-angular`, `/rstest`,
  `/jasmine-compat`, `/angular-router`, `/console`, `/nestjs`, `/observer-spy` and `/rxjs`
  (`PORTABLE_ENTRIES` in `portable-dts.mjs`) are checked twice: their JS graph must not import
  `vitest`, and their declaration graph must not name it.
- **Spy types never import from `vitest` directly.** They take `Mock` / `MockInstance` from
  `src/lib/mock-types.ts`, a registry keyed on the global `VitestAutoSpyMockTypes<T>` interface. An
  entry that loads Vitest adds `export type {} from './lib/vitest-mock-types';`, which fills the
  registry with Vitest's own types. `portable-dts.mjs` no longer copies declarations; it points
  `/rxjs`'s type augmentation at the declaration chunk instead of the root entry.
- **Consumer fixtures compile.** `type-fixtures/` holds small consumer projects (`node-only`,
  `no-lib`, `angular-router-no-vitest`, `runner-free-no-vitest`, `vitest-runner-free-only`,
  `vitest-mixed`). Each is compiled against a copy of the package with only the packages it lists
  linked, so a fixture without Vitest really has no Vitest.

### Mutation testing

`npm run test:mutation` runs [Stryker](https://stryker-mutator.io/) over the spy core — the modules
listed under `mutate` in `stryker.config.mjs`, the ones every spy a consumer creates runs through.
Stryker changes one operator, condition or value at a time and checks that some test fails. A
mutant that survives is a line the suite executes but never checks: 100 % coverage cannot tell the
two apart.

- **Every release audit runs mutations.** A full run takes about 20 minutes on a laptop and is not
  part of `npm run check`. The `mutation` check in the hub's
  `tools/audit-kit/profiles/vitest-auto-spy.toml` is enabled for every `$release-audit`; it runs after
  the build, with no other checks alongside it.
- **CI runs it weekly, and on demand.** `mutation.yml` runs on Monday night and from the Actions tab,
  never on a push or a pull request. Push runs were paused in November: each push cancelled the run
  before it, and a run that never finished never saved its incremental result, so the next one
  started over — 956 changed mutants, estimated at about 2.5 hours on a GitHub runner. A weekly run
  is never cancelled. When one reaches its 165-minute budget, Stryker gets `SIGINT` and saves the
  mutants it finished, and the cache keeps that partial result too. The next run continues from it.
- **`npm run test:mutation:branch` mutates only the lines you changed.** It reads
  `git diff --merge-base master` over the modules under `mutate`, uncommitted edits included, and
  passes each changed hunk to Stryker as a range (`src/lib/fast-spy.ts:805-805`).
  `STRYKER_DIFF_BASE=<ref>` diffs against another ref. Most of a short run is the dry run of the
  whole suite: 13 mutants took 99 seconds. The run is not incremental and does not touch the full
  run's cache. It runs with `ignoreStatic`, which tests a static mutant only against the tests that
  loaded its module. A module-level constant is often loaded inside one test only, the spec that
  imports a second copy of the engine, so a killed mutant came out as survived: the four mutants of
  `OWN_MOCK_MARK` in `fast-spy.ts`. So the config runs in two passes. The first mutates the hunks
  with `ignoreStatic`; the second reruns the lines of the static survivors against the whole suite
  without it, writes `reports/mutation/mutation-static.json` and merges its statuses into
  `mutation.json`. The second pass pays its own dry run, and only when a static mutant survived. The
  score floor applies to the merged report, so a hunk with survivors fails the run; the survivors are
  listed in the same report `test:mutation:survivors` reads. `reports/mutation/index.html` shows
  the first pass only. A trailing `-- --mutate <file>:<from>-<to>` replaces the diff in the first
  pass.
- **Runs are incremental.** `reports/mutation/stryker-incremental.json` keeps the last result, and
  the next run tests only mutants in changed code or covered by changed tests. `-- --force` reruns
  everything.
- **The suite is `vitest.mutation.config.mts`**: the default suite without coverage, and without
  the two specs that make two `test.concurrent` tests wait on each other — Stryker runs concurrent
  tests one at a time and they deadlock. Code only the zone, Bun or shared-env lanes reach shows up
  as survived.
- **`scripts/stryker-vitest-runner.mjs` wraps the stock Vitest runner.** Its per-test filter does not
  match Vitest 5 test names, which silently reports every mutant as survived. Delete the wrapper once
  `@stryker-mutator/vitest-runner` handles `fullTestName`.
- **Where the survivors are.** `npm run test:mutation:survivors` prints one per line —
  `src/lib/args-map.ts:425:32  EqualityOperator  a === b → a !== b` — and the console of WebStorm or
  VS Code turns the location into a link to that line. It reads the last report and runs nothing.
  `reports/mutation/index.html` shows the same mutants over the source, with the tests that ran each
  one.
- **What was measured, and what was adopted.** Measured on 2026-12-03 over `stray-listeners.ts`,
  `serialize-args.ts` and `lazy-spy-proxy.ts` (673 mutants, 152 of them static) with `--force`, on a
  loaded 16-core laptop, so the test runs Stryker counted (`testsCompleted`) are more reliable than
  the wall time:

  | Run                                                              | Wall time | Tests run | Score   | Survived |
  | ---------------------------------------------------------------- | --------- | --------- | ------- | -------- |
  | Default config                                                   | 288 s     | 19 497    | 89.90 % | 68       |
  | `ignoreStatic: true`                                             | 172 s     | 4 401     | 89.82 % | 68       |
  | No `StringLiteral`, `ObjectLiteral`, `ArrayDeclaration`, `Regex` | 222 s     | 11 370    | 90.29 % | 54       |
  | Both                                                             | 322 s     | 4 781     | 89.75 % | 57       |

  `ignoreStatic` ignores only the 5 mutants no test covers and runs the rest of the static ones
  against their covering tests instead of the whole suite. That is where the time goes, but it is not
  exact: it hid 1 survivor and turned 3 killed mutants into false survivors, because the module-level
  code they mutate had already run. The branch run uses it and rechecks its static survivors without
  it; the full run, the weekly CI run and the release audit do not. Dropping the four mutators would
  hide survivors that are real gaps: `typeof value === 'symbol'`, the `{ once: true }` of an `abort`
  listener, the stack-frame regexes. On top of `ignoreStatic` it saves almost nothing, so every mutator stays.

- **The score has a floor.** `thresholds.break` in `stryker.config.mjs` fails the run below it.
  Raise it when you kill survivors; do not lower it to pass.

The table Stryker prints at the end of a run:

| Column       | Meaning                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| `File`       | A mutated module; `All files` is the sum                                                                   |
| `total`      | The score: detected mutants (`killed` + `timeout`) out of all of them but `errors`. The number that counts |
| `covered`    | The same, counting only mutants some test reached; it differs from `total` by `no cov`                     |
| `# killed`   | The code was broken and a test failed — the suite caught it                                                |
| `# timeout`  | The mutant made the tests hang, an endless loop for one; counted as detected                               |
| `# survived` | The code was broken and every test stayed green — a gap in the tests, the reason for the run               |
| `# no cov`   | No test executes the mutated line at all                                                                   |
| `# errors`   | The mutant could not run — the mutated code failed to load; left out of the score                          |

Measure the score on an otherwise idle machine. Two runs at once push slow mutants into `timeout`,
which counts as detected: the same code scored 92.45 % beside another run and 91.04 % alone.

### Benchmarking against other libraries

The competitor packages live in `bench/package.json`, installed separately with
`npm ci --prefix bench` so the root `package.json` carries nothing it does not ship or test with —
the same pattern `docs-site/` already uses for its own dependencies.

The suite benchmark and package preparation for `bench:vs` require Cargo. Check the suite harness with `cargo test --locked --manifest-path tools/bench-suite/Cargo.toml`. For a quick paired comparison, run `npm run bench:suite -- --sizes 100 --repeats 3 --coverage both`. `manual` builds all the methods; `manual-used` builds only the three the test calls. Results without a full set of successful paired rounds are inconclusive.

The root gate type-checks the standalone benchmarks without installing competitors. After `npm ci --prefix bench`, `npm run typecheck:bench` also checks the head-to-head cases.

**`bench/.npmrc` sets `legacy-peer-deps=true` deliberately — do not remove it.** The competitors
declare `vitest` as a peer. Without that setting, `npm ci --prefix bench` installs a second copy of
`vitest`/`@vitest/spy` next to the root one, which means two mock registries; the bench's prune then
reaches only one and the run dies out of memory. This has happened and cost a debugging cycle —
peers must resolve upward to the root install.

Two methodology rules behind every number in `bench/vs-libraries.bench.ts` and
`scripts/bench-suite.mjs`, both learned the hard way and not up for re-litigation:

- **Measure the built `dist/`, not `src/`.** `@vitest/coverage-v8` drops any `/node_modules/` URL
  before user config is consulted, so importing this package from `src/` instruments our sources on
  every run while a competitor's prebuilt package goes uninstrumented — plus a per-worker esbuild
  transform we would pay and they would not. `scripts/bench-suite.mjs --ours-source` defaults to
  `dist` for this reason; changing that default silently reintroduces the skew.
- **Interleave arms round-robin, never run them in blocks.** All repeats of one arm followed by all
  repeats of the next lets machine drift during the run land on whichever arm ran later and reads as
  a library difference. Both benchmarks interleave.

`.github/workflows/bench.yml` runs every arm in one job on one machine — splitting arms across
matrix jobs would compare two runners and report it as a library difference. The maintainer updates
competitors in `bench/package.json` and its lockfile before a release; a pull request with those
changes re-runs the head-to-head against the new versions. Automatic Dependabot version-update PRs
are disabled in `.github/dependabot.yml`.

### Measuring event-loop utilisation locally

On this repository's Vitest config, set `VITEST_AUTO_SPY_PERF_ELU=1` and `VITEST_AUTO_SPY_PERF_OUT`
to a JSON report path, then run a focused spec with `--reporter=./dist/perf-reporter.js` after a
build. Do not use the reading to infer CPU time: synchronous waits also block the event loop.
The probe records only successful callbacks of at least 100 ms and omits concurrent files and
retried or repeated tests. This is an experiment, not a supported runner option for consumers.

### The docs-site loop

The site is a separate VitePress project. Run `npm ci` at the repository root for the accessibility
check's dependencies, then `npm ci --prefix docs-site` to install the site dependencies.

- Run `npm run build --prefix docs-site` from the root or `bun run build` from `docs-site/`. Local
  builds, CI, and Pages all use the same hooks: `prebuild` syncs the Russian pages and regenerates
  the LLM files; `postbuild` checks links, then checks accessibility in the built HTML.
- To rerun just the accessibility check on an existing build, run `npm run docs:a11y` from the root.
  The check runs in jsdom, which does not measure color contrast.
- `npm run dev` and `npm run preview`, run from `docs-site/`, serve the site without checking links
  or accessibility. `predev` syncs the Russian pages first.
- Heading anchors keep their em dashes: `## doctor — defects that never fail` gets the id
  `doctor-—-defects-that-never-fail`, so a fragment copied by hand without the dash looks correct
  in the source and lands the reader at the top of the page.
- Never hand-write `{#anchor}` ids on translated headings — `npm run ru:sync -- --anchors` writes
  them.

### Numbers and claims in the docs

- **`renderShallow` has no single speed number, and quoting one is a bug.** The repository commits
  no harness that measures it as one ratio. Describe the shape instead: `renderShallow` stays flat as
  children grow because it never builds the subtree, while `TestBed.createComponent` grows with it.
  So the gain is however much markup the component owns: nothing on a leaf, a lot on a table. Link
  `/core/performance#_2-rendering-the-child-subtree`. A speed figure in `PRIORITIES.md` has no
  measurement behind it; do not publish it until someone produces one.
- **Quote a competitor's defect from its published tarball, with a file, a line and a date.** The
  `@testing-library/angular` `createMock` claims on `comparison.md` are pinned to
  `fesm2022/testing-library-angular-vitest-utils.mjs` lines 14 and 18 at 19.4.2. Run `npm pack` and
  re-read before restating them for a new version, and add the new check date next to the old one.
- **Quote head-to-head numbers from the measurement, not from memory.** `npm run bench:vs` and
  `npm run bench:suite` back the claims on `core/performance.md`; link that page instead of retyping
  a figure. Micro-benchmark ratios do not carry over to a whole test set: building a double is about
  1 % of a test's cost. Wall-clock time of a whole suite is noisy between runs; peak RSS repeats far
  more tightly and is the safer claim. Never state a size of effect the source marks as not
  established.

### Repository-scan checks and this repository

The `doctor` checks that read source code were designed against this repository's own tree:

- `helper-from-wrong-entry` and `no-unawaited-helper` skip strings, template literals and comments,
  because this package's own specs quote import statements. A check that reported them would be red
  on the repository that ships it. Run over the repository's 758 source files, both report nothing.
- The scan skips a directory that is a repository of its own (a git worktree or a nested clone).
  This tree keeps worktrees under a dot-directory; counting them gave 2 240 files against the 1 213
  that are actually here.
- `init --check` in a consumer's CI works like `llms:check` here: it fails when the block on disk is
  not the block the installed version would write.

## Guidelines

- **Keep coverage at 100%.** New code needs tests; the coverage thresholds will fail CI otherwise.
- **A helper whose value is its type needs a type test.** `npm run typecheck` proves the sources
  compile; it says nothing about what a call site infers, and the two have already diverged here:
  `expectEmission` shipped for several versions inferring `Promise<unknown>`, every runtime test
  green, until a consumer's build failed on `TS2339`/`TS2488`. Add the `expectTypeOf` case next to
  the runtime one in `src/type-tests/`.
- **Match the existing style** — the codebase mirrors the `jest-auto-spies` API surface.
- **One logical change per PR.** Small, focused PRs get reviewed faster.
- **Every user-facing change updates [`CHANGELOG.md`](./CHANGELOG.md) in the same PR** under
  the `## [Unreleased]` heading (`Added` / `Changed` / `Fixed` / `Removed`). The release
  automation stamps that section with the version, but it does **not** write its content — so if
  you skip this, the release goes out with an empty section. See [Releasing](#releasing).

## Every surface a feature has to reach

A feature is not shipped when its code is merged; it is shipped when somebody can find it. This
package has more surfaces than most, because half of its audience is a coding agent that will
never open the README. **Walk this table on every user-facing change** — the ones with a command
are checked in CI, the rest are not, and the ones that are not are the ones that rot.

| Surface           | Where                                                                                                                                                                                                                                                                | Checked by                   |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| Changelog         | `CHANGELOG.md`, under `## [Unreleased]`                                                                                                                                                                                                                              | —                            |
| README bullet     | the feature list at the top                                                                                                                                                                                                                                          | —                            |
| README section    | a `##` section, and its line in the table of contents                                                                                                                                                                                                                | —                            |
| Docs page         | `docs-site/<area>/<page>.md`                                                                                                                                                                                                                                         | —                            |
| Docs sidebar      | `docs-site/.vitepress/config.mts` — a page missing here is also missing from `llms.txt`                                                                                                                                                                              | `npm run llms:check`         |
| Landing           | the `features:` cards in `docs-site/index.md` — prose inside YAML, so no `: ` in an unquoted value                                                                                                                                                                   | `npm run docs:check`         |
| Landing (Russian) | `docs-site/ru/index.md` — a card-for-card translation of the English landing, same order, same `icon` and `link`; numbers, versions and export names are copied, not restated                                                                                        | `npm run docs:check`         |
| Agent reference   | `AGENTS.md` — a map kept under 32 KB (a spec in `src/cli/init.spec.ts` fails past it) — plus one `agent-docs/*.md` per section; a new section goes into `agent-docs/` with a stub in the map; `npm run agents:sync` formats them and regenerates the stubs' outlines | —                            |
| Claude Code skill | `skills/vitest-auto-spy/SKILL.md`                                                                                                                                                                                                                                    | —                            |
| Agent guide       | `docs-site/agents.md`, when the change is about how an agent uses the package                                                                                                                                                                                        | —                            |
| LLM files         | `docs-site/public/llms.txt`, `llms-full.txt` — regenerate with `npm run llms`                                                                                                                                                                                        | `npm run llms:check`         |
| Plugin manifest   | `.claude-plugin/`                                                                                                                                                                                                                                                    | `npm run plugin:sync:check`  |
| Alias package     | `alias/` — a new **entry point** must appear there                                                                                                                                                                                                                   | `npm run alias:sync:check`   |
| Size badge        | the `minzip` badge, when the main entry grew                                                                                                                                                                                                                         | `npm run size:badge:check`   |
| Per-entry size    | `size-entries.json`, when an entry grew — `npm run size:entries:update`; growth over 3 % since the last release also needs a CHANGELOG line naming the entry                                                                                                         | `npm run size:entries:check` |
| Module graph      | `cold-import.json`, when an entry pulled in more modules — `npm run cold-import:update`; the same CHANGELOG rule applies                                                                                                                                             | `npm run cold-import:check`  |
| TODO              | `TODO.md` — what is still open; `DECISIONS.md` — what it deliberately did **not** ship, and why                                                                                                                                                                      | —                            |

Two habits that keep this cheap:

- **Write the docs page before the last commit, not after the release.** A page written later
  documents what you remember, which is never the same as what you built.
- **Say what was left out.** A `DECISIONS.md` entry that records the three things a feature does not
  do is worth more than one that says it is done — the next person reads it before re-deriving the
  same three trade-offs. `TODO.md` carries only what is still to be taken.

**Size is a decision, not a refresh.** `size-entries.json` and `cold-import.json` keep the numbers
of the last release in a `released` block that only the `version` script moves. Re-recording with
`npm run size:entries:update` / `cold-import:update` keeps the record honest, but an entry more than
3 % above `released` — or a module more in its graph — fails the check until the `## [Unreleased]`
section has a line that names the entry (`` `/angular` ``, `vitest-auto-spy/angular`, "the root
entry", or "every entry") and says what the bytes buy.

**The docs quote `dist/`, not the record.** `size:entries:check` lets an entry drift 2 % (at least
200 B) from `size-entries.json` before it fails, and warns past 1 % that the record wants
`npm run size:entries:update`. The "Bundle size" table in `docs-site/core/performance.md` and its
Russian twin are held to the built entries instead: `perf-size-table:check` runs in the gate's
`dist` wave, after `build`, with the same min+gzip measurement, and
`npm run perf-size-table:update` rewrites both pages from it.

**A new lint rule is a module of its own** in `src/lib/eslint/`, named after the rule, plus one line
in the registry in `rules.ts`; the registry defines no rule itself.

## Commit messages

This project uses [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add nextWithError helper
fix: handle empty calledWith args
docs: clarify zoneless setup
test: cover createObservableWithValues edge cases
chore: bump dev dependencies
```

The commit type also drives the **automatic version bump** on release (see below),
so choose it accordingly.

### Finding when something changed

Many subjects in the history name only the file they touch (`refactor: update fast spy
implementation`), so `git log --grep` misses most changes. Search the code instead:
`git log -S'<identifier>' -- <path>` finds the commits that added or removed a string, and
`git log -G'<regex>'` the ones whose diff matches a pattern. To check whether a `TODO.md` item was
done, diff its files against the commit that last edited that item: `git log -1 --format=%h -S'<item
text>' -- TODO.md`, then `git diff <hash> HEAD -- <path>`.

## Releasing

Releases are **fully automated**. When a PR is merged into `master`, the
[`Auto Release`](./.github/workflows/auto-release.yml) workflow inspects the
Conventional Commits since the last tag and, if there is anything releasable:

| Commit(s) since last tag                               | Version bump |
| ------------------------------------------------------ | ------------ |
| `BREAKING CHANGE:` in body, or `type!:` in the header  | major        |
| `feat:`                                                | minor        |
| `fix:`                                                 | patch        |
| only `chore` / `docs` / `refactor` / `test` / `ci` / … | no release   |

The workflow then bumps `package.json`, creates the `vX.Y.Z` commit and tag,
publishes the main package to npm (with provenance) and opens a GitHub Release with
generated notes. **You never bump the version or tag by hand** — just land good
commits.

Pages deploys on docs-related pushes to `master` and can also be run manually. Neither path waits
for an npm release. The release's `GITHUB_TOKEN` push does not start a separate workflow, so Auto
Release calls the same Pages workflow after the canonical publish job succeeds. Pages builds the
exact stamped commit that job pushed, not the current tip of `master`. A failed release, a run with
no version bump, or an alias-only dispatch does not start this release-driven deploy.

> Maintainers: the main package publishes over npm Trusted Publishing (OIDC) without an npm token.
> The alias uses the same caller when enabled; see [its status below](#the-vitest-auto-spies-alias). Pushing a
> `v*` tag manually still triggers the standalone
> [`Release`](./.github/workflows/release.yml) workflow, but that one only creates the
> GitHub Release; it does not publish.

### Recovering a partially completed release

1. In the original **Auto Release** run, choose **Re-run failed jobs**. Do not rebuild the release:
   the artifact contains the original tarball, stamped Git objects and release notes.
2. If the original job cannot be retried, run **Auto Release** on `master` with the original
   numeric `release_artifact_id` from the upload step. Leave `alias_ref` empty. The artifact is
   retained for seven days.
3. If the artifact expired, npm integrity differs, or the remote refs do not match either the
   original base or the same release, stop. Compare the exact version's `dist.integrity` on npm and
   the branch and tag refs reported by Git. Do not rebuild, republish or move the tag to make them
   match. If npm has the original bytes but `master` advanced before the push, review a merge that
   preserves the original stamped commit as an ancestor. Before restoring its exact tag, check that
   no newer release exists: the standalone tag workflow can mark a manually pushed tag Latest.
   Use the original artifact to finish the release only after the Git refs are reconciled.

A retry skips npm publication when the exact tarball is already published. It skips the Git push
when the same release tag and commit are already on `master`. A historical retry can finish the
GitHub Release without replacing Latest or deploying an older Pages build. If `master` moves before
Pages deploys, start a new Docs workflow on the current `master`. Do not retry an old standalone
Docs run to refresh the site: it rebuilds the original commit.

### How the two packages authenticate to npm

Neither workflow holds an npm token. Both are configured for **Trusted Publishing (OIDC)**: GitHub Actions
mints a short-lived OIDC token from `id-token: write`, npm checks the claims in it against a
publisher registered on the package, and hands back a credential that expires with the job. Nothing
in the repository can publish on its own, and there is no secret to leak or rotate.

The main package has its own publisher. If the alias is restored, register a separate publisher for
it with the **same** workflow file:

| npm package         | Publisher      | Organization or user | Repository        | Workflow filename  | Environment | Allowed actions |
| ------------------- | -------------- | -------------------- | ----------------- | ------------------ | ----------- | --------------- |
| `vitest-auto-spy`   | GitHub Actions | `ASDAlexey`          | `vitest-auto-spy` | `auto-release.yml` | _(empty)_   | `npm publish`   |
| `vitest-auto-spies` | GitHub Actions | `ASDAlexey`          | `vitest-auto-spy` | `auto-release.yml` | _(empty)_   | `npm publish`   |

Manage publishers at npmjs.com → the package → **Settings** → _Trusted Publisher_ or with
[`npm trust`](https://docs.npmjs.com/cli/v11/commands/npm-trust/) for an existing package. This
requires write access and any account verification npm requests.

Four things this table is easy to get wrong:

- **`Repository` is the GitHub repo, not the npm package.** The alias lives in this repository, so
  it is `vitest-auto-spy` for both rows.
- **`Workflow filename` is a filename, not a path** — `auto-release.yml`, never
  `.github/workflows/auto-release.yml`.
- **`Environment` must stay empty.** Fill it in and npm starts demanding that the publishing job
  declare a matching `environment:`, which neither job does.
- **The alias's row also says `auto-release.yml`, not `publish-alias.yml`.** npm validates the
  workflow that _entered_ the run, and `publish-alias.yml` is reached through `workflow_call`. That
  is why it has no `workflow_dispatch` of its own — see [the alias](#the-vitest-auto-spies-alias).

Reading a failure: **`ENEEDAUTH`** ("need auth … you need to authorize this machine") means npm found
no publisher matching the run — the row is missing, or the workflow that entered the run is not the
one it names. **`E403`** means it found one that disagrees about owner, repo or allowed action. In
neither case is the token expired, because there is no token.

Two ways to break this by accident:

- Passing `registry-url` to `actions/setup-node` (v4–v6). It writes
  `//registry.npmjs.org/:_authToken=${NODE_AUTH_TOKEN}` into `~/.npmrc`, npm reads that as "auth is
  already configured", skips the OIDC exchange entirely and dies with `ENEEDAUTH`. Fixed in v7.
- Letting the npm pin float below 11.5.1, or Node below 22.14 — the floors for trusted publishing.
  Both workflows pin an exact npm for this reason.

#### The January 2027 deadline

npm is retiring granular access tokens that bypass 2FA, in two steps:

- **2026-07-31, in force** — such a token can no longer perform account, org or package management
  actions.
- **~2027-01, announced** — it loses direct publish too: _"Their publishing surface will reduce to
  reading private packages and staging a publish, which a maintainer approves with 2FA."_

**The main package is not affected.** Its Trusted Publishing path is already in use. The unpublished
alias is a separate task; its workflow is ready but has no verified OIDC publish. The
alternative npm offers — _staged publishing_, where CI prepares a release and a human approves it
with 2FA — would turn an automatic release into a manual one, which is why the trusted publishers
above allow `npm publish` and deliberately do **not** allow `npm stage publish`.

What would put us back in scope is reintroducing a token: an `NPM_TOKEN` secret, a `NODE_AUTH_TOKEN`
in a workflow, or a publish from a laptop as the normal path. A one-off manual publish to recover
from an outage is fine — it is a person with 2FA, not a bypass token.

Not affected by any of this: `GITHUB_TOKEN`, GitHub PATs, GitHub App tokens.

### Keeping the changelog in sync with npm

The automation owns the **version number** and the stamp; humans own the **content**. The two only
stay aligned if we follow these rules:

1. **Choose the commit type deliberately** — it decides the bump (table above). A `feat:` for a
   non-feature (or a `fix:` for a refactor) produces a misleading release. When in doubt about
   whether something should release at all, use `chore`/`refactor`/`docs` (no release).
2. **Update `## [Unreleased]` in the same PR** as any user-facing change. This is the entire
   defence against drift — the workflow will not do it for you.
3. **Leave the stamp to the release.** The `version` lifecycle script runs
   `scripts/stamp-changelog.mjs` inside `npm version`, so the `chore(release): x.y.z` commit itself
   renames `## [Unreleased]` → `## [x.y.z] - YYYY-MM-DD` (the UTC date of the release run), puts a
   fresh empty `## [Unreleased]` on top, adds the `[x.y.z]` compare link and repoints `[Unreleased]`
   to `vX.Y.Z...HEAD`. A changelog without that heading or that link fails the release before
   anything is published. Before this, the stamp was a hand-made follow-up commit, and 4.2.0 and
   5.24.0 were tagged without it.

### The `vitest-auto-spies` alias

[`vitest-auto-spies`](https://www.npmjs.com/package/vitest-auto-spies) (plural) is a **separate npm
package** whose entire content is one re-export stub per entry point. It is generated, never edited
by hand:

```bash
npm run alias:sync         # regenerate alias/ from package.json
npm run alias:sync:check   # part of `npm run check` — fails when the two drift
```

The generator reads the canonical `exports` map, so a new subpath reaches the alias automatically,
with the same conditions (only `/node` and `/eslint-plugin` ship CJS) and the same peer ranges. The
`version` lifecycle script runs it and stages `alias/`, so an auto-release carries the bump.

The alias workflow `.github/workflows/publish-alias.yml` uses the same Trusted Publishing (OIDC)
handshake and provenance as the canonical publish.
It re-checks `alias:sync:check`, skips a version that is already published, and refuses to publish
before the canonical package is on npm (the alias depends on it by an exact caret range, so an alias
published first would be uninstallable).

> **Automatic alias publishing is off.** On 2026-12-06 npm returned 404 for `vitest-auto-spies/latest`.
> This confirms there is no public release, not whether the maintainer can publish to the name.
> The maintainer must first publish an unused version and then register the alias's publisher.
> Verify a subsequent, unpublished version through **Auto Release** with `alias_ref` before
> re-enabling the automatic call. Running the already published bootstrap version is a no-op.

It is `workflow_call`-only on purpose. npm validates the workflow that **entered** the run, and for
a reusable workflow that is the caller — so the trusted publisher for `vitest-auto-spies`
names `auto-release.yml`, and a run started directly on _Publish alias_ would present a workflow ref
npm does not trust.

Two cases still need a human:

- **Catching up a version that was released without the alias** — Actions → _Auto Release_ → _Run
  workflow_, with `alias_ref` set to the tag (e.g. `v3.9.0`). That skips the whole canonical release
  and only republishes the alias; it is a no-op if that version is already on npm.
- **npm is down or the OIDC exchange is rejected** — the fallback is `cd alias && npm publish`, which
  needs a local login (`npm login`; a stale `~/.npmrc` token fails as a **404 on PUT**, not as a 401,
  because npm hides unauthorised writes behind "not found").

### Release checklist — these four must always match

Before and after every release, verify the single source of truth lines up:

```bash
npm view vitest-auto-spy version          # npm latest
node -p "require('./package.json').version"  # package.json
git describe --tags --abbrev=0            # latest git tag (drop the leading v)
grep -m1 '^## \[[0-9]' CHANGELOG.md        # top versioned changelog heading
```

All four must be the **same version**. If they drift (as happened once between 1.1.0 and 1.3.0),
fix the changelog with a `docs(changelog):` commit — never re-tag or re-publish a version that
npm already has.

### Why no `changes/unreleased.md` hand-off?

GitHub Releases are generated automatically (`gh release create --generate-notes`), so there is
nothing to paste by hand. `CHANGELOG.md` is the single, canonical history; `changes/` is only an
optional local staging mirror and is not required by the release flow.

## Submitting a PR

1. Fork the repo and create a branch from `master`.
2. Make your change with tests. While you iterate, run only what the change can break, and leave
   the full gate for the end:
   - the specs you touched: `npx vitest run src/lib/args-map.spec.ts`;
   - `npm run test:types` and `npm run types:budget` when a public type changes — what callers
     infer, and what it costs their `tsc`;
   - `npm run test:mutation:branch`, then `npm run test:mutation:survivors -- <file>`, when the
     work is on tests — a test that runs the code without asserting its behaviour shows up there.
3. Run `npm run check` locally — it runs every step of CI's `test`, `static` and `bun` jobs in
   parallel waves, and it builds at the end. Locally it caches prettier, `tsc` and ESLint results
   in `.cache/check/`; ESLint's cache cannot see a type change in a file another file depends on, so
   CI lints without it — run `npm run check -- --no-cache` when a change moves a shared type.
   CI also repeats the test job on Node 22, 24 and 26. It installs the packed tarball against
   Angular 20–22 and the supported Vitest, RxJS and Rstest peer floors, and runs path and
   line-ending specs on Windows and macOS.
4. Open a pull request describing the change and the motivation.

By contributing you agree that your contributions are licensed under the project's
[MIT license](./LICENSE).
