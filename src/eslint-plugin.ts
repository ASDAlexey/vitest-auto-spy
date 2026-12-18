/**
 * `vitest-auto-spy/eslint-plugin` — the lint rules that keep a suite on the library's API.
 *
 * ```js
 * // eslint.config.js (flat config)
 * import autoSpy from 'vitest-auto-spy/eslint-plugin';
 *
 * export default [
 *   { files: ['**\/*.spec.ts'], ...autoSpy.configs.recommended },
 * ];
 * ```
 *
 * Scope the config to spec files yourself: every rule here is about test code, and `Object.
 * defineProperty` or an object of `vi.fn()`s is perfectly reasonable in application code.
 *
 * `configs.strict` is `recommended` with every rule at `error`. `configs.typeErrors` is the subset whose
 * findings are compile errors — already `error` in `recommended` — to spread back over a blanket
 * downgrade while a large suite is being adopted.
 *
 * Flat config only. The legacy `.eslintrc` `plugins: ['…']` form resolves plugin names to
 * `eslint-plugin-*` packages, which a subpath export of this package can never be.
 */
import { hookRegisteringHelpers, installOnceHelpers, matcherRegisteringHelpers } from './lib/eslint/hook-registering-helpers';
import { PLUGIN_VERSION } from './lib/eslint/plugin-version';
import type { RuleModule } from './lib/eslint/rule-types';
import { rules } from './lib/eslint/rules';

/** Severity map shared by the shipped configs. */
export type RuleSeverity = 'error' | 'off' | 'warn';

/** A flat-config object: the plugin under its name, plus the rules it turns on. */
export interface FlatConfig {
  /** What `--print-config` and the config inspector call it. */
  name: string;
  plugins: Record<string, AutoSpyEslintPlugin>;
  rules: Record<string, RuleSeverity>;
}

/**
 * One visitor of a published rule. A method signature is bivariant in its parameter, which lets a
 * visitor typed on its selector's node fit ESLint's `(...args: any[]) => void`.
 */
type PluginRuleVisitor = { visit(node: unknown): void }['visit'];

/** A rule as the plugin publishes it: ESLint calls `create`, so no caller needs its context type. */
export interface PluginRule {
  meta: RuleModule['meta'];
  create(context: never): Record<string, PluginRuleVisitor>;
}

/** The plugin object, as ESLint consumes it. */
export interface AutoSpyEslintPlugin {
  /** ESLint builds the `--cache` key from it, so an upgrade relints the files the cache holds as clean. */
  meta: { name: string; version: string };
  rules: Record<string, PluginRule>;
  configs: { recommended: FlatConfig; strict: FlatConfig; typeErrors: FlatConfig };
  /**
   * The library's helpers that register `beforeEach` / `afterEach` / `beforeAll` / `afterAll` when
   * called, for `vitest/require-hook`'s `allowedFunctionCalls`.
   */
  hookRegisteringHelpers: readonly string[];
  /** Helpers that call `expect.extend`, for `vitest/require-hook`'s `allowedFunctionCalls`. */
  matcherRegisteringHelpers: readonly string[];
  /** Helpers that install persistent setup without registering a hook or matcher. */
  installOnceHelpers: readonly string[];
}

const PLUGIN_NAME = 'vitest-auto-spy';

