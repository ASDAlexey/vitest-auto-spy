# TODO — what is still open

Only work that is still to be taken. Shipped work lives in `CHANGELOG.md` and in git history; the
questions that were asked, measured and closed with a "no" live in [`DECISIONS.md`](./DECISIONS.md),
which is where this file's `[~]` entries went on 2026-09-10 — a decision is not a task.

## Documentation and adoption

- [ ] **Try the Angular 22 example with first-time readers.** Give them one runnable test with a deliberate failure, then measure whether they can fix it from the message and find the right factory without help. Try both languages before redesigning the rest of the site.
- [ ] **Verify accessibility in the rendered site.** Check keyboard navigation, screen-reader announcements, zoom and the narrow layout in both languages. Confirm whether the theme's sidebar and appearance controls still produce the issues detected in the static HTML.
- [ ] **Pilot Markdown copies of the most useful pages.** Start with installation, choosing a factory and fixing common errors. Compare how much an assistant reads before finding a correct answer; keep the existing full download.

## Types

- [ ] **A typed partial matcher, so a nested `expect.objectContaining` stops leaking `any`.** Vitest
      types `expect.objectContaining()` / `expect.stringContaining()` as returning `any`. As a direct
      argument of `toHaveBeenCalledWith` that passes a strict lint, but nested in an object literal
      it is a `@typescript-eslint/no-unsafe-assignment` report:
      `toHaveBeenCalledWith(Cmp, expect.objectContaining({ data: expect.objectContaining({ withIcon: true }) }))`.
      A consumer on `strict-type-checked` then asserts the exact object instead, listing every field
      including the `undefined` ones, and loses the partial intent. The ask is
      `partial<T>(shape: DeepPartial<T>): T` returning an asymmetric matcher. Four questions decide
      it. **The type is a lie by design:** a matcher typed as `T` is a value that is not a `T`, so
      `partial<User>({ id: 1 }).name.length` compiles and throws; a branded return
      (`Matching<T>`) is honest but is exactly as un-nestable as `any` is unsafe, unless the argument
      types of `toHaveBeenCalledWith` / `calledWith` learn to accept it. **Deep or shallow:**
      `objectContaining` compares each named key with full equality, so a nested plain object is
      matched exactly, not partially — `DeepPartial<T>` in the signature would promise more than the
      matcher does unless it recurses into records itself. **Which runner:** Vitest, Bun and Jest
      recognise any object with an `asymmetricMatch` method, and `calledWith` here already compares
      a hand-rolled `{ asymmetricMatch }` by identity (AGENTS.md section 4), so the object's shape
      and where it lives (core or `/matchers`) need settling for all four adapters. **Whether a doc answer is enough:** `expect(spy.mock.calls[0]?.[1]).toMatchObject({ … })`
      is already partial and recursive, and `captureArg<T>()` hands the argument back typed, so a
      recipe in the strict-lint guide may cover most of the demand without a new export. Reported
      by a consumer's strict-lint pass over five library slices.

## Async and timers

- [ ] **`nextWithValues` on an observable property, for subscribers that are already on.** The
      warning shipped; the semantics did not. Reaching a current subscriber means the property target
      has to replay its configured values into the subject it published instead of swapping in a new
      stream — and that changes what a _late_ subscriber sees: today it gets the whole sequence,
      afterwards only what the `ReplaySubject(1)` holds. It is not obviously an improvement in every
      shape, so the likely answer is a second, opt-in path rather than a replacement; whichever way
      it goes, it is a documented behaviour change that needs the observable pages on both language
      sides.

## Lint rules

- [ ] **A rule for `mockReturnValue` written over a `calledWith`.** The runtime now reports both
      orders, and the report is engine-bound: Bun, `node:test` and `setSpyEngine('runner')` install
      their implementation inside the runtime and never reach it. A rule would cover all of them and
      cost nothing at run time — it has to follow one member of one double across statements, which
      is the reaching `no-structural-double` already declines to do through a factory, so the shape
      to settle first is how far it tracks before it goes quiet. `DECISIONS.md` carries why the
      runtime half shipped alone.
