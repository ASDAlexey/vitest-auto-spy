---
title: NestJS
description: Заменить зависимости сервиса типизированными спаями в Test.createTestingModule или собрать сервис через createNestUnit вообще без тестового модуля.
---

# NestJS

`vitest-auto-spy/nestjs` заменяет зависимости Nest-сервиса типизированными спаями. Это нужно, когда
вы тестируете один провайдер и хотите, чтобы всё, что он получает через DI, было подменой под вашим
контролем. Спай — функция-заглушка: она запоминает вызовы и возвращает то, что вы ей задали.

В примере ниже тест вызывает метод сервиса напрямую. Чтобы проверить, разрешает ли guard доступ,
используйте [юнит-тест для guard](#a-guard). Чтобы проверить, что Nest действительно вызывает guard,
подключите его как в рабочем приложении и [отправьте HTTP-запрос на защищённый маршрут](#through-the-http-pipeline).
Пример с HTTP показывает тот же подход на проверке параметра маршрута. Для TypeORM, Mongoose
или `ConfigService` см. [Токены баз данных и конфигурации](#database-and-config-tokens).

```ts
import { Test, type TestingModule } from '@nestjs/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { type Spy } from 'vitest-auto-spy';
import { injectSpy, provideAutoSpy } from 'vitest-auto-spy/nestjs';

import { AuthService } from './auth.service';
import { UserService } from './user.service';

describe('AuthService', () => {
  let moduleRef: TestingModule;
  let auth: AuthService;
  let users: Spy<UserService>;

  beforeEach(async () => {
    moduleRef = await Test.createTestingModule({
      providers: [AuthService, provideAutoSpy(UserService)],
    }).compile();

    auth = moduleRef.get(AuthService);
    users = injectSpy(moduleRef, UserService, { requireMethods: ['findByEmail'] });
  });

  it('signs in a known user', async () => {
    users.findByEmail.calledWith('ada@example.com').resolveWith({ id: 1, name: 'Ada' });

    await expect(auth.signIn('ada@example.com')).resolves.toMatchObject({ id: 1 });
    expect(users.findByEmail).toHaveBeenCalledWith('ada@example.com');
  });

  it('rejects an unknown one', async () => {
    users.findByEmail.resolveWith(null);

    await expect(auth.signIn('nobody@example.com')).rejects.toThrow('Unknown user');
  });
});
```

`AuthService` указан как есть, поэтому Nest создаёт настоящий класс — его и тестируем. `UserService`
указан через `provideAutoSpy`, поэтому сервис получает спай.

Если только настраиваете Vitest в NestJS, возьмите конфигурацию из [руководства Nest по Vitest](https://docs.nestjs.com/recipes/swc#vitest).
В ней `unplugin-swc` включает метаданные декораторов, нужные Nest. Если тесты Nest уже запускаются,
оставьте настройки компилятора. `requireMethods` проверяет указанные методы, а не добавляет их.

Как задать ответ методу спая:

- `resolveWith(value)` — для метода, который возвращает `Promise`; вызов разрешится значением `value`.
- `mockReturnValue(value)` — для метода, который возвращает обычное значение.
- `calledWith(args)` перед любым из них — ответ сработает только на вызов с этими аргументами.

Все хелперы для ответов — на странице [Хелперы управления](/ru/core/control-helpers).

::: warning Передайте ссылку на модуль первым аргументом
В Angular `injectSpy(token)` читает из глобального `TestBed`. В Nest сначала передайте ссылку на
модуль: **`injectSpy(moduleRef, token, options?)`**.
:::

Укажите в `requireMethods` методы, которые использует тест. Каждый из них должен быть функцией-моком
от vitest-auto-spy. Иначе `injectSpy` сразу выбросит ошибку с именем сервиса и метода. Он читает
только указанные методы. Если спай ленивый, чтение создаёт его, но не вызывает. Остальные методы
не проверяются.

Проверка работает с `provideAutoSpy` и с `useValue`, который вы задали сами: результатом
`createSpyFromClass` или `createAutoMock` либо объектом с методами от `createFunctionSpy`.
Встроенные моки раннера без метки библиотеки, например `vi.fn()`, проходят только без проверки:
`injectSpy(moduleRef, token)`.

**Частая ошибка:** если зарегистрировать `UserService` напрямую, вызов без проверки вернёт настоящий
сервис с типом `Spy<UserService>`. Если нужен спай, зарегистрируйте `provideAutoSpy(UserService)`.
Если нужен настоящий сервис, вызовите `moduleRef.get(UserService)`.

Если тестовый модуль вообще не нужен, [`createNestUnit`](#building-the-unit-from-its-metadata)
собирает сервис и все его спаи одним синхронным вызовом.

## Что экспортирует точка входа {#what-the-entry-exports}

| Экспорт                                             | Что делает                                                            |
| --------------------------------------------------- | --------------------------------------------------------------------- |
| `provideAutoSpy(Class, config?)`                    | возвращает `{ provide: Class, useValue: spy }` для `providers`        |
| `injectSpy(moduleRef, token, options?)`             | достаёт провайдер как `Spy<T>` и может проверить указанные методы     |
| `createNestUnit(Target, options?)`                  | создаёт `Target` по его DI-метаданным, со спаем на каждую зависимость |
| [`trackInjections`](/ru/utilities/track-injections) | записывает, какие провайдеры юнит на самом деле запросил              |

Второй аргумент `provideAutoSpy` принимает те же опции, что и
[`createSpyFromClass`](/ru/core/create-spy-from-class), например
`provideAutoSpy(ApiService, { onlyMethodsToSpyOn: ['get', 'post'] })`.

## Абстрактные классы и токены-интерфейсы {#abstract-classes-and-interface-tokens}

Nest часто внедряет зависимость по абстрактному классу или по строковому либо символьному токену.
`provideAutoSpy` нужен настоящий класс, чтобы прочитать методы. Передайте ему конкретный класс, а
токен направьте на спай:

```ts
// абстрактный класс как токен, конкретный класс как форма
providers: [{ provide: PaymentGateway, useValue: provideAutoSpy(StripeGateway).useValue }];

// строковый или символьный токен
providers: [{ provide: 'PAYMENT_GATEWAY', useValue: provideAutoSpy(StripeGateway).useValue }];
```

Достаёте его по тому же токену, что и Nest:

```ts
const gateway = injectSpy(moduleRef, PaymentGateway);
```

Если класса нет совсем, только интерфейс, передайте в `useValue`
[`createAutoMock<PaymentGateway>()`](/ru/core/auto-mock-by-type). Он собирает такой же спай по
типу.

## Любой раннер {#any-runner}

На Vitest точка входа раннера не нужна: достаточно одного `vitest-auto-spy/nestjs`.

На других раннерах импортируйте ещё точку входа своего раннера (`vitest-auto-spy/node`,
`vitest-auto-spy/bun` или `vitest-auto-spy/rstest`), и хелперы Nest будут создавать моки этого
раннера. `vitest-auto-spy/nestjs` не импортирует `vitest`, поэтому там работает. Её объявления типов
тоже не упоминают `vitest`, так что проект на Bun или `node:test` проходит проверку типов с
`skipLibCheck: false` и без установленного Vitest. Точку входа раннера можно импортировать до или
после `vitest-auto-spy/nestjs`.

**Частая ошибка:** на Vitest набор тестов, который импортирует только `vitest-auto-spy/nestjs`,
получает спаи без `mockThrow` из Vitest. Добавьте `import type {} from 'vitest-auto-spy';` в любой
файл; подробнее — [Совместимость](/ru/core/compatibility#vitest-2-1).

`createNestUnit` экспортируется ещё и из `vitest-auto-spy/node` и `vitest-auto-spy/bun`, поэтому
тестам Nest на `node --test` или `bun test` хватает одного импорта:

```ts
import 'reflect-metadata';

import { createNestUnit } from 'vitest-auto-spy/node';
```

Версии `provideAutoSpy` и `injectSpy` для Nest есть только в `/nestjs`. Импортируйте их оттуда на
любом раннере.

## Сборка юнита по его метаданным {#building-the-unit-from-its-metadata}

`createNestUnit(Target, options?)` собирает тестируемый класс без `Test.createTestingModule`. Он
читает метаданные, которые уже пишут декораторы Nest, создаёт класс через `new` и даёт каждой
зависимости спай. Когда конструктор меняется, спека остаётся прежней: список провайдеров никто не
пишет руками.

```ts
import { expect, it } from 'vitest';
import { createNestUnit } from 'vitest-auto-spy/nestjs';

import { CartService } from './cart.service';
import { PricingService } from './pricing.service';
import { TaxService } from './tax.service';

it('adds tax to the total', () => {
  const { unit, spies } = createNestUnit(CartService);

  spies.get(PricingService).total.mockReturnValue(100);
  spies.get(TaxService).rate.mockReturnValue(0.5);

  expect(unit.checkout(3)).toBe(150);
  expect(spies.autoSpiedTokens()).toEqual([PricingService, TaxService]);
});

it('saves the order through the repository', async () => {
  const { unit, spies } = createNestUnit(OrderService);

  spies.get(OrderRepository).save.resolveWith({ id: 7 }); // save() возвращает Promise

  await expect(unit.place({ total: 30 })).resolves.toEqual({ id: 7 });
  expect(spies.get(OrderRepository).save).toHaveBeenCalledWith({ total: 30 });
});
```

`compile()` не нужен: сам `createNestUnit` синхронный. `spies.get(X)` возвращает тот же спай, который
получил юнит, поэтому ответы и проверки вызовов на нём такие же, как с `injectSpy`. Для
`createNestUnit` `import 'reflect-metadata'` должен загрузиться раньше ваших классов (см.
[раздел о метаданных](#the-metadata-comes-from-your-compiler) ниже).

| Опция       | Тип                  | По умолчанию | Смысл                                                 |
| ----------- | -------------------- | ------------ | ----------------------------------------------------- |
| `expose`    | `NestUnitClass[]`    | `[]`         | классы, которые создаются по-настоящему, а не спаятся |
| `providers` | `NestUnitProvider[]` | `[]`         | ваши значения; важнее спаев и `expose`                |

| Метод `spies`       | Возвращает                                                 |
| ------------------- | ---------------------------------------------------------- |
| `get(token)`        | спай (или ваше значение), который юнит получил для `token` |
| `autoSpiedTokens()` | токены, которые получили спай                              |
| `exposedTokens()`   | классы из `expose`, которые юнит действительно создал      |

Как ведёт себя граф зависимостей:

- На каждый токен один экземпляр, как в синглтон-области Nest по умолчанию. Если два класса делят
  зависимость, у них один спай.
- У спая класса есть только методы настоящего класса. Метод с опечаткой — это `undefined`, а не
  новый спай, так что тест падает на опечатке: `spies.get(PricingService).totl // опечатка → undefined`.
- У строкового или символьного токена нет класса, поэтому он получает спай
  [`createAutoMock()`](/ru/core/auto-mock-by-type), собранный по типу.
- `spies.get(token)` бросает ошибку на токен, который юнит не запрашивал, и перечисляет токены,
  получившие спай. Иначе вы настроили бы спай, которым юнит не пользуется, и тест ничего бы не
  проверял.

Это аналог Angular-хелпера
[`createWithAutoSpies`](/ru/adapters/angular#building-a-class-with-auto-spied-dependencies) для Nest.

### Sociable — `expose` {#sociable-—-expose}

`expose` создаёт зависимость по-настоящему, а её собственные зависимости по-прежнему получают спаи.
Это короткая запись `{ provide: X, useClass: X }`.

```ts
const { unit, spies } = createNestUnit(CheckoutFacade, { expose: [CartService] });

// CartService настоящий; его спаи — те, что ниже.
spies.get(PricingService).total.mockReturnValue(10);
spies.get(TaxService).rate.mockReturnValue(0.2);

expect(unit.run(1)).toBe(12);
expect(spies.exposedTokens()).toEqual([CartService]);
```

**Частая ошибка:** `spies.get(CartService)` здесь бросает ошибку: юнит получил настоящий экземпляр, а
не спай. Читайте спаи его зависимостей или уберите класс из `expose`. Если класса из `expose` нет в
`exposedTokens()`, значит, никто в графе его не запросил.

### Токены без класса — `providers` {#tokens-with-no-class-—-providers}

В `providers` вы задаёте значения сами. Поддерживаются три формы: `useValue`, `useClass` и
`useFactory`. Результат `provideAutoSpy(X, config)` — это провайдер `useValue`, он тоже подходит.

```ts
import { createNestUnit, provideAutoSpy } from 'vitest-auto-spy/nestjs';

const { unit, spies } = createNestUnit(CartService, {
  providers: [
    provideAutoSpy(TaxService, { onlyMethodsToSpyOn: ['rate'] }),
    { provide: 'CONFIG', useValue: { currency: 'EUR' } },
    { provide: PaymentGateway, useClass: StripeGateway },
    { provide: FLAGS, useFactory: () => ({ beta: true }) },
  ],
});

expect(spies.get('CONFIG')).toEqual({ currency: 'EUR' }); // заданное значение возвращается как есть
```

- Если токен есть и в `providers`, и в `expose`, `spies.get(token)` возвращает значение провайдера.
- `useClass` создаётся как класс из `expose`: настоящий класс, зависимости — спаи.
- `useFactory` не принимает аргументов и вызывается один раз, когда токен понадобился впервые.
  Список `inject` и асинхронные фабрики не поддерживаются. Дождитесь результата заранее и передайте его через `useValue`.

**Частая ошибка:** токен конфига вроде `@Inject('CONFIG')` не задан в `providers`. Он получает спай
по типу, и `config.currency` оказывается функцией-спаем, а не строкой. Значения конфига задавайте в
`providers`.

### Необязательные зависимости и зависимости-свойства {#optional-and-property-dependencies}

- Для обычной зависимости `@Optional()` ничего не меняет: она всё равно получает спай.
- `@Optional()` важен только для параметра, чей токен вообще нельзя внедрить (см.
  [ошибки ниже](#what-it-refuses-and-what-the-message-says)). Такой параметр получает `undefined`
  вместо ошибки.
- Внедрение в свойство (`@Inject(Logger) logger!: Logger`) работает по тем же правилам. Свойство
  заполняется после конструктора.

### Метаданные пишет ваш компилятор {#the-metadata-comes-from-your-compiler}

Nest берёт типы параметров конструктора из `design:paramtypes`. Компилятор пишет эти метаданные при
включённом `emitDecoratorMetadata: true`. Они нужны обоим способам на этой странице: и
`Test.createTestingModule`, и `createNestUnit`.

Одно правило для тестовой сборки:

- **Vitest:** компилируйте через `unplugin-swc` с включёнными метаданными декораторов, как советует
  документация NestJS. Стандартная трансформация Vite (esbuild) метаданные не пишет.
- **tsc или SWC** (`jsc.transform.decoratorMetadata: true`), например `node --test` на выходе tsc:
  ничего дополнительно не нужно, оба пишут метаданные.
- **`reflect-metadata`** должен загрузиться раньше ваших классов. Для `Test.createTestingModule` его
  загружает тестовый пакет Nest. Для `createNestUnit` добавьте `import 'reflect-metadata'` в начало
  спеки или setup-файла. `reflect-metadata` — ваша dev-зависимость, этот пакет её не ставит.

Если флаг включить нельзя, ставьте `@Inject(X)` на каждый параметр конструктора. Декоратор сам
записывает токен, и `createNestUnit` его читает. `@Inject()` без токена не поможет: он опирается на те
самые метаданные, которых нет.

### Что он отвергает и что говорит сообщение {#what-it-refuses-and-what-the-message-says}

Каждая ошибка называет способ починки и заканчивается ссылкой на эту страницу.

- **Параметр без токена, который можно внедрить.** Интерфейсы, объединения и примитивы компилируются
  в `Object`, `String`, `Number` и т. п., и Nest их тоже внедрить не может. Сообщение называет класс и
  номер параметра. Почините через `@Inject(TOKEN)` плюс запись в `providers` или пометьте параметр
  `@Optional()`. Параметр, скомпилированный как `undefined`, обычно означает циклический импорт:
  используйте `@Inject(forwardRef(() => X))`. О свойстве сообщается так же, по имени.
- **Класс с параметрами конструктора и без метаданных.** Сообщение называет класс и три нужные вещи:
  `@Injectable()`, флаг компилятора и `reflect-metadata`, загруженный первым. Классу без параметров
  метаданные не нужны.
- **Цикл среди классов, созданных по-настоящему**, в виде `A -> B -> A`. Этот хелпер не разрешает
  циклы через `forwardRef`. Уберите одну сторону из `expose` или задайте её значением.
- **`spies.get` по токену, который юнит не запрашивал.** Сообщение перечисляет токены со спаями.
- **`spies.get` по классу из `expose`.** Этот класс настоящий, а не спай.

## `createHttpExecutionContext` {#createhttpexecutioncontext}

Создаёт HTTP-контекст для теста guard, interceptor, exception filter или параметрического
декоратора без запуска приложения Nest.

```ts
import { expect } from 'vitest';
import { createHttpExecutionContext } from 'vitest-auto-spy/nestjs';

const request = { headers: { authorization: 'Bearer test' } };
const response = { statusCode: 200 };
const context = createHttpExecutionContext({ request, response });

expect(context.switchToHttp().getRequest()).toBe(request);
expect(context.switchToHttp().getResponse()).toBe(response);
expect(context.getType()).toBe('http');
```

Передавайте контекст прямо в код, который принимает `ExecutionContext` или `ArgumentsHost` из Nest.
Ваши объекты сохраняются. `getArgs()` возвращает общий массив `[request, response, next]`.
Изменение элемента массива меняет и значение, которое возвращает соответствующий HTTP-метод.

| Опция      | Тип                          | По умолчанию | Смысл                                                                   |
| ---------- | ---------------------------- | ------------ | ----------------------------------------------------------------------- |
| `request`  | выводится из вашего значения | `undefined`  | Результат `getRequest()` и `getArgByIndex(0)`.                          |
| `response` | выводится из вашего значения | `undefined`  | Результат `getResponse()` и `getArgByIndex(1)`.                         |
| `next`     | выводится из вашего значения | `undefined`  | Результат `getNext()` и `getArgByIndex(2)`.                             |
| `handler`  | функция                      | отсутствует  | Результат `getHandler()` для кода, который читает метаданные маршрута.  |
| `class`    | конструктор                  | отсутствует  | Результат `getClass()` для кода, который читает метаданные контроллера. |

**Частая ошибка:** `getHandler()` и `getClass()` бросают ошибку, если соответствующая опция не задана.
Для тестов кода, который читает метаданные, передайте настоящий метод маршрута и класс контроллера.
`switchToRpc()` и `switchToWs()` бросают ошибку: этот контекст поддерживает только HTTP.

## `invokeNestParamDecorator` {#invokenestparamdecorator}

Проверяет значение, которое пользовательский декоратор параметра извлекает из запроса.
Передайте класс контроллера, имя метода и номер параметра: хелпер сам найдёт фабрику декоратора.

```ts
import 'reflect-metadata';

import { type ExecutionContext, createParamDecorator } from '@nestjs/common';
import { expect, it } from 'vitest';
import { createHttpExecutionContext, invokeNestParamDecorator } from 'vitest-auto-spy/nestjs';

const CurrentUser = createParamDecorator((field: string, context: ExecutionContext) => {
  const request = context.switchToHttp().getRequest<{ user: Record<string, string> }>();
  return request.user[field];
});

class ProfileController {
  profile(@CurrentUser('id') id: string): string {
    return id;
  }
}

it('extracts the user id', () => {
  const context = createHttpExecutionContext({ request: { user: { id: 'user-7' } } });

  expect(invokeNestParamDecorator(ProfileController, 'profile', 0, context)).toBe('user-7');
});
```

| Аргумент         | Смысл                                                                      |
| ---------------- | -------------------------------------------------------------------------- |
| `Controller`     | Класс контроллера с метаданными декоратора на методе.                      |
| `method`         | Имя метода; поддерживаются строки и символы.                               |
| `parameterIndex` | Позиция параметра с нуля; порядок записей в метаданных не влияет на выбор. |
| `context`        | Ваш HTTP-контекст или настоящий execution context из Nest.                 |

В примере `'id'` берётся из `@CurrentUser('id')`, а `0` указывает на первый параметр `profile`.
Результат имеет тип `unknown`: проверьте его в assertion или валидируйте перед использованием.
Асинхронная фабрика возвращает исходный promise, поэтому проверку нужно ожидать через `await`.
Сам метод контроллера не вызывается.

**Частая ошибка:** хелпер проверяет фабрику пользовательского декоратора, а не обработку запроса в Nest.
Хелпер отвергает:

- встроенные декораторы вроде `@Body()`: у них нет пользовательской фабрики;
- параметры, для которых Nest должен выполнить pipes или валидатор Standard Schema;
- отсутствие фабрики или несколько фабрик для выбранного параметра.

Для проверки всей обработки запроса используйте тест с приложением Nest.
Обычный объект в аргументе декоратора передаётся фабрике без изменений.

Установите `reflect-metadata` в dev-зависимости и загрузите его до объявления класса с декоратором.
Включите legacy-декораторы параметров в компиляторе тестов (`experimentalDecorators` в TypeScript).
Для Vitest используйте `unplugin-swc`: [настройка компилятора](#the-metadata-comes-from-your-compiler).

## Выбор уровня теста {#choosing-the-test-level}

Берите самый маленький тест, в котором ещё работает проверяемый код. Каждая строка добавляет слой Nest.

| Что проверяете                                        | Чем                                                                     |
| ----------------------------------------------------- | ----------------------------------------------------------------------- |
| Метод сервиса или контроллера                         | [`createNestUnit(Target)`](#building-the-unit-from-its-metadata)        |
| Guard                                                 | `createNestUnit(Guard)` и `createHttpExecutionContext()`                |
| Interceptor                                           | `createHttpExecutionContext()` и `createAutoMock<CallHandler>()`        |
| Pipes, валидацию, маршрутизацию, коды ответа, filters | настоящее приложение: `app.inject()` на Fastify, `supertest` на Express |

Первые три строки вызывают один класс напрямую. Обработка запроса в Nest там не запускается, поэтому
`ParseIntPipe` или `ValidationPipe` на маршруте ничего не делают. Если они входят в то, что вы
проверяете, берите последнюю строку.

### Guard {#a-guard}

Guard получает спай своего сервиса от `createNestUnit`, а запрос — из контекста.

```ts
import 'reflect-metadata';

import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { expect, it } from 'vitest';
import { createHttpExecutionContext, createNestUnit } from 'vitest-auto-spy/nestjs';

import { ApiKeyService } from './api-key.service';

@Injectable()
class ApiKeyGuard implements CanActivate {
  constructor(private readonly keys: ApiKeyService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>();
    return this.keys.isValid(request.headers['x-api-key'] ?? '');
  }
}

it('lets a valid key through', () => {
  const { unit: guard, spies } = createNestUnit(ApiKeyGuard);
  spies.get(ApiKeyService).isValid.calledWith('secret').mockReturnValue(true);

  const context = createHttpExecutionContext({ request: { headers: { 'x-api-key': 'secret' } } });

  expect(guard.canActivate(context)).toBe(true);
});
```

### Interceptor {#an-interceptor}

`CallHandler` — интерфейс, поэтому соберите его из типа. Его `handle()` возвращает поток, который
вернул бы маршрут.

```ts
import { type CallHandler, type ExecutionContext, Injectable, type NestInterceptor } from '@nestjs/common';
import { type Observable, firstValueFrom, of, tap } from 'rxjs';
import { expect, it } from 'vitest';
import { createAutoMock } from 'vitest-auto-spy';
import { createHttpExecutionContext } from 'vitest-auto-spy/nestjs';

interface HeaderResponse {
  header(name: string, value: string): void;
}

@Injectable()
class LocationInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler<{ id: string }>): Observable<{ id: string }> {
    const response = context.switchToHttp().getResponse<HeaderResponse>();
    return next.handle().pipe(tap((body) => response.header('Location', `/images/${body.id}`)));
  }
}

it('sets the Location header from the response body', async () => {
  const response = createAutoMock<HeaderResponse>();
  const next = createAutoMock<CallHandler<{ id: string }>>();
  next.handle.mockReturnValue(of({ id: 'img-1' }));

  const context = createHttpExecutionContext({ response });
  await firstValueFrom(new LocationInterceptor().intercept(context, next));

  expect(response.header).toHaveBeenCalledWith('Location', '/images/img-1');
});
```

Здесь у interceptor нет зависимостей, поэтому хватает `new`. Если он внедряет сервисы, соберите его
через `createNestUnit(LocationInterceptor)`.

### Через обработку HTTP-запроса {#through-the-http-pipeline}

Когда важны pipes, валидация или маршрутизация, запустите приложение и отправьте запрос. Контроллер
настоящий, сервис за ним по-прежнему спай.

```ts
import { FastifyAdapter, type NestFastifyApplication } from '@nestjs/platform-fastify';
import { Test } from '@nestjs/testing';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { type Spy } from 'vitest-auto-spy';
import { injectSpy, provideAutoSpy } from 'vitest-auto-spy/nestjs';

import { ImagesController } from './images.controller';
// GET /images/:id с ParseIntPipe
import { ImagesService } from './images.service';

let app: NestFastifyApplication;
let images: Spy<ImagesService>;

beforeEach(async () => {
  const moduleRef = await Test.createTestingModule({
    controllers: [ImagesController],
    providers: [provideAutoSpy(ImagesService)],
  }).compile();

  app = moduleRef.createNestApplication<NestFastifyApplication>(new FastifyAdapter());
  await app.init();
  await app.getHttpAdapter().getInstance().ready();
  images = injectSpy(moduleRef, ImagesService, { requireMethods: ['find'] });
});

afterEach(() => app.close());

it('parses the id before the service sees it', async () => {
  images.find.calledWith(7).resolveWith({ id: 7, url: '/7.png' });

  const ok = await app.inject({ method: 'GET', url: '/images/7' });
  expect(ok.statusCode).toBe(200);
  expect(ok.json()).toEqual({ id: 7, url: '/7.png' });

  const bad = await app.inject({ method: 'GET', url: '/images/abc' });
  expect(bad.statusCode).toBe(400);
  expect(images.find).toHaveBeenCalledTimes(1);
});
```

На Express создайте приложение через `moduleRef.createNestApplication()`, вызовите `await app.init()`
и отправьте запрос через `supertest`: `await request(app.getHttpServer()).get('/images/7').expect(200)`.

Если для клиента уже есть специальная библиотека моков, оставьте её, например `aws-sdk-client-mock`
для клиентов AWS SDK. Она проверяет команды, отправленные клиенту, и обычный спай её не заменяет.

## Токены баз данных и конфигурации {#database-and-config-tokens}

Интеграции Nest регистрируют свои провайдеры под строковыми токенами. Передайте типизированный мок
под тем же токеном и держите его в переменной: `spies.get(token)` и `injectSpy` не знают тип,
который стоит за строковым токеном.

### Репозиторий TypeORM {#typeorm-repository}

`@InjectRepository(User)` внедряет по токену `getRepositoryToken(User)`. Соберите репозиторий из типа:

```ts
import 'reflect-metadata';

import { getRepositoryToken } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { expect, it } from 'vitest';
import { createAutoMock } from 'vitest-auto-spy';
import { createNestUnit } from 'vitest-auto-spy/nestjs';

import { User } from './user.entity';
import { UsersService } from './users.service';

// constructor(@InjectRepository(User) users: Repository<User>)

it('finds a user by email', async () => {
  const users = createAutoMock<Repository<User>>();
  const { unit } = createNestUnit(UsersService, {
    providers: [{ provide: getRepositoryToken(User), useValue: users }],
  });

  users.findOneBy.calledWith({ email: 'ada@example.com' }).resolveWith({ id: 1, email: 'ada@example.com' });

  await expect(unit.findByEmail('ada@example.com')).resolves.toEqual({ id: 1, email: 'ada@example.com' });
});
```

Та же запись `{ provide: getRepositoryToken(User), useValue: users }` работает и в
`Test.createTestingModule({ providers: [...] })`.

### Модель Mongoose {#mongoose-model}

`@InjectModel(Cat.name)` внедряет по токену `getModelToken(Cat.name)`. Методы модели возвращают
query, поэтому дайте query отдельный мок и задайте ответ `exec()` на нём:

```ts
import { getModelToken } from '@nestjs/mongoose';
import type { Model } from 'mongoose';

const cats = createAutoMock<Model<Cat>>();
const query = createAutoMock<ReturnType<Model<Cat>['countDocuments']>>();
cats.countDocuments.mockReturnValue(query);
query.exec.resolveWith(3);

const { unit } = createNestUnit(CatsService, {
  providers: [{ provide: getModelToken(Cat.name), useValue: cats }],
});

await expect(unit.count()).resolves.toBe(3); // count() возвращает this.cats.countDocuments().exec()
```

### `ConfigService` {#configservice}

`ConfigService` — класс, поэтому `createNestUnit` подменяет его спаем без настройки. Задайте ответы
для ключей, которые читает код:

```ts
import { ConfigService } from '@nestjs/config';

const { unit, spies } = createNestUnit(BillingService);
spies.get(ConfigService).getOrThrow.mockReturnValue('https://billing.test');

expect(unit.endpoint()).toBe('https://billing.test/invoices');
expect(spies.get(ConfigService).getOrThrow).toHaveBeenCalledWith('BILLING_URL');
```

Вне `createNestUnit` тот же спай даёт `createSpyFromClass(ConfigService)` или
`provideAutoSpy(ConfigService)`. Если нужны только значения, а не проверка вызовов, проще передать в
`providers` настоящий `new ConfigService({ BILLING_URL: 'https://billing.test' })`.

**Частая ошибка:** `getOrThrow.calledWith('BILLING_URL')` не компилируется. У `get` и `getOrThrow`
есть перегрузки, и спай берёт параметры последней из них. Задайте один ответ через
`mockReturnValue` или ветвитесь по ключу в `mockImplementation((key: string) => …)`.

### Prisma {#prisma}

Клиент Prisma — один объект со свойством на каждую модель. Про `mockDeep<PrismaClient>()` см.
[Мок Prisma Client](/ru/guides/mocking-prisma).

## Зависимости {#dependencies}

`@nestjs/common` и `@nestjs/testing` остаются вашими dev-зависимостями: точка входа их не
импортирует. `injectSpy` нужен только объект с методом `get(token)` (тип `NestModuleRef`), так что он
работает и с самописным фейковым модулем.
