# TODO — what is still open

Only work that is still to be taken. Shipped work lives in `CHANGELOG.md` and in git history; the
questions that were asked, measured and closed with a "no" live in [`DECISIONS.md`](./DECISIONS.md),
which is where this file's `[~]` entries went on 2026-09-10 — a decision is not a task.

## Documentation and adoption

- [ ] **Try the Angular 22 exercise with human readers.** The failure and one-line fix run on Angular 22. Two first-time agent readers solved the EN and RU tasks in two pages each. Repeat with developers before treating this as a usability result.
- [ ] **Verify accessibility in the rendered site.** Check keyboard navigation, screen-reader announcements, zoom and the narrow layout in both languages. Confirm whether the theme's sidebar and appearance controls still produce the issues detected in the static HTML. The 2026-12-06 HTML check still reports 24 unnamed switches and 60 nested interactive elements on 12 pages.
- [ ] **Measure Markdown discovery after deployment.** Local copies for installation, factory choice and strict-mode errors use 78–83% fewer uncompressed bytes than the corresponding HTML files. Check whether assistants actually follow the links and answer correctly on the deployed site.

## Lint rules

- [ ] **Two forms `no-private-member-access` cannot see.** A member reached through a variable
      holding a **union** of classes, and a `#private` field — the second is unreachable by bracket
      access, by a cast and by `Object.getPrototypeOf` alike, so there is nothing to report for it.
      The union case is the one worth building, and it is worth building when a suite produces it.
- [ ] **Derive `vitest/require-hook` helper lists at generation time.** The plugin now ships
      `hookRegisteringHelpers`, `matcherRegisteringHelpers` and `installOnceHelpers`, with source
      drift tests. Only move derivation into `export-map:check` if it replaces, rather than doubles,
      those checks.

## Mocking follow-ups, 2026-09-19

- [ ] **Passthrough, on demand only:** a named getter passed through to the real read (needs the
      accessor spy to take the original getter as its scaffold, so a reset returns to it), and
      lifecycle hooks recorded while still running for real. The shared `ANGULAR_LIFECYCLE_HOOKS` list
      already exists; wait for a consumer example that needs to capture the framework’s call.

## `doctor` — the catalogue is partly built

`npx vitest-auto-spy doctor` ships, and what every check has in common is that **nothing consumes the
result**: the run is green, and the only reader of a `tsconfig.spec.json` after Jest is gone is
somebody's editor. A full pass produced **52 checks** in five groups — 15 replaceable patterns, 10
silent-pass bugs, 10 repository-level ones, 18 configuration/perf hints and 5 deprecation checks
against this package's own history. The catalogue is a design record, not a count of current finding
IDs: the Vitest 5, coverage and Angular-builder checks came later.

- [ ] **The rest of the sharpened catalogue.** The two that are worth naming, because they
      are the ones a per-file linter can never do, are already shipped: `helper-from-wrong-entry` and
      `no-unawaited-helper`, both driven by `scripts/generate-export-map.mjs`. The rest is a long tail
      to take a few at a time, read-only like the rest of `doctor` — trust before edit rights.

- [ ] **Recheck Analog #2821 when a fix ships.** `analog-fast-compile-ctor-injection` now reports
      defaulted `@Component` parameters and legacy defaulted `@Optional()` service parameters.
      Move the relevant bound only after the [upstream fix](https://github.com/analogjs/analog/issues/2821)
      passes a real TestBed case.

## `perf` — the gate can tell whose a finding is, not yet what kind

- [ ] **Decide whether to ship the event-loop utilisation probe.** The local opt-in runner records
      `eventLoopUtilization` for successful callbacks of at least 100 ms, excluding concurrent
      files, retries and repeats. A synchronous wait also reads high, so this is not a CPU-versus-I/O
      classifier. Validate with real consumer suites before offering it as a public runner or gate
      finding.
- [ ] **A per-file noise model as a possible successor of `--gate-margin`.** `--gate-margin` is one
      factor for every file, so it is either too loose for a steady file or too tight for a noisy
      one. A `.jsonl` history already holds each file's share over up to 30 runs; the median and the
      median absolute deviation (MAD) of those shares give each file its own band, and a reading
      outside the band is news where one inside it is the runner. Open before it replaces the flag:
      how many recorded runs a file needs before its band is trusted (the regression check asks for
      three), and what a file new to the history gets meanwhile.

## Release infrastructure — restore the npm alias and check account settings

The main package already publishes through Trusted Publishing. The npm provenance for `5.73.0`
links to the successful [Auto Release run](https://github.com/ASDAlexey/vitest-auto-spy/actions/runs/47050199159).
The planned January 2027 change to bypass-2FA tokens does not block that workflow. The alias workflow
also uses OIDC, but automatic alias publishing is disabled and an OIDC publish has not been verified.

- [ ] **Decide whether to restore `vitest-auto-spies`.** The name was unpublished on 2026-08-29.
      On 2026-12-06, npm returned 404 for `vitest-auto-spies/latest`. That confirms no public release,
      not whether this account can publish to the name. To restore it, the maintainer publishes an
      unused version and registers the alias's Trusted Publisher using the values in
      [CONTRIBUTING.md](./CONTRIBUTING.md#how-the-two-packages-authenticate-to-npm). If npm rejects the
      first publish, use the actual error to determine whether npm Support is needed.
- [ ] **Verify the alias publishes through OIDC before turning automation back on.** Use an `alias_ref`
      whose version exists for the canonical package but has never been published under the alias.
      Re-running the bootstrap version skips publication and does not test the handshake.
- [ ] **Check and remove stale credentials.** No workflow reads `secrets.NPM_TOKEN`. Before deleting
      the repository secret or revoking the npm token, confirm it is not in use elsewhere. The manual
      npm login is the fallback; the old secret is not.
- [ ] **Verify publishing access in npm.** For the main package, confirm that bypass-2FA tokens are
      disallowed and enable the restriction if needed. Do the same for the alias if it is restored.
      Trusted Publishing still works with this restriction. These settings require maintainer access.

## Official plugin directory — maintainer submission

- [ ] **Submit the plugin bundle via the [Developer Portal](https://claude.ai/directory/manage).**
      Not listed in the public catalogue when checked on 2026-12-06. Skill-only bundles are eligible;
      no MCP server is required. The plugin root is the repository root, with a README and MIT
      licence. See the [submission checklist](https://claude.com/docs/plugins/pre-submission-checklist)
      and [submission guide](https://claude.com/docs/plugins/submit). The full repository and lockfile
      can trigger manual review. This requires the maintainer's account and has not been submitted.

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