- [ ] **Two forms `no-private-member-access` cannot see.** A member reached through a variable
      holding a **union** of classes, and a `#private` field — the second is unreachable by bracket
      access, by a cast and by `Object.getPrototypeOf` alike, so there is nothing to report for it.
      The union case is the one worth building, and it is worth building when a suite produces it.
- [ ] **A rule for an overrides bag hoisted without its type.** `provideAutoSpy(X, { overrides })`
      checks the bag at the call, so hoisting it into an un-annotated `const` loses nothing at
      compile time and the shape looks harmless — until the bag drifts from `X` and the error lands
      on the call site rather than on the literal, or until a type-aware rule reads the _inferred_
      type of the const and reports its keys (`rxjs-x/finnish` does exactly that, per §18). The
      repair is one annotation, `const overrides: DeepPartial<X> = { … }`, which also moves the check
      to where the bag is written. It is the same reach `no-structural-double` declines through a
      factory — the bag travels to the call as a variable — so the shape to settle first is whether
      the rule follows only a `const` used once in the same scope, which is the case worth having and
      the one that cannot go wrong. Measured demand: 4 of 7 findings on the 1771-file suite.

- [ ] **Finish the helper lists `@vitest/eslint-plugin` needs.** `hookRegisteringHelpers` shipped in
      5.48.0 on the plugin object (`src/lib/eslint/hook-registering-helpers.ts`, 15 names, drift spec
      beside it), so a consumer spreads it into `vitest/require-hook`'s `allowedFunctionCalls`. Three
      parts are still missing. **The `expect.extend` half:** the six `register*Matchers` are called at
      file scope too and are not on the list. **The install-once helpers** (`trackStrayTimers`,
      `trackStrayListeners`, `trackStrayRejections`, `enableJasmineCompat`,
      `registerAutoSpyDefaults`) reach no hook the checker can see; they want a spelled-out list with
      a test that none of them is installed through `mockValueProp`, and per-test patches
      (`blockNetwork`, `stub*Observer`) must stay off it, since `restoreMockedProps()` undoes them.
      **Derivation:** the list is hand-kept against a spec; generating it in
      `scripts/generate-export-map.mjs` beside `AWAITABLE_HELPERS` would make `export-map:check` fail
      on drift. Whether an `assertionHelpers` list earns its place is still open: `expect-expect`
      matches globs, so `'expect*'` already covers every `expect*` helper.

## Mocking follow-ups, 2026-09-19

- [ ] **Passthrough, on demand only:** a named getter passed through to the real read (needs the
      accessor spy to take the original getter as its scaffold, so a reset returns to it), and
      lifecycle hooks recorded while still running for real (let a guard opt into `FRAMEWORK_HOOKS`,
      which would also dedupe the third copy of that list in `create-spy-from-instance.ts`).

## `doctor` — the catalogue is partly built

`npx vitest-auto-spy doctor` ships, and what every check has in common is that **nothing consumes the
result**: the run is green, and the only reader of a `tsconfig.spec.json` after Jest is gone is
somebody's editor. A full pass produced **52 checks** in five groups — 15 replaceable patterns, 10
silent-pass bugs, 10 repository-level ones, 18 configuration/perf hints and 5 deprecation checks
against this package's own history. `doctor` now reports 59 finding ids from the modules in `src/cli/checks/` (plus the
`scan-cap-reached` notice; the `perf-*` ids belong to `perf`) — counted 2026-12-03 with
`grep -ohE "check: '[a-z0-9-]+'"` over the non-spec files of `src/cli`. Not all of them map one-to-one
onto the catalogue: the Vitest 5, coverage and Angular-builder checks came later.

- [ ] **The rest of the sharpened catalogue.** The two that are worth naming, because they
      are the ones a per-file linter can never do, are already shipped: `helper-from-wrong-entry` and
      `no-unawaited-helper`, both driven by `scripts/generate-export-map.mjs`. The rest is a long tail
      to take a few at a time, read-only like the rest of `doctor` — trust before edit rights.

