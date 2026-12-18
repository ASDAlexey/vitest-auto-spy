---
# https://vitepress.dev/reference/default-theme-home-page
layout: home
title: vitest-auto-spy
description: 'Create typed spies from a class, set their answers, and check calls in Vitest, Bun, node:test, and Rstest.'

hero:
  name: 'vitest-auto-spy'
  text: 'Replace a class dependency in one line'
  tagline: 'Create typed spies from a class. Set the answer, run your code, and check what it called. Works with Vitest, Bun, node:test, and Rstest.'
  actions:
    - theme: brand
      text: Get started
      link: /core/introduction
    - theme: alt
      text: How it compares
      link: /comparison
    - theme: alt
      text: View on GitHub
      link: https://github.com/ASDAlexey/vitest-auto-spy

features:
  - title: Every method, from the real class
    details: 'The spy keeps the class’s method names and types. Rename a method, and TypeScript shows which tests still use the old name.'
    link: /core/create-spy-from-class
  - title: Helpers that match the return type
    details: 'A method returning a Promise gets resolveWith and rejectWith. One returning an Observable gets nextWith and throwWith. With calledWith, a method can return different values for different arguments. createDeferred keeps an awaited dependency pending until the test releases it.'
    link: /core/control-helpers
  - title: Defaults that live with the class
    details: 'Configure a class once in your test setup file with registerAutoSpyDefaults. Every spy of that class starts from it, and each spec adds only what differs.'
    link: /core/create-spy-from-class
  - title: Four runners, one API
    details: 'The same spec runs on Vitest 2.1 to 5, Bun, node:test and Rstest. You change one import, not the tests.'
    link: /runtimes/vitest
  - title: Built for Angular
    details: 'provideAutoSpy and injectSpy for TestBed, shallow rendering, signals, resources, router, HTTP and signal forms. mockElementRefProp replaces element-query setup with one call; createWindowSpies checks browser calls. Works with zoneless and zone.js projects.'
    link: /adapters/angular
  - title: Check spied methods in NestJS
    details: 'In NestJS, injectSpy with requireMethods throws if a listed method is missing or is not a vitest-auto-spy mock.'
    link: /adapters/nestjs
  - title: Nest HTTP tests without an app
    details: 'createHttpExecutionContext builds an HTTP context; invokeNestParamDecorator checks a custom parameter factory with its recorded data, without starting Nest.'
    link: /adapters/nestjs#createhttpexecutioncontext
  - title: Strict mode instead of undefined
    details: 'With strict true, a method you forgot to configure throws instead of returning undefined, naming the class, the method and the arguments.'
    link: /core/strict-mode
  - title: Drive a stream and check its subscriptions
    details: 'Use nextWithValues in push mode to send values to current subscribers of a spied Observable property; track subscriptions with createSubscriptionLog.'
    link: /runtimes/rxjs#nextwith-pushes-nextwithvalues-republishes
  - title: Find a directive in an Angular test
    details: 'findDirective returns the directive instance from a Vitest or Bun fixture and throws if it finds zero or multiple matches.'
    link: /adapters/angular#a-host-for-a-directive-under-test
  - title: Stub one call without replacing the whole method
    details: 'Use passthrough: "unmatched" to call the original when no calledWith rule matches and no default answer is set.'
    link: /core/passthrough
  - title: Lint rules and a codemod
    details: 'Flag unsafe stubs, choose Angular template checks by folder, allow setup calls in vitest/require-hook, and preview jest-auto-spies migrations.'
    link: /utilities/eslint-plugin
  - title: Remove redundant strict options from signal assertions
    details: 'Enable this ESLint autofix only for specs whose signal assertions already compare strictly by default.'
    link: /utilities/eslint-rules#no-redundant-signal-strict
  - title: Leaks fail the test that left them
    details: 'setupAutoSpy catches what one test leaves behind for the next - unrestored globals, stray timers, console output, real network requests. Each report names the test, the file and the fix.'
    link: /utilities/setup
  - title: Typed spies for global functions
    details: Replace fetch with spyOnGlobal('fetch') without calling the original; with setupAutoSpy enabled, the original returns after the test.
    link: /utilities/setup#answering-a-stubbed-fetch-—-stubresponse
  - title: Which test is slow, and why
    details: 'npx vitest-auto-spy perf finds slow spec files and shows where the time went. Add --gate to rerun suspect files and fail CI on confirmed slowdowns.'
    link: /utilities/cli#the-gate
---

<div class="vas-section">

<p class="vas-eyebrow">01 / The idea</p>

## Stop keeping a hand-written mock in sync

<div class="vas-split">

<div>

### The mock you write today

```ts
const users = {
  load: vi.fn(),
  save: vi.fn(),
  remove: vi.fn(),
} as unknown as UserService;

vi.mocked(users.load).mockResolvedValue(user);
vi.mocked(users.save).mockRejectedValue(new HttpError(409));
```

</div>

<div>

### <span class="vas-mark">The line that replaces it</span>

```ts
import { type Spy, createSpyFromClass } from 'vitest-auto-spy';

const users: Spy<UserService> = createSpyFromClass(UserService);

users.load.resolveWith(user);
users.save.rejectWith(new HttpError(409));
```

</div>

</div>

The spy keeps the class’s method names and types. Rename a method, and TypeScript flags the old name in your test. The real constructor never runs. If you only have an interface, use `createAutoMock<T>()`.

![From a class to a passing test: create the spy, set a response, run real code, and check the result and requested URL.](/demos/first-test.svg)