/**
 * Every rule, and all but five of them an **error** (4.0.0). Before that the config was a graded
 * mix of `error` / `warn` / `off`, which meant the plugin decided how much each project cared.
 *
 * A `warn` is a finding a build does not stop for, so in a repository that does not read lint
 * output it is the same as `off` with extra noise. Choosing that for someone else is the part that
 * was wrong: which findings block a merge is a project's call, and it is one line of config either
 * way. So the default is the strict end, and the docs carry the dial —
 * `docs-site/utilities/eslint-plugin.md` → *Tuning it for your project*.
 *
 * **`prefer-render-shallow` is graded on the kind of thing it says.** Every other rule here names
 * something that is wrong or dead: a double built the way that drifts from its class, an assertion
 * that never runs, a provider the container already dropped, a schema guarding nothing. This one
 * names a file that could be rendered more cheaply. That is an architectural choice a suite makes —
 * `renderShallow` is a migration a project either takes or does not — rather than a defect in the
 * file it reports, and at `error` the plugin would be gating a migration nobody agreed to. On the
 * consumer it was measured against, 1759 spec files, the rule reports 491 times across 398 files:
 * `error` there is a red CI on day one, silenced by a project-wide `warn` in the consumer's config,
 * so `recommended` would exist mainly to be overridden. Shipping it as a `warn` says the same thing
 * without holding a merge, and a project that has decided to make the move turns it up in the same
 * one line everything else here is turned down in.
 *
 * **`no-stub-class-double` and `no-structural-double` are graded on the evidence** (5.5.0). Both
 * report the same defect `prefer-create-spy-from-class` does — a double whose shape was written by
 * hand and is free to fall behind the class — but neither has a `provide:` beside it to settle the
 * question, so each decides on a heuristic: a class whose fields are `vi.fn()`s, an object whose
 * *declared type* is an object of Vitest `Mock`s. That is the whole argument, and it is worth
 * separating from the counts, because the counts moved a long way inside this one release. Measured
 * on the same 1759 spec files, against a plugin under which that suite is green, the two started at
 * 12 reports in 8 files and 115 in 74; once `prefer-provide-auto-spy` learnt to follow a name into a
 * `useValue` and to read a stub class behind a `useExisting:`, they are 10 in 7 and 5 in 4, because
 * 112 of those doubles are handed to Angular DI one name away. So the severity did not follow the
 * count in either direction — a heuristic is not introduced at `error` because it happens to be
 * loud, and it does not earn `error` by becoming quiet. It is also why they are rules of their own
 * rather than arms of the count-based one: a project that disagrees with either reading has to be
 * able to switch it off without losing the rule that reads a count.
 *
 * `provide:`-backed evidence stays at `error`, and that is where those 112 went:
 * `prefer-provide-auto-spy` reports **154 times across 87 files** on the same suite — 128 of them
 * from the name-following, 20 stub classes, 6 at a `TestBed.overrideProvider` call — and is not
 * graded, because every one of those reports has a `provide:` or an override token beside it.
 * `no-overridden-provider`'s new override arm is 9 reports in 5 files, at `error` for the same
 * reason plus a stronger one: it reports a spec that configured a double nobody uses.
 *
 * **`prefer-provide-activated-route` rides the same proof**: every one of its reports has a
 * `provide:` naming the route class beside it, so there is no heuristic in the decision — only the
 * slot the hand-built half arrived in. What it reports is the one double whose halves a green test
 * can keep apart, and the helper it names is a provider, so the repair is a drop-in replacement of
 * the reported line.
 *
 * **`prefer-set-inputs` is graded on what its repair costs, not on what it reports** (5.11.0). What it
 * reports is a fact in the line — `componentRef.setInput('title', value)` hands Angular a name it
 * checks against nothing, answering an unknown one with an `NG0303` on the console and no change at
 * all — and the helper it names is this package's own. The repair, though, is not a drop-in
 * everywhere: `setInputs` awaits `stable()`, which begins with `TestBed.tick()`, and under zone.js
 * that tick re-enters the one the zone schedules for itself. Measured on the 1771-file consumer, the
 * rule reports 504 times across 140 files, and accepting every one of its 451 suggestions turns 57
 * of 105 green files red on `NG0101: ApplicationRef.tick is called recursively`. So adopting it is a
 * migration a project takes file by file rather than a defect each report names, which is the same
 * reading that grades `prefer-render-shallow` — and a zoneless suite turns it up to `error` in the
 * one line everything else here is turned down in.
 *
 * **`prefer-spy-on-own-method` is graded on the kind of thing it says**, as `prefer-render-shallow` is: the
 * `createSpyFromInstance` call it reports is correct and does exactly what `spyOnOwnMethod` / `spyOnVoidMethod`
 * does. It names a shorter spelling, not a defect, and the exact shapes carry a fix, so `error` is one `eslint --fix` away.
 * **`no-redundant-as-instance` is graded on the same reading**: the wrapper it reports is correct and compiles —
 * it is an import and a reader's pause kept alive for nothing, and the fix deletes a call, so `error` is one
 * `eslint --fix` away too.
 *
 * **The three console rules decide on facts, not on a reading of the code**, so they are `error`: on the
 * 1759-file consumer they report 0, 6 in 2 files, and 32 of the 39 files that import `/console`.
 * **`no-unasserted-console-spy` is `warn`**: the finding is exact, but its repair is a question for the
 * author — what should the silenced channel have said — the reading that grades `no-unasserted-argument`.
 *
 * **`no-outer-binding-in-mock-factory`, `no-relative-mock-under-builder` and `no-disabled-testbed-teardown`
 * decide on facts** — Vitest's hoisting, the builder's own patch, a literal in the line — so they are
 * `error`. The builder rule stays silent until an `@angular/build:unit-test` target serves the file or
 * `{ builder: 'unit-test' }` says one does, the way `no-compile-components` waits for its option.
 * **`no-real-wait-in-test` is `warn`**: the sleep is a fact, but its repair is a move onto fake timers,
 * which changes every timer the test runs — a migration, as `prefer-set-inputs` is.
 * **`no-inline-test-data` is `warn`**: a line count and a repeat count say where data should live,
 * not that the test is wrong, and only the author can name the value and pick its file.
 *
 * **`prefer-stub-response` is `error` on the same footing as `no-hand-assigned-global`**, the rule it
 * is shaped after: the evidence is the line itself. An object literal cast to `Response` answers the
 * members it lists and `undefined` for the rest, and the repair is a helper this package already
 * ships — no heuristic, and no migration to gate. It also arrives the way a rule wants to: the
 * consumer that provoked it had converted its three `fetch` specs by hand before the rule existed,
 * so on the day it ships it reports **zero** there, an `error` nobody has to negotiate. What keeps
 * it that cheap is the one discrimination it makes: `Response` has to resolve to the global, so an
 * Express handler's `Response` or a generated client's envelope — where `stubResponse` is not the
 * repair — is never reported.
 *
 * **`no-mistyped-use-value` and `no-unknown-use-value-key` decide on the checker's answer**, so both are
 * `error` — and neither is in `typeErrors`, because `useValue` is `any` and the finding compiles.
 * **`no-instance-lifecycle-spy` is `warn`**: the rule cannot see whether a spec reaches the instance spy
 * itself, so it decides on a heuristic.
 *
 * **`no-ts-expect-error-on-double` and `no-constant-expect` decide on facts** — a suppression over a double's
 * configuration, a value the spec spelled out — so they are `error`. **`no-compile-components` is `error` and
 * silent**: whether the call is dead depends on the builder, which no spec shows, so it reports only once
 * `{ builder: 'inline-resources' }` says so — the way the type-aware rules wait for a program.
 *
 * **`no-sync-testbed-await` decides on Angular's own signatures**, so it is `error` as well, and it is
 * the rule here whose whole point is that it needs no program: `configureTestingModule`, every
 * `override*` and `createComponent` answer the TestBed or the fixture, and the member name settles
 * that without a type checker. A consumer that also runs `@typescript-eslint/await-thenable` does get
 * two reports on the line — measured on the probe in `DECISIONS.md`: this one naming the TestBed fact
 * and carrying the edit, the stock one naming "a non-Promise (non-Thenable) value" and carrying none.
 * That is not a reason to grade it down. The overlap only exists once `parserOptions.project` is
 * wired, which is the case this rule exists to cover the absence of, and either half is one line of
 * config away.
 *
 * **Three of these can report on code that is correct, and each one is listed there with what to do
 * about it.** They are not mistakes in the rules; they are the limit of what one file can know, and
 * only one of the three has an option, which is worth knowing before reaching for a severity:
 *
 * - `jasmine-namespace-without-entry` decides on a fact usually written in a *setup* file the linted
 *   spec never imports: does this project install the jasmine layer? `setupModules` is how a project
 *   answers — `['error', { setupModules: ['./test-setup'] }]` — and it is the fix, not the severity.
 * - `no-unregistered-inject-spy` has **no** option, and needs none in most projects: it silences
 *   itself whenever it cannot read a file's registrations in full (no `provideAutoSpy` at all, a
 *   spread or an unknown factory in `providers`, `createWithAutoSpies`, `renderShallow`,
 *   `TestBed.overrideProvider`). What is left over is the narrow case it cannot model — a file that
 *   registers some doubles in the readable shape and obtains another through a helper this scan does
 *   not follow — and there the answer is a scoped `'off'` or a per-line disable.
 * - `prefer-native-spy-api` reports code that *works*: the compatibility layer is what a suite runs
 *   on while it is being migrated, so on day one of a migration it fires on every line of the
 *   bridge. That is the correct time to switch it off for a while — the migration is finished when
 *   it is silent, and `eslint --fix` plus the codemod do most of the rewrite.
 */
