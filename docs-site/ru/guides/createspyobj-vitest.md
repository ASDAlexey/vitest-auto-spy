---
title: Аналог jasmine.createSpyObj в Vitest
description: В Vitest нет createSpyObj. Создайте типизированный спай через createSpyFromClass или createAutoMock либо перенесите вызовы Jasmine на совместимую фабрику из vitest-auto-spy/jasmine.
---

# Аналог `jasmine.createSpyObj` в Vitest

В Vitest нет `createSpyObj`: `vi.fn()` создаёт по одной функции. Ближайший аналог —
`createSpyFromClass(CartApi)` из `vitest-auto-spy`. Один вызов строит весь объект спаев, берёт
имена методов из класса вместо списка строк и типизирует каждый спай по нему. Если есть только
интерфейс, используйте `createAutoMock<CartApi>()`.

```ts
// Jasmine
const api = jasmine.createSpyObj<CartApi>('CartApi', ['load', 'save'], { ready: true });
api.load.and.returnValue(Promise.resolve([{ sku: 'a', price: 2 }]));

// Vitest
const api = createSpyFromClass(CartApi, { overrides: { ready: true } });
api.load.resolveWith([{ sku: 'a', price: 2 }]);
```

Чтобы сохранить `jasmine.createSpyObj(...)`, [импортируйте `{ jasmine }`](#keep-the-calls-as-they-are)
из `vitest-auto-spy/jasmine` и уберите `<CartApi>`. Фабрика выводит имена из переданных аргументов.

Используете Angular `TestBed`? Вот как [подменить провайдер спаем с методом и свойством](#translate-each-createspyobj-form).

Полная спека без Angular:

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

Классы из примера:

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

- **Без списка имён.** `api.save` — спай, хотя его никто не перечислял. Метод, который позже
  появится в `CartApi`, станет спаем во всех спеках без их правки.
- **Типизированные ответы.** `resolveWith` принимает только `CartItem[]`, а `calledWith` — только
  `string`. Опечатка в имени метода — ошибка компиляции, а не `undefined` во время выполнения.
- **`calledWith('c1')`** отвечает только для этого id корзины, как `withArgs('c1')` в Jasmine.

## Перевод каждой формы `createSpyObj` {#translate-each-createspyobj-form}

| Jasmine                                              | Vitest с `vitest-auto-spy`                                                      |
| ---------------------------------------------------- | ------------------------------------------------------------------------------- |
| `createSpyObj('CartApi', ['load', 'save'])`          | `createSpyFromClass(CartApi)`                                                   |
| то же, но `CartApi` — только интерфейс               | `createAutoMock<CartApi>()`                                                     |
| спаи только на часть методов                         | `createSpyFromClass(CartApi, { onlyMethodsToSpyOn: ['load'] })`                 |
| `createSpyObj('CartApi', { load: promise })`         | `createSpyFromClass(CartApi, { returns: { load: promise } })`                   |
| `createSpyObj('CartApi', ['load'], { ready: true })` | `createSpyFromClass(CartApi, { overrides: { ready: true } })`, обычное значение |
| `spy.and.returnValue(x)`                             | `spy.mockReturnValue(x)`                                                        |
| `spy.and.returnValue(Promise.resolve(x))`            | `spy.resolveWith(x)`                                                            |
| `spy.withArgs('c1').and.returnValue(x)`              | `spy.calledWith('c1').mockReturnValue(x)`                                       |

Все помощники и их варианты для Promise и Observable: [Помощники управления](/ru/core/control-helpers).

**В Angular `TestBed`:** Если тест на Jasmine передавал спай с методом и свойством через `useValue`,
подмените провайдер с помощью `overrideAutoSpy`. Задайте значение свойства в `overrides`, а ответ
метода — на спае из `useValue`, прежде чем получать сервис из `TestBed`.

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

Полный пример, в котором Angular передаёт спай другому сервису: [Мок сервиса Angular в Vitest](/ru/guides/angular-mock-service).

## Сравнение с объектом из `vi.fn()`, написанным руками {#compared-with-a-hand-written-vi-fn-object}

Без библиотеки версия `createSpyObj` для Vitest — объектный литерал:

```ts
const api = { load: vi.fn(), save: vi.fn() };
const cart = new Cart(api as unknown as CartApi);

api.load.mockResolvedValue([{ sku: 'a', price: 2 }]);
```

Он работает, но:

- методы перечисляются руками, и список приходится сверять с классом;
- метода, который код начал вызывать, нет, и рабочий код падает с `is not a function`;
- `vi.fn()` не типизирован: `mockResolvedValue('oops')` компилируется;
- объект не является `CartApi`, поэтому нужно приведение `as unknown as`.

## Оставить вызовы как есть {#keep-the-calls-as-they-are}

`vitest-auto-spy/jasmine` экспортирует `createSpyObj`, который принимает аргументы в формате
Jasmine. Спаи сохраняют `.and`, `.calls` и `.withArgs`. Если хотите оставить префикс `jasmine.`,
импортируйте `{ jasmine }` оттуда же. Ни одна из форм не принимает прежний аргумент типа `<CartApi>`:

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

Это мост для набора тестов, который уходит с Jasmine, а не конечная точка:

- имена не проверяются по типу, и объекту всё равно нужно приведение;
- уберите аргумент типа: `createSpyObj<CartApi>(...)` не компилируется, потому что эта версия
  выводит имена из списка;
- импорт этой точки входа добавляет `.and`, `.calls` и `.withArgs` каждому спаю, созданному после
  него.

[Codemod](/ru/utilities/codemod) переписывает `jasmine.createSpyObj(…)` на этот импорт. Заменяйте
вызовы на `createSpyFromClass` или `createAutoMock`, когда правите очередную спеку.

## Что дальше {#next-steps}

- [Выбрать фабрику](/ru/core/auto-mock-by-type#what-each-factory-gives-you-by-default): для класса,
  интерфейса, вложенного объекта или данных.
- [Переход с jasmine-auto-spies](/ru/migrating-jasmine): весь переезд, включая
  [остальные глобалы `jasmine.*`](/ru/migrating-jasmine#jasmine-s-own-globals).
- [Angular](/ru/adapters/angular): `provideAutoSpy` и `injectSpy` подменяют сервис в `TestBed`.
  Короткая версия: [Мок сервиса Angular в Vitest](/ru/guides/angular-mock-service).
