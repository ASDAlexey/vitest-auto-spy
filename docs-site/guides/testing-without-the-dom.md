---
title: Testing without the DOM
description: Test Angular component behavior without checking markup and enforce the policy with ESLint.
---

# Testing without the DOM

Test Angular component behavior rather than markup. `renderShallow` creates the component in
`TestBed` with an empty template. Dependency injection and hooks like `ngOnInit` still work.

## Turn the lint policy on

This recipe assumes you already use ESLint flat config and have a TypeScript parser configured for
`**/*.spec.ts`. If not, start with [ESLint plugin setup](/utilities/eslint-plugin).

If the plugin is not registered for those specs, add this import at the top of `eslint.config.js`:

```js
import autoSpy from 'vitest-auto-spy/eslint-plugin';
```

Append this object to your existing config array. Keep your parser and other entries. The rule
warns when a test reads the DOM or tries to render markup. See **What the rule checks** below for the
exact checks.

```js
{
  files: ['**/*.spec.ts'],
  plugins: { 'vitest-auto-spy': autoSpy },
  rules: {
    'vitest-auto-spy/prefer-render-shallow': ['warn', { templates: 'never' }],
  },
}
```

If a preset already registers the plugin for those specs, append just this override to the same
config array, after the preset. It changes `prefer-render-shallow` and keeps the other preset rules.

```js
{
  files: ['**/*.spec.ts'],
  rules: {
    'vitest-auto-spy/prefer-render-shallow': ['warn', { templates: 'never' }],
  },
}
```

Switch from `warn` to `error` when you are ready for CI to reject violations.

