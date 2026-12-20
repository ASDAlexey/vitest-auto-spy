# TODO — what is still open

Only work that is still to be taken. Shipped work lives in `CHANGELOG.md` and in git history; the
questions that were asked, measured and closed with a "no" live in [`DECISIONS.md`](./DECISIONS.md),
which is where this file's `[~]` entries went on 2026-09-10 — a decision is not a task.

## Documentation and adoption

- [ ] **Try the Angular 22 exercise with human readers.** The failure and one-line fix run on Angular 22. Two first-time agent readers solved the EN and RU tasks in two pages each. Repeat with developers before treating this as a usability result.
- [ ] **Verify accessibility in the rendered site.** Check keyboard navigation, screen-reader announcements, zoom and the narrow layout in both languages. A 2026-12-20 unfiltered scan of 12 built pages found no unnamed appearance switches and 60 nested interactive sidebar elements. Check whether those sidebar issues persist after hydration.

## Mocking follow-ups, 2026-09-19

- [ ] **Record framework-driven lifecycle calls when a consumer needs them.** Angular view hooks can
      be captured from the component prototype, so an instance spy cannot record them generally.
      Start with the actual framework trigger. Keep real cleanup or other side effects running.

## `doctor` — remaining diagnostics

The design catalogue in [DECISIONS.md](./DECISIONS.md) includes checks that shipped as diagnostics,
ESLint rules, or codemods, and ideas that still need a proven signal. Start with narrow,
read-only checks that can explain their finding from the project's files.

- [ ] **Find Vitest-only entries in non-Vitest specs.** A mixed workspace can have Vitest installed
      and still import a Vitest-only entry in a Bun or `node:test` spec. Require direct runner
      imports as evidence and keep this distinct from the missing-Vitest diagnostic.
- [ ] **Detect missing RxJS setup when the wiring is known.** A non-empty literal `observablePropsToSpyOn`
      list on a library factory requires RxJS support. Follow the test's imports and setup before
      reporting; skip projects whose registration path cannot be resolved.

## `perf` — the gate can tell whose a finding is, not yet what kind

- [ ] **Evaluate per-file noise for historical regression findings.** Compare a median absolute
      deviation band with the current gate on held-out, like-for-like runs and known slowdowns.
      The first trial had too few files above the `--baseline-floor-ms` default of 500 ms and no
      known regression. Keep `--gate-margin` for fixed budgets and define how new, sparse, and
      zero-MAD files fall back to it.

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
