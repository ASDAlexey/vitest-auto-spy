---
title: Тесты без DOM
description: Как проверить поведение Angular-компонента без чтения разметки и включить правило ESLint для таких тестов.
---

# Тесты без DOM

Проверяйте поведение Angular-компонента, а не его разметку. `renderShallow` создаёт компонент
в `TestBed` с пустым шаблоном. Внедрение зависимостей и хуки, например `ngOnInit`, работают как обычно.

## Включить правило линтера {#turn-the-lint-policy-on}

Здесь предполагается, что вы уже используете плоскую конфигурацию ESLint (flat config) и настроили
парсер TypeScript для `**/*.spec.ts`. Если нет, начните с [настройки плагина ESLint](/ru/utilities/eslint-plugin).

Если плагин ещё не подключён для этих спек, добавьте этот импорт в начало `eslint.config.js`:

```js
import autoSpy from 'vitest-auto-spy/eslint-plugin';
```

Добавьте объект ниже в конец существующего массива конфигурации. Сохраните настройки парсера и
остальные элементы массива. Правило предупреждает, когда тест читает DOM или пытается отрисовать
разметку. Точные проверки перечислены ниже, в блоке «Что проверяет правило».

```js
{
  files: ['**/*.spec.ts'],
  plugins: { 'vitest-auto-spy': autoSpy },
  rules: {
    'vitest-auto-spy/prefer-render-shallow': ['warn', { templates: 'never' }],
  },
}
```

Если пресет уже подключает плагин для этих спек, добавьте в тот же массив только объект ниже,
после пресета. Он меняет `prefer-render-shallow`, не затрагивая остальные правила пресета.

```js
{
  files: ['**/*.spec.ts'],
  rules: {
    'vitest-auto-spy/prefer-render-shallow': ['warn', { templates: 'never' }],
  },
}
```

Переключите `warn` на `error`, когда CI должен будет отклонять нарушения.

В тесте ниже `CartPage` вызывает `CartService.load()` при запуске `ngOnInit`. Передайте
`detectChanges: false`, чтобы задать ответ спая до запуска хука. Затем вызовите `fixture.detectChanges()`,
чтобы запустить `ngOnInit`. Без этой опции Angular запустит хук до того, как `renderShallow`
вернёт компонент. Перед запуском примера [подключите поддержку RxJS и матчеры сигналов](#set-up-the-test-file).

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

У `CartPage` есть вычисляемый сигнал `total` и выход `removed`. Асинхронный метод `remove(item)`
вызывает `CartService.remove(id)`.

- **`renderShallow`** создаёт компонент в обычном `TestBed`. Дочерние компоненты отбрасываются,
  шаблон пустой. Сигналы, входы, хуки жизненного цикла и DI работают как обычно. Входы задаёт
  опция `inputs`, например `renderShallow(ProfileComponent, { inputs: { userId: 1 } })`; они
  задаются до первого запуска change detection. Возвращает компонент и привычный `ComponentFixture` в поле `fixture`. Все опции — в разделе
  [Поверхностный рендер компонента](/ru/adapters/angular#shallow-component-rendering).
- **`provideAutoSpy(CartService)`** кладёт в DI спай `CartService`. **`injectSpy(CartService)`**
  возвращает этот спай с типами.
- **`nextWith(items)`** заставляет `load()` вернуть `Observable`, который выдаёт `items`. Для этого
  нужен `import 'vitest-auto-spy/rxjs'`, один раз, в сетап-файле ниже ([RxJS](/ru/runtimes/rxjs)).
  **`resolveWith()`** заставляет `remove()` успешно завершиться.

## Настроить сетап-файл {#set-up-the-test-file}

Используйте общий файл настройки тестов или создайте `src/test-setup.ts`. Подключите поддержку
RxJS для `nextWith` и зарегистрируйте матчеры сигналов для `toHaveSignalValue`:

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
    // оставьте опции, которые здесь уже есть, и добавьте эту строку
    "setupFiles": ["src/test-setup.ts"]
  }
}
```

Со своим `vitest.config.ts` (например, с Analog) укажите его в `test.setupFiles`.
Если список уже есть, сохраните его и добавьте файл, только если его ещё нет в списке.

<details>
<summary>Что проверяет правило</summary>

В режиме по умолчанию `templates: 'as-needed'` правило предлагает заменить `TestBed.createComponent`
на `renderShallow`, если нигде в файле нет чтения DOM. Одно чтение DOM может разрешить рендеринг
и в других тестах того же файла. В режиме `templates: 'never'` правило сообщает о нарушениях даже
в файлах, которым нужен DOM. Исключение — [спеки директив](#test-a-directive).

При `'never'` без опции `categories` правило проверяет все три категории:

- `'dom-access'`: чтения DOM, например `nativeElement`, `By.*`, `document` или `inject(DOCUMENT)`;
- `'template-rendering'`: `TestBed.createComponent`, а также опции `template` и `keepTemplate: true`,
  заданные прямо в вызове `renderShallow` или [`prepareShallow`](/ru/adapters/angular#the-same-options-in-every-test-—-prepareshallow). Правило не проверяет
  опции из переменных и переопределения в последующем вызове `.create()`;
- `'test-component'`: `@Component` с разметкой, объявленный в спеке.

Чтобы включить только часть проверок, перечислите их: `{ templates: 'never', categories: ['dom-access'] }`
сообщает только о чтениях DOM. Чтобы задать каждой папке свой список, добавьте по блоку конфига на папку, как в
[примере в справочнике правила](/ru/utilities/eslint-rules#prefer-render-shallow).

</details>

В пустом шаблоне `viewChild` ничего не находит. Например, если `table = viewChild(MatTable)`,
то `if (!this.table()) return;` всегда завершит метод раньше времени. Чтобы проверить остальной
код, [оставьте шаблон или напишите сквозной тест](#when-you-still-need-the-template).
См. также [результаты перехода на `renderShallow` в одном проекте](/ru/core/performance#behind-the-prefer-render-shallow-rule).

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
строит для неё хост-компонент. `scope` работает как `imports` компонента: перечислите там директиву.

В режиме `templates: 'never'` именованный импорт значения `createDirectiveHost` из
`vitest-auto-spy/angular` или `vitest-auto-spies/angular` даёт исключение для всего файла.
При импорте пространства имён вызовите хелпер, например `angular.createDirectiveHost(...)`.
В обоих случаях правило пропускает чтение DOM, `TestBed.createComponent`, разметку компонентов из
этого файла и опцию `template` в вызове. Но опцию `keepTemplate: true` в вызове оно по-прежнему отмечает.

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

    fixture.componentInstance.color = 'pink'; // тип берётся из `props`
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('p').style.backgroundColor).toBe('pink');
  });
});
```

`findDirective(fixture, HighlightDirective)` возвращает экземпляр директивы с хоста. Чтобы сменить
свойство хоста после первого рендера, присвойте его в `fixture.componentInstance` и вызовите
`fixture.detectChanges()`. Остальные опции: [хост для директивы](/ru/adapters/angular#a-host-for-a-directive-under-test).

## Когда шаблон всё-таки нужен {#when-you-still-need-the-template}

`viewChild`, `contentChild`, проекция контента и `@defer` работают только при настоящей разметке.
Есть два пути:

- проверить это поведение в e2e;
- оставить один файл спеки на `renderShallow(X, { keepTemplate: true })` и в начале файла выключить
  правило комментарием с причиной:

```ts
/* eslint-disable vitest-auto-spy/prefer-render-shallow -- the table reads its rows through viewChild */
```
