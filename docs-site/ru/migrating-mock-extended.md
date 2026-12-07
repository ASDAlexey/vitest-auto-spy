---
title: Переход с vitest-mock-extended
description: Как перенести тесты с mock, mockDeep и calledWith из vitest-mock-extended на autoMocked, mockDeep и calledWith. Таблица соответствий, замена матчеров и пять отличий, которые меняют поведение теста.
---

# Переход с `vitest-mock-extended`

Это руководство поможет перенести тесты с [`vitest-mock-extended`](https://github.com/eratio08/vitest-mock-extended)
(или с `jest-mock-extended` при переезде на Vitest) на `vitest-auto-spy`. Замените `mock<T>()`
на `autoMocked<T>()`, чтобы по-прежнему передавать мок туда, где ожидается `T`. Вызовы `calledWith`
не меняйте. Если несколько тестов используют один мок, замените `mockReset` на
[`resetAutoSpy`](#resetting-between-tests), чтобы сбрасывать ответы `calledWith` между тестами:

```ts
// After
import { afterEach, expect, it } from 'vitest';
import { autoMocked, resetAutoSpy } from 'vitest-auto-spy';

const users = autoMocked<UserService>();
afterEach(() => resetAutoSpy(users));

it('returns the configured name', () => {
  users.getName.calledWith(1).mockReturnValue('Ada');
  expect(users.getName(1)).toBe('Ada');
});
```

```ts
// Before
import { afterEach, expect, it } from 'vitest';
import { mock, mockReset } from 'vitest-mock-extended';

const users = mock<UserService>();
afterEach(() => mockReset(users));

it('returns the configured name', () => {
  users.getName.calledWith(1).mockReturnValue('Ada');
  expect(users.getName(1)).toBe('Ada');
});
```

Во всех примерах на странице используется один интерфейс:

```ts
interface UserService {
  getName(id: number): string;
  find(query: { id: number }): User | undefined;
  load(id: number): Promise<User>;
  region: string;
}
```

Пять отличий могут изменить поведение существующего теста. Они разобраны в разделе
[Отличия, из-за которых спека изменится](#the-differences-that-will-change-a-spec):

- `calledWith` сравнивает аргументы по значению, а не по ссылке.
- Точный список аргументов побеждает матчер, в каком бы порядке вы их ни зарегистрировали.
- `vi.resetAllMocks()` и `mockReset: true` сохраняют ответы `calledWith`.
- Вложенный объект, переданный в `mockDeep`, заменяет этот уровень, а не становится глубоким моком.
- Фолбэк отвечает только членам, которые никто не настроил, а не на промах `calledWith`.

Ещё решаете, стоит ли переходить? Посмотрите [сравнение](/ru/comparison#the-double-itself).

## Установить и удалить {#install-and-remove}

```bash
npm remove vitest-mock-extended
npm i -D vitest-auto-spy
```

- **Диапазон Vitest шире.** `vitest-mock-extended` 6 требует `vitest >=4.0.0`, этот пакет —
  `vitest >=2.1.0`.
- **Нет зависимостей времени выполнения.** `vitest-mock-extended` зависит от `ts-essentials`.
- **Файл настройки не нужен** ни для чего на этой странице. Основная точка входа регистрирует адаптер
  Vitest при импорте.

## Перевод {#the-translation}

| `vitest-mock-extended`                                    | `vitest-auto-spy`                                                                          |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `mock<T>()`                                               | `autoMocked<T>()` (типизирован и как `T`, и как спай) или `createAutoMock<T>()`            |
| `mock<T>({ region: 'eu' })`                               | `autoMocked<T>({ region: 'eu' })`                                                          |
| `MockProxy<T>`                                            | `AutoMocked<T>` или [`Spy<T>`](/ru/core/spy-typing) для `createAutoMock`                   |
| `mock<T>({}, { fallbackMockImplementation: fn })`         | `createAutoMock<T>(undefined, { onUnstubbedCall: ({ args }) => fn(...args) })`             |
| `mockDeep<T>()`, `DeepMockProxy<T>`                       | `mockDeep<T>()`, `DeepMockProxy<T>`                                                        |
| `mockDeep<T>({ funcPropSupport: true })`                  | `mockDeep<T>()`: любой уровень можно вызвать                                               |
| `mockDeep<T>({ fallbackMockImplementation: fn }, values)` | `mockDeep<T>(values, { fallbackMockImplementation: fn })`                                  |
| `.calledWith(…).mockReturnValue(v)`                       | то же самое                                                                                |
| `.calledWith(…).mockResolvedValue(v)`                     | то же самое или `.calledWith(…).resolveWith(v)`                                            |
| `mockFn<F>()`, `calledWithFn()`                           | `createFunctionSpy<F>('name')`                                                             |
| `mockFn(viMock)`                                          | [`adoptMock(viMock)`](/ru/utilities/module-mocks#adoptmock-mock-options)                   |
| `mocked(obj)`, `mockedFn(fn)`                             | `asSpy(obj)`, `adoptMock(fn)`                                                              |
| `mockReset(m)`                                            | [`resetAutoSpy(m)`](/ru/core/control-helpers#resetting-spies-—-clearautospy-resetautospy)  |
| `mockClear(m)`                                            | `clearAutoSpy(m)`                                                                          |
| `captor<T>()`                                             | `captureArg<T>()`, только в проверках                                                      |
| `stub<T>()`                                               | `createAutoMock<T>()`                                                                      |
| `VitestMockExtended.configure({ ignoreProps: ['x'] })`    | `{ x: undefined }` в overrides этого мока                                                  |
| `isMockObject(value)`                                     | аналога нет                                                                                |
| `anyString()`, `anyNumber()` и другие матчеры             | `expect.any(String)`, `expect.any(Number)` и так далее из Vitest; см. [Матчеры](#matchers) |

### Мок по интерфейсу {#a-mock-from-an-interface}

```ts
// Before
import { type MockProxy, mock } from 'vitest-mock-extended';

let users: MockProxy<UserService>;

beforeEach(() => {
  users = mock<UserService>({ region: 'eu' });
});

it('loads the user', async () => {
  users.load.mockResolvedValue({ id: 1, name: 'Ada' });
  await expect(profile(users, 1)).resolves.toBe('Ada (eu)');
});
```

```ts
// After
import { type AutoMocked, autoMocked } from 'vitest-auto-spy';

let users: AutoMocked<UserService>;

beforeEach(() => {
  users = autoMocked<UserService>({ region: 'eu' });
});

it('loads the user', async () => {
  users.load.resolveWith({ id: 1, name: 'Ada' });
  await expect(profile(users, 1)).resolves.toBe('Ada (eu)');
});
```

Ближе всего к `mock` — `autoMocked`: его результат можно передать туда, где ожидается `UserService`.
`createAutoMock<T>()` строит такой же мок с типом `Spy<T>`, который нельзя присвоить `T`. В этом
месте передайте `asInstance(users)`. Обе функции описаны в разделе [Автомок по типу](/ru/core/auto-mock-by-type).

`mockResolvedValue` продолжает работать. `resolveWith` — более короткая форма, типизированная по
возвращаемому типу метода: `resolveWith` для `Promise`, `nextWith` для `Observable`, `failWith`,
чтобы бросить ошибку.

Как и в `vitest-mock-extended`, член, который вы не задали в overrides, — это спай, поэтому он
truthy. Задавайте поля данных сразу, как `region` выше.

### Ответ в зависимости от аргументов {#answering-by-arguments}

```ts
// Before
import { anyNumber } from 'vitest-mock-extended';

users.getName.calledWith(anyNumber()).mockReturnValue('Guest');
users.getName.calledWith(1).mockReturnValue('Ada');
```

```ts
// After
users.getName.calledWith(expect.any(Number)).mockReturnValue('Guest');
users.getName.calledWith(1).mockReturnValue('Ada');
```

Оба варианта отвечают `'Ada'` для `1`, `'Guest'` для любого другого числа и `undefined` для вызова,
который ни с чем не совпал. Чтобы такой вызов падал, используйте `mustBeCalledWith`. Его ошибка
перечисляет все настроенные вызовы рядом с фактическим:

```ts
users.getName.mustBeCalledWith(1).mockReturnValue('Ada');

users.getName(2); // бросает: … matches none of its configs — argument 1: expected 1, got 2.
```

Правила описаны в разделе [Управляющие хелперы](/ru/core/control-helpers#asymmetric-matchers-in-calledwith).

### Глубокие моки {#deep-mocks}

```ts
// Before
import { mockDeep } from 'vitest-mock-extended';

const api = mockDeep<Api>({
  fallbackMockImplementation: () => {
    throw new Error('not mocked');
  },
});
api.repo.user.find.calledWith(1).mockResolvedValue(ada);
```

```ts
// After
import { mockDeep } from 'vitest-auto-spy';

const api = mockDeep<Api>(
  {},
  {
    fallbackMockImplementation: () => {
      throw new Error('not mocked');
    },
  },
);
api.repo.user.find.calledWith(1).resolveWith(ada);
```

- **Опции переезжают во второй аргумент.** `vitest-mock-extended` читает их из первого аргумента;
  здесь первый аргумент всегда содержит значения, и опции в нём не компилируются.
- **Уберите `funcPropSupport`.** Каждый уровень — спай, который можно вызвать и у которого есть свои
  члены.
- **Глубина по-прежнему берётся из чтения свойств.** Уровень, который вы вызываете, возвращает
  `undefined`, пока вы его не настроите, как и раньше. Для fluent API передайте
  `{ selfReturning: true }`
  ([подробнее](/ru/core/auto-mock-by-type#depth-comes-from-property-access-not-from-calls)).

Если вы мокаете Prisma, смотрите [Мок Prisma Client](/ru/guides/mocking-prisma): там тот же переход
для `PrismaClient`.

### Сброс между тестами {#resetting-between-tests}

```ts
// Before
import { mockReset } from 'vitest-mock-extended';

afterEach(() => mockReset(api));
```

```ts
// After
import { resetAutoSpy } from 'vitest-auto-spy';

afterEach(() => resetAutoSpy(api));
```

`resetAutoSpy` обходит всё дерево `mockDeep`, как `mockReset`, и сбрасывает вызовы и все ответы,
включая `calledWith`. `clearAutoSpy` сбрасывает только вызовы, как `mockClear`. Мок, объявленный
через `using`, сбрасывается сам в конце блока.

### Отдельная функция и фабрика `vi.mock` {#a-single-function-and-a-vi-mock-factory}

```ts
// Before
import { mockFn } from 'vitest-mock-extended';

const add = mockFn<(a: number, b: number) => Promise<number>>();
add.calledWith(1, 2).mockResolvedValue(3);

mockFn(loadUser).calledWith(7).mockResolvedValue(ada); // loadUser приходит из модуля под vi.mock
```

```ts
// After
import { adoptMock, createFunctionSpy } from 'vitest-auto-spy';

const add = createFunctionSpy<(a: number, b: number) => Promise<number>>('add');
add.calledWith(1, 2).resolveWith(3);

adoptMock(loadUser).calledWith(7).resolveWith(ada);
```

`createFunctionSpy` принимает имя, которое появляется в сообщениях об ошибках. `adoptMock` добавляет
хелперы к моку на месте и сохраняет уже записанные вызовы. Одно отличие: `mockFn(viMock)` отвечает на
несовпавший вызов прежней реализацией мока. `adoptMock` делает так, только пока ничего не настроено;
чтобы вернуть старое поведение, передайте `{ passthrough: 'unmatched' }`.

## Матчеры {#matchers}

`calledWith` здесь принимает асимметричные матчеры Vitest на любой глубине: внутри объекта, массива,
`Map` или `Set`. Матчеры `vitest-mock-extended` не проходят проверку типов, поэтому замените их:

| `vitest-mock-extended`                        | Vitest                                                          | Отличается, когда                                         |
| --------------------------------------------- | --------------------------------------------------------------- | --------------------------------------------------------- |
| `any()`                                       | `expect.toSatisfy(() => true)`                                  | `expect.anything()` отвергает `null` и `undefined`        |
| `anyString()`, `anyBoolean()`, `anySymbol()`  | `expect.any(String)`, `expect.any(Boolean)`, …                  | —                                                         |
| `anyNumber()`                                 | `expect.any(Number)`                                            | аргумент равен `NaN`: `expect.any(Number)` его принимает  |
| `anyFunction()`                               | `expect.any(Function)`                                          | —                                                         |
| `anyObject()`                                 | `expect.any(Object)`                                            | аргумент равен `null`: `expect.any(Object)` его принимает |
| `anyArray()`, `anyMap()`, `anySet()`          | `expect.any(Array)`, `expect.any(Map)`, `expect.any(Set)`       | —                                                         |
| `isA(Class)`                                  | `expect.any(Class)`                                             | —                                                         |
| `arrayIncludes(v)`                            | `expect.arrayContaining([v])`                                   | `v` — объект: сравнивается по значению, а не по ссылке    |
| `objectContainsKey('id')`                     | `expect.objectContaining({ id: expect.anything() })`            | значение равно `null`: `expect.anything()` его отвергает  |
| `notNull()` и `notUndefined()` вместе         | `expect.anything()`                                             | —                                                         |
| `matches(fn)`, `setHas`, `mapHas`, `notEmpty` | `expect.toSatisfy(fn)` с той же проверкой                       | —                                                         |
| `captor()`                                    | [`captureArg()`](/ru/recipes#an-argument-the-spec-cannot-spell) | его нельзя передать в `calledWith`, только в `expect`     |

`expect.toSatisfy` работает как асимметричный матчер начиная с Vitest 3. На Vitest 2.1 запишите
проверку как объект с методом `asymmetricMatch(value)`: во время выполнения `calledWith` принимает
любой такой объект.

## Отличия, из-за которых спека изменится {#the-differences-that-will-change-a-spec}

### Аргументы сравниваются по значению {#arguments-compare-by-value}

`vitest-mock-extended` 6.0.1 сравнивает литеральный аргумент через `===`. Объект или массив,
переданный в `calledWith`, совпадает только с тем же самым объектом:

```ts
users.find.calledWith({ id: 1 }).mockReturnValue(ada);

users.find({ id: 1 }); // vitest-mock-extended: undefined; vitest-auto-spy: ada
```

Здесь аргументы сравниваются по значению, и порядок ключей объекта не важен
([Что считается тем же аргументом](/ru/core/control-helpers#what-counts-as-the-same-argument)).
`calledWith`, который раньше никогда не срабатывал, после перехода может начать отвечать. Если тест
полагался на этот промах, он проверял мок, а не код.

### Точный список аргументов побеждает матчер {#an-exact-argument-list-wins-over-a-matcher}

`vitest-mock-extended` первым пробует `calledWith`, зарегистрированный последним. Здесь точный
список аргументов проверяется раньше любого матчера, а матчеры пробуются в порядке регистрации:

```ts
users.getName.calledWith(1).mockReturnValue('Ada');
users.getName.calledWith(expect.anything()).mockReturnValue('Guest');

users.getName(1); // vitest-mock-extended: 'Guest'; vitest-auto-spy: 'Ada'
```

Если совпадают два матчера, здесь отвечает зарегистрированный первым, а раньше отвечал последний.
Ставьте узкий матчер первым.

### Сброс на уровне раннера сохраняет `calledWith` {#a-runner-wide-reset-keeps-calledwith}

`vitest-mock-extended` хранит `calledWith` в реализации мока, поэтому `vi.resetAllMocks()`,
`mockReset()` метода и настройка `mockReset: true` его удаляют. Здесь все три сохраняют ответы
`calledWith`; удаляют их только `resetAutoSpy` и `using`:

```ts
users.getName.calledWith(1).mockReturnValue('Ada');
vi.resetAllMocks();

users.getName(1); // vitest-mock-extended: undefined; vitest-auto-spy: 'Ada'
```

Мок, созданный один раз на файл и настроенный в одном тесте, сохранит этот ответ и в следующем.
Создавайте мок в `beforeEach` или вызывайте `resetAutoSpy` в `afterEach`.

### Вложенное значение заменяет уровень {#a-nested-value-replaces-the-level}

`vitest-mock-extended` принимает в `mockDeep` глубокий partial и превращает каждый вложенный объект
в глубокий мок. Здесь переданное значение заменяет уровень как есть, и его тип должен быть полным:

```ts
me.mockDeep<Api>({ repo: { user: {} } }); // vitest-mock-extended: repo.user.find — мок
mockDeep<Api>({ repo: { user: {} } }); // vitest-auto-spy: не компилируется
```

Не передавайте этот уровень и настройте нужный член:
`api.repo.user.find.resolveWith(ada)`. `createAutoMock` и `autoMocked` принимают глубокий partial,
как и `mock`.

### Фолбэк не трогает настроенный член {#the-fallback-skips-a-configured-member}

В `vitest-mock-extended` `fallbackMockImplementation` отвечает и на вызов, который не совпал ни с
одной записью `calledWith` этого члена. Здесь он отвечает только членам, которые никто не настроил.
Если у члена есть `calledWith`, вызов с другими аргументами возвращает `undefined`:

```ts
api.repo.user.find.calledWith(1).resolveWith(ada);

api.repo.user.find(2); // vitest-mock-extended: бросает фолбэк; vitest-auto-spy: undefined
```

Чтобы падать на других аргументах, используйте для этого члена `mustBeCalledWith(1)`.
`onUnstubbedCall` у `createAutoMock` следует тому же правилу ([Строгий режим](/ru/core/strict-mode)).

## Чем приходится пожертвовать {#what-you-give-up}

- **Jest.** Точки входа для Jest нет. Если остаётесь на Jest, оставьте `jest-mock-extended`.
- **Готовые матчеры.** `expect.*` из Vitest покрывает большинство из них; остальные превращаются в
  предикат, как в [таблице выше](#matchers).
- **`isMockObject`.** Публичной проверки «это значение — мок» нет.
- **Глобальная настройка.** `VitestMockExtended.configure` нет. Небольшой фиксированный список ключей
  (`then`, символы, `toJSON` и несколько протокольных ключей) всегда отвечает `undefined`; любой
  другой ключ задайте как `undefined` в overrides этого мока.
- **`useActualToJSON`.** `toJSON` не мокается, пока вы его не зададите.

## Что вы получаете {#what-you-get}

- **Классы, а не только интерфейсы.** [`createSpyFromClass`](/ru/core/create-spy-from-class) читает
  настоящий класс, поэтому настройка переименованного или опечатанного метода падает, а не проходит.
- **Хелперы по возвращаемому типу.** `resolveWith`, `rejectWith`, `resolveWithPerCall`, `failWith`
  и `nextWith`, а также `once()` и `times(n)` в цепочке `calledWith`
  ([Управляющие хелперы](/ru/core/control-helpers)).
- **Вызов, который ни с чем не совпал, может падать.** `mustBeCalledWith` бросает ошибку и печатает
  все настроенные вызовы; [строгий режим](/ru/core/strict-mode) делает то же для любого метода,
  который никто не настроил.
- **`vi.spyOn` на глубоком члене.** `vi.spyOn(api.repo, 'find')` возвращает уже существующий спай,
  даже если `find` ещё никто не читал.
- **Массивы в глубоких моках.** Член, прочитанный по индексу, становится настоящим массивом глубоких
  моков, поэтому работают `map` и `length`.
- **Больше раннеров и фреймворков.** Тот же API работает на [`bun:test`](/ru/runtimes/bun) и
  [`node:test`](/ru/runtimes/node), есть адаптеры для [Angular](/ru/adapters/angular),
  [NestJS](/ru/adapters/nestjs), [React](/ru/adapters/react), [Vue](/ru/adapters/vue) и
  [Svelte](/ru/adapters/svelte).

## Версии, по которым это писалось {#versions-this-was-written-against}

- `vitest-mock-extended` 6.0.1 (опубликован 2026-11-13), peer `vitest >=4.0.0`, зависимость
  `ts-essentials` ^10.2.1. 6.0.0 вышел 2026-11-09; линия 5.x закончилась на 5.1.1 от 2026-08-02.
- Описанное поведение проверено запуском обоих пакетов рядом на Vitest 5.1.2 с `vitest-auto-spy`
  5.73.0, 2026-12-06.
