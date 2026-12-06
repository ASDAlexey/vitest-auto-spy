---
title: Vue / Pinia
description: provideAutoSpy builds a global.provide map for @vue/test-utils, and createSpyFromClass spies a class-based Pinia store.
---

# Vue / Pinia

`vitest-auto-spy/vue` gives a mounted component a spy instead of a real service. A spy is a
stand-in object: every method records its calls and returns what you set. You need it when a
component gets a class-based service through `provide` / `inject`, or uses a Pinia store written as
a class.

`vitest-auto-spy/vue` is an entry: the import path you use in Vue specs. Besides `provideAutoSpy`, it
exports the core API of the library: `createSpyFromClass`, `createAutoMock`, the `Spy<T>` type,
`asInstance`, `resetAutoSpy` and the rest.

```ts
import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { createSpyFromClass } from 'vitest-auto-spy/vue';

import Greeting from './Greeting.vue';
import { UserService, UserServiceKey } from './user.service';

it('renders the name the service returns', () => {
  const users = createSpyFromClass(UserService);
  const provide = { [UserServiceKey]: users };

  users.getName.calledWith(1).mockReturnValue('Ada');

  const wrapper = mount(Greeting, {
    props: { userId: 1 },
    global: { provide },
  });

  expect(wrapper.text()).toContain('Ada');
  expect(users.getName).toHaveBeenCalledWith(1);
});
```

`users.getName.mockReturnValue('Ada')` answers
`'Ada'` to every call; `calledWith(1)` before it limits the answer to calls with `1`.

## `provideAutoSpy(token, Class, config?)`

Returns a `global.provide` map with one entry, `{ [token]: Spy<Class> }`. Pass it as
`global: { provide }` to `mount`.

| Parameter | Type                     | Meaning                                                                      |
| --------- | ------------------------ | ---------------------------------------------------------------------------- |
| `token`   | `string \| symbol`       | the key the component injects; an `InjectionKey<T>` is a symbol, so it works |
| `Class`   | class                    | the class whose methods become spies                                         |
| `config`  | options or a method list | same as the second argument of `createSpyFromClass` (see below)              |

For a string literal, `provideAutoSpy('users', UserService).users` gives you the spy directly. For a key typed as `'users' | 'backup'`, check `'users' in provide` before reading `provide.users`.

The options you will use most in `config`:

- `onlyMethodsToSpyOn: ['getName']` — spy only these methods.
- `gettersToSpyOn: ['isAdmin']` — also spy a `get` accessor (see the store section below).
- `strict: true` — a method you did not configure throws instead of returning `undefined`.

The full list is on [createSpyFromClass](/core/create-spy-from-class).

For Vue `InjectionKey<T>` tokens, keep the spies before merging maps. TypeScript cannot distinguish those symbols when you read the merged map.

```ts
const users = createSpyFromClass(UserService);
const cart = createSpyFromClass(CartStore, { onlyMethodsToSpyOn: ['total', 'checkout'] });
const provide = { [UserServiceKey]: users, [CartKey]: cart };
```

## A class-based Pinia store

A store written as a class is an ordinary class, so `createSpyFromClass` turns every action and
getter into a spy:

```ts
import { expect, it } from 'vitest';
import { type Spy, createSpyFromClass } from 'vitest-auto-spy/vue';

import { CartStore } from './cart.store';

it('drives the store the component talks to', async () => {
  const cart: Spy<CartStore> = createSpyFromClass(CartStore);

  cart.itemCount.mockReturnValue(3); // itemCount() is a method
  cart.checkout.resolveWith({ orderId: 'ord_42' }); // checkout() returns a Promise

  expect(cart.itemCount()).toBe(3);
  await expect(cart.checkout('tok_abc')).resolves.toEqual({ orderId: 'ord_42' });
  expect(cart.checkout).toHaveBeenCalledWith('tok_abc');
});
```

An action you did not configure records the call and returns `undefined`. No real store code runs.

Methods become spies automatically. A real `get` accessor (`get total() { … }`) does not. To control
one, list it in `gettersToSpyOn` and set its value through `accessorSpies`:

```ts
const cart = createSpyFromClass(CartStore, { gettersToSpyOn: ['total'] });

cart.accessorSpies.getters.total.mockReturnValue(42);
```

