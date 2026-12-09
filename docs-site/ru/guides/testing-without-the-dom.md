---
title: Тесты без DOM
description: Спеки Angular-компонентов, которые не читают разметку - проверки по сигналам, выходам и спаям, рендер через renderShallow и правило линта с опцией templates 'never'.
---

# Тесты без DOM

Используйте `renderShallow`, чтобы проверить поведение Angular-компонента без разметки. Вызывайте
методы компонента и проверяйте сигналы, выходы и вызовы сервисов. Проверку разметки оставьте
сквозным тестам.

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
    fixture.detectChanges(); // запускает ngOnInit, который подписывается на load()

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

Компонент подписывается на `CartService.load()` в `ngOnInit`. У него есть вычисляемый сигнал
`total`, выход `removed` и асинхронный метод `remove(item)`, который вызывает `CartService.remove(id)`.

- **`renderShallow`** создаёт компонент в обычном `TestBed`. Дочерние компоненты отбрасываются,
  шаблон пустой. Сигналы, входы, хуки жизненного цикла и DI работают как обычно. Входы задаёт
  опция `inputs`, например `renderShallow(ProfileComponent, { inputs: { userId: 1 } })`; они
  ставятся до первой проверки изменений. Возвращает компонент и привычный `ComponentFixture` в поле `fixture`. Все опции — в разделе
  [Поверхностный рендер компонента](/ru/adapters/angular#shallow-component-rendering).
- **`detectChanges: false`** не даёт `renderShallow` запустить первую проверку изменений (а с ней
  `ngOnInit`). Так у вас появляется момент задать ответы спая. Затем `fixture.detectChanges()`
  запускает `ngOnInit`. Без этой опции `ngOnInit` уже выполнен к моменту, когда `renderShallow`
  возвращает результат.
- **`provideAutoSpy(CartService)`** кладёт в DI спай `CartService`. **`injectSpy(CartService)`**
  возвращает этот спай с типами.
- **`nextWith(items)`** заставляет `load()` вернуть `Observable`, который выдаёт `items`. Для этого
  нужна точка входа [RxJS](/ru/runtimes/rxjs), один раз импортированная в сетап-файле ниже.
  **`resolveWith()`** заставляет `remove()` успешно завершиться.

## Настроить сетап-файл {#set-up-the-test-file}

Спеке нужны две глобальные строки: точка входа RxJS для `nextWith` и сигнальные матчеры для
`toHaveSignalValue`. Положите их в один сетап-файл:

```ts
// src/test-setup.ts
import { registerSignalMatchers } from 'vitest-auto-spy/angular/matchers';

import 'vitest-auto-spy/rxjs';

registerSignalMatchers();
```

С Angular CLI (`ng test`) укажите файл в `angular.json`:

```jsonc
"test": {
  "builder": "@angular/build:unit-test",
  "options": {
    // keep the options already here and add this line
    "setupFiles": ["src/test-setup.ts"]
  }
}
```

Со своим `vitest.config.ts` (например, с Analog) укажите его в `test.setupFiles`.

## Включить правило линтера {#turn-the-lint-policy-on}

Добавьте этот блок в `eslint.config.js` или перенесите часть `rules` в блок, который уже подключает
[плагин](/ru/utilities/eslint-plugin) к вашим спекам:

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

Пока переводите существующие спеки, оставьте `'warn'`. Когда они станут чистыми, переключите на
`'error'`, чтобы CI не пропускал новые чтения DOM.

Без опции `categories` правило проверяет все три категории:

- `'dom-access'`: чтения DOM, например `nativeElement`, `By.*`, `document` или `inject(DOCUMENT)`;
- `'template-rendering'`: `TestBed.createComponent`, а также `template` и `keepTemplate: true`,
  если объект опций передан прямо в `renderShallow` или `prepareShallow`;
- `'test-component'`: `@Component` с разметкой, объявленный в спеке.

Чтобы включить только часть проверок, передайте, например,
`{ templates: 'never', categories: ['dom-access'] }`. Так правило будет сообщать только о чтениях DOM.
Чтобы задать разные списки для разных папок, используйте
[пример flat config](/ru/utilities/eslint-rules#prefer-render-shallow).

**Часть тестов придётся переписать.** В одном проекте переписали 18 из 40 тестов в спеке
компонента, а покрытие упало со 100 % до 95,7 %. Код, до которого доходил только шаблон, больше не
выполняется. Например, метод, который начинается с `if (!this.table()) return;`, где
`table = viewChild(MatTable)`, теперь всегда выходит сразу: в пустом шаблоне нет `MatTable`. Эти
строки действительно больше не проверяются. Покрыть их снова может только спека с настоящим
шаблоном или e2e-тест.

## Проверять компонент, а не DOM {#assert-on-the-component-instead-of-the-dom}

| Вместо проверки                            | Проверяйте                                                                                          |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| текста строки                              | сигнал или `computed`, к которому привязана строка: `expect(component.total).toHaveSignalValue(42)` |
| клика по кнопке                            | вызовите обработчик из `(click)`: `component.remove(item)`                                          |
| события, которое видит родитель            | выход: `const removed = vi.fn(); component.removed.subscribe(removed)`                              |
| класса на хост-элементе                    | сигнал или вход, который его задаёт                                                                 |
| входа, который получает дочерний компонент | значение, которое компонент для него вычисляет: `expect(component.chartData()).toEqual([42])`       |
| сервиса, вызванного после клика            | спай: `expect(injectSpy(CartService).remove).toHaveBeenCalledWith(item.id)`                         |

## Проверить директиву {#test-a-directive}

Директива прикрепляется к элементу, поэтому элемент кто-то должен отрендерить. `createDirectiveHost`
строит для неё хост-компонент; в `scope` перечислено то, что импортирует шаблон хоста.

В файле, который импортирует `createDirectiveHost` из `vitest-auto-spy/angular`, правило разрешает
`TestBed.createComponent`, чтение DOM и тестовые компоненты с разметкой, поэтому можно проверить
элемент, который меняет директива. Одноимённая локальная функция не считается. О `keepTemplate: true`
прямо в опциях правило всё равно сообщает, если включена категория `'template-rendering'`.

```ts
import { TestBed } from '@angular/core/testing';
import { createDirectiveHost, findDirective } from 'vitest-auto-spy/angular';

import { HighlightDirective } from './highlight.directive';

const Host = createDirectiveHost({
  template: `<p [appHighlight]="color"></p>`,
  scope: [HighlightDirective],
  props: { color: 'yellow' },
});

TestBed.configureTestingModule({ imports: [Host] });

const fixture = TestBed.createComponent(Host);
fixture.detectChanges();

expect(findDirective(fixture, HighlightDirective).appHighlight()).toBe('yellow');
expect(fixture.nativeElement.querySelector('p').style.backgroundColor).toBe('yellow');
```

Остальные опции: [хост для директивы](/ru/adapters/angular#a-host-for-a-directive-under-test).

## Когда шаблон всё-таки нужен {#when-you-still-need-the-template}

`viewChild`, `contentChild`, проекция контента и `@defer` работают только при настоящей разметке.
Есть два пути:

- проверить это поведение в e2e;
- оставить один файл спеки на `renderShallow(X, { keepTemplate: true })` и в начале файла выключить
  правило комментарием с причиной:

```ts
/* eslint-disable vitest-auto-spy/prefer-render-shallow -- the table reads its rows through viewChild */
```