// Spelled out rather than generated from `rules`, so that a rule added without a line here fails
// the "ships every rule it recommends" test instead of being silently switched on.
const recommendedRules: Record<string, RuleSeverity> = {
  [`${PLUGIN_NAME}/prefer-provide-auto-spy`]: 'error',
  [`${PLUGIN_NAME}/prefer-create-spy-from-class`]: 'error',
  [`${PLUGIN_NAME}/prefer-inject-spy`]: 'error',
  [`${PLUGIN_NAME}/prefer-as-spy`]: 'error',
  [`${PLUGIN_NAME}/no-object-define-property`]: 'error',
  [`${PLUGIN_NAME}/no-expect-in-subscribe`]: 'error',
  [`${PLUGIN_NAME}/no-vacuous-absence-assertion`]: 'error',
  [`${PLUGIN_NAME}/no-shared-module-level-mock`]: 'error',
  [`${PLUGIN_NAME}/no-mocked-for-spy`]: 'error',
  [`${PLUGIN_NAME}/no-done-callback`]: 'error',
  [`${PLUGIN_NAME}/no-floating-assertion`]: 'error',
  [`${PLUGIN_NAME}/no-bare-called-with`]: 'error',
  [`${PLUGIN_NAME}/no-mock-return-value-over-called-with`]: 'error',
  [`${PLUGIN_NAME}/prefer-typed-overrides`]: 'warn',
  [`${PLUGIN_NAME}/no-overridden-provider`]: 'error',
  [`${PLUGIN_NAME}/no-inject-before-override`]: 'error',
  [`${PLUGIN_NAME}/no-private-member-access`]: 'error',
  [`${PLUGIN_NAME}/no-reflect-member-access`]: 'error',
  [`${PLUGIN_NAME}/no-dead-schemas`]: 'error',
  [`${PLUGIN_NAME}/no-import-time-spread`]: 'error',
  [`${PLUGIN_NAME}/no-unregistered-inject-spy`]: 'error',
  [`${PLUGIN_NAME}/no-real-component-provider`]: 'error',
  [`${PLUGIN_NAME}/prefer-render-shallow`]: 'warn',
  [`${PLUGIN_NAME}/prefer-to-have-signal-value`]: 'warn',
  [`${PLUGIN_NAME}/no-redundant-signal-strict`]: 'warn',
  [`${PLUGIN_NAME}/no-stub-class-double`]: 'warn',
  [`${PLUGIN_NAME}/no-structural-double`]: 'warn',
  [`${PLUGIN_NAME}/prefer-observer-stub`]: 'error',
  [`${PLUGIN_NAME}/no-hand-assigned-global`]: 'error',
  [`${PLUGIN_NAME}/prefer-stub-response`]: 'error',
  [`${PLUGIN_NAME}/prefer-settle-dynamic-import`]: 'error',
  [`${PLUGIN_NAME}/prefer-create-mock`]: 'warn',
  [`${PLUGIN_NAME}/no-mock-cast`]: 'error',
  [`${PLUGIN_NAME}/prefer-provide-activated-route`]: 'error',
  [`${PLUGIN_NAME}/no-passthrough-console-spy`]: 'error',
  [`${PLUGIN_NAME}/no-console-in-spec`]: 'error',
  [`${PLUGIN_NAME}/no-import-time-console-spies`]: 'error',
  [`${PLUGIN_NAME}/no-mistyped-use-value`]: 'error',
  [`${PLUGIN_NAME}/no-unknown-use-value-key`]: 'error',
  [`${PLUGIN_NAME}/no-instance-lifecycle-spy`]: 'warn',
  [`${PLUGIN_NAME}/no-ts-expect-error-on-double`]: 'error',
  [`${PLUGIN_NAME}/no-constant-expect`]: 'error',
  [`${PLUGIN_NAME}/no-compile-components`]: 'error',
  [`${PLUGIN_NAME}/no-sync-testbed-await`]: 'error',
  [`${PLUGIN_NAME}/no-redundant-smoke-test`]: 'error',
  [`${PLUGIN_NAME}/no-self-called-spy`]: 'error',
  [`${PLUGIN_NAME}/no-redundant-mock-reset`]: 'error',
  [`${PLUGIN_NAME}/no-reset-all-mocks`]: 'error',
  [`${PLUGIN_NAME}/no-unasserted-argument`]: 'warn',
  [`${PLUGIN_NAME}/prefer-set-inputs`]: 'warn',
  [`${PLUGIN_NAME}/prefer-spy-on-own-method`]: 'warn',
  [`${PLUGIN_NAME}/jasmine-namespace-without-entry`]: 'error',
  [`${PLUGIN_NAME}/no-jasmine-globals`]: 'error',
  [`${PLUGIN_NAME}/no-save-arguments-by-value`]: 'error',
  [`${PLUGIN_NAME}/prefer-native-spy-api`]: 'error',
  [`${PLUGIN_NAME}/no-unasserted-console-spy`]: 'warn',
  [`${PLUGIN_NAME}/no-outer-binding-in-mock-factory`]: 'error',
  [`${PLUGIN_NAME}/no-relative-mock-under-builder`]: 'error',
  [`${PLUGIN_NAME}/no-real-wait-in-test`]: 'warn',
  [`${PLUGIN_NAME}/no-disabled-testbed-teardown`]: 'error',
  [`${PLUGIN_NAME}/no-inline-test-data`]: 'warn',
  [`${PLUGIN_NAME}/no-redundant-as-instance`]: 'warn',
};

