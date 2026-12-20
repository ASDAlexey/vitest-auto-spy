---
title: Вызов оригинала, когда аргументы не совпали
description: Задайте ответ через calledWith для выбранных аргументов и сохраните исходную реализацию для остальных вызовов.
---

# Вызов оригинала, когда аргументы не совпали

Передайте `passthrough: 'unmatched'`, чтобы подменить ответ для конкретного аргумента, а не для всего метода.

```ts
import { createSpyFromInstance } from 'vitest-auto-spy';

const prices = createSpyFromInstance({ price: (sku: string) => sku.length }, { passthrough: 'unmatched' });
prices.price.calledWith('sale').mockReturnValue(0);

prices.price('sale'); // 0 при каждом совпадении
prices.price('apple'); // 5 из исходной функции
```

При `passthrough: true` настройка `calledWith` по-прежнему отключает оригинал для всего метода. Если нужны оба ответа, выберите `'unmatched'`.

## Экземпляр класса {#a-class-instance}

Передайте настоящий экземпляр своего класса. Методы его прототипа тоже становятся спаями, а оригинал вызывается с этим экземпляром в роли `this`.

```ts
import { createSpyFromInstance } from 'vitest-auto-spy';

class PriceService {
  price(sku: string): number {
    return sku.length;
  }
}

const prices = createSpyFromInstance(new PriceService(), { passthrough: 'unmatched' });
prices.price.calledWith('sale').mockReturnValue(0);

prices.price('sale'); // 0
prices.price('apple'); // 5 из PriceService.price
```

**Записывайте чтения настоящего геттера.** Передайте имена свойств в `passthroughGetters`. Пока
геттер не настроен, спай вызывает исходный геттер. `resetAutoSpy` сбрасывает подмену и возвращает
исходное чтение.

```ts
import { expect } from 'vitest';
import { createSpyFromInstance, resetAutoSpy } from 'vitest-auto-spy';

const cart = createSpyFromInstance(
  {
    subtotal: 20,
    get total(): number {
      return this.subtotal * 1.2;
    },
  },
  { passthroughGetters: ['total'] },
);

expect(cart.total).toBe(24);
expect(cart.accessorSpies.getters.total).toHaveBeenCalledOnce();
cart.accessorSpies.getters.total.mockReturnValue(30);
cart.total; // 30
resetAutoSpy(cart);
cart.total; // снова 24
```

`passthroughGetters` работает независимо от `passthrough` и не требует `gettersToSpyOn`. Если
геттер вызывает методы, которые должны остаться настоящими, включите `passthrough` и для методов.
Парный сеттер остаётся настоящим, если явно не указать его в `settersToSpyOn`.

Выбирайте геттеры, которые возвращают обычные значения, а не функции или Observable. Имена
`constructor`, `addEventListener` и `accessorSpies` недоступны. Передайте все нужные геттеры за один
вызов. Чтобы снова подменить этот экземпляр, сначала вызовите `restoreSpiedInstance`. Если
сохраняете настройки в переменной с явным типом, используйте `GetterPassthroughConfiguration<T>`.
Если вы явно задали тип `Options`, выбранный геттер должен входить в его список геттеров.

Следующее чтение после сброса вызывает геттер, который стоял на объекте при создании спая. Если геттер уже
подменили и нужен именно оригинал, сначала отмените предыдущую подмену её функцией восстановления.
Например, для спая Vitest вызовите `mockRestore()`. `restoreSpiedInstance` снимает только подмены
от `createSpyFromInstance`.

У `createSpyFromClass` опции `passthrough` нет. Он создаёт дублёр без экземпляра, поэтому вызывать нечего. Создайте экземпляр сами и передайте его в `createSpyFromInstance`.

## Моки раннера и модули {#runner-mocks-and-modules}

Мок раннера — это мок из вашего тест-раннера, например `vi.fn()`. `adoptMock` принимает его: добавляет к нему хелперы этой библиотеки, например `calledWith`. Передайте `passthrough` при первом вызове `adoptMock`.

Для модуля передайте `passthrough` в `moduleNamespace` при создании пространства имён. Последующему `adoptMock` на одной из его функций опции уже не нужны.

```ts
import { vi } from 'vitest';
import { adoptMock, moduleNamespace } from 'vitest-auto-spy';

const mock = adoptMock(
  vi.fn((sku: string) => sku.length),
  { passthrough: 'unmatched' },
);
mock.calledWith('sale').mockReturnValue(0);

const namespace = moduleNamespace({ price: (sku: string) => sku.length }, { passthrough: 'unmatched' });
adoptMock(namespace.price).calledWith('sale').mockReturnValue(0); // passthrough уже задан у namespace
```

## Какой ответ побеждает {#which-answer-wins}

На каждый вызов спай выбирает первый подходящий ответ:

1. Ответ `calledWith` при совпадении, даже `undefined`.
2. При промахе `mustBeCalledWith` — ошибка. Оригинал не вызывается.
3. При промахе `calledWith` — явный ответ по умолчанию. Его задают через `returns` рядом с `passthrough`, по имени метода: `{ passthrough: 'unmatched', returns: { price: 10 } }`. Опцию `returns` принимает только `createSpyFromInstance`; у `moduleNamespace` и `adoptMock` её нет.
4. Иначе — оригинал. Для этого вызова он выполняется один раз.

Правило с ограничением, например `calledWith('sale').once()`, перестаёт совпадать после последнего использования. Следующие вызовы с `'sale'` переходят к следующему шагу.

Для метода `this` — исходный экземпляр. Для экспорта модуля и принятого мока `this` — объект, на котором вызвали функцию. Если до `adoptMock` у мока не было реализации, промах возвращает `undefined`.
