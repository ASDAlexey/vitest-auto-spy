# Unreleased

> **`CHANGELOG.md` (repo root) is the single source of truth.** This file is only an optional
> local staging mirror — GitHub Release notes are taken from the root `CHANGELOG.md` (and from
> Conventional Commits only when a version has no section there yet), so nothing here is pasted
> anywhere. See `CONTRIBUTING.md` → "Releasing".

_Last released: **v5.71.0** — the git tag, `package.json` and `CHANGELOG.md` agree._

## Staged for the next release

<!-- Add user-facing items here as work lands, mirroring `## [Unreleased]` in the root CHANGELOG. -->

- `passthrough: 'unmatched'`, `createSubscriptionLog()`, `findDirective()` and typed statics through `createSpyClass(Class, config, { statics: true })`.
- `blockNetwork` next to MSW 3 `setupServer()`, per-test console records under `test.concurrent`, and Storybook's `expect` accepting auto-spies.
- Spy fixes for large argument graphs, overlapping Set expectations, `mockDeep` chaining and symbol-keyed members in `explainSpy`.
- `perf --gate` per-project readings and the Analog 2.9.0 cache bound in `doctor` and `perf`.
