---
title: Кадры и размеры элементов
description: stubAnimationFrame выполняет requestAnimationFrame, когда скажет спека, а stubElementRect заставляет getBoundingClientRect возвращать размеры; оба снимаются после теста.
---

# Кадры и размеры элементов

Две заглушки для кода, который измеряет элементы или ждёт следующего кадра. jsdom и happy-dom ничего
не раскладывают, поэтому любой элемент имеет размер 0 × 0, а кадры они запускают на своих таймерах.

- `stubAnimationFrame()` выполняет колбэки `requestAnimationFrame`, когда скажет спека.
- `stubElementRect()` заставляет `getBoundingClientRect()` одного элемента возвращать заданные
  размеры.

```ts
import { expect, it } from 'vitest';
import { stubAnimationFrame, stubElementRect } from 'vitest-auto-spy/dom-stubs';

it('scrolls the selected row into view after the next frame', () => {
  const frames = stubAnimationFrame({ mode: 'queued' });

  stubElementRect(viewport, { height: 300 });
  list.select(42);

  expect(frames.pending).toBe(1);

  frames.flush();

  expect(list.firstVisibleRow()).toBe(42);
});
```

Спека zoneless Angular падает в конце файла, а `trackStrayTimers` сообщает о лишнем
`requestAnimationFrame`? Смотрите раздел [Лишний кадр в отчёте спеки Angular](#a-stray-frame-reported-from-an-angular-spec).

Если в setup-файле вызван `setupAutoSpy()`, обе заглушки снимаются после каждого теста. Самописный
`window.requestAnimationFrame = …` никто не снимет. Неполный объект из `getBoundingClientRect` —
тоже. При `isolate: false` (это опция Vitest, при которой спек-файлы делят одно окружение) они
утекают в следующий файл.

## `stubAnimationFrame(options?)` {#stubanimationframe-options}

Подменяет `requestAnimationFrame` и `cancelAnimationFrame` спаями, чьё расписание задаёт спека.

| Опция     | Тип                         | По умолчанию           | Смысл                                                             |
| --------- | --------------------------- | ---------------------- | ----------------------------------------------------------------- |
| `mode`    | `'immediate'` \| `'queued'` | `'immediate'`          | Когда выполняется запрошенный кадр; см. ниже                      |
| `onError` | `(error) => void`           | —                      | Получает то, что бросил колбэк, вместо того чтобы ошибка вылетела |
| `view`    | `object` \| `null`          | `document.defaultView` | Ещё и этот объект окна; `null` — только `globalThis`              |

| `mode`        | Запрошенный кадр выполняется                                   |
| ------------- | -------------------------------------------------------------- |
| `'immediate'` | до возврата из `requestAnimationFrame`, с `performance.now()`  |
| `'queued'`    | по `flush(timestamp?)`, с одной меткой времени для всех кадров |

Что есть у возвращённого объекта:

| Член                                            | Что это                                                                                              |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `pending`                                       | Сколько запрошенных кадров ещё не выполнено                                                          |
| `flush(timestamp?)`                             | Выполняет все уже запрошенные кадры как один кадр браузера; метка по умолчанию — `performance.now()` |
| `flushAll(timestamp?)`                          | Выполняет кадры, пока ждущих не останется, включая запрошенные изнутри кадра                         |
| `lastHandle`                                    | Номер, который вернул последний `requestAnimationFrame`; до первого — `undefined`                    |
| `requestAnimationFrame`, `cancelAnimationFrame` | Установленные спаи, типы `Mock<RequestAnimationFrameFn>` / `Mock<CancelAnimationFrameFn>`            |
| `restore()`                                     | Возвращает прежние глобалы и отбрасывает ждущие кадры раньше конца теста                             |

Что важно знать:

- **Кадр, запрошенный внутри выполняющегося кадра, ждёт следующего `flush()`** — в обоих режимах,
  как в браузере. Цикл анимации продвигается на шаг за один `flush()`. В режиме `'immediate'` первый
  шаг выполняется сразу. Кадр, который запросил этот шаг, ждёт `flush()`, как и все остальные.
- **Кадр, отменённый предыдущим колбэком того же `flush()`, не выполняется.**
- **`flushAll()` останавливается после 1000 кругов** и бросает ошибку. Туда доходит только цикл,
  который бесконечно запрашивает кадры; такой проходите по шагу через `flush()`.
- **Колбэк, который бросил ошибку, останавливает `flush()`.** Кадры после него остаются в очереди, и
  следующий `flush()` их выполнит. С `onError` ошибка уходит в вашу функцию (в режиме `'immediate'` —
  вместо того чтобы вылететь из `requestAnimationFrame`). Бросьте её снова внутри, если такую ошибку
  глотать не собирались:

```ts
import { stubAnimationFrame } from 'vitest-auto-spy/dom-stubs';

const frames = stubAnimationFrame({
  onError: (error) => {
    if (!isExpectedReentrancy(error)) {
      throw error;
    }
  },
});
```

**Частая ошибка:** проверять отмену по номеру-литералу вроде `1`. Номера начинаются выше 2^30,
поэтому сравнивайте с `lastHandle`:

```ts
import { expect } from 'vitest';
import { stubAnimationFrame } from 'vitest-auto-spy/dom-stubs';

const frames = stubAnimationFrame({ mode: 'queued' });

tooltip.show();
tooltip.hide();

expect(frames.cancelAnimationFrame).toHaveBeenLastCalledWith(frames.lastHandle);
```

Номера такие большие, чтобы заглушка отличала свои от номеров окружения. Отмена номера, который
заглушка не выдавала, уходит в настоящий `cancelAnimationFrame`. Это важно, если заглушку ставят
после рендера. У zoneless Angular к этому моменту уже может ждать настоящий кадр. Когда Angular его
отменяет, отменяется именно настоящий кадр.

## Кадры под zoneless Angular {#frames-under-zoneless-angular}

Angular 22 по умолчанию работает без zone.js — и в приложении, и в `TestBed`. В Angular 20 для этого
нужен `provideZonelessChangeDetection()` в тестовом модуле.

Zoneless Angular запускает обнаружение изменений по гонке: `setTimeout` против
`requestAnimationFrame`, кто сработает первым. Гонку он начинает внутри той записи в сигнал, которая
что-то изменила.

**В спеке Angular используйте режим `'queued'` и ставьте заглушку до `TestBed.createComponent`.** В
режиме `'immediate'` кадр гонки выполняется внутри записи, а с ним и всё обнаружение изменений. Если
в нём есть эффект, который пора выполнить, Angular отказывается, и заглушка сообщает об этом:

```text
[vitest-auto-spy] stubAnimationFrame() ran a frame on the spot inside an Angular signal write, and Angular refused to run an effect there: "Schedulers cannot synchronously execute watches while scheduling." …
```

В режиме `'queued'` гонку выигрывает таймер Angular, и `whenStable()` его дожидается. Собственные
кадры компонента выполняются, когда вы вызываете `flush()`.

Возьмём компонент, который измеряет свой хост-элемент через кадр после рендера:

```ts
import { Component, ElementRef, effect, inject, signal } from '@angular/core';

@Component({ selector: 'app-resize-handle', template: '{{ width() }}px' })
export class ResizeHandleComponent {
  readonly width = signal(0);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    effect((onCleanup) => {
      const frame = requestAnimationFrame(() => this.width.set(this.measure()));

      onCleanup(() => cancelAnimationFrame(frame));
    });
  }

  private measure(): number {
    return this.host.nativeElement.getBoundingClientRect().width;
  }
}
```

Спека ставит кадр в очередь, задаёт хосту ширину 240 и выполняет кадр:

```ts
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, expect, it } from 'vitest';
import { stubAnimationFrame, stubElementRect } from 'vitest-auto-spy/dom-stubs';

import { ResizeHandleComponent } from './resize-handle.component';

beforeEach(() => {
  TestBed.configureTestingModule({
    providers: [provideZonelessChangeDetection()], // нужно только в Angular 20; Angular 22 и так без zone.js
  });
});

it('shows the measured width after the next frame', async () => {
  const frames = stubAnimationFrame({ mode: 'queued' });
  const fixture = TestBed.createComponent(ResizeHandleComponent);

  stubElementRect(fixture.nativeElement, { width: 240 });

  await fixture.whenStable();
  frames.flush(); // кадр, который запросил эффект компонента
  await fixture.whenStable();

  expect(fixture.nativeElement.textContent).toContain('240px');
});
```

### Лишний кадр в отчёте спеки Angular {#a-stray-frame-reported-from-an-angular-spec}

[Отслеживание лишних таймеров](./setup#_4-cancelling-timers-that-outlive-their-file) включает
`setupAutoSpy({ strayTimers: true })`, а вручную его запускает `trackStrayTimers()`. Оно оборачивает
настоящий `requestAnimationFrame` один раз на воркер. Кадр, запрошенный до установки заглушки или в
спеке, которая её не ставит, уходит в настоящий планировщик. Если к концу файла он всё ещё ждёт,
очистка о нём сообщает. Исправление выбирайте по первой строке стека в отчёте:

| На что указывает отчёт                                           | Что ждёт                                                                     | Исправление                                                                                                                                                          |
| ---------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `new YourComponent`, `timeout` и `frame` вместе                  | Собственная гонка Angular в тесте, который не дождался и не разобрал TestBed | `await fixture.whenStable()` до конца теста или штатный teardown TestBed, который гонку отменяет                                                                     |
| Вызов `requestAnimationFrame` в вашем эффекте или методе         | Собственный кадр компонента, который никто не отменил                        | Отменить его в `onCleanup` или `DestroyRef.onDestroy`. В спеке вдобавок поставить заглушку `'queued'` до `createComponent`. Одна заглушка лишь прячет кадр от отчёта |
| Кадр, который должен остаться в настоящем планировщике, и он ваш | Ничего не сломано                                                            | Назвать его в `ignore`, см. ниже                                                                                                                                     |

Настоящее исправление — отмена в самом компоненте, и она работает и вне теста: см. `onCleanup` в
`ResizeHandleComponent` выше. Заглушка `'queued'` без этой отмены тоже убирает отчёт. Она
перехватывает кадр раньше отслеживания, и после теста кадр так и не выполняется. Поэтому забытая
отмена остаётся незамеченной, а утечка в приложении — на месте.

`ignore` ищет подстроку или RegExp в стеке вызова, который запросил кадр, поэтому хватит имени файла
компонента:

```ts
import { setupAutoSpy } from 'vitest-auto-spy/setup';

setupAutoSpy({ strayTimers: { ignore: ['resize-handle.component.ts'] } });
```

Тогда все таймеры и кадры, запрошенные из этого файла, остаются в покое: их не считают, о них не
сообщают и их не отменяют в конце файла. Если файл планирует и другие таймеры, которые проверять
по-прежнему нужно, укажите имя функции, например `'measureAfterLayout'` для
`effect(function measureAfterLayout() { … })`.

## `stubElementRect(element, rect?)` {#stubelementrect-element-rect}

Заставляет `element.getBoundingClientRect()` возвращать размеры. `rect` — это `DOMRectInit`: `x`, `y`,
`width` и `height`, каждое по умолчанию `0`.

```ts
import { stubElementRect } from 'vitest-auto-spy/dom-stubs';

stubElementRect(mapContainer, { width: 800, height: 600 });

mapContainer.getBoundingClientRect(); // DOMRect { x: 0, y: 0, width: 800, height: 600, right: 800, bottom: 600, … }
```

- Каждый вызов возвращает новый `DOMRect`, как в браузере. `top`, `right`, `bottom` и `left` всегда
  совпадают с четырьмя числами.
- Патчится только этот элемент; остальные по-прежнему отдают нули.
- Возвращает функцию отмены. На ней же лежит установленный спай `.getBoundingClientRect`, чтобы
  проверить, что измерение было:

```ts
import { expect } from 'vitest';
import { stubElementRect } from 'vitest-auto-spy/dom-stubs';

const stub = stubElementRect(settingsTab, { width: 240 });

component.selectTab('settings');

expect(stub.getBoundingClientRect).toHaveBeenCalled();
```

`vi.resetAllMocks()` или `mockReset()` посреди теста очищают вызовы и сохраняют размеры, при любом
движке спаев. То же верно для спаев `stubAnimationFrame`.

**Частая ошибка в Bun:** там `mockReset()` сбрасывает размеры, и элемент возвращает `undefined`.
После сброса вызовите `stubElementRect` снова.

## Как они снимаются {#taking-them-off}

Если в setup-файле вызван `setupAutoSpy()`, делать ничего не нужно. Он вызывает `restoreMockedProps()`
после каждого теста. Этот вызов возвращает прежние глобалы и собственный метод элемента. Без
`setupAutoSpy()` вызывайте `restoreMockedProps()` из `vitest-auto-spy` в глобальном `afterEach`.

Обе заглушки ставятся через `mockValueProp` — патч свойства из библиотеки, который запоминает, как
его откатить. `restoreMockedProps()` выполняет эти откаты.

Ставьте их в `beforeEach` или в самом тесте. Вызов в `beforeAll` или в теле `describe` снимется после
первого теста, и в остальных его не будет.

`stubAnimationFrame` также патчит `document.defaultView`, если это отдельный от `globalThis` объект,
как под happy-dom. `view: null` патчит только `globalThis`.