/**
 * The subset whose findings are **compile errors**, for a suite adopting the plugin gradually.
 *
 * Not "the important ones" — a severity dial the plugin has no business turning. These two are the
 * ones a blanket downgrade must not reach, because what they report does not type-check:
 * `TestBed.inject(X) as Spy<X>` is `TS2352` and `let s: Mocked<T>` is `TS2322`, by construction
 * rather than by luck. Every other rule reports code that compiles and runs, so "warn now, fix in
 * batches" is a real plan for it; for these two the batch is the build, already red.
 *
 * Spread it **after** the downgrade — `docs-site/utilities/eslint-plugin.md` → *Land it on a large
 * existing suite without a red CI*. It exists so that recipe is a spread rather than two rule names
 * copied into a consumer's config, where they would go stale the moment this list changes.
 */
// Spelled out for the same reason `recommendedRules` is: a new rule has to be considered here rather
// than land in this set by matching a predicate.
const typeErrorRules: Record<string, RuleSeverity> = {
  [`${PLUGIN_NAME}/prefer-as-spy`]: 'error',
  [`${PLUGIN_NAME}/no-mocked-for-spy`]: 'error',
};

/**
 * `recommended` with its `warn` rules raised to `error`, for a project that wants every finding to
 * stop the build and would otherwise map `Object.keys(plugin.rules)` by hand. The grading above is
 * advice about adoption, not about correctness, so a suite that has adopted the plugin can drop it.
 * `no-compile-components` still reports nothing until its option says what the project's builder does, and
 * `no-redundant-mock-reset` until its options or a runner config it can read say what the runner resets.
 * `no-redundant-signal-strict` requires an explicit guarantee about the matcher default.
 */
const strictRules: Record<string, RuleSeverity> = Object.fromEntries(Object.keys(recommendedRules).map((id) => [id, 'error']));

const plugin: AutoSpyEslintPlugin = {
  meta: { name: PLUGIN_NAME, version: PLUGIN_VERSION },
  rules,
  configs: {
    recommended: { name: `${PLUGIN_NAME}/recommended`, plugins: {}, rules: recommendedRules },
    strict: { name: `${PLUGIN_NAME}/strict`, plugins: {}, rules: strictRules },
    typeErrors: { name: `${PLUGIN_NAME}/typeErrors`, plugins: {}, rules: typeErrorRules },
  },
  hookRegisteringHelpers,
  installOnceHelpers,
  matcherRegisteringHelpers,
};

// Flat config names the plugin object itself, so the config can only be completed once the plugin
// exists — hence the assignment rather than a literal.
plugin.configs.recommended.plugins[PLUGIN_NAME] = plugin;
plugin.configs.strict.plugins[PLUGIN_NAME] = plugin;
plugin.configs.typeErrors.plugins[PLUGIN_NAME] = plugin;

export default plugin;