- [ ] **Analog #2821: defaulted constructor parameters under `fastCompile`.** From 2.9.0
      `analog-fast-compile-ctor-injection` reports them on `@Injectable`; a `@Component` with a defaulted
      parameter fails on every version measured (2.8.1–3.0.1) and is not reported, nor is
      `@Optional() x: T = null` on 2.8.1. Move the bound once
      [analogjs/analog#2821](https://github.com/analogjs/analog/issues/2821) ships, and extend the check
      to components if it stays open.

## `perf` — the gate can tell whose a finding is, not yet what kind

- [ ] **Per-test event-loop utilisation in the perf reporter.** A test body over budget is either
      working (CPU in the spec, the framework, jsdom) or waiting (a real timer, a socket, an
      `await` on something that settles on a schedule), and the gate's card can only guess which
      from the CPU profile of the confirmation pass. `performance.eventLoopUtilization()` sampled
      around each body would say it on the first reading: a slow body at low utilisation is waiting.
      That turns the likely-cause line into a measured one. Needs a check that the sampling adds
      nothing measurable to a body under the 100 ms floor, which is most of them.
- [ ] **A per-file noise model as a possible successor of `--gate-margin`.** `--gate-margin` is one
      factor for every file, so it is either too loose for a steady file or too tight for a noisy
      one. A `.jsonl` history already holds each file's share over up to 30 runs; the median and the
      median absolute deviation (MAD) of those shares give each file its own band, and a reading
      outside the band is news where one inside it is the runner. Open before it replaces the flag:
      how many recorded runs a file needs before its band is trusted (the regression check asks for
      three), and what a file new to the history gets meanwhile.

## Release infrastructure — move npm publishing to OIDC (deadline ~Jan 2027)

npm is retiring granular access tokens with **Bypass 2FA**. The scriptable half of
the move is done for _both_ packages — `auto-release.yml` and `publish-alias.yml`
publish over OIDC with no `NODE_AUTH_TOKEN`, `release.yml` no longer publishes at
all, the npm floor is pinned exactly in both and `--provenance` is gone (the
registry attaches it). No workflow reads `secrets.NPM_TOKEN` any more. What is left
is the part that needs a browser and a person.

- **2026-07-31, already in force** — such a token can no longer perform
  account/governance actions: creating or deleting tokens, changing package
  access or maintainers, editing the trusted-publishing config, managing
  org/team membership. Publishing itself still works.
- **~January 2027, announced** — direct publishing is removed. The token drops
  to reading private packages and _staging_ a publish; the release then waits
  for a human to approve it with 2FA. At that point auto-release stops being
  automatic.

Not affected: `GITHUB_TOKEN`, GitHub PATs, GitHub App tokens.

The fix is **Trusted Publishing (OIDC)** — GitHub Actions exchanges its own
OIDC token for a short-lived publish credential, so no npm token lives in the
repo at all.

The field values, the failure codes and what the January 2027 deadline does (and does
not) mean for this repository are written down for good in
[CONTRIBUTING.md → How the two packages authenticate to npm](./CONTRIBUTING.md#how-the-two-packages-authenticate-to-npm).
The trusted publisher for `vitest-auto-spy` is registered (2026-08-30: `ASDAlexey/vitest-auto-spy`,
`auto-release.yml`, environment empty, permissions `npm publish`; npm did not demand 2FA to save
it). What is left here is the part that is still undone.

- [ ] **Publish `vitest-auto-spies` again, then register its publisher.** The
      package was unpublished in full on **2026-08-29T20:35:25Z**; npm's 24-hour hold
      on a fully unpublished name (_"you may not publish any new versions of that
      package until 24 hours have passed"_) expired on **2026-08-30T20:35:25Z** and
      nothing blocks the publish any more. Re-checked 2026-09-10: `npm view
vitest-auto-spies` is still a 404, so this is waiting on a person, not on npm.
      A trusted publisher is
      configured on a package's settings page, which a non-existent package does not
      have, so the order is: one manual `cd alias && npm publish --access public` (a
      person with `npm login`, not a bypass token), then the publisher row from the
      table in CONTRIBUTING.md. That bootstrap publish is also why the OIDC path
      cannot be proven the same evening: an `Actions → Auto Release → Run workflow`
      with `alias_ref` set to the current tag would find that version already on npm,
      report "nothing to do" and go green without touching the handshake. The first
      real OIDC publish of the alias is the next release. Its old versions 1.6.0 /
      1.9.2 / 1.9.3 can never be reused — _"Once `package@version` has been used, you
      can never use it again."_
- [ ] **Delete the `NPM_TOKEN` repository secret and revoke the token on npm.**
      Nothing reads it any more, but do it only once both packages have gone out
      over OIDC — the "skip if version already exists" guards make a retry safe, a
      missing fallback during a half-finished migration is not.
- [ ] **Tighten _Publishing access_ on both packages** — npmjs.com → package →
      Settings → _Publishing access_ → _"Require two-factor authentication and
      disallow bypass 2fa tokens"_, then **Update Package Settings**. Both packages
      currently sit on the permissive option. Trusted publishers keep working under
      either, so this changes nothing operationally; it removes the bypass-token
      escape hatch, which is only worth removing once it is no longer the fallback.
      Needs 2FA on the account.

## Claude Code plugin directory — submission — DECIDED 2026-09-02: submit

Re-checked against the live catalogues on 2026-09-02. Every assumption the previous note weighed
was out of date, and the cost that made it "future" is gone.

The repo is already its own marketplace: `.claude-plugin/marketplace.json` +
`.claude-plugin/plugin.json` + `skills/vitest-auto-spy/SKILL.md`, all on `master`,
public, installable by anyone with

```
/plugin marketplace add ASDAlexey/vitest-auto-spy
/plugin install vitest-auto-spy@vitest-auto-spy
```

Getting into the **official directory** (`anthropics/claude-plugins-official`, installed as
`claude-plugin-directory`) is the step that is still open — it buys discoverability via
`/plugin > Discover`, and nothing else.

- [ ] **Submit the plugin through the form.** <https://clau.de/plugin-directory-submission> is the
      only channel: `.github/workflows/close-external-prs.yml` auto-closes any pull request from an
      author without write access and replies with that link. The maintainer's to send; everything a
      reviewer looks at is already in place — `plugin.json` / `marketplace.json` versions in lockstep
      with `package.json` (`scripts/sync-plugin-version.mjs` on `npm version`), `SKILL.md`
      frontmatter that passes their `validate-frontmatter.ts` (`name` + `description`, quoted where a
      value carries YAML special characters), LICENSE (MIT) and `SECURITY.md`. The one thing missing
      is a `README.md` in the plugin root — their documented layout expects one and ours lives only
      at repo root.

Two things to know before spending time on it. **The entry is a copy, not a reference:** the
directory stores third-party plugins under `external_plugins/<name>/` with just
`.claude-plugin/plugin.json` (plus `.mcp.json` where relevant) and lists them in the root
`marketplace.json` with `source: "./external_plugins/<name>"`, a `category` and sometimes
`tags: ["community-managed"]`. Content is copied in by Anthropic — our repo is not referenced as a
git source, so a directory entry has to be re-synced on every release. **And the shape may not
fit:** when this was last checked (2026-08-28) all 13 external entries were MCP-server wrappers and
none was a skill-only plugin, so a skills-only submission may not be what they curate. Re-check the
directory before spending time on the form.

## Funding — a way to support the project, and the two traps in it

Nothing in the repository asks for support today: no `funding` field in `package.json`, no
`.github/FUNDING.yml`, no section in the README or on the docs site. The mechanics are a couple of
hours' work; the reason this is a TODO rather than a done thing is that two decisions have to be
made first, and both are the maintainer's, not a coding task.

**Both items below are the maintainer's to decide, not a coding task; asked and deferred
2026-09-04.** Nothing is wired until the payment links exist.

- [ ] **Wire the standard funding surfaces, once payment links exist.** `funding` in `package.json`
      so `npm fund` surfaces the project to everyone who installed it; `.github/FUNDING.yml` for the
      Sponsor button; a short section in `README.md`, the docs site and the landing page; SVG QR
      codes generated offline into `assets/` from the payment URLs. One sentence, stated once, and
      linked from the other surfaces rather than repeated — the same rule the benchmark numbers
      follow, and for the same reason.
- [ ] **Choose the channels.** Recurring payments with a reader-chosen amount are supported
      everywhere, so the choice is not about features. It is about who can actually pay: GitHub
      Sponsors and Ko-fi reach an international audience and integrate with `npm fund`; Boosty and
      CloudTips reach Russian cards. Two blocks may be needed, and that is fine — it is what the
      audience split already looks like.

Two traps, recorded because they are easy to get wrong and expensive to undo:

- **Never publish card numbers.** A PAN in a public repository is indexed and scraped within
  hours, is usable for card-not-present payments, and cannot be revoked without reissuing the
  card; GitHub's secret scanning flags it as well. Payment _links_ are revocable, replaceable and
  measurable. This is settled — do not revisit it, and do not accept a "just for now" version.
- **The wording on the button does not decide the tax treatment.** Labelling support as a gift
  changes nothing by itself: in most jurisdictions recurring payments received in connection with
  one's own work are income whatever the button says, and regularity is precisely the signal that
  gets looked at. What does matter — the recipient's status, the platform's role as payer,
  residency — is a question for an accountant, to be settled _before_ a channel is switched on
  rather than after. Not a coding decision, and not something to design around in the repository.

## Mutation testing — faster feedback than Stryker, 2026-11-07

A consumer suite of 10–12k specs on the library runs in 2–3 minutes; Stryker over the same specs
takes about 40. The last report here (`reports/mutation/mutation.json`) says where the time goes:
3227 mutants over 2732 tests, covering-test count median 34 / p90 448 / max 1185, and 350 static
mutants that each run the whole suite — an upper bound of ~956k test runs against ~306k for every
other mutant combined (76 %; bail on first kill makes the real share lower, not different in
kind). Tuning Stryker came first and shipped (`test:mutation:branch`, the weekly run; numbers in
`CONTRIBUTING.md` → "Mutation testing"); the two ideas left each want a measurement before the next is
started.

- [ ] **Report unverified spy interactions during the normal run.** The library sees every call
      to every spy, so it can say which calls no assertion looked at, which were asserted without
      their arguments (`toHaveBeenCalled()`, `expect.anything()`), and which `resolveWith` /
      `nextWith` values never reached an assertion. Those are the usual survivors of
      `BlockStatement` (631 here), argument and return-value mutants. Shape: an opt-in
      `setupAutoSpy({ unverifiedCalls: 'warn' | 'error' })`, near-zero cost, in the 2-minute run.
      Validate it against the survivors in `mutation.json` — worth shipping if it predicts more
      than half of them; a lint rule in `/eslint-plugin` for the static half is the follow-up.
- [ ] **An in-process mutation runner, `vitest-auto-spy/mutate`.** A Vite plugin on `oxc-parser`
      writes mutant schemata switched by a global; a custom Vitest `runner` imports each spec once,
      collects per-test coverage, then per mutant re-runs only the covering tests' hooks and bodies
      without re-importing modules. That removes the per-mutant import/setup/TestBed cost, which
      dwarfs the test bodies, and is sound because spies are rebuilt in `beforeEach` and
      `resetAutoSpy` / stray-timer and stray-listener tracking catch state leaking between reruns.
      Start with extreme mutation only (a method body becomes `return` of a default — 1–3 mutants
      per method, finds pseudo-tested methods), not Stryker's operator set. Open problems: infinite
      loops in a mutant (loop hit counters plus a worker restart), `beforeAll` and module-level
      state breaking reruns (detect by rerunning the unmutated code and falling back to a fresh
      import for that file). The orchestrating CLI belongs with `mutate-file`; the runner is TS.
      Prototype on two or three `src/lib/*` files and compare against Stryker on the same set.