More in [Accessor spies](/core/create-spy-from-class#accessor-spies-—-accessorspies).

**Common mistake:** a setup store, `defineStore('cart', () => …)`, is a plain object of refs and
functions, not a class, so `createSpyFromClass` has nothing to read. Use
[`createAutoMock<T>()`](/core/auto-mock-by-type): it builds the same spy from the store's type,
as the next section shows.

## A Pinia setup store

A setup store and the component that uses it:

```ts
// cart.store.ts
import { defineStore } from 'pinia';
import { computed, ref } from 'vue';

export interface CartItem {
  sku: string;
  price: number;
}

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>([]);
  const total = computed(() => items.value.reduce((sum, item) => sum + item.price, 0));

  function add(item: CartItem) {
    items.value.push(item);
  }

  async function checkout(token: string): Promise<{ orderId: string }> {
    const response = await fetch('/api/checkout', { method: 'POST', body: token });
    return response.json();
  }

  return { items, total, add, checkout };
});
```

```vue
<!-- CartSummary.vue -->
<script setup lang="ts">
import { ref } from 'vue';

import { useCartStore } from './cart.store';

const cart = useCartStore();
const orderId = ref('');

async function pay() {
  orderId.value = (await cart.checkout('tok_abc')).orderId;
}
</script>

<template>
  <p>{{ cart.items.length }} items, {{ cart.total }} total</p>
  <button @click="pay">Pay</button>
  <p v-if="orderId">Order {{ orderId }}</p>
</template>
```

The test replaces `useCartStore` with a function that returns a spy built from the store's type:

```ts
// CartSummary.spec.ts
import { flushPromises, mount } from '@vue/test-utils';
import { expect, it, vi } from 'vitest';
import { asInstance, createAutoMock } from 'vitest-auto-spy/vue';

import CartSummary from './CartSummary.vue';
import { useCartStore } from './cart.store';

vi.mock('./cart.store');

type CartStore = ReturnType<typeof useCartStore>;

it('renders the cart and pays through the store', async () => {
  const cart = createAutoMock<CartStore>({ items: [{ sku: 'book', price: 12 }], total: 12 });
  vi.mocked(useCartStore).mockReturnValue(asInstance(cart));
  cart.checkout.resolveWith({ orderId: 'ord_42' });

  const wrapper = mount(CartSummary);
  expect(wrapper.text()).toContain('1 items, 12 total');

  await wrapper.get('button').trigger('click');
  await flushPromises();

  expect(cart.checkout).toHaveBeenCalledWith('tok_abc');
  expect(wrapper.text()).toContain('Order ord_42');
  expect(cart.add).not.toHaveBeenCalled();
});
```

- `vi.mock('./cart.store')` turns `useCartStore` into a `vi.fn()`; `mockReturnValue` makes it
  return the spy. No Pinia instance is created, so the test needs no `createPinia()` or
  `setActivePinia()`.
- `ReturnType<typeof useCartStore>` is the store as the component sees it: refs and computed values
  are unwrapped, so `items` is a `CartItem[]` and `total` is a `number`.
- `asInstance(cart)` passes the spy where TypeScript expects the store type.
- Actions (`checkout`, `add`) become spies. Configure them with `resolveWith`,
  `mockReturnValue` or `calledWith`, and assert on them as usual.

**Common mistake:** leaving state or a getter out of the first argument. Every member you do not set
there is a spy function, so the template prints the function for `cart.total` and `cart.items.length` is `0`.
Pass state and getters as plain values. They are not reactive: set them before `mount`.

## Which runner

This entry re-exports the whole core API, so one import is enough. It never imports `vue`, `pinia`
or `@vue/test-utils`.

It does import `vitest`, so it does not load under `bun test` or `node --test`. On those runners,
import `createSpyFromClass` from your runner's entry (`vitest-auto-spy/bun`, `vitest-auto-spy/node`)
and build the `provide` map by hand: `{ [UserServiceKey]: createSpyFromClass(UserService) }`.

If a setup file already imports a runner entry such as `vitest-auto-spy/bun`, that runner's mocks
stay in use after you import this entry.