In the test below, `CartPage` calls `CartService.load()` in `ngOnInit`. Pass `detectChanges: false`
so you can tell the spy what to return before the hook runs. Then call `fixture.detectChanges()` to
run `ngOnInit`. Without that option, Angular runs the hook before `renderShallow` returns. Before
running the example, [set up RxJS support and the signal matchers](#set-up-the-test-file).

```ts
// cart-page.spec.ts
import { describe, expect, it, vi } from 'vitest';
import { injectSpy, provideAutoSpy, renderShallow } from 'vitest-auto-spy/angular';

import { CartPage } from './cart-page';
import { CartService } from './cart.service';

describe('CartPage', () => {
  const items = [{ id: 7, price: 42 }];

  it('shows the total and removes an item', async () => {
    const { component, fixture } = renderShallow(CartPage, {
      providers: [provideAutoSpy(CartService)],
      detectChanges: false,
    });
    const cart = injectSpy(CartService);
    cart.load.nextWith(items); // load(): Observable<Item[]>
    cart.remove.resolveWith(); // remove(id): Promise<void>
    fixture.detectChanges(); // runs ngOnInit, which subscribes to load()

    expect(component.total).toHaveSignalValue(42);

    const removed = vi.fn();
    component.removed.subscribe(removed);
    await component.remove(items[0]);

    expect(component.total).toHaveSignalValue(0);
    expect(removed).toHaveBeenCalledWith(items[0]);
    expect(cart.remove).toHaveBeenCalledWith(7);
  });
});
```

`CartPage` exposes a `total` computed signal and a `removed` output. Its async `remove(item)`
method calls `CartService.remove(id)`.

- **`renderShallow`** creates the component in the regular `TestBed`. Child components are dropped
  and the template is blank. Signals, inputs, lifecycle hooks and dependency injection work as usual.
  Set inputs with the `inputs` option, for example `renderShallow(ProfileComponent, { inputs: { userId: 1 } })`;
  they are set before the first change detection. It returns the component and the usual
  `ComponentFixture` as `fixture`. All options are in
  [Shallow component rendering](/adapters/angular#shallow-component-rendering).
- **`provideAutoSpy(CartService)`** puts a spy of `CartService` into dependency injection.
  **`injectSpy(CartService)`** gets that spy back, typed.
- **`nextWith(items)`** makes `load()` return an `Observable` that emits `items`. It needs
  `import 'vitest-auto-spy/rxjs'` once, in the setup file below ([RxJS](/runtimes/rxjs)). **`resolveWith()`** makes
  `remove()` resolve.

## Set up the test file

Use your shared test setup file, or create `src/test-setup.ts`. Import RxJS support for `nextWith`
and register the signal matchers for `toHaveSignalValue`:

```ts
// src/test-setup.ts
import { registerSignalMatchers } from 'vitest-auto-spy/angular/matchers';

import 'vitest-auto-spy/rxjs';

registerSignalMatchers();
```

With the Angular CLI (`ng test`), list the file in `angular.json`:

```jsonc
"test": {
  "builder": "@angular/build:unit-test",
  "options": {
    // keep the options already here and add this line
    "setupFiles": ["src/test-setup.ts"]
  }
}
```

With your own `vitest.config.ts` (for example with Analog), list it in `test.setupFiles` instead.
If the list already exists, keep its entries and add the file only if it is not already listed.

<details>
<summary>What the rule checks</summary>

With the default `templates: 'as-needed'`, the rule suggests replacing `TestBed.createComponent`
with `renderShallow` if nothing in the file reads the DOM. One DOM read can allow rendering in other
tests in the same file. With `templates: 'never'`, the rule flags violations even if the file needs
the DOM, except in [directive specs](#test-a-directive).

With `'never'` and no `categories` option, the rule checks all three categories:

- `'dom-access'`: DOM reads, such as `nativeElement`, `By.*`, `document`, or `inject(DOCUMENT)`.
- `'template-rendering'`: `TestBed.createComponent` and inline `template` or `keepTemplate: true`
  options in calls to `renderShallow` or [`prepareShallow`](/adapters/angular#the-same-options-in-every-test-—-prepareshallow). The rule does not check
  options passed through a variable or overrides passed to a later `.create()` call.
- `'test-component'`: a `@Component` with markup declared in the spec.

To enable only some checks, list them: `{ templates: 'never', categories: ['dom-access'] }` reports
only DOM reads. To give each folder its own list, add one config block per folder, as in the
[example in the rule reference](/utilities/eslint-rules#prefer-render-shallow).

</details>

In a blank template, `viewChild` finds nothing. For example, if `table = viewChild(MatTable)`,
then `if (!this.table()) return;` always exits the method early. To cover the remaining code,
[keep the template or write an end-to-end test](#when-you-still-need-the-template).
See also [the results of one project's move to `renderShallow`](/core/performance#behind-the-prefer-render-shallow-rule).

## Assert on the component instead of the DOM

| Instead of checking                 | Check                                                                                   |
| ----------------------------------- | --------------------------------------------------------------------------------------- |
| the text of a row                   | the signal or `computed` the row binds: `expect(component.total).toHaveSignalValue(42)` |
| a button click                      | call the handler that `(click)` binds: `component.remove(item)`                         |
| an event the parent sees            | the output: `const removed = vi.fn(); component.removed.subscribe(removed)`             |
| a class on the host element         | the signal or input that sets it                                                        |
| an input a child component receives | the value the component computes for it: `expect(component.chartData()).toEqual([42])`  |
| a service called after a click      | the spy: `expect(injectSpy(CartService).remove).toHaveBeenCalledWith(item.id)`          |

## Test a directive

A directive attaches to an element, so something has to render one. `createDirectiveHost` builds a
host component for it. `scope` works like a component's `imports`: list the directive there.

In `templates: 'never'` mode, a named value import of `createDirectiveHost` from
`vitest-auto-spy/angular` or `vitest-auto-spies/angular` exempts the whole file. If you use a
namespace import instead, call the helper (for example, `angular.createDirectiveHost(...)`).
In either case the rule skips DOM reads, `TestBed.createComponent`, local component markup, and
inline `template` options. It still reports inline `keepTemplate: true` options.

```ts
// highlight.directive.spec.ts
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { createDirectiveHost, findDirective } from 'vitest-auto-spy/angular';

import { HighlightDirective } from './highlight.directive';

const Host = createDirectiveHost({
  template: `<p [appHighlight]="color"></p>`,
  scope: [HighlightDirective],
  props: { color: 'yellow' },
});

describe('HighlightDirective', () => {
  it('paints the host element', () => {
    TestBed.configureTestingModule({ imports: [Host] });

    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();

    expect(findDirective(fixture, HighlightDirective).appHighlight()).toBe('yellow');
    expect(fixture.nativeElement.querySelector('p').style.backgroundColor).toBe('yellow');

    fixture.componentInstance.color = 'pink'; // typed from `props`
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('p').style.backgroundColor).toBe('pink');
  });
});
```

`findDirective(fixture, HighlightDirective)` returns the directive instance from the host. To change a
host property after the first render, assign it on `fixture.componentInstance` and call
`fixture.detectChanges()`. More options: [a host for a directive](/adapters/angular#a-host-for-a-directive-under-test).

## When you still need the template

`viewChild`, `contentChild`, content projection and `@defer` only work when the markup exists. You
have two options:

- test that behaviour in e2e;
- keep one spec file on `renderShallow(X, { keepTemplate: true })`, with a comment at the top of the
  file that turns the rule off and says why:

```ts
/* eslint-disable vitest-auto-spy/prefer-render-shallow -- the table reads its rows through viewChild */
```
