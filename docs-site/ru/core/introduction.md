---
title: Начало работы
description: Поставьте vitest-auto-spy и напишите первую спеку на Angular с типизированным спаем целого сервиса, на Vitest.
---

# Начало работы

Это руководство для Angular-проектов, где `ng test` запускает Vitest.
Проверьте, что `UserService` запрашивает нужного пользователя, не отправляя HTTP-запрос.
В тесте вы подмените `ApiService` спаем: он вернёт заданный ответ и запишет адрес запроса.

## 1. Установка {#_1-install}

В Angular-проекте, где `ng test` уже запускает Vitest, установите пакет:

```bash
npm i -D vitest-auto-spy
```

Если Vitest работает без Angular или вы используете другой раннер, начните с [руководства по установке](./installation#wiring-it-up).

## 2. Спека {#_2-write-the-spec}

Создайте файл `user.service.ts` с двумя сервисами. Тест будет вызывать настоящий `UserService.load`.

```ts
import { Injectable, inject } from '@angular/core';

export interface User {
  id: number;
  name: string;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  async get(url: string): Promise<User> {
    const response = await fetch(url);
    return response.json();
  }
}

@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly api = inject(ApiService);

  load(id: number): Promise<User> {
    return this.api.get(`/users/${id}`);
  }
}
```

Рядом создайте `user.service.spec.ts`. Зарегистрируйте спай через `provideAutoSpy(ApiService)`.
Через `injectSpy(ApiService)` задайте ответ тому же спаю, к которому обратится `UserService`.

```ts
import { TestBed } from '@angular/core/testing';
import { expect, it } from 'vitest';
import { injectSpy, provideAutoSpy } from 'vitest-auto-spy/angular';

import { ApiService, UserService } from './user.service';

it('loads a user through the API', async () => {
  TestBed.configureTestingModule({ providers: [provideAutoSpy(ApiService)] });
  const apiService = injectSpy(ApiService);
  apiService.get.resolveWith({ id: 1, name: 'Ada' });

  await expect(TestBed.inject(UserService).load(1)).resolves.toEqual({ id: 1, name: 'Ada' });
  expect(apiService.get).toHaveBeenCalledWith('/users/1');
});
```

## 3. Запуск {#_3-run-it}

```bash
ng test
```

Тест пройдёт, если `load(1)` вернёт заданного пользователя и вызовет спай с адресом `/users/1`.

С `{ strict: true }` спай без настроенного ответа выдаёт ошибку при вызове вместо `undefined`.
Попробуйте: передайте `{ strict: true }` вторым аргументом в `provideAutoSpy`, удалите строку
`apiService.get.resolveWith(...)` и запустите тест. Верните строку, чтобы тест снова прошёл.

## Что дальше {#next-steps}

- [Сравните четыре фабрики](./auto-mock-by-type#what-each-factory-gives-you-by-default), чтобы выбрать подмену для класса, интерфейса, вложенного объекта или данных.
- [Измените значение сигнала зависимости или компонента](/ru/recipes#set-a-signal-on-a-dependency-or-on-the-component), если тестируемый код читает сигнал.
- [Проверьте настоящий HTTP-запрос](/ru/adapters/angular-http), если тест должен видеть адрес, тело и ответ, а не спай сервиса.