[Getting started](/core/introduction) · [createSpyFromClass](/core/create-spy-from-class) ·
[Control helpers](/core/control-helpers)

</div>

<div class="vas-section">

<p class="vas-eyebrow">02 / Install</p>

## Install and import

```bash
npm i -D vitest-auto-spy
```

Import from the entry point for your test runner. Everything after that line is the same.

```ts
import { createSpyFromClass } from 'vitest-auto-spy'; // Vitest, no config
import { createSpyFromClass } from 'vitest-auto-spy/bun'; // bun:test
import { createSpyFromClass } from 'vitest-auto-spy/node'; // node:test
import { createSpyFromClass } from 'vitest-auto-spy/rstest'; // Rstest
```

The package has no runtime dependencies. `rxjs` and the `@angular/*` packages are needed only for
their own entry points. Angular `TestBed` specs import `provideAutoSpy` and
`injectSpy` from `vitest-auto-spy/angular` (Angular 20 or newer); `createSpyFromClass` works in any
spec. See [Installation](/core/installation).

</div>

<div class="vas-section">

<p class="vas-eyebrow">03 / Slow tests</p>

## Which test is slow, and why

Vitest prints one `Duration` for the whole run. `perf` shows which spec files are slow and where
those files spend time. Add `--gate` to rerun suspect spec files and fail on confirmed slowdowns:

```bash
npx vitest-auto-spy perf --gate
```

```
error  perf-gate-slow-file libs/player/src/lib/vod/vod.component.spec.ts
       The test bodies in this file add up to 9.20s, over the 5.00s budget (…). Re-measured on its own: 8.70s, still over budget.

       ┌─ measurements ────────────────────────────────────────────────
       │ tests             38   242ms each   20× the median test
       ├─ slowest tests ───────────────────────────────────────────────
       │  527ms  focus > moves through the controls
       ├─ where the time went · CPU profile, 8.41s sampled ────────────
       │ hooks        ███████████░░░░░░░░░ 54%   test bodies 46%
       │ by package   ██████░░░░░░░░░░░░░░  28%  jsdom
       │ in the spec  setUpWith 38%  ·  VodComponent_Template 17%  ·  assertFocus 8%
       ├─ likely cause ────────────────────────────────────────────────
       │ Most of the time is set-up that every test repeats: 54% is in hooks — setUpWith alone is 38%.
       └───────────────────────────────────────────────────────────────
```

The budget scales with the median test of the same run, so a fast laptop and a slow CI machine reach
the same verdict. A file that was slow only because of its neighbours, and is fast when it runs
alone, is reported as _not reproduced_, not as a failure. The profiler loads only for that re-measurement, so a normal run pays
nothing. On Angular specs the card also splits time into `TestBed` setup, component creation, change
detection and compilation. `--code-quality` writes the findings for the GitLab merge request widget.

[The gate](/utilities/cli#the-gate) · [`perf` in full](/utilities/cli#perf-—-where-the-cpu-time-actually-goes) ·
[In CI](/utilities/cli#in-ci)

</div>

<div class="vas-section">

<p class="vas-eyebrow">04 / Where to go next</p>

## Start where you already are

<div class="vas-map">

<div class="vas-map-group">

### Runtimes

- [Vitest](/runtimes/vitest)
- [Bun](/runtimes/bun)
- [Angular on Bun](/runtimes/bun-angular)
- [node:test](/runtimes/node)
- [Rstest](/runtimes/rstest)
- [RxJS](/runtimes/rxjs)

</div>

<div class="vas-map-group">

### Frameworks

- [Angular](/adapters/angular)
- [Angular HTTP](/adapters/angular-http)
- [Angular router](/adapters/angular-router)
- [Signal forms](/adapters/signal-forms)
- [NestJS](/adapters/nestjs)
- [React](/adapters/react)
- [Vue / Pinia](/adapters/vue)
- [Svelte](/adapters/svelte)

</div>

<div class="vas-map-group">

### Coming from

- [jest-auto-spies](/migrating)
- [jasmine-auto-spies](/migrating-jasmine)
- [@ngneat/spectator](/migrating-spectator)
- [@testing-library/angular](/migrating-testing-library-angular)
- [Suites](/migrating-suites)

</div>

<div class="vas-map-group">

### Reference

- [Full API](/api)
- [Glossary](/glossary)
- [Patterns that hold up](/recipes)
- [Strict mode](/core/strict-mode)
- [ESLint plugin](/utilities/eslint-plugin)
- [ESLint rules](/utilities/eslint-rules)
- [Written for AI agents](/agents)

</div>

</div>

<dl class="vas-facts">
  <div class="vas-fact"><dt>Runtime dependencies</dt><dd>0</dd></div>
  <div class="vas-fact"><dt>Runtimes sharing one core</dt><dd>4</dd></div>
  <div class="vas-fact"><dt>Framework adapters</dt><dd>5</dd></div>
  <div class="vas-fact"><dt>Lint rules</dt><dd>62</dd></div>
  <div class="vas-fact"><dt>Core test coverage</dt><dd>100%</dd></div>
</dl>

</div>

<div class="vas-section">

<p class="vas-eyebrow">05 / Already have one</p>

## If a spy library is already in the repo

<div class="vas-closer">

`jest-auto-spies` and `jasmine-auto-spies` have the same API. The codemod rewrites the imports and
the calls, and shows the diff before anything is saved. Spectator, `@testing-library/angular` and
Suites each have a page that maps their helpers to these, line by line.

[What the others do differently](/comparison) · [Migrate your tests](/migrating) ·
[What is new in 4.0](/upgrading-4)

</div>

</div>
