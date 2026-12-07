---
title: Мок сервиса Angular в Vitest
description: Как подменить внедряемый сервис Angular в спеке Vitest с TestBed через provideAutoSpy и injectSpy - типизированный спай на каждый метод и никаких провайдеров для зависимостей самого сервиса - в сравнении с объектом из vi.fn(), переданным в useValue.
---

# Мок сервиса Angular в Vitest

Чтобы подменить сервис Angular в спеке Vitest, добавьте `provideAutoSpy(UserService)` в провайдеры
`TestBed`. Angular внедрит этот спай в `GreetingService`, а `injectSpy(UserService)` вернёт тесту
тот же объект с типизированными методами: их можно настроить и проверить. Настоящий `UserService`
не создаётся, поэтому его зависимость `HttpClient` подключать не нужно.

```ts
// greeting.service.spec.ts
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { beforeEach, describe, expect, it } from 'vitest';
import { type Spy, injectSpy, provideAutoSpy } from 'vitest-auto-spy/angular';

import 'vitest-auto-spy/rxjs';

import { GreetingService } from './greeting.service';
import { UserService } from './user.service';

describe('GreetingService', () => {
  let users: Spy<UserService>;
  let greetings: GreetingService;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideAutoSpy(UserService)] });
    users = injectSpy(UserService);
    greetings = TestBed.inject(GreetingService);
  });

  it('greets the user by name', async () => {
    users.load.calledWith(1).nextWith({ id: 1, name: 'Ada' });

    await expect(firstValueFrom(greetings.greet(1))).resolves.toBe('Hello, Ada');
    expect(users.load).toHaveBeenCalledWith(1);
    expect(users.save).not.toHaveBeenCalled();
  });
});
```

Сервисы из примера:

```ts
// user.service.ts
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type { Observable } from 'rxjs';

export interface User {
  id: number;
  name: string;
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly http = inject(HttpClient);

  load(id: number): Observable<User> {
    return this.http.get<User>(`/api/users/${id}`);
  }

  save(user: User): Observable<void> {
    return this.http.put<void>(`/api/users/${user.id}`, user);
  }
}

// greeting.service.ts
import { Injectable, inject } from '@angular/core';
import { type Observable, map } from 'rxjs';

import { UserService } from './user.service';

@Injectable({ providedIn: 'root' })
export class GreetingService {
  private readonly users = inject(UserService);

  greet(id: number): Observable<string> {
    return this.users.load(id).pipe(map((user) => `Hello, ${user.name}`));
  }
}
```

Что делает каждая часть:

- **`provideAutoSpy(UserService)`** — провайдер `{ provide: UserService, useValue: spy }`, собранный
  по классу. Он сильнее `providedIn: 'root'`, поэтому `GreetingService` получает спай.
- **`injectSpy(UserService)`** возвращает этот спай с типом `Spy<UserService>`. `TestBed.inject`
  вернул бы тип `UserService` и скрыл бы помощники спая.
- **`calledWith(1).nextWith(...)`** заставляет `load(1)` выдать этого пользователя. Оба вызова
  проверяются по классу: `calledWith('1')` или значение, которое не является `User`, не
  скомпилируются. Вызов с другим id не получает ответа, поэтому неверный id роняет тест.
- **`import 'vitest-auto-spy/rxjs'`** включает `nextWith` и другие помощники для Observable.
  Подключите его один раз в setup-файле, а не в каждой спеке. См. [RxJS](/ru/runtimes/rxjs).
- **`users.save`** — тоже спай, хотя тест его не настраивал, поэтому `not.toHaveBeenCalled()`
  работает.

Спеке нужно окружение `TestBed`: билдер `@angular/build:unit-test` или Vite-плагин Analog с
setup-файлом. Оба варианта описаны в [Установке](/ru/core/installation).

## Сравнение с объектом из `vi.fn()`, написанным руками {#compared-with-a-hand-written-vi-fn-object}

Обычный рецепт пишет подмену руками и передаёт её через `useValue`:

```ts
const users = { load: vi.fn() };

TestBed.configureTestingModule({ providers: [{ provide: UserService, useValue: users }] });
users.load.mockReturnValue(of({ id: 1, name: 'Ada' }));
```

Это работает. Разница проявляется, когда сервис меняется:

|                                   | `useValue: { load: vi.fn() }`                                          | `provideAutoSpy(UserService)`         |
| --------------------------------- | ---------------------------------------------------------------------- | ------------------------------------- |
| Методы подмены                    | те, что вы написали                                                    | все методы класса                     |
| Метод, который код начал вызывать | отсутствует: рабочий код падает с `this.users.save is not a function`  | уже спай, спеку менять не нужно       |
| Типы аргументов и ответов         | нет; `vi.fn<UserService['load']>()` типизирует по одному методу        | по классу, для каждого метода         |
| Ответ только на один аргумент     | `mockImplementation((id) => (id === 1 ? of(ada) : EMPTY))`             | `calledWith(1).nextWith(ada)`         |
| Проверка по сервису               | нет: Angular принимает в `useValue` любой объект                       | собран по классу                      |
| Получить подмену в следующем хуке | держать объект в переменной; `TestBed.inject` возвращает `UserService` | `injectSpy(UserService)` с типом спая |

Объект, написанный руками, по-прежнему годится для зависимости с одним методом в одном тесте.

## Что дальше {#next-steps}

- [Выбрать фабрику](/ru/core/auto-mock-by-type#what-each-factory-gives-you-by-default): для класса,
  интерфейса, вложенного объекта или данных. Для `InjectionToken` используйте
  [`provideAutoSpyForToken`](/ru/adapters/angular#a-dependency-behind-an-injectiontoken).
- [Angular](/ru/adapters/angular): ответы в провайдере, сигналы, компоненты и поверхностный рендер.
- [Переход с jasmine-auto-spies](/ru/migrating-jasmine): перенос набора тестов на Karma или Jasmine
  в Vitest. Переходите с `jasmine.createSpyObj`? См. [его аналог в Vitest](/ru/guides/createspyobj-vitest).
