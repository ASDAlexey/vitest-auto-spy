# Changelog

All notable changes to this project are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

The latest released version here must always match the one published on
[npm](https://www.npmjs.com/package/vitest-auto-spy) and the latest `v*` git tag — see
[CONTRIBUTING.md → Releasing](./CONTRIBUTING.md#releasing) for how that stays in sync.

## [Unreleased]

### Added

- `createSpyFromInstance`: set `passthroughGetters` to record reads while calling the real getter. `resetAutoSpy` clears the stub and resumes calling the original while still recording reads.

### Fixed

- `/eslint-plugin`: `no-private-member-access` now detects bracket and cast access when every union constituent declares or inherits the accessed member with the same modifier: `private` or `protected`.
- `doctor`: `dead-runner-config` detects an unused top-level `jest` block in `package.json` and recommends removing only that block.
- `doctor`: the Analog JIT warning explains which typed defaults Analog 3.1.0 fixes with Angular 22.2.0 and why inferred defaults can still fail.

## [5.76.1] - 2026-12-19

### Fixed

- Corrected the npm alias release instructions for Trusted Publisher validation after restoring `vitest-auto-spies`. Use a newer release tag to avoid moving the alias's `latest` tag backwards.
## [5.76.0] - 2026-12-18

### Added

- `/eslint-plugin`: If `toHaveSignalValue` already compares strictly by default, set `{ strictByDefault: true }` on the ESLint rule `no-redundant-signal-strict` to remove redundant `{ strict: true }` arguments. The rule leaves `strict: false` and unknown defaults alone.

### Fixed

- `/eslint-plugin`: `prefer-to-have-signal-value` preserves loose `toEqual` semantics even when the matcher defaults to strict comparison.
- The coverage runner reports an interrupted Vitest process instead of treating the missing summary as a parsing error.

## [5.75.0] - 2026-12-09

### Added

- ESLint: `prefer-render-shallow` with `templates: 'never'` accepts an optional `categories` list. Select `'dom-access'`, `'template-rendering'`, or `'test-component'` to set different restrictions by file glob. Omit the list to keep all checks, or pass `[]` for none. ESLint validates the list in both modes and rejects duplicate entries. The list does not change reports in `templates: 'as-needed'`.
- ESLint: with a TypeScript program, `prefer-provide-auto-spy` also reports partial `useValue` objects with plain values for verified Angular service classes in inline TestBed providers and `overrideProvider` calls. Move the values to `provideAutoSpy(Service, { overrides: { … } })` by hand. Existing reports and fixes are unchanged. `/eslint-plugin` grows by 1.02 kB min+gzip, most of it this check's service detection through the type checker; `categories` adds the rest.

### Fixed

- The stray-console guard wraps console methods replaced between files in a shared worker, so stray output is still reported in the next file.
- `/setup`: with `strayTimers` on, an unhandled Observable error still pending on a fake clock that `setupFakeTimers()` or `withFakeTimers()` removes before the test ends is reported for that test, and `flushUnhandledObservableErrors()` returns it. Before, it was dropped with the clock.
- ESLint: under `templates: 'never'`, `prefer-render-shallow` no longer mistakes Angular `ElementRef` wrappers, selector message constants, or names like `mockGetComputedStyle` for DOM reads. Actual selector calls and `nativeElement` access still count.
- ESLint: under `templates: 'never'`, `prefer-render-shallow` grants the directive-host exemption only when `createDirectiveHost` comes from `vitest-auto-spy/angular`: a named import, aliased or not, or `ns.createDirectiveHost()` on a namespace import. A same-named local helper, or a re-export through your own module, no longer exempts the file.
- ESLint: under `templates: 'never'`, `prefer-render-shallow` reports `keepTemplate: true` only in inline options passed to `renderShallow` or `prepareShallow`. Quoted keys such as `'keepTemplate'` count; unrelated objects no longer do.

## [5.74.0] - 2026-12-07

### Added

- Docs: a migration guide from `vitest-mock-extended`, two short guides for common searches (mocking an Angular service in Vitest; the `jasmine.createSpyObj` equivalent), an end-to-end Pinia setup store recipe, NestJS test-level and database/config token recipes, a cached `perf --gate` CI job, and an animated codemod scene.

- NestJS `injectSpy(moduleRef, token, { requireMethods: [...] })` throws if a listed method was not created by the library. Calls without the option remain unchecked.

- `nextWithValues(values, { mode: 'push' })` on an Observable property sends values to current subscribers. Without the option, it keeps replacing the stream for future subscriptions.
- The ESLint plugin exposes `matcherRegisteringHelpers` and `installOnceHelpers` alongside `hookRegisteringHelpers` for `vitest/require-hook`.
- The ESLint `recommended` config now reports `no-mock-return-value-over-called-with` as an error when a return stub bypasses an argument branch, and `prefer-typed-overrides` as a warning when a single-use overrides object is unchecked.
- `doctor` reports a legacy ESLint config that names this plugin as if it were a standalone `eslint-plugin-*` package. Its Analog check also covers defaulted component constructors and legacy defaulted optional parameters.

### Changed

- The comparison page was re-checked on 2026-12-06 against vitest-mock-extended 6, @suites/unit 4, ng-mocks 14.18 and Vitest 5, with download counts for one week.
- The installation page shows the version and date of the release in the docs build, links to the npm registry for the latest version, and explains how to pin a version and fix "No mock adapter registered". The tarball figures on the performance page are re-measured from the published 5.73.0.
- The Angular page shows `mockSignalProp` and an Observable sequence that ends in an error right after the first example. The getting-started example now runs in the test suite.
- The type-error guide explains the compiler message for a wrong `observablePropsToSpyOn` key. The error table separates the runtime causes of "nextWith is not a function".
- Editorial pass over the control helpers, `createSpyFromClass`, setup and CLI pages in both languages.
- The documentation index links to individual Markdown copies of installation, factory selection and strict-mode troubleshooting in English and Russian. The full download remains available.
- The Angular getting-started exercise shows how to reproduce and fix a strict-mode failure. The spy typing guide shows how to check nested arguments without an untyped asymmetric matcher.
- The English and Russian getting-started pages take you through one Angular test and link to the factory chooser and signal recipe. Unrelated sidebar groups start collapsed.
- `vitest-auto-spy --help` lists the commands. Run a command with `--help` to see its options and examples without the other commands' options.
- The two new diagnostics links add 322 bytes to the bundled import graph of `/signal-forms` and `/zone`. `/nestjs` grows by 114 bytes min+gzip for the opt-in provider check. No entry imports an additional module.

- Compared with the published 5.73.0 package, `/rxjs` adds 278 B min+gzip to send sequences to current subscribers and preserve reentrant stream setup. `/eslint-plugin` adds 1,596 B for the two rules and helper lists. `/perf-reporter` adds 75 B to preserve optional `eventLoopUtilization` readings from the local probe in the raw JSON report. None of these entries imports an extra module.

### Fixed

- `calledWith` compares regular expressions by pattern and flags, even with a custom `toString()` or `Symbol.toStringTag`. A second configuration for the same pattern and flags replaces the first.
- `codemod --verify` uses the singular when it reports one file or one transform pattern.
- Observable properties keep the stream configured inside a subscriber callback. A cold sequence keeps receiving pushes until its scheduled completion, and `throwWith()` can deliver a configured error from the first synchronous callback without a spurious warning.
- Observable property types no longer advertise `nextWithPerCall`. On methods and their `calledWith` chains, calling it without arguments now returns an empty list instead of throwing.
- An Observable property continues to receive new values when a subject retained from before `resetAutoSpy` closes.
- After a successful canonical release, the docs rebuild from the exact version-stamped commit. A failed release can resume from its original artifact without republishing the tarball or moving the tag.
- The Analog check in `doctor` finds constructors past comments and stacked class decorators. It ignores static methods named `constructor` and calls in field initializers, and keeps checking parameters after a default value that uses `<`. It also ignores decorator names in comments and strings, accepts `@Attribute` as an explicit constructor token, and reads parameters after a continued string.
- CLI file updates can replace files at the filesystem name limit and preserve the original error if temporary-file cleanup also fails.
- Markdown downloads are no longer rendered as duplicate pages or listed in the sitemap.
- The npm registry readme is the English `README.md` again. The Russian translation moved to `README-ru.md`, so npm no longer picks it at publish time.
- ESLint rule counts match the plugin everywhere: 61 rules, with 47 `error` and 14 `warn` in `recommended`. A new `rule-counts:check` keeps them in sync.
- The docs theme switch has an accessible name, and the home page has a main landmark in the static HTML. The RxJS sequence example no longer completes after an error.
- The documentation home page uses higher-contrast code and captions, wraps long code lines, and pairs each metric with its label in the markup.
- The errors from `calledWith(…).times(0)` and `expectEmissionsSync(…, 0)` link directly to the sections on call limits and synchronous emission assertions.

## [5.73.0] - 2026-12-03

### Added

- `createSpyClass(Class, config, { statics: true })` types the static side: static methods get the spy helpers (`SdkSpy.isSupported.mockReturnValue(false)`), a nested class is a spy that answers `new`, and data keeps its declared type, so a spec no longer needs `as unknown as typeof Class`. The types follow the literal `{ statics: true }`; a `SpyClassOptions` variable keeps returning `ConstructorSpy<T>`. `StaticSpies<Class>` is exported to name the static side.

### Changed

- Bundle sizes against published 5.72.0 (min+gzip, peers external): every entry that carries the spy core grows by about 0.1 kB (0.2–0.6 %) for the shared `_isMockFunction` accessor, the `mockDeep` method wrapper and the `settledResults` seeding. `/diagnostics` grows by 151 B (+3.5 %; its cold-import graph from 25.1 kB to 26.0 kB) for symbol-keyed members in `explainSpy`, `/setup` by 531 B (+1.7 %) for the per-test console record under `test.concurrent`, and `/dom-stubs` by 253 B (+1.9 %) for the Angular explanation in `stubAnimationFrame()`.
- `prefer-set-inputs` no longer reports in a file that never renders: one with no `detectChanges`, `whenStable`, `whenRenderingDone`, `stable`, `autoDetectChanges`, `ComponentFixtureAutoDetect`, `TestBed.tick()`, `render`, `renderShallow` or `setInputs` anywhere. There, `setInputs` would add the first render, which reports a required input, provider or pipe that the spec never needed.
- `doctor` and `perf` stop warning about `fsModuleCache` and inline component `styles` on `@analogjs/vite-plugin-angular` 2.9.0 or newer, which keeps those styles through a warm cache; below 2.9.0 the fix suggests upgrading. `analog-fast-compile-ctor-injection` reads the installed plugin: below 2.9.0 it reports constructor parameters known only by their type, as before; from 2.9.0, which emits `ctorParameters` for `@Injectable`, it reports parameters with a default value instead, `= inject(X)` included, which that release leaves without a token.

### Fixed

- `blockNetwork` no longer blocks requests answered by MSW 3's `setupServer()`. `@mswjs/interceptors` 0.45 answers requests at the socket and no longer sets the `fetch-interceptor` symbol, so handled `fetch` and `XMLHttpRequest` calls were rejected under jsdom and happy-dom. While MSW 3 intercepts, `blockNetwork` leaves both alone and MSW's `onUnhandledFrame` decides unhandled requests; it blocks them again after `server.close()`. MSW 2 and nock 14 behave as before.
- Storybook's `expect` from `storybook/test` accepts auto-spies: it no longer fails with `[Function] is not a spy or a call to a spy!`, and its assertions show up in the Interactions panel. Every spy now has one own enumerable key, `_isMockFunction`, so `Object.keys(spy)` and `{ ...spy }` show it; retained heap per spy is unchanged.
- The stray-console guard charges output to the right test under `test.concurrent`. In a file with a concurrent test, each test keeps its own record through `AsyncLocalStorage`, so a line written while two tests are in flight fails the test that wrote it rather than the one that started last. Files without a concurrent test keep the single record and pay nothing extra; Vitest browser mode and runners that do not expose suite hooks keep it too.
- `stubAnimationFrame()` in `'immediate'` mode explains Angular's `Schedulers cannot synchronously execute watches while scheduling`. Zoneless Angular requests a frame from inside a signal write that marks an effect dirty, and running it on the spot runs change detection inside that write. The error now names the fix, `stubAnimationFrame({ mode: 'queued' })` with `flush()`, and keeps Angular's error as `cause`.
- `explainSpy` lists methods behind a symbol key as `[Symbol(refresh)]`, numbering symbols that share a description (`[Symbol(token) 1 of 2]`), and accepts a symbol as its `method` argument.
- `mockReturnValue`, `mockImplementation`, `mockResolvedValue` and the other spy methods that return the spy now return the `mockDeep` node rather than its inner spy, so a chain continued from the returned value reaches child nodes and respects `selfReturning`.
- `DeepMockProxy<T>` keeps the members of a callable member deep, matching the runtime: `api.count.mockReturnValue(3).total.mockReturnValue(7)` compiles without `asSpy`, and the chain stays typed as the node.
- On Bun and `node:test`, `adoptMock` seeds `mock.settledResults` from the calls the mock recorded before adoption, so its indices match `mock.calls`. A promise returned before adoption still updates its entry when it settles.

### Docs

- The frames page explains which fix a stray frame from a zoneless Angular spec needs: wait for `whenStable()` when the report points at Angular's own timeout-and-frame race, cancel a component's own frame in `onCleanup`, install a `'queued'` stub before `createComponent`, or name the frame in `strayTimers: { ignore }`. The fake-timers page now says `countStrayTimers()` counts only real timers, because `vi.useRealTimers()` discards the fake clock's queue, and shows `vi.getTimerCount()` for checking that queue.
- The comparison page notes that `mockReset()` keeps `calledWith` rules here, where `vitest-mock-extended` drops them; `resetAutoSpy` drops both.

### Internal

- `npm run test:mutation:branch` runs Stryker only over the lines a branch changed in the mutated modules, from `git diff --merge-base master` with uncommitted edits, with `ignoreStatic`. The full run keeps its exact settings and every mutator: on three core modules `ignoreStatic` cut the test runs from 19 497 to 4 401, but it hid one survivor and showed three killed mutants as survivors. Dropping `StringLiteral`, `ObjectLiteral`, `ArrayDeclaration` and `Regex` would have hidden real gaps.
- `perf-size-table:check` holds the "Bundle size" table in `core/performance.md` to the built `dist/` entries, measured as `size:entries:check` measures them, rather than to `size-entries.json`, which may lag `dist/` by up to its tolerance; it now runs after `build`. `size:entries:check` warns, without failing, when an entry is more than 1 % off its record.
- `mutation.yml` runs weekly again, and by hand; it no longer runs on pushes. A run that reaches its time budget saves the mutants it finished, the cache keeps results from failed and cancelled runs, and the next run continues from there.
- The type-aware ESLint specs build their fixture program once in `beforeAll`, without the DOM lib and ambient `@types`, and the CLI specs preload the commands `runCli` imports lazily. Every Vitest project of the suite allows 15 s per test and 60 s per hook, and two timing specs compare ratios instead of wall time, so the gate no longer fails on a loaded machine.
- `npm run test:mutation:branch` reruns its static survivors against the whole suite without `ignoreStatic` and merges the result into the report, so a module-level constant such as `OWN_MOCK_MARK` in `fast-spy.ts` is no longer a false survivor: its only covering test was the spec that loads a second copy of the engine, and the specs that kill it never ran.

## [5.72.0] - 2026-11-28

### Added

- `passthrough: 'unmatched'` on `createSpyFromInstance`, `adoptMock` and `moduleNamespace` delegates unmatched `calledWith` calls to the original implementation. Explicit `undefined` answers and `mustBeCalledWith` keep their meaning.
- `createSubscriptionLog()` in `/rxjs` records subscriptions and teardowns for selected method returns without subscribing to them.
- `findDirective(fixture, Directive)` in `/angular` and `/bun-angular` returns the only matching directive instance, including on the fixture root and structural anchors. It reports the number found when the lookup is ambiguous or empty.

### Changed

- The npm release audit, using published 5.71.0 as its baseline, measured minified and gzipped increases of 0.53 kB for `/console`, 0.56 kB for `/angular-router`, and 0.10 kB for `/rxjs`. Against the separate historical CI baseline tracked in `size-entries.json`, the respective increases are 526, 590, and 95 bytes. The console and router entries include shared spy fixes for large argument graphs and overlapping Set expectations; the router also includes navigation fixes. The RxJS increase comes from the opt-in `createSubscriptionLog()` wrapper.
- `/bun-angular` and `/angular/matchers` each load one more module than in 5.71.0. They share directive lookup code that includes fixture roots and structural anchors without bringing Vitest into the Bun entry.
- `perf --gate` keeps readings of the same spec separate by Vitest project when merging and confirming results. Built-in confirmation reruns use the recorded config and project, so a fast test in another project cannot clear its slow counterpart. A legacy path-only candidate can use a named rerun reading only when that reading is the sole match for the path.
- `perf --gate` refuses a legacy report that lists the same spec path more than once without project names. It exits with code `2` and reports `gate.status: "refused"` in JSON. Without `--gate`, `perf` warns and keeps one reading per path. Overlap between separate shard reports still deduplicates normally.

### Fixed

- Class spies preserve the nearest inherited descriptor, `toString` overrides, setter call histories and the prototype of replacement constructors.
- Shallow Angular fixtures support public input aliases and non-standalone `keepModules`, suppress inherited host directives on request, and escape quoted projection selectors. Supply `signalTransforms` when a stub must coerce a signal input without constructing the child.
- `/nestjs` resolves spy lookups against the winning provider and rejects an async factory in a synchronous unit.
- `/vue`'s `provideAutoSpy()` types its single-entry result accordingly: narrow a union key before reading the spy. The recipe for multiple `InjectionKey<T>` symbols keeps each typed spy in a local variable and passes a computed-key map to `global.provide`.
- `calledWith` and `mustBeCalledWith` distinguish arguments that differ after a large shared subtree and match overlapping Set expectations independently of insertion order.
- `mockDeep` keeps earlier indexed writes, and reset follows array elements moved by `shift` or `splice`. Rejected non-configurable proxy descriptors leave no property behind.
- `/angular-http` reports inspected but unanswered requests and detects duplicate matches with global regular expressions. `/angular-router` keeps the current path on query-only navigation, removes nullish query parameters, and updates the URL snapshot before notifying subscribers.
- In `/angular`, creating an unrelated fixture no longer consumes another component’s provider check. Auto-spy fixtures accept environment providers and respect nested overrides.
- In `/angular-router`, `injectLocationDouble()` rejects Angular's plain `SpyLocation` when `provideLocationMocks()` overrides the query-aware double. When using both, list `provideLocationDouble()` last so `path()` returns `/reports?tab=7` after `go('/reports', 'tab=7')`.
- `doctor` no longer prunes a directory when a bracket expression in a Git ignore rule would need to match a path separator. `perf` can read timing reports from Windows drives and network shares on POSIX hosts.

### Docs

- The Svelte prop recipe uses `asInstance(store)` for props typed as a concrete class with private fields; props typed against a public interface can take the spy directly. The singleton recipe creates the spy inside the async `vi.mock` factory after `await importOriginal()`, then uses `asSpy()` on the imported singleton to configure it and assert calls.

## [5.71.0] - 2026-11-26

### Added

- `mockConstructor(Class, factory)` infers the class instance and constructor arguments and can be returned from a typed Vitest module factory.
- `spyOnGlobal('fetch')` infers the global function's signature and restores the original through `restoreMockedProps()`. The root entry and its runner variants ship the helper.
- `provideAutoSpyForToken({ token, options })` configures a token double without a placeholder argument; positional overrides keep their meaning.
- `init --check --managed` checks existing managed blocks after a partial install. To require specific targets even if their files are missing, use `init --check --only` without `--managed`.

### Changed

- ESLint migration hints recommend `spyOnGlobal('fetch')` for an unrestored fetch assignment and show the options-only token provider form for method results. Existing supported calls are not flagged.

### Fixed

- `createActivatedRoute()` and `provideActivatedRoute()` in `/angular-router` work on Angular 22.3 again, including parent and child routes.
- `init` reports and skips targets reached through a symlink inside the project.
- `no-inline-test-data` compares literal values instead of stripping whitespace from source text. The `/eslint-plugin` entry preserves string content and array and object property order when grouping repeats.

### Docs

- Add Angular recipes for a typed NgRx `rxMethod` reference double and for sanitizer assertions that keep the real `SafeValue` contract.

## [5.70.3] - 2026-11-16

### Fixed

- ESLint: the `prefer-provide-auto-spy` hint for an injection token now points at `injectSpy(token)` for configuring and asserting the double, and at `{ returns }` for method results, including `void` ones, instead of only the second argument and `{ selfReturning }`.

### Docs

- The bundled Angular reference shows a token with a callback and an optional `void` method provided through `provideAutoSpyForToken` and driven through `injectSpy`, with no `useValue` object of `vi.fn()` fields.
- The bundled test-design guidance adds a table-driven example that covers each way a rule can pass and one case where it does not.

## [5.70.2] - 2026-11-11

### Added

- Bundled test-design guidance for choosing observable outcomes, discriminating inputs, and Angular cancellation, delay, and binding checks. The agent reference links to it before writing a spec.

### Fixed

- The `calledWith` miss hint no longer recommends `mockReturnValue` as a fallback: that method replaces the argument dispatch. The bundled reference and examples explain the distinction.
- Agent examples use call matchers available at the supported Vitest peer floor.

## [5.70.1] - 2026-11-10

### Fixed

- ESLint: `no-redundant-mock-reset` resolves a relative `configFile` from the directory ESLint runs in and, failing that, from each parent of the linted file. An IDE that starts ESLint in a package folder of a monorepo no longer throws `the configFile option names … which does not exist`.

## [5.70.0] - 2026-11-10

### Added

- ESLint: `no-reset-all-mocks` reports `vi.resetAllMocks()`, which resets every live mock of the worker, including those of other spec files under `isolate: false`. It is in `recommended` and `strict` at `error` but silent until `['error', { isolate: false }]` says the suite shares workers; use `resetAutoSpy(double)` instead.

## [5.69.0] - 2026-11-07

### Fixed

- PERF baseline and history confirmation keep `--baseline-floor-ms` in the candidate budget. A noisy first reading no longer fails a file that re-measures below the existing noise floor.
- `renderShallow` restores an AOT component's original writable factory after TestBed compilation, including failed renders. Loading a derived component later no longer fails on an inherited getter-only `ɵfac`; JIT factory accessors retain their behavior.
- `/angular-router`: router doubles expose `navigated`, `isActive` and `lastSuccessfulNavigation`, including the state needed by Angular 22 `RouterLinkActive`. `navigated: false` models a router before its first navigation.
- Typed ESLint checks preserve explicit DI providers for components and directives instead of suggesting `provideAutoSpy`, whose rendering guard rejects those tokens. The diagnostic explains the supported DI form.

- PERF hook timing uses the original monotonic clock. Mocking or restoring `performance.now` no longer produces artificial hook durations.
- `createComponentStub` preserves required properties supplied through overrides while leaving unspecified component members optional.

- PERF confirmation runs use one worker, disable file parallelism and clear the original shard. Suspect files no longer compete during the measurement used to fail the gate.
- Repeated PERF confirmations keep the fastest measurement of each test body as well as the fastest file total. A faster body in another pass can now clear its candidate. Confirmation reports retain every body; a missing row in an older truncated report is never treated as a zero-duration measurement.
- Angular unit-test discovery recognizes local builder wrappers that directly delegate to `executeUnitTestBuilder`. ESLint associates shared benches with their selected spec files through source roots and include/exclude patterns.
- The listener guard preserves jsdom selector-engine hover listeners from nwsapi. User and framework mouse listeners remain subject to the leak check.
- Null and undefined event listeners used by feature probes no longer produce phantom listener leaks; native option getters still run.
- `no-inline-test-data` recognizes `.mock-data.ts` fixture files and keeps named provider arrays and typed spy configuration as test wiring.
- `MethodReturns` infers generic method return values without the redundant type instantiation that could cause TS2589 in a large consumer program.
- Bundle measurements updated for the fixes: `/angular-router` grows by 291 min+gzip bytes for navigation compatibility; `/eslint-plugin` grows by 1.75 kB for builder selection and typed declarable-provider checks.

## [5.68.1] - 2026-11-07

### Fixed

- The ESLint plugin reports the release it ships in as `meta.version`. 5.68.0 carried `5.67.0`, so
  ESLint's cache kept results computed by the previous release's rules after an upgrade.

## [5.68.0] - 2026-11-07

### Added

- `/jasmine`: `jasmine.addMatchers` runs real jasmine custom matchers. A factory
  `(matchersUtil, customEqualityTesters) => ({ compare, negativeCompare? })` is translated into a
  Vitest matcher: `compare` answers `expect(x).toBeFoo(…)`, `.not` runs `negativeCompare` when the
  factory wrote one (its `pass` flipped to Vitest's meaning) and plain `compare` otherwise; a
  `message` given as a string or a function is reported verbatim, and with none the failure text is
  built the jasmine way from the matcher's name. `matchersUtil` works: `equals(a, b)` delegates to
  the runner's equality with the testers `jasmine.addCustomEqualityTester` registered, `contains`
  reads arrays, sets and strings, `pp` pretty-prints, `buildFailureMessage` reproduces jasmine's
  format. Before, the factories reached `expect.extend` verbatim, so `pass` read `undefined` and
  every assertion through a jasmine custom matcher failed. A matcher already written in Vitest's
  shape is recognized and passed through; one `addMatchers` call takes one shape, separate calls can
  mix them. Six types mirror
  jasmine's interfaces without `@types/jasmine`: `JasmineCustomMatcherFactories`,
  `JasmineCustomMatcherFactory`, `JasmineCustomMatcher`, `JasmineCustomMatcherResult`,
  `JasmineMatchersUtil`, `JasmineCustomEqualityTester`.
- `/setup`: `setupAutoSpy()` warns once per worker when the Vitest config sets `sequence.hooks` to
  `'list'` or `'parallel'`. Under `'list'` the setup file's `afterEach` runs before the spec's own,
  so the teardown puts `mock*Prop` patches, the console and the stubs back before the spec's
  `afterEach` reads them; under `'parallel'` they race. The message names the default `'stack'`,
  which runs the setup file's teardown last.
- `resetAutoSpy()` now resets the observable property spies of `observablePropsToSpyOn`: a
  `nextWith()` value or a `nextWithValues()` stream seeded in one test no longer replays into the
  next, for `createSpyFromClass`, `createAutoMock` and `createSpyFromInstance` doubles alike.
  `clearAutoSpy()` keeps them — a property spy holds configuration, not recorded calls.
- A plain function seeded through `createSpyFromInstance(instance, { overrides: { save: fn } })` on
  a declared method becomes its spy, exactly as on the class factory: every call is recorded and
  runs the seed with the double as `this`, until the test configures the spy. A callable that
  carries an API of its own (a `signal()`, a mock) is still kept as the seeded value.
- `/angular`: `mockResourceProp` handle gains `reloading()` — status `'reloading'` with the error
  cleared and the value kept (`isLoading()` and `hasValue()` true, `reload()` answering `true`), the
  state a real `resource()` sits in after `reload()`.
- `/angular`: `mockSignalProp()` writes through a read-only `linkedSignal()` view in place, over
  `linkedSignalSetFn` / `linkedSignalUpdateFn` — the same node-preserving path as `signal()` and
  `model()`. A live `effect()` that already read the member sees `set` / `update` land, and the
  source computation stays intact.
- `/angular`, `/bun-angular`: `runEffect()` supports the effect node shape before Angular 20.3
  (`maybeCleanup` / `cleanupFns`, `fn(onCleanup)` body) — the previous run's cleanups run first and
  the body gets its own `onCleanup` registrar — instead of throwing "this Angular version stores
  the effect body somewhere this helper does not know about".
- ESLint: the plugin identifies itself — `meta: { name: 'vitest-auto-spy', version }` on the plugin
  object, a `name` on every shipped flat config — so `eslint --cache` invalidates its key on an
  upgrade and re-lints files the cache held clean, and `--print-config` names the config. The
  version constant is kept in step by `plugin:sync`. `FlatConfig.name` and `AutoSpyEslintPlugin.meta`
  are now required in the exported types — the one edge a consumer constructing those types itself
  will notice.
- CLI: the `jasmine` codemod keeps the type argument of `jasmine.createSpy<T>(…)` (`vi.fn<T>(…)`),
  and drops the one on `jasmine.createSpyObj<Router>(…)` with a dedicated note naming
  `createAutoMock<Router>()` and `createSpyFromClass(Router)`. A call whose brackets do not balance
  gets its own `unreadable-jasmine-call` note instead of the generic left-alone one.
- CLI: when the `jest` import rename leaves a bare `jest` unbound (`const j = jest`), the codemod
  reports each one as an error finding: it is not a `jest.<member>` call, and the import that bound
  it now binds `vi` — at runtime it is `ReferenceError: jest is not defined`.

**Bundle size:** every entry that builds a spy grows by 0.7–0.93 kB min+gzip (+2.3–3.0%) — the root
entry, `/bun`, `/node`, `/rstest`, `/react`, `/vue`, `/svelte`, `/console`, `/setup`, `/rxjs`,
`/nestjs`, `/angular-router` and `/diagnostics` — and their import graphs by 3–6.7 kB, for three
things at once: `calledWith` / `mustBeCalledWith` matching at the runner's equality (boxed
primitives, typed arrays, array holes, `undefined` properties, symbol keys — the rendering and
comparison in `serialize-args` and `structural-equals`), the printer and serializer probe keys with
the freeze refusal on deep doubles, and the observable-prop reset. `/diagnostics` grows by 244 B
(+5.9%) for the same argument rendering; `/angular/doubles` by 1.08 kB (+4.3%), which adds the
prototype constants kept on a double. `/jasmine` grows from 21.58 kB to 22.88 kB min+gzip
(+1.30 kB, +6.0%) for the custom-matcher adapter above. `/angular` grows from 39.58 kB to 40.95 kB
(+1.37 kB, +3.5%), `/angular/diagnostics` by 342 B (+4.5%) and `/bun-angular` by 1.05 kB (+2.6%),
for the reactive-node shapes before Angular 20.1.6 / 20.3 the helpers now read.

### Changed

- `calledWith` / `mustBeCalledWith` match the runner's non-strict `equals` on the shapes they used
  to fumble: a string key holding `undefined` counts as absent (`calledWith({ id: 1 })` answers
  `fn({ id: 1, query: undefined })`), an array hole equals `undefined`, a symbol key counts even
  under `undefined`, `new Number(1)` compares by the value inside, and a typed array by its class
  and elements. A differential spec pins parity with `toHaveBeenCalledWith` across these shapes.
  A `URL` was already compared by `href` — the comparison table now says so.
- `/angular`: `loading()` on the `mockResourceProp` handle puts the value back at the `initialValue`
  (error cleared, `hasValue()` false over an undefined initial), the way a real `resource()` reads
  its default while new params are in flight. Deliberate: a spec relying on `loading()` keeping a
  previously `set()` value sees it go. `fail()` and the new `reloading()` keep the value; `idle()`
  still resets.
- ESLint: `prefer-to-have-signal-value` offers its edit as a suggestion instead of applying it under
  `--fix` — the matcher exists only once a setup file the lint cannot see registers it, and a fix
  could turn a green test into `toHaveSignalValue is not a function`.
- ESLint: `no-unasserted-argument` reads both spellings — `toBeCalled()` like `toHaveBeenCalled()` —
  and counts `toBeCalledWith`, `toHaveBeenLastCalledWith`, `lastCalledWith`, `toHaveBeenNthCalledWith`,
  `nthCalledWith` and `toHaveBeenCalledExactlyOnceWith` as an argument assertion.
- ESLint: `prefer-provide-auto-spy`'s long-form autofix renames the orphaned import specifier in
  place — `import { provideAutoSpy } from …` — when every reference was rewritten, instead of adding
  a second import line and deleting the first.
- `expectNoEmission()` reports an impossible quiet window instead of passing it silently:
  `{ timeout: Infinity }` (also `NaN`, `-1`) rejects immediately, and a window above Node's 32-bit
  timer limit is clamped to `2 ** 31 - 1` ms instead of overflowing to ~1 ms. A stream that errors
  during a silence wait now says "the stream errored while it was expected to stay silent" instead
  of the mislabeled "instead of emitting".

### Fixed

- `mockDeep` / `createAutoMock` doubles answer printer and serializer probe keys — `toJSON`,
  `$$typeof`, `asymmetricMatch`, `nodeType`, `tagName`, `hasAttribute`, `@@__IMMUTABLE_RECORD__@@` —
  with `undefined`, after the store, so a seed or an assignment still wins. A failure diff printed
  the double itself instead of a `toJSON()` spy's answer, and `'toJSON' in node` reads `false`.
  `createAutoMock`'s held-back diagnostics list the new reason.
- Freezing a `mockDeep` node or an auto mock throws the library's own explanation — naming
  `createSpyFromClass`, which supports `Object.freeze`, and the `{ ...double }` copy — instead of
  the engine's invariant that names no library.
- Prototype data constants keep their values on a class double: a name is a method only when the
  prototype descriptor carries a function, so `Node.prototype.ELEMENT_NODE` or a class's own
  `label = 'socket'` reads as the number and the string on the double, not as a spy.
- `/setup`: stray listeners understand `addEventListener(type, fn, { signal })`. A listener its
  `AbortSignal` takes off leaves the count the moment the signal aborts; a registration with an
  already-aborted signal is never recorded; a hand `removeEventListener` drops the abort watch, so
  re-adding the listener without the signal keeps it counted through a later abort. Code that
  cleans up after itself via `AbortController` no longer fails
  `expect(countStrayListeners()).toBe(0)` with a phantom stray.
- `/setup`: stray-listener reports name the caller behind deep framework chains — the origin stack
  cap rises from 12 to 40 frames, so a listener added through Angular's `Renderer2` chain plus zone
  frames is reported at the component's line, not a zone internal.
- `/setup`: `trackStrayTimers` no longer counts or cancels timers the DOM environment schedules for
  itself, so under `environment: 'jsdom'` / `'happy-dom'` the interval jsdom runs
  `requestAnimationFrame` on stops being a stray `setInterval 16.7 ms` — and stops being killed by
  `cancelStrayTimers()`, which used to break the environment's frame loop for every later file.
- `/setup`: `flushUnhandledObservableErrors()` no longer flushes a timer merely because its stack
  passes through rxjs's `reportUnhandledError` — the callback's own source must match the rethrow
  pattern, so an unrelated callback scheduled from inside that frame stays the stray timer it is.
- `/setup`: past its 100-entry retention cap, the `strayRejections` guard reports the true total
  ("… and N more, counted but not kept") and still fails a file whose every retained rejection was
  already reported by the runner.
- `/setup`: stray-timer delays round to one decimal in reports — `setInterval 16.7 ms`, not
  `16.666666666666664 ms`.
- `/setup`: the "was `setupAutoSpy()` called from a setup file" check works on Windows — stack
  frames and configured `setupFiles` paths are normalized to forward slashes before matching.
- `/setup`: `captureGlobalBaseline()` reads every getter once, not twice, and mutes
  `process.emitWarning` around its own reads and the restore, so Node 25+'s "localStorage is not
  available" no longer lands on whichever spec is running. A getter whose restore-time reads
  disagree (happy-dom's `CSS` builds a fresh object per read) is marked unstable for good.
- `/rxjs`: a `nextWith()` value buffered before `nextWithValues()` reconfigures is dropped — the
  new configuration's stream, not the stale value replayed after it; `{ complete: true, delay }`
  completes each subscriber's own branch, so an early subscriber no longer closes the shared
  subject under later ones; `returnSubject()` after `nextWithValues()` publishes the configured
  stream over the subject, and pushes to the returned subject land, until a later helper replaces
  it.
- `/observer-spy`: a plain-object stream error prints by its contents — `errored ({"status":404})`
  instead of `[object Object]`; `Error`s, primitives and circular objects keep `String()`.
- `/angular`, `/bun-angular`: `settleResource()` yields the event loop on a zone-unpatched timer,
  so inside zone.js / `fakeAsync` the turn no longer sits in the zone's virtual queue waiting for a
  `tick()`.
- `/angular`: a destroyed effect throws "this effect has been destroyed" on nodes before Angular
  20.1.6 too, and `mockSignalProp()`'s "already read" refusal reads the destroy trace that node's
  Angular actually leaves — the per-shape internals check means one moved internal no longer breaks
  a helper that never reads it.
- `/jasmine`, `/jasmine-compat`: `.and.throwError(fn)` with a plain function throws the function
  itself, as jasmine does — not `new fn()`. The message-string, `Error` and `(ErrorClass, message)`
  forms are untouched.
- `/jasmine`, `/jasmine-compat`: three `Spy<T>` type fixes — an `any`-returning method keeps the
  full `.and` / `.calls` / `withArgs` helper bundle; an accessor spy is typed against the accessor
  (a `number` getter's `.and.returnValue('x')` is now a compile error); an optional method is spied
  like any other.
- ESLint: `no-done-callback` flags the Jest-style `done` behind `it.only`, `test.concurrent`,
  `it.concurrent.skip`, `it.skipIf` / `runIf` and `it.each(…)(…, (row, done) => …)` — done by name,
  last of two or more parameters.
- ESLint: `no-redundant-mock-reset` reads the runner config's text before calling a reset dead —
  flags spelled only in comments or strings no longer count, and a config the text cannot settle
  (`projects` / `workspace`, a flag written twice) reads as every flag off, so the rule stays silent
  rather than delete a reset one project still needs. Readings are cached by mtime, so a
  long-lived editor server picks up a config edit without a restart.
- ESLint: `prefer-create-spy-from-class` stops reporting callback bags with no class behind them —
  `{ onChange, onSubmit }`, `{ next, error, complete }`, and the `props` / `attrs` / `propsData`
  object of `mount` / `shallowMount` / `render`.
- ESLint: Angular-helper imports are inserted from `/bun-angular` in a file that already runs on
  it — `injectSpy`, `setInputs`, `renderShallow`, `provideAutoSpy` — instead of `/angular`, which
  loads `vitest`, a module a `bun:test` suite does not have.
- ESLint: `no-redundant-as-instance` reports but no longer autofixes a spread or a commented
  argument (TS2556, a dropped comment); `prefer-to-have-signal-value` no longer reports a received
  call with arguments — a callable branded type invoked with arguments is a call, not a signal read.
- CLI: a member that merely happens to be called `jest` / `jasmine` is left alone (`pkg.jest.fn`,
  `win?.jasmine.any(1)`), lookup tables are prototype-less, and a cast to a type built from
  `Spy<T>` (a union, an intersection, an array) is left alone with its own message instead of
  wrapping `Spy<T>` alone into a bitwise expression.
- CLI: inserted imports go below a shebang and the directive prologue (`'use strict'`,
  `"use client"`), and `residue/…` findings point at the line in the source as it was read, not the
  shifted post-rewrite position.
- A RegExp `ignore` pattern in `guardDocumentPollution` (and the stray-console allowlist) matches
  the same on every call: matched with `String.search`, a global or sticky RegExp no longer
  alternates between hit and miss across checks.
- `Object.defineProperty` on a proxy double merges like the language does: a redefinition naming
  only `{ get }` keeps the setter already there, and a descriptor with no `value` keeps what the
  key held instead of wiping it to `undefined`.

- Angular 20.0.0–20.1.2, the bottom of the peer range: `provideHttpTesting()`,
  `enableAngularDiagnostics()` and `mockSignalProp()` on a read-only signal no longer throw the
  "Angular internals changed" error. The internals probe now checks only what each helper reads,
  and accepts both reactive-node shapes (`liveConsumerNode` before 20.1.6, `consumers` after). CI
  gained an exact `@angular/core@20.0.0` lane.
- `/angular`: no false "TestBed dirty" report under `teardown: { destroyAfterEach: false }`, and
  the `overrideComponentProvider` queue is dropped on every reset through the shared reset hook.
- A class double keeps stable spies behind `Object.getOwnPropertyDescriptor` (classes of 8 or more
  methods), so a shallow clone built from the descriptors shares the original's spies.
- `/setup`: restoring Web Storage spies no longer reads `localStorage` loudly on Node 25+.
- Types: a member typed `F | undefined`, `F | null` or optional is a spy, can be named in
  `instanceMethodsToSpyOn` and the other lists, and `returns` accepts it; a nullable or optional
  observable gets `nextWith` and can be named in `observablePropsToSpyOn`.
- Types: `overload: 'first'` keeps the properties of a callable member, so a `WritableSignal` keeps
  `set` / `update`. `Overloads` / `Overload` read up to 16 signatures in declaration order
  (`HttpClient.get` has 15; it used to see the last 4), `Overload<F, N>` takes 0–15.
- Types: `DeepPartial` keeps readonly arrays readonly and tuples at their length, a method returning
  `never` is no longer typed as a promise spy, and `DeepMockProxy` goes on through optional and
  nullable members.
- CLI: rename tables no longer match `Object.prototype` keys — `obj.jest.toString()` is left alone
  and `jest.constructor` no longer crashes the run; `--from toString` is rejected.
- CLI: `perf` finds a Vitest hoisted to the workspace root.
- CLI: `init` never overwrites or removes a target it could not read; it reports it as `failed`.
  It keeps a CRLF file CRLF, and `--uninstall` removes the directories it emptied.
- CLI: `--changed` refuses a path or a value starting with `-`; refs reach git after
  `--end-of-options`. An empty value (`--only=`, `--cwd=`) is refused. A crash exits 2, not 1.
- CLI: atomic writes refuse a read-only file instead of replacing it (also `codemod --write`).

### Performance

- `resetAutoSpy()` walks a lazy class double's record instead of its proxy traps — about 20× faster
  on a 60-method class; about 40 % faster on a single spy and 37 % on an eager double.
- `calledWith` lookups with object arguments are 20–40 % faster; keys of several primitives about
  1.7×.
- `mockDeep` shares one proxy handler between nodes: 42 % less memory per node.
- The first spy of a large class no longer runs a regex over the whole class source.
- `/setup`: stray-timer ignore verdicts are cached per timer; listener add / remove is O(1); the
  frozen-clock and hook-timeout hints skip tests without errors.
- `/nestjs`, `/console` and `/jasmine` load as 2–3 modules instead of 14–18: about 2.5–4 ms less
  per spec file that imports them. Their own files grow (`nestjs.js` 4.5 → 142 kB, `console.js`
  6.6 → 84 kB unminified) — the core they used to share through chunks is now inlined.
- CLI: commands load on demand (the entry chunk drops from ~383 kB to ~25 kB, `--version` ~1.26×
  faster); the codemod syntax check parses instead of transpiling, ~8× faster per file.
- The CLI and the ESLint plugin are minified with names kept (CLI 513 → 324 kB, plugin 324 →
  195 kB). Library entries stay unminified.
- The npm tarball is ~20 % smaller: it ships the last ten changelog releases and the part of the
  README npm renders, each linking to the full file on GitHub.
- `package.json` declares `shared-state.js` as a side effect, and `jsdom` /
  `@happy-dom/global-registrator` as optional peers for strict pnpm / Yarn layouts.

## [5.67.0] - 2026-11-07

### Added

- `/dom-stubs`: `fillMissingDomApis({ canvas: true })` gives every `<canvas>` an inert 2D context
  and a `toDataURL()` of `'data:,'`, for a chart library that draws on mount where jsdom logs
  "Not implemented". The context is one per canvas, accepts every call and setting, keeps what was
  set and answers `measureText`, `getImageData` and the gradient factories with empty values; any id
  but `'2d'` still gets `null`. Off by default, because it also replaces a real context.
- ESLint: `no-real-wait-in-test` suggests `await flushEventLoop()` for a sleep awaited on the spot,
  adding the import, and its message names it for a wait that only lets mocked promises settle. A
  suggestion rather than a fix: one real turn settles every resolved chain but fires no timer.
- `/dom-stubs`: `createDomEvent(type, { spy: true })` makes `preventDefault`, `stopPropagation` and
  `stopImmediatePropagation` runner mocks that still act, so a direct handler call can assert both
  `expect(event.preventDefault).toHaveBeenCalledOnce()` and `event.defaultPrevented`. The return type
  narrows to the new `SpiedDomEvent` only under that option.
- `/rxjs`: `throwWith()` on a stream that still buffers a `nextWith()` value nobody has subscribed to
  is reported — once per spied method or property as a warning, at every call under
  `setupAutoSpy({ misconfiguration: 'throw' })`. The next subscriber would get that value before the
  error and run the success branch on stale data: the shape of a success seeded in `beforeEach` and a
  failure configured in one test. The message names `nextOneTimeWith()`, `resetAutoSpy()` and
  `nextWithValues([{ value }, { errorValue }])`; a subscriber already on the stream still gets
  "emit, then fail" with no report.
- A stream or promise helper written after `mockImplementation` / `mockReturnValue` on the same
  method is reported: `throwWith() was configured on 'load' after mockImplementation() had replaced
  its dispatch`. Those members replace the dispatch that reads `throwWith`, `nextWith`,
  `nextOneTimeWith`, `nextWithValues`, `nextWithPerCall`, `complete`, `returnSubject`, `resolveWith`,
  `rejectWith`, `resolveWithPerCall` and `failWith`, so the later helper answered nothing and the test
  ran on the implementation. The report goes through `reportMisconfiguration` — a warning by default,
  a throw under `setupAutoSpy({ misconfiguration: 'throw' })` — and names `mockReset()` as the way to
  hand the answer back. **The behaviour is unchanged**; the other order stays last-writer-wins and is
  not reported. Vitest and Rstest only, like the `calledWith` report.
- CLI: `perf --gate --changed [ref]` judges only the spec files the diff against the merge base of
  `ref` reaches through the import graph — the graph `ng-test --changed` follows, where a config, a
  lockfile or a change the setup files reach still judges everything. A finding elsewhere is printed
  as a warning with the outcome `outside change` and is not re-measured, so a merge request is no
  longer failed by a slow spec its author never touched. A bare `--changed` diffs against `HEAD`; an
  empty diff fails nothing; when git cannot answer — a depth-1 CI clone without the base commit —
  every file is judged and a warning says why. In GitLab pass
  `--changed "$CI_MERGE_REQUEST_DIFF_BASE_SHA"` with that commit fetched, in GitHub
  `--changed origin/$GITHUB_BASE_REF`.
- CLI: `perf --gate --debt warn`, with `--baseline` pointing at a `.json` baseline or a `.jsonl`
  history, reports a slow file or test body the reference already recorded at 80 % of the current
  budget or more as `known debt`: a warning, not re-measured, failing nothing. A history is read as
  the median of its runs. A regression against the reference is never debt. The default,
  `--debt fail`, keeps the gate as it was.
- CLI: baselines and histories also record each slow test body — every one over the reporter's
  100 ms floor — under a `tests` key, which is what body-level debt reads. A baseline recorded by an
  older release knows only file debt until it is recorded again.
- CLI: `perf --gate --gate-margin <x>` (default 1) makes a confirmed reading reach budget × `x`
  before it fails; between the budget and that it is a warning with the outcome `within margin`, so a
  file sitting on its budget no longer flips with the runner. `--confirm-runs <n>` (default 1, at
  most 5) re-measures the suspects `n` times and judges each file at its fastest reading, since noise
  only ever adds time. The setup the docs recommend for a merge request is
  `perf --gate --changed <base> --baseline perf-history.jsonl --debt warn --gate-margin 1.2 --confirm-runs 2`,
  with the default branch recording that history through `--update-baseline` instead of gating.
- **Bundle size:** every entry that builds a spy (the root entry, `/angular`, `/bun`, `/node`,
  `/jasmine`, `/console`, `/angular-router` and the rest) grows by 98–128 B min+gzip (0.3–1.1%) for
  the helper-under-a-replaced-dispatch report and its message; `/rxjs` by 19 B for the hook call.
  Against 5.66.0 as a whole, those entries grow by 0.17–0.28 kB (0.8–1.7%): the rest is the longer
  strict "nothing configured" error and completion-timeout message below.
- **Bundle size:** `/dom-stubs` grows from 12.55 kB to 13.36 kB min+gzip (+0.82 kB, +6.5%): about
  0.73 kB for the inert canvas context and its default settings, which run only under
  `{ canvas: true }`, and the rest for `createDomEvent(type, { spy: true })`.
- **Bundle size:** `/rxjs` grows from 2.26 kB to 2.64 kB min+gzip (+0.38 kB, +16.9%), and its import
  graph from 31.9 kB to 33.7 kB, for the stale-value report on `throwWith()`: the message names the
  three ways out, and every target carries the flag and the label it needs.

### Changed

- The strict "nothing configured" error adds a line for a `void` method or an ignored result:
  `returnsUndefined: ['method']` in the double's options.
- The completion timeout of `expectAllEmissions` / `expectCompletion` adds that a spied method
  configured with `nextWith()` never completes, nor does a `forkJoin` over it, and names
  `nextOneTimeWith()`.
- Docs: the RxJS page (EN, RU) has a new section, "Where a `throwWith` error goes": `toSignal` keeps
  the error until the signal is read, `rxResource` keeps it in `error()`, and an `effect` reaches
  `ErrorHandler` only once `TestBed.tick()` runs it — Angular semantics, not a lost error; the table
  names the assertion for each. `agent-docs/return-helpers.md` and `agent-docs/errors.md` carry the
  same, and `agent-docs/configuration.md` the new report.
- Docs: AGENTS.md, `agent-docs/return-helpers.md` and the RxJS page (new section "A request method
  answers once") seed HTTP / IPC methods with `nextOneTimeWith`; the `void`-output example of
  `expectEmissionSync` is a plain statement, which `no-confusing-void-expression` accepts; the
  element-stub page shows a `<textarea>` target through `elementClass` and says the element a
  `mockElementRefProp` handle installs is `handle.element`; the anti-patterns table names
  `vitest-auto-spy/setup` as the entry of `mockSystemTime`.

### Fixed

- `renderShallow(X, { keepTemplate: true })` no longer fails with `NG01914 … is an invalid [formField]
  directive host` when the kept template binds a signal-forms `[formField]` to a child component. The
  child was dropped while the directive stayed, and a bare tag has no `value` / `checked` model. A
  dropped child that is a custom form control (a `value` input with a `valueChange` output, or
  `checked` with `checkedChange`) now renders as `createComponentStub(child)`, so the form reads and
  writes through it. Other children are still dropped; `keepChildren: [Child]`, or a stub with the
  same selector there, takes its place.
- **Bundle size:** `/bun-angular` grows from 39.14 kB to 40.62 kB min+gzip (+1.48 kB, +3.8%), and
  its import graph from 250.2 kB to 257.4 kB, because `renderShallow` now builds those stand-ins with
  `createComponentStub`, which that entry did not load before. `/angular` grows by 0.49 kB (+1.3%).
- **`createSpyFromClass` takes `T` from the class, never from the configuration.**
  `createSpyFromClass(KeyboardEvent, { overrides: keys, returnsUndefined: ['preventDefault'] })`, with
  `keys` an `it.each` row or any other object held in a variable, typed the double as
  `Spy<{ key: string; metaKey: boolean; ctrlKey: boolean }>`: the variable's type is a supertype of
  the instance, so TypeScript picked it for `T`, rejected `'preventDefault'` with `TS2345` and lost
  every other member with `TS2339`. The configuration no longer infers `T` (a deferred indexed
  access, which works down to TypeScript 5.0, with a `T = any` default as `/angular` uses). The same
  signature now accepts an accessor list next to `returns` on a generic class, the case AGENTS.md
  said to spell out. `createSpyFromInstance`, `createSpyClass`, the core `registerAutoSpyDefaults`,
  and `provideAutoSpy` on `/nestjs`, `/vue` and `/jasmine` (plus `/jasmine`'s `createSpyFromClass`)
  take `T` the same way. An explicit `<T>` still compiles. Types only.
- ESLint: `prefer-render-shallow` matches DOM reads as whole camelCase words of a name, so
  `getAttributesLayer()` no longer counts as `getAttribute`. Under `{ templates: 'never' }` that was a
  false `domAccess` report; by default it silenced the file's `createComponent` findings.
  `nativeElementOf()`, `debugElements` and `innerHTML` still count.
- ESLint: `prefer-create-spy-from-class` no longer recommends `createAutoMock<{ load: Mock }>()` or
  `createAutoMock<Record<string, Mock>>()` for a double whose declared type describes the mocks
  themselves; it names `createSpyFromClass(Class)` instead.

## [5.66.0] - 2026-10-28

### Added

- `/nestjs`: `createHttpExecutionContext` supplies an HTTP context for guards, interceptors,
  exception filters and parameter decorators. Request, response and argument accessors share the
  same values; missing handler/class metadata and non-HTTP transports produce explicit errors.
- `/nestjs`: `invokeNestParamDecorator` runs a custom parameter decorator's recorded factory by
  parameter index and forwards its stored data. It refuses missing or ambiguous factories and
  parameter pipes or schemas that need Nest's request pipeline.
- **Bundle size:** `/nestjs` grows from 20.06 kB to 20.85 kB min+gzip (+0.79 kB, +3.9%) for
  the HTTP context and parameter metadata helpers, without importing NestJS or Vitest. The root
  entry does not re-export these helpers.

## [5.65.0] - 2026-10-26

## [5.64.0] - 2026-10-23

### Added

- `createElementStub({ elementClass: HTMLInputElement })` in `/dom-stubs` infers the element type
  and supports `instanceof` checks without creating a DOM element. Missing members of the selected
  class keep the stub's named error; supply their implementation in `overrides`.
- `/dom-stubs`: `createDomEvent` supplies readonly targets for direct handler calls;
  `createInputEvent` supplies a typed input target and value; `createPasteEvent` and `createDropEvent`
  supply text transfers and native cancellation without browser transfer constructors.
- `/angular/doubles`: `mockElementRefProp(component, 'trigger')` installs an inferred element
  stub on an `ElementRef` signal query and returns the element spies, reference and writable query.
  These DOM/query helpers add code only to their narrow entries.
- The root entry and `/angular`: `expectEmissionSync` and `expectEmissionsSync` replace manual
  subscriptions and arrays with exact synchronous emission counts. They keep listening during
  `advance` to catch extra emissions and tear down before returning or throwing.
- **Bundle size:** `/dom-stubs` grows by 491 B min+gzip over 5.63.0 for element prototypes and
  handler events; `/angular/doubles` grows by 3.77 kB for the typed query/stub composition and its
  existing signal-patching machinery. Shared bundle modules also change the import graph of
  `/angular/diagnostics`, `/angular/matchers` and `/angular-http`; the recorded graph and sizes
  include this reuse.

## [5.63.0] - 2026-10-21

### Added

- `createDeferred<T>()` returns a typed pending promise with detached `resolve` and `reject`
  functions, for assertions before an awaited collaborator finishes. It defaults to `void` and
  works on supported runtimes without `Promise.withResolvers`.

## [5.62.0] - 2026-10-20

### Fixed

- **`prefer-settle-dynamic-import` recognises Angular provider setup in setup hooks.** A namespace
  loaded for providers is allowed after logger or fixture preparation. Imports after application
  actions remain checked. The English and Russian rule guides distinguish provider loading from
  waiting for handlers, and clarify that `Promise.resolve()` does not take an event-loop turn.

## [5.61.0] - 2026-10-07

### Added

- `createWindowSpies` in `/angular/doubles`: typed, configured no-op spies for selected void window methods, including `location.reload` and `parent.postMessage`, composable with existing window overrides.

## [5.60.0] - 2026-10-06

### Added

- **`no-redundant-as-instance`** in `vitest-auto-spy/eslint-plugin`, `warn` in `recommended`:
  `expect(service.open()).toBe(asInstance(ref))`. The three comparing matchers take their argument as
  a free type parameter, so the unwrap buys nothing there — it keeps an import alive and reads as if
  the types needed it. `--fix` drops the wrapper and, when that was the import's last use, the import
  too. Slots typed against the real class are untouched: `toHaveBeenCalledWith(asInstance(cart))`
  can be load-bearing, and so can a wrapper that is part of the argument (`[asInstance(x)]`,
  `asInstance(x).id`). Three such call sites in two consumer suites (5.59.1). The plugin now ships
  fifty-eight rules. `/eslint-plugin` is 53.45 → 53.84 kB (+0.39 kB, +0.7 %): the rule, minus the
  matcher set that `no-constant-expect`, `prefer-to-have-signal-value` and
  `no-vacuous-absence-assertion` each carried a copy of, and the `matcherOf` walk `no-constant-expect`
  duplicated — both now shared out of `absence-assertion.ts`.

## [5.59.1] - 2026-09-30

## [5.59.0] - 2026-09-30

### Added

- **`returnsClass` takes a builder, `{ method: { build: () => double } }`.** A factory method whose
  result is a preset rather than a plain spy of the class, such as
  `returnsClass: { open: { build: () => createMatDialogRef(MatDialogRef, { closedWith: 'ok' }).ref } }`,
  moves to `returnsClass` too. `build` runs once per outer double, and `innerDouble` returns what it
  built. It throws when `build` returns something other than an object.
- **`innerDouble<R>(double, 'method')` names the type of a generic method's inner double.** A method
  such as `openFromComponent<C>(…): SnackBarRef<C>` read back as `Spy<SnackBarRef<unknown>>`, which a
  `Spy<SnackBarRef<Comp>>` variable does not accept (TS2322).
  `innerDouble<SnackBarRef<Comp>>(snackBar, 'openFromComponent')` returns `Spy<SnackBarRef<Comp>>`.
  Like a cast, the named type is not checked against the method.

### Fixed

- **A repeated list flag adds up instead of keeping only the last value.** `doctor --ignore a
  --ignore b` used to ignore only `b`, so a wrapper passing one `--ignore` per check silently
  reported the first one again. `--ignore`, `--only`, `--gate-only` and `--related` now join every
  occurrence; a comma-separated value still works.
- **`no-inline-test-data` asks for a spec-local `const` when the part of a long expected value it
  names is written only once.** It used to send that part to a `*.mock.ts` file, a file of its own
  for a value one test uses. A part the file writes again still goes to the mock file.
- **`angular-cache-off-in-ci` and `fs-module-cache-not-persisted` no longer judge CI configs that only
  include jobs from another repository.** A `.gitlab-ci.yml` holding nothing but
  `include: - project: …` (or `remote:`, `component:`, `template:`) got the note on every run,
  whatever the shared jobs cache. Such a config is now skipped. A local `cli.cache.environment` is
  still reported, because it comes from `angular.json`.

## [5.58.0] - 2026-09-30

### Added

- **`returnsClass` takes a pair, `{ method: [Class, options] }`.** `options` is the
  `createSpyFromClass` configuration for the inner double, typed against that class. A factory method
  whose result has a `void` method under `strict`
  (`returnsClass: { openFromComponent: [MatSnackBarRef, { returnsUndefined: ['dismiss'] }] }`) now
  moves to `returnsClass` too, instead of staying on `returns: { m: asInstance(ref) }`.
- **`innerDouble(double, 'method')` returns the double a `returnsClass` method answers, without
  calling the method.** A spec that asserts `toHaveBeenCalledExactlyOnceWith` on the factory method,
  or configures the inner double before the code under test runs, no longer needs the two-step
  `createSpyFromClass` + `returns` form. It throws when the method has no `returnsClass` entry.

### Fixed

- **`no-inline-test-data` no longer sends a value repeated only as an expected value to a
  `*.mock.ts` file.** When every copy is the argument of an equality matcher (`toEqual`,
  `toMatchObject`, `toHaveBeenCalledWith`…, through `.resolves` / `.rejects` / `.not`), the rule asks
  for a spec-local `const` instead; a short expected object of up to three plain keys, such as
  `{ name: 'HttpErrorResponse', status: 401 }`, is not reported at all.
- **`no-inline-test-data` names a smaller part of a long expected value.** It now names the smallest
  nested part whose move alone brings the expectation under `maxLines`, a list of plain values or a
  template string first. In a rule-config expectation it names the word list, not the
  `['error', {...}]` tuple under test.
- **`shared-env-without-restore` reads frozen options and notes the ones it cannot read.**
  `export const OPTS = Object.freeze({ restoreMocks: false, … }); setupAutoSpy(OPTS)` (or
  `{ ...OPTS }`) used to pass silently. `Object.freeze(…)`, `as const`, `satisfies` and parentheses
  are now read through, and a switch that stays unreadable (a call, a condition, an import from a
  package) gets a note naming the file and the switches instead of a silent pass.
- **`tsconfig-ships-mock-file` reports a library build config with no `exclude`.** A `tsc`-built
  library whose `tsconfig.lib.json` has only `"include": ["src/**/*.ts"]` ships its specs and
  `*.mock.ts` files, yet got no warning until an `exclude` naming the specs was added. Suggested
  globs now follow the existing excludes or the `include` directory (`src/**/*.mock.ts` beside
  `src/**/*.spec.ts`) instead of always `**/*.mock.ts`.

### Size

The root entry **29.99 → 30.27 kB** min+gzip (+0.28 kB, +0.9 %), and every runtime entry that carries
the core by about the same: the `returnsClass` pair and the per-double registry `innerDouble` reads.
`/eslint-plugin` 53.20 → 53.45 kB (+0.25 kB, +0.5 %) for the expected-value handling in
`no-inline-test-data`; a lint-time entry no test run imports.

## [5.57.0] - 2026-09-30

## [5.56.0] - 2026-09-30

### Fixed

- **`no-real-component-provider` no longer reports a double the spec declares itself.** Under
  `{ childInjectors: true }` a read by position, such as
  `query(By.css('app-footer')).children[0].injector.get(FooterDouble)`, was reported unless the class
  also appeared in `By.directive(…)`. Classes the file declares (`class FooterDouble {}`,
  `const X = class {}`, inside a `describe` too) are now left alone as test doubles; a production
  class they extend is still reported when read.
- **`no-inline-test-data` no longer counts short tuples or flag bags as repeated data.** An array of
  up to three short numbers, booleans or strings (`[1, 5]`, `['0', '1']`) is a coordinate or an id
  list, and an object of up to three `true`/`false` keys (`{ recursive: true, force: true }`) is an
  options bag; neither is reported as a repeat. `{ from: [1, 1], to: [1, 5] }` written three times
  is now reported once per copy instead of once per tuple. A copy that sits inside a literal already
  reported is no longer reported a second time. On a consumer suite of ~85 specs, 16 of the 37
  reports at the defaults were such tuples.
- **`no-inline-test-data` no longer asks to move an expected value out of the test.** A long literal
  passed to `toEqual`, `toStrictEqual`, `toMatchObject`, `toHaveBeenCalledWith` and the other
  equality matchers, or to `expect.objectContaining` / `arrayContaining`, is what the test checks:
  the message now asks to keep its shape inline and names the largest part inside it to move, or to
  check fewer entries when it has none.
- **`shared-env-without-restore` reads the options a setup file really passes.** It used to regex
  the text between the parentheses, so `setupAutoSpy(OPTIONS)` and
  `setupAutoSpy({ ...OPTIONS, blockNetwork: false })` were told every restore switch was off. An
  object declared in the file or imported from another module of the repository now counts, spreads
  apply in order with a later key winning, and a value the check cannot read is never reported as
  off. Each setup file is judged on its own calls and named in its own finding, instead of one call
  anywhere silencing the finding for every setup file; the setup files the runner config lists still
  add up, since they run together.

### Added

- **`no-inline-test-data` suggests a spec-local `const` for a literal that reads the spec's own
  names.** A repeated literal that reads or spreads a `const`, `let`, function or parameter the spec
  declares (`['-a', 'Chrome', TARGET]`, `{ ...EMPTY, id: 1 }`) gets a message that asks to name it
  once beside that binding, since a `*.mock.ts` cannot see it. With the two `no-inline-test-data` fixes above,
  this adds 1.16 kB min+gzip to `/eslint-plugin` (52.04 → 53.20 kB), which only ESLint loads, never a
  test run.
- **`createAutoMock<T>(config)` — options without a placeholder seed.**
  `createAutoMock<EventSource>({ returnsUndefined: ['close'] })` (and the same on `autoMocked`) reads
  the bag as configuration instead of storing it as a seed, so `createAutoMock<T>(undefined, { … })`
  is no longer the only spelling. The one argument counts as options only when every key is an option
  and at least one of them is `returnsUndefined`, `selfReturning`, `returnsClass`,
  `observablePropsToSpyOn`, `onUnstubbedCall` or `onUnstubbedRead`. `{ strict: true }`, `{ name }` or
  `{ returns }` alone could be a real member of `T`, so they stay seeds at runtime and the compiler
  rejects them where `T` has no such member; pass them second as before. Any second argument (`{}`
  included) keeps the first a seed.
- **`returnsClass: { method: Class }` — a method that returns a double of another class, in one
  entry.** `provideAutoSpy(ReportFactory, { returnsClass: { create: Report } })` replaces
  `const report = createSpyFromClass(Report)` plus `returns: { create: asInstance(report) }`. Every
  call answers the same `Spy<Report>`, one per outer double, reached as `asSpy(factory.create(…))`.
  Taken by every factory that takes `returns` (`createSpyFromClass`, `createSpyFromInstance`,
  `createAutoMock`, `autoMocked`, `provideAutoSpy`, `provideAutoSpyForToken`,
  `registerAutoSpyDefaults`). It counts as configured under `strict`, merges key by key in
  registrations, and a method also named in `returns` answers that value.
- **`doctor` warns when a build tsconfig ships the test data next to the specs**
  (`tsconfig-ships-mock-file`). `no-inline-test-data` moves data to a `*.mock.ts` beside the spec,
  and a generated `tsconfig.lib.json` usually excludes only `**/*.spec.ts`, so `tsc` or a
  declaration plugin emits every mock file into the package. A config whose `exclude` has a spec glob
  but lets a `*.mock.ts`, `*.fixtures.ts` or `__mocks__/` file through is reported, with the
  `exclude` globs to add. App configs, configs next to `ng-package.json`, `noEmit` configs and
  configs another one extends are left alone. The `no-inline-test-data` docs say the same.

## [5.55.0] - 2026-09-30

### Fixed

- **`perf-import` no longer names a barrel the spec cannot avoid.** A spec whose other imports —
  usually its subject — already load the same barrel is skipped, since importing the module directly
  would leave the graph as it is. So is a barrel that a non-wildcard tsconfig `paths` alias points at,
  when the spec lives outside the barrel's directory: that is another package's public entry, and in
  an Nx workspace `@nx/enforce-module-boundaries` rejects the relative import that would bypass it.
  On a consumer Nx workspace this took the report from 7 barrel findings to 0.

## [5.54.0] - 2026-09-30

### Added

- **`perf --json <reports> --gate` re-measures its suspects without `--command`.** The perf reporter
  now records the Vitest config file the suite ran with (`configFile`, relative to `root`), and the
  confirmation pass re-runs each suspect with `vitest run --config <that file>` over the suspects
  only: one run per config when the reports came from several (`vitest.config.ts` and
  `libs/tooling/vitest.config.ts`, say), read back as one second reading. A single slow reading on a
  loaded runner now comes back as not reproduced instead of needing `--no-confirm` to fail anything.
  The re-run has coverage off (`--coverage.enabled=false`), even when the first reading had it on:
  coverage thresholds fail a run of a few files, and instrumentation is the harness's cost rather
  than the test's, so a body over budget only because of instrumentation is not reproduced.
  `--command` still takes precedence, and a report without `configFile` is not re-measured, as
  before. The perf report format is version 6; versions 1–6 are read.

## [5.53.0] - 2026-09-29

### Added

- **`no-inline-test-data`, in `recommended` as `warn`**: a data literal longer than 20 lines, or
  the same literal written three times in one spec, belongs in a `*.mock.ts` file next to the spec.
  `maxLines`, `repeats` and `minValues` tune it. Module wiring (`providers`, `imports`…), `it.each`
  tables, `vi.mock` factories, literals holding a function and the mock files themselves are never
  reported. On an 886-file Angular suite it flags 215 files at the defaults.
  `/eslint-plugin` grows by 1.50 kB (50.96 → 52.46 kB, +2.9 %): 1.08 kB for this rule, the rest for
  reading `externalDependencies` below.

### Fixed

- **`no-relative-mock-under-builder` reads `externalDependencies` of the target's `buildTarget`.** The
  builder builds with the options `context.getTargetOptions` returns for `buildTarget` (the target's
  options, then each named configuration over them) and leaves those specifiers out of the bundle, so
  a `vi.mock` of such a path alias does replace the module. The rule now reports an alias only when
  some unit-test run of the file builds without it; esbuild's matching applies (exact name, a subpath,
  one `*`). A relative specifier is still reported: the builder throws on it whatever is external. On
  an 886-file Angular suite that externalises its mocked utilities this removes 69 false reports.
- **`no-outer-binding-in-mock-factory` treats an instance field initialiser as deferred.**
  `class { listen = mockListen; }` returned from a factory reads `mockListen` when a test constructs
  the class, not while the factory runs. A static field, a computed key and a static block still run
  with the class declaration and are reported.

## [5.52.0] - 2026-09-29

### Added

- **`init` says when git will not show what it wrote.** A created or updated file that is ignored
  and not tracked (`.git/info/exclude`, a global excludes file) ends its row with _not tracked by
  git, so `git diff` will not show this change_, and an empty `git diff` no longer reads as "nothing
  changed".

### Documentation

- **When `prepareShallow` pays off**: only when the tests share non-empty `providers` or `imports`.
  With a different `inputs` per call, or none, it only renames `renderShallow`.

## [5.51.0] - 2026-09-29

### Changed

What a suite can notice on upgrade comes first; each item says what to do about it.

- **`expectRequest(url, { tick: false }).flush()` and `.error()` answer synchronously and return
  `undefined`.** They used to return a promise that ran two microtask rounds before settling. An
  `HttpClient` subscriber is answered synchronously either way, so it sees no difference; a spec that
  read an `httpResource()` right after `await …flush(x)` now gets one microtask (`await undefined`)
  instead of two. `await` on them still works, but `@typescript-eslint/await-thenable` now reports
  it: drop the `await`. The overload returns `RequestExpectation<void>` when the options are typed
  `{ tick: false }`; without the option nothing changed.
- **`setSpyEngine()` returns an undo.** Vitest runs a function returned from a hook callback as that
  hook's teardown, so `beforeEach(() => setSpyEngine('runner'))`, written as an expression-bodied
  arrow, now puts the previous engine back after every test. That is usually what was meant; to keep
  the switch for the whole file, call it in a block body or in the setup file, where the return
  value is ignored as before.
- **`setupAutoSpy({ cleanTestBed })` is `'warn'` by default** (`'throw'` under `preset: 'strict'`,
  `'off'` to skip). Once `vitest-auto-spy/angular` is loaded, the end of every spec file checks the
  `TestBed`, and a file that leaves a testing module instantiated, a fixture alive or a runner spy on
  a `TestBed` method now prints one warning naming the file, then resets what it found. A suite whose
  runner has no global `afterEach` (so Angular never registered its own reset) sees one per file:
  that is the leak it reports. Set `cleanTestBed: 'off'` to silence it while you fix the setup.
- **A lenient `calledWith` that misses prints a one-time hint.** When a `calledWith` chain misses a
  call with the same number of arguments as one of its configurations, on a spy that has no default
  answer, the library warns once per test file (once per worker under `isolate: false`), naming the
  call and up to three configurations and linking the control-helpers page. It is never thrown, not
  even under `misconfiguration: 'throw'`, and `strayConsole` does not count it. A spec that asserts
  `console.warn` was never called can see it in the first test that misses; give the spy a default,
  or use `mustBeCalledWith` when the miss is the bug.
- **`accessorSpies` is a non-enumerable property of a double.** It is still an own property and
  `spy.accessorSpies.getters.x` works as before, but it no longer appears in `Object.keys`, object
  spreads, `toEqual` comparisons or snapshots of a double. A snapshot that recorded the bag changes
  once; an assertion that listed `'accessorSpies'` among a double's keys has to drop it.
- **The prop-mock journal lives under `globalThis.__vitestAutoSpyPropJournal__`**, not
  `__vitestAutoSpyPatchedProps__`. Its shape changed (slots that are emptied on undo, not an array
  of patches), and the new key keeps a second copy of the library from reading one shape as the
  other. Only code that read the old global by name is affected.
- **A class double leaves out `then()`.** A spy there made the double a thenable whose `then` never
  called back, so `await double` — or returning the double from an `async` function — hung the test
  until its timeout. Discovery now skips it and warns once per class; name it in
  `methodsToSpyOn: ['then']` (or `onlyMethodsToSpyOn` / `instanceMethodsToSpyOn`) when the spec
  really drives `then`, or seed it through `overrides`. `createSpyFromInstance` is unchanged.
- **Discovery stops at a built-in base class.** `class AppError extends Error`, `extends Array`,
  `extends EventTarget` or `extends HTMLElement` get spies for their own members only, not for
  `toString`, `push` or `addEventListener` inherited from the platform. Name a built-in method in
  `methodsToSpyOn` to keep spying it. A built-in doubled directly (`createSpyFromClass(WebSocket)`)
  is still discovered whole.
- **`trackInjections` / `createWithAutoSpies` doubles take the width-based `lazySpies` default.**
  `createSpyForToken` forced `lazySpies: true`; it is now a plain `createSpyFromClass(token)`, so a
  token class of eight methods or more gets the lighter `'proxy'` double like everything else.
- **`prefer-render-shallow` under `{ templates: 'never' }` reports more.** Besides
  `TestBed.createComponent` and `keepTemplate: true`, the policy now reports every DOM read in the
  spec (`nativeElement`, `debugElement`, any `By.*`, the global `document`, `inject(DOCUMENT)`, …,
  once per statement), a `@Component` declared in the spec with a `template` or `templateUrl`, and a
  `template:` handed to `renderShallow` / `prepareShallow`. A file that calls or imports
  `createDirectiveHost` stays exempt. Suites without the option see no change.
- **Five new rules are in `recommended`**: `no-outer-binding-in-mock-factory`,
  `no-relative-mock-under-builder` and `no-disabled-testbed-teardown` as `error`,
  `no-unasserted-console-spy` and `no-real-wait-in-test` as `warn`. `no-relative-mock-under-builder`
  is silent until an `@angular/build:unit-test` target serves the file or its `builder` option says
  so. The plugin now ships fifty-six rules, eleven of them `warn`.
- **`@angular/compiler` (`>=20.0.0`) and `@rstest/core` (`>=0.11.0`) are declared as optional peer
  dependencies.** `/angular/matchers`, `/bun-angular` and `/rstest` already imported them, and a
  strict installer such as pnpm refused to resolve an import nothing declared. Nothing new is
  installed for anyone.
- **The shared declaration chunk is `dist/core.d.ts`, not `dist/bun.d.ts`.** Go-to-definition from
  the root lands in a file named for the core; `dist/bun.d.ts` is now a 3 kB file of re-exports. A
  path mapping or a `/// <reference>` pointing at `dist/bun.d.ts` for the core types should point at
  the entry instead.
- **`/node`, `/bun`, `/bun-angular`, `/rstest` and `/jasmine-compat` declare no `vitest` type.**
  `Spy<T>` takes its mock type from the entries in the program: Vitest's own `Mock` wherever an
  entry that loads Vitest is imported, a structural `Mock` with the members of `@vitest/spy` 5's
  otherwise. A project without Vitest installed type-checks with `skipLibCheck: false` (TS2307 /
  TS2882 before), and Vitest consumers keep the real Vitest types.
- **`provideAutoSpy()` throws on a component or directive class.** Angular declares or imports a
  declaration and never injects one, so the provider was dead; the message points at
  `createComponentStub`, `renderShallow` or creating the component through `TestBed`.
- **`trackMockRegistry()` (and `setupAutoSpy({ pruneMockRegistry: true })`) captures the registry
  where it is called, in the setup file,** instead of in every file's `beforeAll`. On Vitest 5,
  where there is nothing to capture, it registers no hook at all and costs nothing per test — which
  also means `keepMockRegistered` implementations are no longer re-installed before each test there.
  `doctor` already says to delete the call after the Vitest 5 upgrade.
- **`vitest-auto-spy/console` and `vitest-auto-spy/nestjs` no longer import `vitest`.** They load on
  `node:test`, Bun and Rstest and build that runner's mocks; `useConsoleSpies()` registers its hooks
  on the runner whose entry was imported (Vitest's everywhere before). Imported before any runtime
  entry, `/console` builds its spies on the first `installConsoleSpies()` / `useConsoleSpies()`
  instead of failing, and the exported `consoleErrorSpy` & co. are live bindings that pick them up.
  On Vitest, importing either entry alone still registers the default adapter. The 5.19.0 entry
  said a Nest unit on `bun:test` or `node:test` needed a runner-agnostic entry; this is it.
- **`jasmine.clock().mockDate()` without `install()` warns once.** jasmine throws there
  (`Mock clock is not installed`); the bridge still mocks `Date`, and throws under
  `misconfiguration: 'throw'`. The next major throws unconditionally; call `install()` first, or use
  `mockSystemTime()` when only the date should be fake.
- **Emission failures show the values that arrived**, the first five and then `… N more`, not only
  how many: `the stream completed after 2 emissions (1, 2), expected 3`,
  `did not complete within 20 ms (3 emissions received: 1, 2, 3)`. A test that matched the old
  message text exactly needs the new one.
- **`toHaveSignalValue`'s "received a spy" error names the case `mockSignalProp()` cannot fix**: a
  component that copied the signal into a field of its own when it was built. The fix it shows is
  seeding the signal before render, `provideAutoSpy(Store, { overrides: { count: signal(3) } })`.
- **`injectSpy()` and `renderShallow()` name the likely cause of "Need to call
  TestBed.initTestEnvironment() first"** (or `reading 'ngModule'`) when the setup file does
  initialise the TestBed: Vitest externalised the package, and it talks to a second copy of
  `@angular/core/testing`. The message shows `test.server.deps.inline: ['vitest-auto-spy']`, with
  Angular's error as `cause`. `renderShallow()` after the testing module was instantiated names
  `renderShallow` and `beforeCreate` instead of Angular's bare "already been instantiated".
- **`no-unregistered-inject-spy` reads every `providers` value it can and trusts the rest.** An array
  literal, a `const` declared with one (shorthand `{ providers }` and a quoted `'providers':` key
  included) is read; an import, a factory call, a pushed-to array or a `let` written twice makes the
  file opaque, and nothing in it is reported. `providers: someName` used to be ignored, which
  reported tokens it did register.
- **`doctor`'s `foreign-runner-pragma` reports `@jest-environment <name>` and
  `@jest-environment-options` as `info`**, not a warning: Vitest 5 and Rstest read them. The check
  still suggests the `@vitest-` spelling; `@jest-config` and a bare `@jest-environment` stay warnings.
- **`no-hand-assigned-global` suggests `stubResponse({ body })` for a hand-assigned `fetch`**
  (`mockValueProp(globalThis, 'fetch', vi.fn(async () => stubResponse({ body })))`) instead of a cast
  `Response`.
- **`perf-isolation` no longer implies `isolate: false` will be faster.** On a suite whose overhead
  read over 30 %, `isolate: false` measured 0 % faster, because the work moved into the files; the
  finding now says so and points at `perf --ab-isolate`.
- **A `perf` run that did not finish is never recorded into or compared with a baseline**, including
  one Vitest reports as interrupted; `--update-baseline` on one exits 2. The perf report format is
  version 5; versions 1–5 are read.
- **`codemod --write` writes each file atomically** (a temporary file and a rename) and writes only
  the files it changed. A file the codemod throws on, or cannot write, is reported
  (`codemod-file-failed`, `codemod-write-failed`) and left as it was, and the run goes on.
- **`init` writes all or nothing.** If one write fails, the files already written are put back, the
  failing one is listed as `failed` with the OS reason, and the command exits 1 — no stack trace. A
  managed block edited by hand (its body no longer matches the `sha=` in its marker) is reported as
  `edited` and left alone, and `--check` fails on it; a second block in one file is removed.
- **`npx vitest-auto-spy --version`, `doctor` and `init` no longer load the codemod.** It moved into
  a chunk (`dist/cli-*.js`) only `codemod` imports; `dist/cli.js` measured 370 → 291 kB at the
  split.

### Added

- **`returnsUndefined: ['add', 'remove', 'clear']`** on `createSpyFromClass`,
  `createSpyFromInstance`, `provideAutoSpy`, `createAutoMock`, `provideAutoSpyForToken` and
  `registerAutoSpyDefaults`: the list form of `returns: { m: undefined }`, counted as configured
  under `strict`, so a strict double of a store with several `void` commands is one line. A method
  also named in `returns` answers that value.
- **`calledWith(…).once()` and `.times(n)`** limit a sync answer (`mockReturnValue`, `returnValue`,
  `failWith`) to the next matching calls. A limited answer stacks over what the same arguments
  already answered and is used last-configured first; when the stack runs out the call falls back to
  the answer below it, then to the spy's default. Under `mustBeCalledWith` a call past the count
  throws like any miss; `times(0)` and other non-positive or fractional counts throw a `RangeError`.
- **`withFakeTimers(fn, config?)` from `vitest-auto-spy/setup`** runs one body under fake timers and
  restores real timers however it ends — returned, thrown or rejected, sync or async — and returns
  what `fn` returns. Inside `setupFakeTimers()` / `globalFakeTimers` it runs on the installed fakes
  and leaves them on (a `config` there throws, because the installed clock could not be put back);
  over `mockSystemTime()` it starts at the mocked time.
- **`expectNoEmissionSync(source$, options?)`** from the root and `/angular`: the no-emission
  assertion for a spec with no `await`. It subscribes, runs `advance`, unsubscribes and throws at the
  call if anything past `skip` / `until` arrived; it proves silence only for what runs synchronously.
- **`x$.subscriberCount()` on an observable property spy** (`observablePropsToSpyOn`): the
  subscriptions open right now. `expect(store.items$.subscriberCount()).toBe(0)` after
  `fixture.destroy()` catches a component that never unsubscribed. The type is
  `ObservablePropSpyMethods` from `/rxjs`.
- **`ObserverSpy.onComplete({ timeout })` / `onError({ timeout })`** reject after `timeout` real
  milliseconds instead of hanging until the file timeout, fake timers and `fakeAsync` included. No
  timeout by default, as upstream.
- **`expectRequest(url, { tick: false })` is typed to answer synchronously**: `flush()` and
  `error()` return `void` (`RequestExpectation<void>`).
- **`consoleLines()` from `vitest-auto-spy/console`**: everything the console spies recorded as one
  list in call order across channels, `[['warn', 'deprecated'], ['info', 'done']]` (`ConsoleLine`
  type). `consoleOutput()` groups per channel and cannot say which came first. A call a
  `mockImplementation` / `mockReturnValue` on a console spy answered cannot be ordered, and
  `consoleLines()` throws rather than guess.
- **`createNestUnit` from `vitest-auto-spy/node` and `vitest-auto-spy/bun`**, with its types: a Nest
  suite on `node --test` or `bun test` builds its unit with one import and no Vitest installed.
- **`prepareShallow(...).create({ extraProviders, extraImports })`** adds to the prepared providers
  and imports, after them, so the per-test provider wins for the same token; `providers` / `imports`
  still replace (`ShallowOverrides<T>`).
- **`renderShallow(..., { testBed })`** passes the rest of `configureTestingModule`'s metadata
  through — `deferBlockBehavior`, `errorOnUnknownElements`, `errorOnUnknownProperties`,
  `teardown`; `schemas` are added to the `NO_ERRORS_SCHEMA` a `standalone: false` host gets.
- **`setupAutoSpy({ cleanTestBed })`** — the end-of-file TestBed check described under Changed, with
  its repair: the module reset, live fixtures destroyed, a spy on a `TestBed` method restored, and
  `enableAngularDiagnostics`' per-file state dropped, so under `isolate: false` the next file starts
  clean.
- **`mockSignalProps(store, { items: [], total: 0 })` from `vitest-auto-spy/angular`**: several
  signals in one call, a writable handle per key, each key and value checked against the store.
- **`providePlatform('browser' | 'server', { isBrowser, isServer })`** from `/angular/doubles`:
  `PLATFORM_ID` and the app's own platform tokens, always agreeing.
- **`createDomSanitizerDouble()` / `provideDomSanitizerDouble()`**: every method a spy; the bypass
  spies return Angular's real safe values, so a template still renders them, and `sanitize` unwraps
  them and throws Angular's own error on a wrong context. A plain string comes back unchanged.
- **`createChangeDetectorRefDouble()` / `provideChangeDetectorRefDouble()`**: `markForCheck`,
  `detach`, `detectChanges` and `reattach` as spies answering `undefined`, safe under `strict`. The
  provider reaches what an environment injector builds; a component the template instantiates
  always gets its detector from its view.
- **`createOverlayDouble()` / `provideOverlayDouble()` / `injectOverlayDouble()`**: a CDK `Overlay`
  double with no dependency on `@angular/cdk` — pass your own `Overlay` class. One ref double per
  `create()` (`refs`, `lastRef()`), a `position()` chain that records its calls, the four scroll
  strategies, and backdrop, keydown and outside-pointer streams that stay silent until the spec
  fires them.
- **`createElementStub()` from `vitest-auto-spy/dom-stubs`**: a typed `HTMLElement` for
  `ElementRef`, with `classList`, `style`, attributes and listeners on spies that keep state
  (`contains` answers what `add` put in, `dispatchEvent` reaches the listeners). Reading a member it
  does not implement throws by name and shows the `overrides` fix. Nothing is patched.
- **`fillMissingDomApis()` from `vitest-auto-spy/dom-stubs`**, for the setup file: `PointerEvent`, a
  no-op `ResizeObserver`, no-op scrolling on elements and `window` (jsdom's own only log "Not
  implemented") and `document.doctype`, each only where it is missing; it returns the names it
  filled. `{ cheapComputedStyle: true }` swaps `getComputedStyle` for one that answers the inline
  style. Installed before `setupAutoSpy()`, none of these is reported against a test.
- **`RouteResources`** is exported from `vitest-auto-spy/angular-router`, and
  **`JasmineWithArgsStrategies`** from `vitest-auto-spy/jasmine` and `/jasmine-compat`.
- **Five ESLint rules**, all in `recommended` (grades under Changed):
  - `no-unasserted-console-spy` — a console spy the file installs and only resets or configures,
    never asserts; `useConsoleSpies()` already silences.
  - `no-outer-binding-in-mock-factory` — a `vi.mock` factory reading a top-level binding not
    declared through `vi.hoisted` (`Cannot access 'x' before initialization`).
  - `no-relative-mock-under-builder` — `vi.mock('./x')` (and `doMock`, `importMock`, `unmock`,
    `doUnmock`) in a spec `@angular/build:unit-test` runs, where the builder throws; it also reports
    a tsconfig `paths` alias for a workspace file (`vi.mock('@app/cart.service')`), which the
    builder bundles before Vitest could replace it, so the mock is silently not applied.
  - `no-real-wait-in-test` — `new Promise((r) => setTimeout(r, N))` and `setTimeout(N)` from
    `node:timers/promises`: a sleep on the real clock.
  - `no-disabled-testbed-teardown` — `destroyAfterEach: false`, which lets every fixture outlive its
    test.
- **`no-real-component-provider` takes `{ childInjectors: true }`**, which also reads
  `debugElement.query(…).injector.get(X)`, `queryAll(…)[i]` and `children[i]` injectors; a class
  named in `By.directive(…)` counts as rendered.
- **`no-inject-before-override` knows `overrideComponentProvider`**: it counts as an override
  everywhere, and an `injectSpy` / `TestBed.inject` above an override in the same `beforeCreate` is
  reported with its own message.
- **`doctor` and `perf` take `--fail-on <error|warning|info>`**, the quietest finding that fails the
  run (`doctor` defaults to `warning`; `perf` adds it on top of its gate). A CI job that must fail on
  notes no longer adds up the tally itself.
- **`doctor` knows nine Vitest 5 migration traps**: imports and augmentations of `@vitest/expect` /
  `@vitest/runner` (`vitest-5-bundled-package`), a one-parameter `Matchers<T>` or a `jest.Matchers`
  augmentation, a nested `vi.mock` / `vi.hoisted` (which now throws), `.toThrow('')` (which now
  matches any message), a no-op `pruneMockRegistry`, an inline project that loses the shared Vite
  server, a restated `extends: true`, json / junit reports and `.vitest-reports` paths that moved
  under `.vitest/`, and a Yarn repository with no direct `vite`.
- **`doctor` reports a Vitest entry imported where `vitest` is not installed**
  (`vitest-entry-without-vitest`, with the runner's entry to use), an Analog config that splits
  `TestBed` in two (`angular-testbed-split`), an Angular build cache that never reaches CI
  (`angular-cache-off-in-ci`, +2.91 s, +33 % per CI run on a 700-file suite), a shared-environment
  Angular suite without the `setupAutoSpy` restore options (`shared-env-without-restore`), and a
  hand-rolled mock-registry pruner that drops the `clearAllMocks` sweep
  (`mock-registry-capture-drops-sentinel`).
- **`perf --ab-isolate`** runs the suite a second time with `isolate` flipped — the reporter sets it
  on every project before the pool starts, so it works under `--command` too — and reports both wall
  clocks as `perf-isolation-ab`. On a 30-file jsdom project it measured 1.13 s → 583 ms.
- **`perf --profile-dir <dir>`** keeps each CPU profile the gate's confirmation pass records as a
  `.cpuprofile`.
- **Three `perf` checks**: `perf-pool` (on Vitest 5, a DOM suite on the default `forks` pool is told
  to try `pool: 'vmThreads'`; 1.4–1.85 s → 0.83–0.88 s measured on 30 jsdom files),
  `perf-coverage` (coverage time after the last test file, which no phase counts) and `perf-hung`
  (a run whose process Vitest had to force out after `teardownTimeout`).
- **More in a `perf` report**: `perf-heap` names the test whose heap growth survives the next test;
  the text prints how long the measured command took end to end and how much of it was outside the
  run Vitest timed (the `ng test` build, bundling, start-up); `setupAutoSpy()` times its own per-test
  hooks during a `perf` run, and `perf` prints their share of the tests phase (outside a `perf` run
  it adds nothing); the gate's evidence card lists the setup files' imports and each import's self
  time; `perf-environment` counts the specs splitting the DOM half of a setup file would free, and
  the environment time that is.
- **`codemod --format json`** prints the run as one JSON document — per-file edits, resulting
  imports, diff and every finding — for CI to read; `--format markdown` is refused with exit 2.
- **`codemod` warns** when `vi.useFakeTimers` gets a Jest-only option Vitest ignores
  (`advanceTimers`, `doNotFake`, `legacyFakeTimers`, `timerLimit`, each with the Vitest equivalent),
  and when a migrated file uses `vi` bare while the Vitest config leaves `globals` off.
- **A warning when something removes the library's sweep mock from Vitest's registry.** With
  `trackMockRegistry()` / `pruneMockRegistry: true` in the run, a hand-written pruner that drops it
  no longer makes `vi.clearAllMocks()` and `clearMocks: true` silently stop clearing auto-spies: it
  is put back, and one warning per worker names `Symbol.for('vitest-auto-spy.sweepSentinel')`, the
  entry to keep.

### Fixed

- **`expectUnhandledObservableErrors` accepts `HttpErrorResponse`** and any other error class that
  does not extend `Error`; its `{ message }` form matches any object with a string `message`.
- **`adoptMock` and `moduleNamespace(…, { passthrough: true })` call the real function with the
  receiver of the call.** They read it from the runner's recorded contexts, which gave `undefined`
  on `node:test`; the dispatch now hands `this` over itself, on every runner. The passthrough call
  also costs about half (66.6 → 28.3 µs per 1 000 calls), because reading `mock.contexts` no longer
  takes the fast engine's call record live.
- **`withImplementation` reports a `calledWith` chain it disables**, and one configured inside its
  callback, like `mockImplementation` does. When the report throws, the callback does not run and
  the spy is left as it was.
- **`mockReset()` drops a name set with `mockName()`**, as Vitest's does; a bare spy goes back to
  `vi.fn()`, a method spy the library named keeps the method's name.
- **A fast spy's `length` matches its implementation's**, as `vi.fn(impl).length` does.
- **Printing or interpolating a `createAutoMock` double no longer adds `toString` / `valueOf` spies**
  to its keys and snapshots; they answer `Object.prototype`'s, and `` `${mock}` `` reads
  `[object Object]` instead of `'undefined'`. Seed or assign either one to mock it.
- **`explainSpy(undefined)` / `explainSpy(null)` print their report** instead of throwing a
  `TypeError`; the signature takes `object | null | undefined`.
- **A `mock*Prop` patch undone through its own restore function no longer keeps the patched object
  and its original descriptor alive** for the rest of the worker; `countMockedProps()` is
  constant-time.
- **`keepMockRegistered` no longer keeps the mock**, and every call it recorded, alive; it defeated
  Vitest 5's weak mock registry.
- **`extendWithAutoSpies` builds a double only when a test or a provider injects it**, as documented;
  every declared entry was built in every test.
- **`renderShallow(..., { keepChildren })` on a `standalone: false` component kept nothing.** A
  standalone child is now imported into the testing module and a `standalone: false` one declared.
- **On `node:test`, `resetAutoSpy()` kept an implementation a test installed with
  `mock.mockImplementation()`**, spied getters included, because the adapter's reset cleared only
  the calls; it now puts the spy's own implementation back, as on Vitest and Bun.
  `resetConsoleSpies()` on Bun no longer leaves the console spies without their implementation.
- **The published types no longer need `@types/node` or `lib: ["esnext.disposable"]`.** `Spy<T>` is
  keyed by `Symbol.dispose` where it is declared and by a key of its own where it is not, instead of
  failing with TS2550.
- **`/angular` no longer needs Angular to export `ɵSIGNAL` by name.** `runEffect()`,
  `mockSignalProp`, the signal matchers, `/signal-forms` and the internals canary look the signal
  symbol up at run time; `provideDomSanitizerDouble()` reads Angular's private sanitization exports
  when the double is built, so an Angular without them fails that one spec, with the version named,
  instead of every file that imports `/angular/doubles`.
- **`doctor` compares the installed major against the CLI that is running**, not the release before
  it; the published CLI carried the previous version, which would have misread the first release of
  a new major.
- **`tsconfig-glob-matches-nothing` and `tsconfig-file-missing`** no longer report `../` entries,
  missing generated `.d.ts` files in `files`, directories of `.vue` / `.svelte` components, or
  patterns on a scan that stopped at its cap.
- **Run inside a workspace package, `doctor` finds the hoisted Vitest and the root's declaration**,
  so the Vitest 5 checks no longer skip silently.
- **`no-agent-instructions` stays quiet in CI** when `.gitignore` keeps every instruction file out of
  the checkout.
- **`doctor`'s import graph ignores specifiers in comments and strings** (no more
  `spec-imported-by-non-spec` for a commented-out import) and follows tsconfig `paths` / `baseUrl`
  through `extends`.
- **tsconfig parsing no longer strips `,]` or `,}` inside string values**, and runs in linear time.
- **`init` handles its markers strictly**: an end marker before the block no longer duplicates text,
  and a hand-edited block is reported rather than overwritten.
- **`perf --out <directory>` no longer crashes with EISDIR** (a directory gets `perf-report.json`),
  and a relative `--out` is resolved against `--cwd`, so a harness in another directory and `perf`
  read and write the same file.
- **`perf` environment candidates**: a spec that already declares `@jest-environment` is no longer
  proposed for the `node` environment.
- **`codemod`**: an edit dropped because another overlapped it is no longer counted, and the report
  names it (`overlapping-edit`); a name the file declares itself (`const asSpy = …`) is not imported
  again (`name-declared-locally`); removing two or more orphaned names from one import removes all
  of them; `jest.` inside a template literal nested in a `${}` is left alone and reported; `{ a: 1 } / 2`
  on one line no longer hides the code after it; splitting a legacy import with a comment above its
  first specifier no longer produces an unparseable import; removing an import in a CRLF file no
  longer leaves a bare `\n`.
- **`no-real-component-provider` names the component in its fix**
  (`overrideComponentProvider(CartComponent, CartStore)`) instead of a literal `Component`.
- **`prefer-native-spy-api --fix` no longer deletes comments** inside the rewritten call: it renames
  only the member, and where a comment would still be lost it offers a suggestion instead.
- **Rule false positives**: `no-object-define-property` on an object the spec built itself (a
  literal, `new X()`, a local class or function, `vi.fn()`); `jasmine-namespace-without-entry` on a
  relative `./jasmine` re-export; `prefer-settle-dynamic-import` on `await import(…)` right after
  `vi.resetModules()`, `vi.doMock()` or `vi.doUnmock()`; `no-unregistered-inject-spy` on the Nest
  form `injectSpy(moduleRef, Token)` and on a cast token; `no-done-callback` on a `TestContext` read
  through a member and also handed to a helper; `no-unasserted-console-spy` on a spy whose
  `mockImplementation` records the logged message for a later assertion.
- **`setupAutoSpy()` in a setup file no longer fails every test of a spec that uses `test.extend`
  fixtures**, `extendWithAutoSpies` included, with Vitest's `FixtureParseError`.
- **`fillMissingDomApis()` replaces jsdom's `window.scroll`, `scrollTo` and `scrollBy` under the
  `threads` and `forks` pools too**, so "Not implemented: Window's scrollTo() method" stops printing
  there.
- **`createSpyFromClass` of a class that extends `EventTarget`, `HTMLElement` or another host class
  no longer spies the host's methods** under the `threads` and `forks` pools.
- **`restoreConsole()` after `stopGuardingConsole()` puts the real console methods back**, not the
  stopped guard's wrappers.
- **A setup file that calls `setupAutoSpy()` for only some spec files no longer gets the "evaluated
  once per worker" warning** under `isolate: false`. The check now tells a setup module that ran for
  the file without the call from one the runner never evaluated again.
- **"Angular answered … (reading 'ngModule')" names a module reset when that is the cause.** Once
  `vi.resetModules()` has evaluated a second `@angular/core/testing` in the worker, the message says
  so and says to initialize the TestBed again when `getTestBed().platform` is `null`, instead of
  blaming two copies of Angular and pointing at `server.deps.inline`.
- **`provideHttpTesting()`'s and `/angular/diagnostics`' reset snapshot comes back after a spec
  deletes the TestBed's own `resetTestingModule`.** It used to stay off for the rest of the worker,
  so open requests a reset took away went unreported.
- **`installProxyZonePatch({ scope: 'callback' })` takes effect.** Importing `vitest-auto-spy/zone`
  had already installed `'shared'`, and the explicit call kept it, so `test.concurrent` specs still
  shared one proxy zone. The call now switches the installed patch (its undo switches back), and a
  later import of the entry leaves an explicit scope alone.
- **`vitest-auto-spy/angular-router` no longer imports `vitest`.** `collectRouterEvents()` ends its
  recording through the runner's own per-test teardown (Vitest's or Bun's `onTestFinished`), so the
  router doubles work under `bun test`; on `node:test` the recording lives as long as the double.
- **`vitest-auto-spy/angular-router` and `vitest-auto-spy/console` type-check without Vitest
  installed.** Their declarations still imported `vitest`, so a Bun or `node:test` project with
  `skipLibCheck: false` got `TS2307: Cannot find module 'vitest'`. They now declare the same
  Vitest-free spy types as `/bun` and `/node`.
- **`vitest-auto-spy/nestjs`, `/observer-spy` and `/rxjs` type-check without Vitest installed.** None
  of them loads Vitest, but their declarations imported it, so a Bun or `node:test` project with
  `skipLibCheck: false` got `TS2307: Cannot find module 'vitest'`. A Vitest project mixing them with
  the root still gets one `Spy<T>` on Vitest's `MockInstance`. On Bun and `node:test`,
  `returnSubject()` now returns rxjs's `Subject` once `/rxjs` is imported; it was the structural
  `SubjectLike` there.

### Size and memory

- **A called method spy holds less memory.** `mock.settledResults` and `mock.instances` are derived
  on first read (or on the first returned `Promise`) instead of recorded per call, and the call-state
  arrays grow 4 → 8 → 17 instead of 4 → 17. Bytes per fast spy, nothing read: 890 → 696 at one
  call (−22 %), 2 057 → 1 208 at five (−41 %), 2 465 → 1 495 at eight (−39 %), −28…−30 % from nine
  on. `bench:memory` "all called": the default `'proxy'` double 11 369 → 9 449 B at 10 methods and
  110 848 → 91 631 B at 100 (−17 %), −16…−17 % in every arm; untouched doubles unchanged. Create
  plus one call measured ~147 → ~115 ns, never slower in any run.
- **A recorded call holds 28 % less until something reads `mock`.** `mock.results` entries are
  built on first read too: until then a call keeps its returned value (or thrown error) bare, with
  no `{ type, value }` object around it. 200 000 calls on one method spy: 142 → 102 B per call
  (`vi.fn()` holds 206). `bench:memory` "all called": the default double 9 446 → 9 037 B at 10
  methods and 91 638 → 87 638 B at 100 (−4.3 %), the same −4…−5 % in every arm; untouched doubles
  unchanged. Once read, `mock.results` is the runner's shape exactly, `incomplete` entries of a
  running call included. Calls also got faster: create plus three calls −2…−5 %, a throwing call
  −6…−17 %, and a call on a spy that was already read within ±3 %.
- **`doctor` reads each source file once for all its checks, and keeps at most about 8M characters
  of source in memory.** On a synthetic 15 002-file repository (176 MB of source): 2.0–2.2 s and
  405 MB peak → 1.1–1.3 s and 148 MB; with Vitest 5 installed, so more checks apply, 3.4–3.5 s and
  408 MB → 1.4–1.5 s and 150 MB. The import graph itself retains 17 MB instead of 206 MB.
- **`codemod` is several times faster on large files**: a 700 KB spec 5.8 s → 0.3 s, 500 files of
  ~11 KB 0.88 → 0.34 s, `--verify` over the same 500 files 1.8 s → 0.08 s.
- **Summarising the gate's CPU profiles** is 2–5× faster (8 191 nodes 48.9 → 9.4 ms, 55 987 nodes
  199 → 54 ms) and holds one profile in memory at a time.
- **Entry sizes, min+gzip, against 5.49.0.** The core every factory entry carries grew by class
  discovery's `then()` and built-in-base rules and `returnsUndefined`, `calledWith(…).once()` /
  `.times(n)` with the lenient-miss hint, the derived call state, `expectNoEmissionSync` and the
  values in emission failures, and the prop-mock journal: the root entry 27 827 → 29 546 B
  (+1.7 kB, +6.2 %), and the same on `/rstest`, `/react`, `/vue` and `/svelte` (+1.7 kB each).
- `/node` 26 122 → 29 064 B (+2.9 kB, +11.3 %) and `/bun` 25 881 → 28 795 B (+2.9 kB, +11.3 %): the
  core above plus `createNestUnit`. `/bun-angular` 33 199 → 37 794 B (+4.6 kB, +13.8 %): the same
  plus the Angular additions below.
- `/angular` 34 482 → 37 814 B (+3.3 kB, +9.7 %): the core above, the end-of-file TestBed check,
  `renderShallow`'s `testBed` / `keepChildren` / `extraProviders` and its messages, the two-copies
  explanation, the `provideAutoSpy` declaration guard and the run-time signal-symbol lookup.
  `/angular/diagnostics` 6 405 → 7 299 B (+0.9 kB): the file-end state drop and the symbol lookup.
  `/angular/matchers` 2 968 → 3 191 B (+223 B): the lookup and the copied-field message.
  `/angular-router` 10 500 → 11 138 B (+638 B): `calledWith(…).once()` / `.times(n)`.
  `/angular-http` +101 B and `/signal-forms` +104 B: the lookup.
- **`/angular/doubles` 10 915 → 20 856 B (+9.9 kB, +91 %).** The `DomSanitizer` and
  `ChangeDetectorRef` doubles are built with `createSpyFromClass`, so `injectSpy()` works on them,
  and that brings the class-double engine into an entry that did not carry it; the overlay double is
  about 2.8 kB of minified code on top. Importing the entry is three modules more (14 → 17). A spec
  that imports `/angular` already loads that engine.
- `/dom-stubs` 9 308 → 11 840 B (+2.5 kB, +27 %): `createElementStub` and `fillMissingDomApis`.
  `/console` 10 243 → 11 713 B (+1.5 kB, +14.4 %): `consoleLines()`, the runner-hook lookup and the
  runner-agnostic adapter, plus the spy engine's growth. `/nestjs` 18 048 → 19 385 B (+1.3 kB,
  +7.4 %): the core above, less the Vitest adapter it no longer loads. `/jasmine` 19 203 → 20 725 B
  (+1.5 kB, +7.9 %): the core above and the `mockDate()` warning. `/observer-spy` 1 386 → 1 699 B
  (+313 B): the `onComplete` / `onError` watchdog on the real clock. `/setup` 29 518 → 30 771 B
  (+1.3 kB, +4.2 %): `withFakeTimers`, the TestBed sweep slot, the `perf` hook timing, the
  sweep-mock reinstatement and the prop-mock journal.
- `/eslint-plugin` 44 970 → 50 962 B (+6.0 kB, +13.3 %): five rules, the template-free policy, the
  tsconfig `paths` resolver and JSONC reader behind `no-relative-mock-under-builder` (about 1.4 kB),
  and the rule fixes. `/perf-reporter` 1 978 → 2 775 B (+0.8 kB, +40 %): the coverage, hang, heap
  step, setup-import and isolate-flip hooks, and an atomic report write. `/rxjs` +42 B; the other
  entries are within a few bytes.
- **All entries together 439.2 → 488.7 kB min+gzip.** The package grows 3.78 → 4.01 MB unpacked,
  115 → 124 files, mostly the new doubles.

### Documentation

- **The README on npmjs.com ends on a whole section**: install, the quick start and every "How to
  mock" recipe, then a pointer to the documentation site. It used to stop mid-paragraph at npm's
  limit (65 536 code points); the full table of contents now sits below that part on GitHub, and the
  gate checks where the cut lands.
- **The bundle-size table on the Performance page had drifted from the measured baseline**
  (`/angular/matchers` read 1.8 kB against 3.0 kB, `/setup` 27.4 against 29.5 kB, and the table
  mixed kB and KiB). It is refreshed in kB, and the gate now holds it to `size-entries.json`.
- **A CI sharding recipe for plain Vitest**: `--shard` with `--reporter=blob`, and `--merge-reports`
  in one job that owns the coverage thresholds, with the five ways it goes wrong.
- **`BLOCKED_FETCH_MESSAGE` and `BLOCKED_XHR_MESSAGE`** from `vitest-auto-spy/setup` are documented:
  the stable markers a refused request starts with, to match on in a spec or a reporter.
- **Two guides**: "Testing without the DOM", the page the `templates: 'never'` messages link to, and
  "Angular Material idioms" (`ScrollStrategy`, `MAT_ICON_LOCATION`, `MATERIAL_ANIMATIONS`,
  `ScrollDispatcher`, a partial double of a real service).
- **The Angular page** covers two copies of `@angular/core/testing` (`server.deps.inline`), "a
  component is not a provider", the platform / sanitizer / change detector / overlay doubles, and
  says `flushEffects()` and `stable()` each run a full change-detection pass. The Node, Bun and
  Rstest pages say what loads beside the entry with no Vitest installed.
- **A page for `createElementStub` and `fillMissingDomApis`**, and every new option, check, rule and
  message above in the docs site (EN and RU), `agent-docs/` and the README.

### Internal

- **The repository lints its own specs with the shipped `recommended` config**, loaded from
  `src/eslint-plugin.ts`, so a rule change is enforced here before release; 90 hand-rolled console
  spies and 8 fake-timer pairs moved to `useConsoleSpies()` / `withFakeTimers`.
- **Every mock adapter runs one shared contract suite** (`describeMockAdapterContract`) in each
  runner's lane, on the real registered adapter.
- **`npm run typecheck` runs on TypeScript 7**, about 6× faster (3.8–4.1 s → 0.6 s); the build,
  ESLint, the Angular compiler, the type tests and the type budget stay on TypeScript 6.
- **`check-dist` fails when a runner-free entry's declarations reach `vitest`**, and when a bare
  import is not a declared peer; it compiles two type fixtures (`types: []`, no Vitest; no
  disposable lib) against a copy of the package.
- **The Angular benchmark baseline is re-taken** (2026-09-29, the median of four five-pass runs).
  `bench.yml` still compares against it report-only: the runs agree with each other well inside the
  limit, but CI hardware puts `renderShallow` at up to 1.75× the laptop's ratio, so `--strict` waits
  for a baseline measured on the runner. That measurement was blocked: since 2026-09-19 every
  `bench.yml` run died out of heap in the head-to-head's `calledWith` dispatch case, before either
  gate ran. The workflow now runs both gates even when the head-to-head fails.
- **The head-to-head no longer runs out of heap.** Its `calledWith` dispatch case keeps three
  doubles for the whole file, and every call they record stayed in memory: about 5 GB at
  `--precise` scale, which `bench.yml` switched to on 2026-09-19. No library change caused it; the
  bytes a recorded call retains were 206 from 09-18 to 5.50.0 and are 142 now. The case now calls
  `vi.clearAllMocks()` every 10 000 iterations in its untimed `afterEach`, on every arm alike.
  `bench:vs:precise` completes on a 4 GB heap (seven passes, 3.1 GB peak RSS).
- **`bench:check` can leave an arm out of the gate.** A case in a baseline may list arms under
  `ungated`: they are printed and never judged, and `--update` keeps the list. The Angular baseline
  ungates `resetTestingModule()` and `resetTestingModule() + configureTestingModule()`, which cost
  under 0.1 % of a cycle and moved +24 % and +35 % between identical CI runs. `--update` also stores
  ratios below 1 to four significant digits instead of four decimals.
- **Prettier no longer moves side-effect imports inside Markdown code blocks.** The import sorter
  put `import 'vitest-auto-spy/zone'` above `import 'zone.js'` in the docs, an order that throws
  when copied into a setup file.

## [5.50.0] - 2026-09-29

### Changed

- **`doctor` and `perf` color their findings by severity** — the `error` label red, `warn` yellow,
  `info` plain — and the `perf --gate` verdict line turns red when something fails the run. The
  same switch as the `perf` tables decides it (`NO_COLOR`, `FORCE_COLOR`, `TERM=dumb`, a terminal);
  `--format json`, `--format markdown` and `--code-quality` stay free of escapes.
- **Color in GitLab CI and GitHub Actions logs.** Both render ANSI color although the job's stdout
  is a pipe, so the CLI now paints when `GITLAB_CI` or `GITHUB_ACTIONS` is set; `NO_COLOR`,
  `FORCE_COLOR=0` and `TERM=dumb` still turn it off.

### Documentation

- **`returns` vs `overrides` has a page of its own**, with a landing card and a sidebar entry: one
  table of what each seeds, whether the member stays a spy, how it behaves under `strict` and which
  wins when a member is named in both. `agent-docs/configuration.md` gains the two rows its option
  table was missing.

## [5.49.0] - 2026-09-28

### Added

- **`no-real-component-provider`** in `vitest-auto-spy/eslint-plugin`, `error` in `recommended`:
  `fixture.debugElement.injector.get(X)` / `fixture.componentRef.injector.get(X)` for a token nothing
  in the file replaced with a double. That read is how a spec reaches a component-level provider, and
  when nothing swapped it the fixture hands back the production class — the component spec then
  drives the real store through HTTP and repeats the store's own spec. The message names the repair,
  `overrideComponentProvider(Component, X)`. Tokens from `@angular/*`, classes the file renders
  (`createComponent`, `imports`, `declarations`, `hostDirectives`), reads wrapped in `asSpy(…)` and
  files that call `createWithAutoSpies` are left alone; `{ ignoreTokens }` keeps an intended
  integration test real. Only the fixture's own injector is read, never a child's. Measured on three
  consumers, 1078 spec files: 5 reports, all of them real. The plugin now ships fifty-one rules.
  `vitest-auto-spy/eslint-plugin` is +0.78 kB min+gzip (+1.8 %) for the rule module and its
  messages; no module is added to the entry's graph.

## [5.48.0] - 2026-09-28

### Added

- **`hookRegisteringHelpers` on `vitest-auto-spy/eslint-plugin`** — the frozen list of the
  library's public helpers that register `beforeEach` / `afterEach` / `beforeAll` / `afterAll` when
  called (`useConsoleSpies`, `setupAutoSpy`, `setupFakeTimers`, `useCountingClock`, `mockNow`, the
  `guard*` family, …), for `vitest/require-hook`'s `allowedFunctionCalls`:
  `allowedFunctionCalls: [...autoSpy.hookRegisteringHelpers]`. A bare `useConsoleSpies();` in a
  `describe` body no longer needs a hand-kept list; a spec walks the call graph of every public entry
  and fails when a hook-registering export is missing from it. It is a property of the plugin
  object, so `require()` and `import` both reach it. `vitest-auto-spy/eslint-plugin` is +0.42 kB
  min+gzip (+1.0 %) for the list and the two rule changes.
- **`prefer-to-have-signal-value`** also reports `expect(sig()).toBeNull()` and `.toBeUndefined()`
  on a signal read, `.not` included, and fixes them to `toHaveSignalValue(null)` /
  `toHaveSignalValue(undefined)`.

### Fixed

- **`prefer-to-have-signal-value`** no longer rewrites an identity check. `expect(list.items()).toBe(items)`
  asserts the signal holds that very array, and the fix turned it into `toHaveSignalValue(items)`,
  which compares deeply and passes for any equal copy. A `toBe` is now reported only when the
  expected value is a primitive literal or the signal's type is primitive (`any` does not count);
  `toEqual` and `toStrictEqual` are unchanged.
- **Docs**: `vitest-auto-spy/console` imports `vitest` itself (the fallback adapter and the
  `useConsoleSpies()` hooks), so on `node:test` and Rstest it loads only where the `vitest` package
  resolves; the console page, the README and `agent-docs/adapters.md` now say so. The README API
  table and `agent-docs/angular.md` list `registerSignalMatchers({ strict })`, and the types list of
  `/angular/matchers` names `RegisterSignalMatchersOptions`.

## [5.47.0] - 2026-09-28

### Added

- **`prefer-to-have-signal-value`** (ESLint plugin, `warn`, type-aware, autofix) rewrites
  `expect(component.total()).toBe(3)` into `expect(component.total).toHaveSignalValue(3)`:
  the matcher keeps the signal's name in the failure output and refuses a value that is not a
  signal. `toEqual` maps the same way, `toStrictEqual` keeps its comparison through
  `{ strict: true }`. The signal is recognised by its type — callable and branded with Angular's
  signal brand, spelled `__@SIGNAL@…` by the checker — so methods, plain functions and getters stay
  unreported, and without parser services the rule says nothing. Safe to autofix since 5.46.0, which
  made `toHaveSignalValue` compare nested `Set` and `Map` values.
- **`registerSignalMatchers({ strict: true })`** flips the default of one registration: every
  `toHaveSignalValue` of the suite compares like `toStrictEqual` without repeating the option per
  assertion, and a single assertion can still pass `{ strict: false }`.
- **`expectUnhandledObservableErrors([...])` from `vitest-auto-spy/setup`** asserts the rxjs errors
  nothing handled are exactly the ones a test deliberately left — each expected entry the error
  itself, its class, or a message (a string or a pattern), compared in order — and hands the
  flushed entries back. Zero-argument form asserts none were left.
- **`prepareShallow(Component, options).create(overrides)` from `vitest-auto-spy/angular`** binds a
  component and the options every test of a suite repeats; `create()` runs the `renderShallow`
  sequence with the overrides applied per key — `inputs` for an `it.each`, `providers` for a
  one-off. One instance per test: the runner resets the TestBed between tests, and two `create()`
  calls inside a single test need a manual `TestBed.resetTestingModule()`.
- **`useConsoleSpies()` from `vitest-auto-spy/console`** registers `beforeEach(installConsoleSpies)`
  and `afterEach(restoreConsole)` in the enclosing `describe` and returns the spies, replacing the
  hook pair every console-asserting spec wrote by hand. It registers Vitest hooks (Bun resolves them
  to its own); on `node:test` and Rstest the pair stays manual. `no-import-time-console-spies`
  accepts it as the file's install, and the stray-console report and docs recommend it.

### Fixed

- **An app error in `expectRequest` / `expectNoRequest`'s tick under `provideDocumentDouble()` is no
  longer blamed on the double.** 5.46.0 rewrapped every tick failure whenever `DOCUMENT` was not the
  real document, so an effect that threw under the library's own double read as "a partial double
  does not have" the members Angular reads, and pointed at `{ tick: false }`, which hides the error.
  The message is now kept for a `DOCUMENT` that is not a document, or whose `body` has no
  `querySelector`; any other failure is rethrown as it is.

### Documentation

- **`provideDocumentDouble()` needs no `{ tick: false }`**, and a JSON error body is
  `flush(body, { status })` — `.error(status, { error })` takes a `ProgressEvent`, as Angular's
  `TestRequest.error()` does. The HTTP page, `agent-docs/angular.md` and `agent-docs/errors.md` say so.
- **The README's `SubjectLike` member list gains `unsubscribe`**, as `agent-docs` did in 5.46.0.

## [5.46.0] - 2026-09-27

### Added

- **`stubAnimationFrame(...).lastHandle`: the handle the latest `requestAnimationFrame` returned.**
  5.40.0 moved the stub's handles above 2^30 so a native frame's cancel could be told apart, and a
  spec that asserted `expect(frames.cancelAnimationFrame).toHaveBeenLastCalledWith(1)` broke on the
  upgrade with nothing in that entry saying so. `lastHandle` is `undefined` before the first request,
  so the assertion reads `toHaveBeenLastCalledWith(frames.lastHandle)` and survives any numbering.
- **`injectHttpTesting()` from `/angular-http`: the `HttpTestingController` `provideHttpTesting()`
  installed.** A spec of a service that returns an Observable has its request out before the method
  returns, so it calls `expectOne` / `match` / `expectNone` synchronously, and `expectRequest` (which
  ticks and flushes asynchronously) is not a drop-in there; such specs kept a
  `TestBed.inject(HttpTestingController)` beside `...provideHttpTesting()`. Without the providers it
  throws the message `expectRequest` gives, naming `provideHttpTesting()`.
- **`expectRequest(...).error(status, { error })`: the payload the `HttpErrorResponse` carries.** The
  helper always failed the request with `new ProgressEvent('error')`, so a spec that pinned
  `HttpErrorResponse.error` stayed on `HttpTestingController`. The default is unchanged. `error(0)` is
  documented as the network failure it is.
- **`{ tick: false }` on `expectRequest` and `expectNoRequest`.** Both tick the app first, and a module
  that provides a partial `DOCUMENT` double fails that tick inside Angular
  (`inject(...).body?.querySelector is not a function`). The option skips the tick before the lookup and
  after the answer, for an `HttpClient` call whose request is already out.

### Fixed

- **`toHaveSignalValue` and `toHaveResourceValue` compare the contents of a `Set` and a `Map`.** They
  called the matcher context's `equals` without `iterableEquality`, so a collection had no own keys to
  compare and any two Sets, or any two Maps, were equal:
  `expect(signal(new Set(['a']))).toHaveSignalValue(new Set(['b']), { strict: true })` passed, nested
  in an object as well. Both now compare with the testers `toEqual` uses, and `{ strict: true }` with
  those of `toStrictEqual` (array holes inside a collection and `ArrayBuffer` bytes included). The
  non-strict branch also ignored testers registered through `expect.addEqualityTesters`; both modes
  apply them now. An assertion on a Set- or Map-valued signal that passed only because of this can
  newly fail.
- **A tick that fails on a doubled `DOCUMENT` says so.** `expectRequest` / `expectNoRequest` failed with
  Angular's bare `TypeError`; when the module's `DOCUMENT` is not the real document, the error now names
  it and `{ tick: false }`, with Angular's error as `cause`. A tick failure under the real document is
  rethrown as it was.
- **`jasmine.mapContaining` / `setContaining` / `arrayWithExactContents` compare a nested `Set` or
  `Map` by its contents**, for the same reason: `new Map([['a', new Set([1])]])` contained
  `new Map([['a', new Set([2])]])`.

### Changed

- **`stubAnimationFrame`'s spies are typed `Mock<RequestAnimationFrameFn>` /
  `Mock<CancelAnimationFrameFn>`** instead of `(...args: any[]) => any`, so
  `frames.requestAnimationFrame.mock.calls` compiles and is typed. Both function types are exported
  from `/dom-stubs` and spelled without the DOM lib. A spec that called the spy with arguments
  `requestAnimationFrame` does not take now fails to compile.

### Size

`/angular/matchers` **2799 → 2936 B** min+gzip (+137 B, +4.9 %) and +1.0 kB to import (22906 →
23887 B, one module more): the shared equality module the signal and resource matchers now use.
`/jasmine` 19161 → 19203 B (+42 B) and +1.3 kB to import (148816 → 150096 B, one module more): the
same module, for the collection matchers. `/angular-http` 3770 → 3997 B (+227 B, +6.0 %) and +0.9 kB
to import (31370 → 32313 B): `injectHttpTesting`, the `{ tick }` option, the doubled-`DOCUMENT`
message and the `error` payload. `/dom-stubs` +14 B.

### Documentation

- **The 5.40.0 handle range is a change a spec may have to act on.** A literal handle (`1`, `2`) in an
  assertion against `frames.cancelAnimationFrame` fails from 5.40.0; assert against `frames.lastHandle`
  or the value `requestAnimationFrame` returned. The frame page, `agent-docs/doubles.md`, the README
  and the skill say so.
- **`SubjectOf` from `/angular` is still rxjs's `Subject` only with `vitest-auto-spy/rxjs` in the
  program.** `agent-docs/return-helpers.md` and the API page recommended the `/angular` export for a
  variable holding `returnSubject()` without repeating that; without the import it is `SubjectLike`,
  so `next()` compiles and `pipe()` does not. `SubjectLike`'s member list in `agent-docs` gains
  `unsubscribe`.
- **Asserting the errors `flushUnhandledObservableErrors()` returned, without `.map(({ error }) => error)`:**
  `expect(flushUnhandledObservableErrors()).toMatchObject([{ error: new Error('502') }])` checks the
  count and ignores `test`. The setup page and `agent-docs/setup.md` show it.
- **"Only these console channels" is `expect(Object.keys(consoleOutput())).toStrictEqual(['info'])`**,
  keys in alphabetical order; `{ info: expect.any(Array) }` trips `no-unsafe-assignment`.
  `agent-docs/setup.md` and the `consoleOutput` docs show it.

## [5.45.0] - 2026-09-27

### Added

- **`no-redundant-mock-reset` takes `configFlags`: the flags a factory-built `configFile` sets
  beyond its text.** The rule reads `configFile` as text, so a config such as
  `export default createProjectConfig(…)` that sets `clearMocks: true` inside the factory showed no
  flag. The only way to state it was the inline `clearMocks: true`, which the Angular unit-test
  builder check does not narrow. On Vitest 4, with an `@angular/build:unit-test` /
  `@nx/angular:unit-test` target that names no `runnerConfig`, that reported a clear the builder
  run still needs. `{ configFile, configFlags: { clearMocks?, mockReset?, restoreMocks? } }` reads
  those flags as if the file wrote them: they override its text and apply only to the runs that
  load that file (plain `vitest run`, and a target whose `runnerConfig` resolves to it). A target
  without `runnerConfig` still runs on Vitest's defaults. `configFlags` without `configFile` is a
  configuration error. Inline flags still win and are still not narrowed. The fix line of `doctor`'s
  `mock-reset-config-unread` now suggests `{ configFile, configFlags: { clearMocks: true } }`.

### Fixed

- **`pendingRequests` answers with `expectRequest` in a suite built on `provideHttpTesting()`.**
  An unanswered request in such a suite is usually reported by `enableAngularDiagnostics({
  pendingRequests })` / `assertNoPendingRequests()`, whose fix line read "Answer it in the spec:
  `controller.expectOne('/api/unflushed').flush(body)`" — a controller these specs never inject. The
  line is now `await expectRequest('/api/unflushed').flush(body)` (with `, { method: 'POST' }` when
  two open requests share a URL), the same one `provideHttpTesting()`'s own teardown check gives.
  `provideHttpTesting()` registers a marker provider the diagnostics entry reads from the
  configuration, so `vitest-auto-spy/angular/diagnostics` still does not import `@angular/common`;
  a module configured with `provideHttpClientTesting()` or `HttpClientTestingModule` keeps the
  `controller.expectOne(...)` line.

### Documentation

- **The `provideHttpTesting({ interceptors })` example in `agent-docs/angular.md` no longer fails
  under `strayTimers`.** It answered `error(401)` to a bare `.subscribe()`, which rxjs rethrows as
  an unhandled Observable error, and 5.44.0 fails the test on that. The example now subscribes with
  an error callback and asserts what it received.
- **`flushUnhandledObservableErrors()` returns `{ error, outsideTest }` for a rethrow scheduled
  outside a test**, beside `{ error, test }`; the README, the setup page and `agent-docs/setup.md`
  named only the second. `agent-docs/errors.md` also lists the file-level forms of the message
  (`Unhandled Observable errors`, `outside any test`, `while the file was imported`).
- **The 5.44.0 entry on `strayConsole` routing called `'throw'` the `setupAutoSpy` default.** The
  default is `'off'`; `preset: 'strict'` sets `'throw'`. `agent-docs/setup.md` now also says both
  environment lines get a `Likely cause:`, how `allow` lets one through, and that routing is off
  under `disableConsoleIntercept`.
- `StrayTimersOptions` is named in `agent-docs/setup.md`; `consoleOutput()` is listed with the
  `/console` entry in the README; `runner-dom-differs-from-builder` names `vite.config.*` too.
- The skill gains a row for an interceptor under test (`provideHttpTesting({ interceptors, features })`
  instead of `provideHttpClient(withInterceptors([...]))` + `provideHttpClientTesting()`) and names
  the two runner-parity checks in its `doctor` paragraph.

### Internal

- **`undici` is a devDependency.** The `strayTimers` spec that fetches through the `undici` package
  loaded jsdom's copy with `createRequire(import.meta.resolve('jsdom'))`, so a jsdom release that
  dropped or moved the dependency would have broken the suite with nothing in `package.json` saying
  why. It is now declared at the version the lockfile already held (8.10.2), and imported after the
  `Symbol.dispose` shim it needs on Node 22.

## [5.44.0] - 2026-09-27

### Added

- **`doctor` warns when `vitest run` and the Angular builder test on different DOMs.**
  `runner-dom-differs-from-builder` (warning): a `vitest.config.*` / `vite.config.*` that sets
  `environment: 'jsdom'` beside an `@angular/build:unit-test` / `@nx/angular:unit-test` target that
  runs happy-dom (both installed; the builder picks happy-dom whenever it resolves). `nx test` and the
  IDE then run the same specs on two DOMs, and doctor said nothing — `angular-build-happy-dom` stays
  quiet once happy-dom is installed. The fix aligns on happy-dom; a jsdom-only spec keeps
  `// @vitest-environment jsdom`. On a 48-file Angular suite the switch took Duration from 1.37 s to
  1.10 s (−20 %).
- **`doctor` warns when Analog's `setupTestBed()` is laxer than the builder's TestBed.**
  `analog-testbed-laxer-than-builder` (warning): `setupTestBed()` from
  `@analogjs/vitest-angular/setup-testbed` leaves `errorOnUnknownElements` /
  `errorOnUnknownProperties` off, while `@angular/build:unit-test` (20.x and 22.x checked) turns both
  on, so a template typo only logs under `vitest run` and fails under `nx test`. The fix gives the
  call: `setupTestBed({ errorOnUnknownElements: true, errorOnUnknownProperties: true })`. A flag
  written with any value, and options passed as a variable, are left alone.
- **`consoleOutput()` from `vitest-auto-spy/console`: everything a test logged, as one value.**
  Pinning a CLI's exact output meant asserting every spy at once, so each suite wrote its own
  `logged()` over `consoleErrorSpy` / `consoleWarnSpy` / `consoleInfoSpy`; in one consumer that exact
  form found a `console.warn` a test had passed over with `toHaveBeenCalledWith` for months.
  `consoleOutput()` returns the argument lists of every recorded call keyed by channel (`debug`,
  `error`, `info`, `log`, `trace`, `warn`), only the channels written to, so
  `expect(consoleOutput()).toStrictEqual({ info: [['done']] })` pins the whole output with a full diff
  and `{}` means silence. It throws while no spy is on `console`, rather than report silence it did
  not hear. A function, not a `toHaveLogged` matcher: `toStrictEqual` already gives the diff, and the
  matcher would have doubled the growth and registered `expect.extend` on every import. `/console` is
  +208 B min+gzip (9973 → 10181 B, +2.1 %).
- **`strayTimers: { ignore: [...] }`.** The object form turns the sweep on and leaves alone every
  timer whose scheduling stack contains one of the substrings or matches one of the RegExps — never
  counted, reported or cancelled, since its owner still holds the handle. `trackStrayTimers(host,
  { ignore })` takes the same list; the latest call's list is in force. The type is exported from
  `/setup` as `StrayTimersOptions`. For a dependency's housekeeping no spec can reach, which until now
  could only be silenced by turning `strayTimers` off for the whole project.
- **An Observable error nothing handled fails the test that raised it.** rxjs rethrows such an error
  from `setTimeout(() => { throw error })`, which fails no test: it fired after the test, or the sweep
  cancelled it at the end of the file and all that was left was a stray `setTimeout 0 ms, scheduled
  in "<test>" at TestRequest.error` — the real error gone. With `strayTimers` on, the `afterEach` now
  runs that pending rethrow early and fails the test with `Unhandled Observable error in "<test>"`,
  quoting the error and carrying it as `cause`; a rethrow scheduled outside a test fails the file at
  its sweep. It reads the fake clock as well while one is installed (`globalFakeTimers`), and a
  rethrow `config.onUnhandledError` takes reports nothing, as in rxjs. `flushUnhandledObservableErrors()`
  in `/setup` is the same check by hand. On by default with `strayTimers`, because without the sweep
  the rethrow is an uncaught exception that fails the run anyway: the sweep was what hid it. The
  scheduler wrappers' hot path is unchanged: a tracked `setTimeout` + `clearTimeout` pair measured
  2.13–2.20 µs before and 2.13–2.17 µs after on a stand-in host, 2.50–2.55 µs both ways on Node's real
  timers, interleaved runs.
- **`provideHttpTesting({ interceptors, features })`.** A suite whose interceptor was under test had
  to write `provideHttpClient(withInterceptors([...]))` + `provideHttpClientTesting()` itself, which
  lost the end-of-test check and meant an `afterEach(() => verifyNoPendingRequests())` by hand.
  `interceptors` takes functional interceptors and `features` any other `provideHttpClient()`
  feature (`withInterceptorsFromDi()`, `withXsrfConfiguration()`); both go into one
  `provideHttpClient()` call, before `provideHttpClientTesting()`, and the teardown check stays armed.
  `interceptors` run in array order, before those `features` brings. `/angular-http` is +52 B
  min+gzip (3652 → 3704 B, +1.4 %).

### Fixed

- **`strayConsole` sees what the DOM environment writes — a suite under `'throw'` can newly fail.**
  happy-dom's page console and jsdom's virtual console hold the worker's own console, captured when
  the environment was built, before Vitest swapped `globalThis.console`; so happy-dom's
  `NotSupportedError: Failed to load iframe page … Iframe page loading is disabled` and jsdom's
  `Not implemented: navigation`
  reached stderr of a green run, past the guard and past every console spy. The guard now routes that
  console into the one it watches: the line fails the test that caused it at the spec's frame, a
  `/console` spy or `vi.spyOn(…).mockImplementation` absorbs it (and can assert it), and both lines
  get a `Likely cause:`. A suite under `strayConsole: 'throw'` (set by `preset: 'strict'`) that had
  such lines on stderr now fails on them — that output is what the guard promises to catch. Fix the
  cause (stub the API, mock the navigation, absorb it with a console spy), or let a line through with
  `strayConsole: { allow: ['Not implemented: navigation'] }`. Routing is off when Vitest does not
  intercept the console (`disableConsoleIntercept`).
- **`no-redundant-mock-reset` no longer calls a reset dead on a flag the Angular unit-test builder
  never reads.** `@angular/build:unit-test` and `@nx/angular:unit-test` hand Vitest `config: false`
  unless the target names a `runnerConfig`, so a `restoreMocks: true` / `mockReset: true` in the
  `vitest.config.ts` the rule read (found or `configFile`) did not apply under `ng test` / `nx test`,
  and deleting the reported line broke that run. The rule now finds the unit-test targets whose
  project root holds the spec (`angular.json` / `workspace.json` / `project.json`, executors from
  `nx.json` `targetDefaults`), resolves each target's and configuration's `runnerConfig` as the
  builder does, and reports a reset only where every run performs it. A clear stays reported on
  Vitest 5, whose default clears under the builder too. Workspaces without such a target, and flags
  passed inline as options, are read as before. `/eslint-plugin` is +825 B min+gzip (42269 →
  43094 B, +2.0 %): the workspace reader.
- **A function in `overrides` for a method is a spy now, as `Spy<T>` says.** `provideAutoSpy(DomSanitizer,
  { overrides: { sanitize: (_c, v) => String(v) } })` stored the function as written, so
  `expect(injectSpy(DomSanitizer).sanitize).toHaveBeenCalledOnce()` compiled and threw
  `[Function sanitize] is not a spy`. On `createSpyFromClass` / `provideAutoSpy` a plain function seeded
  on a method (a prototype method, a name in `methodsToSpyOn` / `instanceMethodsToSpyOn` /
  `onlyMethodsToSpyOn`, any member of the abstract-class fallback or a `fillMissing` double) becomes that
  method's spy with the function as its implementation: calls, `mock.calls` and `calledWith` work, the
  function runs with the double as `this` until the test configures the spy, it counts as configured
  under `strict` (framework hooks such as `ngOnDestroy` included), and `resetAutoSpy` brings it back.
  Kept exactly as seeded: values, getter seeds, a function on a non-method field, a class, and any
  callable with its own API — a `vi.fn()`, a library spy, a signal — so a held `vi.fn()` keeps its
  identity. The seed still wins over `returns` / `selfReturning` for the same key. `createAutoMock`,
  `provideAutoSpyForToken` and `createSpyFromInstance` are unchanged. Cost: one spy per seeded method,
  created at build instead of on first read (+0.5 µs per seeded method, `bench` case "createSpyFromClass
  with overrides"); the root entry is +191 B min+gzip (27636 → 27827 B, +0.7 %), and the entries
  built on it +182–216 B each.
- **`perf-heap` no longer calls the first load of a module a leak.** Under `isolate: false` a worker
  evaluates a module once and keeps it, so the first file in a lane to import `@sentry/angular` or a
  zod-heavy barrel showed its +8–10 MB as heap the spec left behind, and two runs over the same files
  named different files. The reporter now records, per file, the modules the worker evaluated for the
  first time (keys of Vitest's import durations the lane's previous file did not have), and `perf`
  lists growth that comes with a first load of 50 ms or more in a second note, "first load of
  `@sentry/angular` in this worker (+8 MB), not retained by the spec". When several lanes first-loaded
  the same module, a file at more than twice the middle reading keeps the rest in the leak list
  ("+21 MB beyond the first load of …"); a file that loaded nothing new is reported as before. A
  measured run under `isolate: false` asks Vitest for 30 import durations instead of 10, because the
  worker's table keeps every earlier spec. The report gains an optional `firstLoads` per file (format
  version unchanged; an older report reads as before). `/perf-reporter` is +242 B min+gzip (1736 →
  1978 B, +13.9 %) and +1.4 kB to import (8599 → 9967 B): the lane walk that finds the first loads.
- **`strayTimers` no longer charges undici's timers to the spec.** Node's global `fetch()` runs on
  undici, which keeps a 499 ms tick and a keep-alive timeout per pooled connection. A file that
  fetched from a server it could not close failed `onStrayTimers: 'throw'` with `setTimeout 499 ms …
  at new Promise (<anonymous>)` and `setTimeout 3000 ms … at Parser.setTimeout (…/undici/lib/…)`,
  nothing a spec could fix. A timer whose scheduling call's nearest frame outside this package and
  zone.js is undici (`node:internal/deps/undici`, or the `undici` package) is now neither counted,
  reported nor cancelled — cancelling it would stall undici's timeouts for the rest of the worker. A
  spec callback undici calls synchronously (a `MockAgent` reply) still has its own timers charged.

### Size

`/setup` **27760 → 29187 B** min+gzip (+1427 B, +5.1 %) and +7.7 kB to import (157520 → 165233 B):
about 1.0 kB of it is the unhandled-Observable check and `strayTimers: { ignore }` with the undici
filter, about 0.4 kB the environment-console routing and its two `Likely cause:` lines (an esbuild
bundle of the sources before and after each, 31133 → 31544 → 32607 B).

## [5.43.0] - 2026-09-27

### Added

- **`trackInjections(...).names({ clean: true })`.** `names()` returns each token's `Function.name`
  as is, so under esbuild a decorated `FeatureFlagService` came back as `_FeatureFlagService` while
  `get()` and every message printed the clean name. The option takes the rename off (the leading `_`,
  Rollup's `$1`); without it the result is unchanged.
- **`toHaveSignalValue(expected, { strict: true })`.** The matcher compares the way `toEqual` does, so
  `signal({ color: undefined })` passed against `{}` and a class instance against a plain object; a
  spec on `expect(sig()).toStrictEqual(x)` lost precision by moving to it. `strict` counts
  `undefined` properties, array holes and the object's class, as `toStrictEqual` does. The options
  type is exported from `/angular/matchers` as `SignalValueOptions`. `/angular/matchers` is +137 B
  min+gzip (2662 → 2799 B, +5.1 %) and +0.6 kB to import (22349 → 22906 B): the strict comparison,
  its class tester, and the structural-directive message below.

### Changed

- **`angular-build-istanbul-module-cache` puts its −46 % in range.** A second suite, 862 spec files on
  `@angular/build` 22.2 and Vitest 5.0.2, gained −19 % from the cache (48 → 39 s), while switching it
  to v8 ran in 19–22 s, about twice as fast as istanbul with the cache, on 7.5–8 GB RSS against
  10–11 GB. The finding now gives −46 % as "up to", adds that data point, says the cache pays off on
  CI only when CI keeps `node_modules/.vitest-cache`, and its fix offers `coverage.provider: 'v8'` as
  the alternative. Still an info.

### Fixed

- **`toHaveDirectiveApplied(Structural, selector)` no longer sends a structural directive to
  `detectChanges()`.** When the directive rendered nothing the selector names, the failure said no
  element matches and to run `fixture.detectChanges()`, which changes nothing. It now says the
  directive is on a template anchor, that the element exists only in a view the directive chose to
  render, and to assert without a selector.
- **Docs that disagreed with 5.41–5.42.** The performance table and README called the
  `lazySpies: true` path "the default" (a class of 8+ methods now gets `'proxy'`) and said lazy spies
  change no behaviour; the width is now defined as the methods the double spies, after
  `onlyMethodsToSpyOn` / `methodsToSpyOn`. The Russian Angular page carried the pre-4.1 speed table.
  The strict-mode and control-helper pages now say a delegating `mockImplementation` and `vi.when` are
  not reported, and a `vi.when` over a `mockReturnValue` is. The CLI page counts `ng-test` among the
  commands, says it exits with `ng`'s code, lists its exit-2 cases, that `--related` takes a
  comma-separated list and that the builder compiles only included specs from `@angular/build` 22.2
  (also in `--help`); the Russian CLI page gains the exit-code table. `RouteResources` is `never` up
  to router 22.1, not only on 20 and 21.

## [5.42.0] - 2026-09-27

### Added

- **`npx vitest-auto-spy ng-test` — sharding and changed-only runs under the Angular unit-test
  builder.** `ng test` has no pass-through for Vitest's flags: `startVitest()` receives an object the
  builder built, and Vitest's own `--changed` / `--related` find nothing there because its module graph
  holds the builder's bundles, not your sources. `ng-test --shard 2/4` lists the target's specs with
  `ng test --list-tests` (`@angular/build` 21+), splits them the way Vitest does and hands the shard to
  the builder as `--include` paths, so it compiles only that shard; `ng-test --changed [ref]` and
  `--related <files>` run the specs whose imports reach a changed file (relative imports,
  `compilerOptions.paths` aliases, a template or stylesheet through the component naming it; a config,
  a lockfile or a change the setup files reach runs everything). Everything after `--` goes to
  `ng run <project>:<target>`. On a 700-spec workspace with coverage and the builder cache off, as in
  CI, the slower of two `ng-test` shards took 7.58 s against 11.21 s for the whole run, and 9.38 s for
  a `test.shard` set in the runner config, which still compiles every spec.
- **`provideActivatedRoute({ resources })` / `createActivatedRoute({ resources })`.** Angular 22.2
  gave a route a `resources` record (developer preview), and a component reading
  `route.resources['user']` got `undefined` from the double. The record now lands on
  `route.resources` and on every snapshot's `resources` — the same object, carried into each new
  snapshot as a navigation that keeps the route does. Arrange a value with
  `mockResourceProp(resources, 'user', undefined)` on that record. On Angular 20 and 21 the key
  exists in the type as `never`, so nothing can be passed where the router has no such field.
- **`doctor` points at the module cache where the unit-test builder runs istanbul.**
  `angular-build-istanbul-module-cache` (info) fires for an `@angular/build:unit-test` target on 21+
  and Vitest 5 whose coverage provider resolves to istanbul and whose runner config lacks
  `fsModuleCache`; on a 700-file Angular 22.2 suite the cache took the run from
  24.55 s to 13.20 s (−46 %), −41 % with the builder cache off as on CI. The fix names the runner
  config, or asks for `"runnerConfig"` on the target, and adds the CI cache step when no CI config
  keeps `node_modules/.vitest-cache`. Quiet with v8, where the cache gained nothing, and for a
  `browsers` target unless its runner config names istanbul itself: browser mode was not measured.
- **`doctor` warns before `fsModuleCache` breaks an Analog suite.** `analog-module-cache-inline-styles`
  (warning): with the Analog plugin in JIT mode and a component with inline `styles`, the warm run
  fails with `Cannot find module '/@id/__x00__virtual:angular:jit:style:inline;<hash>'` (verified on
  Analog 2.7.5, Angular 22.2, Vitest 5.0.0).
- **`doctor` warns when Analog `fastCompile` drops constructor types.**
  `analog-fast-compile-ctor-injection` (warning): with `fastCompile` in JIT mode, an `@Injectable`
  class that takes a constructor parameter known only by its type gets no `ctorParameters`, so it
  throws NG0202 in `TestBed.inject` and `createWithAutoSpies` alike. The finding lists each class and
  the fixes: `inject()`, `@Inject(X)`, or `fastCompile` off.
- **`doctor` notes happy-dom for builder users.** `angular-build-happy-dom` (info): on
  `@angular/build` 21+ the builder picks happy-dom itself once installed; −4.6 % wall and −6 % RSS on
  the 700-file suite.

### Changed

- **`createSpyFromClass` builds a double of a class with 8 or more methods as a `Proxy`.** When
  `lazySpies` is not set, a class of 8+ methods gets `lazySpies: 'proxy'`; a narrower one keeps the
  accessor placeholders it had. Why upgrade: a wide double a test touches holds 21–68 % less and is
  built 2–6× faster — measured per double with one and two methods called: 2 110 → 1 417 B and
  3 269 → 2 573 B at 8–16 methods, 4 412 → 1 417 B and 5 570 → 2 577 B at 45; create and call 2.2 →
  1.1 µs at 8 methods, 6.5 → 1.0 µs at 45. The accessor placeholders put a touched double into a
  property dictionary as wide as the class; the proxy defines nothing until a method is read. What a
  wide class's double now does differently: every read of a member costs ~20 ns more;
  `util.types.isProxy(double)` is `true`; `console.log` shows only the methods already read;
  `vi.spyOn` on a method nobody has read returns the double's own spy, so `mockRestore()` resets it;
  `Object.create(double).method` builds the spy on the double; an untouched double is ~100 B heavier.
  Snapshots, `toEqual`, `Object.keys` and spread are unchanged. `lazySpies: true` brings the
  placeholders back for one class, `registerAutoSpyDefaults(Class, { lazySpies: true })` for all its
  doubles. `provideAutoSpy` and `injectSpy` follow the same rule.
- **`lazySpies: 'proxy'` holds ~0.26 kB per untouched double at any width**, down from 1 860 B at 10
  methods and 4 097 B at 100 (`bench:memory`, 258 and 259 B): one trap handler per double and one
  method-name set per class.
- **`createSpyFromClass` without `returns`, `selfReturning` or `overrides` no longer builds its message
  label** — eight regex replacements per call, −0.2 µs per double in every mode.
- **A double retains less.** A materialised method spy no longer allocates an empty `Once` queue, a
  closure context for its callable, a separate state object, or a six-slot context for its dispatch
  (−128 B per method); the empty `accessorSpies` bag of a class without spied accessors is built from
  objects sized to hold nothing (−64 B per double, identical to `{}` to every reader); and
  `createAutoMock` / `mockDeep` nodes create their accessor and tombstone collections on first write
  (−336 B each). `bench:memory` on the `lazySpies: true` arm (the default before this release):
  untouched 243 → 178 B at 100 methods, all called 128 956 → 116 082 B (−10 %); `createAutoMock`
  untouched 705 → 369 B (−48 %). Construction and call timings are unchanged within noise.

### Fixed

- **`vi.when` on a method spy no longer reports the `calledWith()` as deciding nothing.** Vitest 5's
  `vi.when(spy)` reads the spy's implementation and installs a wrapper that answers its own rows and
  passes every other call through to it — to the library's dispatch, so the `calledWith` chain keeps
  deciding. Both orders printed the "replaced the dispatch" warning, and under
  `setupAutoSpy({ preset: 'strict' })` it threw. An implementation installed right after
  `getMockImplementation()` handed out the current one is now treated as a wrapper; a `vi.when` over
  a `mockReturnValue` is still reported.
- **A `calledWith` after a `mockReturnValue` that was the spy's first touch since `vi.resetAllMocks()`
  is reported again.** The pending reset was applied after the replacement was recorded and erased it.
- **`perf` stops giving advice that fails under `@angular/build:unit-test` and Analog.** Under the
  builder the settings findings (`perf-transform`, `perf-workers`, `perf-isolation`,
  `perf-environment-engine`) name the runner config the run reads — `--runner-config` in `--command`,
  then the target's `runnerConfig` — instead of the first `vite(st).config.*` in the tree, say to add
  `"runnerConfig": "vitest-base.config.mts"` to the target when it names none, and say the setting is
  not available on `@angular/build` 20.x, which reads no runner config. `perf-vitest-doctor` no longer
  sends a builder workspace to `npx vitest doctor`, which fails there on every file with
  `describe is not defined`; it gives an A/B recipe through
  `ng run <project>:<target> --runner-config=<variant>` instead. `isolate` and `environment` the
  builder passes to Vitest itself no longer count as the user's choice, and the DOM-engine advice
  there becomes "install `happy-dom`": from 21 the builder picks it by itself. The barrel advice is
  off under the builder, and the confirmed-finding card names a spec's `spec-*.js` bundle after the
  spec and drops `chunk-*.js`, neither of which exists on disk. Under `@analogjs/vite-plugin-angular`
  2.7.5 and older with an inline-styled component, `perf-transform` is a warning not to turn
  `fsModuleCache` on: the warm run fails with
  `Cannot find module '/@id/__x00__virtual:angular:jit:style:inline;<hash>'`.

## [5.41.0] - 2026-09-27

### Changed

- **Every Angular-adapter message prints class names as the source spells them.** 5.40.1 took the
  esbuild `_` prefix and the Rollup `$1` suffix off in `toHaveDirectiveApplied` only; the rest still
  told the reader to edit `_ReportCardComponent`. The same cleanup now applies to `injectSpy`,
  `overrideComponentProvider`, `assertComponentDefIntact`, `enableAngularDiagnostics`' shadowed-provider
  report, `setInputs` / `renderShallow` input errors, `renderShallow({ keepTemplate: true })`,
  `createComponentStub` (and the stub's own class name), `provideMatDialogRef` / `injectMatDialogRef`,
  `hostElement` / `queryElement`, `trackInjections(...).get()` and the `createSpyFromClass(X)` label.
  `trackInjections(...).names()` still returns `Function.name` unchanged.
- **`toHaveDirectiveApplied` blames the selector when the host already has the directive in scope.**
  A `createDirectiveHost({ template, scope: [FlagDirective] })` whose template no longer matched the
  directive's selector failed with "Build the host with createDirectiveHost({ template, scope:
  [FlagDirective] })", the call the spec already made. When the host's compiled scope carries the
  directive, the failure now says its selector matches nothing the template renders and prints it
  (`'[appFlagX]'`; a `:not()` selector is left out). With a selector argument, a directive found only
  on other elements is reported as `it is on 1 element that selector does not match`.
  `/angular/matchers` is +421 B min+gzip (2241 → 2662 B, +18.8 %) and +2.4 kB to import
  (19972 → 22349 B): the scope lookup, the selector printer and the two messages.

### Fixed

- **The `signalStore()` `fillMissing` default recognises the ngrx base under a bundler's rename.** The
  base was matched by `name === 'SignalStore'`, which a `_SignalStore` or `SignalStore$1` missed; the
  name is now compared with the rename taken off. The `HttpTestingController` lookup behind
  `enableAngularDiagnostics({ pendingRequests })` compares the same way.

## [5.40.1] - 2026-09-27

### Changed

- **`toHaveDirectiveApplied` prints class names as the source spells them.** Under
  `@angular/build:unit-test` esbuild emits a decorated class as `_TestIdDirective`, and the failure told
  the reader to edit `_ReportRenameComponent`, a name no file contains. The leading `_` (and a Rollup
  `$1` suffix) now comes off, the way strict-mode messages already took it off a spied class.

### Fixed

- **`toHaveDirectiveApplied` finds a structural directive.** `*dir` and `<ng-template dir>` put the
  directive on the comment Angular leaves in place of the template, and the search read elements only,
  so a directive that rendered its view failed the matcher, whose hint then advised the
  `createDirectiveHost({ template, scope })` the spec already used. The search now takes template
  anchors in; `.not` reports them as `1 template anchor`, and a selector naming the rendered element
  fails with a message that says to drop it. `/angular/matchers` is +226 B min+gzip (2015 → 2241 B,
  +11.2 %) and +1.0 kB to import (18929 → 19972 B): the anchor search, its two messages and the
  class-name cleanup.

## [5.40.0] - 2026-09-27

### Added

- **`stubAnimationFrame` gets `flushAll(timestamp?)`**, which runs frames until none is pending,
  including those requested from inside a frame. Code whose callbacks chain through several frames
  needed `while (frames.pending) frames.flush()` in the spec. It throws after 1000 rounds, which only a
  loop that never stops requesting reaches.
  `/dom-stubs` is +323 B min+gzip (8877 → 9200 B, +3.6 %) and +1.7 kB to import (53818 → 55476 B):
  `flushAll`, the cancel forwarding, and the array-length snapshot in the `mockValueProp` it bundles.
- **`doctor` check `angular-build-splitting-deprecated`.** `@angular/build` 22.2.0 deprecates the
  unit-test `splitting` option ("No longer needed with Vitest 5"). A target that still sets it is
  reported: `info` for `true`, the default and a no-op, `warning` for `false`, which 22.2 still honours
  at the memory cost `angular-build-splitting-off` describes. The setup docs now say not to add the key.
- **`SubjectOf` is exported from `vitest-auto-spy/angular`**, so an Angular spec can type the variable
  that keeps what `returnSubject()` returned without a second import from the root entry. The
  observables docs show `void spy.x$.returnSubject();` for the case where nothing reads it, which
  `rxjs-x/no-floating-observables` accepts.

### Changed

- **A class built on an ngrx `signalStore()` gets `fillMissing: true` by default** in
  `createSpyFromClass` / `provideAutoSpy`. Its `withMethods` / `withProps` members live on the
  instance, so discovery saw only what the class body declared: a store with an empty body took the
  empty-prototype fallback and answered every member, while one method left in the body made every
  store member absent, and `returns: { toggle: … }` failed with "not a method". The base ngrx
  generates is recognised by name (`SignalStore`) and its own `ɵprov`. `fillMissing: false` turns it
  off.
- **`stubAnimationFrame`'s `cancelAnimationFrame` passes a handle it did not issue on to the
  `cancelAnimationFrame` it replaced.** Installed after a render, the stub received zoneless Angular's
  cancel for the native frame its scheduler had raced against a timer, dropped it, and left that frame
  pending: one leaked timer per test under a strict setup. Handles the stub issues now start at 2^30,
  above the ids jsdom and happy-dom hand out.
- The recipes and the `prefer-render-shallow` docs show a per-test `renderShallow` whose `beforeCreate`
  does the `injectSpy` reads and the test's own tuning, for a component that reads spies in its
  constructor.

### Fixed

- **`mockValueProp(array, 'length', n)` puts back the elements it truncated.** Shrinking `length`
  deletes every element past it, and the undo wrote only the number back, so a shared constant came
  back as an array of holes and every later test that read it failed. The truncated slots are copied
  before the patch and restored with the length; holes stay holes.

## [5.39.0] - 2026-09-26

### Changed

- **`toHaveDirectiveApplied` names the component under test in its failure.** On a fixture from
  `TestBed.createComponent(Card)` it said the directive was on no element of the fixture and advised
  `createDirectiveHost` — a host for a spec, not a fix for `Card`. It now says the directive is not on
  `Card`'s host element or in its template, and to list it in `Card`'s `hostDirectives` or `imports`
  (or, for a directive declared by an NgModule, that module in `Card`'s `imports`). A host built by
  `createDirectiveHost` or by Angular 22.2's `TestBed.createDirective` still gets the
  `createDirectiveHost` hint. `/angular/matchers` is +254 B min+gzip (1761 → 2015 B, +14.4 %) and
  +1.3 kB to import (17594 → 18929 B): the second message and the host check; `createDirectiveHost`
  itself is not pulled in — only its `Symbol.for` brand is shared.

## [5.38.0] - 2026-09-26

### Added

- **`doctor` notes `mock-reset-config-unread`.** A `no-redundant-mock-reset` entry whose options name
  a `configFile` and no flag beside it, where that file's default export is a call to anything but
  `defineConfig` / `defineProject` — a project factory such as `createProjectConfig({ alias })`, or
  `mergeConfig(base, …)`. The rule reads the file as text, so it never sees the flags that call sets:
  up to Vitest 4 it stays silent on every redundant reset, from Vitest 5 it assumes `clearMocks` on
  even where the factory turns it off, and nothing says so. The note names the callee and the fix —
  write the flags beside `configFile`, which win over the file. Only a literal `configFile` is read,
  resolved against the repository root. The rule itself still reports nothing about its config.

### Changed

- **The block `init` writes into `AGENTS.md` / `CLAUDE.md` / `GEMINI.md` follows the 5.35.0 split.**
  It called the package's `AGENTS.md` "the authoritative reference"; since 5.35.0 that file is a short
  map and the reference is `agent-docs/*.md`. The block now says what the skill stub already did: read
  the map whole, then only the topic files it names, and look a failure up with
  `grep -n -F '<error text>' node_modules/vitest-auto-spy/agent-docs/errors.md`. The rxjs line names
  the setup file "or a module / `.d.ts` it loads", since under `@angular/build:unit-test` 22.2 the
  import may sit in a shared module the setup file reaches and the types in a `.d.ts`. Both land in
  one change, so the block's `sha=` moves once: **`init --check` reports the root stubs as changed
  until `npx vitest-auto-spy init` runs again**, and that run rewrites only the block. The pointer in
  the glob-scoped rule files and the skill stub are unchanged. The hand-written snippets on the agents
  page and in the README say the same as the block.

### Fixed

- **`createSpyFromInstance` recognises happy-dom's `MediaQueryList` as a live DOM/BOM object.** What
  `matchMedia()` returns belongs to a class no global names, built on happy-dom's private
  `EventTarget`, so discovery ran unrestricted over it without the warning that asks for
  `onlyMethodsToSpyOn`. An event target built on the `EventTarget` the engine built `Node` on now
  counts too; a user class over the global `EventTarget`, or over a polyfill's, still does not.

### Docs

- **`no-redundant-mock-reset`: only the runner's flags count.** `AGENTS.md` §16, the README and the
  skill now say what the rule reference already did: `setupAutoSpy({ restoreMocks: true })` restores
  in an `afterEach`, after the test, and is not the runner's `restoreMocks`, so it is never a reason
  to pass the rule `{ restoreMocks: true }`. The README also names the factory / `mergeConfig` case,
  and the Russian rule page gains both paragraphs.
- **`TestBed.createDirective` on the Angular page.** The zoneless-waiting, `hostElement` and
  directive-host sections say that `stable`, `hostElement` and `toHaveDirectiveApplied` take Angular
  22.2's `DirectiveFixture`, and the `toHaveDirectiveApplied` section that the fixture's root element
  is searched too, so a `hostDirectives` entry of the component under test counts. `AGENTS.md` §13
  already said so; the site did not.
- **What `vitest-auto-spy/angular` re-exports from the core.** The Angular page, `AGENTS.md` §13, the
  skill and the README say it outright: the `Spy<T>` type (5.35.0), the `mock*Prop` helpers with
  `restoreMockedProps` / `countMockedProps`, the `expectEmission` family and `registerAutoSpyDefaults`
  / `clearAutoSpyDefaults` — and nothing else. `createSpyFromClass`, `createMock`, `createAutoMock`,
  `spyOnVoidMethod`, `spyOnOwnMethod`, `stubConstructor`, `asInstance` and the rest stay on
  `vitest-auto-spy`, so a spec that needs one keeps a second import line rather than folding it into
  the `/angular` one. The `/angular-http` pages no longer say every other subpath re-exports the core.
- **`toHaveDirectiveApplied` as the guard for a `hostDirectives` attribute.** `AGENTS.md` §13 and the
  Angular page (English and Russian) show the matcher asserting the host directive itself, with no
  selector, next to the attribute check that stays green when the entry is dropped and the attribute
  is also written statically — and that it exists only after `registerDirectiveMatchers()` from
  `vitest-auto-spy/angular/matchers` runs in the setup file.
- **The `createSpyFromInstance` refusal of a non-configurable, non-enumerable member** (`AGENTS.md`
  §17) says that members the same call replaced before it stay spied until `restoreSpiedInstance` or
  the `setupAutoSpy()` sweep puts them back.

## [5.37.0] - 2026-09-26

### Added

- **`stable()` takes Angular 22.2's `TestBed.createDirective` fixture.** It only ever awaited
  `whenStable()`, but was typed on `ComponentFixture`, so `await stable(TestBed.createDirective(Dir,
  { tagName }))` failed with `TS2345` and specs fell back to `detectChanges()`, which flushes no
  effects. It now accepts any fixture with `whenStable()`; nothing in the signature names
  `DirectiveFixture`, so Angular 20 and 21 compile as before.

### Fixed

- **`toHaveDirectiveApplied` finds a directive on the element a fixture is rooted at.** It searched
  with `queryAll`, which never returns the root, so on a `TestBed.createDirective` fixture — rooted at
  the element that carries the directive — it failed with `it is not on any element of this fixture`
  and advised `createDirectiveHost`. The root is searched too; on a `ComponentFixture` that also counts
  a `hostDirectives` entry of the component under test.
- **`vitest-auto-spy/eslint-plugin` is assignable to ESLint's own `Plugin` and flat-config types.**
  `plugins: { 'vitest-auto-spy': autoSpy }` in a typed `eslint.config.ts`, or in
  `new Linter().verify(code, [...])`, failed with `TS2322` / `TS2769`: `configs.*.plugins` was
  `Record<string, unknown>` and each rule's `create` was typed on the library's own context. The
  configs now name the plugin type, and a published rule is typed the way ESLint calls it. The plugin
  still imports nothing from ESLint.
- **`strayListeners` no longer blames a spec file for jsdom's own wiring, and no longer strips it.**
  Under Vitest 5, assigning a window global in jsdom or happy-dom also writes it to the environment's
  real window, so the tracking wrapper sat where jsdom's internals call it too. The first
  `querySelectorAll`, `matches` or `getComputedStyle` on a document makes jsdom's selector engine
  register nine focus, keyboard and mouse listeners on the window, once; the file that happened to
  run it failed under `onStrayListeners: 'throw'` with `left 9 window/document listeners attached`,
  and the sweep took them off, which broke `:focus` and `:hover` matching for every later file in
  the worker. The same held under a VM pool (`vmThreads`, the Analog default) on any Vitest version.
  A registration whose first caller frame is inside `jsdom`, `happy-dom` or `@asamuzakjp/*` is now
  the environment's and is neither counted nor swept — which also covers the `resize` listener
  happy-dom's `matchMedia` adds per `change` listener. A `document.querySelectorAll('*')` warm-up
  placed before `setupAutoSpy()` to work around this can go.
- **Stray timer and listener reports quote the caller instead of `__VITEST_HELPER__`.** When every
  frame of a registration was inside dependencies, the first one shown was the `vi.defineHelper`
  wrapper around the tracker. It is now skipped like the library's own frames.

### Docs

- **`no-redundant-mock-reset` says what it cannot read.** A runner config assembled by a factory or
  a `mergeConfig` from another module sets `clearMocks` in a file the rule never opens; the docs now
  say to write the flag beside `configFile`. The Vitest 5 default for a config that leaves it out
  arrived in 5.35.0.

## [5.36.0] - 2026-09-26

**Why upgrade.** Eleven entries that crashed on import under `bun:test` load now, and every spec
file and every test pays less: root plus `/setup` imports 1.8 ms faster under Vitest 5, an Angular
spec parses the core once instead of twice, `setupAutoSpy()` costs a third less per test (strict
more than half), and a called method retains a third less.

### Added

- **`setupAutoSpy()` says when its setup module ran once per worker instead of once per spec file.**
  A setup file whose `setupAutoSpy()` call sits in a module the runner caches — `@angular/build:unit-test`
  before 22.2.0 under `--coverage` is the known case — gave hooks to the first file of each worker only,
  and the rest failed somewhere unrelated (`the timers APIs are not mocked`, a leaked global). The first
  test of a file the call did not register for now prints one line per worker to stderr, naming both
  files and the three ways out.

### Fixed

- **bun:** every Vitest-side entry now loads on Bun after `vitest-auto-spy/bun`. `vitest-auto-spy`,
  `/angular`, `/angular/doubles`, `/setup`, `/console`, `/dom-stubs`, `/jasmine`, `/nestjs`, `/react`,
  `/vue` and `/svelte` crashed on import with `TypeError: Attempted to assign to readonly property`,
  because the Vitest adapter built its `clearAllMocks` sentinel at module scope with Bun's read-only
  `vi.fn()`. The sentinel is now built with the adapter's first spy; on Vitest, `vi.clearAllMocks()`,
  `clearMocks: true` and `mockReset: true` sweep exactly as before. `createNestUnit` and the
  `/console` spies work on `bun:test`, as the docs already promised.
- **`unconfiguredReads` no longer loses or misplaces a read under `test.concurrent`.** Every test
  used to open the one read window by clearing it, so a second concurrent test erased what the first
  had read and the report said nothing; a stream one test subscribed to and the other fed later was
  reported as never fed. Each concurrent test now keeps its own window. A read made while only one
  test was in flight is charged to it; a read made while several were is held until the last of them
  finishes, judged once, and the report names every test that may have made it — a read does not say
  which test ran it. Sequential suites see the same reports as before.
- **`doctor`'s `helper-from-wrong-entry` no longer hands back a fix the install cannot follow.**
  Thirty-two helpers left `/angular` for three companions in 5.21.0, a minor, so a newer CLI read
  against an older install of the same major (`npx vitest-auto-spy@latest doctor` in a repository
  pinned at 5.20.x) reported a correct `/angular` import and told you to move it to an entry that
  install does not publish — following it turned working code into `ERR_PACKAGE_PATH_NOT_EXPORTED`.
  The check now reads the `exports` of the copy resolved from each file and names only entries it
  publishes; when none of them is, or the installed manifest cannot be read, it stays silent. True
  findings on older 5.x installs are kept.

### Size and memory

- **Importing the root entry and `/setup` no longer formats a stack trace.** Both carried a module-level
  `new Error().stack` probe to find the library's own directory for call-site reporting, and under
  Vitest the first formatted stack in a spec file is the expensive one. The probe now runs the first
  time a strict double or a constructor double actually reports a call site, and not at all in the
  files that never do; `/setup` loses a probe whose result the bundler had already thrown away. Root
  plus `/setup` per spec file under Vitest 5 (forks, isolated, median of 93 files over 31 interleaved
  runs): 8.6 → 6.8 ms (**−1.8 ms, −21 %**); root alone 5.4 → 4.0 ms. Call-site messages are unchanged.
- **An Angular spec parses the core once instead of twice.** `vitest-auto-spy/angular`,
  `vitest-auto-spy/react`, `vitest-auto-spy/vue` and `vitest-auto-spy/svelte` now load the core from
  the root entry instead of each bundling its own ~130 kB copy, and an Angular spec imports the root
  and `/angular` both. Measured cold, a fresh Node process per sample with the peers loaded first
  (41 interleaved pairs, median): root + `/angular` **7.28 → 5.83 ms**, root + `/angular` + `/setup`
  9.88 → 8.51 ms, root + `/react` 6.72 → 4.92 ms; the root on its own is unchanged (4.94 → 5.00 ms,
  inside the noise). Under `@angular/build:unit-test`, whose default is `isolate: false`, that is
  paid once per worker; with `isolate: true` it is paid once per spec file.
- **What it costs, in size.** `/angular` loaded without the root is one module more and
  **+3.0 kB min+gzip** (30.6 → 33.6 kB) in a bundle, +0.7 ms to import, because it now brings the
  root with it; root + `/angular` together drop from 55.8 to 38.8 kB min+gzip (−30 %). `/react` and
  `/svelte` shrink to a 1.1 kB re-export of the root and `/vue` to 1.3 kB, with the same public
  exports as before; their module graph is the root's plus one module. The tarball goes from
  1 257 kB to 1 103 kB and `dist` loses 619 kB of JavaScript.
- **What the per-test savings cost, in size.** `/setup` is +1.7 kB min+gzip (25.7 → 27.4 kB) for the
  guard registry, the `aroundEach` net with its fallback, the definer marks behind `guardGlobals` and
  the once-per-worker notice. `/dom-stubs`, `/console`, `/jasmine` and `/nestjs` carry +0.2–0.4 kB
  each of the shared parts, and every Vitest-side entry +44–83 B for the `clearAllMocks` sentinel
  that is now built with the first spy so the entry loads on Bun.
- **What the root pays for both.** `vitest-auto-spy` is +1.1 kB min+gzip (26.7 → 27.8 kB): 0.74 kB
  is the 46 `ɵ` exports that let `/angular` and the framework entries drop their own copy of the
  core, and most of the rest is the seeded call-state arrays below (+1.3 kB minified before gzip,
  net of what left `fast-spy`), which buy back a third of every called method's memory.
- **A called method retains about a third less.** A spy's six call-state arrays used to start
  empty, and V8 reserves seventeen slots on the first `push` into an empty array — six times over
  for a method called once. They are now seeded with room for four calls and regrown to the old
  size on the fifth, so nothing ever holds more than before. `npm run bench:memory`, bytes per
  called method: 1 947 → 1 332 B at 10 methods, 1 905 → 1 290 B at 100 (default lazy arm); the
  eager and `createAutoMock` arms fall by the same 31–33 %. Creating a spy and calling it once is
  also ~15 % faster. `mockClear`, `mockReset` and the `clearAllMocks` sweep no longer allocate
  fresh arrays for a spy that is not called again. Arrays a spec read from `mock.*` are the ones
  every later call appends to, as before.

### Changed

- **`setupAutoSpy()` costs a third less per test, and `preset: 'strict'` more than half less.** Every
  per-test step now runs from one `beforeEach` and one `afterEach` instead of a hook per guard, and on
  Vitest 4.1+ the teardown net rides `aroundEach` rather than an `onTestFinished` per test, which made
  the runner capture a stack for every test. `guardGlobals` no longer enumerates `globalThis` after
  every test: while it is on, `Object.defineProperty`, `Object.defineProperties` and
  `Reflect.defineProperty` note which watched object a non-configurable definition reached, a test
  checks only those, and every object is still compared once per file. Measured on 5 000 empty tests,
  one worker, library share per test (total minus the runner's own ~8 µs): defaults 11.7 → 7.8 µs on
  node and 19.3 → 9.8 µs on happy-dom; strict 23.6 → 9.9 µs and 68.0 → 22.3 µs; `guardGlobals: 'warn'`
  on happy-dom 82.5 → 19.0 µs in total. The report still names the test that sealed a global; a
  definition that went around those three functions — a sloppy-mode `var`, a `defineProperty` a
  bundled module captured before the file started — is reported at the end of the file, naming the
  file. The teardown net keeps its per-test state by task, so `test.concurrent` is safe on both paths.
- **The root entry has internal `ɵ`-prefixed exports.** They are how `/angular` and the framework
  entries reach the shared core, they appear in no `.d.ts`, and they are not API: they can change in
  any release. A test that lists `Object.keys(await import('vitest-auto-spy'))` will see them.
- **The `CHANGELOG.md` inside the package carries 5.x only** — 427 kB instead of 683 kB, which takes
  the tarball down to 1 019 kB (−18.9 % with the change above). The full history stays in the
  repository, and the shipped file links to it.

### Documentation

- **The Cursor, Copilot and Windsurf rule snippets work again when copied.** Prettier had turned
  their frontmatter into a Markdown heading and escaped the globs on the README, the agents page and
  `llms-full.txt`, so a copied rule never loaded. They now match byte for byte what
  `npx vitest-auto-spy init` writes, and a spec keeps them that way.
- **`AGENTS.md` is a 30 kB map an agent can read whole.** It was 153 kB; ten more sections moved to
  `agent-docs/` (one file per section, same section numbers), under the 32 KB a Codex chain holds.
  The skill and the `init` skill stub now say to read the map, then only the topic file the task
  needs.
- **The README's first screen on npmjs.com is self-contained.** npm shows only the first ~65 000
  characters; install, the quick start and every "How to mock" recipe now come first, with a pointer
  to the docs site for the rest. Nothing was removed.
- **`NODE_COMPILE_CACHE` recipe** on the Performance page: root + `/setup` imports in 4.32 ms instead
  of 6.51 ms (−34 %) with a warm cache, what it takes in CI, and why a `v8` coverage job gets nothing.

## [5.35.0] - 2026-09-26

### Changed

- **`AGENTS.md` is read by section now, and carries a third of what it did.** At 538 kB it was more
  than most agents can hold, while the skill and the stub `init` writes told them to `cat` it whole.
  The core stays in `AGENTS.md` (153 kB) with a header that maps the sections — the five every spec
  needs, the rest by task or by stack. The five longest move verbatim to `agent-docs/` in the package
  (`setup.md`, `angular.md`, `eslint.md`, `errors.md`, `migration-jasmine.md`), each with a stub in
  the core under its old section number, so every `§N` reference still lands. The table padding a
  formatter adds, a third of the bytes, is gone; no word changed. The shipped skill and the skill
  stub point at the map and grep `agent-docs/errors.md` by the message. A stub written by an earlier
  `init` is reported as changed by `init --check` until `npx vitest-auto-spy init` is run again.

**Why upgrade.** An Angular 22.2 project can move its `@angular/build:unit-test` runner to Vitest 5
with no npm `overrides`, and the docs now say how and what it buys: on a zoneless 700-spec,
11,491-test suite built on this library, `ng test --coverage` drops from 16.50 s to 8.91 s with v8
(**−46 %, 1.85×**) and from 37.07 s to 23.92 s with istanbul (**−35.5 %, 1.55×**). Next to it,
`doctor` names the Analog release that crashes on `@angular/build` 22.2 before a spec loads.

### Added

- **`vitest-auto-spy/angular` exports the `Spy<T>` type**, the type `injectSpy` returns, so
  `import { type Spy, injectSpy, provideAutoSpy } from 'vitest-auto-spy/angular'` compiles; on 5.34.0
  it failed with `TS2459: Module '"vitest-auto-spy/angular"' declares 'Spy' locally, but it is not
  exported`, and the Angular examples in these docs were written that way. It is the core `Spy<T>`,
  not a copy; the rest of the core stays on `vitest-auto-spy`. `doctor` no longer flags the import.

- **`doctor` reports `analog-behind-angular-build`.** `@angular/build` 22.2 no longer hands its
  compiler a `Map` as the source-file cache, and `@analogjs/vite-plugin-angular` before 2.7.5 calls
  `cache.has` on it, so the run dies at startup with `TypeError: cache.has is not a function`
  (`host.js:72`) before a spec loads. The check fires when the installed `@angular/build` is 22.2.0
  or newer and the installed `@analogjs/vite-plugin-angular` is older than 2.7.5, and the fix line
  says to upgrade both `@analogjs` packages to 2.7.5.

- **`doctor` reads the repository for Vitest 5.** Five new checks, all feature-detected from the
  installed Vitest major; Vitest 2 and 3 see no new output. `vitest-5-removed` — imports of the
  subpaths Vitest 5 dropped, `.sequential`, `--outputJson`/`--compare` and `benchmark.outputJson`/
  `benchmark.compare`: errors on 5, upgrade notes on 4; plus `poolOptions`, a warning from Vitest 4
  on, since the run silently drops every option in it. `vitest-5-deprecated` — the renamed
  programmatic calls. `vitest-5-clear-mocks` — the new `clearMocks` default, both ways.
  `vitest-5-available` — on Vitest 4, what 5 buys (on a 700-spec Angular 22.2 suite with coverage,
  16.50 s → 8.91 s with v8, 37.07 s → 23.92 s with istanbul; level without coverage) or what blocks
  it. `fs-module-cache-not-persisted` — the module cache on, and CI never keeping it.

- **`perf` reads what Vitest 5 reports.** Everything below is Vitest 5 only and feature-detected: a
  report from an older Vitest prints exactly what it printed before. The report format is version 4.
  - The run records the configuration Vitest resolved — `isolate`, `pool`, `maxWorkers`,
    `environment`, `fsModuleCache`, `coverage` — and which options you set yourself; the advice reads
    those instead of the config text, so a builder or command-line setting counts, and an option set
    explicitly is never advised against.
  - `transform` is per file: the time a file's collection and setup waited for Vite
    (`collectFetchDuration` + `setupFetchDuration`), taken out of `import` and `setup` as Vitest 5's
    own summary does. The new `perf-transform` finding fires when that wait is 30 % or more of the CPU
    time with the module cache off, and advises `fsModuleCache: true`, kept in the CI cache.
  - The new `perf-long-pole` finding lays the run out lane by lane (`concurrencyId`) and names the file
    still running alone after every other lane went idle, when that tail is at least 2 s and 30 % of
    the span; the header gains a lanes line.
  - `perf-isolation` prints the workers spawned and their summed start-up, with an "at least"
    wall-clock saving by Vitest 5's own estimate; `perf-workers` counts the lanes the run used rather
    than the machine's cores; under `isolate: false`, `perf-heap` lists what each file added to its
    lane's heap instead of the running total.
  - Environment time is counted once per lane and value, so two lanes that report the same time are
    no longer merged. `workerId` is not used: Vitest 5 gives every file a new one, even in a reused
    worker.
  - A finding about a switch adds `perf-vitest-doctor`, pointing at `npx vitest doctor` — Vitest's
    own A/B runner — to confirm it before keeping it.
  - A bare run passes `--experimental.diagnostics=false`, so Vitest's own after-run hints do not repeat
    `perf`'s.
  - `--format json` adds `run.vitest`, `run.config`, `run.startup` and `run.lanes`, and `transform` in
    `slowestFiles[].phases`; `--format markdown` names the Vitest version, prints the lanes line and
    adds a `Transform` column.
  - `vitest-auto-spy/perf-reporter` grows from 1.07 kB to 1.74 kB min+gzip (+0.67 kB): the
    resolved config, the per-file lane and fetch times, and the partial report below. It loads once,
    in the Vitest main process, and only on a run `perf` measures or a config that names it; no
    worker and no spec imports it.

- **A killed run still leaves a `perf` report.** The reporter rewrites the report as files finish, at
  most every two seconds, marked `partial: true`, so a run CI killed or timed out is not lost. `perf`
  prints what the finished files measured under a warning that the run did not finish, and the gate
  refuses to judge it, as it refuses a red run. Any Vitest version.

### Changed

- **The code-splitting fix no longer recommends a deprecated option.** For `@angular/build` in
  `[22.1.5, 22.1.7)`, `angular-build-splitting-off` and the `angularBuildHint` notice used to say to
  set `"splitting": true` on the unit-test target. Splitting is on by default from 22.1.7 and 22.2
  deprecates the option, so the fix now says to upgrade to 22.1.7 or newer and remove any
  `"splitting": false`.

- **`no-redundant-mock-reset` knows the Vitest 5 default.** A runner config found without `clearMocks`
  now counts it as on when the installed Vitest (the nearest `node_modules/vitest`) is 5 or newer, and
  the message says "`clearMocks` (on by default from Vitest 5)". On Vitest 4 and older nothing
  changes; inline rule options are not defaulted, and with no config found the rule stays silent.

- **A measured `perf` run on Vitest 4.1 and newer collects the ten slowest imports of each file** when
  the config sets no `experimental.importDurations.limit`, so the gate's card lists them with no
  config change. An older Vitest leaves the section out, as before.

- **`perf` no longer takes a lone `vitest.workspace.*` as a root config on Vitest 4 and newer**,
  which stopped reading it; on Vitest 2 and 3 it (and `vitest.projects.*`, in every extension those
  versions accept) still counts.

### Fixed

- **`module-mock-leak` and `perf-isolation` read the `isolate` the Angular builder actually uses.**
  Both assumed `@angular/build:unit-test` overwrites a runner config's `test.isolate`; it merges the
  runner config over its own `isolate: false` default, and only the target's `isolate` option beats it
  (from 22.1; in 22.0 only `isolate: true` does), checked with `ng test` on 20.3, 21.2, 22.1 and 22.2.
  They now read the runner config the target names, `runnerConfig: true` included, so a workspace
  that sets `test.isolate: true` there no longer gets a leak warning for an environment it does not
  share. On `@angular/build` 20.x, which keeps Vitest's per-file isolation, neither assumes sharing.

- **The `doctor` coverage checks find the runner config Angular generates.** On Angular 22.2,
  `ng generate config vitest` writes `vitest-base.config.mts`, and the unit-test target may point at
  it with `runnerConfig: true`; the checks looked for neither, so its coverage settings were never
  read. Both are found now.

- **`createSpyFromInstance` no longer warns about a class of your own that extends a built-in and
  has an `addEventListener`.** The live DOM/BOM check counted any level of the prototype chain whose
  constructor is a global, so `class Registry extends Map { addEventListener … }` was reported as a
  live host object. The global level now has to sit below `EventTarget`, as `Window`,
  `XMLHttpRequest` and `AbortSignal` do.

- **The refusal of a non-configurable, non-enumerable member names the repair the docs name.** It now
  says that `mockValueProp(target, 'X', vi.fn())` spies that one member, as the troubleshooting table
  in `AGENTS.md` already did; the advice after it could only point at a `{ ...object }` copy, which
  drops a non-enumerable member.

### Docs

- `AGENTS.md` §2: the live DOM node paragraph read "reports this itself — a class of your own that
  extends `EventTarget` does not count, before patching anything"; the aside now sits with the list
  of event targets it qualifies.
- The skill's troubleshooting table has a row for the live DOM/BOM warning.
- `DECISIONS.md`: the `prefer-render-shallow` note still called the template-read scan "deliberately
  not an AST pass"; it has been one since 5.34.0.
- Angular 22.2 builder notes, each bounded by version so older builders keep their advice: from
  `@angular/build` 22.2.0 setup files run per spec file under `--coverage` too, so setup hooks no
  longer reach only the first file of a worker; the test program is the specs, the setup files and
  the `.d.ts` files, so `import 'vitest-auto-spy/rxjs'` belongs in one of those rather than a plain
  `.ts` listed only in `include`; Analog needs 2.7.5 next to it; and an Angular project runs Vitest 5
  with no npm `overrides`.
- **What Vitest 5 is worth on the Angular 22.2 builder, measured.** README, `AGENTS.md` §10, the
  skill and the Performance page state it: `vitest` and every `@vitest/coverage-*` bumped to 5
  together, `@angular/build` 22.2.0 or newer, `@analogjs/*` 2.7.5 or newer, no `overrides`. On a
  zoneless 700-spec, 11,491-test suite using vitest-auto-spy 5.34.0 from npm, builder defaults,
  `ng test --coverage`, Apple M4 Max, Node v24.19.0, median of five interleaved runs, Vitest 4.1.11
  → 5.0.2 takes v8 from 16.50 s to 8.91 s (−46 %, 1.85×) and istanbul from 37.07 s to 23.92 s
  (−35.5 %, 1.55×). With coverage off the two take the same time — the gain is coverage processing —
  so it grows with the suite: −15.5 % (v8) and −17.7 % (istanbul) at 150 specs. Peak memory does not
  change. The peer ranges still start at Vitest 2.1 and Angular 20; this is an incentive, not a
  requirement. `bench-angular-builder/` (`npm run bench:angular-builder`) reproduces it, and the raw
  runs behind these numbers ship in `bench-angular-builder/results/`.

## [5.34.0] - 2026-09-26

### Fixed

- **`createSpyFromInstance` no longer warns about a class of your own that extends `EventTarget`.**
  The live DOM/BOM check matched any `instanceof EventTarget`, so a plain emitter class — or a bare
  `new EventTarget()` — was reported as a live host object. It now counts a `Node`, the global
  `window`, or an object whose prototype chain reaches a constructor the realm exposes as a global
  other than `EventTarget` itself (`XMLHttpRequest`, `AbortSignal`, …). That also closes the opposite
  gap on happy-dom, whose `window`, XHR and `AbortSignal` were not `instanceof` the global
  `EventTarget` and were never reported. When the call passed a bare array or `methodsToSpyOn`, the
  warning now says those methods are spied in addition to discovery, not instead of it.

- **`createSpyFromInstance` explains a writable, non-configurable, non-enumerable member again.**
  Since `mockValueProp` accepts a writable non-configurable property (5.33.0), such a member got its
  spy and then failed with a bare `TypeError: Cannot redefine property` when the factory made it
  enumerable. It is now refused up front with this package's diagnostic, before anything is patched.
  A writable, non-configurable member that is already enumerable is spied in place.

- **`no-redundant-smoke-test` leaves alone an element found with `queryElement`.** `expect(minimap())` over a
  local `minimap = () => queryElement(fixture, 'app-minimap')` asserts which template branch rendered,
  as the `querySelector` form always did, but the helper was not recognised as a DOM query.

- **`prefer-spy-on-own-method` treats `hostElement(…)` and `queryElement(…)` as real elements**, so a
  bare void seed on one is suggested as `spyOnVoidMethod` like `fixture.nativeElement` already was.

- **`prefer-render-shallow` looks for template reads in code, not in the file's text.** One
  `textContent` in a comment, a `'debugElement'` string or the key of a hand-built object
  (`{ getAttribute: 'nope' }`) silenced the rule for every `TestBed.createComponent` in the file. It
  now counts identifiers and member names only, and skips members a spec declares (object-literal
  keys, fake-class fields and methods, interface members); destructuring and `el['textContent']`
  still count. Under `{ templates: 'never' }`, a `createDirectiveHost` in a comment no longer exempts
  the file either. **A file that was quiet only because of such a mention now gets its warning** —
  none did in the consumer suite this was measured on.

### Docs

- The `prefer-render-shallow` word list in the rule docs now includes `hostElement` and
  `queryElement`, which 5.33.0 added to the rule.
- `stubElementRect` / `stubAnimationFrame`: a `vi.resetAllMocks()` or `mockReset()` mid-test keeps
  the stubbed behaviour on both spy engines; Bun's `mockReset()` drops it.

## [5.33.0] - 2026-09-26

### Added

- **`stubElementRect` hands back the installed `getBoundingClientRect` spy alongside the restore.**
  The return value stays callable — `stubElementRect(el)()` still restores the element's own method —
  and now also carries `.getBoundingClientRect`, for a spec that must assert the measurement happened
  rather than only shape the box it reports.

- **`createSpyFromInstance` warns before it patches a live DOM/BOM object without `onlyMethodsToSpyOn`.**
  Full discovery on a live `Node` (or another `EventTarget`) reaches the engine's own prototype chain,
  not just the class's, and can spy a Symbol-keyed internal the engine calls on its own — happy-dom's
  `Node.prototype[Symbol(clearCache)]`, called from `removeChild`, is one. Under a strict double the
  node could then no longer be removed from `document.body`, from inside `removeChild` rather than the
  spec, and the leak cascaded into later tests. The report goes through the same
  `reportMisconfiguration` channel as every other misconfiguration (`warn` by default, `throw` under
  `setMisconfigurationReaction('throw')`), and names `onlyMethodsToSpyOn`, `mockValueProp` and
  `spyOnVoidMethod` as the way to keep the rest of the node real.

- **`stubAnimationFrame` takes an `onError` callback.** Called with whatever a frame's callback threw,
  instead of letting it propagate out of `requestAnimationFrame` (in `'immediate'` mode) or stop the
  rest of a `flush()`. Rethrow from inside it to keep the default behaviour for an error the callback
  did not expect — for a component whose zoneless effect re-enters the scheduler on a synchronous
  frame, tolerating that one message without giving up on every other throw.

### Fixed

- **`prefer-render-shallow` no longer misses a file that reads the template through `hostElement`/
  `queryElement`.** Its own `TEMPLATE_READS` list matched `nativeElement`, `querySelector` and the
  rest of the raw DOM idioms it replaces, but not the helper names themselves — so a spec migrated
  from `fixture.nativeElement` to `hostElement(fixture)` lost the very read that had kept the rule
  quiet, and `TestBed.createComponent` was reported as unnecessary on a file that still measures a
  real element.

- **`mockValueProp` no longer throws on a writable, non-configurable property.** It always forced
  `configurable: true`, so `Array.prototype.length` — `{ writable: true, configurable: false }` —
  threw `Cannot redefine property` on every array-length write, even though the runtime allows
  changing the value of a writable-but-non-configurable data property outright. It now keeps
  `configurable: false` when the property already demands it, and only forces `true` when the
  property is new or already configurable. The undo restores the number, not elements a shrink
  already deleted — the array setter's own behaviour, unrelated to this package.

## [5.32.2] - 2026-09-25

### Fixed

- **`no-hand-assigned-global` points a hand-assigned `Worker` at `stubWorker`.** `globalThis.Worker = …`
  got the generic `handAssignedGlobal` message and the `stubConstructor` suggestion; it now gets its own
  message naming `stubWorker({ respond })` from `/dom-stubs`, the way the storages name `stubWebStorage()`.

### Docs

- **The introduction no longer says the spy is powered by the runner's mock primitive.** Since 4.1 the
  default engine is the library's own mock function; the introduction page and its Russian counterpart
  now say so and name `setSpyEngine('runner')` as the way back to `vi.fn()`.

## [5.32.1] - 2026-09-25

### Fixed

- **`hostElement` and `queryElement` name the cause when handed the `null` of a query that matched
  nothing.** Angular types `debugElement.query()` as `DebugElement`, but it returns `null` on a miss,
  so `hostElement(fixture.debugElement.query(By.directive(Missing)))` type-checked and then died on
  `Cannot read properties of null (reading 'nativeElement')`. Both helpers now throw their own
  error, which asks whether a `debugElement.query()` matched nothing. Every message the two throw
  now starts with `[vitest-auto-spy]` and ends with a `Docs:` link, like the rest of the package.
  On `/angular` and `/bun-angular`.
- **`init` no longer passes over an old copy of the shipped skill.** A
  `.claude/skills/vitest-auto-spy/SKILL.md` without the managed markers was left alone as
  hand-written, and `init --check` said "Up to date" — even when it was a verbatim copy of the
  package's skill from dozens of versions back. A file there whose frontmatter says
  `name: vitest-auto-spy` is now listed as `stale`: `init` still does not overwrite it, but warns to
  delete it and re-run `init`, which writes the managed pointer in its place, and `init --check`
  exits 1 on it.
- **ESLint fixes import helpers from the adapter entry the spec already uses.** A fix or suggestion
  that adds `mockValueProp`, `mockReadonlyPropGetter`, `asSpy`, `createMock` or `settleDynamicImport`
  (`no-hand-assigned-global`, `no-object-define-property`, `no-reflect-member-access` and the other
  rules that write them) always imported from the root, which in a `/bun`, `/bun-angular`, `/node`
  or `/rstest` spec registered Vitest's adapter next to the runner's own. The import now joins the
  adapter entry the file already imports, and falls back to the root only when it imports none.

### Docs

- **Reading text and asserting absence next to `queryElement`.** README, AGENTS.md, the skill and
  the Angular page now show `queryElement(fixture, '.title').textContent.trim()` for an element that
  must be there and `expect(host.querySelector('.x')).toBeNull()` for one that must not, and say why
  `host.querySelector('.title')?.textContent.trim()` is the wrong reading: a miss is `undefined`, which
  `toBeFalsy()` or `not.toContain()` accepts.
- **The API page lists what 5.32.0 exported.** A row for `stubAnimationFrame` / `stubElementRect`,
  and the public types `AutoMocked<T>`, `ElementConstructor<E>`, `NativeElementHolder`,
  `DialogDataOf<T, Token>`, `AnimationFrameStub`, `AnimationFrameStubOptions` and
  `AnimationFrameMode`.
- **The docs site covers `autoMocked<T>()` and `AutoMocked<T>`.** The auto-mock page shows a double
  passed as an argument and declared `let logger: AutoMocked<Logger>`; the README rows give the
  `config` argument and name the type.
- **The Angular page carries the two dialog typing traps AGENTS.md already had.** Naming the type
  argument of `provideMatDialogData` is what passes `no-unsafe-argument`, and the ref type goes in
  the type argument of `injectMatDialogRef`, not in an instantiation expression.
- **`no-hand-assigned-global` says where its fix imports `mockValueProp` from.** The adapter entry
  the file already imports, or `vitest-auto-spy` when it imports none, when the file has no
  `mockValueProp` in scope; one imported from another entry is used as it is.

## [5.32.0] - 2026-09-25

### Added

- **`hostElement(fixture)` and `queryElement(fixture, selector, Type?)` hand back a typed element.**
  Angular types `nativeElement` as `any`, so under `@typescript-eslint/strict-type-checked` with
  `consistent-type-assertions: 'never'` a spec had no cast-free way to its own DOM: every read was a
  `no-unsafe-*` report and `as HTMLElement` was forbidden. Both helpers take a `ComponentFixture` or
  a `DebugElement` (`queryElement` also an element found earlier), check the result with
  `instanceof` against the type given — `HTMLElement` by default — and return it as that type. A
  selector that matches nothing throws at the query, naming the selector and the host, and a match
  of another type throws naming what it found. On `/angular` and `/bun-angular`.
- **`AutoMocked<T>` names what `autoMocked<T>()` returns.** A double assigned in `beforeEach` (which
  `vitest/require-hook` asks for) had to be declared `let deps: Deps & Spy<Deps>`; it is now
  `let deps: AutoMocked<Deps>`, exported from the root entry.
- **`stubAnimationFrame({ mode })` on `/dom-stubs` — frames the spec decides the timing of.**
  `'immediate'` (the default) runs the callback before `requestAnimationFrame` returns; `'queued'`
  holds it until `flush(timestamp?)`, which runs everything requested so far as one frame. A frame
  requested from inside a running one waits for the next `flush()`, so an animation loop advances one
  step at a time instead of recursing. `cancelAnimationFrame` is stubbed beside it, both are spies on
  the handle, `pending` counts what has not run, and `restore()` puts the globals back early —
  otherwise `restoreMockedProps()` does, like every other stub on the entry.
- **`stubElementRect(element, rect)` on `/dom-stubs` — a `getBoundingClientRect()` that reports a
  box.** Takes a partial `DOMRectInit`, fills the rest with `0` and returns a real `DOMRect` per
  call, so `top` / `right` / `bottom` / `left` are derived and a `({ height: 40 })` literal no longer
  passes for a rect. Returns the undo; `restoreMockedProps()` runs it otherwise.
- **`no-hand-assigned-global` reports a write into an imported object, with a fix.**
  `environment.production = true` in a spec leaks like a global does: the module is cached for the
  worker, so under `isolate: false` the value answers later files. Any value is reported, not only a
  double, and `--fix` rewrites it to `mockValueProp(environment, 'production', true)` where the
  statement runs in a test or a `beforeEach`; in `beforeAll` or a `describe` body the report comes
  without a fix, because the sweep after the first test would take the patch off. A restore in a
  teardown hook keeps it silent, as it does for globals; locals, `this`, compound assignments and a
  namespace object itself are not reported.

### Changed

- **The stray-console report says when the output was written, and what a known line means.** A
  file-level report used to list four possible moments at once and then advise a spy in a
  `beforeEach`, which cannot absorb output written while the file is imported. It now names the
  phase — `while the file was being imported`, `in a beforeAll`, `after a test had ended` — gives
  the advice for that phase alone (import-time output: the module and the line to fix, and a note
  that the report lands on whichever file of the worker imports the module first), and tags each call
  when a report mixes phases. A line the library recognises gets a `Likely cause:` block read from
  the whole output, not the 200-character quote: `NG0912` names both classes and the selector, calls
  them two copies of one component and says to import it from one place; any other `NGxxxx` gets the
  link Angular printed. A quote cut at 200 characters keeps the first link the cut dropped.
  `strayConsole: { allow: [...] }` is offered, with the pattern, only for a line from `node_modules`.
  A nested `describe`'s `beforeAll` that runs after earlier tests is reported as a `beforeAll`, no
  longer as output after a test.
- **The report of a `mockReturnValue()` over a configured `calledWith()` names `resetAutoSpy`.**
  `mockReset()` on the method leaves the chain in the library's state, so resetting first and then
  answering one value for every call still tripped the report — and threw under `strict`. The message
  now says to drop the chain with `resetAutoSpy(spy)` first.
- **`prefer-create-spy-from-class` at `minRunnerFns: 1` points a data object at `createMock<T>`.** A
  literal with plain values and a single callback field (`{ index: 0, label, click: vi.fn() }`) is
  still reported, and the message now names `createMock<T>({ …, click: vi.fn() })`, which keeps the
  values, types the field against `T` and is exempt as a factory seed.
- **Strict mode's error names the call as it was made, the line that made it, and the one line to
  paste.** `Cart.checkout(1, 'now') was called; this strict double has nothing configured for it`,
  then `Called from src/app/cart.component.ts:41:12` when the calling code is on the stack, then
  `Configure it in the test:` with `cart.checkout.calledWith(1, 'now').mockReturnValue(…)` for those
  arguments or `mockReturnValue(…)` for any. The unconfigured-reads report gives each member its own
  advice with the real name — the getter advice for a getter, the stream advice for a stream — instead
  of one block with a `<name>` placeholder, and the strict survey prints paths relative to the root.
  Each links its own section of the strict-mode page.
- **The prototype, global and document guards name the test, and say what they did in one
  sentence.** Each report now leads with `"suite > test" (src/a.spec.ts)` — the file alone at the
  file-end check — and a path relative to the root. The prototype-pollution report names the key's
  kind (`(a number)`, `(an accessor)`) and says the key was taken off; the sealed-global report
  names the one helper that fits the descriptor it found — `mockValueProp`, `mockReadonlyPropGetter`
  or `mockAccessorsProp`; the document-pollution report drops the `isolate: false` essay and gives
  Angular's teardown advice only when Angular is there (`afterEach`, or `afterAll` outside any test,
  otherwise).
- **Factory misconfiguration warnings name the class and the method a typo meant.**
  `onlyMethodsToSpyOn names 'lod' (did you mean 'load'?), not a method of CartService`; a name with
  nothing close points at `instanceMethodsToSpyOn` instead. `returns` / `selfReturning` say whether
  the key is a typo, a method `onlyMethodsToSpyOn` left out, or one the constructor assigns;
  `gettersToSpyOn` naming a method, `passthrough` beside `strict`, a `createAutoMock` `returns` key
  the double holds back (`then`, `constructor`, a probe key) and a method called off its double after
  `vi.spyOn` each get one sentence of why and one fix.
- **"Cannot redefine property" explains the module-namespace case only when the target is one.** A
  frozen object, a plain object and a class instance each get their own way out — a copy to spy on,
  `createAutoMock<T>()`, or `createSpyFromClass` with the accessor named.
- **The `mock*Prop` reports name the helper, the object and the file.** Which patches an earlier file
  left in place (up to five, the rest counted), which one a sweep could not put back and why, and
  which call ran outside a per-test hook — `mockValueProp(document, 'cookie') in src/a.spec.ts ran
  outside a per-test hook` — each with the one fix for that case.
- **Angular messages give the near miss and link the section about them.** `expectRequest` names the
  verb or the query that was sent instead, and prints the `httpResource` / subscribe hint only when
  nothing was requested at all. An unanswered request is reported by URL with the test it leaked from
  (or the call that asked) and the exact line to answer it, and names `ignoreCancelled` only when a
  request was cancelled. `injectSpy` says what it got (`got a real PricingService`) and why, with the
  fix for that kind of token; `setInputs` suggests the input a typo meant and tells undefined, a pipe
  and an uncompiled class apart; `renderShallow({ keepTemplate: true })` names the NgModule that
  declares a refused pipe or directive and gives `keepModules`; the empty-NgModule report says which
  check found it; `collectRouterEvents().expect()` fails with the first difference and both
  sequences instead of a bare length or class mismatch. The location, route and dialog doubles say
  `an auto-spy` when that is what won, and every Angular message links its own section rather than
  the top of the adapter page.
- **ESLint rule messages name what they found, and link the rule's own section.** Every message
  names the class, token, member, property or call from your file, says in one sentence why it
  breaks, and gives one repair — at most about 340 characters, down from a median of about 650.
  `no-object-define-property` names the helper the descriptor asks for (`mockValueProp`,
  `mockReadonlyPropGetter`, `mockAccessorsProp` or `stubConstructor`) instead of the whole family,
  and `no-hand-assigned-global` names `stubConstructor` for a constructor global such as
  `WebSocket`. Each rule's `meta.docs.url` is now its section of the rules page
  (`/utilities/eslint-rules#<rule-name>`), and every message ends in `Docs: <that link>` instead of a
  link to a shared README recipe; the reasoning the messages left out moved into those sections.
- **CLI findings end in a `Docs:` link, and invalid input stops with exit 2.** Every `doctor`,
  `perf` and `codemod` finding in the text output ends in a link to its own section; `perf` errors
  link the CLI page instead of the performance page and tell a missing, unparsable and wrong-version
  `--json` report apart; a `--command` that wrote no report says whether the run failed or the
  reporter is not attached; the bare-run refusal leads with the command for the target it found; and
  findings carry line numbers, config file names and this machine's core count. A typo in a command,
  a flag, `--only` or `--ignore` gets a `Did you mean`. For invalid input only, what used to be
  ignored now stops with exit 2 and `Nothing ran.`: an unknown `--min-severity` value, a number flag
  given a word or a negative number, a value flag with nothing after it (`--cwd --check`), and an
  unknown check id in `--ignore`. Valid runs keep their exit codes.

- **The stray-console report of a test names the spy that absorbs each method.** `wrote to
  console.error 1 time` rather than `wrote to the console 1 time(s)`, then
  `installConsoleSpies() in a beforeEach, then assert consoleErrorSpy`; a method with no entry spy
  (`table`, `dir`) gets `vi.spyOn(console, 'table').mockImplementation(() => undefined)`, and a
  `vi.spyOn(console, …)` with no implementation is named as what let the line through. The note about
  importing `/console` is printed only where the advice names `installConsoleSpies()`.
- **Stray-timer and stray-listener reports name the file first, the test behind each entry, and one
  fix.** `a.spec.ts left 1 timer pending when it ended:` then
  `setTimeout 5000 ms, scheduled in "cart > leaves a timer" at a.spec.ts:11:32` — or
  `while the file was imported`, `outside any test` — and a timer from another file says which.
  `StrayTimer` and `StrayListener` gain optional `test` (`suite > test`) and
  `outsideTest: 'import' | 'hook'`. Recording the test costs nothing measurable (p50 per
  `setTimeout` + `clearTimeout` pair 3.99–4.06 µs before, 3.99–4.01 µs after, coverage on). The
  `detectAsyncLeaks` warning prints the same report for the first three timers, closed by one
  sentence saying they are missing from Vitest's "Async Leaks" list, and no longer suggests
  `onStrayTimers` to silence it. `countStrayTimers()` / `countStrayListeners()` before tracking say
  which option turns it on.
- **Several file-end reports failing together read as one numbered block each.**
  `2 file-end checks failed when a.spec.ts ended:`, then `1.`, `2.` with each report's lines indented
  under its number and its `Docs:` line kept.
- **The swallowed-strict report quotes each call.** `"cart > swallows a strict call" made 1 call a
  strict double had nothing configured for, and the throw never reached the test:` then
  `CartService.load(42, 'eu') at a.spec.ts:8:16` and what swallowed it — the code under test's
  `catch`, or an RxJS subscriber with no error callback — then one fix and a link to its section of
  the strict-mode page. It used to print the headline, two library frames and three guessed causes.
- **Reports of what an earlier file or test left behind name who.** The prototype-key report names
  the previous spec file of the worker; the stray-rejection report names the test in its first line
  (`1 promise rejection went unhandled in "a > t"`), or ends each line with the test it surfaced in;
  the abandoned-emission-wait report names the test that never awaited; the skipped-teardown net
  names the test and says an `afterEach` the spec registered threw; the `test.concurrent` notice
  names the test. The duplicate-copy report carries the `[vitest-auto-spy]` prefix and links its
  section.
- **Emission helper failures open with the call that failed and name one fix.**
  `expectEmission(saved$): no value within 1000 ms (0 received). Nothing triggered the stream — …`;
  the fake-clock advice (`{ advance: () => vi.advanceTimersByTime(ms) }`) is added only when timers
  are fake and callbacks wait on them; `expectNoEmission` tells a replayed value (`{ skip: 1 }`) from
  one the test pushed; a stream that completed empty says the value was most likely emitted before
  the wait subscribed; `expectError` on a stream that completed points at `throwWith` /
  `rejectWith`. Each links the failure-messages section.
- **A fetch `blockNetwork` refused names the test, the method and the URL, and the line that answers
  it.** `fetch is stubbed in unit tests — GET https://… The test "icons > loads the sprite" requested
  it, … Answer it in this test: vi.spyOn(globalThis, 'fetch').mockResolvedValue(stubResponse({ body:
  … })).` A blocked `XMLHttpRequest` says the same on `statusText`. `BLOCKED_FETCH_MESSAGE` and
  `BLOCKED_XHR_MESSAGE` keep their values; `stubResponse` errors end with the fix.
- **Waits that time out read the fake clock.** `flushEventLoopUntil`, `stable()` and
  `settleResource()` say how many callbacks wait on the fake clock and to advance it
  (`await advanceTimers(ms)`) when that is the case, and otherwise give the one cause that is left —
  a dynamic `import()` for `flushEventLoopUntil`, an unflushed request for the Angular waits —
  instead of three causes in a row. The frozen-clock and hook-budget hints are one diagnosis and one
  action; the `setImmediate` / HTTP 404 sentence is printed only when `setImmediate` callbacks are
  queued. `installPerTest` names the moment its reader was called too early or too late.
- **`No mock adapter registered` names the runner it detected and the one import to add**, and
  links that runner's installation section: `a spy was built before 'vitest-auto-spy/node' was
  imported. This is node:test — import the factories from 'vitest-auto-spy/node', …`. The rxjs
  message says `'vitest-auto-spy/rxjs' was not imported in this run` and where to add it.
- **`assertMocked` names the export that stayed real and only the cause that fits the run** —
  `isolate: false` with the module already loaded by an earlier file, or the code under test
  reaching the module through another path.
- **A `mustBeCalledWith` miss points at the first argument that differs.**
  `getName is set up with mustBeCalledWith, and this call matches none of its configs — argument 2:
  expected 'eu', got 'us'.`, or `expected 2 argument(s), got 1`; on a strict double the line names
  the class (`UserService.getName`). Several configs keep the full `Wanted` list.
- **A late `nextWithValues()` on an observable property goes through the misconfiguration grade.**
  It names the member — `Feed.items$` on a strict double, `items$` otherwise — and is printed as a
  library warning (`console.warn`, once per property) instead of straight to stderr, and throws at
  every such call under `setupAutoSpy({ misconfiguration: 'throw' })`.
- **Stubs and doubles tell their cases apart.** An observer stub's `.last` says whether the code under
  test has not constructed one yet or a restore took the stub off after an earlier test; the observer
  spy's `getValueAt(i)` counts what arrived and says whether the stream completed, and
  `onComplete()` on an errored stream quotes the error; `captureArg` says whether it was never
  compared or its `where` filter rejected every argument; a `mockConstructor` double called without
  `new` quotes the call site; `mockReturnValue` on a construction names `mockImplementation` with a
  class; `explainSpy` and `adoptMock` say what they were given (a plain `vi.fn()`, a real function,
  `null`); `registerDomGlobals` says whether no DOM package is installed or one failed to start.
- **The jasmine compat layer echoes the call it refused or ignored.** `'providedMethodNames' is
  deprecated: write methodsToSpyOn: ['load', 'save'] instead.`;
  `jasmine.DEFAULT_TIMEOUT_INTERVAL = 30000 has no runtime equivalent under Vitest` with the two
  config fields to set; `createSpyObj` with no method names says to list them; `mapContaining`,
  `setContaining` and `arrayWithExactContents` failures end with what is missing and what is extra.
  Every message links its own section of the migration page.
- **What the longer messages cost in bundle size, measured.** Every message now carries a diagnosis,
  the fix for its case and a link to its section. Min+gzip against 5.31.0: the root entry 23.25 kB →
  26.06 kB, `/setup` 22.35 kB → 25.69 kB, `/angular` 27.15 kB → 30.47 kB — the message text, the
  code that picks the case (the first differing argument of a `mustBeCalledWith`, the fake-clock
  state, a relative path, the test that scheduled a timer), and in `/angular` the new `hostElement` /
  `queryElement`, and in `/dom-stubs` (7.07 kB → 8.46 kB) `stubAnimationFrame` and
  `stubElementRect`. The entries built on the root core grow with it — `/node` +2.76 kB, `/bun` and
  `/rstest` +2.63 kB, `/react`, `/vue`, `/svelte` +2.81 kB, `/bun-angular` +3.19 kB, `/jasmine`
  +2.00 kB, `/nestjs` +1.69 kB. `/eslint-plugin` shrinks 53.56 kB → 41.64 kB, its messages having lost more
  than they gained, and `/signal-forms` 1.43 kB → 1.21 kB. The link catalogue is one export per
  link, each a plain string literal, so an entry carries only the links its own messages print —
  written as one object, or as templates on the base URL, the bundler kept all hundred of them in
  every entry that reported anything, which is what `/zone` (1.14 kB → 1.17 kB) and the small
  Angular entries had grown by. Unbundled, the catalogue is one shared chunk, so `/zone` loads three
  modules instead of one on a cold import.

### Fixed

- **Console output a file wrote while it was imported is no longer blamed on the next file.** Under
  `isolate: false`, when another file-end check threw first (`onStrayTimers: 'throw'`), Vitest skipped
  the stray-console `afterAll`, the output carried into the next file of the worker, and that file's
  report named it. The console report now runs in the same file-end sweep as the timer and listener
  reports and always names the file that wrote the output; if a file's end never ran at all (its own
  `afterAll` threw), the next file reports it under the file that wrote it and says so.
- **The stray-rejection tracker's own errors carry the `[vitest-auto-spy]` prefix and link their
  section.** `trackStrayRejections()` without zone.js and `countStrayRejections()` before tracking
  had no prefix and linked the top of the setup page; the second now says which option turns
  tracking on.
- **`provideMatDialogData<EditUserData>(MAT_DIALOG_DATA, …)` passes a strict lint.** The token
  parameter was `InjectionToken<T>`, so Material's `InjectionToken<any>` handed to it was a
  `@typescript-eslint/no-unsafe-argument` report on the very call the docs recommend, and the only
  way to silence it — dropping the type argument — left the data unchecked. With the type argument
  named the token is now taken as `InjectionToken<unknown>` and the data is still checked against
  `EditUserData`; a typed token of your own still checks the data with no type argument. The data
  type is exported as `DialogDataOf<T, Token>` from `/angular/doubles`.
- **`returns` takes an optional method written as a property that may be `undefined`.**
  `createAutoMock<MinimapMap>(undefined, { returns: { getMinZoom: 1 } })` was `TS2561` for
  `getMinZoom?: (() => number) | undefined` — Leaflet's spelling, and that of many third-party typings
  — because the explicit `undefined` survives `Required` and the key was not a method key. The value
  is still checked against the method's return type.
- **The codemod's scan-cap message no longer suggests a flag that does not exist.** It said to
  narrow `--paths`; it now says to pass the directories to migrate as arguments
  (`npx vitest-auto-spy codemod src/app`).

### Docs

- **The README's `setupAutoSpy` options table lists the listener and globals options.**
  `strayListeners`, `onStrayListeners` (with its `'throw'`), `restoreGlobals` and
  `restoreStorageSpies` were only in the setup page's table, so a reader of the README met
  `onStrayTimers: 'throw'` without its listener twin.
- **AGENTS.md and the skill cover four traps a strict spec lint surfaced.** A `void` stream
  (`output<void>()`, `Subject<void>`) calls its listener with `undefined`, so a bare
  `toHaveBeenCalledExactlyOnceWith()` never matches — assert the emission instead; `mockReset()` keeps
  `calledWith` chains and `resetAutoSpy` drops them; `injectMatDialogRef(MatDialogRef<C, R>)` as an
  instantiation expression is read off Material's `any` prototype, so the ref type goes in the type
  argument; and `AutoMocked<T>` for a `let` double.

## [5.31.0] - 2026-09-25

### Added

- **`onStrayTimers: 'throw'` and `onStrayListeners: 'throw'` fail the file with every stray named.**
  Failing a file on a stray took a handler, and a handler that printed its own message had to rebuild
  the line the `--detect-async-leaks` warning already prints. `'throw'` fails the file from the same
  `afterAll` a handler runs in, with one line per stray — `timeout (300 ms) from <file> <frames[0]>`
  for a timer, `keydown on document from <file> <frames[0]>` for a listener — every one, not the
  warning's first three. The sweep still cancels and removes first; the preset is unchanged. The option
  type widens from a handler to a handler or `'throw'`. With both set to `'throw'`, a file that leaks
  a timer and a listener fails with both errors in one `AggregateError`, the timer already cancelled.

### Fixed

- **A throwing `onStrayListeners` no longer leaves the file's stray timers running.** The timer
  sweep was its own `afterAll`, and Vitest skips the remaining `afterAll` hooks once one throws: with
  `strayTimers` and `strayListeners` both on, a failing listener report hid the timer report and left
  the timer uncancelled, free to fire in the next file on the worker under `isolate: false`. The timer
  sweep now runs in the file-boundary hook, after the other repairs and before any handler; every
  handler runs, and two failures are thrown together as an `AggregateError`. A single failure is
  thrown as it was, and non-throwing handlers behave as before.
- **`calledWith(new URL(a))` no longer answers a call made with `new URL(b)`.** A URL keeps its state
  in internal slots, so the argument key rendered every one as `URL{}` and any two URLs matched each
  other — `mustBeCalledWith` included, which then let the wrong URL through instead of throwing.
  `toHaveBeenCalledWith` compares them by `href`, and so do `calledWith` and `mustBeCalledWith` now,
  on the key path and beside an asymmetric matcher alike. A mismatch message prints the URL instead
  of `URL{}`.

### Docs

- **A custom `onStrayListeners` handler is told which fields to print.** The advice to print `kind`,
  `delay` and `frames[0]` sat next to the timer handler only, and a listener has neither `kind` nor
  `delay`: the listener section now names `type`, `target`, `file` and `frames[0]`.
- **The Russian API table lists the `delay` `describeStrayTimers()` returns**, as the English one does.
- **"Which of the forty-nine apply to you" counts forty-five core rules, not forty-four.** 5.30.0 added
  `prefer-spy-on-own-method` and bumped every total to forty-nine but this one, so core and jasmine
  rules added up to forty-eight.

## [5.30.0] - 2026-09-25

### Added

- **`prefer-spy-on-own-method`, in `recommended` at `warn`.** It finds the long spelling of the two
  5.29 helpers, which a text search misses once the call spans several lines:
  `createSpyFromInstance(x, { onlyMethodsToSpyOn: ['m'], passthrough: true })` read for `m` alone —
  `.m` on the call, `const { m } = …`, a bare statement, or a name read only as `v.m` — is
  `spyOnOwnMethod(x, 'm')`, and the same whitelist with `returns: { m: undefined }` is
  `spyOnVoidMethod(x, 'm')`. Both are exact, so `--fix` rewrites the call and every `v.m` read, imports
  the helper beside the factory and drops the factory's import once nothing else uses it. A
  `Spy<X>` annotation becomes `Spy<X>['m']` in a suggestion. A bare `returns: { m: undefined }` seed,
  whose discovery also spies every other method, is offered as a suggestion only on a real event or
  element (`new MouseEvent(…)`, `document.createElement(…)`, `fixture.nativeElement`, one name away
  included), never on a double. `warn`, because the call it reports is correct. `/eslint-plugin`
  grows 51.61 → 53.56 kB min+gzip (+1.96 kB, +3.8 %), all of it this rule: the fixer that follows
  every `v.m` read, rewrites imports and the `Spy<X>` annotation. The plugin runs in the linter, never
  in a test, and no runtime entry imports it.

### Fixed

- **A stray timer's origin names the code that scheduled it, not the tracking wrapper.** Built from
  `dist`, the report quoted `at captureOrigin (…/node_modules/vitest-auto-spy/dist/setup.js)`: the
  filter for the wrapper's own frames matched the source file name, which the bundle does not have,
  and twelve frames ran out inside a zone or an rxjs scheduler before the first line outside
  dependencies, so the fallback quoted the wrapper. The stack is now cut at the installed
  `setTimeout` / `setInterval` / `requestAnimationFrame` wrapper and taken forty frames deep below it;
  the package's own frames are never quoted, and when the call came from dependencies only, their
  frames stand in. The same `dist` filter now applies to stray listeners, console calls and
  rejections. A flaky stray that shows up only under a slow coverage run is now actionable from the
  first report.
- **`StrayTimer` carries the `delay`, and the `--detect-async-leaks` warning prints it.** Each
  timeout and interval in `describeStrayTimers()` and in `onStrayTimers`' `timers` now has the delay
  it was scheduled with (a frame has none), and the warning reads `timeout (300 ms) from …` instead
  of `timeout from …`. An additive field; a handler that prints its own message should print `kind`,
  `delay` and `frames[0]`.

### Docs

- **`AGENTS.md` says which entry `spyOnOwnMethod` and `spyOnVoidMethod` come from.** The §2
  introduction sat in Angular-flavoured company, and `vitest-auto-spy/angular` has no core
  re-export — an Angular-suite reader importing the helper there hit a missing export. The
  paragraph now names the core entry (root, or the runner entry off Vitest), as the docs-site
  page already does.

## [5.29.0] - 2026-09-24

### Added

- **`spyOnOwnMethod` and `spyOnVoidMethod` — one method of a real object, one call.** The shape a
  spec reached for to observe a single member of the object under test was
  `createSpyFromInstance(sut, { onlyMethodsToSpyOn: ['method'], passthrough: true })` plus a
  destructuring, all of it saying nothing more than "record calls to this method and still run it".
  `spyOnOwnMethod(sut, 'method')` is that call — every other member stays real, the real method runs
  until the test configures the spy, and the one spy comes back directly. It is also the drop-in for
  a bare `vi.spyOn(component, 'method')` where a preset's `no-restricted-properties` bans it — the
  same record-and-call-through on every runtime. `spyOnVoidMethod(event, 'preventDefault')` is the
  same call for a native void method a handler is meant to call (`preventDefault`,
  `stopPropagation`, `focus`): the `returns: { preventDefault: undefined }` seed a strict suite
  needs, so the observed call does not trip the guard, is packed in, and the method is named once
  instead of twice. Restore stays `restoreSpiedInstance` / `setupAutoSpy()`.

## [5.28.0] - 2026-09-23

### Changed

- **The `doctor` and `codemod` repository scan honours git's exclude rules below the root, not only
  the root `.gitignore`.** A nested `.gitignore` is read relative to its own directory and overrides a
  shallower one; below every `.gitignore` sit the root's `.git/info/exclude` (followed through a
  worktree's `.git` file) and the per-user `core.excludesFile` (else `$XDG_CONFIG_HOME/git/ignore`),
  as in git. A monorepo keeping `/generated` in `libs/app/.gitignore`, or a checkout excluding local
  directories through `info/exclude` or a global ignore, had them counted, walked and offered to
  `codemod --write` — so a local run reported more files than CI did. Still no `git` process and no
  dependency, and still directories only: an ignored file is listed. A `.gitignore` above the scan
  root is not read, and `[include]` in git config is not followed.
- **`doctor --json` and `doctor --markdown` name the flag they meant.** Both are still refused, exit 2,
  like any unknown flag; the error now ends with ``Did you mean `--format json`?``.

### Fixed

- **`init --check` and `init --dry-run` no longer seem to disagree over a version-only change.** A
  block whose marker differs only in `v=` is `unchanged` under `--check` (by design since 5.19.0: CI
  must not go red on a release that changed no advice) and `updated` under `--dry-run`, which read as
  a contradiction. Both now say _only the version stamp differs_ in the file's note.
- **The `tsconfig` glob check exempts a pattern into an ignored directory that does not exist yet.**
  `src/generated/**/*.ts` in `include`, or a `files` entry there, was reported as matching nothing or
  missing whenever `doctor` ran before the code generator — in CI, typically — although
  `src/generated/` is in `.gitignore`: the exemption only knew directories the scan had pruned.
- **`prefer-create-spy-from-class` at `{ minRunnerFns: 1 }` leaves a one-member literal passed to a
  typed parameter of a helper the same file declares alone.** `createDefaultOptions({ changeOptionsCallback:
  callback })` over `const createDefaultOptions = (overrides?: Partial<InfoboxOptions>) => …` is
  checked against that type already. An untyped parameter, a rest parameter, an inline object type
  of mocks and an imported helper still report — the last is out of reach of a syntax-only rule.

## [5.27.0] - 2026-09-23

### Changed

- **The `doctor` and `codemod` repository scan honours the root `.gitignore` for directories.** The
  hardcoded skip list only knew the usual build and store names, so a repository's own generated or
  local output (`src/generated/`, `/reports`, `tmp-*/`) was read as source: counted in the report,
  walked by the import graph and offered to `codemod --write`. The file is parsed directly, with no
  `git` process and no dependency: comments, `!` negations with the last match winning, anchored and
  unanchored patterns, `*`, `?`, `**` and bracket classes. Only the root file and only directories
  are honoured — an ignored file is still listed. A pattern with a `\` escape or a POSIX class is
  dropped, which only means scanning more, and a `!` rule that cannot be read disables the whole
  file rather than prune a directory git keeps. `perf-merge`'s report listing is unaffected.

### Fixed

- **The `tsconfig` glob check no longer reports a pattern it could never see matched.** A pattern
  inside a skipped directory below the root (`libs/app/out-tsc/**/*.ts`) or inside a directory the
  root `.gitignore` excludes is exempt, and so is a `files` entry there — both were reported as
  matching nothing or missing, although the scan had simply not descended into them.
- **The `prefer-create-spy-from-class` reference lists every factory whose arguments are exempt.**
  The built-in doubles and stubs (`createComponentStub`, `createDirectiveHost`, `createWindowDouble`,
  `provideRouterDouble` and the rest) were exempt in the rule but missing from the docs, which also
  still said "four shapes" over a list of eleven. The Russian page gained the four exemptions it was
  missing (`vi.hoisted`, the options bag, `createFixture`, an RxJS observer).

## [5.26.0] - 2026-09-23

### Changed

- **The published package ships `CHANGELOG.md`.** A consumer bumping the version had `README.md` and
  `AGENTS.md` in `node_modules/vitest-auto-spy` but not the one file that says what the bump changed,
  and had to leave the install to read it. The tarball grows by about 220 kB packed (600 kB
  unpacked); the entry bundles, and so `size-entries.json` and the size badge, are unchanged.

### Fixed

- **The repository scan skips a package-manager store kept inside the checkout.** CI that points
  bun at `.bun/install/cache` (or npm at `.npm`, pnpm at `.pnpm-store`) left 50 000 third-party files
  in the tree: `doctor` reported `tsconfig-file-missing`, `tsconfig-glob-matches-nothing` and
  `dead-runner-config` in packages under the cache, then `scan-cap-reached`, having read only part
  of the repository itself. `.bun`, `.npm` and `.pnpm-store` are now skipped with `node_modules`,
  and so is `out-tsc`, which the docs already listed as skipped. The `tsconfig` glob check exempts a
  pattern rooted in any skipped directory, read from the same list rather than a second copy that
  had drifted from it.
- **`prefer-create-spy-from-class` at `{ minRunnerFns: 1 }` leaves five more shapes alone.** Counting
  a `vi.fn()` held in a name (5.25.0) reached one-member objects that are not doubles: 16 reports in
  10 files of one consumer suite, none with a repair the message could name. Now exempt: a provider
  descriptor (`{ provide: CLOSE, useValue: close }`, where the token's value is the function); the
  input map of `setInputs(fixture, { … })` and `renderShallow(C, { inputs: { … } })`; a
  `return { a, b }` of names whose spies are also read elsewhere, i.e. handles a helper installed; and
  an options bag nested in a call argument (`render({ options: { slide, onClose } })`). A one-member
  literal bound to a name with a declared type (`const p: Record<string, unknown> = { fn }`, at any
  depth inside it), or inside the value of `mockValueProp` / `mockReadonlyProp` / `mockSignalProp`,
  is checked against that type already and is not reported either, unless the type is an inline
  object type of mocks. A typed parameter of a project helper stays reported: a syntax-only rule cannot see it.
- **`prefer-create-spy-from-class` names `mockSignalProp` for a nested `{ set: vi.fn() }`.** The
  one-member advice, `createMock<T>({ set: vi.fn() })`, does not compile for a `ModelSignal` or
  `WritableSignal` member (`TS2345`: a callable cannot be seeded partially). A nested `set` /
  `update` literal now gets a message that names `mockSignalProp(instance, '<member>', value)`.

## [5.25.0] - 2026-09-23

### Added

- **Three file-boundary repairs in `setupAutoSpy()` for `isolate: false`.** `restoreStorageSpies`
  (on by default) writes `Storage.prototype`'s method back over a `localStorage` / `sessionStorage`
  spy that `mockRestore()` could not take off: happy-dom's Storage proxy deletes only stored items,
  so the restore came back green and the next file's `vi.spyOn` was handed the same mock with the
  old calls in it. `strayListeners` wraps `addEventListener` on `window` and `document` and, at
  each file's end, takes off what the file added — listeners registered while the module graph was
  evaluated stay — with `onStrayListeners({ removed, listeners })` to fail the file instead.
  `restoreGlobals` snapshots `globalThis` once per worker and puts every global a plain assignment
  replaced back at the boundary, writing the value through the DOM environment's forwarding setter
  where the descriptor never moved; added globals are kept. The pieces are exported from `/setup`
  (`trackStrayListeners`, `removeStrayListeners`, `countStrayListeners`, `describeStrayListeners`,
  `baselineStrayListeners`, `captureGlobalBaseline`, `restoreGlobals`, `restoreStorageSpies`).
- **`stubWorker()` on `/dom-stubs` — a `Worker` whose script is the spec.** Neither jsdom nor
  happy-dom runs a worker script and Node has no `Worker` global, so every project that builds one
  writes its own stub, and the copies go wrong the same way: `addEventListener('message', …)` is an
  assignment to `onmessage`, so a second subscriber replaces the first and code that correlates
  replies by request id cannot be tested; the reply arrives from inside `postMessage`, which no
  browser does; and the stub stays on `globalThis` for the next file. The stub is an `EventTarget`
  (listeners stack, `once` and `removeEventListener` work, `onmessage` / `onerror` are called with
  the worker as `this`), `respond` answers each posted message on a microtask — a throw becomes an
  `error` event — and the handle records `url`, `options`, the posted `messages`, the
  `postMessage` / `terminate` spies and `terminated`, with `emit()` and `fail()` to drive it from the
  worker's side. Messages go through `structuredClone` both ways, so posting a callback fails with
  the `DataCloneError` the browser throws. Installed through `mockValueProp`, so `setupAutoSpy()`
  takes it off after the test.
- **`doctor` reports a setup file the Angular unit-test builder never runs
  (`builder-setup-unreached`).** `@angular/build:unit-test`, and Nx's `@nx/angular:unit-test` that
  delegates to it, run only the `setupFiles` their target names and read a Vitest config only through
  `runnerConfig`. A project that lists its setup file in `vitest.config.ts` — typically because the
  root config also runs it under plain `vitest` — got two suites from one repository: under the
  builder `setupAutoSpy()` and its `strict`, `registerSignalMatchers()` and the adapter the setup file
  imports were all missing, and each surfaced as a different error ("No mock adapter registered",
  "Invalid Chai property", a strict double that did not throw). The check reads `angular.json`,
  every Nx `project.json` and `nx.json` `targetDefaults`, and names the `setupFiles` line to add. Ten
  projects of the consumer it was written against reported it.
- **`perf` prints a ready command for the Angular and Nx unit-test builders.** Where a bare run is
  refused and the workspace has such a target, the refusal now ends in
  `perf --command 'npx nx run <project>:<target> --reporters=default --reporters="$VITEST_AUTO_SPY_PERF_REPORTER" {paths:--include=}'`
  (`npx ng run …` for the Angular CLI). The builder takes the reporter and the file filter as
  options, so no runner config has to be created or edited; measured end to end through
  `@nx/angular:unit-test` on Angular 22.

- **`configs.strict`: `recommended` with every rule at `error`.** A project that wanted every
  finding to stop the build had to map `Object.keys(plugin.rules)` by hand, and redo it whenever a
  rule shipped. The seven `warn` rules are graded on how a suite adopts them, not on whether they are
  right, so a suite that has adopted the plugin can drop that grading with one spread.
  `no-compile-components` and `no-redundant-mock-reset` still report nothing until their options
  describe the builder and the runner.
- **`no-compile-components` takes `{ ignoreComponents }`.** The only way to keep `compileComponents()`
  for a `@defer` component was an `eslint-disable-next-line`, which a project that bans disable
  comments cannot write. The option lists the component classes, and a spec that names one of them is
  left alone. The message now names the option first.

- **`perf --format json` carries the slowest files.** A CI job that wanted a "slowest spec files"
  table had to parse the raw reporter file, with absolute paths and no totals. `run.slowestFiles` now
  lists the `--top` slowest files (10 by default, none at `--top 0`), each with its
  repository-relative path, total milliseconds, test count and per-phase milliseconds.

- **`flushEventLoopUntil(isDone, { timeoutMs, label })` — a budget in real milliseconds.** Turns are
  the right unit for a chunk loading or an SDK getting ready, and the wrong one for real I/O: an HTTP
  round-trip to a server the spec started, or a child process exiting, takes milliseconds. A turn
  budget either runs out first or has to be set so high that a condition that never holds waits for
  the runner's timeout anyway. `timeoutMs` checks the condition on the real clock every 10 ms, through
  the `setTimeout` captured when the module loaded, so fake timers neither freeze nor shorten it. It
  fails with "… after N ms of real time" and replaces the hand-rolled `waitFor(predicate, ms)` such
  specs carry. `turns` and `timeoutMs` are exclusive in the options type. The core entries grow about
  0.2 kB, most of it the new failure message.
- **`perf --fail-on-red`.** Without `--gate`, `perf` exits 0 on a suite that failed — advice must not
  redden a pipeline — so `perf --command 'npm test'` could not be a CI job's test step: the job went
  green on failing tests. The flag makes a failed measured suite exit 1.

- **`doctor --ignore <check,…>`.** A finding the repository has answered in a way `doctor` cannot
  see — `angular-build-splitting-off` on a project that patches the builder's code splitting back on,
  say — had to be lived with in every run and turned the exit code of a CI step. The named checks are
  left out of the report, the tally, the exit code and the `--code-quality` file. The
  `no-agent-instructions` fix now names it for repositories that keep their agent instruction files
  out of git, where CI never sees them.

- **`isAngularUnitTestBuilder()` on `/setup`.** A setup file that both the Angular unit-test builder
  and plain Vitest run cannot call `initTestEnvironment()` under the builder — it has initialised
  `TestBed` already, and a second call throws "Cannot set base providers because it has already been
  called". Projects were reading `Symbol.for('@angular/cli/vitest-mock-patch')` by hand; the function
  reads the same marker `angularBuildHint` does, and the setup page shows the two-runner recipe.

- **`expectAllEmissions(source$, options?)`.** "Emits exactly these values and completes" had no
  helper: `expectEmissions(source$, n)` stops at `n` and cannot see an `n + 1`-th, so specs collected
  into an array by hand next to `expectEmission`, or reached for `subscribeSpyTo` from the migration
  shim. It resolves every value once the stream completes, typed from the stream, and fails like
  `expectCompletion` on the timeout or an error.

- **`init --only <paths>`.** `init` always wrote `AGENTS.md`, `CLAUDE.md` and `GEMINI.md`. In a work
  repository that keeps only its Claude files out of version control, it would create two tracked
  files nobody asked for. `--only CLAUDE.md,.claude` limits the run to the listed targets; a directory
  selects everything `init` writes under it. `--check` and `--uninstall` use the same set, and an
  entry that selects nothing gives a warning. Doctor's `no-agent-instructions` note now also counts a
  `.claude/CLAUDE.md`.
- **The `init` block names the Angular companion entries a repository uses.** After 5.21.0 moved
  thirty-two names to `/angular/diagnostics`, `/angular/doubles` and `/angular/matchers`, the block
  for an Angular repository still said only "imports from `vitest-auto-spy/angular`", and an agent
  writing a setup file reached for the old entry. When the sources import from a companion, or still
  import a moved name from `/angular`, the block adds one line naming the companions and saying they
  do not re-export the core.

- **`--format markdown` for `doctor` and `perf`.** Every CI job that posted a report had to turn the
  JSON into a merge-request note or a job summary by hand. The same document now comes out as
  GitHub/GitLab tables: both commands print a findings table with severity, check, file, message and
  fix, then the tally; `perf` adds the phase table, the slowest files and the gate's verdicts. It is
  rendered from the `--format json` document, so the two cannot disagree about a run; `|` and line
  breaks inside a cell are escaped, and the suite's own output goes to stderr as under json.
- **`vitest-auto-spy/perf-reporter`.** The reporter `perf` attaches could only be reached as
  `node_modules/vitest-auto-spy/dist/perf-reporter.js`, and consumers were writing that path into
  `angular.json` and CI scripts — a CI job attaches the reporter to its real test run and reads the
  file back with `perf --json`. It now has a subpath with types:
  `reporters: ['default', 'vitest-auto-spy/perf-reporter']`, or
  `--reporters=vitest-auto-spy/perf-reporter` on an Angular or Nx unit-test target. It still writes
  nothing unless `VITEST_AUTO_SPY_PERF_OUT` names a file; 1.07 kB min+gzip, one module, and no spec
  imports it.

- **`VITEST_AUTO_SPY_STRICT=1` turns `strict` on for one run.** Measuring a slice of a suite under
  strict meant editing the setup file or adding a second one. `setupAutoSpy()` now reads the variable
  (`1`/`true`, or `0`/`false` to turn it off), and it wins over the option the setup file passed;
  anything else leaves the option alone.
- **`createActivatedRoute({ children })` / `provideActivatedRoute({ children })`.** A directive that
  walks `activatedRoute.children` for a named outlet had no double to walk, so specs patched
  `children` by hand with `mockValueProp`. Each entry is now a double of its own: `children`,
  `firstChild`, a child's `parent` and `root`, and the snapshot tree all answer, and the handle's
  `children` navigates a child with the snapshot tree following.
- **`outOfType<T>(value)`.** A fixture outside its type on purpose — the `null` or array a backend
  sends where the type says object, a payload that has to reach a runtime guard — had no sanctioned
  spelling, and projects that ban casts and disable comments wrote a `JSON.parse` helper instead.
  `outOfType` types the value as `T`, checks nothing, and says so at the call site. It takes its type
  from where it is used, so `mockValueProp(obj, 'status', outOfType('UNKNOWN'))` keeps the key
  checked. `prefer-create-mock` and `no-ts-expect-error-on-double` now name it as the way out.

- **`renderShallow(X, { keepTemplate: true, keepModules: [ReactiveFormsModule] })`.** An AOT build
  replaces an imported NgModule with the declarations it exports, and Angular refuses those in
  `imports`, so every component importing `ReactiveFormsModule` or `FormsModule` threw under
  `keepTemplate: true` ("DefaultValueAccessor, NgControlStatus, … are declared by an NgModule") and
  form components fell back to plain `TestBed`. A module named in `keepModules` replaces every
  declaration it exports, re-exports included, and is imported whole; the error now suggests the
  option first.
- **`FunctionSpy<Fn>`, the type `createFunctionSpy<Fn>()` returns.** Declaring a variable for one meant
  writing `AddSpyMethodsByReturnTypes<Fn>`, a name that reads as internal, just to keep
  `mustBeCalledWith` typed.
- **`mockSignalProp` and `mockResourceProp` reach a `protected` signal.** Both had only the checked
  overload, so a signal or resource missing from the public type could not be driven, and specs read
  it back through `Reflect.get`. A key missing from the public type now takes the value's own type; a
  public key never uses that form, so its value is still checked against the property.

- **`intersectionEntry` takes a rect as plain numbers.** A component that reads `boundingClientRect`
  needed a hand-built `DOMRect` in `overrides`, and a spec without the DOM class wrote all eight fields
  by hand. `boundingClientRect`, `intersectionRect` and `rootBounds` now also take
  `{ x, y, width, height }` (each optional), with `top`/`left`/`right`/`bottom` and `toJSON` derived
  as a browser would; a real `DOMRect` is still handed over unchanged.
- **`narrow.instanceOf(value, Ctor)`.** Narrowing `HttpRequest.body` to the `FormData` a test knows it
  is took a hand-written guard. The helper returns the instance type, accepts an abstract class, and
  fails naming the class and the value it got, like the rest of `narrow`.

- **`strict: 'survey'`, and `VITEST_AUTO_SPY_STRICT=survey` for one run.** Moving a suite to strict
  meant fixing one refused call per test per run, since `strict: true` stops each test at its first
  unconfigured call; one consumer turned about 800 such failures into a single list of 70 members with
  a hand-written `onUnstubbedCall` setup file. Survey mode is that built in: nothing throws, every call
  and read strict mode would refuse is counted, and each file ends with the list on stderr, most
  frequent first, ready for `returns` or `registerAutoSpyDefaults`. A handler the caller passed still
  wins.
- **`renderShallow(X, { keepHostDirectives: false })`.** A component whose host directives inject a
  large service graph could not be rendered shallow without providing that graph, short of
  `TestBed.overrideComponent(X, { set: { hostDirectives: [] } })` before the call. The option drops the
  host directives in the same override that blanks the template; it defaults to `true`, because a host
  directive is part of the component, not a child of it.
- **`provideRouterDouble({ children })`.** A component that walks `router.routerState.root.children`
  to find which outlets a page has open got an empty root, and specs replaced `routerState` by hand.
  Each entry is an `ActivatedRouteInit`, nested as deep as the walk goes; the live tree and the
  snapshot tree both answer, and `setUrl` keeps them.

- **`doctor` reports a module mock that leaks across files (`module-mock-leak`).** Under
  `isolate: false` Vitest keeps a `vi.mock(x, factory)` on the module after its file ends and hands it
  to a later file's `vi.mock(x)` or `vi.mock(x, { spy: true })`, which then fails with `No "X" export is
  defined on the "x" mock` in a spec with no factory at all — only when the two files share a worker.
  The check pairs the files that mock one module both ways, when a Vitest config sets
  `isolate: false` or the Angular unit-test builder runs the suite; on the consumer it was found on it
  names six files. `AGENTS.md` carries the error row. A `setupAutoSpy()` cleanup was weighed and left
  out: it would depend on undocumented runner state (see `DECISIONS.md`).

### Fixed

- **`vitest-auto-spy/bun-angular` under `bun test --isolate`.** Bun re-runs the preload for every
  file in a fresh global and starts the file without waiting for the preload's top-level `await`,
  so every `TestBed` spec failed with "Need to call TestBed.initTestEnvironment() first". The
  preload now registers its hooks before awaiting the DOM, and a `beforeAll` finishes the setup.

- **`init` names the setup file, not the `sequence.setupFiles` order.** The block it writes tells
  an agent where `import 'vitest-auto-spy/rxjs'` goes, and it took the first `setupFiles:` in the
  config — which in a config with `sequence: { setupFiles: 'list' }` above the real list is the
  order, so the instruction read "once, in `list`". The values `list` and `parallel` are now
  skipped and the file list after them is read. A block already written that way is corrected by
  the next `init`, and `init --check` reports it as stale until then.
- **The `perf-isolation` note and the coverage checks recognise Nx's `@nx/angular:unit-test`.** Both
  read only `@angular/build:unit-test` targets in `angular.json`, so an Nx workspace was offered
  `isolate: false` it already runs with, and a source-only `coverage.include` in the runner config its
  target names went unreported. They now read `project.json` targets and `nx.json` `targetDefaults`
  too.
- **`expectNoEmission` resolves when the source completes inside the quiet window.** Completing tore
  the subscription down, and the teardown cleared the window timer that was the only thing able to
  resolve the promise — so `expectNoEmission(http.get(…).pipe(catchError(() => EMPTY)))`, flushed
  with an error after the call, hung until the test timed out, with no message. A synchronous `EMPTY`
  passed only because it completed before the timer existed. A completed source can emit nothing
  more, so completion now resolves at once.
- **`prefer-create-spy-from-class` leaves a `vi.hoisted()` bag alone.**
  `const { spawnMock } = vi.hoisted(() => ({ spawnMock: vi.fn() }))` exists only to hand a mock to a
  `vi.mock` factory, which runs before any import could build a spy from a class. At
  `{ minRunnerFns: 1 }` it was reported as a service double. The `vi.mock` factory exemption now
  covers the bag too, in `no-stub-class-double` and `no-structural-double` as well.
- **`prefer-create-spy-from-class` names the threshold it reported at.** The message said "two or
  more" whatever the option was, and told a project already at `{ minRunnerFns: 1 }` to lower it to
  1. It now uses the configured number, and at 1 it drops that advice and the explanation behind it.
- **`no-redundant-mock-reset` finds `vitest-base.config.*`.** That is the file `runnerConfig: true` of
  `@angular/build:unit-test` resolves, and the search looked only for `vitest.config.*` and
  `vite.config.*`, so an Angular CLI project had to spell out `configFile` for a file the builder finds
  on its own. The rule page now also says that `setupAutoSpy({ restoreMocks })` restores after each
  test, not before it, and cannot stand in for the runner flag.
- **A member typed as a union of call signatures takes an implementation again.** `@ngrx/signals`
  hands every nullable object slice of a store over as `DeepSignal<A> | Signal<null>`, and since 5.1.0
  `mockImplementation` on such a member was typed as `(() => A) | (() => null)`. A function returning
  `A | null`, which is what a real signal is, matched neither half, so
  `store.angle.mockImplementation(() => angle())` did not compile at all. The stub is now checked
  against one signature returning the union; a wrong return type is still rejected, and a member that
  is not a union is typed exactly as before. Found on a 4.6 → 5.24 upgrade of an 850-spec Angular
  application, where it was 2 of 61 errors.
- **The `strict` error names the class as the source spells it.** Under the Angular unit-test
  builder esbuild renames a decorated class to `_FeatureFlagService`, and the error read "Nothing
  configured _FeatureFlagService.isFeatureOn". A leading `_` before a capital and Rollup's `$1` suffix
  are now taken off the name the message prints.
- **`init` names the setup file the unit-test builder runs.** In an Nx or Angular CLI workspace the
  rxjs line pointed at the Vitest config's `setupFiles`, a file `@angular/build:unit-test` and
  `@nx/angular:unit-test` do not run unless their target names it. The line now takes the first
  `setupFiles` entry of such a target, `nx.json` `targetDefaults` included, and falls back to the
  Vitest config only when no target names one.
- **`returns` naming a method the constructor assigns says to list it in `instanceMethodsToSpyOn`.**
  On an ngrx `signalStore()` class an `rxMethod` is an instance field, so
  `provideAutoSpy(Store, { returns: { loadFavorites: … } })` type-checked and then warned that
  `loadFavorites` "is not a spied method", pointing only at spelling and `onlyMethodsToSpyOn`. The
  message now names the third cause and the exact option to add.
- **A nullable ngrx state slice can be seeded through `overrides`.** `@ngrx/signals` types a nullable
  object slice as `DeepSignal<A> | Signal<null>`, and `DeepPartial` distributed over that union: every
  member it offered was single-valued, so the `signal<A | null>()` a spec actually holds matched none
  of them, and `createAutoMock<Store>({ currentAngle: signal<Angle | null>(null) })` — or the same
  seed in `provideAutoSpy` / `createSpyFromClass` `overrides` — failed with `TS2322`. A member typed as
  a union of call signatures now also accepts one function returning the whole union, required or
  optional. A signal of the wrong type is still rejected, and a member that is not a union is typed
  exactly as before. `AGENTS.md` §13 now says a store's state goes through `mockSignalProp`, which also
  hands back the handle to change it mid-test.
- **`no-reflect-member-access` gives a fixture a way out without an assertion.** For a value
  deliberately outside the declared type it recommended `{ data: value as Model['data'] }`, which a
  project with `@typescript-eslint/consistent-type-assertions: never` cannot write. The message now
  also names `mockValueProp(fixture, 'data', value)`, whose loose overload takes the out-of-type value
  and restores it after the test.
- **`prefer-create-spy-from-class` leaves an options bag passed to a call alone.** At
  `{ minRunnerFns: 1 }`, `service.openDialog({ elRef, options, onColorChange: vi.fn() })` was reported
  as a hand-rolled double, but it is one callback among values handed to the code under test, with no
  class behind it. An object passed straight to a call or a `new`, holding exactly one `vi.fn()` beside
  a plain value, is no longer reported; two mocks, a function value, or the object parked in a `const`
  still are, and the default threshold never reached this shape.
- **`prefer-create-spy-from-class` names `createMock<T>` for a one-member object.** A thenable
  `{ then: vi.fn() }` or a single-callback holder has no class for `createSpyFromClass` to read, so the
  repair the message named was not one. Such an object now gets `createMock<T>({ then: vi.fn() })`,
  which checks the key and the signature against `T`.
- **`prefer-set-inputs` follows a `componentRef` held in a variable.**
  `const componentRef = fixture.componentRef; componentRef.setInput('title', 'Hi')` was left alone,
  and one consumer had 14 such calls. A name the file binds once to `<fixture>.componentRef`, as a
  const or as a let a hook assigns, is now followed to its fixture, and the suggestion names that
  fixture in `setInputs(fixture, …)`. A binding written twice, or a fixture out of reach at the call,
  is still skipped.
- **`prefer-provide-auto-spy` and `prefer-create-spy-from-class` count a `vi.fn()` held in a name.**
  `const open = vi.fn(); … { provide: NotificationsService, useValue: { open } }` read as an object of
  plain values, so neither rule reported it, even at `{ minRunnerFns: 1 }`. A property whose value is
  a name bound once to a `vi.fn()` now counts as the mock it is, in `no-structural-double` too.
- **`prefer-create-spy-from-class` leaves an RxJS observer alone.** At `{ minRunnerFns: 1 }`,
  `source$.subscribe({ error: vi.fn() })` and `tap({ next: vi.fn() })` were reported as hand-rolled
  doubles. An object literal handed straight to `subscribe(…)` or `tap(…)` is an observer, with no
  class behind it, and is no longer reported.
- **`prefer-create-spy-from-class` leaves `createFixture` and `createFixtureFactory` seeds alone.** At
  `{ minRunnerFns: 1 }`, `createFixture<Options>({ changeOptionsCallback: vi.fn() })` was reported as a
  hand-rolled double, though the object is the defaults of a model with one callback field, already
  typed against `T`, with no class to read. The object arguments of both helpers are now exempt, as a
  `createMock` seed is; other rules still do not treat what those helpers return as a library double.
- **A second `setupAutoSpy()` no longer fails every test on the first call's network stubs.** An
  extra setup file calling it again, to try `strict` on a slice, registered its per-test hook after
  the first call's `blockNetwork` stubs went in, and every test then failed with "send, open, fetch —
  patched outside a per-test hook": the library's own stubs reported as the spec's defect. The calls
  now share one per-test epoch.
- **`returns: { m: undefined }` type-checks for any method.** Under `strict` it marks a method
  configured whose answer nobody reads — an ngrx `rxMethod` ref, a snack-bar ref — and the runtime
  always took it that way, but `exactOptionalPropertyTypes` refused it for every return type that did
  not already include `undefined`, so specs wrote `createMock<ReturnType<Store['m']>>()` instead.
- **The strict read report advises by what was read.** A stream nobody fed was told to configure a
  getter it does not have. A stream finding now names seeding `overrides: { <name>: new Subject() }`
  driven from the test first, and `NEVER` or a silent Subject for a stream the test never fires, where
  `observablePropsToSpyOn` is the wrong tool. The getter advice appears only for a getter.
- **`overrideComponentProvider` after an inject says what went wrong.** In
  `renderShallow({ beforeCreate })`, an `injectSpy(Store)` before `overrideComponentProvider(Cmp, X)`
  instantiated the testing module, and the override died with Angular's bare "Cannot configure the
  test module when the test module has already been instantiated", which names neither call. The
  error now names the override, the read that came first (a `TestBed.inject`, an `injectSpy`, a
  `createComponent`) and the order that works, with Angular's error as its `cause`; the `beforeCreate`
  JSDoc says the override goes first.
- **A class-typed member can be seeded with a mock class typed as a bare constructor.**
  `provideAutoSpyForToken(WINDOW, { RTCRtpTransceiver: MockTransceiver })` failed with a 40-line
  `TS2345` when `MockTransceiver` was typed `new () => X`, because a construct signature has no
  `prototype` for the partial to map, while the class value itself passed. `overrides` now also accepts
  a constructor of the right instance type; one building the wrong instance is still rejected.
- **`prefer-create-mock` reports nested fixture casts once, and its edit unwraps them.**
  `{ inner: { id: '1' } as Inner } as Outer` drew one report per cast, and accepting the outer
  suggestion put the inner literal inside a `createMock` seed, which the rule exempts, so its cast
  stayed forever and nothing checked that literal. Only the outermost cast is reported now, and its
  suggestion removes the fixture casts nested inside it, so the whole literal is checked against
  `DeepPartial<Outer>`. A cast behind a function keeps its own report, and the edit remains a
  suggestion rather than a `--fix`.
- **`prefer-render-shallow` folds the testing module instead of swapping one call.** The suggestion
  replaced `TestBed.createComponent(X)` with `renderShallow(X).fixture` and left the spec's own
  `configureTestingModule` and any `injectSpy` between the two in place; applied to 49 files it broke
  17 with "Cannot configure the test module when the test module has already been instantiated", and
  it rendered early wherever no `fixture.detectChanges()` followed. The suggestion now folds a
  same-block `configureTestingModule({ providers, imports })` into `renderShallow(X, { providers,
  imports })`, dropping X from `imports`, moves bare `v = injectSpy(…)` reads below the render, absorbs
  a `fixture.detectChanges()` directly under it and otherwise adds `detectChanges: false`. Any other
  shape is reported with no edit.
- **`prefer-set-inputs` and `prefer-render-shallow` merge their import into the one the file already
  has.** Both suggestions wrote a new `import { … } from 'vitest-auto-spy/angular'` line even when the
  file already imported from that entry, which `import-x/no-duplicates` then reported in 47 files.
- **`no-redundant-smoke-test` leaves an element found by a DOM query alone.**
  `expect(minimap()).not.toBeNull()`, where the file's `minimap` helper runs
  `debugElement.query(By.css('app-minimap-2d'))`, asserts which branch of the template rendered, not
  that a subject was built. A subject that is a local helper or a name whose value calls
  `querySelector`, `query`/`queryAll`, `getElement*`, `closest` or `By.*` is no longer treated as the
  setup subject.
- **An unnamed strict double is named by the line that built it.** A `createAutoMock` or `autoMocked`
  double without a `name` reported "Nothing configured jumpToLatest", and an `onUnstubbedCall` handler
  received `className: undefined`, so with several unnamed doubles in a file nothing said which one it
  was. The message and the handler now get `createAutoMock(users.spec.ts:12)`; the stack is captured
  only for a double that strict mode or a handler will report on. A `createSpyFromClass` over a fully
  abstract class keeps the class name: `Nothing configured Storage.read`.
- **An optional key takes an explicit `undefined` in `createMock`, `createFixture` and `overrides`.**
  Under `exactOptionalPropertyTypes`, `createMock<Dto>({ ...base, sites: undefined })` failed with
  `TS2375`, and a fixture could not clear an optional field it had spread in, so specs split their
  models into a base without the optional fields. A key `T` declares optional now accepts `undefined`,
  and `createFixture` writes it; a required key still refuses it.
- **A `mustBeCalledWith` / `calledWith` argument that reaches the DOM no longer throws
  `RangeError: Invalid string length`.** `mustBeCalledWith(new ElementRef(div))` expanded the
  argument for its description, and through `ownerDocument` that walked the whole document with a
  per-path cycle guard, so the output grew with whatever the page held. A class instance that holds no
  matcher now prints as `<ElementRef>`, and the walk shares one visited set.
- **`renderShallow` issues no override that changes nothing.** A module-declared component under
  `keepTemplate: true` still went through `TestBed.overrideComponent` with an empty set, which
  recompiles it under JIT for the rest of the file and takes its AOT template, factory and host-binding
  branches out of coverage. The call is now skipped when there is nothing to set. Where an override is
  needed — a standalone component's children — the Angular page and the `prefer-render-shallow` rule
  page say what it costs: about 310 branches on an 850-spec suite, enough to fail a 90 % gate, and one
  real `TestBed` render per component placed before any `renderShallow` keeps them.
- **`no-unasserted-argument` no longer reads the `with` of a method name as an argument list.**
  `it('should dismiss with action …')` over `expect(ref.dismissWithAction).toHaveBeenCalled()` was
  reported, although the title spells the method and `dismissWithAction()` takes no arguments. A
  title's `with` that is part of the asserted subject's name, split at its capitals, is now skipped;
  any other `with` in the same title still reports.
- **`no-unasserted-argument` leaves `preventDefault()`, `stopPropagation()` and
  `stopImmediatePropagation()` alone.** A title such as "ignores events with `metaKey`" over
  `expect(event.preventDefault).toHaveBeenCalled()` was read as promising arguments, but those
  `Event` methods take none, so the only repair the message offered could not be written. A subject
  whose last member is one of them is no longer reported. The message now also says that for a method
  taking no arguments the repair is `toHaveBeenCalledOnce()` or `toHaveBeenCalledTimes(n)`.
- **`no-import-time-console-spies` accepts `beforeAll(installConsoleSpies)`.** The rule looked for a
  call to `installConsoleSpies`, so handing the function to a hook by reference was reported as a
  file that never installs the spies. The message and the rule page now also name `beforeAll` with
  `afterAll`, the shape for a suite that shares one server or fixture across its tests.
- **`prefer-settle-dynamic-import` names the static `import` for a spec that only reads a module.**
  `configure(…); const { run } = await import('./run')` is still reported — the arrangement line is
  written the same way as the `button.click()` that sets a module loading, and the rule reads syntax
  only — but the message no longer offers `settleDynamicImport` as the only way out: where nothing
  the test ran loads the module, it says the repair is a static `import`.

### Changed

- **`AGENTS.md` fills three gaps an 850-spec migration hit:** writes to a `stubWebStorage()` stub go
  through `.storage` (the stub is not a `Storage`, and `local.setItem` is a `TS2339`); an ngrx
  `rxMethod` under `strict` is configured with `returns: { m: undefined }`, or seeded with
  `createAutoMock<ReturnType<Store['m']>>()` when the code reads the ref ngrx does not export; and a
  component-level provider is overridden under `renderShallow` in `beforeCreate`.
- **The upgrade page names 5.6.0's `strict` fix as the behaviour change it is.** A suite on 5.5 or
  earlier that set `setupAutoSpy({ strict: true })` never had it applied; from 5.6.0 every
  unconfigured call throws, and the 5.6.0 entry files that under _Fixed_ only. Ten tests of one
  consumer went red on the upgrade.
- **`AGENTS.md` says how to adopt `setupAutoSpy()` in a suite that restored its patches once per
  file.** The sweep changes such a patch from "lives for the file" to "lives for one test", and the
  default `'warn'` for a patch outside the hooks is easy to miss in a full run: 3 of 176 files of one
  suite broke that way. The recipe runs the first time with `propsOutsideHooks: 'throw'`.
- **The upgrade page sorts 5.1.0's stub-typing errors by message.** A suite going from 4.x straight to
  a later 5.x read "nothing but a number in `package.json`" on `upgrading-5` and then met the one
  change that produces type errors. The page now carries the eight shapes measured on that 850-spec
  upgrade — 21 `exactOptionalPropertyTypes`, 9 `Spy<X>` returned from another double, 8 fixtures
  that were wrong, 5 annotated implementation parameters, 6 implementation bodies that are now
  checked, 4 hand-built partial doubles, 4 typed `mock.calls`, 2 `vi.fn(impl)` inside
  `mockReadonlyProp` — each with its fix, and `AGENTS.md`' error table carries the same rows keyed by
  the exact TypeScript message.
- **A global class replaced through `provideDocumentDouble` / `provideWindowDouble` has to carry its
  statics, and the Angular page now says how.** `{ defaultView: { EventSource: mockConstructor(…) } }`
  is a type error because the override replaces the member, and code comparing
  `readyState === EventSource.OPEN` would read `undefined`.
  `Object.assign(mockConstructor(…), { CONNECTING: 0, OPEN: 1, CLOSED: 2 } as const)` type-checks and
  is now pinned by a type test.
- **The release commit stamps this changelog.** `npm version` runs the `version` lifecycle script,
  which now moves `## [Unreleased]` under the version being released, with the date and the compare
  links, so the `chore(release)` commit carries its own section. It used to be a hand-made
  follow-up, and 4.2.0 and 5.24.0 were tagged without it; the 5.24.0 section above is dated from
  its tag. A changelog without the heading or the `[Unreleased]` link now fails the release before
  anything is published.

### Size

`/setup` **19.65 → 21.80 kB** min+gzip (+2.15 kB, +10.9 %): 1.44 kB of it is the three file-boundary
repairs — `strayListeners`, `restoreGlobals`, `restoreStorageSpies` and the ordered `afterAll` that
runs them — and the rest is `strict: 'survey'`, the `VITEST_AUTO_SPY_STRICT` override and
`isAngularUnitTestBuilder()`. The `vitest` import the repairs need stays in `dist/setup.js`; no
runtime entry imports it. `/dom-stubs` 6.35 → 7.07 kB (+0.72 kB, +11.4 %) for `stubWorker` and the
rect completion in `intersectionEntry`. `/bun-angular` 27.41 → 28.32 kB (+0.90 kB, +3.3 %): the
core's +0.60 kB that every runtime entry carries (`outOfType`, `expectAllEmissions`, the strict
survey, call-site names for strict doubles) plus `keepModules` / `keepHostDirectives` and the
protected-member keys of `mockSignalProp`. Heap per spied method is unchanged at 2.92 kB, and
creating a spy costs 12.08 µs against 12.14 µs.

`/eslint-plugin` **48.62 → 50.92 kB** min+gzip (+2.30 kB, +4.7 %) for the rule work above —
the `renderShallow` fold, the wider hand-rolled double detection and the fixture-cast unwrapping
the most of it; a lint-time entry no test run imports.

## [5.24.0] - 2026-09-22

`ignoreCancelled` reaches the diagnostics group, the `Location` double answers `path()` the way
the real `Location` does, and the 5.23.0 rules stop reporting what they got wrong on the consumer they
were rolled out over.

### Added

- **`no-redundant-mock-reset` takes `{ configFile }`.** A runner config at a path the upward search
  does not look for — the `runnerConfig` of `@angular/build:unit-test`, say — used to leave the rule
  silent unless the flags were copied into the lint config and kept in step by hand. The option
  names the file, absolute or relative to ESLint's working directory, and it is read as text the way
  a found config is; a flag written beside it wins, and a `configFile` that does not exist fails the
  run by name instead of silencing the rule.

- **`enableAngularDiagnostics({ pendingRequests: { ignoreCancelled: true } })`.** A request the code
  under test unsubscribed from — an `httpResource()` whose component was destroyed, a `takeUntil`
  that cut a call, a `switchMap` that moved on — stays in `HttpTestingController` flagged
  `cancelled`, and the `pendingRequests` check failed the test on it like on any other. Where
  cancelling is the behaviour, an object in place of `true` now keeps the check on and forgives the
  cancelled ones: the same opt-in `HttpTestingController.verify({ ignoreCancelled })` names and
  `provideHttpTesting({ verifyOnTeardown: { ignoreCancelled: true } })` has taken since 5.22.0. A
  cancelled request is still taken, so it cannot leak into the next test; a request still waiting
  fails exactly as before. `assertNoPendingRequests({ ignoreCancelled })` overrides the group's
  setting for one call, and the option object is exported as `PendingRequestsOptions`.

### Changed

- **`provideLocationDouble()` / `injectLocationDouble()` / `createLocationDouble()`: `path()` keeps
  the query.** Angular's `SpyLocation` stores the query of `go(path, query)` and
  `replaceState(path, query)` beside the path and never reads it back, so its `path()` answered
  `/reports` where the real `Location.path()` answers `/reports?tab=7`. Code that splits `path()` on
  `?` read no query from the double and took a branch production never takes. The double is now a
  `SpyLocation` whose `path()` appends the query of the current history entry, and
  `provideLocationDouble()` provides it directly instead of through `provideLocationMocks()`. A spec
  that asserted the query-less path after a `go()` with a query was asserting `SpyLocation`'s
  omission, not the application's behaviour. If a later Angular moves the field the query is read
  from, `path()` throws by name instead of quietly dropping the query again.

### Fixed

Reports from rolling the 5.23.0 rules over the 2 032-file consumer they were measured on, each
reduced to a minimal case in the rule's spec first.

- **`no-redundant-mock-reset` reported resets that are not redundant.** Vitest resets mocks in
  `onBeforeTryTask`, ahead of each test's `beforeEach` chain, and never after a test — 5.23.0 also
  read it as running behind the previous test's `afterEach` chain, which it does not. Three kinds
  of finding followed from that and are gone:
  - **A restore or a reset in `afterEach` / `afterAll`.** After a file's last test nothing resets
    until the file is over (Vitest restores spies once more at the file boundary, after every
    `afterAll`), so the `afterEach` hooks of enclosing `describe`s and every `afterAll`, the setup
    file's included, run with the last test's spies on `window`, `document` or a prototype still
    installed. Only a clear, as the last statement of an `afterEach`, is still reported.
  - **A reset something else ran before.** The runner's reset precedes the whole `beforeEach`
    chain, so a `beforeEach` of an enclosing `describe` — wherever it is written — or an earlier one
    beside it has already run, and a `spy.mockRestore()` taking off the spy it installed is the
    point: on the consumer, deleting one failed both tests under it. The same for a `mockClear()`
    after the arrangement in its own hook (seven tests failed without one). A `beforeEach` reset is
    now reported only as the first statement of a hook no other `beforeEach` precedes.
  - **Anything in `beforeAll`**, which runs before the runner's first reset.

  The `--fix` also takes the line of a statement that stood alone on it, where it used to leave an
  indented blank line behind.

- **`no-unasserted-argument` took two test-local spies of one name for one subject.** Identity was
  the source text alone, so `const emit = vi.spyOn(component.setFocus, 'emit')` asserted bare in
  one test was "pinned elsewhere" by `const emit = vi.spyOn(component.entrySelected, 'emit')` with
  `toHaveBeenCalledWith` in the next — the one direction the rule promised never to err in. A name
  holding `vi.spyOn(obj, 'm')` is now read as that member whatever it is called, and a name holding
  a `vi.fn()` as nobody but itself. On the consumer: six findings gone, two gained where two
  differently named variables spied one member.
- **`no-vacuous-absence-assertion` did not count this library's own stream assertions.**
  `await expectCompletion(source$)` beside `expect(next).not.toHaveBeenCalled()` fails on a source
  that never completes, and was reported as a test silence satisfies. `expectEmission`,
  `expectEmissions`, `expectCompletion` and `expectError` now count as the positive sibling.
- **`prefer-settle-dynamic-import` reported a namespace taken to be read.**
  `const api = await import('./index')` as the first statement of a test, or
  `ns = await import('@scope/lib')` opening a `beforeEach` that then spies on the module, waits on no
  continuation — nothing in that callback has run yet. A namespace bound as the first statement of
  a test or a hook is now left alone; a bare `await import(…)` there is still reported.
- **`no-reflect-member-access` reported the environment under a name of the spec's own.**
  `let win: Window` holding an injected `WINDOW` token is the window, and `Reflect.get(win, 'kinfo')`
  is the idiom the rule leaves alone on `window` itself. A binding declared as `Window`,
  `typeof globalThis` or an intersection with either is now read as the environment. A
  `Reflect.set` onto an object literal the spec built gets a message of its own — the key belongs in
  the literal, and a value outside the type on purpose takes a cast on the value, not on the object.
- **`no-mock-cast` did not say why the cast usually went in.** On `(spy.m.mockReturnValue as Mock)(…)`
  the message now names `Spy<Service, { overload: { method: 'first' } }>`: an overloaded method is
  typed against its last signature, which on a generated client is the `observe: 'events'` one.
- **A fix or suggestion that adds an import put it above the file's first line.** In a file whose
  only `vitest-auto-spy` import is a subpath entry, `prefer-settle-dynamic-import` and
  `prefer-create-mock` wrote `import { … } from 'vitest-auto-spy'` above `@angular/core/testing`,
  outside its group, and `import/order` reported the line on the next run — 14 errors across ten
  files of the consumer. Every rule that adds an import now writes it directly above the file's
  first import of the same package that sorts after it (or its last one), and at the top only when
  the file has none.
- **`createMock<T>` demanded all of an `Error`-shaped `T`.** `DeepPartial` handed `Error` back
  untouched, and the check is structural, so an `HttpErrorResponse` or a class extending `Error`
  took no partial at all: the fixture `prefer-create-mock` suggests for
  `{ status: 500, … } as HttpErrorResponse` failed both type gates on `name`, `ok`, `headers`, `url`
  and `type`, and so did `createMock<Error>({})`. `Error` is now mapped like any other object — it
  has no methods to lose — and a real instance is still accepted at every level.

### Size

`/angular-router` **9.05 → 9.37 kB** min+gzip (+325 B, +3.6 %): the query-aware `path()` and the
error it raises when `SpyLocation`'s history shape moves. The error helper was split out of the
Angular-internals probes for it, so the entry pulls the message builder and not the probes —
that took the growth down from +356 B and the cold-import graph from +2.7 kB to +1.5 kB, and trimmed
`/bun-angular` by 17 B on the way. `/angular/diagnostics` 5.91 → 6.04 kB (+127 B, +2.1 %) for
`ignoreCancelled`. Every other runtime entry is byte-identical to 5.23.0, and heap per spied method
is unchanged at 2.92 kB.

`/eslint-plugin` **47.24 → 48.62 kB** min+gzip (+1.38 kB, +2.9 %) for the rule repairs above — the
`beforeEach` chain walk and `configFile` of `no-redundant-mock-reset` the most of it; a lint-time
entry no test run imports.

## [5.23.0] - 2026-09-21

**Eight lint rules, which take the plugin to forty-eight.** Six of them report a test that is green
and should not be: a test every assertion of which the stream never emitting already satisfies
(`no-vacuous-absence-assertion`), a test that calls the spied method itself and then asserts the call
(`no-self-called-spy`), a bare `toHaveBeenCalled()` where the file itself says the arguments are the
point (`no-unasserted-argument`), a fixture cast past the compiler (`prefer-create-mock`), a `Mock`
cast that takes the signature off a spy that already had one (`no-mock-cast`), and a private member
reached through `Reflect`, where a rename leaves the spec writing a dead property
(`no-reflect-member-access`). The other two report a line that is read wrong: `await import(…)` in a
test body, which waits for the module rather than for the handler that was loading it
(`prefer-settle-dynamic-import`), and a mock reset in a hook the runner already performs
(`no-redundant-mock-reset`). Every one of them was measured on the same 2 032-file Angular consumer
before it shipped — 1 940 findings in all — and the two whose repair is a migration rather than an
edit are the two that ship at `warn`.

### Added

- **`no-reflect-member-access`, in `recommended` at `error`.** It reports `Reflect.get(subject,
  'member')` and `Reflect.set(subject, 'member', value)` where the key is a string literal and the
  subject is a value the file has in hand — a component, a service, a fixture, a double.

  It is the **second door** out of `no-private-member-access`, and the one no compiler stands in.
  `component['x']` at least keeps the member where a type-aware rule can resolve it, which is what
  that rule does with it; `Reflect.get(component, 'x')` takes the name as an ordinary string
  argument, typed `any`, so neither the compiler nor a template gate nor a strict `tsc` pass has an
  opinion about it. The consumer this was measured on opened the door itself — its own
  `no-restricted-syntax` ban on double casts named `Reflect.get` / `Reflect.set` as the sanctioned
  way around the cast.

  **`Reflect.set` is the half that outlives what it tests.** It installs an **own** property over the
  prototype rather than writing the member, so renaming the field in production leaves the spec
  compiling, running, and writing a **dead** property nothing reads, while the
  `expect(spy).not.toHaveBeenCalled()` under it passes forever. Two such sites were found on the
  measured consumer by reading them: the test survives the deletion of the thing it was written for,
  which is the one failure no assertion in it can report.

  **Three messages, one of them with an edit.** A read and a write say different things, and
  `Reflect.set(double, 'prop', value)` — where the name holds something `injectSpy`,
  `provideAutoSpy`, `provideAutoSpyForToken`, `createSpyFromClass` or another of this library's
  factories built — says a third: it patches a double behind the library's back, with no journal
  entry and no restore, so the patch is live for every later test of the file and, under
  `isolate: false`, for every later file of the worker. That one offers a suggestion,
  `mockValueProp(double, 'prop', value)`, which performs the same write and registers the undo with
  `restoreMockedProps()`. A suggestion rather than a `--fix`, for the reason
  `no-object-define-property` is: registering an undo is a change between tests, which is the point
  of the repair and still a change.

  **Syntax and scope only, which is the point rather than a limitation**: this is the shape a suite
  reaches for precisely where the checker would have objected, so a rule that needed the checker
  would be blind to it. Silent on `Reflect.get(window, …)`, `globalThis` and any bare identifier the
  file does not declare — the property the environment's type does not carry is what the idiom is
  for. Silent on a name an `import` introduced, because a module namespace is nobody's subject and
  patching one is `vi.mock`'s business; a namespace a spec assigns to a `let` of its own through
  `await import(…)` is a local binding and **is** reported, which is the binding talking rather than
  an exception. Silent on a computed key, and on `Reflect.apply`, `Reflect.has`,
  `Reflect.deleteProperty` and `Reflect.construct`.

  **Measured on the 2 030-file consumer: 214 sites in 50 files** — 125 reads, 85 writes and 4 of the
  double form; 171 in 33 files under `apps/**` and 43 in 17 under `libs/**`. `error` rather than
  `warn`, and grading it below its twin would be the mistake: `no-private-member-access` is an
  `error`, and a `warn` here would make `Reflect.get` the sanctioned way to silence it — the rule
  would create the incentive it exists to remove.

- **`no-self-called-spy`, in `recommended` at `error`.** It reports a test that calls the spied
  method itself and then asserts that it was called:

  ```ts
  it('relays subscribeClick from children', () => {
    const emitSpy = vi.spyOn(component.subscribeClick, 'emit');
    component.subscribeClick.emit(payload); // the test makes its own assertion true
    expect(emitSpy).toHaveBeenCalledWith(payload);
  });
  ```

  Nothing about the component is under test: the assertion proves that `EventEmitter.emit` calls
  `EventEmitter.emit`. Delete the `(subscribeClick)="…"` binding the title names and the test stays
  green — it survives the removal of the behaviour it claims to check, which is the one failure it
  cannot report.

  **Order is the whole rule.** The same three shapes in another order are ordinary arrangement, so a
  finding needs the spy installed first, the direct call after it, and a positive `toHaveBeenCalled*`
  after that — three ranges in order, inside one test body. Without that check the measured consumer
  produced a false positive immediately: a `service.updateSectionState(…)` written *above* its own
  `vi.spyOn(service, 'updateSectionState')`.

  **Two more discriminations came out of the measurement**, and both are the spec saying in its own
  text that the call is not what its assertion reads. A `mockClear` / `mockReset` / `mockRestore` /
  `vi.clearAllMocks()` between the two drops the record the call left — five sites in one
  navigation-switch file were exactly that. And a matcher that pins the arguments pins *which* call
  it means: `expect(component.scale.set).toHaveBeenCalledWith(3)` under an arranging
  `component.scale.set(2)` cannot be satisfied by that line. The argument check compares source text,
  so it errs quiet.

  Also silent on a negated assertion and `toHaveBeenCalledTimes(0)` ("it was not called" is not made
  true by a call), on a call to a different member than the one spied (the ordinary delegation test),
  on a call made from inside a callback rather than by the test body, and on a spy installed in a
  hook, which is shared by every test of its block.

  **It is a quiet rule, and that is said out loud: 5 sites in 3 files** on the 2 030-file consumer —
  three `EventEmitter.emit` relays in one component spec and two more of the same shape elsewhere.
  That is below the bar a count would set, and it is not what the rule is in `recommended` for: it
  costs a suite that drives the production path nothing, and what it catches is a test with no
  subject in it at all. No `--fix` and no suggestion — the repair is to drive whatever should make
  the call, which is a judgement about what the test meant.
- **`no-redundant-mock-reset`, in `recommended` at `error` — and silent until it knows the
  configuration.** It reports a mock reset written inside a `beforeEach` / `afterEach` /
  `beforeAll` / `afterAll` that the runner is already configured to perform between tests:
  `vi.clearAllMocks()`, `vi.resetAllMocks()`, `vi.restoreAllMocks()` and the per-mock
  `mockClear()` / `mockReset()` / `mockRestore()`. Vitest resets in `onBeforeTryTask`, which runs
  ahead of every test's `beforeEach` chain and never after a test, so a reset opening a `beforeEach`
  does again what the runner has just done (the `afterEach` / `afterAll` half of this was wrong, and
  is withdrawn in 5.24.0) — and the line is not free: it reads as the thing
  keeping the suite honest, so nobody deletes it, and the next author copies it into their hook too.

  **The configuration is the hard part, and the rule refuses to guess at it.** Options first,
  `['error', { clearMocks: true, restoreMocks: true, mockReset: true }]`; failing that, a search
  upwards from the linted file for `vitest.config.*` / `vite.config.*`, read as **text** for a
  `clearMocks: true` and its two siblings — nothing evaluated, no module loaded, because a lint run
  has no business executing a project's config. With neither an option nor a config found, **nothing
  is reported at all**: on the call alone the rule would be wrong in every project that leaves those
  options off, where the hook is the only reset there is.

  **The flag has to match the call, not the family.** The three options are not three grades of one
  thing: `clearMocks` forgets the recorded calls, `mockReset` also drops the implementation, and
  `restoreMocks` puts the original member back — over a population that differs as well, since
  `vi.restoreAllMocks()` walks the spies `vi.spyOn` installed and never reaches a plain `vi.fn()`.
  So a `vi.clearAllMocks()` in a hook is **not** redundant under `restoreMocks: true` alone, and a
  `vi.restoreAllMocks()` is not redundant under `clearMocks: true` alone. Two subsumptions are
  provable and are the only ones used: `vi.resetAllMocks()` resets every registered mock, which
  includes clearing it; and `restoreMocks` covers a per-mock reset where the file shows the receiver
  is a `vi.spyOn` spy.

  **`--fix` is rarer than the report, and the reason is what a one-hook reading would miss.** A
  reset at the top of a hook looks dead, and usually is — but between the runner's reset and that
  line two things can have run: the statements above it in the same hook, and every `beforeEach` of
  every enclosing `describe`, which the hook cannot see. Both touch mocks, and the reset wipes what
  they did; deleting it lets a seed survive into the test, which is a change of behaviour rather
  than a cleanup. So the edit is applied only where the file shows nothing could have run in
  between — the first statement of a `beforeEach`, in a file holding no other `beforeEach` and no
  `beforeAll` — and everything else is a suggestion. When the deletion empties the hook, the hook
  goes with it.

  **A reset in the middle of a test body is never reported.** There it separates one arrangement
  from the next inside one test, and no runner option does that. Measured on an Angular monorepo of
  2 032 spec files against the `{ clearMocks: true, restoreMocks: true }` its runner config actually
  sets: **202 reports in 167 files** — 19 of them carrying the edit, 183 a suggestion — and **zero**
  of the 445 mid-test resets in 132 files, verified by re-parsing every reported location rather
  than by reading the rule. That suite is also where the search's limit is on display: its runner
  config is `tools/unit-test-bench/vitest-runner.config.ts`, chosen by the `@angular/build:unit-test`
  builder, so the upward search misses it entirely and the option is what makes the rule work
  there — the honest trade, not a defect.

- **`no-unasserted-argument`, in `recommended` at `warn`.** It reports a bare
  `expect(spy).toHaveBeenCalled()` where the **file itself** shows the arguments are what the test
  is about, on one of two readings: the same subject is pinned with `toHaveBeenCalledWith(…)` in
  another test of the same file, or the test's title says `with` and its body asserts nothing but
  bare calls. Two subjects are one subject when the source text handed to `expect()` matches,
  whitespace aside — so `expect(api.load)` and `expect(loadSpy)` are two, which misses findings and
  invents none.

  **Narrow on purpose, because the blunt version already exists.** `vitest/prefer-called-with`
  reports every bare `toHaveBeenCalled`; it is not in its plugin's `recommended`, and on the
  2 032-file suite above it reports **1 941 times across 360 files** — a number nobody acts on. The
  two readings here report **175 times in 90 files** on the same tree, 151 on the first and 24 on
  the second. The strongest single pair is two tests in one file with identical bodies whose titles
  differ only in which argument the call is said to carry: the difference the titles promise does
  not exist in the code.

  Never reported: `expect(spy).not.toHaveBeenCalled()`, which is a claim about the call rather than
  about its arguments; `toHaveBeenCalledTimes` and the other counting matchers; and, under the
  second reading, a bare call standing beside any assertion that is not another bare call. `warn`
  rather than `error` because of what the repair needs — the argument list the test should have
  named is the one thing the rule cannot supply, and every `error` in this plugin either carries an
  edit or names a helper.

- **`no-vacuous-absence-assertion`, in `recommended` at `error`.** It reports a test **every**
  assertion of which is satisfied by the stream under it never emitting — the value asserted on
  being a `const` / `let` the test declared and only a `subscribe` callback writes, or a `vi.fn()`
  the test hands straight to `subscribe`:

  ```ts
  it('yields an empty list when no sub-genre resolved to an address', () => {
    let chips: GenreChip[] = [];

    load$(quickLinks).subscribe((result) => (chips = result));

    expect(chips).toEqual([]);
    expect(catalog.getSectionById).not.toHaveBeenCalled();
  });
  ```

  `chips` is written by one thing, and both assertions hold on the value its *declaration* left
  there. So the test passes whether the stream produced an empty list or produced nothing at all,
  and those are not the same claim: the first is the behaviour the title names, the second is a
  stream that is broken. `expectNoEmission` has been in the package since 5.3.0 and says the first
  one out loud; nothing pointed at it.

  **Proved by mutation, twice.** On an Angular monorepo of 2 030 spec files, the production source
  of the file above was replaced with one that never emits: three of its siblings failed and this
  test stayed green. The same swap in a promo-banner service failed four tests and left two, both of
  this shape. Two tests further down that same file capture into
  `let chips: … | null = null` and assert `toEqual([])`, which *does* fail on silence — the author
  knew the idiom and did not apply it everywhere, which is what a linter is for. The rule reports
  **39 times across 33 files** there, 22 of them a written capture and 17 a `vi.fn()` handed to
  `subscribe`.

  **What silence satisfies is read literally, not by matcher family.** The initialiser is compared
  as source text (`'undefined'` for a `let` with none), so an equality matcher repeating it holds;
  `toBeUndefined` / `not.toBeDefined` hold on `undefined`, `toBeNull` on `null`, `toBeFalsy` /
  `not.toBeTruthy` on any falsy literal, `toHaveLength(0)` on `[]` or `''`, and
  `not.toHaveBeenCalled` / `not.toHaveBeenCalledWith` / `toHaveBeenCalledTimes(0)` on any subject.
  `toBeNull()` on a `let` with no initialiser is therefore **not** reported: `undefined` is not
  `null`, and that assertion does fail.

  **One assertion that could fail silences the rule**, and that is the condition the whole design
  rests on: it is what leaves alone the shape the same suite writes 58 times in 21 files — assert
  the absence, trigger the source, assert the value. It also costs a real finding, a
  `let result: void | undefined` capture beside three `toHaveBeenCalledWith` assertions, and that is
  the trade rather than an oversight: the alternative is reporting a line inside a test that does
  check something, where the repair is a judgement rather than an edit.

  **No `--fix` and no suggestion.** The repair is not an edit at the reported node — it deletes the
  declaration, replaces the subscription with an awaited helper, drops the assertion, makes the
  callback `async` and adds an import — and `expectNoEmission` asserts something *stronger* than the
  line it replaces, so a wrongly accepted suggestion turns a green test red with a message about the
  helper rather than about the code. The message carries the whole repair instead, which is what
  `prefer-stub-response` does for the same reason.

  It is the other half of `no-expect-in-subscribe`: that one reports the assertion a silent stream
  never reaches, this one the assertion a silent stream satisfies.
- **`prefer-create-mock` (`warn` in `recommended`) and `no-mock-cast` (`error`) — two casts that
  keep a fixture compiling while taking it out of the compiler's reach.** They are one defect
  written in two places, which is why they arrive together.

  `prefer-create-mock` reports an object literal under a cast to a named type —
  `{ id: '1', isOffline: false } as Device`, and the `<Device>{ … }` spelling — and names
  `createMock<Device>({ … })`. A cast is not an assignment: `as T` asks whether the two types
  _overlap_, not whether the value is one of them, so the excess-property check is skipped and a key
  `T` does not declare goes through, while in the other direction a required field the fixture never
  sets goes through as well. Both type gates stay silent — that is what the cast is for — and the
  same object is then spread into the expected payload of a call assertion, so the spec pins a key
  the contract does not have. The evidence that found it: a `Device` fixture in a consumer carrying
  `isOffline: false`, where the interface declares eight fields and none of them is that one.
  `createMock<T>` takes a `DeepPartial<T>` and answers a value typed `T` — the fields it does not
  name stay `undefined` at run time exactly as they did under the cast, and the excess key becomes a
  compile error on the literal.

  `no-mock-cast` reports a cast to Vitest's `Mock` or `MockInstance` over a **member access** —
  `TestBed.inject(Metrics).send as Mock` — and names `injectSpy(Metrics).send`, which the suggestion
  writes whenever the token is in view (a `TestBed.inject(Token)` on the line, or a name the file
  settled with one). `Mock` with no parameters is `Mock<any>`, so the cast does not add the spy
  surface, it removes the signature: `mockReturnValue` accepts anything from there on and
  `toHaveBeenCalledWith` stops comparing arguments, which leaves the assertion passing when the code
  under test calls the method with the wrong ones. The worse form gets a message of its own —
  `(shelves.getByGid.mockReturnValue as Mock)(of(shelf))` puts the cast on the member that installs
  the answer, so neither the value going in nor the method's own return type is checked by anything.

  **Measured on an Angular monorepo of 2 032 spec files**: 1 200 casts over a literal in 327 files,
  naming 217 distinct types, and 24 casts to `Mock` in 21 files (22 ordinary, 2 of the configuration
  form). Two facts out of the same measurement. **None** of the 1 200 literals contains a `vi.fn()`,
  so neither rule ever collides with `prefer-create-spy-from-class` or `no-structural-double` there:
  those are about collaborators and these are about data. And **529** of the 1 200 sit in a slot that
  already has a type — a call argument, a `nextWith`, a `mockReturnValue` — where the cast is not
  load-bearing but is switching off the check that slot would have done; the message names deleting
  the cast as the first repair there, with `createMock<T>` for whatever partial is left.

  **Why one is `warn` and the other `error`.** Both findings are exact — the value and the type it
  claims are written on the same line — so neither is graded on its evidence. `prefer-create-mock` is
  graded on the migration: accepting the suggestion hands the literal to the compiler, so every
  fixture that has drifted turns red the same day, and 1 200 sites in 327 files is not an upgrade
  anybody lands in one branch. That redness is the finding rather than a side effect, which is the
  argument for shipping the rule and for shipping it as a suggestion behind a `warn`, the same
  reading `prefer-set-inputs` gets. `no-mock-cast` is 24 sites and one sitting.

  **Suggestions, not fixes, in both cases.** `prefer-create-mock` cannot be applied unattended for
  the reason above. `no-mock-cast` cannot for a different one: `injectSpy` answers the double the
  container was *given*, so the rewrite is only right when that double is one this library built —
  a hand-rolled `{ provide: X, useValue: { m: vi.fn() } }` turns it into a run-time throw rather
  than a compile error, which is the one failure mode an unattended fix may not have.
  `no-unregistered-inject-spy` is what reports an accepted suggestion that landed on such a double.

  **Syntax only, and narrowed where another rule already speaks.** `prefer-create-mock` stays silent
  on `as const`, on `as unknown` / `as any` and the double cast built from them (the hop through
  `unknown` is there because the compiler refused the single cast, so `createMock<T>` would not
  compile either), on a cast of anything that is not an object literal, on a cast to an inline object
  type, on a literal inside one of this library's own factories, and on the type names other rules
  own — `Response`, `Spy`, and the `Mock` / `Mocked` family. `no-mock-cast` requires the `Mock` to
  resolve to a named import from `vitest` / `@rstest/core` / `bun:test` / `jest`, or to no binding at
  all, so a domain type called `Mock` is never reported.

- **`prefer-settle-dynamic-import`, in `recommended` at `error`.** It reports a dynamic `import()`
  the spec itself waits for inside a test body or a hook — `await import('./thing')`, the
  destructured `const { Thing } = await import('./thing')`, and `import('./thing').then(…)` — and
  names `await settleDynamicImport(() => import('./thing'))`.

  The defect is not the wait; it is **what** is waited for. Production code that lazy-loads on an
  interaction leaves the spec with no promise to hold on to, so the spec loads the same specifier
  itself, and that part works: the registry is shared, so the second `import()` resolves against the
  instance the first one is already loading. What it does not wait for is the handler's own
  continuation — the lines after *its* `await`, the ones that open the dialog, set the signal or
  navigate. Those are queued behind the loader's microtask, so the assertion reads the state one
  turn early. Such a test is green only while the continuation is short enough to have drained by
  accident, and it turns red the day somebody adds a line to it: a flake with no bad line in it.
  `settleDynamicImport(load, turns = 1)` has existed since 5.1.0 and is exactly that `await`
  followed by `flushEventLoop(turns)`; nothing pointed at it.

  **What proves it is the suite that had already half-written the helper.** Measured on an Angular
  monorepo of 2 030 spec files, the rule reports **81 times across 32 files** — and four of those
  reports, in one file, carry a hand-written `await Promise.resolve()` on the line underneath, which
  is `flushEventLoop(1)` spelled out. Eleven further sites of the same shape had already been lifted
  into spec-local helpers named `flushCodeInputChunk`, `settleAccountPickerImport`,
  `settleModalImports`, `settleModalComponentImport` and `flushLazyImport`, two of them with a loop
  of five `await Promise.resolve()` under the import, each with a comment explaining that the module
  loader runs outside the zone and outside fake timers. The suite wrote this helper by hand eleven
  times before the rule existed.

  **Suggestion, not a fix.** The rewrite adds an event-loop turn, which is a change to what the test
  does at run time, and it has to import a name — neither is the "decidable from the file, and a
  wrong guess can only fail to compile" standard the four `--fix` rules here meet. So the edit is
  offered: it wraps the `import()` where it stands and merges `settleDynamicImport` into an existing
  `vitest-auto-spy` import when the file has one.

  **`error`, although it does not arrive at zero.** `prefer-stub-response` shipped silent on the
  consumer that provoked it; this one ships with 81 findings there, and that is still the right
  grade. The two rules graded down — `prefer-render-shallow` and `prefer-set-inputs` — are graded on
  what adoption costs: each is a migration a suite takes file by file. This one is 81 independent
  one-line repairs, every one of them a test that waits for the wrong thing, with the evidence in
  the line and no heuristic in the decision. Which findings block a merge stays one line of config.

  **Syntax only, and deliberately narrow.** The report is made only where the innermost function
  around the `import()` is the runner's own callback (`it` / `test` / `beforeEach` / `beforeAll` /
  `afterEach` / `afterAll`, `.only`, `.skip` and `.each` included). That one reading settles every
  exemption at once, because each shape where the helper would be wrong advice puts a function of
  its own in between: a `vi.mock` / `vi.doMock` factory, a lazy route's `loadComponent` /
  `loadChildren` in a fixture handed to the router, a callback the spec gives the code under test,
  and `settleDynamicImport`'s own `() => import(…)`. It also costs the rule the eleven helpers
  above, and that is the honest limit rather than an oversight: a named function whose body awaits
  an import is written identically whether the spec calls it or the code under test does, and the
  file does not say which.

### Size

`/eslint-plugin` **37.69 → 47.24 kB** min+gzip (+9.55 kB, +25.3 %), and it is the eight rules: measured
by stubbing each module out of the bundle, `absence-assertion` (`no-vacuous-absence-assertion`)
1.79 kB, `fixture-casts` (`prefer-create-mock` + `no-mock-cast`) 1.70 kB, `mock-reset` with its
config reader (`no-redundant-mock-reset`) 1.51 kB, `self-called-spy` 1.24 kB, `reflect-access`
1.15 kB, `called-arguments` (`no-unasserted-argument`) 0.87 kB, `dynamic-import`
(`prefer-settle-dynamic-import`) 0.83 kB — 9.17 kB together, the rest being the registry and the
recommended config. It is a lint-time entry ESLint loads and no test run imports; the `node:fs` read
`no-redundant-mock-reset` adds lives in it alone. Every runtime entry is byte-identical to 5.22.0,
and heap per spied method is unchanged at 2.92 kB.

## [5.22.0] - 2026-09-20

One deliberate reversal of a released contract — `stubResponse({ body: null })` now sends the JSON
literal instead of no body — with a lint rule beside it for the shape it replaces. Beside it,
`createLog()` for call order across collaborators, Angular's own `Location` double, `resolve` and
`title` on the route double, `collectRouterEvents`, and `ignoreCancelled` on the HTTP teardown check.

### Changed

- **`stubResponse({ body: null })` sends the JSON literal `null`, where it used to send no body at
  all.** This is a behaviour change to a documented contract, and it is deliberate: `null` was the
  one JSON literal that did not round-trip. `0`, `false`, `[]`, `{}` and every plain object went out
  as JSON and came back from `.json()`; `null` fell through `isJsonBody` — `typeof null === 'object'`
  — into the "not JSON" branch, where `body ?? null` sent nothing, so `.json()` threw
  `SyntaxError: Unexpected end of JSON input` and `body: null` was indistinguishable from omitting
  the field. That is a trap rather than a preference: a reader who has watched `body: 0` work has no
  reason to expect this one to behave differently, and nothing said so.

  What found it is the shape a backend really answers. A consumer's spec covers "the backend
  answered an empty login", which on the wire is the literal `null` — the production guard parses
  the body and throws on it. Converted to `stubResponse({ body })` the test went red on
  `TypeError: Cannot read properties of undefined (reading 'indexOf')`, raised while parsing an
  empty body: an error the spec never asserted, about a branch that was not the one under test. The
  workaround there was to serialise by hand — `stubResponse({ body: JSON.stringify(value), headers:
  { 'content-type': 'application/json' } })` — which works, because a string body is sent as it is,
  and which puts back by hand the one thing `stubResponse` exists to get right.

  **Migration.** "No body" is `undefined` or an omitted `body`, which is the spelling every caller
  already reaches for; that is what leaves `null` free to mean what it means in JSON. A spec that
  relied on `null` meaning "no body" drops the field. The realistic breakage is narrow: such a
  caller got an empty body and now gets `"null"` with an `application/json` content type — almost
  certainly what they wanted, since `.json()` threw on the old one. The one case that fails loudly
  instead of quietly changing is `{ body: null, status: 204 }` (205 and 304 likewise): those
  statuses carry no body, so `stubResponse` throws by name — `was given body: null with status 204,
  which carries no body` — rather than letting the constructor raise "Response with null body status
  cannot have body" about a field whose old meaning was the opposite of a body.

### Added

- **`prefer-stub-response`, in `recommended` at `error`.** It reports a `Response` written by hand
  for a stubbed `fetch`: an object literal cast to `Response` (`as Response`, the
  `as unknown as Response` spelling reached for when the single cast stops compiling, and
  `<Response>{ … }`), or a `createMock<Response>(…)` / `createAutoMock<Response>(…)` call. Such a
  literal answers the two or three members its author thought of and `undefined` for the rest —
  `status`, `statusText`, `headers`, `url`, `text()`, `arrayBuffer()`, `clone()` — and the cast is
  what makes that compile as well as what hides it: the code under test branches on a value the real
  response could never have produced, and the test is green on a path that does not exist. It is the
  defect `strict` exists to catch, except that a plain object literal is not a double the library
  knows about, so no guard was watching.

  Both shapes are **visible in the syntax**, so the rule needs no type information — the same
  footing `no-sync-testbed-await` stands on. One discrimination keeps it honest: `Response` has to
  resolve to the **global**. A name the file imports (`import { type Response } from 'express'`) or
  declares itself (a generated client's envelope, a domain type of the same name) has a binding with
  a definition and is never reported, because `stubResponse` builds the wrong object for those and
  naming it would be wrong advice. A binding with no definitions counts as the global, which is what
  `languageOptions.globals` puts in scope for a project that declares its environment.

  `error` rather than a graded severity, for the reason `no-hand-assigned-global` is: the evidence
  is the line, the repair is a helper this package ships, and there is no migration to gate. It also
  arrives the way a rule wants to — the consumer that provoked it had already converted its three
  `fetch` specs by hand, so on the day it ships it reports **zero** there.

- **`createLog()` — the order of calls across collaborators, as one comparable value.** A spy
  answers whether its one method ran; order lives *between* the spies, and the shapes available for
  it degrade quickly — one `toHaveBeenCalled` per spy passes in any of the six orders three calls can
  arrive in, and `toHaveBeenCalledBefore` pins it pairwise with a chain that grows with the square of
  the collaborators. `createLog<'drop-cache' | 'flush-telemetry'>()` hands back the journal
  (`add`, `fn(value)` for a labelled callback, `clear`, `items`, `result()` — entries joined with
  `'; '`), a spec hands `log.fn(…)` to every collaborator, and the assertion is one line naming the
  whole sequence, failing with the order that actually ran. `T` is a string union on purpose, so a
  step nobody declared is a compile error rather than a typo the journal records. Ported from
  Angular's own `Log`, which the framework keeps three copies of across core, router and forms;
  nothing in the module imports a runner, so the same journal works on Vitest, `bun test` and
  `node:test`.

- **`provideLocationDouble()` / `injectLocationDouble()` / `createLocationDouble()` — Angular's own
  `Location` double, in the family shape.** Angular ships the answer to "where did the redirect
  land, what did the back button do" — `SpyLocation`, with a real history array, a `urlChanges`
  journal for assertions, and `simulateUrlPop()` / `simulateHashChange()` for the browser's half of
  the contract — and this wraps it rather than rival it: `provideLocationDouble()` provides it with
  `MockLocationStrategy` in one line, and `injectLocationDouble()` names the instance that won when
  the double is not what the injector hands out. That failure is the quiet one worth naming:
  `Location` is `providedIn: 'root'`, so a spec that forgot the provider gets the platform's real
  `Location` and nothing a test does to it lands anywhere. Lives in `vitest-auto-spy/angular-router`
  beside the route and the router — the URL family — and adds no peer of its own:
  `@angular/router` already depends on `@angular/common`, whose testing classes the double wraps.

  **The weight.** `/angular-router` goes from 8.49 kB to 9.05 kB min+gzip — **+0.56 kB, +6.5 %** —
  for this double, `collectRouterEvents` and the `resolve` / `title` fields together; the double is
  the largest of the three at 975 B measured on its own, and less than that inside the entry, which
  already imports what it wraps. It is paid only by a spec that imports this entry: the core is
  +0.07 kB (+0.3 %), `/angular` did not move at all, and `SpyLocation` appears in
  `dist/angular-router.js` and in no other chunk.

- **`resolve` and `title` on `ActivatedRouteInit`.** A route's snapshot carries a resolved-data
  record in its own field, and a title inside `data` under a symbol `@angular/router` never exports
  — so `snapshot.title` read `undefined` for every double-built route, and a `TitleStrategy` spec
  had nowhere to put its title. `provideActivatedRoute({ title: 'Product 7', resolve: { product:
  productResolver } })` answers `route.snapshot.title` with the string and keeps the resolve record
  where Angular keeps it. The `RouteTitleKey` symbol is learned from the installed router's own
  title getter — handed a recording proxy, asked once — rather than guessed, and a router major that
  stops carrying titles in `data` fails the wiring check with the member named, as a constructor
  reordering already does.

- **`emitNavigation()` resolves.** It was fire-and-forget; now it returns a promise resolved once
  the event has been delivered and a navigation it ended is back to `null` — the moment `navigate()`
  resolves in an application. The work is synchronous, so a caller that ignores the promise sees the
  same state on the next line; a spec that `await`s it reads a settled router without guessing how
  many ticks that takes.

- **`collectRouterEvents(events)` — the sequence of router events in one assertion.** Angular's own
  integration specs collect `router.events` into an array and assert it with pairs of
  `[EventClass, url]`; the same idiom by hand in a consumer spec is an array, a subscription and a
  pile of `instanceof` checks that say nothing until read back. The recording starts empty (the
  double's `events` is a `BehaviorSubject`, and its seed is where the router stands, not something
  it emitted), ends with the test that started it, and `expect([[NavigationStart, '/checkout'],
  [NavigationEnd, '/checkout']])` fails naming the event and the URL that was there instead.

- **`verifyNoPendingRequests({ ignoreCancelled })`, and the same opt-in on
  `verifyOnTeardown`.** `HttpTestingController.verify()` has taken `{ ignoreCancelled }` since
  Angular 5 — a request the code under test cancelled, by unsubscribing, is taken but no longer held
  against the test — and `provideHttpTesting({ verifyOnTeardown: { ignoreCancelled: true } })` now
  threads the same opt-in to the end-of-test check, where a suite that turned the check off entirely
  to let one unsubscribed `httpResource()` through was throwing away the guarantee for every other
  test. Predicate matchers in a failure message also name the predicate now
  (`a predicate (wantsProductList)`), where every predicate in the file read identically.
  `/angular-http` grows 3.37 kB → 3.48 kB min+gzip (**+0.11 kB, +3.3 %**) for both — a percentage
  that is large only because the entry is small; the same bytes are 0.3 % of the core.

## [5.21.1] - 2026-09-20

Three repairs the 5.21.0 Angular split left behind, every one of them silent: `doctor` could not
see an import from the new companion entries at all, so the migration it makes mandatory went
unchecked in the direction the split makes easy to get wrong; the property-mock journal warned the
next spec file about patches a spec had already taken off; and the `sideEffects` manifest called two
of the three new entries pure, which lets a bundler drop the mock adapter or the compiler import.

### Fixed

- **`doctor` could not see an import from the three new Angular companions at all.** The specifier
  group of the CLI's import scanner accepted one path segment — `vitest-auto-spy/angular` — so
  `vitest-auto-spy/angular/diagnostics`, `/angular/doubles` and `/angular/matchers` matched nothing
  and every import from them was invisible. The table already knew the entries and the repair text
  already named them; only the scanner was behind, which is why the migration direction worked and
  its opposite did not: `import { provideAutoSpy } from 'vitest-auto-spy/angular/doubles'` — the
  mistake the split makes easy, since that entry registers the mock adapter and sits next to the
  doubles a spec already imports — went unreported although the entry exports no such name. It is a
  `helper-from-wrong-entry` error again, and `no-unawaited-helper` reads the same scanner, where the
  blindness was latent because no awaitable helper lives on a nested entry today.
- **The `mock*Prop` journal warning counted patches that had already been taken off.** The per-patch
  undo marks its entry rather than splicing it out of the journal, which keeps a spec that stubs in a
  loop from going quadratic — so a file that restores every patch by hand, the documented shape for a
  suite with no `setupAutoSpy`, left a non-empty journal holding nothing. The next file of the worker
  was then told that _N_ patches "are still in the journal", that "the patches are still on their
  objects" and to call `restoreMockedProps()`; all three were false, and the sweep it named had
  nothing to put back. Only patches still in place are counted now, which is how `countMockedProps()`
  has always read the same journal.
- **`sideEffects` did not name two of the three new entries.** `vitest-auto-spy/angular/doubles`
  registers the mock adapter at module scope and `/angular/matchers` imports `@angular/compiler` for
  its own side effect, and the manifest called both pure — while `angular.js`, which does the same
  registration, was listed. A bundler honouring the field may drop such a module, and the mock
  adapter or the compiler goes with it. `check-dist.mjs` could not catch it: its rule is about a dist
  file reached only by a bare relative import, not about an entry's own top-level statements, so the
  manifest suite now asserts the property directly over every ESM entry in `exports`.

### Documentation

- **The Angular split was dated to a `6.0`** on every surface — the docs site and its Russian
  translation, `README.md`, `AGENTS.md`, the API page, `llms-full.txt` and the CLI pages — because the
  move was written up before the automation decided the version. It shipped in 5.21.0, a minor, and
  every surface now says so.

## [5.21.0] - 2026-09-20

**Breaking, and worth it: the diagnostics, doubles and matcher registrars left
`vitest-auto-spy/angular` for three narrow companion entries** — `angular/diagnostics`,
`angular/doubles`, `angular/matchers` — so a spec importing `provideAutoSpy` stops evaluating the
TestBed instrumentation and the Material dialog doubles it never calls. `/angular` loses 14.3 % of
its min+gzip size and 25 kB of its module graph; migration is one import line per group, mapped
under **Removed** below.

### Added

- **`vitest-auto-spy/angular/diagnostics`, `/angular/doubles` and `/angular/matchers`** — three
  narrow Angular companion entries under the same rule as `/angular-http` and `/angular-router`:
  helpers a setup file names once, not ones a spec imports from every file. The diagnostics entry
  carries `enableAngularDiagnostics` and the whole `TestBed` timing family, the doubles entry the
  Material dialog trio and the `Window`/`Document` platform doubles (it registers the mock adapter,
  so its doubles spy out of the box), the matchers entry the three `register*Matchers` calls. None
  of them re-exports the core — they sit next to `vitest-auto-spy/angular`, not in front of it.
- **A property-mock journal that survives into the next spec file is now reported.** The `mock*Prop`
  helpers keep every patch — its object and the original descriptor — in a journal on `globalThis`
  until `restoreMockedProps()` sweeps it, and a suite that never installed `setupAutoSpy()` held all
  of it for the worker's life without a word. The journal now warns once per file transition while
  the entries are still being held: how many patches, which file most recently added them, and the
  two ways out — the sweep or the setup. Swept journals and in-file accumulation stay silent.
- **Registered spy defaults no longer outlive the class they were registered for.** The shared
  registry on `globalThis` keyed its entries strongly, so every `registerAutoSpyDefaults(Class, …)`
  held the class and its config for the worker's life even after the last spec touching it was done.
  The keys are now weak — a default lives exactly as long as its class or `InjectionToken` — while
  `clearAutoSpyDefaults()` still empties the registry for every copy of the package at once, which is
  what a `Map.clear()` swap would have silently broken for the second bundle a spec imports.

### Removed

- **Breaking: thirty-two exports left `vitest-auto-spy/angular` for three narrow entries.** Every
  entry of this package is deliberately listed in `sideEffects` — minifying the published code costs
  the consumer's bundler its `/* @__PURE__ */` proof — so nothing tree-shakes an entry away, and a
  spec importing `provideAutoSpy` evaluated the whole 193 kB graph, TestBed instrumentation and
  Material dialog doubles included. What moved where:

  | Import from `vitest-auto-spy/angular` | Now import from |
  | --- | --- |
  | `enableAngularDiagnostics`, `disableAngularDiagnostics`, `assertNoPendingRequests`, `assertNoShadowedProviders`, `AngularDiagnosticsOptions` | `vitest-auto-spy/angular/diagnostics` |
  | `enableTestBedDiagnostics`, `disableTestBedDiagnostics`, `instrumentTestBed`, `getTestBedTiming`, `formatSpecTiming`, `reportSpecTiming`, `SpecTiming`, `TestBedDiagnosticsOptions` | `vitest-auto-spy/angular/diagnostics` |
  | `createMatDialogRef`, `injectMatDialogRef`, `provideMatDialogData`, `provideMatDialogRef`, `DialogComponent`, `DialogRefLike`, `DialogResult`, `MatDialogRefDouble`, `MatDialogRefInit` | `vitest-auto-spy/angular/doubles` |
  | `createWindowDouble`, `createDocumentDouble`, `provideWindowDouble`, `provideDocumentDouble`, `PlatformOverrides` | `vitest-auto-spy/angular/doubles` |
  | `registerDirectiveMatchers`, `registerResourceMatchers`, `registerSignalMatchers`, `ResourceLike`, `SignalLike` | `vitest-auto-spy/angular/matchers` |

  The moved groups are setup-file helpers a suite calls once, so for most projects this is three
  import lines in one file. `trackInjections` stays in `vitest-auto-spy/angular`: `createWithAutoSpies`
  needs its module either way, so moving the name would break imports for no bytes back.

  **`doctor` makes the migration mandatory, and says so before a test runs.** Each moved name still
  imported from `/angular` is a `helper-from-wrong-entry` **error** naming the companion to move it
  to, so a repository green on 5.20.0 exits 1 on the upgrade with nothing yet executed — the same
  shape of behaviour change as 5.20.0's `scan-cap-reached`. That is the point of it: the compiler
  covers the spec files a `tsconfig` program reaches, and `doctor` covers the ones it does not, which
  on the consumer suite this was measured against is where the one unmigrated file turned out to be.

  **A breaking change in a minor, deliberately.** The split commit carried no `BREAKING CHANGE:`
  footer, so the automation bumped the minor, and the release went out that way rather than being
  re-tagged: nothing is removed from the package, every moved name is still exported from an entry of
  it, and `doctor` names the one line to change per group before a test runs.

### Size

**`/angular` shrinks 30.7 → 26.3 kB min+gzip (−4.38 kB, −14.3 %)** and its module graph
**193 → 168 kB raw** (72 → 65 source modules): the diagnostics, doubles and matcher code a spec never
calls left for the three narrow entries above. Those carry what moved — `5.90 kB` diagnostics,
`9.64 kB` doubles, `1.68 kB` matchers — loaded by the setup files that ask for them instead of by
every spec file of an Angular project. A cold `import('vitest-auto-spy/angular')` in a fresh process
measures 92 → 65–70 ms, though most of that delta is the Angular JIT work the diagnostics modules
used to trigger, not the library's own bytes.

The two memory changes above reach every core-carrying entry through the shared chunk: **+0.2…+0.4 kB**
each on `.`, `/bun`, `/node`, `/rstest`, `/react`, `/vue`, `/svelte` and `/setup` (the journal's
per-entry file stamp and the weak-keyed defaults facade), `/dom-stubs` +0.46 kB on chunk attribution.
Nothing else moves by more than 0.13 kB.

## [5.20.0] - 2026-09-19

The `doctor` and `perf` reports, read against a 2 015-file consumer suite: what they print, how wide,
and the four places where the printed numbers or words did not match what was measured.

And the mocking gaps a survey of other libraries turned up: a real object observed instead of
replaced (`passthrough`), a `vi.mock` factory's `vi.fn()` with typed `calledWith` (`adoptMock`),
arrays and unmocked-call failures in `mockDeep`, a real `Response` for a stubbed `fetch`, and
`blockNetwork` no longer switching MSW off.

### Added

- **`--format json` on `doctor` and `perf`.** One JSON document on stdout and nothing else:
  `schema`, `command`, `version`, `cwd`, `exitCode`, `tally` and every finding (`check`, `severity`,
  `file`, `message`, `fix`, `details` without terminal color). `doctor` adds what it scanned;
  `perf` adds `run` (files, tests, wall and CPU milliseconds, the median test and file, the phases),
  `budgets` and `gate` — `status`, how candidates could be `confirmation`-ed, and one verdict row per
  candidate with both readings and its `outcome`. The output of a suite `perf` runs goes to stderr in
  this mode, so stdout stays parseable. `--min-severity` shapes the text only.
- **`perf` says what it judged, against what.** The header adds the tests run and the run's median
  test and file; a `budgets:` line states the body budget and the three a file is held to, with what
  `--max-file-tests` is worth in this run; the phase table carries a bar per phase.
- **The gate prints its verdict as a table** after the confirmation pass: `kind`, `first`, `again`,
  `budget` and `verdict` (`confirmed`, `not reproduced`, `unconfirmed`, `single reading`,
  `over budget`) per candidate, above the findings.
- **`files over budget` carries `over`, `tests` and, with `--baseline`, `vs base`** — how many times
  its recorded share of the run the file takes now, or `new`. Each table title counts every row over
  budget and says when `--top` left some out.
- **`doctor` reports a scan that stopped at its cap** as a `scan-cap-reached` warning. Past 50 000
  files it used to print "No problems found." for files nothing had read. **Behaviour change**: such a
  repository now exits 1 until `VITEST_AUTO_SPY_SCAN_CAP` is raised or `--cwd` narrows the tree.
- **`createSpyFromInstance(obj, { passthrough: true })`** records every call but runs the real method
  until the test configures it — Vitest's spy mode for one object, on every runtime. Built for
  `createSpyFromInstance(TestBed.inject(Service), { passthrough: true })`: the real DI graph, `signal()`
  fields, `ɵprov` and `ngOnDestroy` keep working, because lifecycle hooks, callables with an API of
  their own and classes are left real. Configuring a method takes the whole method over,
  `resetAutoSpy` hands it back; an explicit `strict: true` / `onUnstubbedCall` on the same call is
  refused, a suite-wide strict yields. New type `InstanceSpyConfiguration<T>`.
- **`adoptMock(mock)` — `calledWith` and `resolveWith` on a mock a `vi.mock` factory built.** The
  factory's `vi.fn()` is taken over in place: same object, the calls it already recorded stay, and it
  comes back typed as a function spy of the export's own signature. Nothing changes until the test
  configures it — an unconfigured call answers what the mock answered before — and the configuration
  survives `vi.resetAllMocks()`, `mockReset: true` and `mockRestore()`; `resetAutoSpy` drops it.
  Works on Vitest, Rstest and Bun; `node:test`'s `mock.fn()` is refused with the reason, because it
  cannot report its implementation and `mock.restoreAll()` would silently put it back.
- **`moduleNamespace(actual, { passthrough: true })`.** Every function export of the real module
  becomes a spy that runs the real function until the test configures it — Vitest's
  `vi.mock(path, { spy: true })` with `calledWith` / `resolveWith` on top, on any runner. Classes and
  values stay real.
- **`stubResponse({ body, status, ok, statusText, headers, url })`** in `vitest-auto-spy/setup` — a
  real `Response` for a stubbed `fetch`, built from the environment's own constructor, so
  `vi.fn(async () => stubResponse({ body: user }))` needs no `as Response`. Plain data is sent as JSON
  with `application/json`; an `ok` that disagrees with `status` throws.
- **Arrays in `mockDeep`.** A member read with a numeric index is now a real `Array` of deep mocks:
  `api.page.items[0].title = 'x'` makes `api.page.items` pass `Array.isArray`, with a real `length`,
  working `map` / `filter` / spread / `for…of`, `toEqual` and `toHaveLength`. Nested arrays
  (`m.matrix[0][1]`) work too. The type, `DeepMockProxy<T>`, always said array; the runtime returned
  a function node whose `length` was an arity and whose `map` was a spy that returned `undefined`. A
  seed or an assignment still wins. `resetAutoSpy` / `using` reset the elements. A handle read before
  the first index stays a node.
- **`mockDeep(overrides, { fallbackMockImplementation })`.** Answers a call on any node nobody
  configured, usually by throwing, so an unmocked query fails at its call site. The precedence is
  fixed: the node's configuration, then the fallback, then `selfReturning`, which still chains when
  the fallback returns `undefined`. The options are the **second** argument; the vitest-mock-extended
  spelling `mockDeep({ fallbackMockImplementation })` is a compile error.
- **ESLint rule `no-hand-assigned-global`** (`error` in `recommended`, the thirty-ninth). Reports
  `global.fetch = vi.fn(…)` and any other double assigned straight to a global (`global`,
  `globalThis`, `self`, `window`) that the file never puts back in `afterEach` / `afterAll` /
  `onTestFinished`. None of the runner's cleanups reach a bare assignment, so the fake answers every
  later test of the file, and under `isolate: false` every later file of the worker. The message
  names the repair for the global: `mockValueProp(globalThis, 'fetch', …)` or `vi.stubGlobal` with
  `unstubGlobals` for `fetch` / `XMLHttpRequest` / `WebSocket` / `EventSource` (plus `blockNetwork()`
  for a spec that only has to stay offline), `stubWebStorage()` for `localStorage` /
  `sessionStorage`, and `mockValueProp` for anything else. A restore written inside the test instead
  of a hook is reported too, because the first red assertion skips it.

### Changed

- **One cause is printed once.** Findings of one check with one fix are a single block — the message
  once when every place says the same, each file's own line otherwise, the fix once. On the consumer
  suite, six identical `tsconfig-glob-matches-nothing` notes went from 23 lines to 11; twelve
  `perf-import-barrel` notes, whose messages differ, from 47 to 40 even with every message wrapped to
  80 columns. A finding with evidence or without a file is never folded.
  The first line of every finding still starts at column 0 with `error`, `warn` or `info`, and every
  other line is indented.
- **Prose is wrapped to the reader.** The terminal's width, else `COLUMNS`, else 80 columns for a pipe
  or a CI log, capped at 120; a path or a URL is never cut.
- **Tables put the numbers first and the path last, whole.** They used to cut a path in the middle to
  fit a 140-column layout, which left a CI log with paths nobody could copy.
- **Color follows the terminal.** Off for a pipe or a file unless `FORCE_COLOR` is set; `NO_COLOR`,
  `FORCE_COLOR=0` and `TERM=dumb` still turn it off. A harness that captures the output and repaints
  it line by line no longer gets escapes nested inside its own.
- **One tally, at the end of the report.** `perf` printed one after the advice and another after the
  gate, and none at all after baseline regressions without `--gate`. `doctor` now ends in the tally
  on a clean run too. When `--min-severity` hid findings the line says how many:
  `0 errors, 0 warnings, 6 notes (6 not shown: --min-severity warning)`. It still starts with
  `N errors, N warnings, N notes`.
- **`createSpyFromInstance(obj, { onlyMethodsToSpyOn })` keeps the rest of the object real, the
  registration included.** 5.19.0 merged the class's `registerAutoSpyDefaults` registration under the
  call, so `registerAutoSpyDefaults(Router, { gettersToSpyOn: ['url'] })` replaced the live `url` of a
  real router the spec had asked to spy one method on, and production code read `undefined` from it.
  With an only-list at the call site the registration now contributes `strict`, `onUnstubbedCall`,
  `onUnstubbedRead` and the `returns` / `selfReturning` entries of the listed methods, and nothing
  else: no accessor, no other method, no `overrides`. `createSpyFromClass` is unchanged — a built double
  has no real members to keep. **Behaviour change**, in the direction the call site already asked for.
- A `mockDeep` member typed as a numeric-keyed dictionary (`Record<number, T>`) becomes an array on
  its first index read. Reads by key keep answering deep mocks; `Array.isArray` and `Object.keys`
  now see an array.

### Fixed

- **`vi.spyOn(double, 'method')` on a method nobody had read threw
  `TypeError: Invalid value used as weak map key`.** A regression in 5.19.0: the lazy placeholder is one
  accessor pair shared by every double and reads its double through `this`, and Vitest reads an
  accessor by calling its getter with no receiver. That read now answers a forwarder, which Vitest wraps
  like a real method: a configured `mockReturnValue` answers, an unconfigured call reaches the double's
  own spy — strict guard included — and `mockRestore()` / `vi.restoreAllMocks()` hand that spy back
  with the calls it recorded. A wrapped method called off its double throws a message naming the fix,
  which is to configure `double.method` directly, since it already is a spy.
- **`injectSpy(GenericClass)` inferred `never` for a class whose constructor takes its own type
  parameter** — `constructor(public data: T, …)`, the shape of most modal refs. With the typed
  `accessorSpies` bag of 5.19.0, `Spy<ModalRef<never>>` stopped assigning to `Spy<ModalRef<unknown>>`
  and every getter spy on it rejected every value. Such a class is now read at its constraint
  (`unknown` when it has none); a class whose constructor does not take the parameter still gets its
  declared default. The default of a **constrained** parameter —
  `ConfigService<T extends Config = Defaults>` — is out of reach through a constructor that takes `T`,
  so that case and any particular instantiation still spell the argument out:
  `injectSpy<ConfigService>(ConfigService)`.
- **`createSpyFromInstance` crashed on a `returns` or `selfReturning` name it had left real** —
  `mockImplementation is not a function`, from an only-list that did not include the name, or from a
  registration's `returns`. The call site's own such name is now reported as a misconfiguration and
  skipped; a registration's is dropped as above.
- **`createMock<T>(undefined)` answering `{}` was undocumented.** It is the same call as
  `createMock<T>()`, and a helper forwarding an optional `overrides` parameter relies on it, so it
  stays; the docs now say so, and that a fixture meaning "no value" passes `undefined` itself.
- **`blockNetwork` switched MSW off.** With `server.listen()` in a `beforeAll` and
  `setupAutoSpy({ blockNetwork: true })`, the `fetch` stub went on over MSW's interceptor and every
  handler for a `fetch` request stopped applying — including Angular's `HttpClient`, whose default
  backend is `fetch`. `fetch` is now left to an applied `@mswjs/interceptors` interceptor (MSW
  `setupServer`, nock 14); `XMLHttpRequest` coexisted already and still fails what MSW does not
  handle. MSW's browser `setupWorker` has not been checked.
- **A false misconfiguration report after `mockReset()`.** `spy.m.mockReturnValue(x)`, then
  `spy.m.mockReset()` (or `vi.resetAllMocks()`), then `spy.m.calledWith(1)…` printed "calledWith()
  was configured … after mockReturnValue() had replaced its dispatch", though the reset had put the
  dispatch back and the `calledWith` answered; under `misconfiguration: 'throw'` it failed correct
  code. The reset now clears the flag.
- **`vi.spyOn` on a `mockDeep` member nobody had read** threw "The property is not defined on the
  function". A node now answers `in` the same way it answers a read, and `vi.spyOn` returns the
  node's own spy.
- **The evidence card compared a candidate against the wrong budget.** For a slow test body or a
  baseline regression it showed the file-total budget, so a confirmed regression read
  `first run 3.00s   budget 20.00s   0.1× over` above a finding that had just failed the run. It now
  shows the candidate's own budget and second reading.
- **Budget flags were ignored without `--gate`.** `perf --max-test-ms 300` drew its tables against the
  1 000 ms default; `--max-test-ms`, `--max-file-ms`, `--max-file-tests`, `--factor` and `--gate-only`
  now draw them either way.
- **"Nothing here would fail --gate" on a red suite.** The gate refuses a run that did not pass, so the
  all-clear now says the suite did not pass and that `--gate` would not judge it.
- **Wording:** `1 test files`, and `re-measuring 1 file on their own`.
- **`--help`** said `doctor` exits 1 "when anything is found" (a note never fails it) and named the
  `--top` tables by the names they had before they became "over budget" tables.

### Documentation

- **Four task recipes, each on its own page.** [Mocking classes](https://asdalexey.github.io/vitest-auto-spy/guides/mocking-classes)
  puts `createSpyFromClass` beside `vi.spyOn(Class.prototype)` and a `vi.mock` factory, with the
  arrow-function-field trap and a class the code under test constructs itself;
  [Mocking localStorage](https://asdalexey.github.io/vitest-auto-spy/guides/mocking-local-storage) is
  `stubWebStorage` against the hand-written double, the package and the `Storage.prototype` spy;
  [Mocking Prisma Client](https://asdalexey.github.io/vitest-auto-spy/guides/mocking-prisma) is a
  typed `mockDeep<PrismaClient>()` with `resolveWith`, `rejectWith`, `resolveWithPerCall`,
  `calledWith`, `fallbackMockImplementation`, `resetAutoSpy` and an interactive `$transaction`, run
  against a generated Prisma 7.10 client; [Storybook stories with auto-spies](https://asdalexey.github.io/vitest-auto-spy/guides/storybook-angular)
  runs Angular stories as Vitest tests with `provideAutoSpy` in `applicationConfig`.
- **React: mocking a custom hook.** `autoMocked<HookResult>()` for the object a hook returns,
  `moduleNamespace` + `assertMocked` on the hooks module, a typed tuple for `[value, loading, error]`
  hooks, and why a factory `vi.fn()`'s return value leaks into the next test.
- **Control helpers: cause and effect.** Why an answer keyed on arguments (`calledWith`) is both a
  stronger and a looser-coupled test than `mockReturnValue` plus a trailing `toHaveBeenCalledWith`.
- **What Vitest's `clearMocks`, `mockReset` and `restoreMocks` do to an auto-spy**, measured on both
  spy engines: the first two reach it exactly as they reach a `vi.fn()`, `mockReset` keeps
  `calledWith` rules, `restoreMocks` never touches it. Next to MSW: `onUnhandledRequest: 'error'` lets
  asset-looking URLs through, and a last `http.all('*', () => HttpResponse.error())` is the hard floor.
- **Bun: nothing is restored between tests** on `bun:test`, and `setupAutoSpy()` is Vitest-only. The
  page now gives the preload that does it (`restoreMockedProps()` + `mock.restore()`), and explains why
  a `mock.module()` belongs in `--preload`. `bun-angular` shows the same preload next to its own.
- **Migrating from jasmine: `mockReset()` brings the call-through back** — on Vitest 5.0.0,
  `vi.spyOn(…).mockImplementation(…)` followed by `mockReset()` runs the real method again.
- **Vitest browser mode:** module namespaces are sealed there, so `vi.spyOn` on an export throws,
  while class and prototype spies (every auto-spy) keep working.
- **Introduction: where an auto-spy sits among stub, spy, mock and fake.**
- **Advice that circulates and is wrong on Vitest**, each line checked on 5.0.0: a `vi.mock` factory
  reading a top-level `const` (hoisting, and no `mock`-prefix exemption), `vi.requireActual`,
  `import { jest } from 'vitest'`, the named `userEvent` import before 14.5, `vi.restoreAllMocks()` to
  undo fake timers, and `global.fetch = vi.fn()` — in `AGENTS.md`, the skill and the agents page.
- **Comparison and Migrating from Suites** re-verified on 2026-09-19: Suites' type-patching
  `postinstall`, the SWC toll a Nest suite pays on Vitest either way, solitary/sociable mapped onto an
  Angular provider list, and `vitest-mock-extended`'s `vitest >=4.0.0` peer range.

### Size

The root entry grows **20.3 → 22.1 kB** min+gzip (+1.79 kB): `mockDeep` arrays and
`fallbackMockImplementation` ~0.43 kB, `createSpyFromInstance` passthrough and the only-list rules
~0.65 kB, `adoptMock` and `moduleNamespace` passthrough ~0.59 kB, the rest ~0.1 kB. `/bun`, `/bun-angular`,
`/node`, `/rstest`, `/react`, `/vue` and `/svelte` carry the same core (+1.74 to +1.79 kB), `/setup` +0.36 kB
for `stubResponse` and the MSW check, `/eslint-plugin` +1.01 kB for the new rule. No entry loads a
module it did not load before.

### Known limitations

- `expect` from `storybook/test` does not recognise this library's method spies
  (`[Function] is not a spy or a call to a spy!`): Storybook's instrumenter wraps any function
  argument without own enumerable keys. Use `expect` from `vitest` in those stories, or
  `setSpyEngine('runner')`. See the Storybook recipe. `@storybook/addon-vitest` 10.6 does not accept
  Vitest 5 yet.
## [5.19.0] - 2026-09-17

An audit of the whole library — the spy core and argument matching, async, RxJS and timers, Angular,
`/setup` and the environment guards, the CLI, the codemod and the lint rules, packaging and the
release path — and the round of repairs it produced. Most of what it found was silent: a matcher that
matched nothing, one key shared by two different values, a guard watching the wrong seam, a release
that never waited for CI. The handful of entries that change what a green spec does are marked
**behaviour change**.

### Added

- **Symbol-keyed methods are discovered and spied.** `createSpyFromClass` and
  `createSpyFromInstance` walk `Reflect.ownKeys`, so a method held behind a `Symbol('refresh')` key
  is a spy like any other, in the eager, lazy and `lazySpies: 'proxy'` modes alike, and
  `resetAutoSpy` sweeps it with the rest. The runtime's own protocol symbols are deliberately left
  alone — every symbol held as a value on `Symbol` itself, plus
  `Symbol.for('nodejs.util.inspect.custom')`: a spy there is not an extra spy but a broken object,
  where `[...double]` stops working, `Symbol.toPrimitive` breaks string coercion, a failure message
  loses its inspector, and `Symbol.dispose` is already `resetAutoSpy`'s. In the proxy mode a symbol
  member is defined on the record itself, because a proxy cannot report from `ownKeys` a key its
  target does not have.

- **`createSpyClass(Class, config, { statics: true })` carries the class's static members.** Static
  functions become function spies, static data is copied as it stands — a `VERSION` is still the
  string it was — and static accessors are skipped, so assembling the double never evaluates a getter
  of the class. Base classes are walked too, and the double's own `calls` / `instances` are never
  overwritten. Off by default, because the option adds members to the double. The static side is not
  typed yet, so a spec that reads it needs a cast; that half is in `TODO.md`.

- **`captureArg({ where })` — a filter that decides the match itself.** With it, `.values` is the
  list of matches. Without it, `.values` and `.captured` hold every candidate the runner offered the
  matcher, which is not the same thing: a captor in the last position only ever sees the calls that
  matched every position before it, and a captor in the first sees calls the assertion went on to
  reject. That is what their documentation says now, too.

- **The codemod parses what it wrote.** Every rewritten file is transpiled with the consumer
  repository's own `typescript` and its syntax diagnostics compared with the input's; a file the run
  would have broken is reported as `codemod-broke-syntax`, left exactly as it was, and the run exits
  1. Where `typescript` cannot be resolved the check is skipped in silence and nothing else changes.

- **`compareTestRuns` counts duplicate test names.** `TestRunSummary` carries `counts` beside
  `names`, so two same-named tests no longer collapse into one: a partial loss prints
  `name (×2 → ×1)` and a name that ran more often than before is reported as added.

- **An Angular internal that moved is named instead of crashing.** One lazy, memoised check per
  worker pins the private shapes this package reads — `_testModuleRef` on the `TestBed` instance, and
  `kind` / `consumers` on a signal node — and the two tuple reads that cannot be checked in advance
  (`ɵcmp.inputs`, `ɵdir.inputs`) fail through the same error. It names the `@angular/core` version,
  the shape and which check stops working, rather than throwing a `TypeError` from inside the
  library. Armed from `mockSignalProp`, `enableAngularDiagnostics()` and `provideHttpTesting()`.

- **`test.concurrent` earns one warning per worker naming what the per-test guards cannot promise.**
  The document snapshot, the stray-console window and the unconfigured-read counter may attribute a
  finding to the neighbouring test; every rollback still happens. The teardown net now remembers per
  test rather than per file, so a concurrent neighbour no longer cancels its sibling's net.

- **`nextWithValues` says when it cannot reach the subscriber it already has.** On an observable
  property whose subject somebody has already subscribed to, replacing the published stream reaches
  nobody at all. It now warns once per property and points at `nextWith()` / `returnSubject()`, or at
  configuring the property before anybody subscribes.

- **`Spy<T, { gettersToSpyOn: [...] }>` keys the `accessorSpies` bag by the configured names.** The
  runtime builds the bag from the two lists alone, but the type used to map over every key of `T`,
  so `spy.accessorSpies.setters.name` compiled on a double with no setter configured and read
  `undefined` at run time. Repeating the lists in the options type argument narrows both halves to
  their union — a declared pair is mirrored, as the runtime mirrors it. Opt-in: the default `Spy<T>`
  and a non-literal `string[]` keep the every-key bag, and the `types:budget` fixture pays nothing
  for the field existing.

- **`./package.json` is in the export map.** A tool resolving `vitest-auto-spy/package.json` — a
  Storybook builder, an Nx plugin, a dependency helper — no longer gets
  `ERR_PACKAGE_PATH_NOT_EXPORTED`.

- **`vitest` is an optional peer.** A `/bun` or `/node` consumer no longer installs the runner it
  never loads. Nothing else moves: the range is still `>=2.1.0`, and a Vitest consumer that has it
  installed is unaffected.

- **`prefer-provide-auto-spy` points an `ActivatedRoute` provider at `provideActivatedRoute()`.**
  `ActivatedRoute` is the one token whose replacement is not `provideAutoSpy`: it keeps `snapshot`,
  `params`, `queryParams`, `data`, `fragment` and `url` in instance fields, so a spy built from its
  prototype has none of them and every read is `undefined` until the spec seeds it one by one. The
  descriptor forms and `TestBed.overrideProvider(ActivatedRoute, …)` now recommend
  `provideActivatedRoute()` from `vitest-auto-spy/angular-router`; what is reported is unchanged,
  only the advice. It also ends the disagreement where two rules looking at one descriptor advised
  opposite things.

### Changed

- **`calledWith` matches an asymmetric matcher wherever it sits, and stops treating different values
  as one.** A config is matched structurally when a string key cannot express it — a matcher or a
  function at any depth — so `calledWith({ id: expect.any(Number) })` and
  `calledWith([expect.any(String)])` match the call they describe, where they used to serialize the
  matcher as data and match nothing at all while `mustBeCalledWith` threw on the _correct_ call. In
  that path `Map` and `Set` compare without regard to order, `Date` by time, `Error` by name and
  message, functions by identity, and symbol keys count. **Behaviour change**, and the direction is
  worth knowing before upgrading: a spec that was green for the wrong reason can now go red. Six
  collisions the string key used to hide are closed — two functions of one name (two anonymous
  callbacks answered for each other), two `Error`s differing only in message, an object key forged to
  look like a key list (`{ 'a:1,b': 2 }` against `{ a: 1, b: 2 }`), symbol-keyed fields, a `Set` or
  `Map` built in another order, and `expect.any(A)` against `expect.any(B)` for two classes of the
  same name, where the second config used to overwrite the first.

- **`resetAutoSpy` drops a pending `mockReturnValueOnce` and an accessor spy's configuration.** It
  now resets the host mock rather than only clearing it, which is what its documentation always
  promised — `vi.resetAllMocks()` behaviour. **Behaviour change**: a spec that leaned on a `Once`
  value surviving the reset will see `undefined`, and a `accessorSpies.getters.x.mockReturnValue(…)`
  set before the reset no longer answers after it. The getter spy stays usable, and `calledWith` is
  still configurable afterwards.

- **`setupFakeTimers(config)` installs the config it was given.** The outer configuration used to
  win, so a nested block, a global-plus-local pair and a suite that had only faked `Date` all got
  something other than what they asked for. The helper now recognises the fakes it installed itself
  by identity, defers only where there is no config to install, and takes the clock over where a
  `Date`-only set is in place. `advanceTimers()` throws when only `Date` is faked, instead of passing
  the `isFakeTimers()` check and silently advancing nothing.

- **The emission helpers subscribe as a subscriber, so a synchronous source is stopped at the value
  that settles the wait.** `expectEmission`, `expectEmissions` and `expectNoEmission` hand RxJS an
  observer it drives as a subscriber and hold it before `subscribe` returns, which is the only way to
  stop a producer that emits synchronously. `of(1).pipe(repeat())` no longer hangs the worker.
  **Behaviour change**: a `tap`, `finalize` or `defer` spy after the accepted value is no longer
  called — where a `toHaveBeenCalledTimes(1)` used to be wrong in the other direction.

- **`expectEmissions(source$, 0)` throws, naming `expectNoEmission`.** Potentially breaking for code
  that wrote `expectEmissions(s, expected.length)` with an empty expectation and read the pass as
  proof of silence.

- **`renderShallow` resolves inputs by the same names `setInputs` does.** Both now go through one
  resolver: an aliased input passed by its class-field name is set instead of being answered with an
  invisible `NG0303`, an input exposed by a `hostDirectives` entry is accepted rather than refused
  with "It declares no inputs at all", and a name the component does not declare fails at the call
  naming the helper. **Behaviour change**: a spec that passed a wrong key used to pass.

- **The resource double is no longer more forgiving than a real resource.** `value()` in the error
  state throws a `ResourceValueError` carrying the original on `cause`, the way Angular's does, and
  the value survives a later resolve; `reload()` answers `false` while the resource is `idle` or
  `loading`, because there is nothing to re-issue. **Behaviour change**: a spec that read `value()`
  after `fail()` now fails.

- **A wrong argument to the resource, focus and directive matchers throws instead of failing.**
  `expect(products.value()).not.toBeLoading()`, `expect(missingEl).not.toHaveFocus()` and
  `expect(undefined).not.toHaveDirectiveApplied(X)` used to pass under `.not` — the shape check
  reported `{ pass: false }`, which `.not` inverts into a green assertion.

- **`accessorSpies.getters` and `.setters` are typed against the member they stand for** —
  `Mock<() => T[K]>` and `Mock<(value: T[K]) => void>`, keeping the call signature the bag always
  had. **Behaviour change for a type-check**: a consumer putting a wrong-typed value into a getter
  spy now gets an error where the bag used to be a bare `Mock`.

- **An unknown flag on a known command is an error with exit code 2**, refused before anything is
  written: `init --dryrun` used to write the files, and `perf --gat` used to pass with no gate at all.
  A `codemod` path that names no file is exit 2 as well, instead of "Nothing left to migrate"; `--list`
  keeps its old behaviour. Absolute and `./`-style paths now resolve against `--cwd`, and
  `*.spec.js` / `*.test.jsx` suites are visited, so a Jest suite written in JavaScript is no longer
  invisible.

- **`jasmine.clock().install()` leaves `Date` real, as jasmine does.** `mockDate()` is what takes it
  over, and it warns when re-installing the clock would drop callbacks that were already scheduled —
  jasmine keeps that schedule.

- **`/setup`, `/node`, `/react`, `/vue` and `/svelte` ship as standalone bundles.** One module per
  entry instead of eleven to fourteen: `/setup` 5.57 → 3.05 ms, root + `/setup` — what a Vitest
  project with a setup file loads in _every_ spec file — 7.03 → 4.93 ms, `/react` 5.46 → 3.09 ms,
  `/node` 3.37 → 1.65 ms, root + `/angular` + `/setup` 7.74 → 5.85 ms (Node 24, a fresh process per
  sample with the peers loaded before the timer, 25 runs, median). On a 700–950-file suite that is
  ~1.5–2.0 s a run from `/setup` alone. What used to rule this out was the mock registry, not the
  bytes, and that argument expired when the stateful modules moved into `dist/shared-state.js`; the
  cost is in **Size and memory** below, and the reversal is recorded in `DECISIONS.md`.

- **The Angular testing environment is remembered per worker.** Under `isolate: false` a setup file
  runs for every spec file, and `setupAngularTestEnv` used to pay `resetTestEnvironment()` plus the
  consumer's initialiser each time. A matching mode is now a no-op — unless the platform is gone,
  which is checked rather than assumed — so "one initialisation, no resets" is finally true.

- **`createSpyFromInstance` honours `registerAutoSpyDefaults` and reports what the class factory
  reports.** The registration of the class the object's `constructor` names is merged under the call
  site's configuration, in the class factory's order; an object literal and a null-prototype
  dictionary resolve none. An `onlyMethodsToSpyOn` name the object has no callable for and a
  `gettersToSpyOn` / `settersToSpyOn` name that is a method are reported — judged against the live
  object, so an arrow-function field counts — where the instance path used to accept both in
  silence. **Behaviour change**: a registration now reaches instance doubles of that class, and under
  `misconfiguration: 'throw'` a wrong name throws.

- **Every runtime message ends in a `Docs:` line.** The warnings and errors that still went out
  without one — `flushEventLoopUntil`, the never-awaited emission waits, `setEmissionTimeout`,
  `expectEmissions(source$, 0)`, `installPerTest`, `stubObserver(...).last` and the three
  `/observer-spy` reader errors — carry the link to their page now, on a line of its own so a
  terminal keeps it clickable, and `createAutoMock`'s misconfiguration report links the by-type page
  instead of the class one. A spec matching
  a whole message with `toThrow('…')` still matches; one comparing it with `toBe` sees the extra
  line.

- **`installProxyZonePatch()` no longer stacks a Proxy layer per spec file.** An explicit call from a
  setup file under `isolate: false` wrapped its own wrapper: 200 layers at 200 files. A re-install is
  a no-op now, and so is its undo.

### Fixed

- **`npm install` fails on Angular 20 and 21 from 5.9.0 on.** The optional `@angular/forms` peer
  was declared `>=22.0.0` for `/signal-forms`, and npm checks an optional peer's range as soon as the
  package is installed. Nearly every Angular app has `@angular/forms`, so the install stopped with
  `ERESOLVE` unless `--legacy-peer-deps` was passed. The peer is now `>=20.0.0` like the other
  Angular peers. `/signal-forms` still needs Angular 22 at runtime, and `packaging.spec.ts` now
  checks every `@angular/*` peer against the lowest major in the CI Angular matrix.

- **Serializing the argument of a call could take a quarter of a second.** A memoised subtree that
  had emitted a back edge was un-memoised for the rest of the walk, so a graph with back edges —
  which is every Angular component graph, every parent-child pair of records — was rendered
  exponentially. A depth-18 graph cost **276 ms → 0.29 ms**; without back edges the same shape was
  1.89 ms for a **10.7 MB** key and is 0.15 ms for an **84 kB** one, because repeated subtrees are now
  budgeted (50 000 characters, charged only for renderings taken from the cache) and a repeat past the
  budget prints as `ClassName{…N}`. An argument nobody shares spends nothing of that budget and is
  rendered whole. The map also remembers, per arity, which positions ever hold an object, so a call
  carrying a component where every config of that arity has a primitive is a miss after one `typeof`
  per argument.

- **One actual argument was serialized once per configured matcher.** A lookup now renders each
  position at most once and asks the matcher positions first, so the cost stopped growing with the
  number of configs: a 200-field record against a refusing matcher went 636 µs → 0.4 µs at eight
  configs (78 µs → 0.3 µs at one), and a depth-12 graph with a back edge 31.7 ms → 1.8 µs at eight.
  The price on the hot path is +10 % on the key of an object argument — about six of those ten points
  are the `getOwnPropertySymbols` that symbol keys cost, the rest the budget check and key quoting —
  and +20 ns on a config holding a matcher. A single primitive argument is unchanged, and
  `bench:vs:fast` still leads every row (`calledWith dispatch` 0.17 µs, 3.01× ahead of the nearest
  third party).

- **`calledWith` handed back a shared chain, so a stored handle configured the wrong call.**
  `const one = spy.load.calledWith(1); const two = spy.load.calledWith(2)` overwrote each other —
  both handles configured the arguments of the latest call. Each `calledWith` / `mustBeCalledWith`
  hands back its own handle now; only the argument map is shared, so `resolveWith`, `nextWith`,
  `failWith` and jasmine's `withArgs` are unaffected.

- **`diffByField` reported a match between plainly different elements.** Only a plain record is
  compared key by key now; a `Date`, a `Map`, a `Set`, a `URL` or a class instance is compared whole
  as "the element", and two records differing only in a symbol-keyed field are reported instead of
  passing. `expect(diffByField(sent, expected)).toBeUndefined()` used to pass on a changed timestamp.

- **`new spy.method()` threw with the library's own source in the message.** The dispatcher was an
  arrow function, so construction failed with
  `TypeError: (...actualArgs) => {…} is not a constructor`. It is an ordinary function now: an SDK
  factory double (`new sdk.Client()`) yields the instance, or the object a
  `calledWith(...).mockReturnValue(...)` configured. Checked on both spy engines.

- **A lazy double held its placeholders in closures, one pair per method per double.** One accessor
  pair per method name is shared across every double of the class and reads through `this`; the first
  materialisation puts that double into dictionary mode with a probe property, without which sharing
  reproduces exactly the regression recorded in `DECISIONS.md`. An untouched 100-method double
  retains **215 B instead of 25 593 B**, and a 300-method one **284 B instead of 70 165 B**; a double
  with three methods called retains 11 883 B instead of 30 535 B. Materialising every method of a
  300-method double is 195 → 144 µs; building one costs 28 % more (33.3 → 42.7 µs), and at 10 to 100
  methods building is inside the noise. A warm read is unchanged — a data property either way.

- **A frozen or sealed double threw on the first read of any method.** Deep-frozen fixtures and
  dev-mode state guards made `materializeMethodSpy` fail with `Cannot redefine property`; the spy is
  kept in a side table for a non-configurable key now, identity holds (`double.load === double.load`)
  and calls are recorded. An object that only had `preventExtensions` called on it still gets an
  ordinary data property.

- **`mockDeep` cached the spy's surface at the first read.** The set of helper names was computed
  once per module, so importing `/rxjs` or `/jasmine` — or calling `setSpyEngine` — after the first
  deep mock was read turned `nextWith` into a child mock rather than a helper. The question is asked
  of the node's own spy on every read now, which is also cheaper than building the set was. Worth
  knowing under `isolate: false`, where the module lives for the whole worker.

- **`overrides` on an abstract class materialised an `accessorSpies` member nobody asked for.** It
  showed up in `Reflect.ownKeys`, in a spread, in snapshots and in `explainSpy`. The bag is read
  through its descriptor now, as the reset and explain paths already did, so the fallback proxy never
  creates it.

- **A null-prototype object was walked as if it had no methods.** `createSpyFromInstance(Object.create(null))`
  and a class built on a null-prototype base are discovered now; the walk stops at `Object.prototype`
  by identity, plus a cross-realm check, so a foreign realm's `Object.prototype` is still left alone.
  `narrow()` no longer throws a `TypeError` on such a value either — it reads the constructor through
  the prototype and labels an unnamed one `Object`.

- **A method typed `any` lost `mockReturnValue` from its `calledWith` chain.** The return type
  matched the promise branch first, so the chain offered `resolveWith` and nothing to set a plain
  value with. `any` has its own branch now and carries both, which is what the runtime always did;
  the chain and its helper bundle are exported as `AddCalledWithAny<Method>` and `AnyReturnHelpers`.

- **`promisify(setTimeout)` threw under `trackStrayTimers`.** The wrapper did not carry
  `Symbol.for('nodejs.util.promisify.custom')` from the original, so a NestJS or Node backend hitting
  the promise-returning twin died with `The "callback" argument must be of type function` — under
  `preset: 'strict'`, which is where the tracker is on. `setInterval` has no such symbol, so the
  check costs nothing.

- **A timer handle cancelled behind the wrappers' back stayed a stray.** `clearTimeout(+handle)`,
  `clearInterval` by number and `handle.close()` all left a false report; cancellation by number and
  by object now find each other, and a handle Node has already destroyed is dropped on read. A
  partial installation of the tracker rolls back completely, so `trackStrayTimers` stays idempotent
  even if one wrapper failed to go on.

- **`withSystemTime` and `mockSystemTime` did not put the clock back under fakes the suite had
  installed.** The undo was a no-op there; it now restores the time the block started from, carrying
  whatever the spec advanced inside it, is idempotent, and does nothing when the block took the fakes
  off itself.

- **The emission watchdog joined the virtual clock under zone.js.** Inside `fakeAsync` a `tick(1500)`
  could reject a wait on `debounceTime(2000)` it was in the middle of advancing; the watchdog takes
  `__zone_symbol__setTimeout` where zone.js left it. `zoneless.stable()` does the same, so a `tick()`
  past its timeout can no longer fail the wait.

- **`{ timeout: Infinity }` failed after 1 ms**, and `setEmissionTimeout` accepted a `NaN` that
  silently disabled every watchdog. A non-finite timeout now means "no watchdog", the delay is clamped
  to the platform maximum, and `NaN` or a negative default throws.

- **A source that cannot be subscribed to, and an `advance` callback that throws, are reported.** The
  first used to be a raw `TypeError`; it is a named failure now, with a separate hint for a promise,
  raised before anything subscribes so no watchdog is left armed. The second used to leave the
  subscription and the watchdog behind — it now tears the subscription down and rejects naming the
  callback, with the original on `cause`.

- **The failure anchor formatted a stack on every call.** Frames are captured and formatted only once
  a failure asks for them: 3.6 → 2.3 µs per helper call at depth 0, 4.6 → 3.2 µs at depth 25, against
  +0.7 µs on the path that does fail. Acceptance is also decided once per emission — `skip` and
  `until` no longer re-scan the buffer (six emissions ask the predicate exactly six times, where they
  used to ask 21 times plus a final pass) — and `expectCompletion` / `expectError` count emissions
  instead of retaining them.

- **`returnSubject().complete()` did not mark the stream closed**, so the next `nextWith` emitted
  into a subject nobody could hear. A subject handed to a spec now reports its own `complete` and
  `error` back to the target, which starts a new stream on the next configuration. `ObserverSpy`'s
  `onComplete()` / `onError()` promises reject when the stream ended the other way instead of hanging
  until the file timeout, and a promise rejected with `undefined` is unwrapped rather than printed as
  `[object Object]`. Retained rejection reasons are capped at 100 while the count stays exact.

- **A reset snapshot that threw cancelled `resetTestingModule`.** A diagnostic failing while it read
  a destroyed injector skipped the reset, and the _next_ test failed with "the test module has
  already been instantiated". The hook is guarded now and the original reset always runs.

- **`mockSignalProp` swapped a read-only signal instead of writing through it.** For a
  `signal().asReadonly()` member the value is written through the node (`signalSetFn`) and the handle
  reads the same node, so a `computed()` that has already read the member — live or not — sees the new
  value, and a rendered template follows. The swap, and the "already read" refusal, are now only for
  `computed()`.

- **`deadSchemas` judged one call of `configureTestingModule` rather than the configuration Angular
  ends up with.** Schemas, declarations and standalone imports are tallied across the test, so a
  schema added in a second call next to a component declared in the first is no longer reported, and
  the reverse order no longer passes in silence.

- **`pendingRequests` did not find the `HttpTestingController` inside a nested testing module.** The
  token is looked up recursively through `ɵinj.imports`, so the usual
  `imports: [SharedTestingModule]` shape works, and a test that resets twice now reports the requests
  of every module it built rather than only the last.

- **The Angular diagnostics saw only the static `TestBed`.** Every static is a one-line delegate to
  the instance, so the configure inspectors (`deadSchemas`, `ngModuleScopes`, the `pendingRequests`
  token read, `shadowedProviders`), the `overrideComponentProvider` verification and the
  `overrideComponent` counter all missed `getTestBed().configureTestingModule(…)` and
  `getTestBed().createComponent(X)`. The instrumentation is on the instance now — once, not twice, so
  nothing is double-counted, and it is removed by deleting the own property rather than writing the
  method back. `overrideTemplate` is counted too. Closes the `TODO.md` entry.

- **`provideHttpTesting()` armed nothing in silence** when the runner state it reads is missing; it
  says so once, on stderr, and names `verifyNoPendingRequests()` as the way to check by hand.

- **`createWindowDouble` bound the constructors it handed out.** `win.Date.now`,
  `win.Promise.resolve`, `win.Object.keys`, `win.Array.isArray` and `win.Number.isFinite` work again,
  `win.Event === window.Event`, and `new win.Event(...)` constructs. Only methods are bound.

- **`createComponentStub` read `'h'` where the input was `'heading'`.** An `ɵcmp.inputs` entry that
  is not the `[property, flags, transform]` tuple this package expects now fails loudly, naming the
  Angular version, instead of indexing a string.

- **`prototypePollution` never saw a key an earlier spec file left behind.** A write made while
  another file was imported, collected or torn down was invisible to every hook of the file that
  tripped over it. The check now runs where `setupAutoSpy()` is executed — the one seam before the
  next file is collected — takes the key back off, reports on stderr and never fails the innocent
  file; a key that cannot be deleted is recorded once rather than reported to every file after it. The
  file's own baseline is taken in `beforeAll` and checked after every `afterAll`, so a write made in a
  `beforeAll` or an `afterAll` of the file itself is reported too.

- **The environment guards snapshotted once per test where once per file would do.** `guardGlobals`
  costs **90 → 59 µs a test**, `preset: 'strict'` **95 → 67 µs**, `documentPollution` **29 → 23 µs**
  and the default `setupAutoSpy()` 20 → 19 µs (happy-dom, 10 000 empty tests). `documentPollution`
  shares the `onTestFinished` the teardown net registers anyway instead of adding a second one.

- **`documentPollution: { nodes: true }` walked a live `HTMLCollection`.** A `<head>` of 1 000
  children cost **7.09 ms a test and now costs 0.19 ms** (8.4 → 0.8 ms with `ignoreNodes`, whose
  selector answers are remembered for the test); the walk is `firstElementChild` /
  `nextElementSibling` and the diff a `Set`.

- **The library's own warnings failed the test they were advising.** Under
  `strayConsole: 'throw'` a report from `guardGlobals`, `prototypePollution`, `unconfiguredReads`,
  `swallowedStrictCalls`, the duplicate-install check, the skipped-teardown net, the misconfiguration
  reporter or the DOM-globals copier counted as stray output and failed the test. They write past the
  guard's own sentinel now, while a `vi.spyOn(console, 'warn')` a test installed still absorbs them —
  so suites that assert on warnings are unaffected.

- **`guardGlobals` could not see the patches a Jest-era setup file makes.** `location`, `screen` and
  the prototypes of `Element`, `HTMLElement`, `HTMLCanvasElement`, `HTMLMediaElement`, `Node` and
  `EventTarget` are candidates now, and keys are read with `Reflect.ownKeys`, so symbol keys are seen.
  It still cannot see an **existing** name redefined with `configurable: false`; that is documented
  rather than fixed — a descriptor read per name per test costs more than the rest of the guard
  together.

- **An observer stub's callback received the library's internal record.** The second argument is the
  observer the code under test constructed, with `takeRecords()` on it, and `root`, `rootMargin` and
  `thresholds` read back off the `init` (`rootMargin` defaulting to `'0px 0px 0px 0px'`);
  `instances[i].host` exposes the same object to the spec.

- **`stubMediaElement().set({ ended: true })` left the element playing.** It pauses and fires `pause`
  before `ended` now, and each install starts its elements from its own state, so an element that
  outlives a test takes the new `duration` instead of the previous install's.

- **`moduleNamespace({ default: fn })` replaced the `default` the factory spelled out** with the
  namespace, so a dependency's `mod.default ?? mod` interop probe got the wrong object. The explicit
  `default` is kept, and the type says so.

- **`blockNetwork({ xhr })` called twice answered with the first caller's mode**, so a spec asking
  for the failure branch was served the setup file's empty 200. The last caller wins now. The stubs
  are also no longer re-journalled once installed, so `restoreProps: false` stops growing the restore
  journal for the whole run.

- **The console spies did not survive `vi.resetModules()`.** A new copy of the module took the
  previous copy's spy for the real `console` method, and `restoreConsole()` then installed a dead spy
  for the rest of the worker. The real methods are remembered in a per-worker registry and the spies
  are branded.

- **jasmine compatibility: `withArgs(…).and`, `mapContaining`, the clock and `createSpyObj`.**
  `spy.withArgs(…).and` carries `stub()`, `throwError()` and `resolveTo()`, and `callFake()`,
  `callThrough()` and `returnValues()` throw a message naming the alternative instead of
  `… is not a function` — an argument-bound implementation answers every call, which is not what the
  chain means. `jasmine.mapContaining` compares keys with the runner's equality, as jasmine-core does,
  so an object key and a `jasmine.any(String)` key both work. `jasmine.createSpyObj`'s third argument
  builds spied accessors reachable through `Object.getOwnPropertyDescriptor(obj, name).get`, as
  jasmine documents.

- **Importing the root entry, `/react`, `/svelte`, `/vue` or `/nestjs` replaced a mock adapter another
  entry had already registered.** They register only when there is none, as `/console` and
  `/dom-stubs` already did, so `import 'vitest-auto-spy'` after `vitest-auto-spy/node` no longer
  swaps the `node:test` adapter for Vitest's. `createMatDialogRef` wires its `close` through the
  adapter too, instead of calling Vitest's `mockImplementation` on a spy another engine built. Those entries still import `vitest` and so still do not load on `bun:test` or `node:test` — a
  Nest unit there needs a runner-agnostic entry, which is in `TODO.md`.

- **The codemod read the words of a line comment as imported names.** An import clause carrying
  `// …` was split on the comment's commas, so names nobody imported were "bound", an added name
  landed _inside_ the comment, and dropping one specifier rebuilt the clause and lost aliases and line
  breaks. Clauses are split on the mask now: a new name goes before the comment, and a removed
  specifier takes its own comma and its own trailing comment and nothing else.

- **JSX looked like a regular expression.** The `/` of a self-closing tag opened a literal span that
  ran to the next tag's slash, hiding whatever was between them from every transform and from
  `--verify` — a `.tsx` spec was migrated halfway and reported as clean.

- **More of the codemod's reading of the source.** `jest.Mock<() => T>` from `@jest/globals` is
  renamed rather than transposed a second time, and `jest.fn<R, [A]>()` / `jest.spyOn<…>()` report
  `jest-mock-type-arguments` instead of carrying the list across in silence. `spyOnProperty(o, 'p')`
  gains the `'get'` jasmine defaulted to, so `vi.spyOn` no longer dies with "can only spy on a
  function", and `.withArgs()` on a `spyOn` chain is reported (`jasmine-with-args-on-spy-on`) rather
  than renamed onto a method that does not exist. `fail`, `fit` and `xit` are rewritten only where
  they are calls, so a function or method of the same name is left alone and `--verify` stops
  reporting it forever. A `>` comparison no longer swallows the argument after it,
  `throwError(variable)` is wrapped the way jasmine does it and an argument that would have to be
  evaluated twice is declined, `expect()` with nothing in it is left for a person, a file starting
  with a byte-order mark migrates, and a new import goes on its own line in a CRLF file and after a
  trailing comment.

- **Building the codemod's lexical mask was quadratic in the number of divisions.** Deciding whether
  a `/` opens a regular expression scanned the whole prefix; it walks the word backwards now. On the
  audit's input: 50 kB 96.1 → 0.5 ms, 200 kB 1 541 → 0.5 ms, 1 MB 38 785 → 2.6 ms, with the whole
  mask of that 1 MB file built in 1.3 ms.

- **The repository scan descended into git worktrees and nested clones**, counting another branch's
  working copy as duplicates and offering `codemod --write` files that do not belong to this branch.
  On this repository `doctor` went from 2 240 to 1 213 files and `codemod --verify` from 420 to 193.

- **`init --check` went red on every version bump.** The managed block is compared without the
  version stamp now, so an upgrade that changed nothing else passes a consumer's CI; a plain `init`
  still refreshes the stamp.

- **`perf` counted one worker's environment once per file.** Vitest measures the environment once per
  worker and copies that number into the report of every file the worker ran, so the sum multiplied
  one start-up by the files behind it — on a 672-file shard across 13 workers, **126.4 s reported
  against the 2.44 s actually spent, inflated 51.7×**. That share fed `perf-environment`, which then
  fired on arithmetic and named spec files to move to the `node` environment for a saving that was
  not there, and it skewed every other phase's share. Environments are counted once per distinct
  value now, and the finding prices the move: a worker's environment is saved only when **every**
  file it ran is DOM-free, and it says so outright when a DOM-using neighbour means the move frees
  nothing. The quiet verdict also stopped claiming `No phase is over 30.0%` for `setup` and
  `transform`, which have no rule; it names the phases it has advice for.

- **Two parametrised cases whose names differ only in a number shared one Code Quality
  fingerprint.** Digits inside backticks are kept, so `returns 200` and `returns 404` stay two
  findings while `3.90s` is still normalised.

- **Piping the CLI into `head` ended in an unhandled `EPIPE` stack trace.** A closed pipe is a quiet
  exit with the code already computed; anything else still throws.

- **The lint rules walked the file once per node they were asked about.** `no-inject-before-override`
  and `no-overridden-provider` collect the overrides and resets in one pass and decide by range —
  **1 028 → 0.13 ms** on a 249 kB spec and 500 → 0.15 ms on a 1.7 MB one; `prefer-render-shallow`
  answers the template-read question once per file (2 528 → 12.8 ms on that 1.7 MB spec);
  `no-redundant-smoke-test` indexes identifiers only where a smoke test needs them (46 → 9.7 ms over
  this repository's 173 specs, where it used to be 44 % of the plugin's time). The whole plugin costs
  **93 → 56 ms** over those 173 specs and **3 263 → 68 ms** on the 1.7 MB spec. Reports are unchanged
  — the JSON output was compared before and after on the same sources, with no differing position.

- **`no-done-callback` reported an undestructured `TestContext`.** `it('x', (ctx) => ctx.skip())` and
  `beforeEach((ctx) => ctx.task.meta…)` are legal Vitest and are left alone; the report stays where
  the parameter is called, passed on as an argument or unused, and for `done.fail`.

- **`require('vitest-auto-spy/eslint-plugin')` was typed as having a `default`.** The CJS build ends
  in `module.exports = plugin` and the shipped `.d.cts` said otherwise, so `eslint.config.cts` and
  `eslint.config.cjs` type-checked the call that throws and rejected the one that works. The
  declaration is `export =` now (9 762 → 669 B), the same fix reached the `vitest-auto-spies` alias,
  and `check-dist` fails the build if a `.cjs` ending in `module.exports =` ever ships a `.d.cts`
  without it.

- **A bundler honouring `sideEffects` could drop the Bun adapter's registration.** `dist/bun.js` and
  `dist/bun-angular.js` reach it through a bare `import` of a shared chunk whose name carries a build
  hash, which no `sideEffects` entry covered — every Bun spec would then fail with "No mock adapter
  registered". `**/chunk-*.js` covers it, and `check-dist` now walks each ESM entry's graph and fails
  when a file reached only by a bare import falls outside every `sideEffects` glob.

- **The module-graph gate measured `@angular/forms` as this package's weight.** `/signal-forms` was
  baselined at 274 233 B against 5 682 B of actual entry, so its 2 % tolerance was 5 kB of slack. The
  peer lists the build and the three measuring scripts each kept a copy of are one module now
  (`scripts/externals.mjs`), which is also what made `@angular/core/primitives/signals` external —
  a bundled copy would have brought its own reactive graph, and the gate would not have noticed,
  because it runs on sources.

### Size and memory

**`dist` grows 1 551 840 → 2 190 731 B (+639 kB, +41 %) and the tarball 642.7 → 818.1 kB (+27 %),
unpacked 2.35 → 3.1 MB, in 84 files instead of 85.** The five standalone entries account for +442 kB
of that, measured in isolation — same sources, two builds; the rest is the repair round's code, which
every runtime row now carries. All of it sits in a dev-only dependency that never reaches a
production bundle, against −2.5 ms per spec
file on `/setup` and −2.1 ms on the root-plus-`/setup` pair every spec file of a Vitest project
loads. What a consumer's bundler sees moves the other way for the emission change alone, because the
cross-chunk import wiring is
gone: `/setup` min+gzip **18 266 → 17 111 B (−6.3 %)**, `/react` and `/svelte` −253 B, `/vue` −241 B,
`/node` −239 B, while `./bun` gains 348 B and `./bun-angular` 333 B — fewer entries are left in the
chunked pass to share with. The repair round's code adds +2.4…3.6 kB to the solo rows on top, so
across all entries this release lands at 283.6 → 319.2 kB and the badge moves 17 614 → 20 312 B —
the last 2.3 kB of that (317.0 → 319.2 kB, +0…227 B per entry, `.` +227 B or +1.1 %) is the late
round: the `Docs:` links above, `createSpyFromInstance`'s two reports and the adapter guard, and one
more module in the cold-import graph of eight entries (`message-link`, split out so the size-pinned
`/observer-spy` bridge takes one URL rather than the whole catalogue). The
module graph is what the time came out of: `/setup` 13 → 2 modules (−37.9 kB),
`/react`, `/vue` and `/svelte` 14 → 2, `/node` 11 → 2. The emission change alone leaves declarations
byte-identical; the type surface this release adds is the two option types above (`CaptureArgOptions`, `SpyClassOptions`), `AddCalledWithAny` / `AnyReturnHelpers` and the accessor lists on `SpyOptions`, and `types:budget`
and `test:types` stay green.

**Memory, per double**: an untouched 100-method lazy double retains 215 B instead of 25 593 B and a
300-method one 284 B instead of 70 165 B; with three methods called, 11 883 B instead of 30 535 B.
`lazySpies: 'proxy'` now retains 19× the default at 100 methods (4 090 B against 215 B) and taxes
every read (53 ns against 7 ns), which leaves it nothing but build time — see `TODO.md`.

### Internal

- **A release can no longer go out ahead of CI.** `auto-release.yml` starts from a `workflow_run`
  completion of CI rather than from `push`, checks out the run's `head_sha` so the verdict belongs to
  one commit, and asks `gh api` for a successful CI run on that sha — which also covers a manual
  dispatch, whose own verdict does not exist. The typecheck and test steps are gone from the release
  path: CI ran them on that sha.

- **The publishing job runs no third-party code.** `build` (`contents: read`) does `npm ci`, the
  build, the version bump, `npm pack` and `git format-patch`; `publish` (`contents: write`,
  `id-token: write`) takes the tarball and the patches from an artifact and does nothing but publish,
  tag, push and cut the release — and `npm publish <tarball>` runs no lifecycle script. Before
  publishing it checks that the branch has not moved since the build, and that a version already on
  npm was published from this very commit (`npm view … gitHead`) rather than tagging someone else's.
  The OIDC configuration is untouched: npm validates the workflow _file_, which is still
  `auto-release.yml`.

- **Every action is pinned by commit sha** — all 26 `uses:` across the seven workflows — with
  Dependabot watching `github-actions` monthly so the pins cannot quietly age. Permissions moved from
  the workflow to the jobs everywhere, so the docs site's `bun install` no longer runs with rights
  that can publish Pages, and `bun-version` is pinned in `docs.yml` (the CI matrix keeps `latest`,
  where it is the thing under test).

- **A `peer-floor` lane exercises the bottom of the peer ranges** — `vitest` 2.1 with `rxjs` 7.2,
  then 3 and 4 with 7.8, then both latest — by installing the packed tarball into a scratch consumer,
  running a compatibility spec across the class spy, `calledWith`, `resolveWith`, getter spies, the
  sweep, `nextWith`, `createAutoMock`, the prop mockers and `setupAutoSpy()`, and type-checking the
  published declarations. `angular-range` installs `@angular/forms` and link-checks the
  `/signal-forms` entry on Angular 22, its floor.

## [5.18.0] - 2026-09-17

### Added

- **A confirmed perf gate finding says why the file is slow.** The confirmation pass already runs each
  suspect file on its own, so that is where the reason is measured: `perf` sets
  `VITEST_AUTO_SPY_PERF_PROFILE`, the reporter adds `dist/perf-profiler.js` to every project's
  `setupFiles` for that pass only, and the profiler records a CPU profile per file through the worker's
  own `node:inspector` session at a 500 µs sampling interval — `--cpu-prof` records nothing, because a
  pool worker is terminated rather than allowed to exit. The pass also records every test body of those
  files instead of the ones over 100 ms. Under a confirmed finding the gate prints the file's slowest
  tests, the share spent in hooks against test bodies, and where the time went: in the spec, in your
  code, by package, and the hottest functions. An ordinary run never loads the profiler.
  They come as a card under the finding, one row per number in a fixed order — the two readings against
  the budget, the test count and its multiple of the median test, the slowest bodies, a bar per share —
  and a **likely cause** of at most two sentences, each fired by a rule it names (over half the time in
  hooks, one test three times the next, a DOM or framework package over 20 %, garbage collection over
  10 %). Colored in a terminal, plain under `NO_COLOR`; the finding keeps its `error` first line and
  every card line is indented, so a harness relaying findings by that shape carries the whole card.
- **`--max-file-tests <n>`** (default 2000): how many of the run's median tests a file's bodies have to
  add up to before the file is judged. See the gate fix below.
- **The perf card names Angular's own costs.** A row under the hooks splits the profile into TestBed
  set-up, component creation, change detection, JIT compilation and jsdom computed styles, recognised by
  frame name too, since `@angular/build:unit-test` bundles the packages into chunks. Four likely causes
  read it before the generic ones: TestBed set-up and creation at 30 % (in place of the hooks sentence),
  the JIT compiler at 15 %, change detection at 30 %, computed styles at 15 %.
- **The perf card lists the spec's slowest imports.** On Vitest 4.1+ the confirmation pass raises
  `experimental.importDurations.limit` for its own run and records the spec's heaviest direct imports
  with everything under them.
- **`--baseline <path>.jsonl` keeps a history instead of a snapshot.** `--update-baseline` appends one
  line per run and keeps the last 30; a file regresses only when its share is `--baseline-factor` × its
  mean over at least three recorded runs **and** above every share it was recorded at. The file can live
  in a CI cache rather than in the repository.
- **`perf-flaky` and `--fail-on-flaky`.** A test that passed only on a retry is named as a warning on
  every run, and fails the run with exit 1 under `--fail-on-flaky`. The report format is version 3 and
  also carries the heap after each file, which `perf-heap` lists when the run recorded it; a bare run
  now passes `--logHeapUsage`.
- **`--code-quality <path>` on `doctor` and `perf`** writes the findings as a GitLab Code Quality report,
  with fingerprints that survive a re-run, for the merge request widget.

### Changed

- **`perf` ends in what would fail `--gate`, and nothing else.** The "slowest files" and "slowest test
  bodies" top-ten tables are replaced by **files over budget** (`time`, `budget`, `ms/test`,
  `vs median test`) and **test bodies over budget** (at or over `--max-test-ms`), printed after the
  findings and built from the gate's own budget functions, `--gate-only` included. On a 2 023-file
  consumer suite the old top of the list was a 234-test component spec at 8.6 ms a test and a 209-test
  service spec at 5 ms — the largest files, which nobody should open. Nothing over budget prints one
  line, left to the gate's all-clear under `--gate`. `--top` still caps the rows and `--top 0` turns
  the tables off.

### Fixed

- **The perf gate's file rule judged file size and runner speed instead of slowness.** A file was over
  budget when it was over `--max-file-ms` and `--factor` × the median **file**. On a 2 023-file consumer
  suite the median file is 8.9 ms and five tests, so ten times it never came near the 5 s floor and the
  floor decided alone: the same report replayed at ×1, ×3, ×6 and ×9 slowdown flagged 0, 4, 8 and 19
  files — a 209-test service spec at 5 ms a test among them — and one component spec measured 0.96 s on
  its own on a laptop and 5.62 s on its own on CI, green on one and red on the other. Splitting a file
  passed the gate. A file budget is now counted in the run's median test — the median over files of
  bodies divided by test count — as the largest of `--max-file-tests` (2000) median tests, `--factor`
  (10) × the median test for each test in the file, and `--max-file-ms` (5000), which is now only a
  floor that can spare a file and never condemn one. The same report flags nothing at any slowdown; its
  heaviest file adds up to 742 median tests against the 2000 it would take. `--factor` means per test
  now, not per file.
- **A hotspot row with a cut path sat eight columns left of its neighbours.** Padding counted the
  escape sequence around the dimmed ellipsis as visible width; widths are now counted on what the
  terminal shows.

## [5.17.1] - 2026-09-17

### Fixed

- **`documentPollution` failed a test for a `class=""` that nothing can observe.** `classList.add('x')`
  and a later `classList.remove('x')` — or Renderer2's `addClass` / `removeClass`, or a `style.overflow`
  set and then cleared — do not take the attribute back off: `<body>` ends the test with `class=""` or
  `style=""` where it started with no attribute at all. No selector, `classList.contains`, `className`
  truthiness check or computed style tells the two apart, yet the guard reported
  `<body> class="" added` and, under `'throw'`, failed a test that had cleaned up after itself.
  Rolled out on a consumer suite, this was 9 of the 32 failures, across 5 files — an onboarding banner, an overlay, a profile
  page and the player's fullscreen mode, each removing exactly the class it added — and the other 23
  were real leftovers (`data-reset-focus`, a platform class, a scroll lock). An empty `class` or `style`
  now reads as the attribute being absent, in both directions: absent → `""` and `""` → absent are no
  change, and the repair leaves the empty attribute where it is instead of churning the DOM for nothing.
  Only those two: their empty value is defined to mean no classes and no declarations, whereas an empty
  `data-reset-focus=""` is a present flag that `[data-reset-focus]` matches, and it is still reported —
  the case the guard was written for.

## [5.17.0] - 2026-09-17

### Added

- **`documentPollution` — the attribute a test leaves on `<body>`, named and put back.** Under
  `isolate: false` a worker's spec files share one jsdom document. On a consumer suite a keyboard
  component's `effect` ran `renderer.setAttribute(document.body, 'data-reset-focus', '')` and nothing
  took it off; a navigation service elsewhere returns early whenever
  `document.querySelector('[data-reset-focus]')` matches, so its spec failed 34 of 209 tests — about one
  full run in six, only when the two files shared a worker, never on its own — and the same run showed
  a second spec leaving `data-visited` behind. No guard saw it: nothing reached a prototype or sealed a
  global, and no timer, console call or rejection was left over. `setupAutoSpy({ documentPollution })`
  records the attributes of `<html>`, `<head>` and `<body>` before each test, and after it reports
  every one added, changed or removed with both values, puts the old state back and fails that test
  (`'throw'`), or only reports it on stderr (`'warn'`). A change made in a `beforeAll` and never undone
  fails the file. `{ nodes: true }` watches the child elements of `<head>` and `<body>` as well, with
  `ignoreAttributes` (names or RegExps) and `ignoreNodes` (a CSS selector) for what a project sets on
  purpose. The check runs from `onTestFinished` and from a `beforeAll` cleanup rather than an
  `afterEach`: a setup file's `afterEach` runs **before** the TestBed's own teardown, and measured on a
  zoneless TestBed it would have reported the component style, the root element and an attribute a
  `DestroyRef` removes, every one of which is gone by the time these run. About 4 µs per test, 10 µs
  with `nodes`. `'off'` by default, `'throw'` under `preset: 'strict'` — the precedent
  `swallowedStrictCalls` set in 5.7.0: a new failing grade reaches only suites that asked for every
  guard at its failing grade, while `prototypePollution` could default to `'throw'` because what it
  catches kills collection outright, and a leftover attribute breaks only the code that reads it.
  `guardDocumentPollution(option)` from `/setup` registers the same check on its own. Vitest only, like
  every `/setup` guard. +1.0 kB min+gzip on `/setup`, nothing on any other entry.

## [5.16.0] - 2026-09-17

### Added

- **`narrow.defined(value, label?)`** returns the value with `null` and `undefined` stripped, so an
  optional read narrows inside the expression that needed it:
  `expect(narrow.defined(row.content?.covers).map(…)).toEqual(…)`. `expect(value).toBeDefined()` and
  `assert.exists(value)` both assert without returning, which under a strict spec type-check costs
  two statements and a local per read — one consumer suite hit that shape fifteen times across four
  files and twice grew a helper function per member of a stub just to carry it. It is not a
  replacement for `assert.exists` where the assertion is the point of the test; the difference is
  whether the line asserts that a value arrived or reads one the test already knows arrived. A
  falsy-but-present value passes: `0`, `''`, `false` and `NaN` are all defined. Failure prints the
  shape the value had, like every other `narrow` helper. +53…112 B min+gzip on the runtime entry
  points.

### Fixed

- **`prefer-create-spy-from-class` reported the seed of a stub, and named a repair that cannot be
  made.** `createComponentStub(ChartComponent, { redraw: vi.fn(), reset: vi.fn() })` is the shape
  the documentation shows — two members the parent calls through a `viewChild` — and two `vi.fn()`s
  is exactly the rule's default threshold, so it fired on it. `createSpyFromClass` is no repair
  there: the class is already the **first** argument, and a spy object is not a component class. The
  only ways out were deleting a seed the spec needed or an `eslint-disable` over a documented call.
  This is the same omission the 5.10.1 release closed for `provideWindowDouble`'s overrides bag;
  `createComponentStub` and `createDirectiveHost` are now on the same exemption list, found the same
  way — by a consumer suite converting a shelf spec.

- **`renderShallow({ keepTemplate: true })` handed Angular a scope it refuses, under AOT.** The kept
  imports are read off `ɵcmp.dependencies`, and the docs said a child re-exported by an imported
  `NgModule` survives because the module is kept whole. That is the JIT list. Under AOT ngtsc
  resolves the module at compile time and flattens its exported declarations into it, so what the
  trim put back into `imports` was a `standalone: false` pipe or directive — which Angular rejects
  with `The "WhisperPipe" pipe, imported from "ReportComponent", is not standalone. Does the pipe
  have the standalone: false flag?`, a message aimed at the pipe's author about a pipe that is fine
  and a call that works under JIT. Found on a consumer suite whose component reached two workspace
  pipe modules; the reader spent two iterations on the pipes before the list was the suspect. The
  scope genuinely cannot be rebuilt — the module is not in the list to keep — so `renderShallow`
  now checks what it is about to hand over and throws first, naming the declarations, saying they
  are not the thing to change, and giving the two ways on: drop `keepTemplate` when the spec reads
  TypeScript state only, or build the component with `TestBed` directly and seed the services its
  children inject. A list that still carries the `NgModule` itself — every JIT run — is unchanged. The
  guard costs +452 B min+gzip on `/angular` and +508 B on `/bun-angular` (+2.4 %), nearly all of it
  the message: the alternative is Angular's own, which sends the reader to the wrong file.

- **`no-import-time-spread` described a `TypeError` an object spread never raises.** The rule
  reported `{ ...Imported }` at module scope with the same message as `[...Imported]` — "…and
  `[...undefined]` throws `Spread syntax requires ...iterable[Symbol.iterator] to be a function`" —
  but the two fail nothing alike. `[...undefined]` and `f(...undefined)` throw; `{ ...undefined }`
  is `{}`. So the object form raises nothing, the bundle loads, and the constant it built is short
  of every key it meant to copy, each one reading `undefined` for the rest of the run. Found on a
  consumer workspace whose `export const CatalogItemType = { ...SectionItemType, ...ExtraItemType }`
  the rule flagged correctly and described wrongly — the reader searched the log for a
  `Spread syntax requires …` that was never going to be there, and the finding read as a false
  positive. An object spread is now reported through `noImportTimeSpreadObject`, whose message opens
  by saying there is no error to look for and names the damage instead. What is reported, the
  suggestion, and the exit code are unchanged; the repair for the object form is written out as
  "write the keys out" rather than "inline the constant".

## [5.15.1] - 2026-09-14

### Fixed

- **A seeded getter was flattened again by the defaults merge.** 5.15.0 kept an `overrides` seed as
  a descriptor where the double is built; the merge that puts a `registerAutoSpyDefaults`
  registration under the call site still copied both sides with a spread, and a spread reads every
  getter it copies. So the same seed behaved differently depending on something the spec cannot see:
  live on a class or token the registry has never heard of, flattened on one that carries any
  registration at all — whether or not the registration names that key. Found on a consumer suite
  converting `{ provide: NAVIGATION_SERVICE_TOKEN, useValue: { get currentFocus() {…} } }` to
  `provideAutoSpyForToken`, where the token is registered in the setup file: the directive read the
  value the variable held while `TestBed.configureTestingModule` was running, which is `undefined`,
  and the test failed on an assertion three frames away from the cause. The merge copies property
  descriptors now, on both sides and for every object key it merges (`overrides` and `returns`), so
  an accessor reaches `createProxyPropStore` as an accessor.

## [5.15.0] - 2026-09-14

### Fixed

- **A getter in `overrides` ran while the double was being built.** `createAutoMock` and `mockDeep`
  read every seeded key with `Reflect.get` and stored the result, so an accessor in the seed was
  flattened at construction: a getter written to throw — the way a spec says "this global is missing
  on this platform" — failed the provider literal during `TestBed.configureTestingModule` instead of
  at the branch under test, and a `{ set }` seed was dropped entirely. Seeds now keep their
  descriptor, so an accessor is installed as one and answers reads and writes exactly like a patch
  from `mockAccessorsProp`. Reading the key's descriptor, `Object.keys` and `in` still do not run it.

### Changed

- **`prefer-inject-spy` stops reporting the tokens whose instance has to stay real, and takes
  `{ ignoreTokens }` for the rest.** The rule shipped with an empty `meta.schema` at `error`, so the
  only way past a report was a per-line disable — and three of them in one consumer suite were about
  code with nothing to repair. `ApplicationRef`, `DestroyRef`, `EnvironmentInjector`, `HttpClient`
  and `Injector` are now exempt whatever is spied on them. `DestroyRef` is the one that is not a
  judgement call: it carries `__NG_ENV_ID__`, the only class in `@angular/core` that does, and
  `R3Injector.get()` answers `token[NG_ENV_ID](this)` before it reads its own records — so
  `{ provide: DestroyRef, useValue }` is accepted, ignored, and the advice the rule was printing
  could not be followed at all. The other four are self-defeating rather than impossible: a spied
  `ApplicationRef` has no `injector` for a hand-built `createComponent()` to take a renderer from,
  `Injector` and `EnvironmentInjector` propagate the substitution to every token resolved after
  them, and `HttpClient` under `provideHttpClientTesting()` is real on purpose, with the
  `HttpTestingController` flushing the request a spy on `get` only read the options of. Node-injector
  tokens (`ElementRef`, `Renderer2`, `ChangeDetectorRef`) are deliberately not on the list:
  `TestBed.inject()` cannot hand any of them back, so the entry would exempt a line nobody can write.
  A project names its own with `['error', { ignoreTokens: ['MapRendererService'] }]`; tokens are
  compared as source text, the way `no-unregistered-inject-spy` compares them, and the option extends
  the built-in five rather than replacing them. The message now carries the escape hatch and the
  `DestroyRef` reason, so an aliased import — which source-text comparison cannot recognise — is
  reported with the answer in it. Severity, suggestion and the shapes it reads are unchanged.

## [5.14.0] - 2026-09-13

### Changed

- **The `perf` hotspot tables name the file before its bodies.** A body's label was one `file › name`
  column, and a long path ate it from the left: `…ponent.spec.ts › PlanBenefitsComponent › …`
  answered neither which file nor which test. The bodies table prints the file once, whole, with its
  bodies indented under it — a name that still does not fit loses its head, where the suites around
  the test are, and keeps the test. A path too wide for its column is cut in the middle on segment
  boundaries, so the first segment (the project) and the last (the file name) always survive. Times
  at or over the per-body budget are red and the header row is dim; `NO_COLOR`, `FORCE_COLOR=0` and
  `TERM=dumb` turn all of it off.

## [5.13.0] - 2026-09-13

### Added

- **`--min-severity` on `doctor` and `perf`.** A suite that has cleared the errors and warnings still
  reads a page of notes on every run — the environment advice, the `node` candidates, the unconfirmed
  gate candidates — and a report nobody reads is a report nobody reads when it does matter.
  `--min-severity warning` (or `error`) leaves those out of the printed findings. Two things stay
  where they were on purpose: the tally line still counts what was hidden, so `0 errors, 0 warnings,
  14 notes` keeps telling the reader the notes exist, and the exit code does not move, because a note
  never failed a run. An unrecognised word is taken as no filter rather than as a stricter one — the
  opposite would quietly hide the errors somebody was watching for.

## [5.12.0] - 2026-09-13

### Fixed

- **`renderShallow({ keepTemplate: true })` on an AOT-compiled component died as
  `TypeError: dependencies is not a function`.** The trim reads the imports the compiler wrote into
  `ɵcmp` and called them, because JIT — the only compiler a `TestBed.overrideComponent` recompile can
  run — always stores them behind a factory. AOT does not: `dependencies` is a
  `TypeOrFactory<DependencyTypeList> | null`, and ngtsc emits the **flat array** unless a cycle
  between two components forces it to defer the read, which is the only thing a factory is for. A
  component that imports nothing carries `null` (`defineComponent`: `standalone && dependencies ||
  null`). So the failure needed all three of a real AOT build, `keepTemplate: true` and a component
  whose imports happen to hold no cycle — every other combination went through the factory and was
  green. All three shapes are read now, with a regression on each; anything that is not an array
  after the factory is resolved is an empty scope rather than a throw.

### Changed

- **`mockReturnValue` erasing a `calledWith` is reported instead of happening quietly.** The two are
  not layers: `mockReturnValue`, `mockImplementation`, `mockReturnThis`, `mockThrow`,
  `mockResolvedValue` and `mockRejectedValue` install an implementation on the host mock, and the
  library's dispatch — the thing that reads a `calledWith` chain — *is* the implementation they
  replace. Whichever is written second therefore wins outright: a `mockReturnValue` after a chain
  answers the same value for every argument list, and a chain opened after a `mockReturnValue` is
  never consulted at all. Nothing failed either way, which is the exact genre this package exists to
  catch elsewhere — a spec green on a branch nobody configured, found in the field as "the branch is
  not being called". **The behaviour is the host's and is unchanged** (last writer wins is what every
  runner does, and the `Once` queue and `mockImplementation` depend on it); what is new is that both
  orders are reported through `reportMisconfiguration` — a warning by default, a throw under
  `setupAutoSpy({ misconfiguration: 'throw' })` and the `strict` preset — naming the method, the
  member that replaced the dispatch, and the repair: put the fallback in the spy's own container
  (`returns:` where the double is built, or `resolveWith` / `nextWith` / `failWith`), which a
  `calledWith` still wins over. The `Once` family is deliberately not reported: its queue drains back
  onto the dispatch, so it suspends a chain for a call rather than taking it away, and re-installing
  the dispatch itself (`resetAutoSpy`, `.and.callThrough()`) clears the flag rather than raising one.
  The hook sits in this library's own spy engine — one `Reflect.get` on the configuration path, none
  on the call path — so it covers Vitest and Rstest; Bun's `mock()` and `node:test`'s `mock.fn()`
  install their implementation inside the runtime, where nothing here can observe it, and
  `setSpyEngine('runner')` opts out for the same reason.
- **`cold-import:check` runs inside `npm run check`.** It reads `dist/`, so it was CI-only — and CI
  is where it fired: the 5.11.0 release commit went red on a module graph that had grown by 0.8 kB on
  `/angular` and `/bun-angular` with the baseline not regenerated, which no local gate could have
  caught. `check` now ends with `build` and that comparison, next to the suites it already runs.

## [5.11.0] - 2026-09-13

### Added

- **`prefer-set-inputs` — `fixture.componentRef.setInput(…)`, where `setInputs` is the same line
  checked.** Angular answers a name the component does not declare with an `NG0303` on the console
  and **no change at all**, so a typo, an input renamed under the spec, or an alias written as its
  class-field name all end the same way: green `setInput` calls, and an assertion that fails several
  lines later on state nothing moved. `setInputs(fixture, { name: value })` resolves every key
  against the compiled definition before it writes the first one, and it types the value — which is
  the half that pays: rewriting the 650 calls the rule can rewrite on an Angular suite of 1771 spec
  files turned **72 fixtures that had drifted from the model they claim to be into compile errors,
  across 21 files** — a `{}` for a `CardActionExtra`, a literal still written in the previous shape
  of an interface, an `imageUrl` for a model whose field is `imgUrl`. It reports a **run** rather
  than a call, because that is the shape of the repair: one `setInputs` carrying every input the run
  sets, with the `detectChanges()` under it removed, since `stable()` flushes effects and awaits the
  fixture where one change-detection pass does neither. A run ends where the same input is set twice
  — `setInput('url', first)` then `setInput('url', second)` is a spec saying "and now it changes",
  and one literal carrying both keys is `TS1117`; the first version of the rule produced exactly that
  error on the two files in that suite which write it. Silent on a computed name, on a receiver no
  reading settles as a `ComponentFixture` (`<name>.componentRef` is most of the evidence — the bare
  `ComponentRef` that `ViewContainerRef.createComponent()` hands back, and where `setInputs` does not
  apply, has no `componentRef` of its own), and on a call whose result goes anywhere. On that suite:
  **504 findings across 140 files**, 53 of them without an edit, in a file set that is green under
  every `error` rule here.

  **The edit is offered, never applied, and the reason for that changed while this release was being
  cut.** Written as a `--fix` first and run that way over a throwaway copy of the consumer's tree:
  451 edits, 122 files rewritten, all of them parsing, 101 still type-checking — and **57 of those
  101 went from green to red**, every one on `NG0101: ApplicationRef.tick is called recursively`.
  That read as a reason to withhold the fix, and it was a defect in this package instead: `stable()`
  drove `TestBed.tick()` from whatever zone the caller stood in, which is the entry below. With that
  repaired the same 451 edits produce **zero** `NG0101` and **20** red, and those twenty are what the
  severity now rests on — `setInputs` **renders** where `componentRef.setInput` only writes. Thirteen
  of them are files that never drove change detection anywhere: they set an input and read a computed
  off the instance, and the render they now get reports a required input nobody set (`NG0950`), a
  provider nobody registered (`NG0201`), a pipe the testing module never declared (`NG0302`), a
  strict double's unconfigured method, or a timer left scheduled. The other seven are a run the rule
  ends early rendering between the two halves of one setup. None of that is legible from the call
  site the rule reports, so the edit stays a suggestion and the rule ships at **`warn`**, graded like
  `prefer-render-shallow` and for the same reason: the finding is a fact in the line, but adopting it
  is a migration a project takes file by file, and a suite that already renders turns it up to
  `'error'` in the one line everything else here is turned down in. The guard that would clear
  thirteen of the twenty — stay silent where the file has no `detectChanges()` / `whenStable()` /
  `stable()` / `autoDetect` anywhere — costs twenty-nine findings that are fine, and is written up in
  `TODO.md` rather than shipped, because it is a whole-file scan unlike every other guard this rule
  has.

- **`prefer-provide-auto-spy` reads the long form of its own factory, and rewrites it.**
  `provideAutoSpy(X, config)` returns `{ provide: X, useValue: createSpyFromClass(X, config) }` and
  nothing else, so a provider spelling that out is the factory with the token written twice — and the
  rule never looked at it: the `useValue` reading answers for an **object literal**, which is the
  shape a hand-rolled double has, and a call in that slot fell through every arm. A test even pinned
  that silence as intended. Measured on a suite of 1771 spec files that is otherwise clean against
  `recommended`, at `error`, with no `eslint-disable` anywhere: **0 reports before, 91 in 49 files
  after** — all 91 with a fix, at most 8 in one file, so `eslint --fix` clears them in one run.
  Applied to a throwaway copy of that suite the 49 files lose 147 lines net, `ngc --noEmit` over the
  whole spec program stays clean and the 356 tests in them stay green.

  The rewrite is a transposition and stands down where it would stop being one: explicit type
  arguments (`createSpyFromClass<T, Options>` takes two type parameters, `provideAutoSpy<T>` one, so
  dropping the second would change what the spy's type is), a third property in the literal, a
  `multi: true` registration, or a `provideAutoSpy` the file declares itself — each is still reported,
  only not rewritten. The arguments are carried across as source text, so a ten-line configuration
  object arrives character for character and only its indentation is left to the formatter.

  Two shapes next to it stay silent, and that is the arm's design rather than its limit.
  `{ provide: LocalStorage, useValue: createSpyFromClass(BaseLocalStorage) }` — 51 sites in 41 files
  on the same suite — reads an implementation because the abstract token's prototype carries none of
  the methods the double needs; `provideAutoSpy(LocalStorage)` would spy nothing, so there is nothing
  shorter to recommend and a report would only teach the suite to disable the rule over working code.
  A call parked in a name (`const cart = createSpyFromClass(Cart)`, `useValue: cart`) is left alone
  because the double is configured through that name afterwards: the repair is `provideAutoSpy(Cart)`
  plus an `injectSpy(Cart)` at every use, which is a rewrite of the file rather than of the provider.

  The fix also stopped writing a duplicate import. Every fixer here puts a new `import` at the top of
  the file and lets the formatter place it, which would have left a second
  `import … from 'vitest-auto-spy/angular'` in **20 of those 49 files**, reported by
  `import/no-duplicates` on the line the fixer had just written; it now takes the specifier into the
  import the file already has, and writes its own only where there is none. A `createSpyFromClass`
  import the rewrite orphans is dropped — and dropped when every surviving mention of the factory is
  a provider this rule rewrites, not only when it is the last one, because ESLint applies as many
  non-overlapping fixes per pass as it can and a file with three of them would otherwise fix the last
  two together and leave the import behind with nothing reported to clean it up.

  The rule moved to `src/lib/eslint/provide-auto-spy.ts` on the way: `rules.ts` was at exactly its
  500-line cap, so the arm had nowhere to go, and the rule's four older messages now sit next to the
  reading they belong to (450 lines left behind).

### Fixed

- **`stable()` and `flushEffects()` re-entered Angular's own tick under zone.js, and the run stayed
  green while it happened.** The tick is now `TestBed.tick()` inside `TestBed.inject(NgZone)`; under
  zoneless that is a `NoopNgZone` whose `run` is a straight call, so nothing changes there.

  Four ordinary things have to line up, which is why it survived three releases.
  `TestBed.createComponent` builds the component inside `ngZone.run(…)`, so an `effect()` its
  constructor registers records the zone's inner zone as its own. A tick started from a test body
  runs in the runner's zone instead, so `runEffectsInView` hops back — `effect.zone.run(() =>
  effect.run())` — to run a **dirty** effect, and leaving that hop takes the zone from unstable to
  stable. `NgZone.onMicrotaskEmpty` reports that, and the subscriber `provideZoneChangeDetection()`
  installs answers it with `ApplicationRef._tick()`, guarded against its own scheduler and not
  against `ApplicationRef._runningTick` — so the tick already on the stack is re-entered and Angular
  raises `NG0101: ApplicationRef.tick is called recursively`. Nothing there is exotic:
  `@angular/build:unit-test` adds `provideZoneChangeDetection()` to every suite in which `Zone` is
  defined, and a component with one `effect()` is the ordinary case. Angular's own
  `ComponentFixture.detectChanges()` enters the `NgZone` for exactly this reason; the asymmetry
  underneath is Angular's, since `ChangeDetectionSchedulerImpl.shouldScheduleTick` checks
  `appRef._runningTick` and the `onMicrotaskEmpty` subscriber does not.

  **The effect has to be dirty at that moment, and that is the whole of why this reads as
  intermittent.** The same `setInputs` call is quiet all day against a rendered fixture whose effects
  nothing re-dirtied, and fatal the first time it drives a fixture's first change detection, where
  every effect in the view is dirty. It is also invisible by default: Angular hands `NG0101` to
  `ErrorHandler` rather than throwing it at the call site, so a suite that does not fail on console
  output reports a pass with the change detection it asked for unfinished.

  Measured on an Angular 22 suite of 1771 spec files, all of it on zone.js. Rewriting 451
  `fixture.componentRef.setInput(…)` calls into `await setInputs(fixture, { … })` left 122 files
  rewritten and 101 of them type-checking, of which **57 went from green to red, every one on
  `NG0101`**, and the run carried 1691 of those lines. With the tick inside the zone the same 451
  edits produce **zero** `NG0101` and **20** of the 101 red, none of them about zones. That suite's
  83 pre-existing `setInputs` call sites were green before and after, and the whole suite still
  reports 1770 passed and 1 skipped.

  The behaviour that is genuinely new for a zone-based consumer is the second pass the zone runs on
  its way out: leaving `ngZone.run` reports the zone stable, and the same subscriber ticks once more.
  Counted on `ApplicationRef.afterTick`, one `flushEffects()` is **1 → 2** application ticks under
  zone.js and unchanged under zoneless. That is what `fixture.detectChanges()` has always done in the
  same position, and the second pass finds nothing dirty.

  `src/zone-tests/stable.zone-test.ts` is the regression, and the zone project now carries an Angular
  TestBed of its own, initialised the way the CLI initialises one — `provideZoneChangeDetection()`
  included, without which a zone-based TestBed never re-enters a tick and the test would be reporting
  on a stack no consumer runs.

- **`setInputs` died on a bare `TypeError` when the fixture's component carried no definition.** It
  read `ɵcmp` straight into `Object.entries(definition.inputs)`, so a class Angular never compiled
  answered `TypeError: Cannot read properties of undefined (reading 'inputs')` — and a
  `componentType` that is itself `undefined`, which is what a barrel split across chunks leaves
  behind, answered `TypeError: Reflect.get called on non-object`. Neither message names the
  component, and neither says what to do. Every other refusal this helper makes does:
  `setInputs: CounterComponent declares no input named 'steps'. Its inputs are 'step', 'label',
  'total'.` It now refuses the same way — naming the class, and naming what it would have to be for
  there to be inputs at all: a `@Directive` takes its inputs through the host element that applies
  it, a `@Pipe` has none, a class Angular never compiled carries no definition, and for `undefined`
  the import wants to come from the component's own file rather than from a barrel.
  `createComponentStub` has answered that question properly since it shipped — it names `ɵcmp`,
  `ɵdir` and `ɵpipe` — and the two now read alike.

### Size

Four entry points of twenty-three moved; the other nineteen are unchanged to the byte, and the
figures below are the release total for each rather than any one change's share.

| entry point       | before | after | delta                                                        |
| ----------------- | ------ | ----- | ------------------------------------------------------------ |
| `/eslint-plugin`  | 32788  | 34856 | +2068 B (+6.3 %) — `prefer-provide-auto-spy` 710, `prefer-set-inputs` 1358 |
| `/angular`        | 25915  | 26065 | +150 B — the `NgZone` tick and the `setInputs` guard          |
| `/bun-angular`    | 20966  | 21133 | +167 B — the same two, through the Angular surface it re-exports |
| `/angular-http`   | 2505   | 2529  | +24 B — shared code the two pull in                           |

`/eslint-plugin` is a lint-time entry point no test run loads. Every runtime entry point outside the
Angular surface is unchanged.

## [5.10.1] - 2026-09-13

### Fixed

- **`no-redundant-smoke-test` deleted real tests, because it read the matcher and never the subject.**
  Shipped in 5.10.0 inside `recommended` at `error`, so it arrives on a dependency bump with no
  opt-in, and its suggestion is the one thing anybody does with 500 findings. Rolled out over the
  1771-file suite it was measured on, **59 of its 541 findings were assertions that were the only
  check of the behaviour they named** — and the removals are mechanical, so nothing would have caught
  them afterwards. Four things were wrong, each found by auditing what the suggestion actually
  deleted:

  - **Any expression counted as "the subject existing".** `toBeTruthy` reads the same over a name and
    over a call, so `expect(isRestrictedProfile(MEMBER_ROLE.CHILD))`, `expect(consoleTransport(true))`,
    `expect(component.rangeOffset()).not.toBeNull()`,
    `expect(fixture.nativeElement.querySelector('expand-card'))`,
    `expect(samples.every((x) => x >= 0 && x <= 100))` and an `it.each` over seven content types
    asserting `expect(createService().resolve(type))` were all reported as generated smoke tests. The
    subject must now be a **reference**: an identifier, a member chain with no call in it, or a call
    that only *builds* the subject and takes nothing to do it — `createService()`,
    `TestBed.inject(Token)`.
  - **`toBeInstanceOf` on such a builder is wiring, not existence.** `expect(TestBed.inject(TOKEN)).toBeInstanceOf(RealService)`
    pairs two names and asserts they resolve to each other; the one that showed this was the only
    test that a `provide…()` helper maps its token to the service behind it, and its sibling
    exercised the behaviour and would have passed against any other implementation.
  - **The message's own claim went unchecked.** It says "N other tests under the same setup already
    run against it", and nothing verified that any of them touched the subject. A tween spec's only
    proof that the stream completes reads `expect(completed).toBeTruthy()` against a flag a
    `beforeAll` sets from the observable's `complete`, while its siblings read the array of
    timestamps — no sibling would have failed first, and the claim was simply false. A running test
    in the block must now reach the subject.
  - **Sharing the root name is not sharing the subject.** `expect(publicApi.FocusModule).toBeDefined()`
    beside `expect(publicApi.viewerSettings).toBeDefined()` has `publicApi` in common and
    nothing else; removing it removed the only check that three symbols are exported at all. The
    reference compared is the whole path.

  On that suite the rule goes **581 findings in 543 files → 482 in 480**, and the shape of what is
  left is worth the sentence: with the guards in place, applying every suggestion orphans **no**
  variable and **no** import, where the first version left 43 `no-unused-vars` errors across 34
  files. That is the same fact from the other side — a `let component` that only the smoke test read
  means no sibling ran against it, which is now exactly the case the rule declines to report.
  The guards add 302 B min+gzip to `/eslint-plugin` (32417 B → 32719 B) — a lint-time entry point no
  spec run loads, and nothing outside it moved.

- **`prefer-create-spy-from-class` reported the overrides bag of the package's own doubles.**
  `provideWindowDouble(WINDOW, { history: { back: vi.fn() }, addEventListener: vi.fn() })` holds two
  `vi.fn()`s, so it tripped the threshold — but it is a bag merged over the real jsdom object, not a
  hand-rolled service, and there is no class for `createSpyFromClass` to read. The message named a
  repair that cannot be made, and an `eslint-disable` over the documented call was the only way out.
  `createWindowDouble`, `provideWindowDouble`, `createDocumentDouble`, `provideDocumentDouble`,
  `createRouterDouble`, `provideRouterDouble`, `createActivatedRoute` and `provideActivatedRoute`
  join the factory-seed exemption the spy factories already had. Not a 5.10.0 regression — 5.9.0
  reports it identically. The exemption table adds 69 B more (32719 B → 32788 B).

- **A terminal router event ended the navigation _before_ it was delivered, which is the opposite of
  what the real router does.** `emitNavigation(new NavigationEnd(…))` cleared `currentNavigation`
  and then pushed the event, so a subscriber reading it inside the handler saw `null`. 5.10.0
  shipped that as deliberate, quoting Angular's own doc comment — "the current navigation becomes to
  null after the NavigationEnd event is emitted" — and read *after* as "by the time your handler
  runs". It is the other reading: the router emits every terminal event from a `tap` with the
  navigation still in flight and clears it in the `finalize` below (`cancelNavigationTransition`
  never clears it at all), and `events` is a Subject, so a **synchronous subscriber runs between the
  two**. Probed against a real `provideRouter()` on Angular 22: a `NavigationEnd` subscriber reading
  `currentNavigation()` after `router.navigate(['/probe'], { state: { probe: 'value' } })` reads
  back that `state` inside the handler, and `null` only once `navigate()` has resolved. So the
  double now emits first and clears after, for all four terminal events; `NavigationStart` keeps
  setting before the emit, which is where the real router sets it too.

  This mattered more than a one-tick detail, because "read the navigation state when the navigation
  lands" is a working production pattern — found on one suite at two independent sites: a service reads
  `router.currentNavigation()?.extras.state` inside a `NavigationEnd` handler to recover metrics
  parameters passed through `navigate(…, { state })`, and a side-menu component reads
  `currentNavigation()?.trigger` in the same place to tell an imperative navigation from a
  `popstate`. Against 5.10.0 the faithful double reports
  that code as broken; against the real router it works. Pinned by three tests that assert what a
  subscriber sees *during* the delivery — the existing ones all read after it, which is why none of
  them caught this. It costs 6 B min+gzip on `/angular-router` (6801 B → 6807 B); every other
  runtime entry point is unchanged to the byte.

## [5.10.0] - 2026-09-12

### Added

- **The `Router` double answers `currentNavigation()` and `getCurrentNavigation()`.** They are how a
  component finds out where a navigation came from — the `extras.state` an opener passed, the
  `trigger` that tells a `'popstate'` from a click — and the double had neither, which is enough to
  send a suite back to hand-rolling the whole router: measured on an 11 000-file Angular monorepo,
  9 spec files stub one of the two and 20 production call sites read them. The answer is derived
  like the rest of the double: `null` while the router stands at its URL, which is what the real one
  answers between navigations. `setCurrentNavigation({ extras: { state } })` puts one in flight and
  keeps what the spec named — `id`, `initialUrl` and `extractedUrl` come from the current URL,
  `trigger` is `'imperative'`, `extras` is empty; `provideRouterDouble({ currentNavigation })` names
  it at construction, for the component that reads it in a field initializer. It follows the events
  too: a `NavigationStart` pushed through `emitNavigation()` starts one with that event's id, URL and
  trigger, and a `NavigationEnd`, `NavigationCancel`, `NavigationError` or `NavigationSkipped` ends
  it. It costs
  390 B min+gzip on `/angular-router` (6411 B → 6801 B, +6.1 %): the event bookkeeping and the
  derived `Navigation`, all of it behind the entry point that already pulls `@angular/router` in.
  Every other entry point, `.` included, is unchanged to the byte.

- **`no-redundant-smoke-test` — the generated `should create` test, where the file grew past it.** A test whose
  whole body is `expect(pipe).toBeTruthy()` cannot fail on its own: every other test in the block runs the same
  `beforeEach`, so a subject that came back nullish fails one of those first, on the call it was making rather than
  on a line named after construction. The rule reports it wherever the block — the tests its nested `describe`s
  declare counted with it, since those run the same setup — has something that actually runs, and stays silent where
  that smoke test is the only running test there: a spec proving the subject can be built is thin, but a rule that
  empties a file is not a lint rule. Recognised bodies are `expect(x)` under `toBeTruthy`, `toBeDefined` or
  `toBeInstanceOf`, and under `toBeFalsy` / `toBeNull` / `toBeUndefined` behind a `.not`; a skipped sibling proves
  nothing and does not count. The suggestion removes the test together with the blank line above it. Measured on an
  Angular suite of 1771 spec files: 569 findings in 540 files, 515 of them still titled `should create` /
  `should be created`; on a second suite of 845 files, 97 in 87; on a third of 127, one. The rule adds
  1122 B min+gzip to `/eslint-plugin` (31295 B → 32417 B, +3.6 %), which is the rule and nothing else —
  the plugin is a lint-time entry point that a test run never loads, and the runtime entry points did
  not move.

- **`perf --top` says why there is no table.** The hotspot tables keep their one-second floor — below it a
  ranking is the reader’s attention spent on the scheduler rather than on a decision somebody made — but the
  floor was invisible: `--top 15` on a fast suite printed nothing at all, which reads as a broken flag rather
  than as a verdict. Asked for explicitly, it now answers with the number that suppressed it: the slowest
  file’s time in its bodies against the floor, or that no file finished a body. Without `--top` the report is
  as quiet as it was.

### Fixed

- **`perf` no longer tells a config that computes its worker cap that it declared none.** The check
  looked for `maxWorkers:`, so a config that sizes the pool from the cgroup and passes the result as
  a shorthand property — the one that thought about this hardest — was told to set a cap it already
  had. The shorthand, and the `const` behind it, now count.

- **A transform input was typed as the signal itself, so `renderShallow({ inputs })` and `setInputs`
  rejected every value a spec could pass it.** `input(false, { transform: booleanAttribute })` is an
  `InputSignalWithTransform<boolean, unknown>`, and `ComponentInputs` matched it against a pattern
  whose read type was fixed to `unknown` — a match that fails, because the node behind the signal
  carries the read type in both directions and a wider one is not a supertype (`never` matches
  nothing at all, so the pattern has to be inferred). The member then fell through to itself and the
  error read `Type 'boolean' is not assignable to type 'InputSignalWithTransform<boolean, unknown>'`,
  which names no repair a spec can make. Found rolling `setInputs` out over a 1 770-file suite, where
  it was the only failure of the 21 that was the helper's fault rather than a lie the spec had been
  telling `componentRef.setInput`. A transform input now takes what the transform takes — `unknown`
  for `booleanAttribute`, `string | number` for a transform declared that way — and rejects what it
  returns.

- **A `Router` member the double lacks now throws even when it is a field.** The guard was built from
  `Object.getOwnPropertyNames(Router.prototype)`, and Angular declares `currentNavigation`,
  `config`, `navigated`, `routeReuseStrategy`, `onSameUrlNavigation` and `componentInputBindingEnabled`
  on the instance — so those six were not "a member the double has no answer for" but "not a Router
  member at all", and reading one handed back `undefined`. The one that costs is `currentNavigation`:
  it is a signal, so the test died as `router.currentNavigation is not a function` at whatever line
  called it, which is the failure this guard exists to prevent. The five that remain uncovered now
  throw by name.

- **`provideWindowDouble` / `provideDocumentDouble`: the overrides type follows the merge down.** The proxy
  re-merges every plain object it hands out, so `{ document: { location: { href: '' } } }` has always worked at
  run time, while `PlatformOverrides` sliced one level only and rejected it — a consumer meeting that wall
  reached for `createMock<Location>()` or a cast for a reason nobody could state. Three levels now, bounded
  because `Window` is recursive (`window.window` is a `Window`); arrays and methods are still matched whole.
  Measured on this package's type suite: 711-856 ms, unmoved, and the type budget unchanged.
- **`no-sync-testbed-await` names what the call it reported answers.** The message and the suggestion were
  templated with one predicate — "answers the TestBed, not a promise" — for both families the rule covers, so
  on `createComponent` / `getLastFixture` it contradicted its own next sentence, which says those two return
  the `ComponentFixture`. The reported member now decides the clause. Found while the rule was being rolled
  out over a 1 867-file suite.

## [5.9.0] - 2026-09-12

### Added

- **`perf --baseline` — the ratchet.** A committed record of what each spec file cost, stored as a
  ratio to the median file of its run rather than in milliseconds, because a baseline written on a
  laptop is compared on a runner two to five times slower and would otherwise report the hardware.
  A file that grew against it becomes an ordinary gate candidate, re-measured on its own like any
  other, with the milliseconds that share is worth in the current run in the message.
  `--update-baseline`, `--baseline-factor` (2), `--baseline-floor-ms` (500).

- **`perf --json` merges the reports of a sharded pipeline** — a directory or a pattern
  (`coverage/**/perf-*.json`). Transform time adds, wall clock is the longest report rather than the
  sum, a file measured twice keeps the slower reading, and every report is re-based onto one root:
  GitLab clones each job into its own build directory, so a merge that kept absolute paths would
  silently drop three shards out of four.

- **Two tables under the phase table**: the slowest files, with `ms/test` beside `time` — 400 tests
  sharing 6 s is a large file, 3 tests sharing 6 s is a slow one — and the slowest test bodies.
  `--top <n>` sets the rows, `0` turns them off.

- **`vitest-auto-spy perf --gate` — the first thing in this CLI allowed to fail a pipeline.** It
  judges the `tests` phase alone (the other five are the harness and the machine, not anybody's
  code), asks for both an absolute budget and a multiple of the median file **of the same run** so
  the verdict survives a change of hardware, and re-measures every candidate on its own before
  failing anything — a file that is fast when it has the machine to itself is reported as _not
  reproduced_ rather than as a defect. `--max-test-ms` (1000), `--max-file-ms` (5000), `--factor`
  (10), `--max-wall-ms` (off), `--gate-only`, `--no-confirm`. Exit `1` means over budget; exit `2`
  means there was nothing to judge, which now includes a red suite — a failed test is measured until
  its timeout, and 30 s of timeout looks exactly like 30 s of slow code.

- **`perf --command '<line>'` — measure the command the repository actually uses.** A bare
  `vitest run` is not every repository's suite: where one is assembled by an Angular builder, an Nx
  target or a script, there is no root config, the defaults sweep up every `*.spec.*` in the tree
  with no globals and no aliases, and every file fails to collect. `--command` runs the real line
  with `VITEST_AUTO_SPY_PERF_OUT` and `VITEST_AUTO_SPY_PERF_REPORTER` in its environment;
  `{paths}` / `{paths:<prefix>}` in it take the files of a confirmation pass.

- The perf report is version 2: it carries how many bodies each file finished and the slowest few of
  them by name (over 100 ms, at most five per file). Version 1 reports still read.

- **`vitest-auto-spy/signal-forms` — Angular's signal forms in a spec (`createForm`,
  `registerFormMatchers`).** Signal forms are stable from Angular 22, and nobody ships testing tools
  for them; a spec that touches one meets the same two walls. `form()` injects, so a call in a
  `beforeEach` throws `NG0203: The Injector token injection failed` — a message about `inject()`
  that never says "form" — and the repair, an `{ injector: TestBed.inject(Injector) }` or a
  `TestBed.runInInjectionContext` around the call, is what stands between a reader and the isolated
  schema test Angular's own guide calls the default. `createForm(model, schema?)` is that step taken:
  Angular's own `form()`, built in the `TestBed`'s injection context, returning the framework's
  `FieldTree` with nothing wrapped. It takes the model as a `signal()` or as a plain value (the
  signal is made for you), takes `{ injector }` for a schema whose validator injects, and refuses a
  `computed()` by name — a form writes into its model, and a derived signal would have swallowed
  every write in silence. The second wall is `errors()`: it answers `RequiredValidationError`
  instances carrying a `fieldTree` back-reference, so `toEqual([{ kind: 'required' }])` fails on a
  property nobody wrote and suites settle for `errors().some((error) => error.kind === 'required')`,
  which passes just as happily with three other errors present. `registerFormMatchers()` adds
  `expect(field).toHaveFieldErrors(['required'])` — the whole set, order-free, by `kind`, and by
  `message` only where the spec names one, reading a field tree and a field state alike.
  `@angular/forms` is an **optional** peer (`>=22`) confined to this entry, so
  `vitest-auto-spy/angular` keeps loading where it was never installed. No `FieldTree` double ships:
  across the measured suites no component takes a form as an input — forms belong to the component
  that owns them, and custom controls (`FormValueControl`, `FormCheckboxControl`) are plain
  components whose contract is `value = model<T>()`, which `renderShallow` and `setInputs` already
  cover.

- **`setInputs(fixture, { … })` — an input that changes after the first render.** `renderShallow({ inputs })`
  covers the values a component starts at; every change after that was `fixture.componentRef.setInput(name, value)`
  per name plus a wait, because a zoneless fixture recomputes nothing until asked. The helper is that pair, and it
  resolves every name against the component's compiled definition **before** the first write: a name the component
  does not declare gets an `NG0303` on the console from Angular and no change at all, discovered several assertions
  later on state that never moved, where this fails at the call that caused it. Both spellings of an aliased input
  resolve. Exported from `vitest-auto-spy/angular` and `vitest-auto-spy/bun-angular`, 0.62 kB
  min+gzip on each.

- **`provideRouterDouble({ url })` — a `Router` that cannot contradict itself (`/angular-router`).** After
  `ActivatedRoute`, `Router` is the provider suites hand-roll most: 48 of them across two private suites, each
  guessing its own defaults for `events`, `url` and a `navigate` that has to resolve. The double derives the rest
  from one URL — `router.url` serialized by the router's own serializer, `routerState` as Angular's `RouterState`,
  and `events` as a `BehaviorSubject` that starts at the `NavigationEnd` which put it there, so `emitNavigation()`
  lands whether it runs before or after `detectChanges()`. `navigate` and `navigateByUrl` are spies resolving
  `true`; `serializeUrl`, `parseUrl` and `createUrlTree` are real, so a guard's redirect is assertable and a
  `routerLink` in a kept template still resolves its `href`. Every other member `Router` declares throws by name
  instead of reading `undefined`. `injectRouterDouble()` reads the handle back, `createRouterDouble()` works
  without a `TestBed`. Unlike `ActivatedRoute`, the order against `provideRouter()` does not matter.
  The entry goes 2.09 → 6.41 kB min+gzip, and the double's own code is 1.43 kB of that: a spied
  `navigate` pulls in the spy engine (4.10 kB measured on its own), which an entry that held nothing
  but plain Angular objects never carried — 5 modules and 49.6 kB of this package on a cold import where there were 2 and 9.3 kB, which is 2.5 ms of the entry's 83 ms, the rest being Angular itself. It is the price of `navigate` being assertable rather than
  a stub that answers `true`, and it is paid by the suites that import this entry — `/angular` itself
  is unchanged by it.

- **`provideWindowDouble(TOKEN, overrides?)` / `provideDocumentDouble(overrides?)` — merged over the real one.**
  The two most hand-rolled token providers in the measured suites (95 `window`, 70 `document`), and the shapes are
  always `useValue: window`, a slice such as `{ screen: { width, height } }`, or a `mockDocument` with one
  `querySelector`. A double built from scratch loses everything its author did not think of, so these merge what
  the spec names **over** the real jsdom object through a proxy: `screen.colorDepth`, `location.href` and
  `document.createElement` still answer next to an overridden `screen.width`. A plain object override merges into
  the real member, anything the spec built — a `vi.fn()`, an array, a class instance — replaces it whole. Writes
  land on the double, never on the global, so there is nothing to restore. `location` merges like everything else,
  though the platform declares its members unforgeable and a proxy over the real object cannot answer for them —
  which is what the hand-written `{ location: { reload: vi.fn() } }` needs; `mockValueProp` and its restore work on
  the double too. Angular has no `WINDOW` token, so the window helper takes the application's own; `DOCUMENT` comes
  from `@angular/core`, where it has been declared across the whole supported peer range. `createWindowDouble` /
  `createDocumentDouble` give the same object without DI. 0.76 kB min+gzip on `/angular`.

- **`provideMatDialogData(TOKEN, data)` / `provideMatDialogRef(RefClass, init?)` — the Material dialog trio,
  without Material as a dependency.** 36 hand-rolled providers across the measured suites are the same three shapes:
  an object on `MAT_DIALOG_DATA`, a `{ close: vi.fn() }` on `MatDialogRef`, and a spy on `MatDialog`. The token and
  the ref class are **arguments** — that is what keeps `@angular/material` out of this package's dependency list —
  and they are enough to type the pair: the data type flows from the `InjectionToken<T>`, the result type off the
  class's own `close()`. `close` is a spy, `afterClosed()` is a `ReplaySubject(1)` rather than Material's
  `Subject`, so an assertion that subscribes after the component closed still sees the result — where the usual
  `of(result)` seed lies about completion. `init.componentInstance` is the dialog component's stand-in — how the
  opener reaches `save` and `isSaving` — checked member by member against the component the ref class names.
  Members the double does not carry throw by name, read off `RefClass.prototype` plus the three Material declares
  as class fields (`componentInstance`, `componentRef`, `id`), so the message matches whichever Material the
  consumer has. `injectMatDialogRef(RefClass)` reads the handle back inside the test — `closedWith`, `emitClose()`
  and the spied `close` — and `createMatDialogRef(RefClass, init?)` builds the same pair without a
  `TestBed`. Opening stays a recipe:
  `dialog.open.mockReturnValue(createMatDialogRef(MatDialogRef, { closedWith: 'saved' }).ref)`.
  1.05 kB min+gzip on `/angular`, and `@angular/material` is still not a dependency.

- **`trackRecomputations(signal)` / `trackEffectRuns(effectRef)` — counting what the graph actually re-ran.**
  "Changing the filter did not re-run the sync effect" was a counter added to production code and forgotten there.
  Both hand back `{ count, stop() }`, install through `mockValueProp`, so `restoreMockedProps()` /
  `setupAutoSpy()` own the undo, and refuse by name what is not a signal or an `EffectRef`. 0.73 kB
  min+gzip on `/angular` and on `/bun-angular`, which takes those two entries to 25.91 kB (+3.26)
  and 20.97 kB (+1.41) — the four Angular doubles of this release, and nothing else.

- **`mockResourceProp(obj, prop, initial, { status })` and `double.idle()`.** A resource waiting on a `params()`
  that returns `undefined` reports `idle`, and a spec could only reach that state by driving the double there.
  The fourth argument opens it in `idle`, `loading`, `reloading` or `local` directly; `'error'` is not among them,
  because an error needs a reason and that is `fail()`.

- **`no-sync-testbed-await`: the `await` that `compileComponents()` was hiding.**
  `TestBed.configureTestingModule(…)` and every `override*` return `TestBed` itself — that is what
  makes them chainable — `resetTestingModule()` does too, and `createComponent()` / `getLastFixture()`
  return the `ComponentFixture`. None of them is a promise, so an `await` in front of one waits for
  nothing and the `async` it forced on the hook then awaits nothing either; both read, to everybody
  after, as a setup that is asynchronous and is not. The shape was invisible while the chain ended in
  a call that really did return a promise: on an Angular suite of 1862 spec files, removing 448
  `compileComponents()` calls from 410 files uncovered 18 such `await`s and 33 hooks left `async` with
  nothing to wait for, all of them older than the removal. Run over that consumer's last commit —
  1759 spec files, 411 still calling `compileComponents()` — the rule reports **14 times in 10
  files**, every one with the edit, and over the same tree with the calls removed and their awaits
  fixed it reports nothing: no false positive in 1759 files either way. The rule reports the `await` wherever the
  receiver is `TestBed`, `getTestBed()`, a chain of those members, or a name the file settles to one
  of them, and the chain is read link by link so that `TestBed.inject(Api).createComponent(x)` is not
  one. A suggestion drops the `await` **and** the `async` of a `beforeEach` / `beforeAll` /
  `afterEach` / `afterAll` / `it` / `test` callback that then awaits nothing else — the same edit
  `no-compile-components` offers, and a suggestion for the same reason: without the `await` the next
  statement runs one microtask earlier. `TestBed.inject(TOKEN)` and `TestBed.runInInjectionContext(fn)`
  are never reported, because each answers whatever the token or the callback holds, and four
  `await TestBed.inject(…)` calls in that suite await a real promise. `error`, **syntax only**: the
  fact is Angular's own signature, so unlike `@typescript-eslint/await-thenable` the rule needs no
  `parserOptions.project`. Run both and the same line draws two reports — one of which names the
  TestBed and carries the whole edit, while the stock suggestion leaves the `async` behind for
  `@typescript-eslint/require-await` to find on a later run; before that `require-await` is silent,
  because the `async` function does contain an `await`.

- **`prefer-provide-activated-route`: the hand-built half a green test keeps believing in.**
  `ActivatedRoute` keeps `snapshot`, `params`, `queryParams`, `data`, `fragment` and `url` in instance
  fields, so a hand-written double holds whichever half its author read first and `undefined` in the
  other — and a spec that sets `snapshot.params` without emitting `params` tests a route no navigation
  can produce. On an Angular monorepo of 11 000+ spec files, 42 providers of a hand-built route sit
  across 36 of them, and every shape is a half: a lone `snapshot`, an empty `{}`, a tree of `children`,
  a `createSpyFromClass(ActivatedRoute)` whose instance fields no longer exist, a `useFactory`
  assembling the two halves with `mockReadonlyPropGetter` one by one. The rule reports all four
  descriptor slots — `useValue`, written in place or parked in a name above the TestBed, `useClass`,
  `useFactory`, `useExisting` — and `provideAutoSpy(ActivatedRoute)` with a message of its own: a spy
  reads the prototype, and a route keeps nothing there. `provideActivatedRoute()` and every form of
  `createActivatedRoute()` a descriptor can carry — `.route`, destructured, built in a factory — are
  silent by shape. `error`, **syntax only**: every report has a `provide:` naming the route class
  beside it, so there is no heuristic in the decision, and the repair it names is a drop-in
  replacement of the reported line. With `no-sync-testbed-await` the two add 1.77 kB min+gzip to
  `/eslint-plugin` (29.52 → 31.30 kB) — a dev-time entry no test bundle imports.

### Changed

- **`mockSignalProp` writes through a writable signal instead of replacing it.** Angular links a consumer to the
  signal it read, not to the property it read it through, so a spec that rendered first and patched second stranded
  every `computed()`, `effect()` and template binding on the old signal — silently, for the rest of the test, with
  the old value cached. A member that already is a `signal()`, `model()` or `linkedSignal()` is now driven through
  its own node: the order against the first render stops mattering, a `model()` keeps its output half, and there is
  nothing to restore — which also means `restoreMockedProps()` leaves the value where the spec left it. The swap
  survives only where there is no node to write into. Two refusals replace the two silent lies: an `input()` names
  `fixture.componentRef.setInput(name, value)` (replacing it used to kill the host's next write with
  `inputSignalNode.applyValueToInputSignal is not a function`), and a read-only signal something has already read
  says so rather than stranding it.

- **`ResourceDouble` is a whole `ResourceRef`, and `hasValue()` follows Angular's value-based rule.** The double
  answered `hasValue()` from its status, where Angular 22 answers it from the value, so a component branching on
  `hasValue()` while loading took the wrong branch in the spec and the right one in production. It now also carries
  `set`, `update`, `asReadonly`, `destroy` and `snapshot` with the semantics Angular gives them — a service that
  hands out `asReadonly()` and a component that writes optimistically stop dying on a `TypeError` no compiler could
  see — and a write through `value` moves the status to `'local'` instead of leaving it stale. `reload()` answers
  `true` rather than `undefined`. **Breaking for a spec that asserts `hasValue()` in a non-resolved state**, and it
  fails as a red assertion, never as a silent pass.

- **`settleResource` takes an event-loop turn, and refuses a resource that never started.** Every round was a tick
  plus a microtask, so a loader on a real timer could not settle and the helper reported a timeout of its own making;
  from the third round each round also takes a macrotask turn, on a `setTimeout` captured at import so a faked clock
  cannot freeze it, while the two common paths still cost nothing. A resource still `idle` is now a named failure
  rather than a silent return — `idle` means the loader never ran and every assertion below was about to read the
  default — with `{ allowIdle: true }` for the spec that asserts the idle state itself.

### Fixed

- **A report measured in another checkout made the gate judge nothing and print an all-clear.** Paths
  are re-based onto `PerfRun.root`, and a report whose files still land outside the working directory
  is refused (exit 2) instead of producing an empty file set, no candidates and a positive verdict.

- **The confirmation pass is checked to have actually narrowed.** A harness that ignores the paths it
  is handed re-ran the whole suite and returned the same crowded number, which the gate reported as
  "re-measured on its own". It now says the command ignored `{paths}` and confirms nothing.

- **A `--gate-only` that matches nothing exits 2** instead of reporting that nothing was over budget;
  a leading `./` is stripped, since a machine-generated list is where that spelling comes from.

- **A file total is no longer suppressed by a body finding that failed to reproduce.** A 60-second
  file passed the gate because its slowest body sat one millisecond over the body budget and then did
  not confirm; the suppression now happens after confirmation, not before.

- **A version 2 report with no per-test rows is no longer called "measured nothing".** The guard needs
  both zero bodies **and** zero milliseconds of test time — the reporter treats the test collection as
  optional, and an all-skipped shard is not a failed run.

- **The gate refuses a red suite behind `--json` too**: the reporter records how many files failed, so
  a handed-over report carries the one fact it used to lose.

- **Duplicate test names collapse in the reporter** (`it.each` with no placeholder in the title gives
  every case the same `fullName`): the slowest body of a name is kept, so one problem is reported once
  and the second measurement belongs to the body it is attached to.

- **`--command` refuses to run inside a measured run** (`VITEST_AUTO_SPY_PERF_OUT` already set), which
  is what stops a composite `test` script from recursing, and the default report path carries the
  process id so two runs cannot erase each other's report.

- **Paths are quoted for the shell that will actually run them**: `cmd.exe` treats `'` as an ordinary
  character, so the confirmation pass on Windows was handed quotes it could not read.

- Budgets are clamped rather than trusted: `--max-file-ms 0 --factor 0` reported every file in the
  repository, including the ones that ran nothing.

- `perf` no longer offers `test.isolate: false` to a workspace whose builder already runs without
  per-file isolation (`@angular/build:unit-test` passes it itself and overrides the runner config),
  and its settings findings read every `vite*.config.*` in the repository rather than only the root.

- **`perf` no longer prints a run that measured nothing as though it were a measurement.** Measured
  on a workspace whose suite is built by the Angular unit-test builder: a bare run collected 1 830
  files, every one of them failed on `describe is not defined` or an unresolved alias, and the
  command reported "29.12s wall clock, 55.61s of CPU time" over a plausible-looking phase table —
  because transform and environment are real seconds however the files ended. There are now two
  guards: one before the run, which refuses a bare run in a repository with no root
  `vite(st).config.*` whose `test` script does not invoke `vitest` (and names `--command` and
  `--json` as the ways out), and one after it, which refuses any report in which no test body
  finished. Both exit 2.

- The perf reporter writes nothing at all unless `VITEST_AUTO_SPY_PERF_OUT` names a file, instead of
  throwing. That is what lets a repository whose runner config cannot be rewritten per run — an
  Angular builder that owns its `reporters` — declare it permanently and pay nothing for it.

- `perf`'s settings findings read every `vite*.config.*` / `vitest*.config.*` in the repository, not
  only `vitest.config.ts` at the root. A workspace that keeps its Vitest settings in a file of its
  own was being told to cap a `maxWorkers` it had already capped.

- **`runEffect` runs the previous run's cleanup, and refuses a destroyed effect.** It called the effect body only,
  so `onCleanup` callbacks piled up and every re-run leaked the previous closure; it now runs `cleanup()` then the
  body, the way Angular's own scheduler does, both under `untracked()` so a `computed()` wrapping the call no
  longer adopts the effect's producers. An effect whose view was torn down, or whose `EffectRef.destroy()` has
  run, is refused by name instead of being run again. Destruction is detected from two independent traces at once,
  and an unrecognised shape runs the effect rather than refusing it.

- **`toHaveSignalValue` no longer calls the spy it was handed.** A spec passing `service.load` instead of a signal
  had the matcher **call** the spy, fail opaquely, and leave a recorded call behind that broke
  `toHaveBeenCalledTimes` further down. It now recognises Angular's signal brand, refuses a spy by name without
  reading it, and throws on a non-function rather than returning `{ pass: false }`, which `.not` could hide.

- **`settleResource({ turns: 0 })` reports the rounds it actually spent.** It spent one and reported "after 0
  rounds"; the count is now taken after the work, and `{ turns: 0 }` is a check that fails without spending one.

- **`registerAutoSpyDefaults` from `vitest-auto-spy/angular` keeps a generic class's declared default
  next to an accessor list and `returns`.** The class overload still had the shape `provideAutoSpy`
  lost: `registerAutoSpyDefaults(FlagService, { gettersToSpyOn: ['flags'], returns: { isEnabled:
  false } })` failed with `No overload matches this call`, the class overload reading `T` back from the
  list as `{ flags: any }`. It now takes `T` from the class alone (`NoInfer`), as `provideAutoSpy`,
  `overrideAutoSpy` and `overrideComponentProvider` do. The token overload never had the defect: `T`
  is read off the `InjectionToken<T>` reference before the configuration is consulted, so
  `registerAutoSpyDefaults(TOKEN, { observablePropsToSpyOn: […], returns: {…} })` compiles without a
  type argument on TypeScript 5.4 through 6.0, and a type test now pins it. The core
  `registerAutoSpyDefaults` keeps the trap for the same reason `createSpyFromClass` does — `NoInfer`
  is above the core's TypeScript floor — so there the argument is still spelled out. Types only.

- **A seeded member of a type-driven double is never reconfigured by `returns` or `selfReturning`,
  and no mock API is reached for on it.** `registerAutoSpyDefaults(LOGGER, { returns: {…},
  selfReturning: ['channel'] })` in a setup file, then a spec seeding that very member —
  `provideAutoSpyForToken(LOGGER, { channel: () => asInstance(channelLogger) })` — threw
  `TypeError: asVitestMock(...).mockImplementation is not a function` out of the provider, before the
  first line of the test ran. `createAutoMock` stores a seed verbatim, so the member the
  configuration pass read back was the spec's own arrow function: not a spy, so the value could not
  go into the library's container, and the fallback then handed a plain function to the adapter. The
  merge rule already answers it — the call site outranks the registration, and a seed is documented
  as returned verbatim — so a member named in `overrides` is now left exactly as it was seeded,
  whatever `returns` or `selfReturning` say about it. That also settles the one case the old fallback
  did reach: a seeded `vi.fn()` used to be overwritten by `returns` and now keeps its own
  implementation, which is the same rule rather than a second one. Every member that survives the
  seed check is one the double built itself, so that path no longer imports the adapter at all.

- **`no-compile-components` names the `@defer` exception instead of promising more than it can
  see.** Under an inlining builder the rule reported every `compileComponents()` as doing nothing —
  but a component whose template holds a `@defer` block ships async class metadata, which that call
  resolves whatever the builder did with the template, and removing it fails the test at run time
  with `Component 'X' has unresolved metadata. Please call 'await TestBed.compileComponents()'`.
  Measured on a 1 862-file suite: 410 files called it, and removing all of them broke exactly that
  one class of file. The message now says the call is *usually* redundant, names the exception, and
  spells the `// eslint-disable-next-line vitest-auto-spy/no-compile-components -- @defer: async
  class metadata` that keeps such a call; the suggestion's own text carries the caveat too, since
  that is what a bulk edit reads. What is reported did not change — a spec file shows nothing about
  another file's template and this rule reads no types, so narrowing it by call shape would be a
  guess wearing the clothes of a check.

Size, min+gzip, measured commit by commit. Token registrations add 18 B to the core entry and 64 B to
`/angular` (21.57 → 21.64 kB). `/jasmine` and `/nestjs` carry the same core and changed no line of
their own: +415 B (12.45 → 12.87 kB) and +409 B (12.14 → 12.55 kB), past 3 % only because the base is
smaller — 406 B and 392 B from the trackers and `selfReturning`, the rest from token registrations.
`/setup` takes another 34 B from the `angular-router` link added to the shared documentation-link
table. The four new lint rules add 2.57 kB to `/eslint-plugin` (26.95 → 29.52 kB), a dev-time entry
no test bundle imports.

## [5.8.0] - 2026-09-11

### Added

- **`registerAutoSpyDefaults` takes an `InjectionToken` — from `vitest-auto-spy/angular`.** The
  registry reached classes only, so a double behind a token was assembled again in every file that
  provided it — the drift the registry had removed for classes. On a consumer suite of ~1 760 spec
  files one logger token was provided in 63 files through 35 distinct provider lines, a navigation
  token in 77 files through 39, and 197 `returns` entries of `undefined` for token doubles were
  repeated across 117 files. The `/angular` export adds a token overload over the very same registry,
  and `provideAutoSpyForToken(TOKEN)` reads it the way `provideAutoSpy(Class)` reads a class's: its
  seeds and its configuration are merged over the registration — lists unioned, `returns` and
  `overrides` key by key with the call site winning, scalars decided by the call site — and a
  registered `returns` stays a default a later `calledWith` / `resolveWith` wins over. A token row is
  an `AutoSpyTokenDefaults<T>`: what `createAutoMock` takes (`returns`, `selfReturning`,
  `observablePropsToSpyOn`, `strict`, `name`) plus `overrides`, every key checked against the token's
  `T`. The table form mixes class rows and token rows, each checked against its own key, and
  `clearAutoSpyDefaults(TOKEN)` from the same entry drops one. The core export stays class-only — the
  core entry may not name Angular's types — so a token handed to it is `TS2345 … not assignable to
  parameter of type 'ClassType<unknown>'`, and the repair is the import.

- **`selfReturning: ['channel']` — a method that answers the double itself.** The link a chained call
  needs is the one `returns` cannot spell, because the double does not exist when the literal is
  written: `inject(LOGGER).channel('auth').debug('…')` in a constructor died on `undefined` unless the
  spec seeded `channel` with `vi.fn().mockReturnThis()` after the factory — 29 times in 27 files of
  the same consumer, plus two near-identical hand-written logger factories, and neither form fits a
  registration or a `providers: []` array. `selfReturning` is a list on every factory's configuration
  (`createSpyFromClass`, `createSpyFromInstance` — where the answer is the instance —, `createAutoMock`,
  `autoMocked`, `provideAutoSpy`, `provideAutoSpyForToken`, a registration). It installs the same
  default `returns` does, so it counts as configured under `strict`, a later `calledWith` /
  `mockReturnValue` still wins and `resetAutoSpy` clears it; a method also named in `returns` answers
  that value, which is how a spec takes one link out of a registered chain, since lists only union. A
  name that is not a spied method is reported as `selfReturning names 'x'`, like `returns`. The name
  and the idea are `mockDeep`'s `{ selfReturning: true }`, narrowed to the methods that chain.

- **`no-unknown-use-value-key`: each key of an object `useValue` literal is checked against the
  provided type.** Angular types `useValue` as `any`, so `{ provide: ActivatedRoute, useValue: {
  queryParams$: of({}) } }` compiles for a class with no `queryParams$`, the code under test reads the
  real member, and the spec stays green over a fixture nothing reads. The consumer carries about 870
  object `useValue` literals, 375 of them for class providers and 495 for tokens; a hand count over 434
  class literals found two keys the class does not have, that `queryParams$` among them, under a spec
  that passed. The rule asks the checker for the provided type — `T` of an `InjectionToken<T>`, or a
  `provide:` class's instance type — and reports each literal key no member of it has. It checks
  **keys only**: whether a value fits is the broad form `no-mistyped-use-value` keeps to primitive
  tokens, because a `useValue` is normally a partial fixture. Silent on `any`, `unknown`, `object`,
  `{}`, primitives, arrays and index signatures, on a spread's keys and computed keys, on `multi: true`,
  and without `parserOptions.project` / `projectService`. A rule of its own rather than an option on
  `no-mistyped-use-value`, so a project can take one reading without the other. `error`, because it
  decides on the checker's answer; not in `configs.typeErrors`, because the finding compiles.

- **`vitest-auto-spy/angular-router` — an `ActivatedRoute` whose streams and snapshot cannot
  disagree.** `ActivatedRoute` keeps `snapshot`, `params`, `queryParams`, `data` and `fragment` in
  instance fields, so `provideAutoSpy(ActivatedRoute)` has none of them and a hand-written `useValue`
  has whichever half its author read first. In one consumer suite 99 spec files built the double by
  hand: 31 bare `provideAutoSpy(ActivatedRoute)`, 68 `{ provide: ActivatedRoute, useValue }` lines
  across 56 files — spelling out `snapshot` 37 times, `queryParams` 32, `params` 17, `paramMap` twice
  — and 35 partial snapshots patched in through a repository wrapper that silenced the type with
  `as never`, because the honest type asks for a whole `ActivatedRouteSnapshot`.
  `provideActivatedRoute({ params, queryParams, data, fragment, url, outlet, component, routeConfig })`
  provides **Angular's own `ActivatedRoute`**, built over one record: every stream is a
  `BehaviorSubject` of one field, the snapshot is Angular's own `ActivatedRouteSnapshot` of the same
  record, and both `ParamMap`s are Angular's. `injectActivatedRoute()` returns the handle —
  `setParams`, `setQueryParams`, `setData`, `setFragment`, `setUrl` and `set({ … })` — and each change
  replaces the snapshot first and then emits the streams that moved, in the router's order and with
  its equality, so a spec cannot observe a state a navigation never produces. `createActivatedRoute()`
  is the same double without a `TestBed`. The route is a one-node tree (`root` is itself, `parent`
  is `null`) and a real route to the real `Router`: `relativeTo` resolves against its `url`. It is
  built with the router's internal constructors, unchanged from Angular 20 through 22 and checked as
  the double is built; the specs compare its keys with `new ActivatedRoute()`, and the Angular range
  job now builds it on 20, 21 and 22. `@angular/router` joins the **optional** peers — this entry is
  the only one that imports it — and the entry weighs 2.09 kB min+gzip. It registers no hooks and
  imports no runner, so it works the same under `bun test`.

- **`no-ts-expect-error-on-double`: a type suppression over a double's configuration is reported.**
  A `@ts-expect-error` or `@ts-ignore` whose line configures a double — `nextWith`,
  `nextOneTimeWith`, `resolveWith`, `returnValue`, `mockReturnValue`, `mockResolvedValue`,
  `calledWith(…)` and the rest whose argument is checked against the method's signature — switches off
  the one check a typed double gives. On the consumer the rule reports 34 such directives in 15 files,
  every one with a reason written after it: four on overloaded clients, seven blaming "the collapsed
  generic" for a fixture the real instantiation rejects as well, nineteen over a fixture or a
  production type that disagrees with the declared one, and four deliberately outside the type to
  reach a default branch. So a reason does not silence it. The message names
  `Spy<X, { overload: { m: 'first' } }>` for an overloaded method and `ReturnType<X['m']>` for the
  rest, and the deliberate case keeps its directive under an `eslint-disable-next-line … -- <why>`,
  which reaches it because the report sits on the directive's line. `rejectWith` / `failWith` /
  `throwWith` take `unknown` and are not read. `error`, syntax only.

- **`no-constant-expect`: an assertion the spec already decided is reported.** `expect(true).toBe(true)`,
  `expect({ … }).toBeDefined()` — a value spelled out in the spec, under a matcher whose answer that
  value fixes: `toBe` / `toEqual` / `toStrictEqual` with constants on both sides, and `toBeTruthy` /
  `toBeFalsy` / `toBeDefined` / `toBeUndefined` / `toBeNull` / `toBeNaN` for any literal, object and
  function literals included. `vitest/expect-expect` sees the `expect` and is satisfied, and
  `@vitest/eslint-plugin` 1.6 has no rule about the value; on the consumer it reports four — two tests
  asserting nothing else, two importing a barrel for coverage. `.resolves` / `.rejects`, `toThrow` and
  every other matcher are left alone. `error`.

- **`no-compile-components`: `compileComponents()` under a builder that inlines resources.** The call
  fetches `templateUrl` / `styleUrls` at run time, so under the Angular CLI's test builders,
  `jest-preset-angular` or `bun-angular` it resolves at once and the `await` before it waits for
  nothing; under a JIT setup that reads those files while the test runs it is needed. No spec shows
  which, so the rule reports nothing until `['error', { builder: 'inline-resources' }]` says so — it
  ships in `recommended` at `error` and inert, the way the type-aware rules wait for a program, rather
  than as the plugin's first `off`. A suggestion drops the call (the whole statement when only
  `TestBed` is left) and the `async` of a hook or test that awaits nothing else; a `.then()` chain, a
  returned or stored promise and a concise arrow body are reported without one. On the consumer: 449
  calls in 411 files, 435 with the edit. The plugin ships thirty-six rules; the three, landing in one
  commit with `no-unknown-use-value-key`, add 2.57 kB min+gzip together to `/eslint-plugin` (26.95 →
  29.52 kB) — a dev-time entry no test bundle imports.

- **A strict double's getter nobody configured, and its stream nobody fed, are reported after the
  test.** Strict mode throws on a method nobody configured, but a spied getter still answered
  `undefined` and an observable property spy stayed a silent stream — the same "no data" branch, and
  nothing said so. A registration makes it common: on a consumer suite of ~1 760 spec files every
  `Router` double carried `gettersToSpyOn: ['url']` and `observablePropsToSpyOn: ['events']` from one
  `registerAutoSpyDefaults` row, and of the 119 files that doubled it 77 never configured `url` and
  100 never fed `events`. A read cannot throw where it happens — a failure diff that prints the double
  reads it, and a throw would break that message — so `setupAutoSpy({ unconfiguredReads })` (`'off'`
  by default, `'warn'`, `'throw'`) counts the reads while the test runs, from its own `beforeEach` to
  its `afterEach`, and reports them after it:
  `[vitest-auto-spy] Router.url was read 3 times and nothing configured it, and strict mode is on.`
  A getter read counts when it reached the scaffold nothing replaced — `mockReturnValue`,
  `mockImplementation`, `overrides` (a registered one included) and `mockReadonlyProp` configure it;
  a subscription counts when nothing fed the stream **by the end of the test**, so subscribing first
  and calling `nextWith` later is not a finding. `onUnstubbedRead({ className, member, kind, count })`
  — on `setupAutoSpy` or on one double, with `onUnstubbedCall`'s precedence — takes the findings
  instead of the report, from every double not built with `strict: false`, for a survey before the
  report goes on. Not part of `preset: 'strict'`. Covers `createSpyFromClass`, `provideAutoSpy`,
  `createSpyFromInstance`, and the observable properties of `createAutoMock` /
  `provideAutoSpyForToken`; `mockDeep` nodes stay out. The trackers ride every factory — with
  `selfReturning`, which landed in the same commit, +0.37…0.41 kB min+gzip on the core rows (16.80 →
  17.17 kB on `.`) and +0.41 kB on `/angular` — and `/setup`, which also carries the report, takes
  0.61 kB (16.36 → 16.98 kB).

- **`createComponentStub(Real, overrides?, { template }?)` in `/angular`: a child's stand-in that
  cannot drift from the child.** A hand-written stub restates the selector, the inputs and the
  outputs, and nothing checks the copy — a renamed input leaves the parent binding a property nobody
  declared while the spec stays green. On the consumer that shape was still 22 classes in 17 spec
  files after two clean-ups. The helper reads the copy from the real class's compiled definition
  (`ɵcmp`, `ɵdir`, `ɵpipe`): the selector, compiled back to the same selector list; every input
  under its public name, with its alias and transform, `input()` as a signal input and `model()` as a
  model; every output as an `EventEmitter`; `exportAs`; a pipe's name and purity, with the identity
  as its default `transform`. The stub is standalone, renders one `<ng-content>` per slot the real
  component projects, and works in `TestBed.overrideComponent(…, { remove: { imports: [Real] }, add: {
  imports: [Stub] } })` and next to `renderShallow(Parent, { keepTemplate: true, keepChildren: [Stub] })`.
  Not copied, on purpose: host bindings, providers, lifecycle hooks, queries. Each stub gets a
  component ID of its own, so stubbing the same child in every test prints no `NG0912`.
  `renderShallow` does not do this — it drops children instead of standing in for them. +1.02 kB
  min+gzip on `/angular` (21.64 → 22.65 kB).

- **`stubWebStorage('localStorage' | 'sessionStorage', { items, view }?)` in `/dom-stubs`.** An
  in-memory `Storage` a spec installs for itself — `getItem` / `setItem` / `removeItem` / `clear` /
  `key` / `length` with the platform's string coercion — and a handle whose `snapshot()` is the plain
  record to assert on. It goes through `mockValueProp`, so `restoreMockedProps()` and `setupAutoSpy()`
  put the previous storage back, and it lands on `document.defaultView` too when that is a separate
  object. The consumer carried four copies of a `TestingStorage` class for this. It is not a second
  `restoreWebStorage()`: that one repairs a broken environment once and leaves a working storage
  alone; this one replaces whatever is there, for one test, and installs in a `node` environment as
  well because the spec asked for it. +0.26 kB min+gzip on `/dom-stubs` (5.37 → 5.62 kB).

### Changed

- **`prefer-provide-auto-spy` names `selfReturning` for a chained call on a token.** Its token message
  used to recommend `provideAutoSpyForToken(LOGGER, { channel: vi.fn().mockReturnThis() })`, a seed
  that is stored verbatim and is no longer a spy; it now points at the third argument,
  `{ selfReturning: ["channel"] }`, which keeps `channel` assertable and configured under `strict`.

### Fixed

- **`provideAutoSpy` keeps a generic class's declared default next to an accessor list and
  `returns`.** `provideAutoSpy(FlagsConfigService, { gettersToSpyOn: ['flagsConfig'], returns: {
  isKeyEnabled: false } })` failed with `'isKeyEnabled' does not exist in type 'MethodReturns<{
  flagsConfig: any; }>'`: TypeScript checks a generic class argument after the configuration, reads
  `T` back from the list as `{ flagsConfig: any }`, and rejects the call before the class is read —
  either half alone inferred the default, and `overrides` with `returns` failed the same way. The
  consumer spelled the type argument out at eight call sites. `provideAutoSpy`, `overrideAutoSpy`
  and `overrideComponentProvider` now take `T` from the class alone (`NoInfer`, TypeScript 5.4 — every
  Angular `/angular` supports already needs a newer one). The core `createSpyFromClass` keeps the
  trap — `NoInfer` is above the TypeScript floor the core documents, and the older emulations were
  measured and do not block this inference — so AGENTS.md §6 and §17 say to spell the argument out
  there, and a type test pins both the rejection and the explicit form.

- **The `Map`-backed stand-in coerces keys, not only values.** `restoreWebStorage()`'s replacement
  stored `setItem(1, …)` under the number and `getItem('1')` missed it; keys now go through
  `String()` as the platform's do, and `key()` converts its index as an `unsigned long` (`key(-1)` is
  `null`, `key(NaN)` is the first key). +37 B min+gzip on `/setup`.

## [5.7.0] - 2026-09-11

### Added

- **A strict throw something swallowed fails the test anyway.** A call to an unconfigured method of
  a strict double throws where it happens — and on the consumer that throw was caught before it
  reached the test more often than anyone guessed: by a `try`/`catch` in the code under test, which
  took its error branch and reported the strict message as a business error, or by an RxJS operator
  with no error handler, whose rethrow goes through a `setTimeout` a fake clock never runs. The test
  stayed green without the answer it depended on. After a suite-wide `strict: true` went on, four
  of the ten areas its specs were split into counted 34 such tests and the other six reported the
  same shape, among them an init flow that simulated a server logout in every test and a payment
  spec that passed through the error branch instead of the purchase it named. Those were the ones
  people noticed by hand: run over the same suite once they had been fixed — 1758 files green under
  strict — the guard failed 65 more tests in 26 files, 47 of the calls in one player service spec.
  `setupAutoSpy({ swallowedStrictCalls })` — `'throw'` by default with
  `strict: true` and under the strict preset, `'off'` otherwise, `'warn'` to print — records every
  strict throw and, after each test, fails the test with the ones the runner never reported, each
  with its first frames. A test that provokes one on purpose takes it with
  `takeStrictViolations()` from `vitest-auto-spy/setup`, which is also the assertion: after
  `expect(() => cart.total()).toThrow(…)`, `expect(takeStrictViolations()).toHaveLength(1)`.
  The recorder rides the strict dispatch, so every entry point carries it — +0.16…0.19 kB min+gzip
  on the core rows — and `/setup`, which also pays for the report and the advice text, takes 0.41 kB
  (15.96 → 16.36 kB).

- **`autoMocked<T>(overrides, config)`** takes the configuration `createAutoMock` takes — `returns`,
  `name`, `strict`, `observablePropsToSpyOn`. It accepted seeds only, so under a suite-wide
  `strict: true` a double handed to the function under test as an argument could not say what its
  `void` members answer, and each one needed a `mockReturnValue(undefined)` of its own after the
  factory — two doubles on the consumer.

- **`no-mistyped-use-value`: a primitive token's `useValue` is checked against the token.** Angular
  types `useValue` as `any`, so `{ provide: IS_PLATFORM_BROWSER, useValue: {} }` compiles for an
  `InjectionToken<boolean>` — and an object is truthy, so on the consumer that spec ran in "browser"
  mode whatever its author meant. The rule asks the type checker: when `provide` is an
  `InjectionToken<T>` whose `T` is primitive-like — every member a string, number, boolean, bigint,
  enum, a literal of those, `null` or `undefined` — and the value is not assignable to `T`, it reports
  the token, the declared type and the value's type. Measured on the consumer: 259 providers of
  primitive-typed tokens in 179 spec files, 2 of them mistyped, both that `{}`. Object-typed tokens
  are out of scope on purpose — their `useValue` is usually a partial fixture, `createMock<T>()` is the
  typed tool there, and reporting them would be hundreds of findings nobody should have to rewrite.
  It is the plugin's second type-aware rule and, like the first, says nothing without
  `parserOptions.project` / `projectService` or on a checker without `isTypeAssignableTo`. `error`,
  because it decides on the checker's answer; not in `configs.typeErrors`, because the finding
  compiles.

- **`no-instance-lifecycle-spy`: a spy on an instance's lifecycle hook is reported.**
  `vi.spyOn(component, 'ngOnInit')` — or `jest.spyOn`, and `ngOnDestroy`, `ngDoCheck`,
  `ngAfterContentInit`, `ngAfterContentChecked`, `ngAfterViewInit`, `ngAfterViewChecked` — installs
  a spy Angular never calls: a view runs the hook it read off the class prototype when the component
  was created. So `expect(component.ngOnInit).toHaveBeenCalled()` after `fixture.detectChanges()`
  cannot pass, and a `.mockImplementation` never runs; on the consumer the real `ngOnInit` kept
  running under a hook a spec believed it had stubbed. The message names the repair — spy on
  `Cls.prototype` before the component is created, or assert what the hook does. `X.prototype` and
  `Object.getPrototypeOf(x)` are left alone, and so is `ngOnChanges`, which Angular calls as
  `this.ngOnChanges(…)` and therefore does reach an instance spy. `warn`, because it decides on a
  heuristic: a spec that calls `component.ngOnInit()` itself, or an injector destroying a service,
  reaches the instance spy, and one file's syntax cannot tell those apart. The plugin ships thirty
  rules, and the two of them add 1.1 kB min+gzip to `/eslint-plugin` (25.88 → 26.95 kB) — a
  dev-time entry no test bundle ever imports.

### Fixed

- **`returns` is a default the spec can still build on.** It was installed as the host mock's
  implementation, which replaces the library's dispatch — so a `calledWith`, `mustBeCalledWith`,
  `resolveWith`, `nextWith` or `failWith` configured on the same method afterwards was written into
  state nothing read any more, and the call kept answering the `returns` value with no report,
  `misconfiguration: 'throw'` included. It is exactly what a spec reaches for once strict mode names
  a method: seed a harmless default where the double is built, then give one test its own answer —
  on the consumer that pattern silently lost its override in at least four specs, and it made a
  suite-wide default such as `Router.navigate` resolving `true` unsafe to register at all. The value
  now sits in the spy's own container: a later argument-matched configuration wins for its
  arguments and every other call still gets the default, a later `resolveWith`/`failWith`
  supersedes it like any other configuration, `undefined` counts as configured under `strict`, and
  `resetAutoSpy` clears it. A callable the library did not build — a host mock seeded through
  `overrides` — is still configured through its implementation. One consequence to know: a
  `returns` value now survives `vi.resetAllMocks()`, as `calledWith` always did.

- **`strict: false` on a double now keeps it away from a global `onUnstubbedCall` too.** The
  precedence put the suite-wide handler ahead of the double's own `strict`, so the opt-out the docs
  call "the only way to exempt one double from a suite-wide default" exempted it only from a
  suite-wide `strict: true`. A suite whose policy is a handler — a survey that records every gap
  before the throw goes on, or a throw with exceptions of its own — kept charging the doubles that
  had opted out, a `registerAutoSpyDefaults(Class, { strict: false })` included. On a 1759-file
  Angular consumer that registered its fire-and-forget metrics service that way, a recording handler
  still logged 1182 calls in 440 tests from that one class. The order is now: the double's
  `onUnstubbedCall`, the double's explicit `strict: false`, the global `onUnstubbedCall`, the
  double's `strict: true`, the global `strict`. A double with `strict: true` still reports through
  the global handler rather than throwing.

- **One unresolved member no longer erases every key of a type.** `OnlyMethodKeysOf`, and through it
  `returns` and `onlyMethodsToSpyOn`, asked `T[K] extends Func` of each member — and a conditional whose
  checked type is the error type, a member whose type failed to resolve, answers `any` for the whole
  union. A global augmentation is exactly where that hides, because `skipLibCheck` never reports the
  `.d.ts` it sits in: on the consumer one line, `Logger: typeof AppLogger` on `Window` with
  `AppLogger` an interface, turned `MethodReturns<Window>` into an index signature, so
  `returns: { open: null }` failed with "incompatible with index signature" under `strict` and
  `returns: { removeEventListener: undefined }` with "not assignable to never" without it — in five
  specs, one of them failing the suite's type gate. The check is now written `[T[K]] extends [Func]`,
  which does not distribute, so the broken member is one key among the rest. A member typed `any` is
  treated exactly as before.

- **A strict error carries the stack of the call that made it.** The error was built with the default
  ten frames, and a call through a `createAutoMock` Proxy, an RxJS operator and the library's dispatch
  used them all up — the swallowed-call report then showed library frames and never the production
  line. It now records up to thirty frames, on a strict throw only.

- **An optional method is a method.** `announce?(message: string): void` is `Func | undefined` under
  `strictNullChecks`, and every type that asked `T[K] extends Func` answered no: `returns` rejected
  the key (`'announce' does not exist in type 'MethodReturns<Provider>'`), and `Spy<T>` typed the
  member as the bare function, so `.mockReturnValue` did not exist on it — while at runtime a
  type-driven double builds a spy for it like any other key, and a strict one throws for it. On the
  consumer that forced `createAutoMock<Required<T>>` and a hand-built `createFunctionSpy` in the
  specs of three interfaces. `OnlyMethodKeysOf`, `MethodReturns` and `Spy<T>` now read the member
  through `Required<T>`, which removes only the optionality — a required property typed
  `(() => void) | null` is still not a method.

- **`returns` works on a type that declares `toString()`.** `MethodReturns<T>` typed a declared
  `toString` as its return value, `string`, and every object literal inherits `toString` from
  `Object.prototype` as a function — so `{ returns: { reload: undefined } }` on a `Location` double,
  or on any class with its own `toString()`, failed with `Types of property 'toString' are
  incompatible`, whichever member it actually configured. Under a suite-wide `strict: true` that is
  exactly where `returns` is needed, and on the consumer it forced a `Location` double back to a
  `mockReturnValue` per method. A member `Object.prototype` also has now accepts the inherited
  member's type alongside its declared return; `returns: { toString: 1 }` is still rejected.

## [5.6.0] - 2026-09-11

**Why upgrade.** Console output a test did not ask for now fails that test, by name, with the line
that wrote it — and output made while a file loads fails the file. One line, `preset: 'strict'`,
turns every guard `setupAutoSpy()` has to its failing grade. A suite-wide `strict: true` finally
reaches the doubles a spec builds: it used to live in a copy of the module no spec file read.

### Added

- **Console output nothing absorbed fails the test that wrote it.** `setupAutoSpy({ strayConsole: 'throw' })`
  — `'warn'` prints the same report without failing, `'off'` is the default — puts a recording
  wrapper under whatever stands on `console` and fails the test when a call reaches it. Absorbed
  means the call never got that far: a `vitest-auto-spy/console` spy the test installed, or a
  `vi.spyOn(console, 'error').mockImplementation(…)`. A bare `vi.spyOn(console, 'error')` calls
  through, so it still counts. The failure names the test, quotes the method and the first three
  lines of what was written, and adds the first stack frame outside `node_modules` — which Vitest
  then turns into a code frame at the `console.error(…)` line itself. Output made outside any test —
  while the spec file is imported, in a `beforeAll` or `afterAll`, or by a callback that fired after
  its test had ended — fails the **file**, from an `afterAll`, so an import-time line from a
  third-party package cannot slip by either. The wrapper forwards every call unchanged, so the
  reporter's `stdout | file > test` attribution and `onConsoleLog` see what they saw before.

  It watches `log`, `info`, `warn`, `error`, `debug`, `trace`, `table`, `dir`, `dirxml`, `timeLog`,
  `timeEnd` and `count`, `group` / `groupCollapsed` only with a label and `assert` only when it
  fails. A console method a test replaced is put back after the test, one a file replaced after the
  file, so a silencing spy can no longer travel into the next file of the worker.
  `strayConsole: { allow: ['…', /…/] }` lets environment noise through — a string as a substring, a
  pattern searched — and is documented as the last resort. `guardStrayConsole(reaction)` is the same
  guard registered on its own. The library's own warnings go through `console.warn`, so under the
  guard they fail the test that caused them like any other output.

  Why it is needed on top of the reporter: on a 1759-file Angular consumer running `isolate: false`,
  three spec files that merely imported `vitest-auto-spy/console` left silent spies on the shared
  `console` for the rest of their worker, and which files' output disappeared depended on which of
  the three a worker happened to run first.

- **`preset: 'strict'` — every guard at its failing grade, in one option.** It sets
  `duplicateCopies`, `propsOutsideHooks`, `guardGlobals`, `prototypePollution`, `strayConsole` and
  `misconfiguration` to `'throw'`, turns `strayTimers` on, and `strayRejections` when zone.js is
  loaded; any option passed next to it still wins. It is a preset rather than `strict: true` because
  that name already means strict *doubles*, which change what an unconfigured call returns — a
  semantic switch, not a report grade — and the preset leaves it alone. So does it `blockNetwork`,
  which changes the code under test, and a failure on the `strayTimers` count, which lands on a file
  from `afterAll` and can charge it a callback the previous file scheduled after its sweep. The Angular half is `enableAngularDiagnostics()`, which needs the
  test environment first and so stays a line of its own: on the same consumer it found real defects
  in 25 files and 324 tests and cost nothing measurable, 12.5 s against 13.4 s for the full run.

- **`misconfiguration: 'throw'` — the library's own misuse reports fail at the call site.** A typo
  in `onlyMethodsToSpyOn`, `gettersToSpyOn` naming a method, a `returns` key no spy answers to,
  `injectSpy` handed a real instance, a write to `jasmine.DEFAULT_TIMEOUT_INTERVAL` and the deprecated
  `providedMethodNames` all printed a `console.warn`, and two of them printed it once per worker —
  so under `isolate: false` the one file that showed the line was whichever got there first, and
  every later occurrence was invisible. Under `'throw'` each occurrence throws where it was written,
  with no de-duplication. The grade sits on `globalThis`, so every bundle of the package reads it,
  and it is released when the file is over.

- **Three lint rules for console output.** `no-passthrough-console-spy` reports a
  `vi.spyOn(console, m)` nothing in the file gives an implementation: it records the call and then
  calls through, so the line still prints while the spec reads as though it had silenced it. The
  rule follows the spy through a `const` or a `let` a hook assigns, accepts `mockImplementation` /
  `mockReturnValue` and their `Once` forms, stays silent wherever the spy is handed to something it
  cannot follow, and offers `.mockImplementation(() => undefined)` as a suggestion.
  `no-console-in-spec` reports a spec that calls a printing console method itself, or assigns one
  (`console.error = …`), which nothing puts back. `no-import-time-console-spies` reports an import of
  `vitest-auto-spy/console` in a file that never calls `installConsoleSpies()`: the entry installs
  its spies when it is first imported, once per worker, and under `isolate: false` that silences
  every later file.

  All three are **`error`**, because each decides on a fact rather than a reading of the code — a
  spy with no implementation calls through, a call on the global console writes, and the import
  installs once per worker. Measured on the consumer's 1759 spec files: **0** reports for the first
  (its one console spy already had an implementation), **6 in 2 files** for the second (every one a
  `console.error` in a `subscribe` error callback), and **32 of the 39 files** importing the entry for
  the third, before that suite moved onto `installConsoleSpies()`. The plugin ships twenty-eight
  rules.

- **`withoutStrayTimerTracking(work)` in `vitest-auto-spy/setup`** runs setup work whose timers are
  never counted or cancelled as strays. `setupAutoSpy()` now runs its Web Storage probe inside it:
  jsdom answers every `setItem` / `removeItem` with a real `setTimeout(…, 0)` that dispatches the
  `storage` event, so under `isolate: false` each file started with timers of the library's own that
  `strayTimers` could charge to a file with no timer in it.

- **`onStrayTimers` says where each stray came from.** It received a count and nothing else, so a
  callback scheduled after the previous file's sweep — and therefore charged to the next file — took
  several full runs to trace on the consumer. The report now carries `timers`: each stray's kind, the
  spec file that was running when it was scheduled, and up to five frames of the scheduling call,
  those outside `node_modules` first. The stack is captured at scheduling, twelve frames at most, and
  formatted only for the callbacks that turn out to be strays; `describeStrayTimers()` in
  `vitest-auto-spy/setup` returns the same list, and the `--detect-async-leaks` warning quotes the
  first three.

- **`createAutoMock(overrides, { name })`**, and `provideAutoSpyForToken` passes the token's description:
  a strict report on a type-driven double read `Nothing configured observe`, with no hint of which of
  a spec's doubles it was. It now reads `Nothing configured InjectionToken CAROUSEL_RESIZE_OBSERVER.observe`.

### Changed

- **The strict report prints an instance by its class.** `Called as:` rendered every argument in
  full, so an unconfigured method handed a DOM node or a service walked everything that object could
  reach — and a run with hundreds of strict failures could take a worker's heap through the message
  strings alone. Plain data still prints, up to 200 characters per argument; anything else prints as
  `[HTMLDivElement]`, `[Session]`.

- **The teardown net explains itself in full once per file.** When a hook ahead of `setupAutoSpy()`'s
  own `afterEach` throws, the net puts the `mock*Prop` patches back and says why; in a run where
  every test's teardown threw it printed the full paragraph more than 600 times. The first time in a
  file it still does, and after that it prints one line with the count.

- **Under `strayConsole` the `/console` import installs nothing.** An import runs once per worker
  under `isolate: false`, so it cannot know which file it belongs to, and installing there is what
  silenced every later file. The spies stand in where `installConsoleSpies()` is called — in a
  `beforeEach` for one test, at the top of a spec file for all of its tests — and the guard puts the
  console back after each. Spies an import installed before the guard armed are taken off. Without
  the guard the import still installs, as before.

- **`restoreConsole()` keeps the spies.** It puts the console methods back and clears what they
  recorded, and the next `installConsoleSpies()` puts the *same* spies back. It used to forget them,
  which left the exported `consoleErrorSpy` and its siblings detached in every other file of the
  worker: on the consumer, the moment three files started calling `restoreConsole()` in `afterEach`,
  12 tests in 5 other files failed on `Number of calls: 0`, and output the global silence had hidden
  surfaced in 7 files. `let consoleSpies = installConsoleSpies()` in a `beforeEach` with
  `restoreConsole()` in an `afterEach` is the pattern, and the exported constants are the same
  objects as the bag's.

- **`injectSpy`'s "plain instance, not an auto-spy" warning and the `propsOutsideHooks` report are
  de-duplicated per spec file, not per worker.** Per worker, each printed in whichever file reached the
  token or the shared object first, so the file that showed it changed from run to run — and under the
  stray-console guard, which file failed would have too.

- **`createAutoMock<T>().constructor` is `Object`**, as it is on every other double of the package.
  It was `undefined`, so production code that builds an error message from `value.constructor.name`
  threw a `TypeError` of its own. A seed or a `delete` still decides it.

- **`provideHttpTesting()` verifies only the modules built from its providers.** A module assembled
  from `provideHttpClient()` and `provideHttpClientTesting()` directly used to be checked by
  accident, because some other file had switched a worker-wide policy on.

### Fixed

- **A strict double broke Angular's teardown.** Angular calls `ngOnDestroy` itself on every provided
  value that has one when the testing module is torn down, and a `createAutoMock` proxy has every
  member — so every `provideAutoSpyForToken` double, and every class double of a service with an
  `ngOnDestroy`, threw `Nothing configured ….ngOnDestroy` from inside `resetTestingModule` under
  `strict`. The throw skipped the `afterEach` hooks after it and failed the tests that followed, which
  is how turning on a suite-wide `strict: true` on the consumer produced hundreds of failures and the
  teardown net's report 600 times over. Angular's lifecycle hooks (`ngOnDestroy`, `ngOnInit`,
  `ngOnChanges`, `ngDoCheck`, the `ngAfter…` four) now answer `undefined` on a strict double and are
  still recorded. The package's own stand-ins — the observer, media-element and constructor stubs and
  the console spies — were checked under a suite-wide strict default and never inherited it; the
  `observe` / `unobserve` reports in that run came from the suite's own token doubles, which is
  strict mode doing its job.

- **A suite-wide `strict: true` never reached a double a spec built.** `setupAutoSpy({ strict: true })`
  and `onUnstubbedCall` wrote the default into module scope — in the copy of the module `/setup`
  carries — while `createSpyFromClass` read it from its own copy in `dist/index.js` or
  `dist/angular.js`. On the consumer a probe spec calling an unconfigured method passed with strict
  on, and so did the whole suite, 12 717 of 12 717 tests: the switch had never applied once.
  `setSpyEngine()` from `/setup` missed the adapter the root entry registered the same way. Both now
  live on `globalThis`, with the holder cached per bundle, and so does `enableAngularDiagnostics`'
  unspied-provider grade. `scripts/smoke-dist.mjs` checks each switch through two bundles of the
  built package, the stray-console guard and the misconfiguration grade included.

- **`overrides` on a spied getter was silently dropped.** A member named in `gettersToSpyOn` — or
  by a `registerAutoSpyDefaults` registration, which is how the consumer met it — is an accessor
  whose setter records the assignment and whose getter keeps answering `undefined`, so
  `provideAutoSpy(FlagsConfigService, { overrides: { flagsConfig } })` did nothing and nothing said
  so. The seed is now what the getter spy returns, and a later `accessorSpies.getters.x.mockReturnValue(…)`
  still wins. A seed on a member that only has a spied setter becomes a plain value.

- **`enableAngularDiagnostics()` checked only the first spec file of each worker.** Its per-test
  hooks were registered once per module. Under `isolate: false` the setup file runs again for every
  spec file while `vitest-auto-spy/angular` stays loaded for the whole worker, so every later file
  ran with no pending-request check and no per-test reset, and the doubles `shadowedProviders`
  remembers piled up across files. Every call outside a test now registers its own pair on the file
  or `describe` being collected; a second pair in one file does nothing twice, and a call from inside
  a test only re-configures the group.

- **`pendingRequests` broke every HTTP spec under `sequence: { hooks: 'list' }`.** With `'list'`, a
  suite's own `getTestBed().resetTestingModule()` and Angular's cleanup ran before the check, which
  then called `TestBed.inject` on the reset `TestBed` and built a fresh module — so every spec using
  `HttpClientTesting` failed from its second test on with "Cannot configure the test module when the
  test module has already been instantiated", and the check read an empty module and never saw a
  real open request. The old snapshot wrapped the static `TestBed.resetTestingModule`; both resets go
  through the instance. The snapshot now wraps the instance, and the check never injects into a
  module that no longer exists, so `afterEach` order no longer matters.

- **`shadowedProviders` reported doubles from a module that had been reset, and could build a real
  root service to do it.** The remembered doubles were cleared only by the once-registered
  `beforeEach`, so a block that reset and re-configured with real services got false "shadowed"
  reports; they are now cleared before every test and at every reset. Each remembered token was
  resolved through the whole injector chain, which for a stale `providedIn: 'root'` token built the
  real service and failed on its dependencies (`NG0201: No provider found for InjectionToken …`).
  It now asks the component's node alone and skips a double the module no longer returns. Its message
  also recommended `overrideComponentProvider(Cmp, Token, provideAutoSpy(Token))`, a signature that
  does not exist; it now shows `overrideComponentProvider(Cmp, ServiceClass)`, and
  `TestBed.overrideProvider(TOKEN, provideAutoSpyForToken(TOKEN))` for an `InjectionToken`.

- **`extendWithAutoSpies({ providers })` reported the real service a spec kept on purpose.** A
  fixture whose token the `providers` list overrides — the documented way to keep a real service —
  was still read through `injectSpy`, which printed its "plain instance, not an auto-spy" warning in
  every such test; under `misconfiguration: 'throw'` or `strayConsole: 'throw'`, both in
  `preset: 'strict'`, the documented pattern failed. A token the list names, as a `{ provide }` object
  or a bare class, nested arrays included, is now read with `TestBed.inject`, and the report is gone.

- **`provideHttpTesting({ verifyOnTeardown })` checked only the first spec file of each worker, and
  under `sequence: { hooks: 'list' }` nothing.** The check was an `afterEach` registered when
  `vitest-auto-spy/angular-http` was first imported, behind a worker-wide on/off that one file's
  `verifyOnTeardown: false` switched off for the files after it. Every module built from the
  providers now arms the check for the test that built it, through an environment initializer, so it
  reaches every spec file and a provider list hoisted to a constant; it reads the requests the
  `TestBed` instance's reset took, and never asks a reset `TestBed` for anything.

### Size and memory

**`/setup` +2.35 kB (13.61 → 15.96 kB, +17.2 %), and it is the console guard.** Most of it is the
report — method, quoted lines, caller frame and the repair — because the failure is only useful if
it says where to go; the preset, the misconfiguration grade and the stray-timer origins are a few
hundred bytes more. `/setup` is imported once per worker by the setup file. **`/eslint-plugin`
+1.51 kB** is the three rules; it is loaded by ESLint, never by a test run. **`/angular-http`
+0.26 kB** is the per-module arming and the reset snapshot, **`/angular` +0.79 kB** the diagnostics
fixes, the getter seed and the override read in `extendWithAutoSpies`. The core entries grew
0.34…0.43 kB each for the shared-settings holders, the misconfiguration grade, the bounded strict
report and the lifecycle-hook exemption. Total across all twenty-one: 235.2 → 244.1 kB, and the badge
moves 16.2 → 16.6 kB. The one new runtime import is `@angular/core` in `/angular-http`, for the
environment initializer — a peer its `@angular/common/http` import already requires; no core entry
imports anything new.

**Under `strayTimers`, a scheduled timer costs about 1.6 µs more.** The stray-timer origins are a
stack captured at every `setTimeout`, `setInterval` and `requestAnimationFrame`: a `setTimeout` +
`clearTimeout` pair on Node's real timers goes from 116 ns tracked in 5.5.0 to about 1.75 µs (70 ns
untracked), and a pending timer holds about 0.9 kB more until it fires or is swept (Node v24.19.0,
Apple M4 Max). Nearly all of it is V8 building the stack — about 0.9 µs for any depth, so the
twelve-frame cap is not what to tune. `preset: 'strict'` turns `strayTimers` on, so it pays this too;
without `strayTimers` nothing changed. Spies are unaffected: creation and first call stay within
1.5 % of 5.5.0 on a 100-method double, and the retained bytes are identical.

## [5.5.0] - 2026-09-11

**Why upgrade.** 5.4.0 lost `calledWith`, `mustBeCalledWith` and `resolveWith` on every spy in a
suite that loads more than one copy of the package, and this puts them back. A key a test leaves on
`Object.prototype`, which stops every later file in the worker from collecting while the run reads
zero failures, is now named by file. And the ESLint plugin reports the hand-rolled doubles it could
not see — stub classes, doubles typed `{ m: Mock }`, and a `let` a `beforeEach` fills in.

### Added

- **The ESLint plugin sees the stub-class double and the declared structural double** — two shapes it
  was blind to, both found by auditing a consumer of 1759 spec files that runs every rule of
  `recommended` at `error` with no `eslint-disable` anywhere, i.e. one where a remaining hand-rolled
  double is by definition one no rule could see.

  `no-stub-class-double` (**`warn`**) reports a class whose own fields are `vi.fn()`s —
  `class PaymentCardServiceMock { load = vi.fn(); }`, which is an object of `vi.fn()`s with a `new` in
  front of it and drifts from its class the same way. `prefer-create-spy-from-class` matched an
  `ObjectExpression` and a class declaration is not one; that blind spot held **112 `vi.fn()` fields
  in 46 classes across 32 files**. It reports at **one** field, where the object rule needs two,
  because the ambiguity the threshold exists for does not arise — nobody writes an options bag as a
  class — and the shapes that do hold a `vi.fn()` field without being a service double are subtracted
  outright: a **decorated** class (a test host, whose fields are event handlers), one with an
  **`implements`** clause (which cannot drift — the compiler holds it to the type), one that
  **`extends`** anything, and one with **no name of its own** (a class expression in a property slot,
  replacing a module export). Option `{ minRunnerFns }` raises the count.

  `no-structural-double` (**`warn`**) reports an object of `vi.fn()`s bound to a name whose *declared
  type* is an object of Vitest `Mock`s — `let card: { load: Mock }`, filled in a `beforeEach`. The
  annotation is the proof the count-based rule lacks, so this fires at a single `vi.fn()`, and it sits
  **below** `prefer-create-spy-from-class`'s threshold so one double never draws two reports. A bare
  `let fn: Mock` is never reported and must not be: that is a plain `vi.fn()` callback and `Mock` is
  its correct type — 109 of the consumer's 290 `Mock` references are that, against 120 in the member
  position, every one of which was assigned an object literal of `vi.fn()`s.

  Both are `warn` rather than `error`, and the reason is the evidence rather than the finding: each
  decides on a heuristic with no `provide:` beside it to settle the question, and a project that
  disagrees with the reading must be able to switch it off without losing the rule that reads a count.
  Measured before the severity was chosen, on the consumer's 1759 files: **12 reports across 8 files**
  and **115 across 74**.

- **`prefer-provide-auto-spy` reads `useClass:` and `useValue: new StubMock()`.** The string
  `useClass` appeared nowhere in the plugin, so `{ provide: PaymentCardService, useClass: PaymentCardServiceMock }`
  — the shape 22 of that consumer's stub classes are registered through — was reported by nothing, and
  a stub instantiated by hand in a `useValue` slipped past for the adjacent reason (the object reading
  answers for an `ObjectExpression`, and a `new` expression is not one). One `vi.fn()` field is enough
  here because the `provide:` proves the class is a service double, and the new message says what the
  other two cannot: the whole registration becomes `providers: [provideAutoSpy(Class)]` and the stub
  class can be deleted, with its tuned returns moving to `{ overrides: … }`. Stays at **`error`** with
  the rest of the rule — its evidence is a `provide:`, not a heuristic — and it reported **18 times
  across 9 files** on that suite. A class the linted file does not declare (a shared `*.mock.ts`) still
  resolves to nothing and is still not reported; that part of the gap stays open.

- **`prefer-provide-auto-spy` follows a name a hook fills in, and reads `useExisting:` and
  `TestBed.overrideProvider`.** Three migration shards reported the same blind spot independently, and
  the starkest of them put it this way: *all six* of its `provideAutoSpy` opportunities were written
  as a `let` declared above the TestBed and assigned in a `beforeEach`, so across an entire 170-file
  shard the plugin reported nothing but `prefer-render-shallow`. The rule already followed a name to a
  `const` initialiser; it now follows either spelling of a single binding —

  ```ts
  let nav: { go: Mock };
  beforeEach(() => {
    nav = { go: vi.fn() };
    TestBed.configureTestingModule({ providers: [{ provide: NavService, useValue: nav }] });
  });
  ```

  — and stops at the **second** write, where what the name holds at the use site depends on run order.
  `useExisting:` joins `useClass:` (Angular aliases the token instead of constructing the stub per
  injector; neither difference changes the repair), and `TestBed.overrideProvider(X, { useValue: … })`
  is read as the same substitution from outside the array, with a message of its own for that call
  site — `TestBed.overrideProvider(X, provideAutoSpy(X))` is the whole replacement, because
  `provideAutoSpy` returns `{ provide, useValue }` and `overrideProvider` reads the `useValue` off it.
  A call whose descriptor is **not** an object literal is left alone, which is what keeps the arm
  usable: 28 of one consumer's 61 override calls already hand over a `provideAutoSpy(…)`.

  Measured on the same 1759 spec files: the rule goes from 18 reports to **154 across 87 files** — 100
  `useValue`, 28 of them behind a token, 20 stub classes, 6 at an override call. It stays at `error`,
  because every one of those reports has a `provide:` or an override token beside it; most of them were
  previously `no-structural-double`'s at `warn`, whose message recommends `createAutoMock<T>()` — the
  right answer for a double *without* DI and the wrong one here.

  Two neighbours were re-cut so that one double still draws one report. `prefer-create-spy-from-class`
  and `no-structural-double` stand down when the literal is what a `useValue` hands to DI **or is bound
  to a name that is**, read forward through the scope manager rather than off the enclosing property;
  `no-stub-class-double` stands down for a class an override's descriptor names. Their counts on that
  suite move to **10 in 7** and **5 in 4** — 112 of those doubles turn out to be behind DI — and their
  severity does not move with it: the argument for `warn` was the evidence, not the volume.

- **`no-overridden-provider` sees a registration a `TestBed.overrideProvider` replaces.** An override
  wins over a module provider whenever it runs, so `providers: [provideAutoSpy(X)]` beside a later
  `.overrideProvider(X, …)` is a double the spec configured and nothing uses — found by a shard as two
  dead auto-spies in one file, and 9 reports in 5 of the consumer's files, every one of them a
  configured `provideAutoSpy(X, { instanceMethodsToSpyOn: […] })` buried by a barer provider for the
  same token. `error`, with the rest of the rule.

  The arm is narrow on purpose, and each condition came off a real file: the same suite compared by
  **identity** (an override in a nested `describe` decides for that block alone, and the consumer has
  that shape), the override written directly in a `beforeEach` / `beforeAll` so every test of the suite
  reaches it (one file overrides three tokens from a helper three of its thirty-four tests call, and
  reporting those would have been three false positives), and a `providers` array that is not a
  decorated class's own — reaching a component-level provider is the documented use of
  `overrideProvider`, not a defect. A suite that calls `TestBed.resetTestingModule()` is exempt
  outright, and a registration the array itself already buried is reported once.

- **`no-mocked-for-spy` still names exactly `Mocked` and `MockedObject`, and the reference page now
  says why the other seven are not oversights.** The dividing line is the type parameter rather than
  the spelling: `Mocked<T>` takes any `T` and maps its members, while `Mock<T>`, `MockInstance<T>`,
  `MockedFunction<T>`, `MockedFunctionDeep<T>` and `PartialMock<T>` all constrain `T` to
  `Procedure | Constructable`, so none of them can name a class at all — each types one `vi.fn()`,
  which is correct usage. `MockedClass<T>` is a mocked class *constructor*, whose counterpart here is
  `createSpyClass` / `mockConstructor`, and `MockedObjectDeep<T>`'s is `mockDeep<T>()`, typed
  `DeepMockProxy<T>`. A suite that types its doubles as `Mock` is therefore not writing `Mocked<T>` in
  another spelling; it is writing the *members* of a hand-built object type, which is
  `no-structural-double`'s subject — a rule of its own rather than an arm of this one, because its
  finding **compiles** and everything in `configs.typeErrors` has to be a finding that does not.

- **One enumerable key left on `Object.prototype` stops a worker collecting, and the run still looks
  green.** `setupAutoSpy()` now watches `Object.prototype`, `Array.prototype` and
  `Function.prototype`, takes back off any own enumerable key a test added, and fails that test by
  name — `prototypePollution`, defaulting to `'throw'`; `guardPrototypePollution` is the same check
  registered on its own. Vitest assembles a file's hooks in `mergeHooks`, which walks its hooks
  object with `for…in`, so one inherited key is spread as if it were an array during **collect**:
  `TypeError: Spread syntax requires ...iterable[Symbol.iterator] to be a function`, with no stack,
  because every frame of it sits under `stackIgnorePatterns`. Under `isolate: false` the key outlives
  the file that wrote it, so the casualties are that worker's whole tail. Found in a 1759-file
  consumer, where the report read `145 failed | 1613 passed` over `11880 passed | 0 failed` — zero
  failing tests because those 145 files never ran — and the count wandered across 0, 75, 83, 122, 135,
  145 and 155 on an unchanged tree, since a run whose writer happened to go last came out green. The
  write is nearly always accidental: patching `Object.getPrototypeOf(instance)` to decorate a class
  hands you `Object.prototype` itself the moment `instance` is an object literal from a `useValue`
  provider or a test double. A key the environment already carried is left alone, so a project's own
  prototype polyfill is not swept.

### Documentation

- **A member read while the component is being constructed can only be seeded by the provider.**
  `mockReadonlyProp(spy, 'paymentParams', …)` written below `TestBed.createComponent` never runs: the
  component read the member in a field initializer, the `TypeError` came out of the component's own
  line, and the stack names the component rather than the seeding that is missing. Three shards
  discovered that independently. §9 and the error → fix table now say it, with the one repair —
  `provideAutoSpy(X, { overrides: … })`, or a token factory's second argument. It is deliberately not a
  lint rule: on the consumer's 1759 files, 154 `mock*Prop` calls in 50 files are written after the
  first render and every one of them is correct, so the shape carries no signal. Nor can the helper
  say it at run time — it is never reached.

- **`arr.map(asInstance)` infers `unknown[]`.** Passing the overloaded helper by reference resolves
  against its `DeepMockProxy<T>` overload, from which `T` cannot be inferred; `arr.map((spy) => asInstance(spy))`
  gives each call its own inference, and `asInstances(a, b, c)` keeps tuple types for a fixed set. In
  the error → fix table.

### Fixed

- **`doctor` reported a freshly generated library as a broken tsconfig.** `tsconfig-glob-matches-nothing`
  exists for the codemod that turned `src/**/*.spec.ts` into `src*.spec.ts` over specs that were
  there, and it also fired — as an `error`, failing the command — on a correct `src/**/*.spec.ts` in
  a library nobody had written a spec for yet: six of seven errors on a 14 751-file consumer were one
  scaffolded library, one `index.ts` per project. The only fix the message offered was deleting the
  tsconfig, i.e. taking away the one file the first spec will need. The check now asks whether files
  with the pattern's ending exist in **the config's own directory tree** — its directory, not the
  pattern's prefix, which is exactly what a broken glob gets wrong. If they do, the glob is missing
  them and it stays an `error`; if there are none, it is an `info` that says nothing is unchecked
  yet. A pattern whose last segment names one file keeps the `error` whatever the tree holds.

- **`calledWith`, `mustBeCalledWith` and `resolveWith` went missing from every spy in a consumer that
  loads more than one copy of the package.** 5.4.0 started sharing the helper bundles on the
  prototype every fast spy inherits, and recorded "already shared" against the *bundle* alone. That
  record is only correct while there is one prototype in the process, and there routinely is not:
  `dist/index.js` and `dist/angular.js` are each built unsplit, so each carries its own `fast-spy`
  and its own `spy-decoration`, while the mock adapter every spy is built through is pinned to the
  single `dist/shared-state.js`. A spy therefore reaches the `attachHelpers` of a copy that does not
  own its prototype, the bundle was written onto that copy's prototype instead, and the spy inherited
  nothing — `spy.method.calledWith is not a function`, on 175 tests of one Angular suite, while the
  observable bundle stayed because the copy that recorded it did own the prototype. The bundle now
  goes on the prototype the **target** has, read off the target rather than off the sharing copy's
  own module scope, and the record of what is already on it **lives on that prototype** under a
  `Symbol.for` key: it is the one object every copy holds, so any number of copies in any load order
  read the same answer, and which copy's sink is registered stops mattering. Keeping that record per
  copy is not enough — two copies then both believe they own the prototype and the second overwrites
  the first, which trades a missing helper for one that rejects the spy it was called on
  (`calledWith was called off its spy`, since each copy's `calledWith` reads the spy through that
  copy's own internals class). So the first bundle to claim a key keeps it and every later bundle
  falls back to own properties on the spy, which is what every spy had before the bundles were
  shared at all. The sharing moved from `spy-decoration` into `fast-spy`, where the prototypes and
  their descriptors already live: `/rxjs`, `/bun` and `/node`, which reach the first module and not
  the second, each came out slightly smaller than in 5.4.0.

- **`propsOutsideHooks` graded the library's own `blockNetwork` stubs as written outside a hook.**
  The epoch-opening `beforeEach` was registered after the hook `blockNetwork` installs its stubs
  through, so `open`, `send` and `fetch` were stamped with the previous test's epoch and the sweep
  reported its own patches — once per worker, behind whichever spec file went first: 13 stderr
  blocks on one full run of a 1759-file suite over 13 workers, every one naming a spec that patches
  no property at all. The same ordering is what made the strict grade unusable —
  `propsOutsideHooks: 'throw'` failed a run of a single spec file on the stubs, which is why the
  consumer kept `'warn'`. The opener now registers ahead of every stub-installing hook
  `setupAutoSpy()` installs, and `setup-hook-order.spec.ts` holds the pairing: its first test fails
  on exactly that throw if the order regresses. The spec lives in a file of its own because the
  grader reports each patched property once per worker — next to the other `blockNetwork` suites the
  first report is spent before it runs, and the regression sits behind the dedup, silent.

### Size and memory

**`/eslint-plugin` +2.78 kB (21.59 → 24.37 kB, +12.9 %), and it is the rules.** `stub-class` (the
new `no-stub-class-double`), `declared-double` (`no-structural-double`) and `provider-override`
(the `TestBed.overrideProvider` reading shared by `prefer-provide-auto-spy`, `no-overridden-provider`
and `no-stub-class-double`) are new modules, and `bindings` now follows a name to the hook that fills it in. The entry is loaded
by ESLint in the editor and the lint job, never by a test run, so no spec pays for it; its cold import
is 101.6 → 117.4 kB of module graph.

**`/setup` +0.64 kB (12.97 → 13.61 kB, +4.9 %): the prototype-pollution guard, most of it the
message.** The report has to say why a key on `Object.prototype` kills collection and what to patch
instead, because the runner shows no stack to start from. `/setup` is imported once per worker by the
setup file, and the check it adds runs `Object.keys` over three prototypes after each test.

**The core entries** — `.` +0.12 kB (+0.7 %), `/rstest` / `/react` / `/vue` / `/svelte`
+0.26…0.27 kB (+1.7 %), `/angular` / `/nestjs` / `/console` / `/jasmine` +0.14…0.16 kB — carry the
multi-copy fix above: the claim record under a `Symbol.for` key on the shared prototype. `/rxjs`,
`/bun`, `/bun-angular` and `/node` went down 0.02…0.05 kB. Total across all twenty-one: 230.1 →
235.2 kB. No entry gained a runtime import of a peer.

**Memory is flat and creation is not slower.** Against the published 5.4.0, on the `/node` entry
over 100 000 spied methods, median of seven: **2.89 kB per spied method either side**, 25.75 kB per
lazy spy either side, spy creation 21.7 → 19.7 µs and the first call of every method 4 357 → 4 227 ns.

## [5.4.0] - 2026-09-10

**Why upgrade.** A setup file registers spy defaults for a dozen classes in one table instead of a
dozen calls, a `renderShallow({ keepTemplate: true })` template keeps its own pipes and directives,
and doubles got lighter — an untouched `createAutoMock<T>()` retains 705 B where it retained 1 249.

### Added

- **`registerAutoSpyDefaults` also takes a table.** A setup file that registers a dozen classes
  wrote a dozen near-identical calls; `registerAutoSpyDefaults([[Router, { … }], [AccountService, { … }]])`
  is the same registrations said once. Rows apply in order — a later row for a class an earlier row
  named replaces it, exactly as a second call does — and both forms share one registry, so a table and
  a per-class call in the same file mix freely. The row is checked against **its own** class rather
  than against a widened common type: a key the row's class does not carry fails on that row's line,
  and the diagnostic names that class's members and nothing else. `AutoSpyDefaultEntry<T>` is exported
  for a row built outside the literal.

### Documentation

- **What jsdom actually costs, measured once instead of argued twice.** Two earlier measurements
  disagreed by a factor of forty about the per-file price of a DOM, and the reason turns out to be
  the isolation mode rather than the DOM: on 40 trivial spec files, one worker, `isolate: true`,
  jsdom costs **228 ms of user CPU per file** over the `node` environment, because the environment is
  rebuilt per file. Under `isolate: false` the same set costs **5.8 ms per file** — one build per
  worker, amortised. `happy-dom` sits between them (92 ms per file isolated), and on this package's
  own 117-file Angular suite it is 26.5 s of user CPU against jsdom's 23.2 s, or 12 % less. `perf`
  now offers that swap as `perf-environment-engine`.

- **The worker count is a memory setting.** `perf` reports `perf-workers` on a run over a minute of
  summed CPU that declares no `maxWorkers`: 1.42 GB of resident memory plus ~155 MB per worker, so a
  cap of four on a 16-core machine is about 1.9 GB, and the wall clock it costs was 2.8 % on a field
  deployment. Documented in `utilities/cli` on both language sides.

- **The `mock*Prop` journal holds strong references, and the docs now say what that means under
  `isolate: false`.** Every entry keeps the patched object and the descriptor it replaced, and an
  undone patch is marked rather than spliced out, so the list is only ever emptied wholesale by
  `restoreMockedProps()`. Per-file under `isolate: true`; per-worker without it.

- **The per-method constants, published.** A lazy placeholder is 294 B and 191 ns, materialising it
  on first read is 1 923 B and another 454 ns, and a bare `vi.fn()` is 5 783 B and 3 380 ns — so a
  touched method is 3.0× lighter and 5.2× faster to build, and an untouched one 20× lighter. The
  spread is published with the median, because the last of the three is wide.

- **The size table says what the framework entries weigh.** `react`, `vue` and `svelte` are 16.1 kB
  each because that is what the core weighs: `src/react.ts` is a barrel whose own code is seven bytes
  in the bundle. Nobody should go looking for weight in it.

- **`cold-import` prints this package's share of each entry's import time.** The same import is
  measured again with the peers already resident, so the table now says that `.` is 2.8 ms of 18.9
  and `./angular` 3.1 ms of 84.0 — the rest is Angular, Vitest and rxjs. Without the denominator any
  future size-against-speed argument is held with the wrong number.

### Fixed

- **`renderShallow({ keepTemplate: true })` kept the template and dropped the vocabulary it is
  written in.** The override replaced the component's `imports` with `keepChildren ?? []` whether or
  not the template survived, so a kept template lost its own pipes and directives with it: a
  `{{ label | shout }}` failed with `NG0302: The pipe 'shout' could not be found`, and an attribute
  directive was worse — `el.injector.get(MarkDirective, null)` came back `null`, nothing threw, and
  the spec stayed green over behaviour that never ran. The override now keeps the component's own
  scope minus the child *components*, which is what makes the render shallow; `keepChildren` is
  added to it rather than substituted for it. A child re-exported by an imported `NgModule` still
  renders — the module is kept whole, because dropping it would take the pipes and directives it
  exports with it. `bench-angular/baseline.json` is re-measured on the fixed version: the
  `keepTemplate` rung is 1.29× the full cycle where it read 1.60×, and the difference is a template
  that now actually renders.

- **`sideEffects` did not list `dom-stubs.js`.** The entry schedules its sweep sentinel and installs
  its own copy of the fast-spy prototype on import, so it is a side-effect module, and the field said
  otherwise. Verified rather than reasoned: a two-line esbuild entry point whose only statement is
  `import 'vitest-auto-spy/dom-stubs'` bundled to **0 bytes** without the glob and 8 853 B with it.

- **`coverage-include-recompiles-globs` gave Vitest 5 advice about a bug Vitest 5 fixed.** The check
  described a provider that recompiles the pattern list on every filename, which stopped being true
  in `BaseCoverageProvider.getGlobMatchers()`. The measurement behind it stands and still applies to
  the versions the package supports (peer `>=2.1.0`), so the check is gated on the installed major
  instead of being removed, and its message names the mechanism correctly.

### Internal

- **`node:test` ran on a flag Node 26 removed.** `test:node` passed
  `--experimental-transform-types`, which Node 26 dropped along with the transform behind it, so the
  job died on `node: bad option` before a single test — and 26 is in the matrix on purpose, next to
  22 and 24. Dropping the flag is not enough on its own: strip-only mode is the whole of what Node 26
  has, and it rejects a parameter property with `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`. The ten in
  `fast-spy`, `function-spy`, `nest-unit` and `observable-spy` are now a field and an assignment,
  which is what the compiler emitted for them anyway under `useDefineForClassFields: false`. The
  suite is its own guard from here: with no flag it runs strip-only on every Node, so non-erasable
  syntax reaching the `/node` graph fails `npm run check` on the maintainer's machine instead of one
  job on CI. 27 tests pass on 22.23.1, 24.19.0 and 26.7.0.

- **The heap-plateau invariant grew an arm that can actually fail, and three more populations.**
  The existing arm sweeps with `vi.clearAllMocks()` inside the cycle, and on Vitest 5 that *empties*
  the mock registry — so a regression back to `vi.fn()` would have plateaued at `ratio 1.000` and
  passed. The new arm runs the same cycle without the sweep, where the registry only grows; put on
  the runner engine it fails at `ratio 1.488` with the heap climbing to 610 MB, while every sweeping
  arm stays green. The cycle is also parameterised over four factories — the class spy materialised
  and untouched, `createAutoMock` and `mockDeep` — since they retain along four different routes.
  Together, +0.5 s on `test:invariants`.

- **The docblocks on `mock-registry.ts` described `@vitest/spy` before version 5.** They said mocks
  enter one module-level `Set` on creation and that nothing removes them. On 5, `REGISTERED_MOCKS`
  holds `WeakRef`s drained by a `FinalizationRegistry`, `clearAllMocks()` walks `DIRTY_MOCK_STATES`
  instead, a mock joins that on its first *call*, and `mockClear()` takes it back out. The code was
  right; the comment that a reader would use to decide whether the epochs can be touched was not.

### Size and memory

**Doubles got lighter, measured on `bench:memory` (2026-09-10, Vitest 5.0.0).** A materialised
method retains **1 923 B** where it retained 1 971, because the helper bundle now lives on the
prototype every fast spy inherits instead of being copied onto each spy — 48 B per materialised
method, in every arm and both widths. An untouched `createAutoMock<T>()` retains **705 B** where it
retained 1 249: its Proxy handler used to be an object and seven trap closures per double, and it is
now one handler for the whole run with everything that varies kept on the Proxy's own target. A
runner-backed mock (`setSpyEngine('runner')`, Bun, `node:test`) is a foreign object with no
prototype of ours and still gets the copy. The stream handle is built on the first stream helper
rather than on every spy.

**`dist/shared-state.js` is 7.3 kB → 4.9 kB.** `guardAccessorSpies` lived in `mock-adapter.ts`,
which is pinned into that file, so it dragged `redefine-failure` and its whole message in with it —
a sixth copy of code every entry's graph already carried. It now lives in
`redefine-accessor-spy.ts`, next to the `defineProperty` that raises the failure.

**Entry sizes**, against the 5.3.0 baseline: `.` +0.22 kB (+1.4 %), `/angular` +0.17 kB (+0.8 %),
`/bun-angular` +0.27 kB (+1.5 %), `/react` / `/vue` / `/svelte` +0.10…0.11 kB (+0.6 %). That is the
new code — the shared-prototype path, the singleton auto-mock traps, the kept-template branch, the
memoised NgModule verdict and the defaults table. Four entries went the other way on the
shared-state split: `/dom-stubs` −0.09 kB, `/setup` −0.07 kB, `/diagnostics` and `/jasmine-compat`
−0.03 kB each. Total across all twenty-one: 230.1 kB.

**`/rxjs` is the one entry over 3 %: +88 B on 2.19 kB (+4.0 %), and it is worth naming exactly.**
The rxjs stream helpers now go on the shared prototype like every other bundle, so `observable-spy`
reaches `attachHelpers` in `spy-decoration`, which reaches `isFastSpy` in `spy-probe` — and that puts
`spy-probe` into the chunk this entry downloads, `isThenable` included, which `/rxjs` never calls.
The shared chunk goes 1 942 → 2 795 B raw for it. Extracting `isThenable` into a module of its own
was tried and measured: it saved nothing on `/rxjs` (+1 B) and made the whole package **570 B
larger**, because a fifth chunk boundary costs more than the function does. So the 88 B stays, and
what it buys is seven fewer own property slots on every materialised spy in a suite that loads
`/rxjs` — which, in an Angular suite, is every suite.

**Memory is flat and creation is not slower.** Against the published 5.3.0, on the `/node` entry over
100 000 spied methods, median of seven: **2.89 kB per spied method either side**, 25.75 kB per lazy
spy either side, spy creation **21.7 → 21.0 µs** (−3.2 %) and the first call of every method
**4 459 → 4 331 ns** (−2.9 %). The prototype-shared helper bundle and the singleton auto-mock traps
pay for the defaults table's registry lookup rather than the other way round.

## [5.3.0] - 2026-09-10

**Why upgrade.** A first lint run on a suite that has not chosen `renderShallow` is no longer red:
`prefer-render-shallow` is a `warn` in `configs.recommended`. Every rule also has its own anchor in a
reference page, so a config can link to the rule it turns down.

### Documentation

- **A per-rule reference, separate from the setup page.** `docs-site/utilities/eslint-rules.md` gives
  each of the twenty-three rules a section under a stable anchor —
  `…/utilities/eslint-rules#no-bare-called-with` — so a consumer's config can link to the rule it
  turns down instead of to a page. Each section answers the six questions a thematic table cannot:
  what counts as a finding, what the rule _decides on_ (AST shape, a name, the whole file, or the
  type checker, which is what tells a reader when it will stay quiet and when it will be wrong), the
  finding before and after, the concrete failure a suite gets without it, where it reports working
  code and what quiets it, and why its severity is what it is. `docs-site/utilities/eslint-plugin.md`
  stays the page about installing it. Russian at `docs-site/ru/utilities/eslint-rules.md`.

- **Three severities the docs still reported from before 4.0.0.** `prefer-native-spy-api` and
  `jasmine-namespace-without-entry` ship at `error` and have since 4.0.0, but the rule table in
  [Migrating from jasmine-auto-spies](https://asdalexey.github.io/vitest-auto-spy/migrating-jasmine)
  still listed them as `off` and `warn`, and both the editor-diagnostics page and the agent skill said
  in prose that `prefer-native-spy-api` is `off` in `recommended`. It is a rule a suite switches off
  for itself while the bridge is still in place, which is what all four now say. The
  editor-diagnostics page also counted twenty rules in its description where the body counts
  twenty-three.

### Changed

- **`prefer-render-shallow` ships as a `warn` in `configs.recommended` rather than an `error`.** It is
  the one rule in that config whose finding is not a defect. Every other rule there names something
  wrong or dead — a double that drifts from the class it stands in for, an assertion that never runs, a
  provider the container already dropped, a schema guarding nothing — while this one names a file that
  could be rendered more cheaply. Moving a suite onto `renderShallow` is an architectural choice a
  project takes or declines, not a repair, and at `error` the plugin was gating that choice: on the
  1759-spec-file suite the rule was measured against it reports **491 times across 398 files**, so the
  first run is red and every such consumer answers it by downgrading the rule in its own config — a
  `recommended` whose job was to be overridden. Nothing about what the rule reports or how it reports
  it has changed, and a project that has taken the decision sets `'error'` in the same one line the
  docs already describe for turning a rule down. `{ templates: 'never' }` is still documented as
  `['error', { templates: 'never' }]`: the array form carries the severity as well as the option, which
  is the right way round for a project spelling the policy out.

## [5.2.0] - 2026-09-10

**Why upgrade.** A spy's composition can live with its class instead of in every spec that doubles
it, three lint rules report what review was finding by hand — including the first type-aware one —
and `overload` is chosen per method rather than for a whole type.

### Added

- **`prefer-observer-stub` — the observer stub that was already written.** Reports an
  `IntersectionObserver` / `ResizeObserver` / `MutationObserver` constructor replaced by hand, in the
  three spellings it is written in — `globalThis.X = class { … }` (cast, computed key or a name
  declared above it), `vi.stubGlobal('X', Fake)` and `vi.spyOn(globalThis, 'X')` — and names
  `stubIntersectionObserver()` / `stubResizeObserver()` / `stubMutationObserver()`, which is the same
  block in one line. The message spends its length on the half nobody guesses: the save and the
  `afterEach` restore are not the author's to write, because the helper installs through
  `mockValueProp` and `restoreMockedProps()` runs the undo after every test. That half is a defect
  rather than verbosity — a restore parked at the end of an `it` runs only if every assertion above
  it passed, so the first red test leaves the stub live for the rest of the file and, under
  `isolate: false`, for every later file the worker picks up.

  Measured over the Angular monorepo of 1 759 spec files it was written for, at the commit before that
  suite moved onto the helpers: **six spec files** replaced a global observer by hand — four with a
  module-scope `global.IntersectionObserver = vi.fn(() => ({ … }))`, two with
  `vi.stubGlobal('IntersectionObserver', …)` over four call sites. Eight spec files call the helpers
  today and those two still do not, which is what a rule is for: nothing but review was going to find
  them. One of the hand-rolled ones carried a comment saying there was no other way.

  Three shapes match and stay silent by construction: the restore itself
  (`globalThis.IntersectionObserver = original`), because what is assigned is a name holding whatever
  was read out of the global rather than a double; a real implementation from a polyfill
  (`window.ResizeObserver = ResizeObserver`), which is application code doing its job; and a receiver
  that is not the global object, such as a fake `window` a spec hands to the code under test.
  `Object.defineProperty(globalThis, 'ResizeObserver', …)` is left to `no-object-define-property`,
  which already reports every `defineProperty` in a spec and names the same helper family — two rules
  on one line would say the same thing twice.

- **`registerAutoSpyDefaults(Class, config)` — a spy's composition lives with the class, not in 109
  specs.** Register once from a setup file and every `provideAutoSpy(X)` / `createSpyFromClass(X)`
  starts from it, **merged** with whatever the call site adds rather than replaced: lists unioned,
  `returns` and `overrides` merged key by key, scalars won by the call site, and the bare-array form
  taken too. `clearAutoSpyDefaults(Class)` drops one, `clearAutoSpyDefaults()` the lot.

  The reason is not repetition. Measured over one Angular suite: 739 of 2228 `provideAutoSpy` calls
  carry a configuration, and one class collects incompatible opinions — `Router` 122 calls in 109
  files with **23 distinct configurations**, `AccountService` 70/62/**27**, `CheckoutStateService`
  53/52/**25**, and the `*FlagsConfigService` family 205 calls with 120 repeating
  `{ gettersToSpyOn: ['flagsConfig'] }` word for word. The list options are additive and never
  complain about a name they cannot find — deliberately, since they exist to name members no
  prototype carries — so 23 opinions about `Router` means most of those files do not spy `events` at
  all, and the day production grows a subscription to it not one of them says so. **By class
  identity, not by inheritance**: a registration on a widely-extended base changing doubles in files
  nobody was looking at would relocate that failure rather than remove it. A second registration for
  the same class replaces the first, for the same reason.

- **`enableAngularDiagnostics({ shadowedProviders })` — the double the component never got.** A
  component that declares its own `providers` resolves them through its **node** injector, so a
  `provideAutoSpy(X)` on the testing module never reaches it: the component runs against the real
  service, the double records nothing, and an assertion that it was *not* called passes for the wrong
  reason. The check compares every double the module registered with what the component actually
  resolved, and names each token that lost. Measured: of 71 component specs whose subject declares
  its own `providers`, 43 register the same token on the module and **7 do nothing else** — while
  `overrideComponentProvider`, which repairs it in one line, had **zero** uses in that repository.
  That is the argument for the check rather than against the helper: it cannot be found from the
  symptom, because there is none. Silent when what the component resolved is itself a double, so a
  spec that already reached for `TestBed.overrideProvider` or `overrideComponentProvider` is left
  alone. `assertNoShadowedProviders(component, fixture)` is the same check, callable, for a spec that
  renders through a helper of its own.

- **`no-dead-schemas` — `schemas` on a testing module that declares nothing.** A schema is a property
  of the module's `declarations`; a standalone component brought in through `imports` carries its own
  dependency scope and the schema never reaches it. The static twin of
  `enableAngularDiagnostics({ deadSchemas })`, which knows more but throws inside `it()` — a suite
  yields its list one red run at a time, where the rule hands over all of it at once. Measured over
  one Angular suite: of 333 files mentioning a schema, **230 entries in 204 files** are dead
  (`apps/portal` 63, `libs/checkout` 61, `apps/web` 22, `libs/rewards` 22). Nothing is being
  silenced, so this is not a green-and-wrong test — what the line costs is a false sense of
  protection, and the day somebody adds `declarations` it starts being true and a template typo
  quietly stops being an error. **The file decides, not the call**: Angular merges successive
  `configureTestingModule` calls, so a `declarations` anywhere in the file silences the rule for all
  of it, and a list the rule cannot count (a spread, a name, a helper call) reads as present.

- **`no-private-member-access` — the rule that reads types, and the only one that does.** It reports
  the three spellings that get a spec past a modifier: `instance['privateMember']`, which compiles
  because TypeScript checks visibility on the dotted form only (bracket access is also how an index
  signature is read); `(instance as any).privateMember` — and `as unknown as { … }`, and a decoy
  interface declared in the spec — where the access *was* checked, against a type substituted a line
  earlier; and `vi.spyOn(Object.getPrototypeOf(component), 'privateMethod')`, which patches the
  prototype every instance in the worker shares. All three pin a member no caller can reach, so a
  rename is a green refactor that turns red in a test file and proves nothing about the public
  surface. A cast chain is walked to the bottom, because the middle of `as unknown as …` is `unknown`
  and answers nothing; a dotted access with no cast in front of it is never resolved, which is both
  correct and what keeps the rule off every `a.b` in the file.

  **Type-aware by necessity, with a number behind it.** Measured over a 1759-file Angular spec
  corpus: a syntax-only version of the bracket half reports **511 sites in 85 files**, of which
  **324 in 45 files** are really `private` / `protected`. The other **187 (37 %)** are correct code —
  `process.env['KEY']`, `dataset['error']`, a route's `queryParams['id']`,
  `form.controls['profileName']`, `errors?.['required']` — and **41 of those 85 files hold no private
  access at all**. So nothing is reported unless the checker resolves the name to a class member
  carrying the modifier, the name is taken from the **type** of the key (`const KEY = 'secret';
  card[KEY]` resolves; `card[key]` with a plain `string` does not), and without
  `parserOptions.project` / `projectService` the rule reports nothing at all rather than falling back
  to the syntax. The cast and prototype halves need no types and work either way — **50** casts in 10
  files and **9** prototype spies in 3 on the same corpus, for **383 findings in 55 files** in total.

  There is deliberately **no paired helper**: an export for reading a private member would legitimise
  what the rule is for. The message names the way out instead — the public API that reaches the
  member, or, on a component, the rendered template, which is the surface `protected` exists for.

- **`overload` takes a map, so the choice can be named per method.** `Spy<T, { overload: 'first' }>`
  moves *every* overloaded member at once, which on a wide type breaks the ones nobody was fixing —
  putting it on `Spy<Response>` for one method collected five `TS2769`s on `download` in the same
  file, and the workaround reached for instead was widening `mock.calls[0]` to `unknown[]`.
  `Spy<Performance, { overload: { getEntriesByType: 'first' } }>` moves that member and leaves its
  siblings on the default. A name the type does not have never matches, so a rename leaves a dead
  entry rather than a red build — the same trade `instanceMethodsToSpyOn` makes.

  The default stays `'last'`, and that is a decision rather than an omission: "the useful signature"
  is not decidable from the type. A generated `observe` client wants the first, a four-overload
  `api-gateway` client wants the last, and both live in one suite; separating them structurally would
  mean naming Angular's `HttpEvent` in a declaration this package ships, which nothing here is
  allowed to do. What the docs now say out loud is the reason to name the method rather than trust
  the default at all: **overload order is not always the author's.** A `declare global` in a
  third-party package appends a signature to a global interface — `web-vitals` does exactly that to
  `Performance.getEntriesByType` — so which one `ReturnType` reads depends on which packages are in
  the program, and can move on a dependency bump with nothing in the diff to say so.

### Documentation

- **The `vitest/expect-expect` pairing, as a convention rather than a list.** `assertFunctionNames:
  ['expect*', 'assert*', '**.expect*']` covers this package's `expectEmission` family, its `assert*`
  helpers and a helper reached through an object, and needs no edit when a suite grows another one.
  Measured over 1759 spec files: zero false positives. Naming helpers one by one does not survive
  contact with a real suite — in that one a genuine assertion helper was called `find`, and listing
  `find` swallows every `Array.prototype.find`.

- **Replacing a hand-rolled global observer stub**, next to `stubIntersectionObserver` and friends:
  the nineteen-line `global.IntersectionObserver = class { … } as unknown as typeof IntersectionObserver`
  against the one-line helper, and what the helper adds — a double the spec can drive, a patch
  `restoreMockedProps()` undoes on its own, and no cast. The page links to
  `prefer-observer-stub`, which reports the hand-rolled form rather than leaving it to review.

- **`overload` is now findable from the message that leads to it.** The symptom is a stub of the
  real response shape being rejected — `TS2345: Argument of type 'Page' is not assignable to
  parameter of type 'HttpEvent<Page>'` — with nothing in it about overload order, and the workaround
  it attracts is `@ts-expect-error`: in one migration, sixty of them across twenty-five files while
  another person on the same codebase found `{ overload: 'first' }`. The wording now appears
  verbatim next to the option — in `SpyOptions.overload`'s own JSDoc, in `spy-typing`, in `AGENTS.md`
  and in the skill's symptom table — and a type test pins the helper half of it (`nextWith`'s
  parameter, not only `ReturnType`).

  **Putting the hint in the compiler's own text was tried first and does not pay**, which is
  recorded in `spy-typing` so it is not retried. It works: a payload named
  `OverloadCollapsed_UseSpyOverloadOption<HttpEvent<Page>>` does print, because a type alias whose
  body builds a union keeps its name in a `TS2345` where a pass-through alias is erased. It fails on
  everything else. Cost — the flag has to be decided per member, which stops the payload bundles
  being shared between members: a flag whose body is the constant `false`, with no overload
  detection at all, already takes `types:budget` from a delta of **9 665 to 11 769** against a
  ceiling of 11 000, and detection adds ~840 more (the cheapest probe measured 12 605, the most
  obvious one 16 355). Precision — on a four-overload `api-gateway` client, where `'last'` is already
  right, an honestly wrong stub reads `OverloadCollapsed_UseSpyOverloadOption<Movie[]>` and is sent
  to an option that would change nothing. Coverage — `mockReturnValue` is typed by
  `MockInstance<Method>`, the runner's own surface, which nothing this package wraps can reach.

### Fixed

- **Two pieces of state this release added were per-bundle, and only the published package could
  show it.** tsup inlines the core into every entry bundle, so a module-scoped variable is one
  variable per entry point — and both new features are split across entry points by construction.
  `registerAutoSpyDefaults` in a setup file importing `vitest-auto-spy` did not reach a
  `createSpyFromClass` importing `vitest-auto-spy/vue`; the registration went into the root bundle's
  map and the double was built from the Vue bundle's empty one, with nothing said. Worse, the
  outside-a-hook epoch: `setupAutoSpy` ships only from `vitest-auto-spy/setup` and the `mock*Prop`
  helpers only from the core entries, so the `beforeEach` advancing the counter and the call
  stamping a patch with it were **always** in different bundles — every correctly placed
  `mockValueProp` came out stamped `0` against a sweep counting from its own copy, and the new
  report fired on exactly the code it exists to bless, once per patch per test, on the default
  `'warn'`. Both now live on `globalThis`, where the patch journal already did for a related reason.
  Every spec in `src/**` imports source, where there is one module and no split, which is why a
  green gate said nothing; `smoke:dist` grew a case for each, and it now runs five cross-entry
  checks over the built package instead of three.

- **A rule that asks for types could take the whole lint run down, and on CI it did.**
  `no-private-member-access` asks the checker to resolve a member, which makes TypeScript check the
  file — and building one of *its* error messages throws on TypeScript 6.0.3 when the message has to
  name a symbol from another module and the program carries neither `paths` nor `baseUrl`
  (`getLocalModuleSpecifier` reads a path that is `undefined`). That program is precisely what
  `@typescript-eslint/parser` falls back to: an isolated one-file program, handed over the **second**
  time a single file is parsed in single-run mode — a mode it infers from `CI=true`, so the failure
  exists only where nobody debugs. The throw came back out of the rule and ended the run, taking
  every other rule's findings with it. The rule now answers a compiler that throws the way it already
  answers a parser with no program at all: silence, because a program that cannot see the class has
  nothing to say about it. Two tests pin it — one hands the rule a checker that throws, one parses
  one file twice with the inference on — and the rule's own suite no longer changes behaviour with
  the environment.

- **A `mock*Prop` patch made outside a per-test hook is now reported instead of quietly expiring.**
  `restoreProps` undoes a patch after the test **during which it was applied**, whenever it was
  created — so one written in a `describe` body, or in `beforeAll`, survives exactly one test and is
  never put back. The first test passes, every test after it reads the real member, and the failure
  arrives as `… is not a function` nowhere near the line that caused it; found in six files of one
  suite at once during a bulk move onto `mockValueProp`. `setupAutoSpy` now names the property and
  the hook to move the call to, graded by `propsOutsideHooks` — `'warn'` (default), `'throw'`,
  `'off'` — and `reportPropsOutsideHooks` sets the same dial for a suite that wires its own hooks.
  Reported once per object **and** property, keyed by the object rather than the name so that two
  files of one worker patching the same member name are both named under `isolate: false`.

  Reported rather than repaired, and the distinction is the point. The sibling defect —
  `restoreMocks: true` taking accessor spies off a double built anywhere but a `beforeEach` — was
  fixed silently because no spec could have meant it. This one has a legitimate reading and a
  one-line repair, and re-applying the patch on every test would defeat what `restoreMockedProps()`
  is for: keeping a patch from outliving its file, which is exactly what a self-restoring patch would
  do under `isolate: false`.

- **A generic class's declared default type argument reaches the double.** `class
  FlagsConfigService<T = FlagsConfigDefaults>` handed to `createSpyFromClass` or `injectSpy`
  inferred `T` as `unknown`, so every member typed against it read as `unknown` — on a class that
  had declared exactly what it should be, with nothing in the failure naming a type parameter. Two
  shapes caused it and both are gone: `ClassType<T>` carried an `& { [key: string]: any }`
  intersection (an index signature makes inference drop a default), and `injectSpy`'s token
  parameter was a union (a union drops it too, so the class case is now its own overload ahead of
  it). Spelling the argument out keeps working, and is still the answer for a class with no default.
  A generic **method** — `show<T, U>(…)` on a modal or factory service — still collapses to
  `unknown`, because no mapped type in TypeScript can carry a generic signature through
  `Parameters` / `ReturnType`; that limit is now documented rather than left to be rediscovered.

- **`restoreMocks: true` no longer takes the accessor spies off a double before its test runs.**
  `gettersToSpyOn` / `settersToSpyOn` were installed with `vi.spyOn`, the only call in this package
  that writes to the runner's restore registry — and `restoreMocks: true` empties that registry in
  `onBeforeTryTask`, which runs **before** the `beforeEach` hooks and after `beforeAll` and the
  `describe` body. A double built anywhere but a `beforeEach` therefore arrived at its test with the
  spied accessors put back to the no-op scaffolding, while `accessorSpies.getters.x` stayed a live
  mock nobody read any more: `mockReturnValue` kept answering and the property kept answering
  `undefined`. The report was `Cannot read properties of undefined` inside the code under test, with
  nothing in it naming `restoreMocks`, `spyOn` or `accessorSpies`. The Vitest and Rstest adapters now
  install accessor spies by redefining the property, which is the path the Bun and `node:test`
  adapters have always taken — so an accessor spy is this library's to reset and nobody else's to
  restore, on all four runtimes. `vi.clearAllMocks()` / `vi.resetAllMocks()` and the `clearMocks` /
  `mockReset` config keys still reach them, through the same sweep sentinel the method spies use, and
  the non-configurable-property diagnostic is unchanged. It fixes the same failure on
  `createSpyFromInstance`, whose accessor patch was journalled by `mockAccessorsProp` and then
  redefined on top by a spy the runner owned. `mockReadonlyProp` and the other `mock*Prop` helpers
  were never affected — they keep their own journal — and that asymmetry between two helpers for one
  job is what made the failure hard to place.

- **`no-inject-before-override` reads `injectSpy()` and `renderShallow()`, not only the `TestBed.`
  spellings.** `injectSpy(X)` *is* `TestBed.inject(X)` and `renderShallow` ends in
  `TestBed.createComponent`, so the file the rest of the plugin had just rewritten was exactly the
  file this rule stayed silent on: an `injectSpy` in `beforeEach` above a `TestBed.overrideComponent`,
  failing at run time with `Cannot override component when the test module has already been
  instantiated` and reported by nothing. Found by hand in a migrated suite.
  `TestBed.runInInjectionContext` joins the member-call selector for the same reason; a member call
  such as `moduleRef.injectSpy` — the two-argument NestJS form, which reaches no TestBed — is still
  ignored.

### Changed

- **The Rstest entry no longer passes `rstest.spyOn` to the adapter**, since accessor spies are
  installed by redefinition on every runtime now. `RstestApi` is `{ fn }` alone.

### Internal

- **The `node:test` adapter is now proven on `node:test`.** It was the one adapter with no suite of
  its own: `src/bun-tests/` runs the Bun entry on Bun and `src/rstest-tests/` runs Rstest through its
  bundler, while everything Node-shaped was asserted against a stub under Vitest — which cannot load
  `node:test` at all. `npm run test:node` runs `src/node-tests/` (27 tests over the core surface, the
  mock naming, the swappable tracker and the emission helpers) on the real runner, and it is in the
  gate and in the CI matrix, so it runs across the whole declared `engines` range. The suite loads
  the TypeScript sources directly through `scripts/node-ts-resolve.mjs` rather than a bundle, because
  `sideEffects: false` lets any bundler tree-shake `src/node.ts`'s `registerMockAdapter(...)` call
  away — which would quietly delete the thing the suite exists to prove. What it does prove that
  nothing else could: a spy reports the method's own name to `util.inspect()` and to `node:assert`
  diffs, and keeps it through `resetCalls()`, `restore()` and a tracker-wide `mock.reset()`.

- **`bench:check --update` stamped the wrong command over every baseline it rewrote.**
  `scripts/bench-check.mjs` hard-coded the *self*-benchmark's command line into `generated.command`,
  so regenerating `bench-angular/baseline.json` recorded a recipe that had never produced it — and
  dropped `generated.note`, the paragraph saying why those numbers were not re-measured for the
  Vitest 5 port. Both went back in by hand after every run, which is the kind of step that gets
  skipped once and then believed. `--update` now rewrites only what the run measured — ratios,
  reference arms, date, Node version — and carries the command and the note forward from the file it
  overwrites; `--command "<text>"` records a new line when the recipe itself changes. Argument
  parsing marks the indices a value-taking flag consumes instead of testing the one position after
  `--baseline`, so a value that looks like a results path or like a flag is no longer mistaken for
  one, and `--help` reads the header up to the first non-comment line rather than to a hard-coded
  line number.

### Size and memory

`/eslint-plugin` is **+3.33 kB** (18 229 → 21 564 B min+gzip, +18.3 %), and all of it is the three
new rules: `no-private-member-access` (226 lines, the only type-aware rule in the plugin and the
largest of the three), `no-dead-schemas` (123) and `prefer-observer-stub` (252), plus the shared
`rule-types` surface the type-aware one needs. The entry is a subpath no runtime imports — a lint
config loads it, a spec never does — so the weight lands on the ESLint process and on nothing else.

The other entries move by what the release added to the core: **+760 B** on `.` / `/rstest` (+5.0 %)
and +750 B on `/react`, `/vue` and `/svelte` (+4.9 %), +570…680 B on `/bun`, `/node` and
`/bun-angular`, which is `registerAutoSpyDefaults` and its merge (145 lines) plus the epoch journal
behind the outside-a-hook report (117). `/setup` is **+570 B** (+4.6 %) for the report itself, and
`/angular` **+1.18 kB** (+6.3 %) for `shadowedProviders` and `assertNoShadowedProviders` — the
component-def walk and the injector comparison behind them. `/jasmine` and `/nestjs` take **+230 B**
each and `/console` and `/dom-stubs` **+100…120 B**, all under 2.5 % — the share of the same core
each of them pulls in. `/rxjs`, `/diagnostics`, `/angular-http`, `/jasmine-compat`, `/observer-spy`
and `/zone` are unchanged.

Memory is flat — **2.89 kB per spied method, unchanged** over 100 000 of them — and so is the first
call of every method, at **4 265 ns** either side. **Spy creation costs about 7 % more**: 18.5…20.4
against 20.3…21.9 µs on a 100-method class, five independent runs of a median of seven landing
between +4.9 % and +9.8 %, so the spread is wide but the sign never turns. It is
`mergeAutoSpyDefaults` on the creation path — every `createSpyFromClass` now asks the registry
whether the class has one, and building the same package with that one call removed puts creation
back to parity (−6.5 % and +0.6 % on two runs). About **1.4 µs on a 100-method double, 14 ns per
spied method**, against a feature that removes a repeated configuration from every spec that doubles
the class; kept, and the number is written down here so a later release cannot spend it twice.
Measured on the `/node` entry against the published 5.1.0.

## [5.1.0] - 2026-09-09

**Why upgrade.** A wrong stub on a spied method is now a compile error instead of a green test, the
same suite runs on Rstest by rewriting one import, and `configs.typeErrors` spreads the two lint
rules that should not be downgraded to `warn`.

### Added

- **`vitest-auto-spy/rstest` — the same core on Rstest, the Rspack-powered runner.** The entry
  registers an adapter over `rstest.fn()` / `rstest.spyOn()`, and the public API is the Vitest one
  name for name, so a spec moves between the two by rewriting its import. Rstest implements the
  Jest/Vitest mock surface, which is why none of the `node:test` differences apply here:
  `spy.method.mock.calls[0]` is a bare argument array, the `mockReturnValue` family is native, and
  `gettersToSpyOn` / `settersToSpyOn` go through `rstest.spyOn(obj, 'prop', 'get' | 'set')` instead of
  the redefinition fallback. The library's method spies come from its own engine rather than the
  runner's, so a run-wide clear needed a bridge: the entry plants one sentinel mock whose `mockClear`
  / `mockReset` sweep them, and `rstest.clearAllMocks()`, `rstest.resetAllMocks()` and the
  `clearMocks: true` / `resetMocks: true` config keys all reach a double built by
  `createSpyFromClass`, with nothing to enable.

  Two things are deliberately not part of it. `vitest-auto-spy/setup` is wired to Vitest's hooks —
  on Rstest, import the entry once in the setup file, which is the part a setup file is for. And
  `trackNodeMocks()` stays `node:test`-only: Rstest drops its mock registry between files, like
  Vitest and Bun, so there is nothing to track.

  `npx vitest-auto-spy init` and `doctor` recognise an Rstest project — `@rstest/core` in the
  dependencies, or `rstest` in a test script — and write `vitest-auto-spy/rstest` into the agent
  instructions instead of the Vitest entry. The suite runs on the real runner in the gate
  (`npm run test:rstest`), against the built package rather than the sources. A new entry point costs
  a new bundle and nothing else: `./rstest` is 15.30 kB min+gzip, and no existing entry moved by more
  than 0.02 kB. Rstest is 0.x; Vitest remains the zero-config default, and this entry is for a suite
  that already runs on Rspack.

- **`configs.typeErrors` — the rules whose findings do not compile, as a config you can spread.**
  `configs.recommended` grades every rule `error`; a suite landing the plugin on an existing codebase
  routinely rebuilds that map as `warn` and fixes in batches. Two rules should not go with it, and the
  recipe used to say so by having the reader copy their names back: `prefer-as-spy` reports `TS2352`
  and `no-mocked-for-spy` reports `TS2322`, by construction rather than by luck, so "fix them in
  batches" does not describe them — the type gate fails first, with errors that never name the rule
  that already found them. Both are `--fix`, so keeping them at `error` costs one `eslint --fix` run.
  Spread `...autoSpy.configs.typeErrors.rules` after the downgrade instead of maintaining two string
  literals in your own config. Nothing in `recommended` changed.

### Changed

- **A spied method rejects the *stub* the real one rejects, not only the arguments.** `Spy<T>`
  carried the mock surface as a bare `MockInstance`, whose type parameter defaults to `Procedure` —
  `(...args: any[]) => any` — so every helper that *configures* a double took `any`.
  `spy.getPosters.mockReturnValue(42)` compiled on a method returning `Poster[][]`, so did
  `mockReturnValue(undefined)`, and so did `mockImplementation(() => of(null))` on one returning
  `Observable<Token>`; the spec then stayed green until production code read the value. This was the
  other half of the 3.13.0 fix that stopped a double accepting *calls* the real method rejects, and
  the asymmetry it left behind was visible one line away: the `calledWith(…)` continuation has always
  typed `mockReturnValue` against `ReturnType<Method>`, while the bare call next to it accepted
  anything.

  The surface is now `MockInstance<Method>`. `mockReturnValue` / `mockReturnValueOnce` take
  `ReturnType<Method>`, `mockImplementation` / `mockImplementationOnce` / `withImplementation` take
  `(...args: Parameters<Method>) => ReturnType<Method>`, `mockResolvedValue` takes the awaited
  return, and `mock.calls`, `mock.lastCall` and `getMockImplementation()` come back typed instead of
  `any[]`. The zero-argument `mockReturnValue()` on a `void` method still compiles — that overload
  is this package's own and is unaffected — and the overload selected by `Spy<T, { overload: 'first' }>`
  is the one the stub is checked against.

  Reported twice independently while a large Angular monorepo moved 122 specs off `jest-auto-spies`,
  each time with a standalone `tsc --strict` probe rather than an inference, because a typed spy that
  accepts a wrong stub reads as a spy that is not typed at all.

  **This tightens type checking on existing suites**: a `mockReturnValue` / `mockImplementation` /
  `mockResolvedValue` that stubbed the wrong shape used to compile and now does not. Nothing changes
  at run time, and this repository's own suite needed no edit. Cost measured on the `types:budget`
  fixture: 9044 → 9318 instantiations, against a budget of 11 000.

- **`Spy<T>` and `DeepMockProxy<T>` keep `readonly`, and `mockValueProp` is how a double is
  rewritten.** Both are homomorphic mapped types, so a `readonly` member of the source type arrives
  `readonly` on the stand-in for it. Dropping the modifier was tried here first, on the argument that
  the runtime never had the restriction, and it is reverted: it made a plain assignment compile
  everywhere — including on a member replaced by a **spied accessor** (`gettersToSpyOn`), where the
  write reaches the setter spy and the getter goes on answering `undefined`. That trades a `TS2540`
  fixable in one line for a silent no-op at run time, which is the defect class the stub-typing
  change in this same section removes.

  Measured on a spied accessor rather than argued, and the middle row is the trap worth naming:

  | write | getter after | setter spy | returned |
  | --- | --- | --- | --- |
  | `double.token = 'x'` | `undefined` | recorded | — |
  | `Reflect.set(double, 'token', 'x')` | `undefined` | recorded | **`true`** |
  | `mockValueProp(double, 'token', 'x')` | `'x'` | — | — |

  So `Reflect.set` is **not** an escape hatch: it invokes the same `[[Set]]`, is equally inert, and
  reports success. `mockValueProp` redefines the property as a data slot, which is why it is the one
  that works on a plain member and on a spied accessor alike — and its checked overload
  (`K extends keyof T`) already accepts a `readonly` member, because `readonly` does not remove a key
  from `keyof T`. For a suite that would rather write assignments to data properties, `Mutable<T>` has
  been exported since 3.5.0 and is the opt-in — `createAutoMock<Mutable<Service>>({ … })` — with the
  same caveat about spied accessors.

- **The cross-family `invocationCallOrder` mismatch is now stated where a migration meets it.** No
  behaviour change: `toHaveBeenCalledBefore` / `toHaveBeenCalledAfter` between one of this package's
  method spies and a hand-written `vi.fn()` still compare two counters that never met, and
  `setSpyEngine('runner')` is still the switch that makes them one. What changed is the description
  of it. `AGENTS.md` called the comparison "meaningless", which undersells a matcher that returns an
  **answer** rather than an error; `docs-site/migrating.md` did not mention it at all, and that is the
  page a reader is on when the regression happens — under `jest-auto-spies` both families were
  `jest.fn()`, so the assertion used to mean what it said. Measured in a converted suite: a double
  reporting `[164, 165, 167, 168, 169]` beside a `vi.fn()` reporting `[28]` for its single call in the
  same test, under an assertion that had been passing. Two tests in `fast-spy.spec.ts` now pin it —
  one that three runner calls do not move this package's counter, and an `it.fails` that the matcher
  denies an ordering that did happen — so the day the two become comparable is a red test rather than
  a quiet change of meaning.

- **`prefer-provide-auto-spy` names `overrides`, on both halves of its message.** The class-side
  message described `provideAutoSpy(Class)` as spying methods and stopped there, so the rule read as
  asking for something the class factory could not express — a member the double must *be* rather
  than answer with — and the reader reached for `gettersToSpyOn`, which is a different thing.
  `ClassSpyConfiguration.overrides` has taken property seeds since 3.5.0, with the same shape and
  semantics as `provideAutoSpyForToken`'s second argument; only the message was silent about it. The
  token-side message gained the nested case for the same reason: a bare type-driven double is one
  level deep, every key it is asked for becomes a function spy, so a request-shaped fixture needs
  `provideAutoSpyForToken(REQUEST, { headers: { get: vi.fn() } })` rather than the bare call.

## [5.0.1] - 2026-09-07

**Why upgrade.** `explainSpy` reads a double again, whatever entry point built it — from the
published package it answered `nothing configured` for every configured double.

### Fixed

- **`explainSpy` reads a double built by another entry point again.** From the published package it
  answered `nothing configured` for every configured double, whatever `calledWith` had been set on
  it. The report finds the argument map behind a spy with `map instanceof ArgsMap`, and tsup inlines
  a copy of that class into every entry point that reaches it — `dist/index.js`, `dist/angular.js`
  and `dist/diagnostics.js` each carry their own — so the map a double was built with was never an
  instance of the class the diagnostic held. `ArgsMap` now carries a
  `Symbol.for('vitest-auto-spy.args-map')` brand and the check is that brand, which every copy
  resolves to the same value. Nothing in the source suite could see this: a spec imports one copy,
  so all four metrics stayed at 100 % while the feature was dead in the package. `npm run
  smoke:dist` loads each built entry point in its own process and runs the cross-entry checks that
  do see it.

## [5.0.0] - 2026-09-07

**Why upgrade.** Three peer and engine floors that this package can actually keep, and fifteen fixes
— most of them cases where a helper reported the wrong test, left the next one dirty, or edited the
wrong span of a file.

### Changed — BREAKING

- **The Angular peer range is now `>=20.0.0`, and `@angular/platform-browser` is declared.** The
  old `>=16.0.0` was not a promise this package could keep, and the two ways it broke were both
  link-time rather than graceful:
  - `ɵSIGNAL` (`lib/run-effect.ts`) is a **value** import on the eager path of `dist/angular.js`,
    and Angular did not export it before **18**. A missing named ESM export fails the *link*, so on
    Angular 16 or 17 the symptom was not "`runEffect` is unavailable" — the whole `/angular` entry
    was unavailable, `provideAutoSpy` included.
  - `provideZonelessChangeDetection` (`src/bun-angular.ts`) arrived in **20**; in 18–19 the symbol
    was `provideExperimentalZonelessChangeDetection`, and in 16–17 there was none.

  Verified by downloading `@angular/core`, `@angular/common` and `@angular/platform-browser` 16
  through 22 and parsing their real export lists, not by reading release notes. The same check
  corrected a belief this repository held in the other direction: `platformBrowserTesting` and
  `BrowserTestingModule` are exported identically from `@angular/platform-browser/testing` in
  **every** major from 16 — what changed in 20 is that `platform-browser-dynamic` left the picture.

  Nothing supported is dropped. On Angular's own policy — 6 months active plus 12 months LTS — 16,
  17, 18 and 19 are all past end of life (19's LTS ended 2026-05-19); 20 is the oldest major still
  receiving fixes, and it is exactly this package's technical floor.

  `@angular/platform-browser` was never declared at all, although `lib/directive-matchers.ts`
  imports `By` from it as a value and the `/angular` entry needs it at runtime. Under npm's hoisted
  layout that worked by accident; under pnpm's isolated one it did not resolve. It is now an
  optional peer with the same range.

  There is deliberately **no upper bound**. A bounded range would force a release for every Angular
  major and hand consumers `ERESOLVE` for upgrading first. The real fragility is `ɵSIGNAL`, a
  private symbol, and a range cannot protect against it — reading it structurally can.
- **The rxjs peer range is now `>=7.2.0`, and the operators come from the root entry.**
  `lib/observable-spy.ts` imported six operators from `rxjs/operators`, the legacy deep path that
  **rxjs 8 removes**; the open-ended `>=7.0.0` therefore promised a version it could not serve.
  rxjs re-exported every one of them from `rxjs` itself in **7.2** (verified against 7.2.0, not
  assumed), so the import moved and the floor moved with it. No Angular consumer pays anything:
  Angular 16 through 22 all peer on `^6.5.3 || ^7.4.0`, so an Angular project already has more than
  this asks.
- **`engines.node` is now `>=22`.** The old `>=18` outlived both versions it named: Node 18 went
  end of life 2025-04-30 and Node 20 followed on 2026-04-30, so the floor promised maintenance
  nobody was giving. Node 22 is the oldest release still in Active LTS, and it is what every number
  on the performance page is measured on. `engines` is advisory in npm's default configuration — an
  install on an older runtime warns rather than fails — but a consumer running `--engine-strict`,
  and every CI image pinned by this field, will see it.
- **`flushEffects()` calls `TestBed.tick()` directly.** The `ApplicationRef.tick()` fallback existed
  for Angular below 20 and is now unreachable, and with it goes the spec that deleted `TestBed.tick`
  at runtime purely to drive that branch to full coverage.

Unchanged, and worth saying because both were checked rather than assumed: `vitest` stays at
`>=2.1.0` — every runner API this package uses unguarded exists in 2.1.0, and the one later
addition, `vi.defineHelper` (4.1), is feature-probed. `zone.js` stays absent from the peer list —
`/zone` reads `globalThis.Zone` and imports nothing from it.

### Fixed

- **`stubAbortController()` fires `onabort` exactly once under happy-dom as well as jsdom.**
  happy-dom's `EventTarget` invokes `on<type>` properties itself and jsdom's does not, so the stub's
  own `this.signal.onabort?.(event)` was a second call on one runtime and the only call on the other.
  The property is parked for the dispatch and run from a `{ once: true }` listener instead, which is
  one call on both. The DOM stubs now have a suite of their own under real happy-dom
  (`npm run test:happy-dom`, in the gate and in CI) — until this release every one of them was
  verified against jsdom alone and a `environment: 'happy-dom'` project was taking them on trust.
- **A signal's `reason` is the `DOMException` the platform produces, not `new Error('AbortError')`.**
  Code under test that branches on `signal.reason.name === 'AbortError'` — the shape the platform
  documents, and what an `AbortError`-vs-`TimeoutError` distinction is written against — took the
  `else` against the stub while passing in the browser.
- **`mockReadonlyProp` / `mockReadonlyPropGetter` no longer leave the real setter live.**
  `Object.defineProperty` over an *existing* accessor pair keeps whatever the new descriptor does not
  name, so defining `get` alone left the object's own `set` in place: a write the code under test
  made went into the real setter, silently, and the getter kept answering with the stub value. The
  descriptor now names `set: undefined`, which is what "readonly" was supposed to mean.
- **`mockDeep` keeps the call state attached when `.mock` is read before the first call.** The spy
  surface was read with the Proxy as the receiver, so the fast engine's lazy `mock` getter wrote its
  state onto the *node* while the raw spy recorded calls into its own — and
  `const state = api.getName.mock` taken at the top of a test stayed empty however often the method
  ran. Members are now read with the spy as the receiver.
- **A `delay` on `resolveWith` counts from the call, not from the line that configured it.** The
  delayed promise was built at configuration time, so `vi.advanceTimersByTime()` in the test body
  raced a timer that had already been running since `beforeEach`; a per-call entry now builds its
  promise when the call happens.
- **A spy's recorded result no longer settles on any thenable.** `settleInto` treated anything with
  a `.then` as a promise to await, and a lazy query builder's `.then` *is* the query — so reading the
  result of one call executed it, and `then` being a member another spy owned recorded a call nobody
  made. Only a real `Promise` is settled, which is the test Vitest's own runner applies.
- **A failing Angular teardown check leaves the next test a clean `TestBed`.** A throwing `afterEach`
  makes Vitest skip that test's remaining `afterEach` hooks — the framework's own module teardown
  among them — so the report named the *next* spec, dying on a stale module, instead of the one that
  leaked. Both `provideHttpTesting()`'s verification and
  `enableAngularDiagnostics({ pendingRequests })` now reset before rethrowing.
- **`provideHttpTesting()` keeps verifying after the first test of a file.** The teardown check was
  armed one shot per call, so hoisting the providers to a module constant — the ordinary
  optimisation once a suite uses the helper in a dozen places — verified test one and let every later
  test leak in silence. The setting is now the suite's policy, and each test's `afterEach` decides
  from whether that test's `TestBed` has an `HttpTestingController` at all.
- **`overrideComponentProvider` no longer fails the next test with a stale queue.** A test that
  queued an override and never rendered — an `@if` branch not taken, a spec asserting only on the
  service — left its entry and the `createComponent` wrapper installed across `resetTestingModule`;
  the next test that *did* render verified the previous test's entry against its own fixture and
  failed with a false *the override did not apply*. The queue and the wrapper are now dropped when
  the framework resets the module.
- **`extendWithAutoSpies({ providers })` wins over the generated spy, as its own documentation
  said.** The listed providers went in *before* the generated ones and Angular resolves duplicates
  last-one-wins, so naming a token to override it had exactly no effect.
- **An `until` predicate that throws fails the assertion instead of the timeout.** rxjs routes a
  throw from a subscriber callback to `reportUnhandledError` on a fresh macrotask: the run collected
  an unhandled error, the subscription and the watchdog stayed alive, and the eventual message
  blamed the silence — *did not emit within 5000 ms* — rather than the predicate. The throw is now
  caught where it happens and rejects with the predicate, the emission index and the cause.
- **The codemod stops rewriting prose inside comments and strings.** Its mask scanned with one
  `String.replace`, and the regex-literal alternative could swallow a span that began at a
  *division* — running to the next `/`, taking an unseen comment or quote with it. The span was
  handed back "unchanged" but consumed, so its contents stayed in the code mask and the transforms
  edited the sentence inside. The scan now backs up to the slash and resumes one character later, and
  a `/` is read as opening a regular expression only after a keyword or an operator.
- **The codemod keeps a comment inside an import clause attached to its specifier.** The clause was
  split on raw commas, so a comment containing one produced a specifier nobody exported; and the
  rewritten statement joined every name onto one line, which put the closing `}` and the whole
  `from '…'` *inside* a line comment — emitting a statement that no longer parses while the residue
  check, now also commented out, reported the file as fully migrated. Comments ride their specifier,
  and a clause carrying one is emitted one name per line.
- **`init` never overwrites a file it did not write.** `.cursor/rules/vitest-auto-spy.mdc` and
  `.claude/skills/vitest-auto-spy/SKILL.md` are exactly the paths a team plausibly authored before
  discovering this CLI; the owned-file plan rewrote them regardless, and `--uninstall` then deleted
  the replacement. A file present without the managed markers is now left byte for byte, and named
  in the warnings.
- **`codemod` says so when the repository scan stopped at its safety cap.** Past 50 000 files the
  scan truncates, and *Nothing left to migrate* off a truncated list is a claim about a tree the
  tool never looked at.

### Added

- **`AbortSignal.abort()`, `AbortSignal.timeout()` and `AbortSignal.any()` on the stub.** The three
  statics are how modern code makes a signal without a controller — `fetch(url, { signal:
  AbortSignal.timeout(5_000) })` most of all — and the stub had none of them, so a spec that called
  `stubAbortController()` to fix the jsdom brand-check broke the code it was trying to test.
  `timeout()` aborts through `setTimeout`, so `vi.useFakeTimers()` drives it exactly as it drives the
  platform's, and with a `TimeoutError` rather than an `AbortError` because that is the distinction
  the platform draws.
- **`video.currentTime = 0` reaches the record and fires `timeupdate`.** `media.set()` was the only
  way in, and a player restarting itself assigns the field directly — the component's own
  `timeupdate` handler stayed unrun while the assertion read the new value, which looks like a bug in
  the component. The stub's `currentTime` is now a get/set pair, and `media.set()` is unchanged.
- **`VITEST_AUTO_SPY_SCAN_CAP` raises the CLI's 50 000-file scan cap.** The truncation warning above
  tells the reader to raise the cap; this is the cap.

### Size and memory

`/dom-stubs` is **+219 B** (5 030 → 5 249 B min+gzip, +4.4 %), the one entry past the 200 B
allowance, and it is all stub surface rather than machinery: 42 B for the happy-dom `onabort`
repair, and 177 B for the three `AbortSignal` statics, the `DOMException` reasons and the
`currentTime` setter — measured by building the entry with those two files at their previous
revision. The module graph is unchanged at 2 modules, so nothing new is pulled in; the bytes are
code this entry already had to have to stand in for the platform it stands in for. Every other entry
moved under 1 %: `/angular` +192 B (+1.0 %) for the override queue and the HTTP verification policy,
`.` / `/react` / `/vue` / `/svelte` +76 B (+0.5 %), `/bun` +69 B, `/node` +67 B, `/bun-angular`
+46 B, `/setup` +4 B, `/eslint-plugin` and `/diagnostics` unchanged, `/rxjs` −12 B.

## [4.6.1] - 2026-09-06

**Why upgrade.** No user-facing changes — a README correction only. The package, its exports and its
behaviour are identical to 4.6.0.

## [4.6.0] - 2026-09-06

**Why upgrade.** One install now spans Vitest 2.1 through 5.x, and the newest lint rule stops both
lying about the file it reports and going quiet on the file it should.

### Added

- **Vitest 5 support, on the same install.** The peer range still starts at `>=2.1.0`, so one
  version of this package spans Vitest 2.1 through 5.x — no second major, no version-split types, no
  `@next` tag, and no edit to a spec. Two changes in Vitest 5 reach a spy library rather than a
  spec, and both are absorbed here. Its `clearAllMocks()` now visits only the mocks *called* since
  the last sweep, so the engine this package has shipped since 4.1 — which is deliberately not
  `vi.fn()` — makes itself reachable to that sweep; without it `vi.clearAllMocks()` and the new
  `clearMocks: true` default would have gone silently no-op on every double this library builds, and
  call history would have leaked between tests. And `Matchers` gained a second type parameter
  (`Matchers<T>` → `Matchers<R, T>`), which TypeScript refuses to merge across; the bundled matchers
  now declare themselves on Chai's `Assertion`, which carries no type parameters in either major, so
  they keep typing on 4 and 5 from one declaration. Measured 2026-09-06 on 40 spec files, 800 tests,
  400 spied methods per file, v8 coverage on, Node v24.19.0, median of five runs: the same suite
  takes **1383 ms on Vitest 4.1.11 and 1276 ms on Vitest 5.0.0** (−7.7 %), and this package's spy
  engine is worth another **−6.1 %** on Vitest 4 and **−8.1 %** on Vitest 5 over building every
  method with `vi.fn()` (`setSpyEngine('runner')`) — 1473 ms → 1276 ms end to end, **−13.4 %**. The
  one thing Vitest 5 can still break is its own default: with `clearMocks` on, a test asserting on a
  call an *earlier* test recorded reads zero. Count it in a plain variable, or set
  `clearMocks: false`. One feature is not carried over whole: `setupAutoSpy({ pruneMockRegistry: true })`
  finds long-lived mocks by walking `@vitest/spy`'s registry, which Vitest 5 no longer exposes, so
  its automatic half is a no-op there — mark the mock with `keepMockRegistered()`, which works on
  every version.

### Fixed

- **`prefer-render-shallow` no longer goes quiet on a spec that mocks `DOCUMENT`.** The rule asks
  whether the file reads the rendered template, over the whole source text, and a `DOCUMENT`
  stand-in that delegates to the real document —
  `{ querySelector: document.querySelector.bind(document), … }` — answered yes on the strength of
  its own keys. Found on a consumer suite where the single component spec that rendered a template
  nobody reads was also the only one the rule never reported. Only the `name: document.name` shape
  is subtracted, and only where the two names match: a bare `document.querySelector('.row')` still
  counts, because a fixture attached to the document is read exactly that way.
- **`{ templates: 'never' }` no longer reports a false claim about the file.** The policy setting
  reused the `'as-needed'` wording — *"nothing in this file reads either — no `nativeElement`, no
  `debugElement`, no `By.css`, no `querySelector`"* — on files chosen without asking that question,
  so the component spec with thirty-five `querySelector` calls was told it had none. `'never'` now
  states the policy, what `renderShallow` costs and buys, and the two prices it charges: a spec
  asserting on markup goes red, and coverage falls by whatever only the template reached. The second
  message costs `/eslint-plugin` +367 B min+gzip; see **Size and memory** below.

### Size and memory

`/eslint-plugin` is **+367 B** (17 584 → 17 951 B min+gzip, +2.1 %), all of it the second
`prefer-render-shallow` message — 1045 bytes of prose that `{ templates: 'never' }` needed because
the shared wording claimed something about the file the rule had not checked. It is a dev-only entry
that no application bundle loads, and the rules are the only entry where a message *is* the feature.

## [4.5.1] - 2026-09-05

**Why upgrade.** `renderShallow` and `enableAngularDiagnostics` stop cancelling each other out, so a
suite can take both of this package's recommendations at once.

### Fixed

- **`renderShallow` no longer trips `enableAngularDiagnostics({ deadSchemas })`.** It configured the
  testing module with `NO_ERRORS_SCHEMA` unconditionally, including for a standalone component,
  where a module-level schema can never reach the template — which is precisely what `deadSchemas`
  fails a test for. A suite that took both of this package's recommendations therefore could not use
  `renderShallow` at all: every call threw *configureTestingModule was given 1 schema(s) that can
  never apply*. The schema is now passed only where it can do something, which is the non-standalone
  branch that puts the component in `declarations`.

## [4.5.0] - 2026-09-05

**Why upgrade.** A twentieth lint rule that turns a measured cost — up to 20× the per-test cycle —
into something the editor points at.

### Added

- **`prefer-render-shallow`, the twentieth lint rule.** Reports a `TestBed.createComponent` in a
  spec file that never reads the rendered template — no `nativeElement`, no `debugElement`, no
  `By.css`, no `querySelector` — and points at `renderShallow(X)`, which is the same `TestBed` with
  the children dropped and the template blank. The code it reports works, so the run stays green;
  what it is about is cost, and `bench-angular/` puts a number on it: **0.24×** the per-test cycle
  at 100 children and **0.05×** at 400, while at zero children the two are level, so a leaf
  component gains nothing and the report is worth ignoring there. The question is asked of the whole file rather than of one
  fixture — a component suite parks the fixture in a `let` and reads `debugElement` three helpers
  away — so one template read anywhere silences it and the rule under-reports rather than guesses.
  It cannot see a component that reads its own template through `viewChild` or content projection;
  that one keeps `{ keepTemplate: true }`. The rewrite ships as a **suggestion** rather than a
  `--fix`: `renderShallow` configures the testing module itself, so an unattended repository-wide fix
  would change what the module holds and would throw on any spec that had already instantiated it.
  `{ templates: 'never' }` turns the same rule into the policy a project may prefer — no spec renders
  a real template at all, bar a `createDirectiveHost` harness, which is the only way a directive can
  be reached — and the option's own paragraph states what that costs: measured on one
  consumer suite, 18 of 40 tests red and coverage from 100 % to 95.7 %. It costs **+925 B min+gzip
  on `/eslint-plugin`** (16.66 kB → 17.58 kB, +5.6 %), and nearly all of that is the two report
  messages, which are paragraphs rather than sentences because a lint message that only says
  "prefer X" moves the problem. No other entry point moved a byte — the rule and its `dom-reads`
  helper are reachable from `vitest-auto-spy/eslint-plugin` alone, and nothing under `src/lib/`
  gained a runtime import.

## [4.4.0] - 2026-09-05

**Why upgrade.** `localStorage` keeps working when CI moves to a newer Node, instead of taking
eleven unrelated specs down with it.

### Added

- **`restoreWebStorage()`, and `setupAutoSpy({ restoreWebStorage })` — on by default.** Vitest copies
  a DOM environment's globals onto `globalThis` behind `if (k in global) return KEYS.includes(k)`,
  and neither `localStorage` nor `sessionStorage` is in `KEYS`; they arrived only because Node put
  neither on `globalThis`. Node's own Web Storage made the key exist, so the environment's storage
  stopped arriving: `setItem is not a function` on Node 25, `undefined` on Node 26, under jsdom and
  happy-dom alike, since the filter runs before either. The suite stays green until a spec touches
  storage, which is why this lands as "CI moved to a new Node and eleven unrelated specs died". The
  repair decides by using the storage — a namespaced key written, read back and removed — rather
  than by inspecting it, because Node 25 hands out a `setItem` that throws and the next runtime is
  free to invent a third shape. A storage that survives that round trip is left exactly as it is, so
  a spec's own stub is safe; one that does not is replaced with the window's own storage where that
  is a separate object, and with a `Map`-backed stand-in otherwise. Nothing is installed in a `node`
  environment, which is supposed to have no Web Storage at all.

### Size and memory

`/setup` gave 373 B back (+3.1 %) for the Web Storage repair, which is the entry that runs it
and the only one that carries it.

## [4.3.0] - 2026-09-04

**Why upgrade.** Two new ways to read a double, and a class of failure that stops pointing at this
library's own source.

### Added

- **`createSpyFromInstance(instance, config?)` / `restoreSpiedInstance(instance)`.** Every other
  factory here _constructs_ a double; this one patches an object the test already holds — a service
  a factory built, a third-party client, a half-real `TestBed.inject(X)` — in place, same identity,
  so whatever captured it first sees the spies. `vi.mockObject` is Vitest-only,
  `sinon.createStubInstance` builds a new object from a constructor rather than patching yours, and
  `bun:test` and `node:test` have nothing; this runs on all three through the same `MockAdapter`
  seam. Discovery is the object's own function-valued fields plus the prototype chain up to but not
  including `Object.prototype`, so an arrow-function property needs no `instanceMethodsToSpyOn` and
  `hasOwnProperty` is never replaced. Restoration reuses the `mock*Prop` journal, so
  `restoreSpiedInstance`, `restoreMockedProps()` and `using` all compose — and `using` **restores**
  rather than resets, the only sense disposal can have for an object the consumer owns. It costs
  **+322 B min+gzip** on every entry that exports it, measured by building the root entry with and
  without it.
- **`explainSpy(spy, method?)`, on the `/diagnostics` entry.** `mustBeCalledWith` prints wanted next to actual, but only on the
  call that breaks. `explainSpy` answers the same question on demand, while the test is red for some
  other reason: every configured argument list next to every recorded call, each call attributed to
  the config it hit or to the default it fell through to. `calledWith` and `mustBeCalledWith` share
  one numbering. The two states a reader most often arrives in are said outright rather than left to
  be inferred — `nothing configured`, and `N calls, none matched`. It never throws: a plain
  `vi.fn()` is reported as one in the text. The return is a `string` to print, not an API to assert
  on. It ships from `/diagnostics` rather than the root for the reason that entry exists: ESM
  re-export is eager, a reader calls this at a breakpoint rather than from a spec, and on the root it
  would have cost every consumer 1 226 B min+gzip — measured, and most of what the root entry would
  otherwise have grown by. On `/diagnostics` it is +2.25 kB against an entry that was
  1.59 kB, because there it pulls in the argument serializer and the spy marks on its own rather
  than sharing them; that entry is imported by a reader debugging, not by every spec file, which is
  the trade the entry exists to make.
- **Two `doctor` checks that resolve a name, not a file.** `helper-from-wrong-entry` reports a
  helper imported from an entry that does not export it — `provideAutoSpy` from the root instead of
  `/angular` or `/nestjs`. `no-unawaited-helper` reports an `expectEmission` / `expectError` /
  `stable` / `flushEventLoop` called as a bare statement and dropped, where the promise settles after
  the test has ended and its assertion reports into a later test or nowhere. Both look a name up in a
  table generated from this package's own `exports` map, which is why neither can be a lint rule, and
  both go quiet when the installed major differs from the table's. Neither has a fixer; `doctor`
  still never writes.
- **An Angular render benchmark**, `npm run bench:angular`, so the `renderShallow` figures on the
  performance page are reproducible by a reader and by CI rather than quoted.
- **A `@testing-library/angular` migration page.** It is the only third party with zoneless support,
  and its `/vitest-utils` `createMock` / `provideMock` overlap this library directly.

### Changed

- **An emission-helper failure now names the line in your spec that called it.** These assertions
  build their error inside a `subscribe` or timer callback, so the frame the reporter showed was
  `node_modules/vitest-auto-spy/…` — a location whose only effect is to send the reader, or an
  agent, into a file they did not write. The stack is captured at helper entry and pinned onto the
  failure. Only errors these helpers build are re-anchored: the one `expectError` resolves with
  belongs to the code under test and keeps the stack it was created with.
- **`node:test` spies carry their method name.** `mock.fn()` takes no name and has no `mockName()`,
  so every spy used to print as `[Function: dispatch]` — this library's internal dispatcher. The
  adapter now names the implementation at creation and lets `mock.fn()` carry that name onto the
  mock, so it survives `mock.reset()` / `restore()` / `resetCalls()` and an implementation swap —
  and it is what `node:assert` diffs, `util.inspect()` and this library's own messages read.
  `getMockName()` still does not exist there; read `spy.method.name`. Naming at creation rather than
  redefining `name` afterwards is what keeps this nearly free: redefining drops the function out of
  V8's fast map and costs +206 B per mock, against +65 B for naming at creation — measured over
  200 000 mocks on Node 24.19.0.
- **`/rxjs`, `/console`, `/nestjs`, `/setup`, `/jasmine`, `/jasmine-compat` and `/dom-stubs` each
  evaluate 10.0 kB less.** Only the process-wide `defaultTimeoutMs` cell behind
  `setEmissionTimeout()` needs to be pinned into the shared chunk, not the 10 kB emission helper
  around it; splitting the cell out (`emission-timeout.ts`) took `dist/shared-state.js` from
  17 467 to 7 465 B. The eight entries that do use the helper lose 2.5 kB each, because inlined into
  the entry it tree-shakes better than it did behind a barrel re-export, and **no entry gains a
  module**. `/setup` min+gzip 12 092 → 12 072 B. The per-import time this buys is ≈0.08 ms, at the
  resolution limit of the harness — the bytes are the claim, not the milliseconds.

### Size and memory

Every entry that exports the new factory grows **+0.65 kB min+gzip** (`.`, `/react`, `/vue`,
`/svelte`, +4.5 %), **+0.74 kB** on `/bun` (+5.7 %), **+0.73 kB** on `/node` (+5.3 %) and
**+0.64 kB** on `/bun-angular` (+3.8 %). Of that, 322 B is `createSpyFromInstance` itself and the
remaining ~353 B is the stack anchoring, the `node:test` naming and `ArgsMap.configuredEntries` —
each measured by building the entry with and without it. `/diagnostics` is the one large relative
move, +2.25 kB on a 1.59 kB entry, and it is `explainSpy` being deliberately kept off the root.
Seven entries got *smaller* — `/rxjs`, `/dom-stubs`, `/jasmine-compat` and `/setup` among them —
from the shared-chunk split described below.

Heap per spied method is **+4.0 %** (2.78 kB → 2.89 kB) and creating a spy **+2.6 %**, measured over
100 000 spied methods through the `/node` entry, median of seven runs. The first version of the
`node:test` naming cost +13.0 % heap and +17.6 % create time, because redefining `name` on a
function drops it out of V8's fast map; naming the implementation at creation instead brought it
back. Heap after a lazy create is unchanged.

## [4.2.0] - 2026-09-04

**Why upgrade.** No user-facing changes. Everything here is a gate: the numbers this project argues
from are now measured by CI rather than quoted from a README.

### Added

- **Four measurement gates, all of them in `npm run check` and in CI.** `bench:check` holds every
  benchmark ratio against a committed baseline; `cold-import` gates the module-graph size of every
  entry point; `size:entries` gates the min+gzip weight of each one; and a pair of invariant specs
  assert that the heap reaches a plateau across create/teardown cycles and that teardown stays
  linear. `deps:check` fails on a lockfile that has drifted from the installed tree, and
  `format:check` covers the scope the `format` script owns — the gap that let a source file sit
  unformatted in the repository.
- **Every performance number republished from a fresh measurement.** The previous figures predated
  the spy engine introduced in 4.1 and were quoted rather than reproducible; each one is now
  produced by a script in `bench/` that a reader can run.

## [4.1.0] - 2026-09-03

**Why upgrade.** A method spy is no longer a `vi.fn()`, and that is the whole release. The library
builds its own mock function — one shared prototype carrying the `Mock` surface, call state
allocated on the first call rather than at creation, no entry in any global registry — and every
table in the head-to-head benchmark changed hands.

| Case (micro, median p75 of seven runs) | 4.0.1 | 4.1.0 | best other arm | lead |
| --- | ---: | ---: | ---: | ---: |
| small project — 6 methods, 1 called | — | **1.42 µs** | 6.83 µs hand-written | 4.82× |
| medium project — 14 methods, 2 called | — | **2.67 µs** | 15.92 µs hand-written | 5.97× |
| large project — 45 methods, 2 called | — | **5.79 µs** | 52.79 µs hand-written | 9.11× |
| 10 methods, all 10 called → 14 methods, all 14 | 18.92 µs (0.66× — a loss) | **8.17 µs** | 17.92 µs hand-written | 2.19× |
| 40 methods, all 40 called → 45 methods, all 45 | 75.33 µs (0.71× — a loss) | **26.12 µs** | 62.04 µs hand-written | 2.37× |
| double from a type — 2 members | 3.58 µs (0.77× — a loss) | **1.00 µs** | 2.79 µs vitest-mock-extended | 2.79× |
| double from a type — 40 members | 72.88 µs (0.80× — a loss) | **18.92 µs** | 56.79 µs vitest-mock-extended | 3.00× |
| deep double, 3 levels, leaf called | 8.83 µs (0.61× — a loss) | **2.29 µs** | 5.46 µs vitest-mock-extended | 2.38× |
| configure a return + 3 calls — from a type | 2.08 µs (0.76× — a loss) | **0.71 µs** | 1.58 µs @golevelup | 2.24× |
| `calledWith` dispatch, 2 configured + 1 miss | 0.54 µs (parity) | **0.17 µs** | 0.54 µs vitest-mock-extended | 3.25× |

Six of those rows were losses and one was parity; the narrowest margin now is 2.19×. The class cases
changed shape in the same release (see below), so the two left-hand columns are the same operation
on a slightly different class where the row says so. Everything is the median p75 of seven
independent runs on one machine, `npm run bench:vs:precise`.

At suite scale the same change is worth a few per cent, not a multiple, and that row is published
too: `npm run bench:suite` on a 20-method class under `isolate: true` puts hand-written `vi.fn()`
doubles about **5 % ahead** of this library at the median across 1 000 / 3 000 / 10 000 tests, where
they were 10-15 % ahead before — two runs of three rounds, individual rounds 0.81-1.01×. Building a
double is on the order of one per cent of what a test costs — a 10× win on the double cannot be worth
more than that on the run, and anybody quoting the micro-benchmark as a suite-level claim is quoting
it wrong. Against `@bugsplat/vitest-auto-spies` the same runs measure 1.63-1.72×.

**What it costs.** One thing, and it is namable: `mock.invocationCallOrder` counts on this library's
own scale, so `toHaveBeenCalledBefore` / `toHaveBeenCalledAfter` **between an auto-spy and a
hand-written `vi.fn()`** compares two counters that never met. Everything else a spec can observe is
identical, and the suite pins it by putting a spy and a `vi.fn()` through the same steps and
comparing their recorded state: `vi.isMockFunction`, every matcher, the snapshot serialiser, the
whole `mockReturnValue` / `mockResolvedValue` / `mockImplementation` family, `mock.calls` /
`.results` / `.settledResults` / `.instances` / `.contexts` / `.lastCall`, `mockClear` / `mockReset`
/ `mockRestore`, `using`, `vi.clearAllMocks()`, `vi.resetAllMocks()` and the `clearMocks` /
`mockReset` config keys. Nothing was removed or renamed.

### Added

- **`setSpyEngine(engine)` / `getSpyEngine()`**, on `vitest-auto-spy/setup`. `'auto-spy'` is the
  default; `'runner'` builds every method spy from `vi.fn()`, method for method, exactly as every
  release before this one did. Doubles already built keep the engine they were built with. Vitest
  only — on Bun and `node:test` the runner's own matchers recognise only the runner's own mocks, so
  those entries keep using them.

### Changed

- **Method spies come from this library's own mock function on Vitest.** `vi.fn()` assigns some
  twenty-five closures as own properties of every mock it creates, allocates six arrays of call
  state up front, and registers the mock in a module-level strong `Set` — per method, on every
  double a spec builds. The replacement is one function object and one small config record; the six
  arrays appear on the first call, so a materialised method that is never called owns none of them.
- **A run-wide `vi.clearAllMocks()` reaches those spies through one registered `vi.fn()` of the
  library's own.** Vitest clears mocks by walking a `Set` inside `@vitest/spy` that only `vi.fn()`
  and `vi.spyOn()` write to and that has no public API; the adapter registers a single mock whose
  `mockClear` sweeps this library's spies instead. `clearMocks: true` and `mockReset: true` in a
  config keep working untouched, because Vitest applies both through those same two functions.
- **What it weighs.** The engine adds **+1.4 kB min+gzip** to every entry that builds Vitest spies —
  `.` 12.94 → 14.33 kB, `/angular` 16.84 → 18.23 kB, `/setup` 10.60 → 12.09 kB, `/nestjs` 9.54 →
  10.95 kB — which is the mock function itself and buys the tables above. The entries that build no
  Vitest spy are unchanged to the byte (`/rxjs`, `/angular-http`, `/diagnostics`, `/jasmine-compat`,
  `/observer-spy`, `/zone`, `/eslint-plugin`), and `/node`, `/bun` and `/bun-angular` pay **+0.12 kB
  or less**, not the full engine — the two predicates the settled-results polyfill needs moved out of
  the engine module so the runtimes that never build a fast spy stop bundling one.
- **A sweep is now O(1) and holds nothing alive.** It bumps a counter; each spy compares its own
  stamp against it before it records or reports anything, and empties itself if it is behind. A
  state object a spec is holding answers with the emptied arrays too, which is what the runner's own
  state does.
- **`calledWith(x)` with a single primitive argument is looked up by value.** It was rendered into a
  string key on **every call** of that spy — an array from `map`, a string per argument, a joined
  string, then a hash — for a lookup a `Map` does on the value with no allocation at all. Shapes
  where the two disagree (a symbol, which renders by description; `-0`, which renders apart from `0`
  and is the same key under `SameValueZero`) stay on the string path and keep the answer they had.
- **The benchmark's class cases are now measured project profiles rather than round numbers.**
  Across four private Angular suites — ~2 700 spec files, 2 742 doubles built from a class — the
  service a spec doubles has 5–8 methods at the median, 12–16 at the p75 and 32–44 at the p90, and
  the spec touches 1 of them at the median and 2 at the p90: **5–6 % of what it built**. The cases
  are that survey's median, p75 and p90, plus two `worst case` blocks where every method is called.

### Fixed

- **`pruneMockRegistry()` no longer drops the mock that carries the sweep.** It would have taken the
  sentinel with everything else the file created, and `vi.clearAllMocks()` would then have gone
  silently nowhere for the rest of the run — found under `isolate: false`, where it reproduced.

## [4.0.0] - 2026-09-03

**Why upgrade.** Three things, and the first is the one a project feels without changing a line:

- **rxjs leaves your TypeScript program.** The published declarations named `Observable` and
  `Subject`, so every consumer loaded rxjs whether or not the project used it — **189 rxjs `.d.ts`
  files, 303 files in the program against 114 after**. A React, Vue, Svelte or Node suite stops
  paying for a peer it never asked for, and `skipLibCheck: false` stops erroring inside a shipped
  `.d.ts`. Suites that *do* use rxjs keep the exact types they had.
- **Every spec file gets 0.159 ms back.** The DOM stubs and the run-diagnostics helpers moved off
  the core, so a spec that never touches a DOM global stops evaluating 27 kB to reach
  `createSpyFromClass`. The root entry is 15.5 → 12.9 kB min+gzip.
- **The lint rules stop deciding for you.** All nineteen are `error`; which findings block a merge
  is one line of config, and the dial is documented per rule.

**What it costs.** Two import specifiers and, if you annotate `returnSubject()`, one import — the
full list, with the line that fixes each, is in
[Upgrading to 4.0](https://asdalexey.github.io/vitest-auto-spy/upgrading-4). Nothing was removed or
renamed, and no runtime behaviour changed.

> This section also carries the entries written for 3.10 – 3.18, which shipped before the
> changelog caught up with the tags. Everything under **BREAKING CHANGES** and the first three
> **Changed** bullets is 4.0.0; the rest is the backlog those releases never got a heading for.

### BREAKING CHANGES

- **rxjs is gone from the published declarations, and that is the whole of the major.** No export was
  removed or renamed, no runtime behaviour differs, no configuration key changed meaning. What
  changed is that `dist/types-*.d.ts` no longer opens with `import { Observable, Subject } from
  'rxjs'`. `import type` does not fix that and was measured rather than assumed — TypeScript resolves
  a type-only import exactly as it resolves a value one, loads the same 191 files and raises the same
  `TS2307` — so the reference had to go, and removing it is a breaking type change.

  Measured on the shipped package against a consumer whose only use of the library is
  `createSpyFromClass` on a promise-returning service: the TypeScript program goes from **303 files
  to 114**, of which **189 → 0** are rxjs `.d.ts` files, and `TS2307` inside a shipped declaration
  under `skipLibCheck: false` with no rxjs installed goes from reproducible to absent. Every React,
  Vue, Svelte and Node consumer paid that; the invariant "rxjs lives behind `/rxjs`" held at runtime
  and was broken at the type level since the subpath existed.

  **What replaced it.** Detection is structural, through a new exported type `ObservableLike<T>`: a
  member earns the observable bundle when its type has `subscribe` and a promise-returning
  `forEach(next)` — rxjs's `Observable`, every `Subject`, Angular's `EventEmitter`. `forEach` rather than `subscribe` carries the element type because
  TypeScript pairs the *trailing* signature of an overloaded method when inferring and rxjs 7's last
  `subscribe` overload is the deprecated positional one, through which `T` infers as `unknown` — the
  trap `expectEmission` already shipped once. `Promise`, arrays, `Signal` and Angular's
  `OutputEmitterRef` do not have `forEach` and are unaffected. One case newly matches, in the useful
  direction: an `Observable` from a **second copy of rxjs**, which used to fall through to the
  plain-spy branch because `Subject` is nominal, with `nextWith is not a function` as the only clue.

  `returnSubject()` and `nextWithPerCall()` return `SubjectOf<T>`, which is rxjs's own `Subject<T>`
  wherever `import 'vitest-auto-spy/rxjs'` is in the TypeScript program — that entry augments the
  new `AutoSpyRxjsTypes<T>` — and the structural `SubjectLike<T>` (`next` / `error` / `complete` /
  `asObservable`) where it is not. So a suite that has rxjs keeps the exact type it had, and the one
  import that makes the helpers *exist* is the one that makes them rxjs-typed.

  **What to do if it breaks you.** `Type 'SubjectLike<T>' is not assignable to type 'Subject<T>'`
  means the import is missing from the program your specs are checked in — typically a Vitest
  `setupFiles` entry no `tsconfig` `include` covers. Add the file, or put the import spec-side. A
  suite that never annotates the result (`const subject = spy.load.returnSubject()`) is unaffected
  either way. Full note in `docs-site/upgrading-4.md`.

  The cost, stated so nobody has to re-derive it: the seam adds four documented types, `+5 900 B` of
  declarations (306 777 → 312 677 B) and `+40` type instantiations on the budget fixture
  (9 126 → 9 166, budget 11 000). `scripts/check-dist.mjs` now fails the build if any declaration but
  `dist/rxjs.d.ts` and `dist/observer-spy.d.ts` names rxjs again, because one `import type` written
  back into `lib/types.ts` would undo all of it silently, in a file whose own compile stays green.

### Changed

- **`vitest-auto-spy/dom-stubs` and `vitest-auto-spy/diagnostics` — thirteen helpers and their
  thirteen types off every entry that re-exports the core.** `stubIntersectionObserver`,
  `stubResizeObserver`, `stubMutationObserver`, `stubObserver`, `intersectionEntry`, `resizeEntry`,
  `mutationRecord`, `stubMediaElement` and `stubAbortController` moved to `/dom-stubs`;
  `compareTestRuns`, `summarizeTestRun`, `formatTestRunComparison` and `diffByField` moved to
  `/diagnostics`. **Not only the root:** `vitest-auto-spy`, `/bun`, `/bun-angular`, `/node`,
  `/react`, `/vue` and `/svelte` all re-export the core, so all seven lose them — 182 export
  bindings in total, which is what `/release-audit` counts. Nothing about any of them changed — same functions, same
  signatures, and the undo journal lives on `globalThis`, so `restoreMockedProps()` and
  `setupAutoSpy()` from the root still put back everything the stubs patch. The compiler finds every
  call site, and `npx vitest-auto-spy codemod` rewrites the specifiers off the installed package's
  own `exports` map.

  ESM re-export is eager and no runner tree-shakes a test file, so the only way to stop evaluating a
  module is to stop exporting it: every spec in every project, Node services with no DOM included,
  was evaluating 27 kB of observer, media-element and `AbortController` code to get
  `createSpyFromClass`. Measured on the built package under Node's own loader, one process per
  sample, `vitest` imported first so the number is this package's own top-level work, medians of 40
  interleaved pairs: **−0.159 ms** on a spec file that does not import them, **+0.155 ms** on one
  that imports `/dom-stubs`, **+0.069 ms** for `/diagnostics` (inside the noise), and `dist` down
  **20 295 B of JS and 3 795 B of declarations**. The trade is per *file*, so a project is ahead
  unless more than half its spec files reach for the DOM stubs.

  Both entries are built **standalone** rather than chunked, and that is the whole of the second row:
  chunked, `/dom-stubs` pulled four modules the standalone root had already inlined and the same
  measurement read **+0.62 ms** — four times the win, in the wrong direction. This is the per-module
  overhead the de-chunking pass measured, arriving from the other side; `TODO.md` had this item
  filed as "the wrong lever" on the strength of the time alone, and it is taken now because the size
  went the same way and the major was open anyway.

- **Every ESLint rule in `configs.recommended` is an `error`.** It used to be a graded mix — ten
  `error`, eight `warn`, one `off` — which decided on the consumer's behalf how much each finding
  mattered. A `warn` is a finding a build does not stop for, so in a repository that does not read
  lint output it is `off` with extra noise; which findings block a merge is a project's call, and it
  is one line of config either way. So the default is the strict end and the docs carry the dial:
  `docs-site/utilities/eslint-plugin.md` gains *Adding it to your project* and *Tuning it for your
  project* — the `files` glob and how to tell an inert plugin from a clean suite, spreading
  `configs.recommended.rules` (a bare `rules` key beside the spread config **replaces** the map
  rather than merging, and nothing reports that), landing it on a large suite without a red CI, and
  per-line disables.

  Three rules can report on code that is correct, and each is listed there with the line that fixes
  it rather than a lower severity. `jasmine-namespace-without-entry` decides on a layer installed in
  a setup file no spec imports, and its `setupModules` option is what names that file.
  `prefer-native-spy-api` reports working bridge code, so a suite still migrating off
  `jasmine-auto-spies` sets it to `'off'` until the bridge is gone. `no-unregistered-inject-spy` has
  no option and needs none: it stays silent unless the file calls `provideAutoSpy` and its whole
  `providers` array is readable — a spread, an unknown provider factory, `createWithAutoSpies`,
  `renderShallow` or `TestBed.overrideProvider` each silence it — so what is left is a scoped
  `'off'` for the files where a helper does the registering.

- **The control helpers are shared across spies, and the memory per spied method drops by a third
  under rxjs.** `calledWith`, `mustBeCalledWith`, `failWith`, `resolveWith`, `rejectWith`,
  `resolveWithPerCall`, the stream helpers and the reset and clear hooks used to be a closure each,
  created for every method a spec touched — eight to twenty function objects before the runner's own
  mock. They are now one set for the run that finds its spy through `this`; the reset and clear hooks
  became methods of the spy's state, which sits under the spy's mark in place of `true`, so brand
  and hooks cost one property definition where they cost three. Measured on 1 000 spies × 100
  methods, every method touched once: heap per spied method 3.34 → 2.78 kB on `node:test`,
  4.29 → 2.88 kB with rxjs loaded (−33 %), 2.72 → 1.66 kB on Bun with rxjs (−39 %); first call of a
  method −10 % on `node:test`, −12 % with rxjs, −20 % / −28 % on Bun (medians, against the
  published 3.15.0). Creating a spy is unchanged:
  its cost is V8's `defineProperty` per lazy accessor, and every cheaper layout that was tried
  either made materialising the method slower on V8 or building the spy slower on JSC — the
  measurements are in `core/performance.md` so nobody re-runs them. **One thing changes for a
  caller:** a helper destructured off its spy (`const { resolveWith } = spy.load`) used to work by
  accident and now throws at the call, naming the helper and the two shapes that work. The core
  entry grows by 0.2 kB min+gzip for the shared code and that message. Two per-entry figures need
  reading with care: `/setup` gained 1.2 kB the first time this was built, from a module-level
  helper call the bundler could not prove pure — it carries `@__PURE__` marks now and is back at its
  size — and `/rxjs` bundled *alone* grows by 0.7 kB, of which 0.5 kB is the docs-link table its new
  error message shares with the core; a consumer of `/rxjs` has the core loaded already, so the
  incremental cost is the two small classes. The same 0.2 kB reads as +5 % on `/console`, the
  smallest entry that carries the core.

- **The three moats are now sold where a reader lands, not only on the comparison page.** Accessor
  spies on Bun — `bun:test`'s `spyOn(obj, 'prop', 'get')` throws
  _"does not support accessor properties yet"_ (Bun 1.4.0) and no library that generates a double
  from a class or a type has accessor spies on any runner — reached the README feature bullet, which
  previously said only "Getter / setter spies via `accessorSpies`". `injectSpy`'s
  `reportWhenNotASpy` warning, against Spectator typing every `inject<T>(token)` as `SpyObject<T>`
  whether it was mocked or not, reached the README bullet for `enableAngularDiagnostics()`.
- **`@testing-library/angular` is documented in the README as a direct competitor, not a
  complement.** Its `/vitest-utils` `createMock` / `provideMock` overlap `createSpyFromClass` /
  `provideAutoSpy` directly. Re-read in the published 19.4.2 tarball on 2026-09-02
  (`fesm2022/testing-library-angular-vitest-utils.mjs`, 52 lines): accessors are skipped silently
  because the walk assigns a mock only where `typeof descriptor?.value === 'function'` (line 14),
  and the recursion has no `Object.prototype` guard, so `hasOwnProperty`, `toString`, `valueOf` and
  `isPrototypeOf` are mocked on the double (line 18). Its `./zoneless` entry point, since 19.2.0
  (2026-03-17), is recorded as the point in its favour. New README `### @testing-library/angular
  /vitest-utils` section, a row in the README comparison table, and the defect made concrete on the
  landing page's accessor-spies card. `comparison.md` gained line numbers, the 2026-09-02
  re-verification note in the "Where the numbers come from" box, and the counterpart citation for
  this package's own guard (`walkOwnPrototypes`, `src/lib/create-spy-from-class.ts:81`).

### Fixed

- **`jasmine-namespace-without-entry` reported `spy.mock.calls[0]`, which is Vitest's own shape.**
  Also `spy.mock.calls.length` and `spy.mock.calls[0]?.[0]` — how every suite that has never seen
  jasmine reads its recorded arguments. All three conditions the rule had were met: the member is
  named `calls`, the `[0]` makes it read *through*, and the chain walks down to one of this library's
  factories. Bare `spy.mock.calls` passed while `spy.mock.calls[0]` was reported, a difference no
  message could explain, and while the rule was a `warn` nobody chased it. It now refuses any
  namespace hanging off `.mock`: jasmine's shape is `spy.calls.…`, and `.mock` is the runner's
  bookkeeping. Found while checking the claim that the four jasmine rules are inert in a suite that
  never used jasmine — they are now, and `docs-site/utilities/eslint-plugin.md` gains *Which of the
  nineteen apply to you*, which says so per audience (never-jasmine, coming from Jest, coming from
  jasmine) rather than leaving a reader to work it out from nineteen descriptions.

### Added

- **`node:test` no longer retains every spy for the life of the process — `trackNodeMocks()` on
  `vitest-auto-spy/node` cuts the retained heap 21×.** `node:test` pushes every `mock.fn()` onto the
  private `#mocks` array of one module-level `MockTracker` and never removes an entry: `reset()` is
  the only method that empties it, and it restores everything on the way. So a dropped spy stayed
  reachable, and with it every argument it had recorded. This package's own docs concluded there was
  no library-side fix because the tracker is global — **that conclusion was wrong, and this release
  corrects it.** The tracker _this library uses_ was global; `MockTracker` is an ordinary class
  reachable as `mock.constructor`, and `createNodeMockAdapter()` already took the tracker as a
  parameter. `trackNodeMocks()` creates spies on a tracker the library owns and replaces it with a
  fresh instance after every test, so the retired instance and its array become garbage together.
  Measured on Node v24.19.0 with `--expose-gc`, 20 000 spies of a 10-method class created across 20
  tests and dropped: **124.5 MB retained before, 5.9 MB after** against a 5.4 MB baseline — 119.0 MB
  down to 0.4 MB net. `/node` grows **0.3 kB min+gzip** (15.8 → 16.1 kB); no other entry moves.
  Three things it deliberately does not do. It **never calls `mock.reset()`** — that is the advice it
  replaces, and it restores and forgets the `mock.fn()` a spec wrote by hand; swapping a tracker the
  library owns touches no spy at all, because a `node:test` mock keeps recording calls and keeps its
  implementation once its tracker is gone. It **does not move spies that already exist**, so it
  belongs as early in the file as the imports allow. And it **never throws**: `mock.constructor` is
  not documented API, so the constructed tracker is probed — a mock is created, called, and its
  recorded call read back — before a single spy is routed at it, and every failure leaves spies going
  to `node:test`'s own tracker exactly as before. Opt-in, idempotent and reversible, the shape
  `trackStrayTimers()` and `trackMockRegistry()` already use. `pruneNodeMocks()` sweeps by hand for a
  suite whose tests run concurrently and reports how many spies went; `countNodeMocks()` reads the
  number back. `mock.reset()` in `afterEach` still works and is documented as the fallback for a
  suite that wants nothing from this package.

- **A migration page from `@suites/unit`.**
  [Migrating from `@suites/unit`](https://asdalexey.github.io/vitest-auto-spy/migrating-suites) is
  the practical translation the [comparison](https://asdalexey.github.io/vitest-auto-spy/comparison#nestjs)
  points at, now that `createNestUnit` answers Suites' solitary / sociable model directly:
  `TestBed.solitary(S).compile()` → `createNestUnit(S)`, `TestBed.sociable(S).expose(D).compile()` →
  `createNestUnit(S, { expose: [D] })`, `unitRef.get` → `spies.get`, `.mock(D).impl(…)` → a control
  helper after the fact or `providers: [provideAutoSpy(D, config)]`, `.final(v)` →
  `{ provide, useValue }` — and the `await` disappears, because the graph is built synchronously.
  It covers string and symbol tokens, `@Optional()` (which `@suites/di.nestjs` does not read:
  `optional:paramtypes` is not among the three metadata keys its reflectors touch), property
  injection, and a side-by-side table of what each side refuses. The load-bearing difference has its
  own section: `@suites/doubles.vitest` builds its double as a `Proxy` over `{}` whose `get` trap
  mints `new Proxy(vi.fn(), handler())` for any missing name, so `unitRef.get(Api).getUserz` is a
  working mock of nothing and a renamed method leaves a green spec, where `spies.get(Api).getUserz`
  is `undefined` because the double is read off the real prototype. Also an honest list of what the
  move costs — no Inversify adapter, no Jest entry point, no `identifierMetadata`, and configuring a
  double *before* construction needs `providers` rather than a line after the fact. Read against the
  published tarballs of `@suites/unit` 3.1.1 (2026-05-08), `@suites/di.nestjs` and
  `@suites/doubles.vitest` 3.1.0.

- **[Migrating from `@ngneat/spectator`](https://asdalexey.github.io/vitest-auto-spy/migrating-spectator)** —
  a migration page for the 739 852 downloads a month sitting on a package whose repository returns
  404. Every claim is verified against the published tarball rather than repeated: the four
  `BrowserDynamicTestingModule` call sites in `fesm2022/ngneat-spectator.mjs`, the three runtime
  dependencies including jQuery, and `jasmine.Spy` reaching the Vitest entry point through
  `lib/mock.d.ts:11` — so `@ngneat/spectator/vitest` does not escape the Jasmine globals either.
  Three widely repeated claims did **not** hold and the page says so: the `ngneat` **org** still
  returns 200 (only the repository is gone), `@angular/platform-browser-dynamic` still ships at
  22.1.4 and still exports the symbol (the real defect is that Spectator declares it in neither
  `dependencies` nor `peerDependencies`, reproduced as a clean-install `ERR_MODULE_NOT_FOUND`), and
  the `@openng/spectator` fork is **not** byte-identical and **does not fix the Angular 22 failure** —
  it carries the same undeclared import, and the fix, `openng-org/spectator#13`, has been open since
  2026-07-26. The translation table maps `createSpyObject` → `createSpyFromClass`, `mockProvider` →
  `provideAutoSpy`, `spectator.inject` → `injectSpy` and `SpyObject<T>` → `Spy<T>`, and states plainly
  that DOM querying, events and the DOM matchers are **not** covered here — that half belongs to
  `@testing-library/angular`. Checks run 2026-09-02.

- **`provideHttpTesting()` and `expectRequest(url)` — `httpResource()` and `HttpClient` answered in
  two lines, behind a new `vitest-auto-spy/angular-http` entry.** `httpResource()` is Angular's
  flagship data primitive, and nothing in the testing field has an answer for it: no helper in
  ng-mocks, none in Spectator, none in `@testing-library/angular`. What a spec has instead is a
  six-step dance whose order is not guessable — tick (a resource created in an injection context has
  issued **nothing** until something does), inject the `HttpTestingController`, `expectOne`, `flush`,
  let one microtask run so the response reaches the resource, tick again so the view reading it is
  current. Miss the first tick and `expectOne` reports a request that was never sent; miss the
  microtask and the assertion reads the resource's _default_ value — a green test that asserts
  nothing until the day the default changes. `await expectRequest('/api/products').flush([product])`
  is all six, and `products.value()` is readable on the next line: the spec proves that with a real
  `httpResource()`, a real `HttpClient` and a real component whose rendered text is asserted with no
  `tick`, no `await Promise.resolve()` and no `detectChanges()` of its own. `provideHttpTesting()` is
  `provideHttpClient()` + `provideHttpClientTesting()` in one spread, and its `verifyOnTeardown`
  (default `true`) fails the test that ends holding a request nothing answered, naming it — instead
  of letting it leak into the next test's `expectRequest`. `expectNoRequest()` and
  `verifyNoPendingRequests()` are the two smaller halves. Every failure names the fix, and the one
  that matters lists **the requests that were actually made**: "the only request made was
  `GET /api/product`" ends the search that "expected one matching request, found none" starts.
  **The second optional peer, and why it is confined.** `expectRequest` has to name the
  `HttpTestingController` before the caller has configured anything, so — unlike
  `enableAngularDiagnostics({ pendingRequests })`, which reads the token structurally out of the
  caller's own `configureTestingModule` and needs no peer at all — it costs `@angular/common`. It is
  declared **optional**, and it is confined to one entry: `vitest-auto-spy/angular` has to keep
  loading in a project that has `@angular/core` and not `@angular/common`, so a static import inside
  `dist/angular.js` was never an option. The package already had this exact situation with rxjs and
  solved it the same way, so `angular-http` is a subpath of its own and `grep -l "@angular/common"
  dist/*.js` lists `dist/angular-http.js` and nothing else. **The entry weighs 2.2 kB min+gzip**
  (2 198 B, esbuild bundle, minified, gzipped, peers external — the README badge's own method); the
  core entry is byte-identical at 15 530 B. **What it deliberately does not do:** it does not
  re-export the core (the one subpath that does not — it is a companion to `vitest-auto-spy/angular`,
  and staying narrow is what keeps the peer confined); it does not wrap interceptor configuration, so
  a suite testing its own interceptors keeps `provideHttpClient(withInterceptors([…]))` and adds
  `provideHttpClientTesting()` after it; it does not replace `settleResource`, which is still the
  answer whenever the wait is not tied to one request; and it changes nothing about
  `enableAngularDiagnostics({ pendingRequests })`, which keeps working unchanged — both take the open
  requests with the one-shot `match(() => true)`, so one unanswered request is still reported once.
  One honest limit: `verifyOnTeardown` is armed by `provideHttpTesting()` but the hook itself is
  registered when your spec file imports the entry, because a hook cannot be registered from inside a
  running `beforeEach` — measured on Vitest 4.1, `afterEach()` called there is accepted and never
  runs, and `onTestFinished()` runs after Angular's teardown has already destroyed the injector.

- **`@remarks` on the six declarations people get wrong, so the correction arrives in
  `dist/*.d.ts`.** A declaration file is the one document an agent opens without being told to and
  the one an editor reads on hover, and it is the only channel that costs nothing and needs no
  configuration: no import, no setup file, no plugin, nothing the consumer has to opt into. Four of
  the six carried a block since 3.10.0; this completes the set and brings the older ones up to what
  the package now does. `createSpyFromClass` says that discovery walks the **prototype chain**, so
  an arrow-function property, an Angular `signal()` field and every method of an ngrx
  `signalStore()` need `instanceMethodsToSpyOn` — or `createAutoMock<T>()`, which reads no
  prototype. `methodsToSpyOn` says it is **additive**, `jest-auto-spies`' semantics, and names
  `onlyMethodsToSpyOn` as the exhaustive whitelist a migrating spec usually meant. `Spy<T>` says it
  is a mapped type and therefore not assignable to `T`, that `asInstance(spy)` is the one place to
  bridge it, and — new — that `vi.mocked(…)` is not that bridge: it retypes the value as
  `MockedObject<T>`, which brings the private members back and carries the runner's
  `mockReturnValue` but none of `calledWith`, `resolveWith` or `accessorSpies`, so the assignment it
  was reached for still fails and the helpers stop compiling. `nextWith` says the helpers exist only
  once `vitest-auto-spy/rxjs` is imported, and — new — that the `ReplaySubject(1)` behind it is
  *configuration* rather than a call record: `vi.clearAllMocks()` cannot reach it, so a spy that
  outlives its test replays the previous test's value ahead of what this one configured, and
  `resetAutoSpy(spy)` in `beforeEach` is the fix. `calledWith` says it is lenient on a miss and
  arity-exact, and — new — that the chain is built at the call from the spy it is reached through,
  so `const { calledWith } = spy.load` compiles and then throws `calledWith was called off its spy`,
  in the same words the runtime message uses. `injectSpy` now carries one block on **each**
  declaration naming its own shape: Angular's `injectSpy(token)` off the global `TestBed`, and
  NestJS's `injectSpy(moduleRef, token)` — which had no `@remarks` at all, and which also says that
  the Angular helper's "not an auto-spy" warning has no counterpart there, so a provider listed as
  the bare class comes back as the real instance typed `Spy<T>` and fails a line later on
  `.mockReturnValue(…)`. Comment-only: every bundle is byte-identical — `dist/**/*.js` totals
  743 916 B before and after — and the whole cost is 1 903 B of prose spread across four declaration
  files (`dist/bun.d.ts`, the shared `dist/types-*.d.ts` chunk, `dist/zoneless-*.d.ts` and
  `dist/nestjs.d.ts`), none of which any runtime loads.

- **`createNestUnit(Target, { expose, providers })` on `vitest-auto-spy/nestjs` — the unit built
  from its own DI metadata, every collaborator spied.** The spec this replaces lists
  `provideAutoSpy(X)` once per constructor parameter and is rewritten whenever the constructor
  changes; `@suites/unit` (recommended by the NestJS docs) avoids that with its solitary / sociable
  model, and until now that was the one thing the Nest entry did not have. `createNestUnit` reads
  the five keys Nest's decorators already emit — `design:paramtypes`, `@Inject`'s
  `self:paramtypes` (with `forwardRef` unwrapped), `@Optional()`'s `optional:paramtypes`, and the
  two property-injection keys — through whatever `Reflect.getMetadata` the project loaded, and
  answers each token with the doubles the rest of the library builds: a class spy read off the real
  prototype, so a mistyped method name is still `undefined` rather than a fresh function, and a
  type mock for a string or symbol token. One instance per token across the graph, as Nest's
  singleton scope gives. `expose` builds a collaborator for real with its own dependencies spied
  (Suites' `sociable().expose()`); `providers` — `provideAutoSpy(X)` output, `useValue`,
  `useClass`, a zero-argument `useFactory` called once — wins over both. `spies.get(token)` keeps
  the Angular helper's guard: a token the unit never asked for is refused with the list of what was
  auto-spied, and an exposed class is refused as real, not a spy. It refuses, by name and with the
  fix, a parameter whose type has no runtime class (`Object` for an interface, `undefined` for a
  circular import) unless `@Inject(TOKEN)` names it or `@Optional()` allows `undefined`; a class
  with parameters and no metadata at all, saying what emits it; and a cycle among the classes built
  for real (`A -> B -> A`). Two limits, both deliberate: it does not resolve `forwardRef` cycles —
  expose one side less, or provide it — and the metadata is the compiler's, so tsc and SWC
  (`decoratorMetadata`) emit it and esbuild / Vite do not, exactly as for Nest itself. No new
  dependency: `@nestjs/*` stay optional peers read structurally, and `reflect-metadata` is Nest's
  own requirement. Verified end to end outside the repository against the packed tarball, with
  services compiled by tsc 7.0.2 and decorated by `@nestjs/common` 12.0.1. Size: `/nestjs` 8.09 → 9.54 kB min+gzip against the published 3.16.0
  (**+1.45 kB, +18 %** — the largest percentage in the package only because that entry is the
  smallest one carrying the core; the module and its five messages); the main entry is unchanged at 15.53 kB, since
  nothing outside `/nestjs` imports it.

- **`docs-site/migrating-angular-schematic.md` — what Angular's own `refactor-jasmine-vitest`
  leaves behind.** `ng generate @schematics/angular:refactor-jasmine-vitest` expands
  `jasmine.createSpyObj('Api', ['get', 'post'])` into a hand-written
  `{ get: vi.fn().mockName('Api.get'), post: … }` literal and emits a `// TODO: vitest-migration:`
  comment for three shapes it cannot resolve — `createSpyObj-single-argument`,
  `createSpyObj-dynamic-variable` and `createSpyObj-dynamic-property-map`, the last of which it
  rewrites anyway, dropping the property map on the floor. The page shows the schematic's real
  output (22.1.6, run, not reasoned from source) beside `createSpyFromClass(Api)`, which closes all
  three by construction because it reads the prototype rather than the call site; what the
  `MockedObject<T>` literal costs afterwards; the `/jasmine` entry as the way to stop at jasmine
  syntax first; and the record with versions — Karma was deprecated by its own maintainers in 2023,
  not by Angular; Vitest became the `ng new` default in 21.0.0; 22.0.0 deprecated the webpack
  builder family and removed the experimental `:jest` and `:web-test-runner` builders. It is not the
  codemod's job: `npx vitest-auto-spy codemod --from jasmine` takes a `jasmine-auto-spies` suite
  onto this library; this page takes the output of Angular's schematic onto it.

- **`setupAutoSpy()` says once, in the run itself, when `@angular/build` is building the test bundle
  unsplit.** `@angular/build` in `[22.1.5, 22.1.7)` compiles the unit-test bundle with esbuild code
  splitting off: every spec becomes a self-contained bundle, and `--coverage` grows by hundreds of
  megabytes with no plateau until the OOM killer ends the run — 791 chunks / 596 MB on a 784-spec
  suite. The builder emits no warning, and the two places that already said so — the `doctor` check
  `angular-build-splitting-off` and the Angular page — both have to be sought out. Now the setup file
  writes one line to stderr from inside the affected run, naming the version, both exits (22.1.7 with
  `"splitting": true`; the doctor check) and the opt-out. Once per worker: the builder runs Vitest
  with `isolate: false` and evaluates the setup file once, and a flag on `globalThis` keeps a second
  evaluation quiet. The builder is recognised by the marker its own `vitest-mock-patch` setup file
  leaves on `globalThis` (verified in 22.1.5 and 22.1.6), so a plain Vitest run reads nothing; under
  the builder the version comes from the nearest `node_modules/@angular/build/package.json` above the
  working directory. That is the one place the library reads the disk — one file, read-only, through
  `process.getBuiltinModule` rather than a static `node:fs` import so `/setup` still loads where there
  is no `process`, silent on a Node before 20.16 / 22.3 — and `check-dist` now allows `node:fs` in
  `dist/setup.js` for exactly that and nothing else. The window and the wording are shared with the
  doctor check (`src/lib/angular-build-notice.ts`), so the two cannot drift. Off with
  `setupAutoSpy({ angularBuildHint: false })`. Size: `/setup` 9.93 → 10.59 kB min+gzip against the
  published 3.16.0 (**+0.66 kB, +6.6 %**), the module and its message; `writeWarning` moved into its own module
  without changing behaviour, and no other entry carries the new code.

- **A type-instantiation budget in the gate, so `Spy<T>` cannot quietly become a deep proxy.** The
  comparison page's one type-level claim — half the type-checker work of `@golevelup/ts-vitest` and
  `vitest-mock-extended` — was measured once, on a fixture that was never committed, and nothing
  since would have noticed a conditional type or a distributive branch doubling the bill every
  consumer pays on every `tsc` run. `npm run types:budget`, now part of `npm run check`, generates a
  fixture of the survey's shape (an 80-member class mixing sync, `Promise` and `Observable` methods
  with properties and getters, 30 `createSpyFromClass` declarations, 600 member touches) into a
  temporary directory, type-checks it against the sources with `tsc --extendedDiagnostics`,
  subtracts a control with the same class and no spies, and fails when the instantiations
  attributable to `Spy<T>` exceed the budget. On 2026-09-02 with TypeScript 5.9.3: total 19 933,
  control 10 807, delta **9 126** against a budget of **11 000** — 20 % of headroom, where a
  deep-proxy regression roughly doubles the delta. The fixture is generated, not committed, so it is
  neither linted nor scanned by jscpd; `--print` dumps it and `--measure` prints the numbers
  without failing. The delta is measured on a different fixture from the survey and against the
  sources rather than the published declarations, so it is not comparable to the 2 656 — only to
  itself across commits. About one second per run.

- **`lazySpies: 'proxy'` — one trap object where there were N placeholders.** `lazySpies: true` does
  not build the spy, but it still has to define *something* per method: one `Object.defineProperty`
  accessor. On a class wide enough to matter that placeholder is not overhead around the cost, it
  **is** the cost. Measured on Node 24.19 with 2 000 doubles held at once and nothing touched:
  **101 584 B → 11 813 B on a 400-method class**, 25 597 B → 4 135 B at 100, 5 629 B → 2 219 B at 20
  — 253 B per method against 25 B. Creation follows, because there is nothing to define: creating a
  double and calling two of its methods five times each is **5.67× faster at 400 methods**, 1.78× at
  100, 1.35× at 20. Under `isolate: false`, where every double a file made is alive at once, this is
  the difference between a job that finishes and a job that is killed — the shapes it exists for are
  generated API clients (orval, `ng-openapi-gen`) and ngrx facades.

  **Opt-in, and it stays opt-in.** A `Proxy` cannot remove itself: once a method has materialised the
  accessor path leaves a plain data property behind and every later read is free (0.33 ns — the JIT
  deletes it), while the proxy still goes through a trap, **+30 ns per read and +43 ns per call for
  the life of the double**. At five methods it loses on memory too (+102 B) and on time (0.80×).
  Both tables cross over around twenty methods, so the default does not move.

  It is not a different double: `Object.keys`, spread, `JSON.stringify`, `in`, `hasOwnProperty`,
  `Object.getOwnPropertyDescriptor`, `delete`, `Object.freeze`, key order, `returns`, `overrides` and
  `fillMissing` all behave exactly as on the accessor path, and the suite asserts the two against
  each other rather than against hand-written expectations. One decision worth recording: reading a
  descriptor deliberately does **not** materialise. `Object.keys`, a spread and `resetAutoSpy` each
  read a descriptor per key, so materialising there would build the whole class on the first teardown
  and hand back exactly the memory the mode exists to save — the trap reports the accessor descriptor
  the placeholder path would have installed instead.

  **What it costs, measured against the published 3.15.1.** The module adds **+0.38 to +0.40 kB
  min+gzip to every entry that carries `createSpyFromClass`** — `.` 15.14 → 15.53 kB, `./angular`
  16.45 → 16.84 kB, `./nestjs` 7.71 → 8.09 kB (+4.8 %, the largest percentage only because that
  entry is the smallest one carrying the core), `./jasmine` 9.48 → 9.86 kB (+4.0 %). The seven
  entries that do not carry the core — `/rxjs`, `/console`, `/jasmine-compat`, `/observer-spy`,
  `/setup`, `/zone`, `/eslint-plugin` — are byte-identical, which is what confirms the delta is this
  one module and nothing else. 390 B of shipped code against 89 771 B retained per double at width
  400 is not a trade that needs arguing. Nothing new is imported: the module reaches only
  `./function-spy` and a type.

  Creation on the **default** path is unchanged. The cross-process harness reported +5.6 %, +12.5 %
  and +7.3 % on three runs while its own baseline moved 19.98 → 23.93 µs, so the noise floor there is
  several times the effect; measured properly — both `dist` builds loaded into one process and the
  blocks interleaved, median of 21 — head is **2.4 % to 3.6 % faster**, stable in sign across four
  runs. Heap per spy and per spied method are byte-identical on the default path (25.73 kB and
  2.78 kB, unchanged), which is the expected result: the new branch is two string comparisons per
  double, not per method.

- **`doctor` check `coverage-include-recompiles-globs` — the coverage scope that costs more than the
  coverage.** `@vitest/coverage-v8` memoises the *verdict* of `isIncluded`, keyed by filename, and
  never the compiled matcher, so `picomatch` recompiles the whole pattern array once per file.
  Profiled on one shard of a 1 725-file Angular suite with 124 include globs plus 304 negations:
  `Generate coverage` 224.2 s, of which **114.1 s is the final `coverageMap.filter`** — a loop whose
  entire body is one `isIncluded` call — against **0.35 s** for the pass over untested files that a
  narrowed scope usually gets blamed for. The check is `info`: nothing is broken and the report is
  correct, it is just paid for once per file per pattern.

  The fix ships as a recipe rather than as surface, because it is a coverage provider and has nothing
  to do with spies: `coverage.provider: 'custom'` plus a `customProviderModule` that re-exports
  `@vitest/coverage-v8` and overwrites `isIncluded` in `getProvider()` with one that compiles the
  list once. On the same real shard the Vitest phase drops **229.59 s → 22.88 s**, 432/432 files both
  ways, cobertura 8.0 MB both ways, and the report does not move (`Statements 41.77 %`, 27 292/65 325
  before and 27 289/65 325 after). Documented on the Angular page, together with the trap that makes
  a correct wrapper measure as zero — delegating the `allowExternal: false` case back to the original
  method, which `@angular/build:unit-test` turns on, so every call takes the slow path and the run
  comes out at 227.6 s against a 229.6 s baseline. The same section records the other reason to
  narrow a scope: cobertura at 10.78 MB against GitLab's 10 MB parse limit, over which the report is
  dropped silently — green job, percentages in the log, no line highlighting in the merge request.

- **`failWith(error)` on the sync bundle — the outcome the container could not carry.** Vitest 4.1
  added `mockThrow` / `mockThrowOnce`; Bun 1.4 and `node:test` have no equivalent (checked, not
  assumed), so a suite that runs on all three still wrote `mockImplementation(() => { throw e })` by
  hand. More to the point, **no** runtime can make one `calledWith` chain throw while its siblings
  answer normally — `mockImplementation` replaces the whole dispatch, which is the opposite of
  configuring one set of arguments. `cart.checkout.failWith(err)` throws on every call;
  `cart.checkout.calledWith(BAD_ID).failWith(err)` throws only for those arguments. It supersedes a
  `resolveWith` / `nextWith` / per-call batch configured before it and is superseded by one
  configured after, so what a call does never depends on the order the spec was written in.
  **Not** named `throwWith`: that is the observable helper that errors the stream, every spy carries
  every bundle at runtime (only the types tell them apart), and one name for both means whichever is
  attached last silently wins — which is exactly what happened the first time this was written that
  way.

- **`extendWithAutoSpies(test, spec)` (`/angular`) — the `TestBed` half of a spec as Vitest
  fixtures.** Replaces the `let cart: Spy<CartService>` + `beforeEach(configureTestingModule …)`
  block with one statement whose types are inferred, and a test that never destructures a fixture
  never builds it. Entries are a class, `[Class, config]`, or an `InjectionToken`. It takes the whole
  map at once rather than composing as a chain of `.extend`s, and that is a `TestBed` constraint
  rather than a typing one: fixtures resolve independently, so the first one would configure *and*
  inject — instantiating the module — and the second would then hit Angular's "Cannot configure the
  test module when the test module has already been instantiated". A `beforeEach` that configures
  further still composes; one that *injects* cannot. Needs Vitest 4.1 for the builder form of
  `test.extend`, and says so: on an older runner it throws `needs Vitest 4.1 or newer` before doing
  anything, because the object-form `extend` handed a string does not fail — it registers fixtures
  named `"0"`, `"1"`, … and every test then dies on `undefined` with no mention of why. Vitest exports
  no version, so the check reads the arity of `extend` (one parameter through 4.0, three from 4.1).

- **`onStrayTimers` on `setupAutoSpy`, and a warning when `detectAsyncLeaks` is on.** Running
  `setupAutoSpy({ strayTimers: true })` under Vitest 4.1's `--detect-async-leaks` reported **no
  leaks at all**: the sweep cancels in `afterAll`, Vitest collects afterwards, and a cancelled timer
  is no longer referenced — so a suite that leaks timers was handed a clean bill of health, which is
  worse than either feature alone. Cancelling is still right (a callback firing during a later file
  is the more expensive failure), so the sweep now says what it took away. `onStrayTimers` takes the
  count instead, which also makes `expect(cancelled).toBe(0)` a one-liner. The warning goes to
  stderr, not `console.warn`: the sweep runs after the file's last test, and Vitest attributes
  intercepted console output to a task — with no task left, the line is dropped.

- **ESLint `no-bare-called-with`** (in `recommended`, `error`). `spy.method.calledWith(1);` as a
  statement of its own configures a stub that answers `undefined` and asserts nothing, so the test
  passes whether or not the call ever happened. Vitest 4.1 turned this from a theoretical trap into a
  likely one by adding chai-style `expect(fn).to.have.been.calledWith(x)` for suites arriving from
  sinon — the same word, the opposite meaning. Chains rooted at `expect(...)` are left alone.
  `mustBeCalledWith` gets its own message: on its own it rejects *every* call, the matching one
  included, since nothing was configured for it.

### Fixed

- **A stray-timer leak was framed inside `node_modules/vitest-auto-spy`.** `trackStrayTimers()`
  wraps the global schedulers, so the stack Vitest 4.1's `detectAsyncLeaks` captures at resource
  creation ran through this package — the reported file stayed right, but the code frame the
  reporter prints, and the line a reader or an agent opens, was `stray-timers.ts` instead of the
  `setTimeout` the author wrote. The wrappers now go through `vi.defineHelper`, which drops those
  frames; the frame is the spec line again. No-op on Bun, `node:test` and Vitest below 4.1, where the
  probe degrades to identity.

- **`subscribeSpyTo` / `ObserverSpy` / `SubscriberSpy` (`/observer-spy`) — the other half of a
  jasmine-era suite.** `@hirez_io/observer-spy` sits beside `jasmine-auto-spies` in almost every suite that has
  one, is by the same author, and is the larger of the two by downloads; it was last published in
  2022. Without a bridge, moving means rewriting every stream assertion at the same time as
  everything else. Four departures from upstream, each closing a defect rather than adding a feature:
  `getValues()` returns a **copy** (upstream hands back its live internal array, so sorting what you
  read corrupts the spy you are still reading) and is typed `T[]` rather than `any[]` (upstream's own
  issue #69, which turns every downstream inference into `any`); `getFirstValue()` / `getValueAt(i)`
  **throw** where upstream types them `T` and answers `undefined`; and an unexpected error surfaces
  at the value reader that asked, naming it, instead of being rethrown from the observer — under
  rxjs 7 that rethrow goes through `reportUnhandledError`, so it never reaches the subscribing line
  and lands as an unattributed asynchronous failure. A `SubscriberSpy` is also disposable, so `using`
  scopes the subscription to its block and there is no `autoUnsubscribe()` setup file to remember.
  It stays a bridge: `subscribeSpyTo` is synchronous inspection, so a stream that never emits gives
  an empty spy and a green test, while `expectEmission` / `expectEmissions` fail on silence.

- **`codemod --from jasmine` — thirteen transforms that take a suite off the compatibility layer.**
  `--from` accepts `jest-auto-spies`, `jasmine-auto-spies` (alias `jasmine`) and `auto`, the default,
  which reads each file and applies the set that file needs. The jasmine set drops `.and.` from the
  auto-spies helpers, maps jasmine's own strategies to their `mock*` twins
  (`returnValue` → `mockReturnValue`, `callFake` → `mockImplementation`, `returnValues` → a
  `mockReturnValueOnce` chain, `withArgs(…)` → `calledWith(…)`), and rewrites the jasmine globals —
  `createSpy`, `createSpyObj`, the asymmetric matchers, `clock()`, `addMatchers`, `fail`,
  `withContext`, `toBeTrue`, `toHaveSize`, `toHaveBeenCalledOnceWith`, `jasmine.Spy` / `SpyObj`.
  The one it treats as dangerous rather than mechanical is **`spyOn`**: jasmine's stubs the method,
  Vitest's calls through, so a rename silently inverts every unstubbed spy in the suite and the test
  only fails if the real implementation happens to do something observable. It emits
  `.mockImplementation(() => undefined)` unless a strategy is already chained. A bare `spyOn(` is
  deliberately **not** an auto-detection marker for the same reason — the one construct both dialects
  spell identically with opposite defaults has to be asked for out loud. Anything it cannot rewrite
  safely is reported, never silently changed: `callThrough`, `DEFAULT_TIMEOUT_INTERVAL` and seven
  other members with no runtime twin come back as findings with the config-level answer.

- **`doctor` recognises a jasmine-era repository** — `jasmine-auto-spies`, `@hirez_io/observer-spy`,
  `jasmine-core`, `@types/jasmine`, `karma*`, a `karma.conf.js`, or `"types": ["jasmine"]` — and
  prints the two steps in order: land the suite green on `vitest-auto-spy/jasmine`, then run the
  codemod and drop the import.

- **Four ESLint rules for a suite mid-migration, and `no-done-callback` now catches `done.fail(…)`.**
  `jasmine-namespace-without-entry` (warn) reports `.and` / `.calls` / `.withArgs` used on a spy this
  library built in a file that installs nothing — the runtime failure is
  `Cannot read properties of undefined (reading 'returnValue')`, which names neither the spy nor the
  missing import. `no-jasmine-globals` reports `jasmine.*`, a bare `spyOn` / `spyOnProperty` /
  `spyOnAllFunctions` / `fail` / `pending`, and `.withContext(` — that last one is the quiet one:
  Vitest's chai layer ships an `@internal` `withContext` that walks a string's character indices as
  though they were flags and hands the assertion back, so a `.withContext('why')` left in a migrated
  spec keeps compiling, keeps passing, and has silently dropped its message.
  `no-save-arguments-by-value` reports jasmine's defensive argument copy, which no Vitest-family
  runner has — a suite that relied on it starts asserting on post-mutation state with nothing to see.
  `prefer-native-spy-api` ships **off**: it rewrites the shim to the native spelling, autofixing only
  where the receiver provably came from a library factory and offering a suggestion elsewhere, and it
  reports working code, so it is the rule for the last mile rather than the first.

- **`vitest-auto-spy/jasmine` — a suite arriving from `jasmine-auto-spies` runs before it is
  rewritten.** The two libraries are siblings over the same `@hirez_io/auto-spies-core`, so every
  configuration key already matches (`methodsToSpyOn`, `observablePropsToSpyOn`, `gettersToSpyOn`,
  `settersToSpyOn`) and so does every helper name. Exactly one thing differs, and it is on every
  async line of every spec: upstream installs the helpers on `functionSpy.and`, because that is where
  jasmine's own strategies live, so `spy.load.and.nextWith(v)` is a `TypeError` here. This entry
  installs `.and`, `.calls` and `.withArgs` on every spy built afterwards, plus `createSpyObj` and an
  importable `jasmine` namespace (`objectContaining`, `any`, `clock()`, and the eight asymmetric
  matchers Vitest has no twin for — `truthy`, `falsy`, `empty`, `notEmpty`, `is`, `mapContaining`,
  `setContaining`, `arrayWithExactContents`). It is a bridge, not a destination: land the suite green,
  then run the codemod and drop the import. Two differences from upstream are deliberate.
  `.and.callThrough()` restores *this library's* dispatch, so `calledWith` decides again — upstream
  has no original to call through to and silently yields `undefined`. And `Spy<T>` here does not open
  with `/// <reference types="jasmine" />`, so importing it does not require `@types/jasmine` in a
  project that has no other use for it. The namespaces are written against the mock adapter rather
  than against Vitest, so `enableJasmineCompat()` from `vitest-auto-spy/jasmine-compat` or `…/node` gives a Bun
  or `node:test` suite the same surface without pulling Vitest into the process — proven by
  `src/bun-tests/jasmine.bun.test.ts` rather than asserted. Nothing is installed on `globalThis`, and
  a project that never imports the entry pays one `undefined` check per spy and ships none of the
  code.

- **`createFixture<T>(defaults, overrides?)` and `createFixtureFactory<T>(defaults)` — somewhere to
  put a model, so it is written out and checked once.** `createMock` answers "this spec reads two
  fields of a big shape"; it has nothing to say about the more expensive habit, which is a content
  model with seventeen required fields copied into every spec that needs one. Measured on a single
  migration shard, those copies alone produced **28 `TS1117`** diagnostics — a duplicate key in a
  literal, where the runtime keeps the *second* one, so an automated "drop one" fix silently changes
  values — plus half of that shard's `TS2741`. The `defaults` argument is a **complete** `T` and that
  is the point rather than a chore: a field the model dropped six months ago fails in one place
  instead of in eight copies nobody re-checks, which is the diagnostic `Partial<T>` and `as T` both
  delete. Overrides are deep-partial-checked like `createMock`'s and merge leaf by leaf; an
  overridden array replaces the default one outright, because no merge rule over arrays is right
  often enough to guess at. Every call hands back a fresh object and the defaults are copied when the
  factory is built — a fixture shared by reference is the most common way one test's mutation decides
  another's outcome, and under `isolate: false` that sharing reaches across files. The copy is deep
  through plain objects and arrays and stops there: a `Date`, a `Map`, a DOM node or a class instance
  travels by reference, because rebuilding one would strip its prototype, accessors included. For
  defaults that *are* a model instance with getters, `withOverrides()` snapshots them first.

- **`assertComponentDefIntact(...components)` (`/angular`) — the hole a half-loaded barrel leaves in
  a component's own definition.** Providers and the compiled scope are baked into `ɵcmp` when the
  component's module executes, not read at `createComponent` time, so a bundler that splits a barrel
  into a chunk which has not run yet builds the definition with `undefined` in `providers`,
  `viewProviders` or `dependencies`. Angular finds out much later and from inside itself —
  `TypeError: Cannot read properties of undefined (reading 'provide')` at `resolveProvider
  render3/di_setup.ts:95` — with a stack naming neither the barrel, nor the symbol, nor the
  component; and the spec that breaks is one nobody touched, because chunk boundaries move with file
  *contents*. Both obvious cures fail for the same reason: an `await import()` at the top of
  `beforeEach` is already too late, and a static import in the spec header does not fix the order
  this bundler emits. The check walks the three lists — nested arrays and the thunk Angular emits for
  a forward reference included — and names the list and the index. The same call answers the related
  `Cannot read properties of undefined (reading 'ɵcmp')` from `imports: [Cmp]`, where the class
  reference itself never arrived, and a directive's `ɵdir` is read the same way. It does not fix the
  build, which is a bundler configuration question; it replaces a half-hour investigation with one
  line and points it away from the spec.

- **`doctor` reports two coverage settings that configure nothing.** Both are the same defect in two
  shapes: a coverage key written where the party that assembles the coverage options never looks at
  it. Nothing fails either way — the run is green and a report is produced, it is simply not the
  report the setting describes, and no warning says so. `coverage-all-removed` flags `coverage.all`
  on Vitest 4 or newer, where the key was removed rather than renamed, so the report quietly covers
  only what the run imported. `coverage-include-misses-bundle` flags a source-only
  `coverage.include` in the runner config of an `@angular/build:unit-test` target: coverage is
  matched twice there, first against the executed bundle chunks and only then against the remapped
  sources, so a list of `.ts` globs loses every counter on the first pass. The reader is lexical,
  like every other check in this CLI — the cost of that is a missed finding, never a wrong one.

- **ESLint: `no-unregistered-inject-spy` (`warn`), the fourteenth rule.** `injectSpy(X)` for a token
  nothing in the file registered as an auto-spy hands back whatever Angular DI already had — the real
  service, or an object an imported testing module put there — and the compiler says nothing, because
  `injectSpy` is declared to return a `Spy<T>`: the helpers exist for `tsc` and are absent at run
  time, so the first `.mockReturnValue(…)` or `.calledWith(…)` throws on a real method. The library
  already warns about this at run time, and that is the reason for the rule rather than an argument
  against it — a warning on stderr does not fail the run, scrolls past in a suite of a thousand
  files, and arrives only for the tests that executed the line; in one consumer monorepo dozens of
  spec files print it on every CI run and it has never been acted on. The check needs no types, only
  the file's own registrations, so **it is quiet unless it can read all of them**: at least one
  `provideAutoSpy` has to be present, and a spread or an unknown provider factory in any `providers`
  array, `createWithAutoSpies`, `renderShallow` or `TestBed.overrideProvider` silences the file — a
  false positive here costs more than the warning it replaces. A token given a plain
  `{ provide: X, useValue: … }` is recorded as provided and left to `prefer-provide-auto-spy`, since
  two rules firing on one line only teach people to disable both. Tokens are compared as source text,
  the way `no-overridden-provider` already compares them; no fix and no suggestion, because the
  repair is either a provider the file does not have or a `TestBed.inject(X)` that says the real
  implementation was the point.

### Fixed

- **The codemod refused to place 23 of its own exports, and said the wrong thing about why.**
  `provideAutoSpy` — the second-most-common import in a `jest-auto-spies` or `jasmine-auto-spies`
  spec — came back as `No entry point of the installed vitest-auto-spy exports provideAutoSpy`, which
  is false: five of them do. The resolver collapsed "the table has no such name" and "the table has it
  under several entries and none is the root" into one `undefined`, and the caller printed the first
  message for both. It affected every multi-entry name with no root export — `injectSpy`,
  `renderShallow`, `createWithAutoSpies`, `stable`, `trackInjections` and eighteen more — in any
  repository whose detected entry was not among the candidates, so the migrated file kept importing
  the legacy package and then failed the residue check for doing so. Resolution now reads the file:
  an entry it already imports from, or the framework its own code names (`TestBed`,
  `Test.createTestingModule`, `shallowMount`), decides it silently; with nothing to go on it places
  the common case and reports `ambiguous-entry-point` listing the alternatives. The runtime outranks
  the guess — in a Bun repository `injectSpy` lands on `/bun-angular`, since `/angular` there would
  register the Vitest adapter and every spy would fail at run time.

- **A write-only setter was spied as a method, and the method spy overwrote its own setter spy.**
  `set nickname(value: string)` declared with no getter beside it has an `undefined` `get` on its
  prototype descriptor, and method discovery asked only about `get` — so the name was counted as a
  method, and the function spy, assigned after `createAccessorsSpies` had installed the spied
  accessor, replaced it. `settersToSpyOn: ['nickname']` therefore produced an
  `accessorSpies.setters.nickname` that recorded nothing, `service.nickname = 'x'` overwrote the spy
  with a string rather than being observed, and nothing in the failure named either cause.
  Discovery now excludes **both** halves of an accessor: a name is a method when its descriptor
  carries a value. (`jasmine-auto-spies` has the identical defect, from the identical one-sided
  filter — a suite migrating with `settersToSpyOn` arrives here already broken and lands fixed.)

- **A `calledWith` config holding an asymmetric matcher could not be overridden ([#6](https://github.com/ASDAlexey/vitest-auto-spy/issues/6)).**
  `spy.load.calledWith(12, expect.anything()).mockReturnValue('a')` followed by the same line
  returning `'b'` kept answering `'a'`. Exact argument lists are keyed in a map, where the second
  registration simply overwrites the first; a config containing a matcher cannot be a static key, so
  it lives in a list that lookup scans front to back — and `expect.anything()` builds a fresh
  instance per call, so the second config was appended *behind* one that still matched every call it
  was meant to take over. It never answered, and a `beforeEach` reconfiguring the same spy grew the
  list once per test. Re-registering an equivalent argument list now replaces the config in place,
  which also keeps the registration order that decides between two *overlapping* configs — a narrow
  `expect.any(Number)` written before a wide `expect.anything()` still wins. Two matchers count as
  equivalent when they accept the same values: same matcher class, same own state (`sample`,
  `inverse`, `precision`), both carrying the runner's `Symbol.for('jest.asymmetricMatcher')` brand.
  A hand-rolled `{ asymmetricMatch }` object carries no brand and its verdict is a closure that no
  serialization can compare, so those are still compared by reference and only the same instance
  overrides. Affects every helper on the chain — `mockReturnValue`, `resolveWith`, `nextWith`,
  `nextOneTimeWith`, the per-call variants — and `mustBeCalledWith` alike.

- **A `RegExp` argument keyed as `{}`.** A regular expression has no own enumerable entries, so the
  argument serializer rendered every one of them identically: `calledWith(/a/)` answered a call made
  with `/b/`, and a `mustBeCalledWith` mismatch printed `{}` on both sides. It now renders as its
  literal (`/ab+/giu`). This is also what tells `expect.stringMatching('a')` apart from
  `expect.stringContaining('a')` when deciding whether a re-registration is an override.

- **`using` on Node 22: the package installs the missing `Symbol.dispose` itself.** Node 22 ships V8
  12.4, which has no explicit resource management, so Node supplies `Symbol.dispose` in JavaScript —
  as `Symbol.for('nodejs.dispose')`, and **onto its main realm only**. Vitest's `jsdom` /
  `happy-dom` environments put the intrinsics of a bare `vm` context on `globalThis`, and that realm
  has no such patch: `Symbol.dispose` is `undefined`, `using spy = createSpyFromClass(X)` throws
  `TypeError: Symbol.dispose is not defined.` out of `tslib.__addDisposableResource` before anything
  looks at the double, and `spy[Symbol.dispose]` degrades into a property literally named
  `"undefined"`. Node 24 has the symbol natively in every realm, which is why the same suite passed
  there and failed one LTS down — including this repository's own, on the Node 22 leg of CI.
  Importing the package now defines the symbol where it is missing, using that same registry key so
  it is identical to the one Node patches in (`Symbol.for` is shared by every realm of the process),
  non-enumerable and `configurable`; a realm that already has `Symbol.dispose` is left untouched.
  Library code compares against that resolved key rather than reading `Symbol.dispose` at each site.

- **A spied method rejects the arguments the real one rejects.** The mock surface on every method
  of a `Spy<T>` was intersected in as `Mock`, which is `Mock<Procedure>` — and `Procedure` is
  `(...args: any[]) => any`. An intersection accepts a call matching *either* member, so on a double
  of `read(key: string)` all of `read(1)`, `read('ok', 'extra')` and `read()` compiled, while none of
  them compiles on the real instance: a spec could call the double the way production code never
  could and stay green. The surface is now `MockInstance` — the same helpers without the call and
  construct signatures — so the only call signature left is the method's own. Nothing about
  *configuring* a double changed (`mockReturnValue` / `mockImplementation` stay as lenient as they
  were, because `MockInstance` defaults to `Procedure` too). Side effect worth knowing:
  `expectTypeOf(spy.method).parameters` and `.returns` now resolve instead of collapsing to `never`.
  **This tightens type checking on existing suites**: a call that passed the wrong arguments used to
  compile and now does not. This repository's own suite contained exactly one such call.
- **`nextWithValues` no longer drops a falsy value.** The entries were mapped with
  `isNextValueConfig(config) && config.value` — a truthiness test on top of a guard that had already
  proved the key was present — so `{ value: false }`, `{ value: 0 }`, `{ value: '' }`, `{ value: null }`
  and a falsy `{ errorValue }` emitted **nothing at all**. An ordinary boolean or counter stream
  therefore stayed silent, and the symptom arrived elsewhere: a timed-out `expectEmission`, or a
  component still holding its initial state under a green assertion on the default.
- **`createWithAutoSpies(...).spies.get(token)` refuses a token the instance never asked for.** The
  auto-spy injector answers *anything*, so stubbing the wrong token — a base class instead of the
  implementation, a service the class stopped injecting — used to succeed and configure an object
  the instance has never seen; the assertion then failed on the real collaborator several frames in,
  or passed while testing nothing. The call now throws, naming the token and listing the ones that
  were auto-spied.
- **`assertMocked(ns, { exports: [] })` is an error rather than a pass.** An empty list took the
  named-exports branch, found nothing to check and returned — so the one call in the file whose job
  is to prove `vi.mock` applied proved nothing. `Object.keys(stubs)` and a filtered constant are the
  two ways to get there by accident.
- **A `vi.resetAllMocks()` in one file no longer kills a shared double in another.** Registered
  means reachable, and `vi.resetAllMocks()` walks the same `@vitest/spy` set as
  `vi.clearAllMocks()`, calling `mockReset()` on everything in it — and `mockReset` reinstalls an
  implementation only when it was passed to `vi.fn(implementation)`; behaviour chained on with
  `.mockReturnValue(…)` or `.mockReturnThis()` is simply gone. Under `isolate: false` the bill
  arrives in a *different* file later in the same worker: it dies inside application code on a
  double it never touched (`TypeError: Cannot read properties of undefined (reading '…')`), the
  failure moves with the file order, and it never reproduces on the file that caused it.
  `vi.restoreAllMocks()` does not do this — in Vitest 4 it walks `MOCK_RESTORE`, which only
  `vi.spyOn` writes to — so a probe built around it comes back green and sends the search the wrong
  way. The implementation each long-lived mock carried when it was first classified is now
  remembered and put back before a test that has lost it, and only when it has gone missing: a mock
  a spec deliberately re-implements is left as the spec left it, and one that never carried an
  implementation is never touched. `trackMockRegistry()` installs the `beforeEach` (Vitest applies
  `restoreMocks` / `mockReset` / `clearMocks` before `beforeEach` hooks, so the repair lands after
  them); **`restoreLongLivedImplementations()`** is exported for a suite that wants the repair at
  another moment, and returns how many it put back.
- **`copyWindowGlobals` names a forced global the host refused.** The five forced keys are the ones
  the DOM is useless without, and a refusal used to be swallowed whole — the run then failed in the
  first spec that touched `document`, as `document is not defined`, naming neither the helper nor
  the property that refused. The warning now lists each refused key with the error underneath, and
  still leaves the host value in place; a refused key that is not one of the five stays quiet, as
  the documented outcome.

### Documentation

- **An "Error → cure" table in the README, keyed by what the compiler prints.** `asSpy` and
  `asInstance` were unfindable from the messages that call for them: no `TS2739` text contains either
  name, so neither a person nor an agent grepping the error reaches the helper. Six rows, one per
  shape the confusion takes, plus the two facts that cost the most time when they are missing — that
  the last row is word for word the second one (one message serving two different mistakes, told
  apart only by the line it lands on), and that the error count does not fall monotonically, because
  TypeScript stops checking a call at the first bad argument and stops excess-property checking at
  the first unknown key. One file counted 40 → 1 → 1 → 1 → 0.

### Internal

- **The two `prefer-*` provider rules read hand-rolled doubles from one module.** `rules.ts` had
  grown past the 500-line ceiling its own lint config sets, and the part that pushed it over was a
  reading shared by `prefer-provide-auto-spy` and `prefer-create-spy-from-class`: how many `vi.fn()`s
  a subtree carries, whether the object was written in place or parked in a `const` above the
  TestBed, and whether it sits somewhere the answer must be "leave it alone". That now lives in
  `eslint/hand-rolled-doubles.ts`, which is also what stops the two rules from drifting into
  disagreeing about the same literal. No rule behaviour changed.

### Fixed

- **The README and `performance.md` quoted different `renderShallow` numbers and neither said so.**
  The README's feature bullet advertised a flat **1.7×** — an aggregate over three converted specs
  of a private Angular 22 suite, one of which is a **0.8×** regression — while
  `docs-site/core/performance.md` carried a per-render table running from **1.2×** (no children) to
  **16.2×** (400 child instances) that appeared nowhere a prospective user looks. Both figures were
  correct and they answer different questions: the table isolates one render, the README row is a
  whole spec file's wall clock, which also pays for imports, the `TestBed` module and the
  assertions. Neither page acknowledged the other, so they read as a contradiction. Both now carry
  both numbers and explain the gap — the per-render ratio is the upper bound on what a file can
  gain, and a leaf component with no subtree to remove loses. The landing card, the README feature
  bullet and the comparison page now quote the range rather than a single headline. The
  measurements themselves are unchanged and re-dated in place (per-render 2026-08-26,
  `keepTemplate: true` 2026-08-30, the suite conversion as previously published); nothing was
  re-run. `performance.md` also now says the Angular figures are not part of `npm run bench`, which
  deliberately covers only the plain core.

## [3.9.0] - 2026-08-30

### Added

- **`setupAutoSpy({ frozenClockHint })` — a timeout under fake timers now says the clock is why.**
  A frozen clock turns waiting into waiting forever, and the runner's advice ("pass a timeout value
  as the last argument") is the one repair that cannot work: the callback is not late, it is never
  scheduled to run. Under `globalFakeTimers` nothing in the spec even says the clock is fake, so the
  timeout arrives in a file that never mentions a timer. The hint appends `vi.isFakeTimers()` and
  `vi.getTimerCount()` — facts, not a guess — to both `Test timed out in Nms.` and
  `Hook timed out in Nms.`, and names the case that reaches this with no timer in sight:
  `setImmediate` is faked too, and Express ends a request matching no route through `finalhandler`
  on `setImmediate`, so the 404 is never written and a routing mistake is reported as a slow test.
  On by default; silent while the clock is real, and silent when its queue is empty.

- **`setupAutoSpy({ hookTimeoutHint })` — a `beforeEach` that ran out of `hookTimeout` now says why.**
  Jest resolves one `testTimeout` for a hook and for a test body alike (`hook.timeout || getState().testTimeout`);
  Vitest resolves `hookTimeout` separately and defaults it to 10 000 ms, so a suite that carried its
  preset's `testTimeout: 30000` into the runner config and stopped there gives hooks a third of the
  budget its tests get. The failure lands nowhere near the cause: Vitest attributes a `beforeEach`
  timeout to the **test**, with the test's duration pinned at the limit, so the log reads
  `× should create 10045ms` — a slow test whose body never ran. On by default, because it only ever
  appends a sentence to a test that has already failed, and silent unless the two budgets actually
  differ or the hook named its own timeout (`beforeEach(fn, 300)`), which the config is not to blame
  for. `hookTimeoutHint: false` turns it off.

- **`using spy = createSpyFromClass(X)` — every double carries `[Symbol.dispose]()`.** It runs
  `resetAutoSpy(this)`, so the `afterEach` that existed only to reset one spy can go: recorded
  calls, `calledWith` / `mustBeCalledWith` chains, `resolveWith` / `nextWith` values and a bare
  `mockReturnValue` all go with the block. `createAutoMock` proxies and **every `mockDeep` node**
  carry it too, so `using api = mockDeep<Api>()` resets the whole tree, children included. The key
  is **non-enumerable** — `{ ...spy }` copies enumerable own symbol properties, so an enumerable
  dispose method would follow the double into every snapshot — and has a stable identity across
  reads, which a `Disposable` check and a `DisposableStack` both assume. There is deliberately **no
  `[Symbol.asyncDispose]`**: `resetAutoSpy` is synchronous, and `await using` already falls back to
  `@@dispose`. `Symbol.dispose` exists on every supported runtime, so there is no feature detection;
  the `using` _declaration_ is your toolchain's question — esbuild and `tsc` both downlevel it. A
  standalone `createFunctionSpy` is **not** covered: it is a host-runner mock, and Vitest puts its
  own `[Symbol.dispose]` on those, which restores the original implementation instead.

- **`strict: true` / `onUnstubbedCall` — fail on a method nobody configured, naming the call.** An
  unconfigured method answers `undefined`, which is a legal value, so the failure surfaces frames
  later inside production code as `Cannot read properties of undefined`. Strict mode makes the
  omission say so on the line that called it — `Nothing configured Cart.checkout, and strict mode is
  on. / Called as: Cart.checkout(1,'now')`, with the arguments printed because on a wide service
  _which_ call is half the diagnosis. Available on `createSpyFromClass`, `createAutoMock`,
  `provideAutoSpy`, and suite-wide through `setupAutoSpy({ strict })` (armed only when the option is
  passed, released in the `afterAll` of the file that armed it, so a shared worker cannot fail a
  spec that never opted in). `onUnstubbedCall` is the general form — whatever it returns becomes the
  call's return value, which covers "record, don't fail" and a blanket fallback value. Precedence,
  most specific first and stopping at the first one set: the double's `onUnstubbedCall`, the global
  `onUnstubbedCall`, the double's `strict` (**including an explicit `strict: false`**, the only way
  to exempt one collaborator from a suite-wide default), the global `strict`. It is not
  argument-level strictness: a `calledWith` chain for _other_ arguments is a statement that the
  method is stubbed, and `mustBeCalledWith` is the tool that throws on an argument miss. It does not
  reach accessor spies, observable-property spies, `mockDeep` nodes, `console-spy`,
  `mockResourceProp`'s `reload` or a standalone `createFunctionSpy`; `fillMissing` members **are**
  covered, since a member the prototype never named is by definition one nobody configured.
  `mockReturnValue` / `mockImplementation` / the `returns:` option replace the library's dispatch
  rather than registering configuration, so they never reach the guard at all — with one visible
  edge, `mockReturnValueOnce`, whose queue empties back onto the library dispatch and is then
  reported as unstubbed. Full page: `core/strict-mode`.

- **`npx vitest-auto-spy codemod` — migrate a suite off `jest-auto-spies` and Jest.** Seven
  transforms: `auto-spies-import` splits an
  `import { createSpyFromClass, provideAutoSpy, Spy } from 'jest-auto-spies'` across the entry
  points that actually export each name, from a table generated from the **installed** package's own
  export map; `inject-cast` rewrites `TestBed.inject(X) as Spy<X>` into
  `asSpy<X>(TestBed.inject(X))`, carrying the type arguments across rather than leaving them to
  inference; `jest-types` transposes `jest.Mock<R, [A]>` into the single call signature Vitest takes
  (a plain rename compiles into the reverse meaning and nothing fails until a call site disagrees);
  `jest-namespace` renames the `jest.*` members that have a `vi` twin; `jest-globals-import`,
  `jasmine-aliases` (`xit` / `fdescribe` → `it.skip` / `describe.only`) and
  `mock-implementation-arity` finish the mechanical half. **Dry-run by default** — the first thing a
  repository sees is a diff it can reject — with `--write` to apply, `--only` / `--skip` to select,
  and `--list` to print the transforms and the generated entry-point table. A member with no `vi`
  twin (`requireMock`, `replaceProperty`, `createMockFromModule`, `setTimeout`, …) is **left alone
  and reported with what to do instead**, and so is a member in neither list, because an unknown
  member is exactly where guessing produces a rewrite that still compiles and means something else.
  `--verify` transforms nothing and matches the files against the patterns the codemod removes,
  exiting 1 on anything left — the check that also works on a file somebody edited by hand.

- **`enableAngularDiagnostics()` on `/angular` — four silent Angular-testing failures turned into
  loud ones.** `ngModuleScopes` fails on a testing module importing an NgModule that contributes
  nothing at runtime; `deadSchemas` on `NO_ERRORS_SCHEMA` sitting next to a standalone component,
  where it can never apply; `unspiedProviders` raises `injectSpy`'s existing `console.warn` about a
  plain instance to a thrown failure at the `injectSpy` line; `pendingRequests` fails a test that
  ends with unflushed `HttpTestingController` requests, naming each method and URL. Every member
  defaults to `true` and takes `false` to opt out; a second call replaces the previous selection
  rather than adding to it, and `disableAngularDiagnostics()` turns the group off while leaving the
  `TestBed` timing instrumentation alone. `assertNoPendingRequests()` is the same HTTP check
  exported for mid-test use. **`@angular/common/http/testing` is never imported** — the token is read
  out of the caller's own `provideHttpClientTesting()` / `HttpClientTestingModule` configuration, so
  a project that configures neither is silently inert. Call it _after_
  `initTestEnvironment(...)`: Vitest runs `afterEach` in reverse registration order, and the check
  has to run before the TestBed teardown it inspects.

- **`trackInjections(tokens, options?)`, exported from both `/angular` and `/nestjs`.** Which
  collaborators an entry point actually asked for, recorded through DI provider factories instead of
  a module mock — a factory runs exactly when something injects its token, and DI is a seam the
  build cannot remove. Returns an `InjectionLog`: `providers` to spread into a testing module,
  `injectedTokens()` in the order the factories ran, `names()` for a readable `toEqual`,
  `wasInjected(token)`, `get<D>(token)` typed as `Spy<D>`, and `reset()` for the record only. Each
  token gets a class spy when it is a function and a `createAutoMock()` otherwise; `double` replaces
  that where a collaborator has to be a real object. Doubles are built **eagerly** so a spec can stub
  one before the entry point runs; the record fills in as DI constructs them, once per injector.
  `{ provide, useFactory }` is the same object in both frameworks, so it is one implementation rather
  than two that drift, and the core imports no framework at all.

- **ESLint: `no-import-time-spread` (`error`, suggestion), the thirteenth rule.** A module-scope
  spread of an imported binding — `export const platformEvents = [...BaseEvents]` — is safe under `tsc`
  and under a browser's ESM loader, and raises
  `Spread syntax requires ...iterable[Symbol.iterator] to be a function` while a spec _bundle_ loads,
  because a shared chunk can be evaluated while a binding it re-exports is still `undefined`. An AST
  pass found exactly seven sites in an 8 673-file workspace. A function body and an instance field
  are deliberately not reported — they run later than the module does — while a `static` field is,
  and the operand has to be the imported binding itself.

### Changed

- **`no-overridden-provider` classifies the pair, and every message names the surviving provider's
  line.** The first field data — 20 reports across an 8 673-file workspace — split in two. A
  **verbatim duplicate** (`provideAutoSpy(X)` twice in one array) cannot change what the test gets,
  so that one carries a **suggestion** to delete the dead copy — a suggestion and never `--fix`,
  because a run that deletes lines of a `providers` array unattended is not something to discover in
  a diff. The other half is the interesting one: the surviving provider is the **barer** of the two,
  so everything a configured `provideAutoSpy(X, { gettersToSpyOn: … })` set up is gone and the
  assertions below run against a poorer spy answering to the same name. That case carries **no
  edit** — which of the two to keep is the entire question — and says so instead.

- **`no-mocked-for-spy`'s `--fix` is narrowed to values that came from this library's factories.**
  The old fix rewrote the declaration to `Spy<T>` and left the object literal assigned beneath it,
  which the new type rejects: `eslint --fix` reported clean and the type gate failed afterwards —
  the worst shape an autofix has, because the rule's own check passes and nothing points back at it.
  A declaration is decidable; what the name is _assigned_ a few lines below is a separate question.
  The plain fix therefore survives only where the value came out of `createSpyFromClass`,
  `createAutoMock`, `createMock`, `mockDeep`, `injectSpy`, `asSpy` and friends, which return a
  `Spy<T>` already, plus annotations that belong to no variable (a parameter, a return type, an `as`
  expression). Everywhere else the identical edit is offered as a **suggestion**, to be accepted
  together with the repair at the creation site.

- **A `mustBeCalledWith` failure prints `Wanted:` next to `Actual:`.** The diagnosis is the
  comparison, not either half of it, the way `td.explain` and sinon report it. Every configured call
  is listed when there is more than one, matchers included, so a config that never matched is
  visible rather than inferred.

- **`Cannot redefine property` is re-thrown with the property, the target and the way out.** Where an
  accessor spy goes through this library — an `observablePropsToSpyOn` or getter/setter spy on an
  auto-spy — the bare `TypeError` becomes a sentence naming the property, saying what the target
  actually is (an ES module namespace is what a bundler leaves behind once it has inlined a barrel or
  a workspace alias), and pointing at the "provide a real seam" recipe: inject the dependency, pass
  it as an argument, or reach it through an object your own code owns. A `vi.spyOn` written by hand
  in a spec is not something this package can see, so that one still reports the bare `TypeError`.

- **`overrideComponentProvider` verifies that the override applied.** Queuing the component with the
  TestBed compiler removes the _usual_ cause of a silent no-op; it does not prove the override
  landed. Each call now queues a check and wraps `TestBed.createComponent` once: on the next fixture
  the component's **own** injector is asked for the token, and a mismatch throws naming the
  component, the token and what was resolved instead. The check is **always on** rather than a member
  of `enableAngularDiagnostics` — an override that did not apply is a bug in the helper, it cannot
  fire in a spec that never called the helper, and it stays silent when the component was not
  rendered. Limits: the **first** `createComponent` only (the wrapper unhooks itself), an absent
  component means silence rather than a guess, a later competing `TestBed.overrideProvider` still
  wins (the check reports it, it cannot prevent it), and a `TestBed` without `createComponent` gets
  no verification rather than a stale one. The injector is read structurally off the `DebugElement`,
  so no `@angular/platform-browser` import was added.

- **`dist/index.js` and `dist/angular.js` are built as one module each.** Importing an entry costs
  per-module loader work rather than per-byte work, and every consumer imports the root on every spec
  while every Angular consumer imports both. The root entry now reaches the loader as **2 modules
  instead of 8** and `/angular` as **2 instead of 10** — measured at ~0.8 ms less per spec file for
  the root and ~1.0 ms for an Angular consumer, at a cost of ~120 kB in a dev-only dependency that
  never reaches a production bundle. The four stateful modules (`mock-adapter`,
  `observable-support`, `package-identity`, `expect-emission`) are pinned to a single
  `dist/shared-state.js` that every ESM entry imports, which makes the one-registry invariant
  structural rather than emergent — two copies of it is the historical
  `No mock adapter registered` / `Observable spies require rxjs` failure. Only these two entries:
  de-chunking all fourteen costs +429 kB and duplicates the registries. The CommonJS build is
  untouched and stays self-contained.

- **Library throw sites report the caller's line.** Vitest 4.1's `vi.defineHelper` is probed off the
  runtime (`globalThis.__vitest_index__`, present with or without `globals`) rather than imported, so
  nothing changes on Bun, on `node:test`, or on Vitest below 4.1, where it degrades to the identity
  function. Where it helps, the frame the runner reports is the spec line that called the helper
  instead of a file inside `node_modules/vitest-auto-spy` — which is exactly the wrong invitation,
  since the first thing both a person and an agent do with it is open that file.

### Fixed

- **The codemod's entry-point table lost every type when it was read from source.** The table is
  generated from the installed package's own `exports` map, and the walker that collects the exported
  names knew `export * from './…'` but not `export type * from './…'` — the one line with which the
  root entry re-exports its whole public type surface. So `Spy<T>` and everything declared beside it
  were missing, `auto-spies-import` decided it could not place the name, and the import was left on
  `jest-auto-spies` with a residue error. Nothing announced it: the table still built and still
  looked complete. It also only reproduced where `dist` is absent and the sources are read, which is
  how CI runs the suite and is not how a developer with a built tree runs it — so the specs were
  green locally and red in CI. Both spellings are now followed, and both are pinned by a test.

- **`mockReadonlyProp` / `mockValueProp` / `mockReadonlyPropGetter` / `mockAccessorsProp` explain a
  property that refuses to be replaced.** They reach the same `Object.defineProperty` as the accessor
  spies behind the adapter, which have named the target and the way out for a while, and used to hand
  the bare `TypeError: Cannot redefine property: injectAppMetrics` straight back. The shared
  explanation now lives in one place and both seams use it. The second half of the fix is the one
  that was costing a second failure: the undo journal is written **after** the define succeeds rather
  than before it, so a patch that never happened no longer sits there until the next
  `restoreMockedProps()` reports a teardown failure for it. Anything that is not the runtime refusing
  to redefine is re-thrown untouched.

- **`no-overridden-provider` no longer reports `multi: true`.** Angular *accumulates* multi providers
  for a token instead of keeping the last, so two of them in one array is the feature and not a
  defect — a spec asserting that two `BEFORE_INIT` hooks run in registration order registers both on
  purpose, and the report could only be silenced with an `eslint-disable` over a working test. The
  flag was not read at all: `multi` appeared nowhere in the built plugin. Mixing the two modes for
  one token is still reported, because Angular refuses that pair at runtime with
  `Cannot mix multi providers and regular providers`; a `multi` value the rule cannot resolve
  (`multi: flag`) is read as multi, since a missed report costs less than a false one.
  `prefer-provide-auto-spy` steps back from a multi provider too — `provideAutoSpy` takes no
  registration mode, so the replacement it would ask for does not exist.

- **The legacy string form of `setTimeout` no longer skews `countStrayTimers()`.** Its handler is not
  a function and cannot be wrapped, so nothing can report when it fired; recording it among the
  tracked handles left the count stuck above zero for the rest of the file, and the
  `afterEach(() => expect(countStrayTimers()).toBe(0))` this module recommends could never pass again
  once a suite used the form. Those handles are now kept apart: still cancelled at teardown, never
  counted as pending.

- **`assertNgModuleScopes` and the `ngModuleScopes` diagnostic test emptiness by flattening.** The
  compiler nests, and the `ɵinj.imports` of `@NgModule({})` is `[[], []]` — the module's own imports
  and exports, both empty — which a `length === 0` test read as two entries and called a
  contribution.

- **A `mockDeep` node answers `[Symbol.dispose]` with the library's reset.** Every node answered
  Vitest's own dispose, which restores the root spy instead of resetting the tree, so
  `using api = mockDeep<Api>()` did the wrong thing. It is answered from the proxy trap rather than
  defined on the node — a `defineProperty` there lands in the property store, where every key is
  reported as enumerable, which is precisely what the non-enumerable definition exists to avoid — and
  at every depth, so `using` on a sub-tree resets that sub-tree.

## [3.8.1] - 2026-08-29

No library changes. The patch bump came from a `fix:`-typed commit that only touched `CHANGELOG.md`,
`TODO.md` and `changes/unreleased.md`; `dist/` is identical to 3.8.0. Recorded here so the changelog
has no gap against npm — see [CONTRIBUTING.md → Release checklist](./CONTRIBUTING.md#release-checklist--these-four-must-always-match).

## [3.8.0] - 2026-08-29

### Added

- **`npx vitest-auto-spy doctor` — a repository-level check for defects that never fail anything.**
  Every check shares one property: nothing consumes the result. The suite is green, `tsc --noEmit`
  reports zero errors, and the only reader of the stale thing is whoever opens the file. It reports
  a `tsconfig` `include` pattern that matches no file — the one that motivated the tool, where a
  migration codemod had eaten a `/**` and turned `src/**/*.spec.ts` into `src*.spec.ts`, a valid
  glob matching nothing, leaving nine of 152 spec tsconfigs actually covering their specs — a
  `files` entry that is gone, a production module importing a `*.spec.ts` (a cycle under a shared
  environment, and the spec loses its own suite), a spec importing another spec, a
  `@jest-environment` pragma the runner never reads, configuration for a runner that is no longer
  installed together with the setup files only it referenced, and `@angular/build` in
  `[22.1.5, 22.1.7)`, where the unit-test bundle is built with code splitting off and `--coverage`
  grows by hundreds of megabytes with no plateau. Read-only: there is no `--fix`. Exit code 1 when
  anything above a note was found, so it is one line in CI.

- **`npx vitest-auto-spy init` — the pointer every coding agent in the repository actually reads.**
  No agent scans dependencies for instructions, so the `AGENTS.md` and the skill shipped in this
  package's tarball are never discovered on their own. `init` writes a managed block into
  `AGENTS.md`, `CLAUDE.md` and `GEMINI.md`, a Claude Code skill stub whose frontmatter is copied
  verbatim from the shipped skill over a body that only points at `node_modules` (so it cannot go
  stale), and a glob-scoped rule file for each tool whose own directory already exists — Cursor,
  Copilot, Windsurf, Devin, Cline, Roo. It never creates `.rules`, `.cursorrules`, `.windsurfrules`
  or `.clinerules`: Zed resolves instructions first-match-wins over a list ending in `AGENTS.md`,
  so creating one silently shadows the whole project's instructions. Unlike the paste-able snippet
  in the README, the block is **specialised** — the subpath that matches this runner, the adapter
  that matches this framework, the real path of the setup file that needs
  `import 'vitest-auto-spy/rxjs'`, and no rxjs bullet at all when rxjs is absent. Everything sits
  between `<!-- vitest-auto-spy:begin … -->` markers and is regenerated in full on each run, with
  text outside them never read or reformatted; `--check` is the CI form, `--dry-run` prints the
  plan, `--uninstall` puts the files back. The block stays under 1.6 kB because Codex caps the
  whole root→cwd `AGENTS.md` chain at 32 768 bytes and truncates past it in silence — `init` warns
  when the file it appended to crosses that line.

- **`mockResourceProp(object, property, initialValue)` on `/angular` — drive an Angular resource
  with no HTTP at all.** `settleResource` is the answer when the request is the point; this is the
  answer when it is not. The property is replaced by a double the spec moves directly —
  `set(value)`, `fail(error)`, `loading()`, plus a spied `reload` — so nothing is ever in flight:
  no tick, no `HttpTestingController`, no budget, and no way to assert against a resource's default
  value by accident. The double is built from real `signal()`s, so a `computed()` reading
  `products.value()` recomputes and an `effect()` watching `products.status()` runs, exactly as
  against a real `httpResource`. Undone by `restoreMockedProps()` like every other property patch.

- **`registerResourceMatchers()` on `/angular` — `toBeLoading` / `toHaveResourceValue` /
  `toHaveResourceError`.** A resource carries a value *and* a status, and the two only mean
  something together: `expect(component.products.value()).toEqual([])` passes just as happily
  against a resource still `loading` with its default value as against one that genuinely resolved
  to nothing. **`toHaveResourceValue` fails an unresolved resource even when the value matches**,
  and says which status it was in and which flush is missing. Duck-typed on `{ status, value,
  error }`, so `httpResource`, `resource`, `rxResource` and a `mockResourceProp` double all work;
  handed something that is not a resource, each matcher says so instead of throwing a `TypeError`.

- **`captureArg<T>()` — take hold of an argument the code under test built, instead of describing
  it.** `expect.any(Function)` answers *what kind of thing* was passed; a captor hands back the
  value, which is the difference between "a callback was passed" and "call the callback that was
  passed and see what it does". Written by hand it is a reach into `mock.calls` by index into a
  tuple position with a cast at the end — four chances to be wrong about a call that already
  happened. It is an asymmetric matcher, so `toHaveBeenCalledWith` and its whole family consult it
  on Vitest, Bun and `node:test` alike with no runner API involved. Assertion-only by design: a
  captor matches every value, so using one in `calledWith` would configure a return for every call
  — the types stop that line from compiling.

### Changed

- **`dist/node.d.cts` is 3.9 kB instead of 94 kB — the published tarball drops over 20 kB.** It was
  the largest file in the package by a wide margin: the CJS build is a second tsup config object, so
  `rollup-dts` ran over it separately and inlined the entire type surface a second time, where
  `dist/node.d.ts` says the same thing in seven lines by sharing the emitted chunks. A post-build
  step (`scripts/thin-node-cts.mjs`) now rewrites it as a re-export of that twin. Measured against
  the published 3.7.0 and *including* everything added in this release, `dist` is 712 → 640 kB and
  the tarball 260 → 238 kB. No type or value changed hands — verified with a CommonJS consumer that
  uses both, under `module`/`moduleResolution` `node16` **and** `nodenext`, with
  `verbatimModuleSyntax` off **and** on, plus a real `require('vitest-auto-spy/node')` round-trip.

## [3.7.0] - 2026-08-29

### Added

- **`settleResource(resource, { turns, label })` on `/angular` and `/bun-angular` — one wait for
  `httpResource()`, `resource()` and `rxResource()`.** Angular's resource primitives need a
  different wait each, and no library in the Angular world had an answer: measured on 21.2.17
  (zoneless TestBed), an `httpResource` settles **one** tick + microtask after its response is
  flushed and a plain `resource()` takes **two**, while a freshly created `httpResource` has issued
  no request at all until something ticks. Getting it wrong does not fail — it asserts the
  resource's *default* value, a green test proving nothing until the day the default changes. This
  is the loop both converge under, with a turn budget and a failure that names the resource and the
  flush it is missing. The wait ends on any settled status, `error` and `idle` included, because
  waiting for either is waiting for something that cannot happen. Duck-typed on
  `{ status(): string }`, so `@angular/core` stays an optional peer and a hand-built double works.

  One thing it deliberately does not absorb: the `flushEffects()` that comes *before* the flush.
  There is nothing for `expectOne` to find until something ticks, so the order is tick → flush →
  wait, and the docs say so at every mention.

- **`stable(fixture, { timeout = 2000, label })` — the wait is bounded now.** A fixture that never
  stabilises used to hang until Vitest reported a 5 s *file-level* timeout naming neither the helper
  nor the fixture, which blames the file for the state of one component. It now throws the cause and
  names both things that produce it. The watchdog runs on a timer captured at import, so
  `vi.useFakeTimers()` cannot freeze it — a watchdog the code under test can stop is not a watchdog.
  `{ timeout: 0 }` restores the unbounded wait.

### Fixed

- **`serializeValue` was exponential on shared (non-circular) substructure.** The cycle guard added
  and *removed* each object as it walked, so a node reachable by two paths was serialised twice —
  correct, and quadratic in the worst case, exponential in the common one. Measured on a diamond:
  depth 16 was 36.97 ms, depth 18 118.72 ms, and depth 20 turned 41 distinct objects into 1 048 576
  serialised nodes, a 12.6 MB key and **1 124 ms**. Cycles were handled; DAGs were not — and a
  normalised store slice, a shared config object or any tree with repeated nodes is a DAG. Now
  memoised by identity beside the existing cycle guard: **0.63 ms / 1.25 ms / 5.01 ms** for the same
  three depths, a 224× improvement at depth 20, with byte-identical output. A rendering that
  contains `[Circular]` depends on the path that produced it, so a subtree that emitted a back-edge
  is deliberately kept out of the cache.

- **`resetAutoSpy` / `clearAutoSpy` now reach into `mockDeep` children.** They walked own keys one
  level, and a `mockDeep` root is a *function* — so they found no mocks at any depth and
  `resetAutoSpy(api)` reset nothing at all, leaving a `calledWith` seeded on `api.repo.user.find`
  alive into the next test. `vitest-mock-extended`'s `mockReset` recurses, and a nested double
  surviving a reset reads as a bug wherever the expectation came from. The children stay invisible
  to a spec: the node publishes them through one internal symbol, not as own keys.

- **`flushEventLoopUntil` no longer claims a use case it cannot serve.** Its docstring, and
  `docs-site/utilities/event-loop.md`, showed an Angular `httpResource()` as *the* example. It never
  worked: the helper takes real event-loop turns and never ticks, so — measured — a resource awaited
  through it finishes the whole budget having issued zero requests, then fails saying the condition
  was never met. Both now point at `settleResource` and say plainly why.

- **`docs-site/core/performance.md` said the accessor walk was uncached.** It has been
  `WeakMap`-memoised per prototype for some time; the page was out of date, and the line read as an
  argument for replacing `autoSpyAccessors: true` with an explicit list on speed grounds. What the
  option actually costs is the accessor indirection, which the same page already measures at 5%.

### Internal

- **`calledWith` config args are serialized once, at `set()` time.** `ArgsMap` re-rendered the
  *config* side of an asymmetric match on every invocation, and a config arg never changes after it
  is registered — so a config holding an `expect.any(...)` beside a large object paid two deep walks
  per call where one is enough. Measured on a 200-key object: **27.32 µs → 14.26 µs per call,
  1.92×**. Positions holding a matcher are never serialized at all. Output and matching behaviour
  are unchanged; the exact-map path, already flat at 186–237 ns from 1 to 100 configs, is untouched.

- **`bench/auto-spy.bench.ts` was measuring the garbage collector.** `@vitest/spy` keeps every mock
  it ever creates in a module-level *strong* `Set` — that set is what `vi.clearAllMocks()` walks —
  so nothing a bench case allocated was ever collectable: 20 000 eager 10-method spies retained
  972 MB, and forcing a GC after dropping every reference released **0.0%**. Each case therefore
  allocated into a heap it inherited from the case before, and `p75` reported whether a major GC
  landed inside the sample. Two consecutive unmodified runs moved `createAutoMock + 4 accesses`
  **569×** (5.0680 ms → 0.0089 ms), and one of them announced "eager 272.67× faster than lazy" for
  the case the docs publish as a 7× *lazy* win. Every case now ends with this package's own
  `pruneMockRegistry()`; two runs after the fix reproduce every case within **1.00–1.16×**, and the
  40-method / 3-called row reports the 7.48× it is supposed to. Timing table in
  `docs-site/core/performance.md` re-taken. (The prune had to go inside the timed body: Vitest runs
  no hooks at all in benchmark mode, and `bench()`'s third argument is tinybench's bench-level
  options, not its per-task hooks. It costs one `Set.delete` per mock created, against ~1.9 µs to
  create one.)

- **`npm run check` enforces the coverage gate again.** It had drifted back to `npm run test`, so
  the 100% threshold was silently bypassed locally while CI ran `test:coverage`. It runs
  `test:coverage` now — and caught two genuinely uncovered branches in the same session.

- **The Angular surface shared by `/angular` and `/bun-angular` is one list.** `lib/angular-portable.ts`
  holds the helpers that are identical on both runners; the two entries re-export it instead of
  repeating it. The second copy was the kind that rots quietly — a helper added to one entry and not
  the other is not a failure anywhere, it is simply missing on Bun.

## [3.6.0] - 2026-08-29

### Added

- **`docs-site/utilities/editor-diagnostics.md` — the lint rules, in the editor.** They are
  worth more while the cursor is still on the line than in CI, because every shape they catch
  *passes*. No editor needs a plugin of this package's own: WebStorm, IntelliJ IDEA Ultimate,
  PhpStorm, PyCharm Professional and RubyMine all run ESLint natively — inline, in the Problems tool
  window and under **Code → Inspect Code** — and VS Code, Cursor and Windsurf need only the ESLint
  extension. The page carries the setup for both, the three things that otherwise read as "the rules
  do not work" (flat config only, scope the block to spec files yourself, `⌥⏎` is where the fixes
  and suggestions live), a table of what gets underlined and why, and the reason a native JetBrains
  plugin is not planned. Summarised in the README as **Editor diagnostics — WebStorm & VS Code**.

### Fixed

- **The docs site builds again.** Two dead links (`/core/factories` in `adapters/angular.md`,
  `/utilities/doubles` in `utilities/setup.md`) pointed at pages that do not exist, and VitePress
  fails the build on a dead link — so the GitHub Pages deploy had been failing, and nothing
  published since had reached the site. They now point at
  `/core/auto-mock-by-type#recursive-deep-mocks-—-mockdeep` and `/utilities/constructor-doubles`.

### Discoverability

- **The Open Graph image exists.** The meta tags had referenced `og-image.png` since the site went
  up; the file was never created, so every shared link rendered without a card. It is generated from
  a checked-in SVG, and `meta robots` now carries `max-image-preview:large`, without which neither
  Google nor Yandex will use it.

- **IndexNow, on every docs deploy.** A new job in `docs.yml` reads the freshly published
  `sitemap.xml` and submits every URL to `api.indexnow.org`, which Yandex, Bing, Seznam and Naver
  consume — the closest thing to a "reindex now" button for Yandex, and it needs no account. The key
  file is served from `docs-site/public/`; the job is `continue-on-error`, so a submission failure
  never fails a deploy that already succeeded.

- **A second JSON-LD graph** (`WebSite` + `Person` with `sameAs` + `SoftwareApplication` with its
  runtime requirements and feature list), `robots.txt` naming the sitemap and both llms files, and
  `<link rel="alternate" type="text/plain">` announcing `llms.txt` / `llms-full.txt` the way a feed
  is announced. Keyword metadata widened to the terms this package can win — `vitest mock class`,
  `replace jest-auto-spies`, `webstorm eslint inspections`, `openai codex`, `glm z.ai`.

### Documentation

- **Every mainstream coding agent now gets a named file, not "or equivalent".** The README section
  and `docs-site/agents.md` gained a per-agent table — which instruction file each tool actually
  reads and whether it honours `AGENTS.md` — covering **OpenAI Codex** (the `codex` CLI, the IDE
  extension and Codex cloud) second only to Claude Code, **GLM (z.ai coding plan)** and **Kimi K2**,
  Cursor, GitHub Copilot, OpenCode, Cline, Windsurf/Cascade, Zed, Gemini CLI, Qwen Code, Roo Code,
  Junie and Aider. Codex gets the `~/.codex/config.toml` fallback keys and the 32 768-byte chain
  budget that silently truncates a long `AGENTS.md`; GLM gets the point that matters — it is a
  model, not an agent, and inside Claude Code the whole `CLAUDE.md` / skill / plugin path works
  unchanged. A new **Install it in your agent** subsection gives the two commands that cover the
  field, plus the glob-scoped rule files for Cursor, Copilot and Windsurf. The Zed hazard is called
  out: never create `.rules` / `.cursorrules` / `.windsurfrules` / `.clinerules` just to hold a
  pointer — Zed resolves that list first-match-wins and the new file shadows everything.

- **Angular leads the framework adapters**, in the README section order, the table of contents and
  the package description — it is the framework this library is exercised on hardest.

- **A complete table of contents.** It listed only top-level sections plus Angular's; it now covers
  the `How to mock:` recipes, `Runtimes`, `Spying instance-assigned callables`, `Standalone
  observable builder`, `Which factory, and what it costs`, `Console spies` and the new agent
  subsections.

### Added

- **A twelfth rule: `prefer-as-spy`** (`warn`, and the second that runs under `--fix`) —
  `TestBed.inject(X) as Spy<X>` becomes `asSpy<X>(TestBed.inject(X))`, with the `asSpy` import added
  and a `Spy` import the rewrite orphans taken out. That cast is written once per injected double in
  a `jest-auto-spies` suite and fails here with `TS2352`: `Spy<T>` adds `accessorSpies` and the
  per-method helpers, so neither type sufficiently overlaps the other. It is the most common compile
  error a migrated Angular suite produces, and it arrives in batches — which is what makes it worth a
  fix rather than a suggestion. It qualifies for one because the developer has already asserted
  `Spy<X>` in the file being linted: `asSpy` is a typed identity function, so the rewrite keeps that
  assertion whole, decides nothing the cast had not decided, and cannot reach run time — a wrong fix
  fails to compile. The type arguments are carried across rather than left to inference, which
  answers `Spy<Service<any>>` for a generic class. A `Spy` the file declares itself and a cast that
  hops through `unknown` are left alone — the hop says the value is not a `T`, so the call would not
  compile — except for `TestBed.inject(X) as unknown as Spy<X>`, where the container returns `X` by
  construction and the hop was only silencing `TS2352`.

## [3.5.0] - 2026-08-29

### Added

- **`countMockedProps()`** — how many `mock*Prop` patches are still in place, the counterpart of
  `countStrayTimers()` / `countStrayRejections()`. It answers one question: did the teardown
  actually run? `afterEach(() => expect(countMockedProps()).toBe(0))`.

- **An eleventh rule: `no-inject-before-override`** (`warn`) — the trap this plugin's own advice
  sets. `TestBed.inject()` and `TestBed.createComponent()` **instantiate** the testing module, and
  every `TestBed.override*` afterwards throws `Cannot override provider when the test module has
  already been instantiated`. Migrating to `provideAutoSpy` walks people into it: a hand-rolled
  `useValue` configured its return values inside the literal, the replacement has nowhere to put
  them, so `asSpy(TestBed.inject(X)).m.mockReturnValue(…)` lands in `beforeEach` — and every
  override in the suite stops working, including one written *above* that line inside a
  `createComponent` helper the tests call. Found twice independently after a migration, once for
  sixteen tests at a stroke. The check is deliberately order-free, because lexical order is not run
  order: it asks whether the suite overrides at all, exempting an `override*` that sits in the same
  hook body ahead of the injection (that one really does run first) and any suite that calls
  `TestBed.resetTestingModule()`. The message names both repairs — configure the double after the
  overrides with `injectSpy(X)` inside the test, or keep the access lazy
  (`const api = () => injectSpy(Api)`) so instantiation happens in the first test. `warn` rather
  than `error` because the run does report this one, loudly and with a clear message; the rule's
  value is catching it at edit time instead of in the full run after five hundred files.

- **A tenth rule: `no-overridden-provider`** (`error`). Angular keeps the *last* provider registered
  for a token, so a second one in the same array silently replaces the first. In a testing module
  that is a defect rather than untidiness, and it was found on **eight tokens of one spec file**,
  each registered both ways at once:
  `providers: [provideAutoSpy(X), { provide: X, useValue: mockX }]`. Every one of those
  `provideAutoSpy` calls was dead code. It misleads from both sides — the author believes there is an
  auto-spy and writes assertions against one, while what DI hands out is the hand-rolled object
  drifting from the class; and whoever comes later to replace that object sees `provideAutoSpy`
  beside it and reads the migration as done. Nothing in the other nine rules could see it:
  `prefer-provide-auto-spy` looks at the `useValue`, and there it finds an identifier with a
  perfectly good `provideAutoSpy` next to it. The rule reads both spellings in either order
  (`provideAutoSpy`, `provideAutoSpyForToken`, `{ provide: … }`), reports every provider the last one
  buries, and compares tokens as source text — in a `providers` array a token is written by name,
  once, next to the double it stands for, so there is nothing for a resolver to add. No fix and no
  suggestion: deleting either line is a valid repair and the two mean opposite things.

- **`expectError(source$, options?)` — the error, unwrapped.** The emission helpers wrap a stream
  failure in a new `Error` whose message names the stream, which is right for reporting a failure
  nobody expected and useless when the failure is the subject: `rejects.toBe(originalError)`,
  `rejects.toBeInstanceOf(UpstreamStatusError)` and an exact message comparison all fail against the
  wrapper, and three migrated specs lost the assertion they had. `expectError` resolves *with* the
  error as it was thrown, waits for it however late it arrives, and fails — naming the stream — when
  the stream completes or stays quiet instead. The wrapped failures now also carry the original on
  `cause`.

- **`expectEmission` / `expectEmissions` / `expectNoEmission` take `{ skip, until }`.** The dominant
  shape on a replayed stream is not "it emitted" but "it emitted *the* value", and writing that as
  `source$.pipe(filter(…))` or `pipe(skip(1))` moves the interesting condition out of the assertion
  and into the source — in a helper whose whole point is that it needs no rxjs. Non-matching
  emissions are still counted, so a failure reads `4 emission(s) received` rather than `0`, which is
  what tells "the wrong thing fired" from "nothing fired"; a `filter` in front of the helper throws
  that distinction away.

- **`{ advance }` closes the window between subscribing and awaiting.** A stream driven by a
  `debounceTime`, a retry or a poll needs the clock moved *after* something is listening, and `await`
  gives control away before the next statement runs. The shape specs arrive at otherwise — hold the
  promise, advance, then await — is correct and breaks silently the moment somebody adds an `await`
  one line above it. A callback rather than an `advanceTimers: true` flag, because these helpers are
  in the core entry, which has no test runner in it.

- **`observablePropsToSpyOn` on the token path.** The third option the two provider forms did not
  share, and the one where the asymmetry cost the most: a class tells the factory which members are
  methods, a type does not, so every unnamed key of a token-driven double was a *function* spy —
  an `Observable` property included, which the code under test then subscribed to as if it were a
  function, failing far from the double. A token with observable members therefore sent people back
  to a hand-written double, which is what `prefer-provide-auto-spy` and
  `prefer-create-spy-from-class` exist to steer them away from. A member also named in `overrides`
  keeps its seed, the same precedence the class factory uses.

- **`ClassSpyConfiguration.overrides` and `AutoMockConfiguration.returns` — the missing halves.**
  `provideAutoSpyForToken` took property seeds and `provideAutoSpy` took method configuration, so a
  double needing both was provided in one statement and finished in another. Both factories now take
  both: `returns` for what a spied method answers, `overrides` for a member that is not a method
  result. A seeded member is stored verbatim and is no longer a spy — seed data there, name methods
  in `returns`.

- **`Mutable<T>`.** `Spy<T>` is a homomorphic mapped type, so it preserves the `readonly` of an
  abstract getter — and an abstract class whose useful members are getters is exactly the shape
  `createAutoMock` exists for. `Mutable<Spy<PlatformLocation>>` makes the direct assignment the
  Proxy's `set` trap has always handled type-check as well.

- **`prefer-create-spy-from-class` takes `{ minRunnerFns }`.** The threshold of two `vi.fn()`s is
  what makes two doubles on adjacent lines behave differently, and seven migration batches tripped
  over it independently. It stays at two by default — an object holding one `vi.fn()` is
  indistinguishable from an options bag with a callback in it, and this rule fires on every object
  literal in a file — but it is now named in the message and configurable, and the case those
  reports were about is covered from the side that can prove it: `prefer-provide-auto-spy` has a
  `provide:` next to the object, fires at one, and since it learnt to follow a name reaches the same
  doubles.

- **`expectCompletion(source$, options?)` — the assertion for a stream whose value is not the
  point.** A save, a purge, an `Observable<void>`, a `Subject` a teardown closes. `firstValueFrom`
  rejects such a stream with rxjs's `EmptyError`, and the workaround people arrive at
  independently — `lastValueFrom(source$, { defaultValue: undefined })` — reads as though the
  default were the interesting part when the whole assertion is "it finished". It resolves on
  completion, rejects on a stream that is still running when the timeout expires (with a message
  that names `take` / `first` / `takeUntil` / a `Subject` nobody completes) and on one that errors.
  Emissions do not fail it: it asserts termination, and `expectNoEmission` is still the one for
  silence.

- **`mockDeep<T>(overrides?, { selfReturning: true })` — a deep mock that survives a chain of
  calls.** `mockDeep` builds depth on property *access*, so `api.repo.user.find()` chains while
  `logger.channel('app').info('x')` throws: the called node returned `undefined`, and
  `DeepMockProxy<T>` types the whole chain perfectly, so nothing warns. Six spec files in one
  migration were written against the type and reverted to `createAutoMock` + `mockReturnThis`
  before the cause was found. With the option, an *unconfigured* call hands the node back;
  `mockReturnValue`, `calledWith(...)` and `resolveWith` all still win, so the only case it gets
  wrong is a node deliberately configured to return `undefined` — which is why it is opt-in.

- **`setEmissionTimeout(ms)` — one default instead of `{ timeout: 0 }` at every call site.** The
  emission watchdog runs on real time on purpose (see *Changed*), so in a suite under global fake
  timers a failing assertion spends a real second. The reflex that produces is `{ timeout: 0 }`
  everywhere — nine call sites in a single batch — which disables the watchdog and leaves the next
  silent stream hanging to the runner's own timeout with no message worth reading. Set the default
  once in the setup file instead.

- **`blockNetwork` closes `XMLHttpRequest` and `navigator.sendBeacon`, not only `fetch`.** jsdom
  ships no `fetch` but implements XHR in full, and plenty of libraries never left it: `rmp-vast`
  pings every VAST tracker through a hand-rolled `XMLHttpRequest` (`FW.ajax`), so a suite driving an
  ad player with `setupAutoSpy({ blockNetwork: true })` already on kept reaching
  `radiantmediaplayer.com` — one ping per quartile, per ad, per test — and printed jsdom's
  `AggregateError at Object.dispatchError` for every connection that failed. What a green run
  printed therefore depended on whether the machine had a route to the internet. `blockNetwork()`
  now takes `{ fetch?, xhr?, beacon? }` (and `setupAutoSpy({ blockNetwork })` takes the same object
  or `true`); every channel is closed by default, so the bare call is unchanged apart from covering
  more. The two callers want different answers, which is why `xhr` is a mode rather than a boolean:
  `'reject'` (the default) fails the request the way an unreachable host does — `readyState` 4,
  `status` 0, an `error` event, and `BLOCKED_XHR_MESSAGE` on `statusText`, the only string channel a
  failed request has — so the code under test takes the branch a unit test should be asserting on,
  while `'empty'` answers it with a silent 200 and an empty body, for a tracker ping whose response
  nobody reads and whose failure only trades one kind of noise for another. The diversion happens in
  `open`, so the only address the real implementation ever holds is a local one whatever `send` then
  does; the failure itself is synthesised rather than delegated to a URL the environment refuses,
  because there is no URL jsdom and happy-dom agree to fail on. A `data:` URL is let through — the
  scheme a spec serves its own fixtures from, and the only one a DOM answers without a socket —
  while a **relative** URL is not, since the DOM resolves it against the document origin and the
  request then rests on nothing listening on that port. `sendBeacon` is replaced only where the
  environment has one, because introducing it would hand the code under test a capability it does
  not otherwise have. Everything goes in through `mockValueProp`, so `restoreMockedProps()` puts it
  all back. `WebSocket` and `EventSource` are left alone on purpose: their failure is an event on an
  object the code keeps and reconnects, so no blanket answer is free of a behaviour change of its
  own.

- **`no-mocked-for-spy` fixes what it reports** (`eslint --fix`), and it is the only rule here that
  does. It renames `Mocked<T>` / `MockedObject<T>` to `Spy<T>`, adds
  `import type { Spy } from 'vitest-auto-spy'` when the name is free, and drops the orphaned
  `Mocked` import once the last reference to it is gone — with the whole declaration when it was the
  only specifier, out of the braces when it was not. The reason this one may run unattended is that
  it touches nothing but a declaration: a wrong rewrite is a compile error, never a test that
  silently changed meaning. It declines where it cannot prove the rename — a `Mocked` the file
  declares itself, a `Spy` already bound to something else, or a `Mocked<{ a: Mock }>` whose
  argument is not a named type — and reports those without a fix.

- **A suggestion for the shape `no-expect-in-subscribe` fires on most often.** One template
  accounted for 111 of the 133 rule violations in a batch of 22 migrated spec files:
  `it(name, () => new Promise<void>((done) => { src$.subscribe((value) => { expect(…); done(); }); }))`,
  which is what a mechanical migration off Jasmine's `done` produced when `done` stopped being a
  test parameter. The rule now offers the rewrite —
  `it(name, async () => { const value = await firstValueFrom(src$); expect(…); })` — re-indented to
  the depth the test already sits at, with `firstValueFrom` imported when the file has no binding
  for it. It is offered only for that exact frame: one `subscribe` statement in the promise
  executor (anything else there is usually the statement that *triggers* the source, and that has to
  run while something is already listening), one block-bodied callback taking at most a value, and
  `done` mentioned exactly once and standing last. A suggestion rather than a fix, because a wrong
  rewrite here leaves a test that still passes — the failure this rule exists to catch.

- **Suggestions on `prefer-inject-spy` and `no-object-define-property`.** Both change behaviour
  rather than spelling, so an editor offers the edit and a human accepts it:
  `vi.spyOn(TestBed.inject(X), 'm')` → `injectSpy(X).m` (whether that finds a spy depends on a
  `provideAutoSpy(X)` usually written in another file), and
  `Object.defineProperty(o, 'p', { value })` → `mockValueProp(o, 'p', value)` (which leaves the
  property writable and configurable where the original sealed it — the point of the change, and
  still a change). Each brings its own import. Both decline the shapes they would have to invent:
  `TestBed.inject(X, null, flags)`, a computed method name, a descriptor with a getter or an extra
  key, or a name that already means something else in the file.

- **`createSpyFromClass(X, { fillMissing: true })` — a partially abstract class.** The
  empty-prototype fallback covers a *fully* abstract class; one concrete member is enough to leave
  that path, and a DI token with a few `abstract` declarations plus one concrete helper or getter is
  the ordinary Angular shape. `abstract read(): string` is erased before it reaches a prototype, so
  discovery finds only the concrete members, the fallback does not fire, and every abstract member is
  missing while `Spy<T>` types it as present: the read yields `undefined` and the failure lands in
  production code as `… is not a function`, with nothing pointing at the spec. `fillMissing` answers
  a name the prototype never carried with a spy. It has to be opt-in — TypeScript erases `abstract`,
  so at runtime such a class and a concrete one are the same object, and filling every unknown key by
  default would silence a genuine typo on every class in the suite, which is the property that
  separates this library from the mock-everything proxies. A member the record already has is still
  read from the record, so a lazy placeholder materialises exactly as it would without the wrapper;
  and the protocol keys the surrounding machinery probes to decide *what kind of object this is* —
  `then`, `constructor`, `toJSON`, `asymmetricMatch`, `$$typeof`, `nodeType`, and every symbol — are
  never filled: a spy on `asymmetricMatch` turns each `toEqual` against the double into a matcher
  invocation, and one on `toJSON` rewrites every snapshot of it.

### Fixed

- **A failed call could arrive as a successful one carrying the previous test's data** — the
  quietest defect in this library's history. Every observable helper writes into one
  `ReplaySubject(1)` per spied member, and that subject was created once and kept for the life of
  the spy, so its buffer outlived the configuration that filled it. A `nextWith(uri)` in one test
  was replayed to the next one **ahead of** the `throwWith(error)` that test was written for: the
  code under test walked the *success* branch on stale data, and the error branch was reached one
  emission late, if at all. Nothing in the failure pointed at the previous test. It needs a spy that
  outlives a test, which is the ordinary shape when the TestBed is built in `beforeAll`. A second
  failure came from the same place: `error()` and `complete()` close a Subject permanently, so every
  later `nextWith` on that spy pushed into a dead subject and emitted nothing at all — even after
  `resetAutoSpy`, which claims to return a spy to pristine and could not reach this state. The
  subject's lifetime is now the spy's *configuration*: `resetAutoSpy` drops it, and a terminated one
  is replaced by the next configuration. Inside one test nothing changes — `nextWith(a)` then
  `throwWith(e)` still means "emit a, then fail". `vi.clearAllMocks()` and `clearMocks: true` still
  cannot reach it, for the same reason they cannot clear a `calledWith` chain, so a spy shared
  across tests wants `resetAutoSpy(spy)` in `beforeEach`.

- **A proxy double satisfied rxjs's duck-typing, and that silently emptied a stream.**
  `of(autoMocked<AnimationItem>())` never emitted: `of(...)` calls `popScheduler(args)`, which takes
  the last argument for a scheduler when `typeof x.schedule === 'function'`, so a double that
  answers every property was eaten whole as the scheduler, `of()` was left with an empty argument
  list, and the emission was scheduled onto a spy that does nothing. The component under test kept
  its `null` and the assertion that failed was about an unrelated `emit()` — nothing pointed at
  `of`. Four keys are now answered with `undefined` unless a spec seeds them: `schedule`, `lift` and
  `@@observable` and `getReader` (`isObservable` and both `innerFrom` probes), joining `then` and
  every symbol, which always were. `subscribe` is deliberately **not** on that list — it is an
  ordinary method name and `expect(store.subscribe).toHaveBeenCalledWith(cb)` is a real assertion;
  denying `lift` and `@@observable` is enough that `from(double)` now fails with rxjs's own "You
  provided an invalid object where a stream was expected". A type that genuinely has one of the four
  seeds it once and gets it back.

- **`gettersToSpyOn` on a get/set pair spied only the getter.** The double came out poorer than the
  original exactly where the code under test expects symmetry: the assignment landed on the no-op
  setter the spy scaffolding installs, so the write vanished *and* there was nothing to assert on —
  `accessorSpies.setters.x` was `undefined`, and the failure read `Cannot read properties of
  undefined` several steps from the configuration behind it. Naming either half now installs both
  when the **prototype descriptor** declares both; mirroring never adds what the class does not
  have, so a read-only member stays read-only.

- **All four `mock*Prop` helpers were a silent no-op on `createAutoMock` and `mockDeep` doubles.**
  Both are Proxies; the helpers are built on `Object.defineProperty`; neither Proxy trapped it. The
  patch landed on the Proxy's own target, the `get` trap never looked there, nothing threw, and the
  test carried on reading the old value. That broke the composition of two things this library
  recommends in the same breath — `no-object-define-property` sends people to `mock*Prop`, the
  factory decision tree sends them to `createAutoMock` — and specs that hit it ended up building the
  double by hand, real getters plus a `createFunctionSpy` per method. Both Proxies now carry
  `defineProperty`, `deleteProperty` and (on `mockDeep`) `getOwnPropertyDescriptor` traps over the
  same store the `get` trap reads, so every helper works and `restoreMockedProps()` undoes it.
  Accessor descriptors are kept as accessors, so `mockReadonlyProp`'s getter is *called* rather than
  handed back.

- **A `mockDeep` result had nowhere to go.** `DeepMockProxy<T>` is not assignable to `T` (a mapped
  type cannot see private members, and it loses non-public members at depth), and `asInstance` — the
  bridge that exists for exactly this — took only a `Spy<T>`, which a deep mock is not: it has no
  `accessorSpies` bag. So the factory decision tree recommended `mockDeep` whenever the calls chain,
  and the result then fitted nothing that expected `T`. `asInstance` now has a second overload for
  it; the runtime story is identical to `createAutoMock`'s, so the bridge is the same one.

- **`delete mock.optionalMethod` deleted nothing.** On a double that materialises members on demand,
  dropping a key is not deletion — the next read made a fresh spy, the member was truthy again, and
  a test named "the optional method is missing, so we do not crash" exercised the branch where it is
  present. Green, and asserting nothing. A deleted key is now remembered as absent until something
  writes to it again, as it would be on a real object.

- **`expectEmission` inferred `unknown` instead of the emitted type, silently.** Its parameter
  matched rxjs's overloaded `subscribe` in a way that inferred nothing — TypeScript pairs the
  *trailing* signatures, and in rxjs 7 that is the deprecated positional overload — so
  `expectEmission(of(1))` was a `Promise<unknown>`. The call compiled, `resolves.toBe(1)` passed,
  and the loss surfaced only when somebody read a field off the awaited value (`TS2339`) or
  destructured it (`TS2488`). Three agents hit it independently, and the helper was losing to
  `firstValueFrom` — 58 files against 7 in one repository — on nothing but its types. Every helper
  now takes a first overload shaped like the callback form, which pairs correctly with rxjs 7 *and*
  with the single signature rxjs 8 leaves behind; `expectEmissions` was wrong the same way and is
  fixed with it. Hand-rolled observer-only sources still take the second overload unchanged.

- **`expectEmission` hung on an Angular `output()`.** `OutputEmitterRef.subscribe` takes a bare
  callback, and the helpers passed an observer object; `emit()` then called that object, and the
  `TypeError` went into Angular's `ErrorHandler` rather than out to the spec — so
  `await expectEmission(component.selectionChange)` waited for the watchdog with nothing to explain
  it. Both subscription contracts are now accepted: an rxjs source (detected by `pipe`) still gets
  the observer object, because rxjs reads a function argument as `next` and drops `error` and
  `complete`, and everything else gets an observer that is also callable.

- **`provideAutoSpy` / `createSpyFromClass` take an `abstract class`.** `abstract class LocalStorage
  extends AbstractStorage {}`, provided in production with `useClass`, is the standard Angular
  DI-token idiom, and it failed in both directions: the bare call compiled and produced a double
  with no spies on it, while the config form that would fix that did not compile at all
  (`TS2345: Cannot assign an abstract constructor type to a non-abstract constructor type`).
  `ClassType<T>` now carries an **abstract** construct signature — nothing in this library calls
  `new` on the token — and at runtime, when prototype discovery comes back empty (abstract members
  are erased before they reach a prototype), the factory hands back the `createAutoMock` proxy
  instead of an empty object, so every method of the declared type answers. `returns` is applied to
  it too. The hand-written workaround, `{ provide: X, useValue: createAutoMock<X>() }`, is no longer
  needed.

- **`onlyMethodsToSpyOn` was silently discarded on an abstract class.** The empty-prototype fallback
  above fired first and handed back the `createAutoMock` proxy, which answers *every* key — so the
  one thing a restricting list exists for ("spy these and no others, so an unexpected call is loud")
  was switched off without a word. A restricting list now keeps the assembled record whatever the
  prototype named. The typo warning that goes with it is suppressed when the prototype names nothing
  at all: there every entry would be reported and none of it is evidence of a typo, because a
  whitelist is the only way to describe such a class.

- **`overrideProvider(X, provideAutoSpy(X))` is not a silent no-op**, contrary to what `AGENTS.md`
  §13, the Angular page and the site's landing page all claimed. `provideAutoSpy` returns
  `{ provide, useValue }`; `overrideProvider` reads `useValue` off it and ignores the extra key, and
  the spy is installed. `overrideAutoSpy` is still the right call — it says what it does and hands
  the spy back directly — but the documented reason was false. Corrected in all three places.

- **A `mock*Prop` patch no longer survives a teardown that never ran.** `setupAutoSpy()` restored
  properties from an `afterEach`, and Vitest calls `afterEach` hooks in **reverse** registration
  order — so the hook a setup file registers is the *last* one, and any hook the spec file
  registered, which therefore runs first, takes the whole chain down with it when it throws. The
  patches then travelled into the next test and the failure surfaced wherever the leaked value
  happened to matter, which is routinely a different `describe` and an error about something else.
  The chain that exposed it is worth recording: a spec kept a long-standing
  `afterEach(() => vi.restoreAllMocks())`; migrating it to
  `provideAutoSpy(LayoutStateService, { gettersToSpyOn: [...] })` made the restored getter return
  `undefined`; `ngOnDestroy` called it as a signal and got a `TypeError`; the hook aborted; nothing
  of the library's cleanup ran; and the visible failure was a template error about a null profile in
  another `describe` entirely. Against the hand-rolled `vi.fn()` it replaced, the restored getter was
  still *callable*, so the mine had been armed and invisible for as long as the file existed. The
  restores now also run from an `onTestFinished` hook, which Vitest calls after the `afterEach` chain
  and calls whatever that chain did — measured in both orderings rather than assumed. The net does
  nothing unless the hook was skipped, so the ordinary path costs one boolean, and when it does fire
  it warns with the count and the cause, at the test where it happened instead of two tests later.

- **`flushEventLoopUntil`'s failure names the cause that reads as a flake.** It listed three
  possibilities and none of them covered what actually happened twice: the work *had* started, and a
  **cold** dynamic `import()` needed more turns than the budget. The giveaway is that only the first
  such test in a file fails while every later one passes off the module cache, so it looks
  intermittent and gets retried rather than read. The message now names that case first, with its
  fix — `await settleDynamicImport(() => import('…'))`, which awaits the module instead of counting
  turns.

### Changed

- **Documented the one migration rename that is not equivalent.** `vi.fn(() => x)` reads `x` when
  the double is *called*; `mockReturnValue(x)` freezes the value `x` had when the double was
  *configured*. Nothing distinguishes them until the test reassigns `x`, and the commonest reason to
  do that is a fresh `Subject` after the previous one was `error()`ed — which is exactly what the
  suite is exercising when it reassigns. In one spec the service then received a completed subject
  and silently skipped the modal it was meant to show, with the test green. The repair is
  `mockImplementation(() => x)`; `mockReturnValue` is for a literal. Written up in the migration
  guide and in AGENTS.md §18, because the rename looks like the safest edit in the file and anyone
  writing a codemod will reach for it.

- **`no-expect-in-subscribe` says which of three edits it is looking at.** The rule reported one
  message for three repairs that share a shape and nothing else, and five batches split the work by
  hand — the proportion moves per *file*, not per suite: 110 of 111 places were a mechanical
  inversion in one, 36 of 119 in another. Now: the subscription is the last thing the test does →
  invert it into `await firstValueFrom(...)`; another statement follows it → that statement is
  usually what makes the stream emit (`httpMock.expectOne(...)`, `subject.next(...)`,
  `vi.runAllTimers()`), inverting deadlocks, so hold the promise, fire the trigger and await it;
  the assertion is in the `error` branch, positional or named → `rejects`, which additionally fails
  when the stream succeeds, something an `error` callback nobody calls cannot do. The message also
  names `expectEmissions(source$, N)` for a callback that was asserting on every emission, and spells
  out that `subscribe({ next: () => expect.unreachable(…), error: (e) => expect(e).toBe(err) })`
  collapses to one `rejects` line.

- **…and finds assertions the callback reaches through a helper.**
  `source$.subscribe((data) => assertShape(data))` is the same green-and-empty test as the inline
  form, and the rule saw nothing there at all. It now steps once through a name bound in the same
  file — declared or assigned, either spelling — and counts the `expect`s in its body. A helper
  declared inside the callback is counted once, not twice.

- **The done-callback suggestion covers the observer forms.** `subscribe({ next })` behaves as the
  positional callback, and `subscribe({ complete })` becomes
  `await lastValueFrom(src, { defaultValue: undefined })` — `complete` fires after an empty stream
  too, which `firstValueFrom` rejects on, and seven places in one file were written that way. Two
  handlers are declined outright: a one-off codemod that looked for `done()` as the last line of *a*
  callback found it in `complete`, took `next` for the body, and broke a file.

- **`prefer-provide-auto-spy` reads `useFactory`.** It looked only at `useValue`, so
  `useFactory: vi.fn().mockImplementation(() => ({ isKeyEnabled: vi.fn() }))` went unreported — with,
  in one file, a structural double unrelated to the class and a double cast to make it fit. The
  factory is read *through* the function, which is the opposite of how a `useValue` is read and right
  for each: a factory's body is what DI ends up holding, while a function inside a `useValue` is a
  lazily-built double, i.e. the shape these rules recommend.

- **`no-mocked-for-spy` sees every type position.** The selector was pinned to a `let` annotation,
  so it missed a factory's return type, a helper's parameter, and `as unknown as Mocked<T>` — which
  in one batch stood on the line after the declaration in all eight reports. Fixing one and leaving
  the other is how a file ends up saying both.

- **…and says what a `Signal<T>` property needs.** Third independent report of one substitution: a
  signal replaced by `vi.fn().mockReturnValue(value)`, which reads identically at the call site and
  stops being a signal the moment anything puts a `computed()` or an `effect()` downstream of it.
  The message now spells the repair out as `mockReadonlyProp(obj, key, signal(value))`, with the
  word **real** on the signal.

- **`no-object-define-property` names the helper each descriptor asks for.** Five batches met four
  descriptor shapes and a message listing two helpers, and for two of those shapes the named helper
  is actively wrong: `{ get }` is `mockReadonlyPropGetter`, and a `{ value }` holding a mock the
  code calls with `new` is `stubConstructor` — spelled with a `function` because an arrow cannot be
  constructed, which is why `mockValueProp` there produces "is not a constructor" three assertions
  before anything looks wrong. The suggestion now declines that shape rather than proposing it, and
  the message adds the case where the property is missing because it is an instance field, whose
  repair belongs where the spy is built (`instanceMethodsToSpyOn`).

- **…and calls out a patch paired with a hand-written restore.** Two `Object.defineProperty` calls
  on the same object and key in the same block are a patch and a manual undo, and the undo runs only
  if every assertion between them passes: the first red one skips it and the global stays patched
  for the rest of the file — and, under `isolate: false`, of the worker.

- **`prefer-create-spy-from-class` stays out of `vi.mock()` factories.** The object a module mock
  returns replaces the module's *exports*, and its `vi.fn()`s stand in for classes used as DI
  tokens; `createSpyFromClass` cannot go there in any form, because a token has to be a constructor.

- **The emission watchdog's real-time clock is now explained rather than merely implemented.** It
  stays on the timers captured at import, for two reasons that are now written down: the helper *is*
  the assertion, so its clock must be the one thing a spec cannot stop; and a virtual watchdog would
  race the timers the spec advances — `{ timeout: 200 }` followed by `vi.advanceTimersByTime(5_000)`
  would fire at 200 virtual ms and reject the stream the spec was about to advance into. The timeout
  message no longer advises `{ timeout: 0 }` under fake timers, which disables the watchdog and
  takes the failure message with it; it points at `setEmissionTimeout` instead.

- **`PropStubValue<V>` accepts `null` and `undefined`.** "This member is absent in this test" is a
  normal thing for a spec to say, and interface declarations routinely omit the `| null` the runtime
  has. Such a call already compiled — by falling through to the untyped escape-hatch overload every
  `mock*Prop` helper carries — so what this changes is which overload answers: the checked one, with
  its property-name check and completions. Worth stating plainly, because it is easy to over-read:
  nothing a `mock*Prop` helper is handed is ever *rejected*, and that is deliberate — the escape
  hatch is a routine tool (a partial fixture of a fat type, a synthetic DOM event, a member the
  double does not have), not a last resort.

- **Documented two failures that are only diagnosable from the docs.** A member Angular moved onto
  the instance (`Router.currentNavigation` since Angular 20) is not on the prototype, so the spy does
  not have it and configuring it throws `TypeError: Cannot read properties of undefined (reading
  'mockReturnValue')`; the fix is `instanceMethodsToSpyOn`, and there is no better runtime message to
  be had — instance fields do not exist until a constructor has run, and this factory never
  constructs. Answering an unknown member with *something* would make that something truthy, which
  is the exact failure mode the protocol deny-list above removes. And a component's own
  `@Component({ providers })` beating a module-level `provideAutoSpy` is now a section of §13 rather
  than a row in the error table — it has surfaced twice in one migration wave, both times as a
  `TypeError` inside whatever the real service touched first.

- **Documented the one thing about `mockDeep` that the types hide:** depth comes from property
  access, not from calls. `AGENTS.md` §2, the decision tree, and the auto-mock page now say so
  before recommending it for chains.

- **`prefer-provide-auto-spy` sees the doubles it was written for.** It read the `useValue` only
  when the object literal was written in place, and only its direct properties. Both misses were
  found on live code: in one spec file eight hand-rolled doubles were declared as `const`s above the
  TestBed and passed by name, and the rule reported none of them; and a platform double written as
  `{ type: 'tizen', application: { init: vi.fn() } }` read as configuration because the spy was one
  level down. It now follows a name to the `const` that initialised it — same file, never
  reassigned, the same one-step resolution `prefer-inject-spy` uses — and looks through the whole
  `useValue` subtree, stopping at every function boundary so that a factory returning spies (the
  shape it steers towards) is still not flagged.

- **A configured `vi.fn()` counts as one.** `vi.fn()` and `vi.fn().mockReturnValue(of([]))` are the
  same double, one of them tuned, but the check both provider rules sit on read the immediate
  callee's object and stopped there — so it recognised the bare form and missed every configured
  one. In one `providers` array the double on one line was reported and the one on the next was
  not; four independent migration batches found it on four different files. Exactly backwards, too:
  the more a hand-rolled double has been tuned, the further it has drifted from the class it stands
  in for. The member chain is now unwound to the call that created the mock, however long it is
  (`vi.fn().mockReturnValue(x).mockName('y')`), which mostly shows up in
  `prefer-create-spy-from-class` — it counts direct property values and never walked the subtree.

- **`prefer-provide-auto-spy` stops recommending a call that does not compile.** It named
  `provideAutoSpy(Token)` for everything, and on an `InjectionToken` that is wrong: `provideAutoSpy`
  reads a class prototype and a token has none, so the right call is `provideAutoSpyForToken` —
  which the message had never heard of. Three batches reported it independently, and it was not a
  rare corner: 6 of 8 reports in one, 3 of 12 and 2 of 5 in the others. The rule now tells the two
  apart, by the declaration where `new InjectionToken(…)` is within the resolver's reach and by the
  `SCREAMING_SNAKE_CASE` spelling otherwise, and the class message names the token form as well —
  the two are never interchangeable, so guessing silently would have been worse than saying both.
  The token message also carries the seed that the first use of it needs:
  `provideAutoSpyForToken(LOGGER, { channel: vi.fn().mockReturnThis() })`, without which a
  constructor doing `inject(LOGGER).channel('auth').debug('…')` dies on `undefined` before the spec
  runs a line.

- **`prefer-create-spy-from-class` no longer flags its own fix.** An object of `vi.fn()`s handed to
  one of this library's factories — `createAutoMock<T>({ send: vi.fn(), abort: vi.fn() })`,
  `mockDeep<T>({ api: { load: vi.fn(), save: vi.fn() } })` — is a *seed*, and there is no other form
  it could take: it was reported all the same, so replacing a hand-rolled double as the rule asks
  produced a fresh violation of the same rule. At `error` level that stops the work, and the only
  way past it is an `eslint-disable` over correct code. Anything inside a call to `autoMocked`,
  `createAutoMock`, `createMock`, `createSpyClass`, `createSpyFromClass`, `mockConstructor`,
  `mockDeep`, `provideAutoSpy` or `provideAutoSpyForToken` is now left alone, at any depth.
  `prefer-provide-auto-spy` was checked for the same trap and does not have it: a `useValue` built
  by a factory is a call rather than an object literal, which it already ignores.

- **`no-expect-in-subscribe` reports once per `subscribe`, with the assertion count.** It counted
  `expect` calls, so one file produced 44 messages for 23 places — which doubles the apparent size
  of the job when a migration is triaged by rule counts, and every one of those messages named the
  same rewrite.

- **`no-object-define-property` names the helper the descriptor asks for.** The message listed
  `mockReadonlyProp` / `mockValueProp` for every shape, including
  `Object.defineProperty(host, 'offsetHeight', { get: () => 1000, configurable: true })` — which is
  literally `mockReadonlyPropGetter`. It now maps the descriptor to the helper (`value` →
  `mockValueProp`, `get` → `mockReadonlyPropGetter`, a `get`/`set` pair → `mockAccessorsProp`, a
  signal-valued property → `mockReadonlyProp`), and the suggestion covers the getter form as well
  as the value one. A `configurable` key alongside is fine — restoring configurability is the point
  of the change — and anything else is reported without a suggestion.

- **`setupAutoSpy({ strayRejections: true })` no longer reports a failure twice.** An `async` test
  that fails an assertion leaves its own `AssertionError` in two places: the runner reports the
  failed test, and under some zone patches the same error also arrives as a rejection nobody
  handled. A red run then printed two messages per failure, and the first thing a reader does with
  the second one is go looking for a defect that is not there. The teardown step now reads the
  errors the runner has already attributed to the test that just finished — `task.result.errors`,
  populated by the time `afterEach` runs — and drops a captured rejection that is the same object,
  or carries the same message and stack. What survives is what the check is for: the rejections that
  fail no test at all.

- **`prefer-inject-spy` reads the two-step form too.** It used to see only
  `vi.spyOn(TestBed.inject(X), 'm')`; the same mistake spelled over two lines —
  `const events = TestBed.inject(EventsService); vi.spyOn(events, 'announce')` — went unreported,
  which was found with both forms on adjacent lines of one file and only the first of them flagged.
  The variable is resolved through the parser's scope manager, so the rule still leaves alone
  anything it cannot pin down: a name bound by an import or a parameter, a `let` declared without an
  initialiser, one initialised from something other than `TestBed.inject`, and one assigned again
  anywhere in the file — by the `spyOn` it holds whatever that assignment put there.

## [3.4.0] - 2026-08-29

### Added

- **`setupAutoSpy({ pruneMockRegistry: true })`** — keeps `@vitest/spy`'s registry of every mock ever
  created down to the mocks that outlive a file. `vi.fn()` and `vi.spyOn()` add what they create to one
  module-level `Set`, because that is what `vi.clearAllMocks()` walks, and no API takes anything out
  of it again. With `isolate: true` the module is re-evaluated per file and the set starts empty; with
  `isolate: false` it is evaluated once per worker and only grows, so `clearMocks: true` walks every
  mock of every file already run **before every single test**, and the worker's heap holds all of them
  at once — with their recorded arguments, and through those whole component trees. The set is not
  exposed, so it is taken from the one thing that iterates it: `Set.forEach` hands its receiver to the
  callback, so `vi.clearAllMocks()` under a briefly patched `Set.prototype.forEach` reveals it, and the
  capture is verified against a probe mock — without a match nothing is pruned, because a slower run
  beats a broken one. The half that is easy to get wrong is what must **not** go: dropping a mock means
  `clearMocks` can no longer see it, which is harmless for one that dies with its file and a bug for the
  module-level `vi.fn()` in a shared `*.mock.ts` that six spec files import — the first file to import
  it creates it, a naive prune drops it when that file ends, and the file that happens to run second
  then fails on calls its predecessor made. Read as flakiness, because which file is first is the
  runner's choice. So the split is drawn where it is observable: what exists when a file's hooks start
  was created while the module graph was being evaluated and is kept, everything added afterwards
  belongs to that file and goes when it ends. `trackMockRegistry()` installs it on its own,
  `keepMockRegistered(mock)` marks the one case the split misses (a module loaded by a dynamic
  `import()` inside a test), and `getMockRegistrySize()` reports what is left. Off by default: it
  reaches into a set the runner does not expose.

## [3.3.0] - 2026-08-29

### Added

- **`setupAutoSpy({ strayRejections: true })`** — turns a promise rejection zone.js swallowed into a
  failed test. zone.js replaces the global `Promise`, and a rejected `ZoneAwarePromise` nobody
  handled is drained into `console.error` and no further: it never reaches
  `process.on('unhandledRejection')`, the channel Vitest listens on, so the runner is never told and
  the file still exits 0. An assertion that dies inside a `.then()` therefore prints to stderr and
  leaves its test green — as does an `async` helper called without `await`, and a `TypeError` thrown
  inside an `import('…').then(…)` in production code. In the migrated Angular monorepo this came
  from — 1688 spec files, 11 587 tests, green, exit 0 — that one shape was hiding **six real
  defects**, two of them assertions that were simply false. The option claims the hook zone.js
  leaves free under Node and jsdom (`Zone[Zone.__symbol__('unhandledPromiseRejectionHandler')]`),
  chaining to whatever was already there rather than replacing it, and fails the test the runner was
  in when the rejection surfaced. Off by default, because it needs zone.js already loaded — this
  package never imports it, so a zoneless project is untouched and the call throws rather than
  pretending to watch. Deliberately **not** a `process.on('unhandledRejection')` listener: Vitest's
  own handler bails out as soon as a second listener exists, so adding one would *silence* the
  native rejections the runner already fails a run for. `trackStrayRejections()`,
  `countStrayRejections()` and `flushStrayRejections()` are exported for a suite that wants the
  check somewhere narrower.

- **`no-floating-assertion`** — a ninth ESLint rule, `error` in `configs.recommended`, and the
  static half of the same failure. It flags an `expect()` inside a `.then()` / `.catch()` /
  `.finally()` callback whose chain is a bare expression statement: nothing awaits it, returns it,
  assigns it or passes it on, so the test ends before the callback runs and the assertion never runs
  at all — the test passes whatever it claimed, including claims that are false. It walks to the top
  of the chain before deciding, so the first callback of `p.then(a).catch(b)` is not cleared by the
  second having a consumer, and it reads only the *immediately* enclosing callback: awaiting the
  chain revives an `expect` sitting directly in the `.then()`, but not one parked in a
  `subscribe()` inside it, and reporting only what the fix repairs keeps the message honest.

## [3.2.0] - 2026-08-28

### Added

- **`setupFakeTimers(config?, { betweenTests })`** — keeps the clock fake in the gaps between tests,
  not only during them, which is what Jest's `fakeTimers.enableGlobally` did. Arming in `beforeEach`
  alone does not reproduce it: a `beforeAll` inside a **nested** `describe` runs after the previous
  test's `afterEach`, so a block that prepares its samples there — driving an animation clock with
  `vi.advanceTimersByTimeAsync`, say — fails with `A function to advance timers was called but the
  timers APIs are not mocked`, in a set whose own tests never touch a timer. Off by default, because
  a scoped call belongs to its `describe`; `setupAutoSpy({ globalFakeTimers })` turns it on, and the
  fakes come off in `afterAll` so they never outlive the file.

### Changed

- **The `vitest-auto-spies` alias is published by CI**, from both release paths, right after the
  canonical package reaches npm (`.github/workflows/publish-alias.yml`). The step re-checks that the
  generated directory matches `package.json`, refuses to publish before the package the alias
  depends on is on npm, and skips a version that is already there — so it is safe to re-run, and it
  can be run on its own to catch up a version released before it existed. Publishing by hand is what
  let the alias sit at 1.9.3, two majors and four entry points behind.

- **CI runs `npm run test:zone` and `npm run alias:sync:check`.** `vitest-auto-spy/zone` is the only
  entry that touches zone.js and no other suite loads any of it, so `fakeAsync` / `waitForAsync` were
  verified locally and nowhere else.

- **`installProxyZonePatch({ scope })`** — `'shared'` (the new default) runs every test and hook body
  of the run through one proxy zone, which is what Angular's own jasmine patch does: a component
  built in `beforeEach` schedules from its constructor, and the `tick()` inside the `fakeAsync` test
  has to see those timers. `'callback'` keeps the previous fork-per-callback behaviour, which is what
  `test.concurrent` needs — two callbacks in flight would otherwise swap the same `ProxyZoneSpec`
  delegate under one another.

- **`DeepPartial<T>` accepts the real value at every level**, not only a partial of it. The type is a
  mapping over host objects as well — `BuiltIn` can only list ECMAScript types, since naming `Node`
  or `NodeList` would put `lib: ["DOM"]` into the published `.d.ts` for `/node`, `/nestjs` and
  `/bun` — and a real `NodeList` had stopped being assignable to the mapping of itself
  (`createMock<MutationRecord>({ addedNodes: nodeList })`). Excess-property checking is unaffected: a
  key `T` does not have is still rejected at any depth.
## [3.1.0] - 2026-08-28

Everything below comes from one source: a 1688-spec Angular monorepo moving from Jest to Vitest
under the native `@angular/build:unit-test` builder. Each item is something that had to be written
by hand there, in more than one place, by more than one person.

### Added

- **`mockConstructor(factory, name?)` and `stubConstructor(target, key, factory)`** — a test double
  the code under test can call with `new`. This is the single most common failure of a Jest → Vitest
  move: `jest.fn().mockImplementation(() => instance)` served `new`, and Vitest only forwards `new`
  to a constructible implementation, so an arrow records the call, skips the body and hands back an
  empty object. What arrives is `TypeError: (cb) => {…} is not a constructor` with a stack in
  production code, or a green test for the wrong reason. `mockConstructor` stays a full runner mock
  (matchers, `mockClear`), collects `instances`, throws by name if it is ever called *without* `new`,
  and refuses a factory that returns a primitive (which `new` would discard). `stubConstructor`
  installs it through `mockValueProp`, so `restoreMockedProps()` puts the real constructor back.
- **`flushEventLoop(turns?)` and `settleDynamicImport(load, turns?)`** — real event-loop turns while
  the timers are faked, without touching the clock. `await Promise.resolve()` never advances a
  dynamic `import()` or a native `async` function inside a dependency, and `setTimeout` is the fake
  one; the working alternative, `vi.advanceTimersByTimeAsync(0)`, reads as "move the timers" in a
  test that has no timers and gets deleted as noise.
- **`stubAbortController()`** — a realm-consistent `AbortController` / `AbortSignal`, so
  `addEventListener(…, { signal })` works under jsdom. The failure it removes,
  `TypeError: 'addEventListener' called on an object that is not a valid instance of EventTarget`,
  is raised by jsdom, caused by Node's fetch globals and triggered by zone.js, and names none of
  them.
- **`mutationRecord(target, init?)` and `resizeEntry(target, rect?)`** — the missing counterparts of
  `intersectionEntry`. A `MutationRecord` cannot be written as an object literal at all
  (`addedNodes` is a `NodeList`), and the obvious `DocumentFragment` construction **moves** the
  nodes, tearing them out of the fixture under test; this one moves nothing.
- **`stubIntersectionObserver({ autoEmit: true })`**, `stubObserver(name, { autoEmit })`, and
  `observers.last.options`. `autoEmit` reproduces the Jest-era global mock that reported everything
  as visible synchronously from `observe()` — without it, a whole ported suite silently asserts on
  components that never loaded their data. `options` exposes the init object, so a spec can assert
  "one observer per unique root margin" instead of counting constructions.
- **`autoMocked<T>(overrides?)`** — `createAutoMock` typed as `T & Spy<T>`, for a collaborator that
  is passed as an argument rather than injected (a logger, a reporter, a telemetry client) and has to
  satisfy `T` at the call site and expose spy helpers at the assertion.
- **`setupAutoSpy({ globalFakeTimers })`** — Jest's `fakeTimers.enableGlobally`, which Vitest has no
  setting for, with both ends guarded so a spec that drives the clock itself does not hit a second
  `vi.useRealTimers()`.
- **`mockSystemTime`, `withSystemTime`, `mockNow`, `useCountingClock`** (from `/setup`). Clock
  control that survives fake timers being re-installed around every test: `vi.useFakeTimers()`
  installs a fresh `Date` each call, so a `beforeAll` patch of `Date.now` is left on an object
  nothing reads, and the naive undo re-attaches a dead clock's `now` to the live one.
  `useCountingClock` makes `Date.now()` count, which is the only way to express an expectation about
  *order* or *duration* under a frozen clock.
- **`overrideAutoSpy(Token, config?)` and `overrideComponentProvider(Component, Token, config?)`**
  (from `/angular`) — for a dependency a component declares in its own `providers`, which a
  testing-module provider cannot replace. They also remove two silent no-ops:
  `overrideProvider(X, provideAutoSpy(X))` passes a provider where `{ useValue }` is expected and is
  ignored without a warning, and `overrideProvider` never reaches a component the TestBed compiler
  was not given.
- **`assertNgModuleScopes(...modules)`** (from `/angular`) — names the module when an AOT test bundle
  has stripped `ɵɵsetNgModuleScope`, so `imports: [DirectivesModule]` contributes nothing. It
  otherwise reports as `NG0303`, `NG0301`, `NG0304` or as complete silence, none of which mentions a
  module.
- **`registerFocusMatchers()` / `expect(el).toHaveFocus()`** (from `/setup`) — distinguishes the
  three causes a focus assertion actually has: the expected element does not exist, focus is still on
  `<body>`, or focus is elsewhere. The two idioms it replaces fail with two giant DOM dumps or with
  `expected false to deeply equal true`.
- **`injectSpy` accepts an `InjectionToken`**, not only a class, and **warns when the injector hands
  back a plain instance** rather than an auto-spy — a provider the spec forgot to register is
  otherwise found when `.mockReturnValue(…)` is called on the real method, or, for a class with no
  private members to make the types disagree, never. Once per token.
- **`asInstances(...spies)`** — `asInstance` for a whole argument list. One wrapper per argument is
  not merely longer, it is *discovered* one argument at a time: TypeScript stops checking a call at
  the first argument that does not fit, so a factory taking five spies reports one `TS2345`, and the
  next only after the previous is fixed and `tsc` is run again.
- **`Spy<T, { overload: 'first' }>`, `asSpy<T, Options>`, `Overload<F, N>`.** `Parameters` and
  `ReturnType` read the **last** signature of an overloaded method — on a generated API client
  (`ng-openapi-gen`, `openapi-generator`) that is `observe: 'events'`, the one nobody calls, so
  `nextWith(body)` stops compiling and demands an `HttpEvent<T>` with nothing in the message about
  overload order.
- **`createMock` / `createAutoMock` take a deep partial.** `Partial<T>` is one level, so a fixture
  for a tree the test reads one leaf of — a config object, an account token, a route snapshot — cost
  one call per level and the ability to name each nested type. What matters is preserved: a key `T`
  does not have is rejected **at any depth**, which is the check `as T` throws away and the reason a
  renamed field goes unnoticed.
- **`returns` in the spy configuration** — `provideAutoSpy(X, { returns: { getProducts: of([]) } })`.
  Without it the value needs a second statement in every `beforeEach`, and the shortcut people take
  instead is an exported `const` provider, which under `isolate: false` is one set of spies shared by
  every file that imports it. Installed through the mock adapter, so it works on all three runners.
- **`narrow(value, guard)`, `narrow.byKey(value, key)`, `narrow.observable(value)`** — the branch of a
  union a test knows it got. The two alternatives are an assertion (a lie the compiler then stops
  checking) and a hand-written `if (…) else throw` per site; this one prints the shape the value
  actually had, which is the only thing that makes it cheaper than the assertion.
- **`withOverrides(model, overrides?)`** — a fixture from a model instance whose getters survive.
  `{ ...model, flag: true }` drops every accessor (spread copies own enumerable properties);
  `Object.assign(new Model(), fields)` keeps them live, so each runs against a half-filled instance
  and throws from inside the model. This reads them once, while the model is whole.
- **`compareTestRuns(baseline, current, root?)`** — whether a migration lost a test. Counters cannot
  answer it: a file can lose a whole suite while a flake elsewhere starts passing, and the totals
  match. The answer is the symmetric difference of two sets of `file::full name`, from the JSON
  report both runners write.
- **`createDirectiveHost({ template, scope, props })`** and
  **`registerDirectiveMatchers()` / `toHaveDirectiveApplied`** (from `/angular`) — a host for a
  directive under test that is correct for the compiler *and* for the TestBed. `imports` on a
  `@Component` is resolved by AOT and baked into `ɵcmp`; `imports` on
  `TestBed.configureTestingModule` is resolved at runtime from `ɵmod`, which a test bundle leaves
  empty — so the same line is alive in one place and dead in the other, and a `standalone: false`
  host declared in a spec is compiled outside any scope at all.
- **`setupAngularTestEnv`, `installPerTest`, `guardGlobals`** — see above.
- **Two more lint rules**: `no-mocked-for-spy` (a variable declared as Vitest's `Mocked<T>`, whose
  assignment then fails with a list of private field names) and `no-done-callback` (Vitest passes a
  `TestContext`, so `done()` throws inside a promise nobody awaits and the test **passes** having run
  almost none of its body).
- **`stubMediaElement(options?)`** — a `<video>` / `<audio>` that answers. jsdom implements the media
  elements as a shell (`play()` throws, `duration` is `NaN` behind a setter-less accessor,
  `canPlayType()` says `''` to everything, `readyState` never leaves 0, `error` is not on the
  prototype), so every player, advertising or subtitle suite writes the same forty lines of
  `Object.defineProperty` against the prototype — and leaks them into the next file. Two things the
  hand-written version gets wrong are what this is for: the state is **per element** (one closed-over
  `duration` reports the same length for the ad and for the content, which is the pair the spec exists
  to tell apart), and `set()` **fires the event** the browser would (`durationchange`, `timeupdate`,
  `ended`, `error`, `loadedmetadata`) instead of only moving the field, which leaves the component on
  its initial state while the assertion reads the new value off the element.
- **`assertMocked(namespace, options?)` and `moduleNamespace(exports, options?)`** — the two halves of
  "the module mock did nothing". `vi.mock()` is the one piece of a ported suite that fails *silently*:
  under a bundler a workspace alias or a barrel is already inlined when the mock would be installed,
  and under `isolate: false` a module already in the worker's graph keeps whichever mock got there
  first. `assertMocked` turns both into a failure at the line that assumed the mock, naming the
  specifier. `moduleNamespace` produces the `{ …exports, default, __esModule }` shape that the
  `mod.default ?? mod` interop probe of any CJS-and-ESM dependency looks for — without it the factory
  fails as `No "default" export is defined on the mock`, thrown from inside that dependency.
- **`flushEventLoopUntil(isDone, options?)`** — real event-loop turns until a condition holds, with a
  budget. The shape behind every hand-rolled "settle" helper (a `resource()` leaving `loading`, a
  chunk becoming reachable): written by hand it is a fixed turn count tuned by trial, which always
  waits the maximum and breaks again as soon as a dependency adds a hand-off. A condition that never
  holds fails naming what was waited for, instead of hanging until the runner's timeout blames the
  file.
- **`diffByField(actual, expected)`** — which field of an array of records moved, and in how many
  elements. The runner collapses objects, so nine collected events against nine expected ones report
  as `expected [ { event_timestamp: 1, …(5) }, …(8) ] to deeply equal [ { …(6) }, … ]` — and the
  answer is normally "one field moved in all of them", which the message cannot say. It reports
  `actual 1 everywhere, expected 2, 3, 4, …`, the signature of a frozen clock or a constant id.
- **`setupAutoSpy({ guardGlobals })`** — names the test that redefined a property of `globalThis` /
  `document` / `navigator` as **non-configurable**, which nothing can undo.
  `Object.defineProperty(document, 'cookie', { value })` defaults `configurable` to `false`; under
  per-file isolation that is harmless, and under `isolate: false` it is a mine that fails a *later*
  file, in some library, every other run. Exported as `guardGlobalPatches(reaction)` too.
- **`installPerTest(install)`** (from `/setup`) — re-installs a stub before every test of the block
  and hands back a reader for the current handle. Every stub here is restored away after each test,
  so one installed at `describe` level or in a `beforeAll` is gone from the second test on — and the
  failure is an assertion about the component, with the stub ten lines above it apparently in force.
  The same ordering bites from the other side: a setup file's root `beforeEach` runs *before* a
  file's own hooks, so a `beforeAll` in a spec loses to it silently.
- **`setupAngularTestEnv({ zoneless, initZone, initZoneless })`** (from `/angular`) — zone and
  zoneless spec files in one worker. `initTestEnvironment` may be called once per platform and, under
  `isolate: false`, the platform lives for the whole run, so a repository migrating to zoneless
  gradually fails on the second file in the other mode with `Cannot set base providers because it has
  already been called` — naming neither file. Vitest's `test.projects` does not help: nothing promises
  a worker serves files of one project. The initialisers stay the caller's.
- **A sixth lint rule, `no-shared-module-level-mock`** — an *exported* value holding `vi.fn()`s, which
  under `isolate: false` is one set of spies for the whole worker, registered against whichever file
  imported first and out of reach of every other file's `clearMocks`. The rule stops at every function
  boundary, so the factory form — the fix — is not flagged along with the problem.

### Changed

- **The `vitest-auto-spies` alias package is generated, not hand-written** (`npm run alias:sync`,
  checked by `npm run check`). Hand-writing it had let it drift to a release behind, with no
  `/bun-angular`, `/setup`, `/zone` or `/eslint-plugin`, and with a `require` condition on entries
  that are ESM-only — one that resolves to an ESM file and throws `ERR_REQUIRE_ESM` on every Node
  below 22.12. The alias now mirrors the canonical `exports` map exactly: same subpaths, CJS only
  for `/node` and `/eslint-plugin`, same peer ranges, same version. Publishing it stays a manual
  step after the canonical release — see `CONTRIBUTING.md` → Releasing.

### Fixed

- **`Spy<T>` collapsed to `never` for a method whose return type could not be read.** A generic
  method with a conditional return type — `get<K extends keyof this>(k: K): this[K] extends
  Stringified<infer R> ? R : never`, which is the shape of every typed configuration service — does
  not match `(...args: any[]) => infer ReturnType`, so the helper bundle took its false branch and
  `Method & Mock & never` annihilated the member. What the user saw was `Property 'mockReturnValue'
  does not exist on type 'never'`, with nothing anywhere naming the method or the return type. The
  fallback is now the synchronous helper bundle, and every return-type comparison is made on tuples
  (`[X] extends [Y]`) so that a return type that *does* resolve to `never` cannot distribute into one
  either.
- **`gettersToSpyOn` / `settersToSpyOn` could not name a signal-valued getter — which is most of
  them.** The element type was "keys whose value is not callable", and `Signal<T>` is
  `(() => T) & { … }`: callable. For a service whose readonly state is all signals (`get isCompactMode():
  Signal<boolean>`) the list had *no* valid member, and the failure read `Type 'string' is not
  assignable to type 'never'` — 34 of one shard's 51 type errors. Whether a member is an accessor is
  a fact about its descriptor, not about the type of the value, so any string key may now be named.
  What is checked instead, at runtime, is the case that is unambiguously a mistake: naming a
  **method**, which installs a spied accessor over it and takes the method away.
- **The `mock*Prop` helpers rejected a real value when handed the `Spy<T>` they are meant for.**
  `injectSpy` / `asSpy` is the documented way to reach a service, and on that object a signal-valued
  member is typed `Signal<T> & Mock & …` — so `mockReadonlyProp(spy, 'state', signal(x))` could not
  type-check, and the spec had to keep the instance under a second name purely to patch it. The value
  is now checked against the member's own type.

### Documentation

- `AGENTS.md` gains two sections — "Waiting: four queues, and which tool drives each" and "Doubles
  for what the code builds itself" — and thirteen new rows in the error → fix table, including the
  `Spy<T>` ↔ `T` compiler errors by code (`TS2352` → `asSpy`, `TS2739`/`TS2740`/`TS2345` →
  `asInstance`), `Mocked<T>` vs `Spy<T>`, and the generic-class `any` that surfaces as an
  `AddPromiseSpyMethods` mismatch eight levels deep.
- New guidance on patching **DOM object** properties with `mockValueProp` (the three ways the
  hand-written `Object.defineProperty` goes wrong, including the accessor-on-the-prototype case),
  on shared fixtures having to be **factories** under `isolate: false`, on Vitest's `afterEach`
  ordering differing from Jest's, and on installing observer stubs in `beforeEach` rather than
  `beforeAll`.
- The migration guide now states plainly which `jest.*` calls have **no** Vitest equivalent
  (`jest.requireMock`, `jest.replaceProperty`, `fakeTimers.enableGlobally`, `jest.spyOn(global,
  'Date')`, a `jest.fn()` used with `new`) and that `vi.mock()` of a bundled barrel is a silent
  no-op.
- New pages: "Constructor doubles", "Waiting and the clock", "Media element stub" and "Module
  mocks"; the "Patterns that hold up" page gains "An array assertion that says nothing".

### Added — `vitest-auto-spy/zone`

- **`fakeAsync` and `waitForAsync` work on Vitest.** `zone.js/testing` patches jasmine, mocha and
  jest; Vitest is not among them, so in an Angular project on Vitest *every* `fakeAsync` fails with
  `Expected to be running in 'ProxyZone', but it was not found`. One package does something about it
  today (`@analogjs/vitest-angular`), which a project moving to the native `@angular/build:unit-test`
  builder loses along with Analog. Importing `vitest-auto-spy/zone` runs every test and hook body
  inside a forked proxy zone. It needs `test: { globals: true }` — the patch replaces the runner
  globals, and an imported `it` is a module binding nothing can reach.
- **zone.js is a `devDependency` of this package and nothing else** — not a dependency, not an
  optional peer. The entry imports none of it (it reads `globalThis.Zone`, which the consumer has
  loaded, and says so plainly when it has not), no other entry reaches the module even transitively,
  and `dist/zone.js` is self-contained. A zoneless project gets no zone code and no zone install.
  This is recorded as an invariant in `AGENTS.md`, because a convenient re-export from the root would
  quietly break every zoneless consumer.
- Three details are what make the patch not break the runner, and each was a failure in *other
  people's files* when it was written by hand: the wrapper declares **no parameters** (Vitest reads
  `fn.toString()` to find fixtures), it carries the original `length` and `toString`, and `it` is
  **proxied** rather than replaced, so `it.each(table)(…)` keeps the receiver its implementation
  reads.

## [3.0.0] - 2026-08-26

### BREAKING CHANGES

- **The `vitest` peer range is now `>=2.1.0`** (was `>=1.0.0`). The typed
  `spy.method.mock.settledResults` surface comes from Vitest's own `Mock` type, and `@vitest/spy`
  only grew `settledResults` in 2.0 — on Vitest 1 that documented surface never type-checked, so the
  old range claimed a version the types could not serve. 2.1 rather than 2.0 because the 2.x line
  effectively *is* 2.1 (2.0.x is ~0.3% of Vitest installs against 2.1.x's ~10%). Nothing in the
  shipped code changes: there are no version branches to delete, so `dist/` size, runtime and memory
  are untouched — this is the supported range catching up with what the types actually require.
  Vitest 1 users: upgrade Vitest, or stay on `vitest-auto-spy@2.0.x`.

## [2.0.3] - 2026-08-26

### Changed

- **A spy no longer allocates its `calledWith` machinery until something configures it.** Every
  function spy used to be born with two `calledWith` chains — an object plus an argument map each —
  and the overwhelming majority of spies never configure either. They are now built on first use, so
  a materialised spy sheds ~560 B: 2000 spies over a 40-method class drop from 417.3 MB to 372.7 MB
  of heap, about 11%. Nothing changes when a spec does use `calledWith`; the chain is then built
  exactly as before. `resetAutoSpy()` now drops the chains instead of replacing them with empty maps,
  so a reset spy is back to a fresh spy's footprint. On the dispatch path the same change removed a
  `{ found, value }` object that was allocated on every call of a configured spy purely to carry a
  boolean — an object argument matches in 2.64 µs instead of 2.82 µs.

### Fixed

- **`require('vitest-auto-spy/node')` was handed ESM type declarations.** The two subpaths that ship
  CommonJS listed a single `types` key for both conditions, pointing at the `.d.ts`. In a
  `"type": "module"` package that makes TypeScript's `node16` resolution read an ESM declaration file
  for a CommonJS import and report the types as masquerading — while the emitted `.d.cts` files were
  published and referenced by nothing. Both subpaths now carry per-condition `types`.

## [2.0.2] - 2026-08-26

### Fixed

- **The release workflow tagged a version it never published.** `npm version` was called inside a
  command substitution to read the new number back, but this package defines a `version` lifecycle
  script, so npm printed that script's banner (`> vitest-auto-spy@x.y.z version`) before the tag
  name. The multi-line `key=value` that produced was rejected by `$GITHUB_OUTPUT` with
  `Invalid format '> version'` — and the step failed *after* `git push --follow-tags` had already
  run. v1.13.0, v2.0.0 and v2.0.1 were therefore tagged on GitHub while the publish and release steps
  never ran, leaving npm on 1.12.0. The version is now read back from `package.json`, the way the
  publish step already did.

## [2.0.1] - 2026-08-26

### Changed

- **The published package is roughly half the size** — `dist/` 625 kB → 241 kB, tarball 187 kB →
  108 kB, 74 files → 54. CommonJS now ships only for `vitest-auto-spy/node` and
  `vitest-auto-spy/eslint-plugin`; every other subpath is ESM-only. Nothing that worked stopped
  working, because the removed output could not be loaded in the first place: Vitest refuses to be
  required (`Vitest cannot be imported in a CommonJS module using require()`), so eight of the twelve
  `.cjs` files threw on their own first line. The four that did load were not usable together
  either — esbuild cannot code-split CommonJS, so each `.cjs` carried a private copy of the
  `MockAdapter` / `ObservableSupport` registries and `require('vitest-auto-spy/rxjs')` alongside
  `require('vitest-auto-spy/node')` still failed with "Observable spies require rxjs". The two
  survivors are the two that are self-contained and genuinely reachable: a `node --test` suite
  written in CJS, and a CommonJS `eslint.config.cjs`. Separately, `bun-angular` moved into the same
  ESM pass as every other entry, so it shares the emitted chunks instead of inlining its own copy of
  the core (45 kB → 8 kB of JS, 43 kB → 7 kB of types). Subpaths that lost their `require` condition
  resolve through `default`, so a bundler asking for `require` still finds the ESM file rather than
  failing resolution.

### Fixed

- **`vitest.shared-env.config.mts` carried configuration Vitest 4 ignores.** It set
  `poolOptions: { threads: { singleThread: true } }`; `test.poolOptions` was removed in Vitest 4,
  which logged `was removed in Vitest 4` on every run and dropped it. The top-level
  `fileParallelism: false` already forces `maxWorkers` to 1, so the shared-environment run was
  correct — it just also printed a deprecation on every invocation.

- **The benchmark compared the lazy spy path against itself.** `bench/auto-spy.bench.ts` wrote its
  "eager" case as `createSpyFromClass(WideService)` with no configuration, and `lazySpies` defaults
  to `true` — so both branches were lazy and the reported "1.79x faster than lazy" was noise
  (±84% rme) guarding nothing. It now passes `lazySpies` explicitly on both sides and sweeps class
  width against how many methods a test actually calls, which is the trade the default is making.
  Measured that way, lazy wins from 1.8× (10 methods, 2 called) to 7× (40 methods, 3 called) and
  gives back ~10% only when a single test calls every method.

## [2.0.0] - 2026-08-26

### BREAKING CHANGES

- **`methodsToSpyOn` now adds instead of restricting**, which is what `jest-auto-spies` always did
  and what this library documented itself as being compatible with. Up to v1 an explicit list
  replaced prototype discovery, so a spec that named two methods silently lost every other one. The
  failure surfaced far from the cause — `TypeError: this.flags.readJsonFlag is not a function` inside
  a component constructor, with no line of the stack pointing at the spy configuration in the spec.
  In one migrated codebase a single component went from 147 failing tests out of 147 to 4 once the
  option was reinterpreted; across two independent projects the same option had been worked around
  739 and 572 times respectively.

  The exhaustive whitelist is still available, under a name that says what it does:

  ```diff
  - createSpyFromClass(ApiService, { methodsToSpyOn: ['get', 'post'] });   // v1: only these two
  + createSpyFromClass(ApiService, { onlyMethodsToSpyOn: ['get', 'post'] }); // v2: only these two
  ```

  **What to do.** If you migrated from `jest-auto-spies` and never thought about this option, do
  nothing — your specs now behave the way they did under Jest. If you relied on the restriction,
  rename the key to `onlyMethodsToSpyOn`; the array shorthand
  (`createSpyFromClass(Service, ['a', 'b'])`) is additive too and becomes
  `{ onlyMethodsToSpyOn: ['a', 'b'] }`. A grep for `methodsToSpyOn` finds every site, and leaving
  one un-renamed spies on more than before rather than less — noisier, never broken.

  `instanceMethodsToSpyOn` is unchanged and now behaves identically to `methodsToSpyOn`; the two
  differ only in what their names tell a reader. Prefer it in new code.

- **Lazy method spies are now the default for every factory**, not just for `provideAutoSpy`. A
  method becomes a spy on first access instead of all of them being built up front. On a forty-method
  class where a test touches two, holding two thousand spies costs **27 ms and 35 MB** instead of
  **257 ms and 425 MB** — nine times the speed, a twelfth of the memory. The reverse case, a test
  that calls every method, pays 5% in time and 1% in memory for the accessor indirection, and that
  asymmetry is why it is a default rather than a choice.

  Enumeration is unaffected — the placeholders are enumerable accessors, so `Object.keys`, spread and
  snapshots see the same keys, and `vi.isMockFunction`, `calledWith`, `resetAutoSpy` / `clearAutoSpy`
  all behave as before. What changes is the property *descriptor* of an untouched method: a getter
  rather than a value. A spec asserting on `Object.getOwnPropertyDescriptor(...).value` before
  touching the method needs `{ lazySpies: false }`.

  `provideAutoSpy` no longer forces the flag on, since the core does it — the Angular entry lost a
  wrapper function and the two paths are now the same speed.

- **The unknown-method warning moved to `onlyMethodsToSpyOn`.** An additive list naming something the
  prototype does not have is the documented way to reach an instance-assigned callable, so warning
  about it would fire on correct code. Under a restricting list the same typo is destructive — it
  leaves the real method unspied — so that is where the warning belongs.

## [1.13.0] - 2026-08-26

### Added

- **`setupAutoSpy({ strayTimers: true })`** _(`/setup`)_ — cancel timeouts, intervals and animation
  frames that outlive the file that scheduled them. Under `isolate: false` a `setTimeout` a component
  never clears fires while a **later** file is mid-test, so the runner blames innocent code; the
  zoneless half is worse, because Angular's scheduler races a timeout against a frame callback and
  what surfaces is `Schedulers cannot synchronously execute watches while scheduling` or `signal read
  during notification phase`, again against the wrong file. The option wraps the four schedulers once
  per worker and sweeps in `afterAll`. `trackStrayTimers()` (idempotent, returns the undo),
  `cancelStrayTimers()` (returns how many it cancelled) and `countStrayTimers()` are exported for a
  suite that would rather fail on a leak than tidy it away; each takes an optional host, so a test can
  contain a stand-in instead of the real globals.
- **`runEffect(effectRef)`** _(`/angular`, `/bun-angular`)_ — run one `effect()` body on demand, with
  the signal values as they stand and without marking the effect clean. The alternative a project
  reaches for is replacing `effect()` via `vi.mock('@angular/core')`, which cannot work under the
  Angular unit-test builder: specs are bundled, `@angular/core` lands in a shared chunk, and
  substituting it re-enters that chunk mid-initialisation (`Cannot access '__vi_import_N__' before
  initialization`). Complements `flushEffects()`, which runs everything currently dirty — `runEffect`
  is for the effect whose trigger a spec replaced with a static signal, so it never becomes dirty. It
  reads Angular's reactive node, so it throws with "assert the result instead" if a future version
  moves the effect body.

- **Documentation written for AI agents**, because most tests are now written with one in the loop and
  a library an agent has to infer costs tokens on every task and produces the same mistakes each time:
  - **`AGENTS.md`, shipped inside the npm tarball** — readable at
    `node_modules/vitest-auto-spy/AGENTS.md` with no network, in the version actually installed. It is
    the compressed form of the docs, not a second copy of the README: entry-point table, the
    factory decision tree, the helper-per-return-type table, the configuration semantics (that
    `methodsToSpyOn` restricts while `instanceMethodsToSpyOn` adds), an **error→fix table**, and a
    do-not-write-this list covering the mistakes agents actually make — `let s: T = createSpyFromClass(T)`,
    `expect()` inside `subscribe()`, `Object.defineProperty` in a spec, `toBeTruthy()` on a signal.
  - **`llms.txt` and `llms-full.txt`** on the docs site
    ([`/llms.txt`](https://asdalexey.github.io/vitest-auto-spy/llms.txt),
    [`/llms-full.txt`](https://asdalexey.github.io/vitest-auto-spy/llms-full.txt)) — the
    [llmstxt.org](https://llmstxt.org) convention a crawler looks for at a docs root, so an agent
    fetches one page instead of scraping ten. Generated from the VitePress sidebar by
    `scripts/generate-llms-txt.mjs`, so a page missing from the sidebar is a **build error** rather
    than a silent omission, and checked in CI so the committed pair cannot go stale.
  - **A Claude Code skill and plugin** — `skills/vitest-auto-spy/SKILL.md` ships in the tarball, and
    the repository doubles as a plugin marketplace (`/plugin marketplace add ASDAlexey/vitest-auto-spy`).
    The manifests are version-synced to `package.json` by the `version` lifecycle script, so a bump
    cannot leave the skill advertising a release it does not describe.
  - **A "For AI agents" docs page** and a README section covering all of the above.
- **A "Spec patterns" page** _(docs site)_ — what a large Angular 22 zoneless suite (~370 spec files,
  on this library since early versions) actually converged on, with the frequencies, because the
  distribution is nothing like the API reference implies: `provideAutoSpy` in 371 files, `injectSpy`
  in 308, `mockReadonlyProp` in 127, `instanceMethodsToSpyOn` in 103, `observablePropsToSpyOn` in 79
  — and bare `createSpyFromClass` in only 41. It documents the canonical service spec, which signal
  helper to use for a dependency versus the class under test, the property-vs-method distinction for
  observables, and four traps that only appear at scale: reaching a **component-level** provider that
  `injectSpy` cannot see, why `vi.mock('@angular/core')` cannot work under the Angular unit-test
  builder, what an ngrx `rxMethod` needs beyond a bare mock, and timers that outlive their file under
  `isolate: false` and are then reported against an innocent one.
- **`@example` blocks on 38 public exports**, so the surface an agent reads most — `dist/*.d.ts`, on
  hover or on disk — teaches the call rather than only naming it.
- **`AGENTS.md` and the skill were reordered around that same measurement.** They led with
  `createSpyFromClass`, which is the least-used entry point in an Angular app; they now lead with the
  DI shape, promote `instanceMethodsToSpyOn` from a footnote to a top-5 option, and carry six more
  error→fix rows for the failures above — including the two that are reported against the wrong file
  (`Schedulers cannot synchronously execute watches while scheduling`, `signal read during
  notification phase`).

- **Observer stubs** _(core)_ — `stubIntersectionObserver()`, `stubResizeObserver()`,
  `stubMutationObserver()` and the generic `stubObserver(name)`, plus `intersectionEntry()` for the
  entry itself. A component constructs its observer internally and keeps it private, so the only
  handle a spec has is the global constructor; the version projects hand-roll goes wrong in two ways
  that this one does not. The stub is installed through `mockValueProp`, so `restoreMockedProps()`
  takes it off — a directly assigned `globalThis.IntersectionObserver` is inherited by the next file
  under `isolate: false` and fails it on something unrelated. And the instances live on the returned
  handle rather than a `static last`, which is shared mutable state that outlives the spec just like
  the stub does. `emit()` takes a batch, because a fast scroll delivers several entries in one call
  and code assuming one entry per call is a real bug worth reaching. Asking for `last` before the
  code under test constructed anything throws and says which of the two mistakes it is.
- **`mockSignalProp(object, prop, initial)`** _(`/angular`)_ — replace a signal-valued property with
  a real `WritableSignal` and get the handle back. Prototype discovery cannot see a `signal()` field
  (it is assigned on the instance) and `methodsToSpyOn` turns it into a function spy that answers
  `undefined`, so suites write the `signal()` + `mockReadonlyProp` pair by hand — measured at 46
  occurrences across three projects. The signal is Angular's own, so a `computed()` downstream
  recomputes and an `effect()` runs; a stand-in with a `set` method would satisfy `service.count()`
  and notify nothing, which is the failure the helper exists to prevent rather than cause.
- **`setupAutoSpy({ blockNetwork: true })`** _(`/setup`)_ — reject every `fetch`, naming what was
  requested. jsdom ships no `fetch`, so a component reaching for a remote asset is inert under it;
  happy-dom implements it and the same component issues real requests. Nothing asserts on them, so
  every test passes — and the runner aborts what is still in flight at teardown, those aborts arrive
  as unhandled rejections, and a run with 2257 green tests exits 1 with no test named. `blockNetwork()`
  is exported for suites that want it somewhere narrower.
- **`restoreTimerGlobals()` / `getWatchedTimerGlobals()`** _(`/setup`)_, wired into `setupAutoSpy()`
  by default and into `setupFakeTimers()` unconditionally.

### Changed

- **Every error and warning now ends with `Docs: <url>`** — a stack trace is read far more often than
  a README, by a person at 2am and by an agent on every failed run, and a message that names its own
  fix is the difference between repairing the test and guessing at it. Covers the missing mock
  adapter, the missing rxjs layer, a method not found on the prototype, `advanceTimers()` without
  fake timers, a `bun-angular` preload with no DOM package, an unresolvable `templateUrl`, a
  `mustBeCalledWith` violation and the duplicate-install report. The unknown-method warning also now
  points at `instanceMethodsToSpyOn`, which is what it usually means. Costs ~0.4 kB minzipped on a
  dev-only dependency.

- **A "How it works" page** _(docs site)_ — the two ideas the library rests on, spelled out for
  someone deciding whether to trust it with their suite. The runtime half: the prototype-chain walk
  that discovers method names, why it stops before `Object.prototype`, why names come from property
  descriptors rather than from reading them (a getter would execute), and why the class is never
  constructed — which is what makes a service with five constructor dependencies mockable without
  mocking any of them. The type half: the conditional type that reads a method's return type to
  decide whether it gets `resolveWith`, `nextWith` or `mockReturnValue`. It also names the single
  `as` in the core and explains why it cannot be removed. Sits in Core between `Installation` and
  `createSpyFromClass`; the README's short "How it works (and what it won't spy)" links to it.

### Fixed

- **`calledWith` no longer depends on the order an object literal was written in.** Argument matching
  builds a serialized key, and object keys went into it in insertion order — so
  `calledWith({ id: 1, name: 'a' })` did not match a call made with `{ name: 'a', id: 1 }`. The spy
  answered `undefined` and nothing in the failure pointed at the cause. Keys are now sorted at every
  depth, which also makes `mustBeCalledWith` mismatch messages stable rather than dependent on
  construction order. Array order is untouched — there the order is the value.

- **`setupFakeTimers()` no longer breaks a later file.** Two bugs in one helper. Its hooks were
  unguarded, so a suite that drives the clock itself — or a nested `describe` calling the helper
  again — reached a second `vi.useRealTimers()`, which leaves the environment without `clearInterval`
  and explodes during teardown of whichever file runs next. And uninstalling does not restore a
  global that was not an own property of the global object: under happy-dom `Date` is inherited from
  the realm, so `vi.useRealTimers()` **deletes** it, and with `isolate: false` the next file dies
  inside Vitest's own `useFakeTimers` with `Cannot read properties of undefined (reading 'now')`,
  naming a file that never touched a timer. Both hooks are now guarded, and the real globals —
  captured at import time, before any spec can fake them — are put back after each test. Only what
  went missing is restored, so a replacement a spec installed on purpose is left alone.

## [1.12.0] - 2026-08-26

### Added

- **`vitest-auto-spy/bun-angular`** _(new entry)_ — Angular's `TestBed` under `bun test`. Angular has
  no Bun integration of its own: Bun ships no DOM, and `@Component({ templateUrl: './x.html' })` is
  not an import, so the JIT compiler refuses to build the component ("Component X is not resolved").
  One preload closes both — it installs a DOM (`@happy-dom/global-registrator`, else `jsdom`, and
  nothing if one is already present), registers a `Bun.plugin` `onLoad` hook that inlines
  `templateUrl` / `styleUrl` / `styleUrls`, initialises a **zoneless** `TestBed` environment that
  resets after each test, and registers the Bun mock adapter:

  ```toml
  # bunfig.toml
  [test]
  preload = ["vitest-auto-spy/bun-angular"]
  ```

  `provideAutoSpy`, `injectSpy`, `renderShallow`, `createWithAutoSpies`, `stable` / `flushEffects`
  and the whole core behave exactly as on Vitest. `registerSignalMatchers` and the TestBed
  diagnostics family stay Vitest-only — they need the runner's `expect.extend` and suite-level hooks.
  The entry is ESM-only (it awaits its DOM registrar at the top level, which has no CommonJS form);
  Bun runs ESM natively, so nothing is lost. The building blocks — `registerDomGlobals`,
  `createJsdomRegistrar`, `createGlobalRegistratorRegistrar`, `copyWindowGlobals`,
  `inlineAngularResources` — are exported for a project that would rather compose its own preload.

- **A real Bun test suite** — `src/bun-tests/` runs the published API on the actual `bun:test`
  (core, rxjs layer, DOM registrars and Angular `TestBed`), where the Vitest suite could only drive
  the Bun adapter against a stub. CI gained a **Bun 1.4** job that runs it three ways — unflagged
  (one shared global), `--isolate` (Bun 1.4's fresh-global-per-file mode) and against the **built**
  `bun-angular` bundle used as a preload — on both `1.4.0` and `latest`.

- **`createMock<T>(partial?)`** _(core)_ — a plain, spy-free `T` built from the fields a test seeds,
  for the doubles the code under test only **reads**: DTOs, route snapshots, config objects. The
  counterpart to `createAutoMock`, which stays the answer for a collaborator you call and assert on
  (where an un-seeded property read returning a spy is the point, not a hazard). It is also the one
  place the `as` lives, so a suite under a `no-type-assertion` lint rule stops sprinkling
  `eslint-disable` over its fixtures; `Partial<T>` keeps the seeded fields type-checked.
- **`setupFakeTimers(config?)` / `advanceTimers(ms?)`** _(`/setup`)_ — the fake-timer boilerplate, and
  the bug inside it. `setupFakeTimers` pairs `vi.useFakeTimers()` with the `afterEach` restore a
  suite forgets — a clock left installed leaks into every later file in the same worker, surfacing as
  an unrelated test hanging on a `setTimeout` that never fires; `config` is forwarded verbatim to
  `vi.useFakeTimers()`. `advanceTimers` advances the clock **and** awaits the microtasks the timer
  callbacks queued (a resolved promise, an `await` continuation, an RxJS `delay()` handing control
  back), which a bare `vi.advanceTimersByTime()` leaves pending — the assertion then reads state from
  before the callback finished and fails like a race in the code under test. On real timers it throws
  a message naming the fix instead of failing deeper in with "timers are not mocked".

### Changed

- **The documentation site was rewritten end to end** — every `<!-- TODO: expand -->` stub is gone.
  The landing page leads with the four runtimes and Angular-on-Bun; `Installation` gained per-runner
  wiring (Vitest setup file, `bunfig.toml` preload, `node --test`) and a TypeScript section;
  `node:test` gained a runnable example and a table of where its native mock surface differs (most
  usefully: `spy.method.mockReturnValue` does **not** exist there, while
  `calledWith(...).mockReturnValue(...)` works everywhere); `createSpyFromClass` documents the
  `Spy<T>` shape, `accessorSpies`, `instanceMethodsToSpyOn` and the edge cases (inherited methods,
  abstract classes, constructors never running); the RxJS page documents marble-equivalent sequences
  and delay/timing semantics; and the React / Vue / Svelte / NestJS recipes and the migration guide
  are full walkthroughs rather than sketches. `comparison.md` gained a feature-by-feature matrix, a
  "where another library is the better answer" section, and dependency counts checked against npm.
  Every page now carries `title` / `description` frontmatter, so canonical links and OpenGraph tags
  are no longer empty.

### Fixed

- **`mockDeep` was unusable on `bun:test`** — every node handed its spy methods back with `this`
  still pointing at the Proxy, and Bun's `mock()` asserts `this instanceof Mock` inside
  `mockReturnValue` and friends, so `mock.a.b.mockReturnValue(1)` threw
  `Expected this to be instanceof Mock`. Methods are now bound to the underlying spy. Vitest was
  unaffected, which is why only a run on the real runtime could surface it.

## [1.11.0] - 2026-08-26

### Added

- **`renderShallow(Component, options?)`** _(`/angular`)_ — the `TestBed` sequence a component-heavy
  suite copy-pastes (`configureTestingModule` + `NO_ERRORS_SCHEMA` + `overrideComponent` with emptied
  `imports`, a blank template and no styles), as one call that returns a real `ComponentFixture`.
  Options: `providers` (incl. `EnvironmentProviders`), `imports`, `inputs` (signal inputs take the
  value), `keepTemplate`, `keepChildren`, `template`, `beforeCreate`, `detectChanges`.
  Measured on a private Angular 22 zoneless suite: converting three of its most expensive component specs took them from
  291 ms to 174 ms (1.7× overall; 2.1× and 1.8× on the two with a real child tree, 0.8× — slower —
  on a leaf component, where the per-test `overrideComponent` costs more than the subtree it removes).
- **`createWithAutoSpies(Class, options?)`** _(`/angular`)_ — build a service, store or pipe through
  real Angular DI with every unprovided token answered by a spy instead of a `NullInjectorError`.
  Constructor parameters and `inject()` fields both resolve; explicit `providers` win;
  `spies.get(token)` reads back what the instance actually used.
- **`stable(fixture)` / `flushEffects()`** _(`/angular`)_ — zoneless waiting. `detectChanges()` runs
  one pass and never flushes effects, so an assertion after it reads state that has not finished
  computing. `flushEffects` prefers `TestBed.tick()` (Angular ≥ 20) and falls back to
  `ApplicationRef.tick()`.
- **`expectEmission` / `expectEmissions` / `expectNoEmission`** — assert an Observable without a
  `subscribe` callback that may never run. The source is duck-typed, so these live in the core entry
  and pull in no rxjs, and the watchdog uses the timer functions captured at import time, so
  `vi.useFakeTimers()` cannot silence it.
- **`setupAutoSpy(options?)`** _(new `vitest-auto-spy/setup` entry)_ — one call for a project's test-run
  hygiene: `restoreMockedProps()` in a global `afterEach`, detection of a second copy of the library
  in the process (a duplicate install, or one install loaded as both ESM and CJS) with a report that
  says what to do, and opt-in `vi.restoreAllMocks()` for runs with `isolate: false`.
- **`enableTestBedDiagnostics(options?)`** _(`/angular`)_ — one line per spec file saying how much of
  its wall clock went into `TestBed` versus plain logic, and how many components it created. Also
  `instrumentTestBed`, `disableTestBedDiagnostics`, `getTestBedTiming`, `formatSpecTiming`,
  `reportSpecTiming`.
- **`vitest-auto-spy/eslint-plugin`** (new entry) — five flat-config rules that steer a suite onto
  these helpers: `prefer-provide-auto-spy`, `prefer-create-spy-from-class`, `prefer-inject-spy`,
  `no-object-define-property`, `no-expect-in-subscribe`. Every message links to the matching README
  recipe.
- **`registerSignalMatchers()`** _(`/angular`)_ — adds `expect(sig).toHaveSignalValue(value)`, which
  reads the signal and refuses anything that is not a zero-argument getter (unlike
  `expect(sig).toBeTruthy()`, which passes for every signal ever created).
- **`asInstance(spy)` / `asSpy(instance)`** — the two named views between `Spy<T>` and `T`, replacing
  the `as any` a mapped type forces at those boundaries. **`createSpyClass(Class, config?)`** — a spy
  that can be called with `new` (a `vi.fn()` refuses once it carries a `mockReturnValue`), recording
  `calls` and `instances`.
- **`countMockedProps()`** — how many `mock*Prop` patches are still applied.
- The property helpers (`mockReadonlyProp`, `mockReadonlyPropGetter`, `mockValueProp`,
  `mockAccessorsProp`, `restoreMockedProps`) are now exported from the **core** entry too. Nothing
  about them is Angular-specific; `vitest-auto-spy/angular` keeps exporting them unchanged.
- README gained a **"How to mock"** section: one recipe per thing a spec stands in for — a service
  behind DI, a service without DI, reading a spy back from DI, a whole class's dependencies, a
  readonly property or signal, an Observable, a component's children, a `new`-ed class, a pipe.
- The documentation site gained pages for everything above: **Observable assertions** and
  **Bridging `Spy<T>` and `T`** under Core, **Test-run hygiene** and **ESLint plugin** under
  Utilities, and an Angular page that now covers `renderShallow` (with the measured numbers),
  `createWithAutoSpies`, zoneless waiting, the signal matcher and the `TestBed` diagnostics.

### Fixed

- **`TestBed` diagnostics measured on a fake clock.** `vi.useFakeTimers()` replaces
  `performance.now`, so an instrumented spec reported "0 ms for 155 components". The clock is now
  captured at import time.
- **The diagnostics report was swallowed by the library's own console spies.** It went through
  `console.info`, which `vitest-auto-spy/console` replaces with a silent mock; it now writes to
  `process.stdout` and falls back to the console only where there is none.
- **Two specs could only pass with per-file isolation.** `core-standalone.spec.ts` and
  `mock-adapter.spec.ts` exercise an *empty* IoC registry, and relied on their file being the first
  to touch a process-wide one — so they failed under `isolate: false`, and `mock-adapter.spec.ts`
  additionally left a fake adapter installed for whatever ran next. Both now empty and restore the
  registry themselves (via internal `resetMockAdapter()` / `resetObservableSupport()`), and
  `npm run test:shared-env` runs the whole suite with `isolate: false` in a single worker — in CI
  too, so the mode `setupAutoSpy()` exists for stays proven rather than asserted.
- `src/lib/observable-spy.ts` was committed unformatted. Nothing caught it: CI ran type-check,
  coverage and build only, so `npm run lint` and `npm run format:check` never ran there. Both are
  now CI steps, alongside the shared-environment run.
- **`renderShallow` rejected `EnvironmentProviders`** — the shape every Angular `provide*()` helper
  returns (`provideHttpClient()`, `provideRouter()`, …). `TestBed` accepts them; the option type
  now does too.

## [1.10.0] - 2026-08-18

### Added

- **`instanceMethodsToSpyOn`** — spy callables that live on the *instance* instead of the prototype:
  arrow-function properties, Angular `signal()` / `computed()` fields, ngrx `signalStore()` methods.
  Prototype discovery cannot see them, and naming them in `methodsToSpyOn` was the wrong tool — that
  option *restricts* what is spied and reports the name as a probable typo. Names listed here are
  **added** on top of whatever the method resolution produced, and never warn.
- **`mockValueProp(obj, prop, value)`** — the writable counterpart of `mockReadonlyProp`, for members
  the code under test assigns to (and for stubbing a method on a real, non-spy instance).
- **`restoreMockedProps()`** — undoes every patch the `mock*Prop` helpers applied, newest first,
  restoring the original descriptor (or deleting the property when there was none). Needed whenever
  the patched object outlives the spec file — a global, a class prototype, a singleton — which is
  always the case under Vitest's `isolate: false`.
- The `mock*Prop` helpers now also accept a `PropertyKey` overload, so members the public type does
  not describe (`#private` fields, ad-hoc keys) no longer need an `as never` cast at the call site.
- Every `mock*Prop` helper **returns its own undo** (`RestoreProp`), for a stub that has to come off
  inside a single test rather than at the end of the file; calling it twice is a no-op.
- `mockAccessorsProp(obj, prop, { get, set })` takes real implementations behind the spied
  accessors — what a DOM property backed by an attribute (`input.valueAsNumber`, …) needs.

### Fixed

- **Lazy method spies are assignable again.** `provideAutoSpy` builds spies lazily, and the
  placeholder was a getter-only property, so the common `spy.method = vi.fn()` threw
  `TypeError: Cannot set property … which has only a getter` under ES-module strict mode. The
  placeholder now carries a setter that materializes the assigned value.

## [1.9.3] - 2026-08-01

### Changed

- **Published bundles are no longer minified.** `tsup` ran with `minify: true`, so every file in
  `dist/` shipped as a single unreadable line — which supply-chain scanners flag as unauditable
  code (Socket raised a `Minified code` alert on 1.9.2). The published output is now plain,
  readable JavaScript: the tarball grows from ~30 kB to ~47 kB and the unpacked size from ~190 kB
  to ~325 kB, which costs nothing at runtime — this is a dev-only dependency that never reaches a
  production bundle. No API or behaviour change.

## [1.9.2] - 2026-07-18

### Docs

- Redesigned the README hero (`assets/one-api-three-runtimes.svg`): the `Spy<UserService>` card now
  shows real typed methods mapped to their `resolveWith` / `nextWith` / `calledWith` helpers, the
  `createSpyFromClass(UserService)` call sits on a single line, and the runtime chips carry the
  Vitest / Bun / node:test brand marks and colors. Fixed a dark-mode grey halo (removed the blurred
  glow and the light drop-shadow), a badge that overflowed the card, and raw `<>` in `aria-label`
  that broke SVG parsing.
- Expanded the intro copy and search metadata for discoverability: the README and docs now name the
  full helper set (`resolveWith` / `rejectWith`, `nextWith` / `throwWith`, `calledWith` /
  `mustBeCalledWith`) plus `createAutoMock<T>()` and `mockDeep<T>()`, and added matching `package.json`
  keywords and docs-site meta keywords.

## [1.9.1] - 2026-07-18

### Docs

- Recolored the npm version and downloads badges from npm red to `brightgreen`, matching the
  coverage / Vitest / Bun / runtime-deps badges for a consistent badge row.

## [1.9.0] - 2026-07-18

### Added

- **`mockDeep<T>()` — recursive, class-free auto-mock.** The deep counterpart of `createAutoMock`:
  nested access auto-creates chainable spies, so `mock.repo.user.find()` works with no manual
  seeding — every hop is itself a callable spy carrying the full `calledWith` / `resolveWith` /
  `nextWith` surface. Seed concrete values via `overrides` or assignment.
- **`mock.settledResults` across every runtime.** Vitest tracks each mock call's eventual promise
  outcome natively; a built-in polyfill now provides the same `{ type, value }` array on Bun
  (`bun:test`) and `node:test`, so `spy.method.mock.settledResults` reads identically on all three.
- **Asymmetric matchers in `calledWith` / `mustBeCalledWith`.** A config may now include
  `expect.any(...)`, `expect.objectContaining({...})`, `expect.stringMatching(...)`, …; a config
  that contains a matcher is stored as a predicate and evaluated against the actual args on lookup.
- **`resetAutoSpy(spy)` / `clearAutoSpy(spy)`.** Reset every spy inside an assembled auto-spy in one
  call — `clearAutoSpy` drops recorded calls only, `resetAutoSpy` also reverts all configuration.
  Works on both `createSpyFromClass` spies and `createAutoMock` proxies, covering method and
  accessor spies alike (found by brand, never by triggering live accessors).
- **`lazySpies` / `autoSpyAccessors` config and friendlier diagnostics.** `lazySpies` materializes
  each method spy on first access (cheaper for wide classes); `autoSpyAccessors` auto-discovers
  every getter/setter on the prototype chain; `createSpyFromClass` now warns (without throwing) when
  a requested method name is absent from the class prototype.

### Changed

- **Performance — Angular spies are lazy by default.** `provideAutoSpy` now defaults to
  `lazySpies: true`: on a wide service where a test calls only a couple of methods, spy assembly is
  roughly **4× faster** (≈8× on a 20-method service). Behaviour is unchanged; pass
  `{ lazySpies: false }` to build every spy eagerly.
- **Performance — deferred observable subjects.** Observable spies no longer allocate their backing
  `ReplaySubject` until an observable helper is first used, so a sync/promise method spy created
  with the rxjs layer loaded skips that allocation.

### Fixed

- **`resetAutoSpy` reverts a bare `mockReturnValue`.** A return value set directly on a spy
  (`spy.method.mockReturnValue(x)`), not just library `calledWith` config, is now reverted on reset
  — via a new `MockAdapter` primitive that re-installs the library dispatch across Vitest, Bun and
  `node:test` (a plain `mockClear` could not, and a full `mockReset` would wipe the dispatch itself).

### Docs

- New **VitePress documentation site** deployed to GitHub Pages (with sitemap, canonical / Open Graph
  tags and JSON-LD for SEO), plus reference pages for `mockDeep`, `settledResults`, asymmetric
  matchers, `lazySpies` and the reset helpers. README updated to match.

## [1.8.2] - 2026-07-17

> README-only release — no code or API changes (a `fix:`-typed README commit cut a patch).

## [1.8.1] - 2026-07-17

> README-only release — no code or API changes (a `fix:`-typed README commit cut a patch).

## [1.8.0] - 2026-07-17

### Added

- **`returnValue()` alias on the `calledWith` / `mustBeCalledWith` chain.** The `jest-auto-spies`
  name `spy.method.calledWith(1).returnValue(x)` now works alongside `mockReturnValue`, so migrating
  from `jest-auto-spies` / `@bugsplat/vitest-auto-spies` is a pure import swap — no test rewrites.

### Changed

- **Performance:** `createSpyFromClass` caches each class's prototype method names in a `WeakMap`,
  so spying the same class in every `beforeEach` no longer re-walks the prototype chain.

### Docs

- Comparison tables (README + docs site) now cover `@bugsplat/vitest-auto-spies`, positioning this
  package as a superset (Bun / `node:test`, `createAutoMock`, framework recipes, console spies, zero
  runtime deps, rxjs 8). Migration guides document the `returnValue` alias, and two README SVG
  diagrams were added (a runtimes hero and an Angular `provideAutoSpy` recipe).

## [1.7.0] - 2026-07-04

### Added

- **Console spies — `vitest-auto-spy/console`.** A new entry point: importing it replaces
  `console.debug` / `error` / `info` / `log` / `time` / `timeEnd` / `trace` / `warn` with
  **silent, fully-typed spies**, each exported ready to assert — no `vi.spyOn(console, 'info')`
  boilerplate, no log output polluting the test run:

  ```ts
  import { consoleInfoSpy, consoleWarnSpy } from 'vitest-auto-spy/console';

  service.doWork();

  expect(consoleInfoSpy).toHaveBeenCalledWith('done');
  expect(consoleWarnSpy).not.toHaveBeenCalled();
  ```

  Housekeeping helpers: `resetConsoleSpies()` clears the recorded calls (Vitest's
  `clearMocks: true` already does this per test), `restoreConsole()` puts the original methods
  back, `installConsoleSpies()` re-installs after a restore (idempotent otherwise). The spies are
  built on the registered `MockAdapter`, so a runtime entry imported first (`…/bun`, `…/node`)
  drives them with that runner's mocks; with none, the default Vitest adapter is registered.
- **`hasMockAdapter()`** (internal seam) — lets non-runtime side-effect entries such as
  `…/console` register the default Vitest adapter only when no runtime entry already installed
  its own, instead of stomping it.

### Docs

- README: a dedicated **Utilities** section — a table of every standalone helper (`injectSpy`,
  `provideAutoSpy`, `createFunctionSpy`, `createAutoMock`, `createObservableWithValues`,
  `mockReadonlyProp` / `mockReadonlyPropGetter` / `mockAccessorsProp`, `errorHandler`, the console
  spies) with entry points and examples.
- Docs site: new **Utilities → Console spies** page; `createAutoMock` and the console spies added
  to the API reference.

## [1.5.1] - 2026-06-29

> README-only release — no code or API changes (the `fix:`-typed README commit cut a patch).

## [1.5.0] - 2026-06-28

> README-only release — no code or API changes. Published as a **minor** because the README commit
> was typed `feat:`; included here for an honest, gap-free history.

## [1.4.0] - 2026-06-28

### Added

- **Framework adapters — NestJS, React, Vue/Pinia, Svelte.** Four new entry points over the same
  core, each importing **nothing** from its framework (helpers are structural, frameworks stay
  optional consumer-side peers):
  - `vitest-auto-spy/nestjs` — `provideAutoSpy` (the `{ provide, useValue }` shape `Test.createTestingModule` consumes) and `injectSpy(moduleRef, token)` typed as `Spy<T>`.
  - `vitest-auto-spy/vue` — `provideAutoSpy(token, Class)` returning `{ [token]: Spy<T> }` for `@vue/test-utils`' `global.provide`, plus class-based Pinia store spying.
  - `vitest-auto-spy/react` and `vitest-auto-spy/svelte` — natural import paths over the core for spying class-based services/stores in those suites.
- **`createAutoMock<T>()` — auto-mock by type/interface (no class).** A `Proxy`-based factory that
  builds a fully-typed `Spy<T>` from a TypeScript type alone, materializing each accessed method as
  a decorated spy lazily (cached by key) with the **same** return-type-aware control helpers as
  `createSpyFromClass`. Optional `overrides` seed concrete property values/implementations.
- **Bun & `node:test` runtimes** — two new entry points that run the exact same core on a
  non-Vitest runner: `vitest-auto-spy/bun` (Bun's `bun:test` mocks) and `vitest-auto-spy/node`
  (`node:test`'s `mock.fn()`). Public API is identical to the Vitest entry; only native mock
  methods differ by runner (the auto-spy helpers are normalised). Built on the `MockAdapter`
  seam below.

### Changed

- **`MockAdapter` seam — the core no longer imports `vitest`.** The single `vi.fn()` /
  `vi.spyOn()` dependency now lives behind a registered `MockAdapter` (the same inversion-of-control
  pattern as the rxjs decouple). `vitest-auto-spy` registers the default Vitest adapter on import,
  so existing usage is unchanged and stays zero-config — verified at the bundle level (only
  `vitest-adapter` references `vitest`; the rest of the core does not). This unblocks future
  non-Vitest entries (`vitest-auto-spy/bun`, `…/node`) over the same core.

### Docs

- README leads with the runtime-agnostic, multi-framework story: runtime-support badges, a
  competitor comparison table, a `createAutoMock` section, and a **Framework adapters** section
  (NestJS/React/Vue/Svelte ahead of Angular). npm keywords lead with `auto-mock` / `class-mock` /
  `typed-mock` instead of `angular`.

## [1.3.0] - 2026-06-24

> Maintenance release — no user-facing or API changes. Published as a **minor** because the
> maintenance commit was typed `feat:`; it ships no new feature, included here for an honest,
> gap-free history.

### Removed

- Internal planning docs (`docs/`) are no longer tracked in the repository; they are now
  local-only working notes (`/docs/` is git-ignored). The published npm package is unaffected
  (`docs/` was never part of the tarball).

## [1.2.0] - 2026-06-24

> ⚠️ **Heads up:** this version carries a breaking import-surface change (subpath entries) but
> was published as a **minor** bump, not a major. Pin to `1.1.x` if you cannot move
> observable/Angular imports to their subpaths yet.

### Added

- **Framework-agnostic core with opt-in subpath entry points** (`vitest-auto-spy`,
  `vitest-auto-spy/rxjs`, `vitest-auto-spy/angular`). The core no longer references rxjs or
  Angular at runtime — verified at the bundle level (`dist/index.*` requires only `vitest`).
  A plain Node / Bun / React / Vue project pulls in neither rxjs nor Angular.
- Inversion-of-control observable registry (`lib/observable-support.ts`): importing
  `vitest-auto-spy/rxjs` registers the observable helpers; using observable spies without it
  throws an actionable hint. `rxjs` and `@angular/core` are now **optional** peer dependencies
  (`peerDependenciesMeta`).
- Dependency-free arg serializer (`lib/serialize-args.ts`) reproducing the
  `javascript-stringify` output the library relied on (single-quoted strings, distinct
  `undefined`/function/symbol/BigInt/Date renderings, circular-ref safety).

### Changed

- **BREAKING:** observable helpers (`createObservableWithValues`, `observablePropsToSpyOn`,
  `nextWith`, …) now live under `vitest-auto-spy/rxjs`, and the Angular helpers
  (`provideAutoSpy`, `injectSpy`, `mock*`) under `vitest-auto-spy/angular`. Update imports
  accordingly (see the README "Entry points" table). The sync/promise/accessor core API is
  unchanged.
- Build: drop shipped sourcemaps (`sourcemap: false`) and minify (`minify: true`); multi-entry
  tsup output. Published tarball ~29.4 kB → ~13.7 kB compressed (131 kB → ~49 kB unpacked).
- Removed the `javascript-stringify` runtime dependency — the package now has **zero runtime
  dependencies**.

### Fixed

- **Coverage gate now measures the real implementation.** Since the `auto-spy` → `lib/*`
  module split, `coverage.include` pointed at the empty re-export barrel, so the "100%"
  threshold was vacuous (0/0). It now covers `src/lib/**` + the barrel and genuinely holds at
  100% lines/branches/functions/statements.
- Observable-property `nextWith` / `complete` after `nextWithValues` keep operating on the
  backing `Subject` (previously a type-lie reassigned the subject to a merged observable).
- `createSpyFromClass(Service, ['a', 'b'])` now **restricts** spying to the listed methods
  (matching `jest-auto-spies`) instead of augmenting the auto-discovered set.
- Per-call delay handling unified: `resolveWithPerCall` delays are now baked into the wrapped
  promise at configuration time (the same way `nextWithPerCall` already bakes observable
  delays), removing a dead Promise-vs-Observable branch in the call path.

## [1.1.0] - 2026-06-23

### Added

- Strict TypeScript config: `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`,
  `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`,
  `noPropertyAccessFromIndexSignature`, `noUncheckedSideEffectImports`, `isolatedModules`,
  `useUnknownInCatchVariables`, `allowUnreachableCode: false`, `allowUnusedLabels: false`.
- ESLint (`.eslintrc.cjs`) + Prettier (`.prettierrc`) toolchain, distilled to the rules
  relevant for a TypeScript library (`@typescript-eslint` strictness, `no-explicit-any`,
  `consistent-type-assertions: never`, `no-non-null-assertion`, rxjs hygiene, eslint-comments
  discipline, regex optimisation).
- `jscpd` duplicate-detection at threshold 0 (`.jscpd.json`).
- npm scripts: `lint`, `lint:fix`, `format`, `format:check`, `jscpd`, `check`.
- Shared `spy-decoration` helper, removing the copy-pasted promise/observable decoration
  blocks (jscpd reports 0 clones).
- Automated releases from Conventional Commits (`.github/workflows/auto-release.yml`) and a
  GitHub Release on tag push (`.github/workflows/release.yml`).

### Changed

- Split the monolithic `auto-spy.ts` into focused `src/lib/**` modules (accessor / function /
  observable / promise spies, arg-map, error handler, types).
- Hardened the entire `src/lib/**` type surface against the strict config: replaced `any`
  with `unknown` + narrowing wherever possible, removed unnecessary `as` casts, and replaced
  non-null assertions with real guards. Remaining `any`/casts are limited to load-bearing
  generic-inference spots, each carrying a justified `eslint-disable` description.

## [1.0.1] - 2026-06-21

### Added

- `engines`, `publishConfig` and expanded npm keywords in `package.json`.
- Issue / pull-request templates, badges, and a `jest-auto-spies` migration guide in the README.
- CI test matrix across Node LTS versions; standalone npm release workflow.

### Fixed

- Synced `package-lock.json` with `package.json` so `npm ci` matches the lockfile.

## [1.0.0] - 2026-06-21

### Added

- Initial public release — a Vitest-powered, drop-in replacement for `jest-auto-spies`.
- `createSpyFromClass` with array and config-object overloads
  (`methodsToSpyOn`, `observablePropsToSpyOn`, `gettersToSpyOn`, `settersToSpyOn`).
- Sync helpers: `mockReturnValue`, `calledWith`, `mustBeCalledWith`.
- Promise helpers: `resolveWith`, `rejectWith`, `resolveWithPerCall`.
- Observable helpers: `nextWith`, `nextOneTimeWith`, `nextWithValues`,
  `nextWithPerCall`, `throwWith`, `complete`, `returnSubject`.
- Getter/setter spies via `accessorSpies`.
- Angular helpers `provideAutoSpy` and `injectSpy` (work with both zoneless and zone.js).
- Standalone `createObservableWithValues` and `createFunctionSpy`.
- Readonly/signal property mockers: `mockReadonlyProp`, `mockReadonlyPropGetter`,
  `mockAccessorsProp`.
- Dual ESM + CJS build with type declarations; 100% test coverage.

[Unreleased]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.76.1...HEAD
[5.76.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.76.0...v5.76.1
[5.76.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.75.0...v5.76.0
[5.75.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.74.0...v5.75.0
[5.74.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.73.0...v5.74.0
[5.73.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.72.0...v5.73.0
[5.72.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.71.0...v5.72.0
[5.71.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.70.3...v5.71.0
[5.70.3]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.70.2...v5.70.3
[5.70.2]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.70.1...v5.70.2
[5.70.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.70.0...v5.70.1
[5.70.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.69.0...v5.70.0
[5.69.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.68.1...v5.69.0
[5.68.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.68.0...v5.68.1
[5.68.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.67.0...v5.68.0
[5.67.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.66.0...v5.67.0
[5.66.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.65.0...v5.66.0
[5.65.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.64.0...v5.65.0
[5.64.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.63.0...v5.64.0
[5.63.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.62.0...v5.63.0
[5.62.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.61.0...v5.62.0
[5.61.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.60.0...v5.61.0
[5.60.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.59.1...v5.60.0
[5.59.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.59.0...v5.59.1
[5.59.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.58.0...v5.59.0
[5.58.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.57.0...v5.58.0
[5.57.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.56.0...v5.57.0
[5.56.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.55.0...v5.56.0
[5.55.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.54.0...v5.55.0
[5.54.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.53.0...v5.54.0
[5.53.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.52.0...v5.53.0
[5.52.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.51.0...v5.52.0
[5.51.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.50.0...v5.51.0
[5.50.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.49.0...v5.50.0
[5.49.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.48.0...v5.49.0
[5.48.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.47.0...v5.48.0
[5.47.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.46.0...v5.47.0
[5.46.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.45.0...v5.46.0
[5.45.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.44.0...v5.45.0
[5.44.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.43.0...v5.44.0
[5.43.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.42.0...v5.43.0
[5.42.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.41.0...v5.42.0
[5.41.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.40.1...v5.41.0
[5.40.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.40.0...v5.40.1
[5.40.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.39.0...v5.40.0
[5.39.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.38.0...v5.39.0
[5.38.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.37.0...v5.38.0
[5.37.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.36.0...v5.37.0
[5.36.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.35.0...v5.36.0
[5.35.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.34.0...v5.35.0
[5.34.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.33.0...v5.34.0
[5.33.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.32.2...v5.33.0
[5.32.2]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.32.1...v5.32.2
[5.32.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.32.0...v5.32.1
[5.32.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.31.0...v5.32.0
[5.31.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.30.0...v5.31.0
[5.30.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.29.0...v5.30.0
[5.29.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.28.0...v5.29.0
[5.28.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.27.0...v5.28.0
[5.27.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.26.0...v5.27.0
[5.26.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.25.0...v5.26.0
[5.25.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.24.0...v5.25.0
[5.24.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.23.0...v5.24.0
[5.23.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.22.0...v5.23.0
[5.22.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.21.1...v5.22.0
[5.21.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.21.0...v5.21.1
[5.21.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.20.0...v5.21.0
[5.20.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.19.0...v5.20.0
[5.19.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.18.0...v5.19.0
[5.18.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.17.1...v5.18.0
[5.17.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.17.0...v5.17.1
[5.17.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.16.0...v5.17.0
[5.16.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.15.1...v5.16.0
[5.15.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.15.0...v5.15.1
[5.15.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.14.0...v5.15.0
[5.14.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.13.0...v5.14.0
[5.13.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.12.0...v5.13.0
[5.12.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.11.0...v5.12.0
[5.11.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.10.0...v5.11.0
[5.10.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.9.0...v5.10.0
[5.9.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.8.0...v5.9.0
[5.8.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.7.0...v5.8.0
[5.7.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.6.0...v5.7.0
[5.6.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.5.0...v5.6.0
[5.5.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.4.0...v5.5.0
[5.4.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.3.0...v5.4.0
[5.3.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.2.0...v5.3.0
[5.2.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.1.0...v5.2.0
[5.1.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.0.1...v5.1.0
[5.0.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v5.0.0...v5.0.1
[5.0.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v4.6.1...v5.0.0
[4.6.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v4.6.0...v4.6.1
[4.6.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v4.5.1...v4.6.0
[4.5.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v4.5.0...v4.5.1
[4.5.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v4.4.0...v4.5.0
[4.4.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v4.3.0...v4.4.0
[4.3.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v4.2.0...v4.3.0
[4.2.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v4.1.0...v4.2.0
[4.1.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v4.0.1...v4.1.0
[4.0.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v4.0.0...v4.0.1
[4.0.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v3.9.0...v4.0.0
[3.9.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v3.8.1...v3.9.0
[3.8.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v3.8.0...v3.8.1
[3.8.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v3.7.0...v3.8.0
[3.7.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v3.6.0...v3.7.0
[3.6.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v3.5.0...v3.6.0
[3.5.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v3.4.0...v3.5.0
[3.4.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v3.3.0...v3.4.0
[3.3.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v3.2.0...v3.3.0
[3.2.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v3.1.0...v3.2.0
[3.1.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v3.0.0...v3.1.0
[3.0.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v2.0.3...v3.0.0
[2.0.3]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v2.0.2...v2.0.3
[2.0.2]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v2.0.1...v2.0.2
[2.0.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v2.0.0...v2.0.1
[2.0.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.13.0...v2.0.0
[1.13.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.12.0...v1.13.0
[1.12.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.11.0...v1.12.0
[1.11.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.10.0...v1.11.0
[1.10.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.9.3...v1.10.0
[1.9.3]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.9.2...v1.9.3
[1.9.2]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.9.1...v1.9.2
[1.9.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.9.0...v1.9.1
[1.9.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.8.2...v1.9.0
[1.8.2]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.8.1...v1.8.2
[1.8.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.8.0...v1.8.1
[1.8.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.7.0...v1.8.0
[1.7.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.5.1...v1.7.0
[1.5.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.5.0...v1.5.1
[1.5.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.4.0...v1.5.0
[1.4.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.3.0...v1.4.0
[1.3.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/ASDAlexey/vitest-auto-spy/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/ASDAlexey/vitest-auto-spy/releases/tag/v1.0.0
