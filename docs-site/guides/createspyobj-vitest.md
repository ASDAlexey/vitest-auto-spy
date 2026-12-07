---
title: jasmine.createSpyObj equivalent in Vitest
description: Vitest has no createSpyObj. Build a typed spy with createSpyFromClass or createAutoMock, or migrate Jasmine calls with the compatibility factory from vitest-auto-spy/jasmine.
---

# `jasmine.createSpyObj` equivalent in Vitest

Vitest has no `createSpyObj`: `vi.fn()` makes one function at a time. The closest equivalent is
`createSpyFromClass(CartApi)` from `vitest-auto-spy`. One call builds the whole object of spies,
reads the method names from the class instead of a string list, and types every spy against it. With
only an interface, use `createAutoMock<CartApi>()`.

```ts
// Jasmine
const api = jasmine.createSpyObj<CartApi>('CartApi', ['load', 'save'], { ready: true });
api.load.and.returnValue(Promise.resolve([{ sku: 'a', price: 2 }]));

// Vitest
const api = createSpyFromClass(CartApi, { overrides: { ready: true } });
api.load.resolveWith([{ sku: 'a', price: 2 }]);
```

To keep `jasmine.createSpyObj(...)`, [import `{ jasmine }`](#keep-the-calls-as-they-are) from
`vitest-auto-spy/jasmine` and drop `<CartApi>`. The factory infers member names from its arguments.

Using Angular `TestBed`? See the [provider override for a spy with a method and a property](#translate-each-createspyobj-form).

A complete spec without Angular:

```ts
// cart.spec.ts
import { beforeEach, describe, expect, it } from 'vitest';
import { type Spy, createSpyFromClass } from 'vitest-auto-spy';

import { Cart } from './cart';
import { CartApi } from './cart-api';

describe('Cart', () => {
  let api: Spy<CartApi>;
  let cart: Cart;

  beforeEach(() => {
    api = createSpyFromClass(CartApi);
    cart = new Cart(api);
  });

  it('adds up the loaded items', async () => {
    api.load.calledWith('c1').resolveWith([
      { sku: 'a', price: 2 },
      { sku: 'b', price: 3 },
    ]);

    await expect(cart.total('c1')).resolves.toBe(5);
    expect(api.save).not.toHaveBeenCalled();
  });
});
```

The classes in this example:

```ts
// cart-api.ts
export interface CartItem {
  sku: string;
  price: number;
}

export class CartApi {
  ready = false;

  async load(cartId: string): Promise<CartItem[]> {
    const response = await fetch(`/api/carts/${cartId}`);
    return response.json();
  }

  async save(cartId: string, items: CartItem[]): Promise<void> {
    await fetch(`/api/carts/${cartId}`, { method: 'PUT', body: JSON.stringify(items) });
  }
}

// cart.ts
import type { CartApi } from './cart-api';

export class Cart {
  constructor(private readonly api: CartApi) {}

  async total(cartId: string): Promise<number> {
    const items = await this.api.load(cartId);
    return items.reduce((sum, item) => sum + item.price, 0);
  }
}
```

- **No list of names.** `api.save` is a spy although nothing named it. A method added to `CartApi`
  later is a spy in every spec, with no spec change.
- **Typed answers.** `resolveWith` accepts only a `CartItem[]`, and `calledWith` only a `string`.
  A misspelled method is a compile error, not an `undefined` at run time.
- **`calledWith('c1')`** answers only for that cart id, like `withArgs('c1')` in Jasmine.

## Translate each `createSpyObj` form

| Jasmine                                              | Vitest with `vitest-auto-spy`                                                |
| ---------------------------------------------------- | ---------------------------------------------------------------------------- |
| `createSpyObj('CartApi', ['load', 'save'])`          | `createSpyFromClass(CartApi)`                                                |
| the same, with only an interface `CartApi`           | `createAutoMock<CartApi>()`                                                  |
| only some methods are spies                          | `createSpyFromClass(CartApi, { onlyMethodsToSpyOn: ['load'] })`              |
| `createSpyObj('CartApi', { load: promise })`         | `createSpyFromClass(CartApi, { returns: { load: promise } })`                |
| `createSpyObj('CartApi', ['load'], { ready: true })` | `createSpyFromClass(CartApi, { overrides: { ready: true } })`, a plain value |
| `spy.and.returnValue(x)`                             | `spy.mockReturnValue(x)`                                                     |
| `spy.and.returnValue(Promise.resolve(x))`            | `spy.resolveWith(x)`                                                         |
| `spy.withArgs('c1').and.returnValue(x)`              | `spy.calledWith('c1').mockReturnValue(x)`                                    |

Every helper and its Promise and Observable variants: [Control helpers](/core/control-helpers).

**In Angular `TestBed`:** If your Jasmine test passed a spy with both a method and a property as
`useValue`, replace the provider with `overrideAutoSpy`. Set the property in `overrides` and stub the
method on `useValue` before injecting the service.

```ts
import { TestBed } from '@angular/core/testing';
import { expect, it } from 'vitest';
import { overrideAutoSpy } from 'vitest-auto-spy/angular';

import { CartApi } from './cart-api';

it('injects the cart API spy', async () => {
  const provider = overrideAutoSpy(CartApi, { overrides: { ready: true } });
  provider.useValue.load.resolveWith([{ sku: 'a', price: 2 }]);

  TestBed.configureTestingModule({ providers: [CartApi] });
  TestBed.overrideProvider(CartApi, provider);

  const injected = TestBed.inject(CartApi);
  expect(injected.ready).toBe(true);
  await expect(injected.load('c1')).resolves.toEqual([{ sku: 'a', price: 2 }]);
});
```

For a complete example with a service that receives the spy through dependency injection, see
[Mock an Angular service in Vitest](/guides/angular-mock-service).

## Compared with a hand-written `vi.fn()` object

Without a library, the Vitest version of `createSpyObj` is an object literal:

```ts
const api = { load: vi.fn(), save: vi.fn() };
const cart = new Cart(api as unknown as CartApi);

api.load.mockResolvedValue([{ sku: 'a', price: 2 }]);
```

It runs, but:

- you list the methods by hand and keep the list in step with the class;
- a method the code starts calling is missing, and production code throws `is not a function`;
- `vi.fn()` is untyped: `mockResolvedValue('oops')` compiles;
- the object is not a `CartApi`, so it needs the `as unknown as` cast.

## Keep the calls as they are

`vitest-auto-spy/jasmine` exports a `createSpyObj` that accepts Jasmine-style arguments. Its spies
keep `.and`, `.calls` and `.withArgs`. To keep the `jasmine.` prefix, import `{ jasmine }` from the
same entry instead. Neither form accepts the old `<CartApi>` type argument:

```ts
import { expect, it } from 'vitest';
import { jasmine } from 'vitest-auto-spy/jasmine';

import { Cart } from './cart';
import type { CartApi } from './cart-api';

it('adds up the loaded items', async () => {
  const api = jasmine.createSpyObj('CartApi', ['load', 'save'], { ready: true });
  api.load.and.returnValue(Promise.resolve([{ sku: 'a', price: 2 }]));

  await expect(new Cart(api as unknown as CartApi).total('c1')).resolves.toBe(2);
  expect(api.load).toHaveBeenCalledWith('c1');
});
```

This is a bridge for a suite that is moving off Jasmine, not the destination:

- the names are not checked against a type, and the object still needs a cast;
- drop the type argument: `createSpyObj<CartApi>(...)` does not compile, because this version infers
  the names from the list;
- importing the entry adds `.and`, `.calls` and `.withArgs` to every spy created after it.

The [codemod](/utilities/codemod) rewrites `jasmine.createSpyObj(…)` to this import. Replace the
calls with `createSpyFromClass` or `createAutoMock` as you touch each spec.

## Next steps

- [Pick a factory](/core/auto-mock-by-type#what-each-factory-gives-you-by-default): a class, an
  interface, a nested object or plain data.
- [Migrating from jasmine-auto-spies](/migrating-jasmine): the whole move, including
  [the other `jasmine.*` globals](/migrating-jasmine#jasmine-s-own-globals).
- [Angular](/adapters/angular): `provideAutoSpy` and `injectSpy` replace a service in `TestBed`.
  A short version: [Mock an Angular service in Vitest](/guides/angular-mock-service).
