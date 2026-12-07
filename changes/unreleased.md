# Unreleased

> **`CHANGELOG.md` (repo root) is the single source of truth.** This file is only an optional
> local staging mirror — GitHub Release notes are taken from the root `CHANGELOG.md` (and from
> Conventional Commits only when a version has no section there yet), so nothing here is pasted
> anywhere. See `CONTRIBUTING.md` → "Releasing".

_Last released: **v5.73.0**._

## Staged for the next release

<!-- Add user-facing items here as work lands, mirroring `## [Unreleased]` in the root CHANGELOG. -->

- NestJS `injectSpy` can check the listed `requireMethods` before a test configures them.
- Observable properties support `nextWithValues(values, { mode: 'push' })` for current subscribers, including while cold values are pending. Reconfiguration from a callback preserves the new stream. `nextWithPerCall` is available only on methods and their `calledWith` chains; without arguments it returns an empty list.
- `calledWith` matches regular expressions by pattern and flags even if they override `toString()` or `Symbol.toStringTag`. A second equivalent configuration replaces the first.
- The ESLint plugin adds `matcherRegisteringHelpers`, `installOnceHelpers`, `no-mock-return-value-over-called-with`, and `prefer-typed-overrides`.
- `doctor` checks legacy ESLint plugin names and more Angular constructors without mistaking commented decorators for real ones.
- The performance reporter can include optional `eventLoopUtilization` readings from the local probe in raw JSON.
- The documentation adds migration and testing recipes, publishes individual Markdown downloads without duplicate HTML pages, and rebuilds after an automatic release stamps the displayed version.

- CLI file updates handle long filenames and preserve the original write error if temporary cleanup fails.
