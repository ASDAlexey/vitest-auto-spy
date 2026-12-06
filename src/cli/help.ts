const CLI = 'npx vitest-auto-spy';
const DOCS = 'https://asdalexey.github.io/vitest-auto-spy/utilities/cli';
const COMMON_OPTIONS = `  --cwd <dir>    Run against another directory instead of the current one.
  -h, --help     Show help.
  -v, --version  Print the installed version.`;

const GENERAL_HELP = `vitest-auto-spy — typed test spies generated from a class or a type.

Usage
  ${CLI} <command> [options]

Commands
  doctor    Find test-suite problems that do not fail a run.
  perf      Measure where the suite spends its time and check budgets.
  init      Add this package's test instructions to your agent files.
  codemod   Migrate a suite off jest-auto-spies, Jest, or Jasmine.
  ng-test   Run an Angular test shard or just the specs a change reaches.

Run \`${CLI} <command> --help\` for options and examples.

Options
${COMMON_OPTIONS}

Docs  ${DOCS}`;

const COMMAND_HELP = new Map<string | undefined, string>([
  [
    'doctor',
    `Usage
  ${CLI} doctor [options]

Find silent test-suite problems, such as a spec another file imports or a
stale runner directive. Never edits source files. Warnings and errors fail
by default; notes do not.

Example
  ${CLI} doctor --format json

Options
  --code-quality <path>   Also write a GitLab Code Quality report.
  --fail-on <level>       Fail at error, warning (default), or info. Exit 1.
  --format <format>       Print text (default), json, or markdown.
  --ignore <checks>       Omit comma-separated check IDs from the report and exit code.
  --min-severity <level>  Show findings at error, warning, or info (default).
                          Does not change the tally or exit code.`,
  ],
  [
    'perf',
    `Usage
  ${CLI} perf [path…] [options]

Measure the whole Vitest suite, or pass paths as Vitest file filters. Phase
CPU time adds up across workers, so it can exceed wall time. With --gate,
confirmed budget failures exit 1; no usable measurement exits 2.

Example
  ${CLI} perf src --gate --max-test-ms 1500

Options
  --command <line>        Measure the real test command instead of running Vitest
                          directly. It must attach the reporter named by
                          VITEST_AUTO_SPY_PERF_REPORTER and inherit
                          VITEST_AUTO_SPY_PERF_OUT. Use {paths} or {paths:<prefix>}
                          to pass file filters to the confirmation run.
  --json <path>           Read an existing report instead of running tests. A
                          directory or glob merges reports across shards.
  --out <path>            Keep the JSON report at a path relative to --cwd. A
                          directory receives perf-report.json.
  --format <format>       Print text (default), json, or markdown. In json and
                          markdown modes, suite output goes to stderr.
  --code-quality <path>   Also write a GitLab Code Quality report.
  --min-severity <level>  Show findings at error, warning, or info (default).
                          Does not change the tally or exit code.
  --fail-on <level>       Fail on findings at error, warning, or info. By default,
                          findings do not fail the run.
  --top <n>               Limit rows in each budget table; 0 hides both tables.
  --ab-isolate            Measure again with isolation flipped and compare wall times.
  --fail-on-flaky         Fail when a test passes only on retry.
  --fail-on-red           Fail if the measured test suite fails.

Gate and baseline options
  --gate                   Fail on confirmed budget overruns.
  --max-test-ms <n>        Budget for one test body (default: 1000 ms). The report
                           does not record bodies under 100 ms.
  --max-file-ms <n>        Minimum total test-body time for a file to be a finding
                           (default: 5000 ms).
  --max-file-tests <n>     File budget in median-test units (default: 2000).
  --factor <n>             Per-file average test budget in median-test units
                           (default: 10).
  --max-wall-ms <n>        Whole-run wall time budget; off by default.
  --gate-only <paths>      Judge only these comma-separated paths. The median
                           still comes from the whole run.
  --changed [ref]          Judge only specs affected by changes against the merge
                           base of ref (default: HEAD). Put a bare --changed last
                           or use --changed=HEAD before a path filter.
  --no-confirm             Judge the first reading without re-measuring.
  --confirm-runs <n>       Repeat confirmation up to 5 times (default: 1) and
                           judge the fastest reading for each file.
  --gate-margin <n>        Fail at budget × n (default: 1); warn between them.
  --profile-dir <dir>      Save confirmation CPU profiles under this directory.
                           Requires --gate.
  --baseline <path>        Compare file times relative to the run median. A .jsonl
                           history flags growth above both the configured factor
                           times the mean share and the highest recorded share.
  --baseline-factor <n>    Relative growth factor for a baseline (default: 2).
  --baseline-floor-ms <n>  Ignore baseline growth below this floor (default: 500 ms).
  --update-baseline        Record instead of judging. Defaults to perf-baseline.json;
                           .jsonl keeps the last 30 runs.
  --debt <warn|fail>       With --baseline, warn can report existing slowness at
                           80% of budget or more as debt, without re-measuring it.
                           Regressions still fail. Default: fail.`,
  ],
  [
    'init',
    `Usage
  ${CLI} init [options]

Add a pointer to the installed package's AGENTS.md and runner-specific guidance
in your agent instruction files. Rewrites only its own managed blocks.

Example
  ${CLI} init --dry-run

Options
  --check         Write nothing; exit 1 if the managed instructions need updating.
  --dry-run       Print what would change without writing.
  --managed       With --check, skip missing managed blocks. Cannot be used with
                  --uninstall.
  --only <paths>  Limit targets to these comma-separated files or directories.
  --uninstall     Remove the managed blocks and files init created.`,
  ],
  [
    'codemod',
    `Usage
  ${CLI} codemod [path…] [options]

Preview a migration from jest-auto-spies, Jest, or jasmine-auto-spies. With
no paths, scan test files; with paths, scan source files under them. A path
that matches no file exits 2. Writes nothing unless you pass --write.

Example
  ${CLI} codemod src --from jest-auto-spies

Options
  --format <format>   Print text (default) or json with edits, imports, and diffs.
  --from <package>   Use jest-auto-spies, jasmine-auto-spies (alias: jasmine),
                     or auto (default), which picks transforms per file.
  --list             Print the transforms and the installed package's export map.
  --only <ids>       Run only these comma-separated transforms.
  --skip <ids>       Skip these comma-separated transforms.
  --verify           Report remaining legacy patterns without transforming. Exit 1
                     if any match.
  --write            Apply edits instead of printing a preview.`,
  ],
  [
    'ng-test',
    `Usage
  ${CLI} ng-test [options] [-- <ng test options>]

Select Angular specs and pass them to the builder as --include paths. Lists
specs with @angular/build 21+; 22.2+ compiles only the selected specs. No specs
selected means exit 0. Otherwise, returns ng's exit code.

Example
  ${CLI} ng-test --shard 2/4 -- --coverage

Options
  --changed [ref]    Run specs that reach files changed against ref (default: HEAD).
  --dry-run          Print the ng command instead of running it.
  --related <files>  Run specs that reach these comma-separated files.
  --shard <i/n>      Run shard i of n, using Vitest's path-hash split.
  --target <p[:t]>   Select an @angular/build:unit-test project and target.
  -- <options>       Pass the remaining arguments to ng. A forwarded --include
                     narrows the candidates before this command selects specs.`,
  ],
]);

export function helpFor(command: string | undefined): string {
  const help = COMMAND_HELP.get(command);

  return help === undefined ? GENERAL_HELP : `${help}\n\nCommon options\n${COMMON_OPTIONS}\n\nDocs  ${DOCS}`;
}
