# Unreleased

> **`CHANGELOG.md` (repo root) is the single source of truth.** This file is only an optional
> local staging mirror — GitHub Release notes are taken from the root `CHANGELOG.md` (and from
> Conventional Commits only when a version has no section there yet), so nothing here is pasted
> anywhere. See `CONTRIBUTING.md` → "Releasing".

_Last released: **v5.72.0** — the git tag, `package.json` and `CHANGELOG.md` agree._

## Staged for the next release

<!-- Add user-facing items here as work lands, mirroring `## [Unreleased]` in the root CHANGELOG. -->

- Typed statics through `createSpyClass(Class, config, { statics: true })` and symbol-keyed members in `explainSpy`.
- `blockNetwork` next to MSW 3 `setupServer()`, per-test console records under `test.concurrent`, and Storybook's `expect` accepting auto-spies.
- `mockDeep` chaining and `settledResults` seeding on Bun and `node:test`.
- `prefer-set-inputs` quiet in files that never render, and the Analog 2.9.0 cache bound in `doctor` and `perf`.
