---
title: Testing without the DOM
description: Write Angular component specs that never read markup - assert on signals, outputs and spies, render with renderShallow, and enforce it with the templates 'never' lint option.
---

# Testing without the DOM

Use `renderShallow` to test Angular component behavior without checking markup. Call its methods
and assert on its signals, outputs, and service calls. Leave markup checks to end-to-end tests. The
example needs a small setup file, shown in [Set up the test file](#set-up-the-test-file).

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

The component subscribes to `CartService.load()` in `ngOnInit`. It has a `total` computed signal, a
`removed` output and an async `remove(item)` method that calls `CartService.remove(id)`.

- **`renderShallow`** creates the component in the regular `TestBed`. Child components are dropped
  and the template is blank. Signals, inputs, lifecycle hooks and dependency injection work as usual.
  Set inputs with the `inputs` option, for example `renderShallow(ProfileComponent, { inputs: { userId: 1 } })`;
  they are set before the first change detection. It returns the component and the usual
  `ComponentFixture` as `fixture`. All options are in
  [Shallow component rendering](/adapters/angular#shallow-component-rendering).
- **`detectChanges: false`** stops `renderShallow` from running the first change detection (and
  so `ngOnInit`). That gives you a moment to set the spy's answers. Then `fixture.detectChanges()`
  runs `ngOnInit`. Without the option, `ngOnInit` has already run when `renderShallow` returns.
- **`provideAutoSpy(CartService)`** puts a spy of `CartService` into dependency injection.
  **`injectSpy(CartService)`** gets that spy back, typed.
- **`nextWith(items)`** makes `load()` return an `Observable` that emits `items`. It needs
  `import 'vitest-auto-spy/rxjs'` once, in the setup file below ([RxJS](/runtimes/rxjs)). **`resolveWith()`** makes
  `remove()` resolve.

## Set up the test file

The spec needs two lines of global setup: `import 'vitest-auto-spy/rxjs'` for `nextWith`, and the
signal matchers for `toHaveSignalValue`. Put them in one setup file:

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

## Turn the lint policy on

Add this block to `eslint.config.js`, or merge the `rules` part into the block that already applies
the [plugin](/utilities/eslint-plugin) to your specs:

```js
// eslint.config.js
import autoSpy from 'vitest-auto-spy/eslint-plugin';

export default [
  {
    files: ['**/*.spec.ts'],
    ...autoSpy.configs.recommended,
    rules: {
      ...autoSpy.configs.recommended.rules,
      'vitest-auto-spy/prefer-render-shallow': ['warn', { templates: 'never' }],
    },
  },
];
```

`templates` takes two values:

- `'as-needed'` (the default): if a spec renders with `TestBed.createComponent` but never reads the
  DOM, the full render is wasted, and the rule suggests `renderShallow`.
- `'never'`, used here: the rule reports DOM reads and real renders in every spec. The three
  categories are listed below. Directive specs are exempt; see [Test a directive](#test-a-directive).

Start with `'warn'` while you migrate existing specs. Switch to `'error'` once they are clean, so CI
blocks new DOM reads.

With `'never'` and no `categories` option, the rule checks all three categories:

- `'dom-access'`: DOM reads, such as `nativeElement`, `By.*`, `document`, or `inject(DOCUMENT)`.
- `'template-rendering'`: `TestBed.createComponent`, and a `template` or `keepTemplate: true` option
  in a `renderShallow` call. [`prepareShallow`](/adapters/angular#the-same-options-in-every-test-—-prepareshallow) renders like `renderShallow` with options
  shared by several tests, and its options are checked the same way. An options object kept in a
  variable is not checked.
- `'test-component'`: a `@Component` with markup declared in the spec.

To enable only some checks, list them: `{ templates: 'never', categories: ['dom-access'] }` reports
only DOM reads. To give each folder its own list, add one config block per folder, as in the
[example in the rule reference](/utilities/eslint-rules#prefer-render-shallow).

**Expect to rewrite some tests.** In a blank template `viewChild` finds nothing, so code that
depends on it stops running. For example, a method that starts with `if (!this.table()) return;`, where
`table = viewChild(MatTable)`, now always returns early. Those lines are now untested. Only an
e2e test or a spec that keeps the template covers them again; see
[When you still need the template](#when-you-still-need-the-template). How many tests and how much coverage this cost one project: [Behind the `prefer-render-shallow` rule](/core/performance#behind-the-prefer-render-shallow-rule).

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

The rule makes an exception for directive specs. If a file imports `createDirectiveHost` from
`vitest-auto-spy/angular`, the rule does not report `TestBed.createComponent`, DOM reads or test
components with markup anywhere in that file. So you can check the element the directive changes.
The exemption does not cover `renderShallow(X, { keepTemplate: true })`: that call is still reported.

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
