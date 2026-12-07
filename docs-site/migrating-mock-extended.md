---
title: Migrating from vitest-mock-extended
description: Move tests from mock, mockDeep and calledWith in vitest-mock-extended to autoMocked, mockDeep and calledWith here. See the mapping, the matcher replacements and the five differences that change a test.
---

# Migrating from `vitest-mock-extended`

Use this guide to move tests from [`vitest-mock-extended`](https://github.com/eratio08/vitest-mock-extended)
(or from `jest-mock-extended` on your way to Vitest) to `vitest-auto-spy`. Replace `mock<T>()`
with `autoMocked<T>()` to keep passing the mock where `T` is expected. Keep `calledWith` as is.
For a shared mock, replace `mockReset` with [`resetAutoSpy`](#resetting-between-tests) to remove
`calledWith` answers between tests:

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

The examples on this page use one interface:

```ts
interface UserService {
  getName(id: number): string;
  find(query: { id: number }): User | undefined;
  load(id: number): Promise<User>;
  region: string;
}
```

Five things can change what an existing test does. They are explained in
[The differences that will change a spec](#the-differences-that-will-change-a-spec):

- `calledWith` compares arguments by value, not by reference.
- An exact argument list wins over a matcher, whatever the order you registered them in.
- `vi.resetAllMocks()` and `mockReset: true` keep `calledWith` answers.
- A nested object passed to `mockDeep` replaces that level instead of becoming a deep mock.
- The fallback answers only members nobody configured, not a `calledWith` miss.

Still deciding whether to switch? See the [comparison](/comparison#the-double-itself).

## Install and remove

```bash
npm remove vitest-mock-extended
npm i -D vitest-auto-spy
```

- **The Vitest range is wider.** `vitest-mock-extended` 6 needs `vitest >=4.0.0`; this package
  needs `vitest >=2.1.0`.
- **No runtime dependencies.** `vitest-mock-extended` depends on `ts-essentials`.
- **No setup file is needed** for anything on this page. The main entry registers the Vitest adapter
  when it is imported.

## The translation

| `vitest-mock-extended`                                    | `vitest-auto-spy`                                                                        |
| --------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| `mock<T>()`                                               | `autoMocked<T>()` (typed as `T` and as a spy), or `createAutoMock<T>()`                  |
| `mock<T>({ region: 'eu' })`                               | `autoMocked<T>({ region: 'eu' })`                                                        |
| `MockProxy<T>`                                            | `AutoMocked<T>`, or [`Spy<T>`](/core/spy-typing) for `createAutoMock`                    |
| `mock<T>({}, { fallbackMockImplementation: fn })`         | `createAutoMock<T>(undefined, { onUnstubbedCall: ({ args }) => fn(...args) })`           |
| `mockDeep<T>()`, `DeepMockProxy<T>`                       | `mockDeep<T>()`, `DeepMockProxy<T>`                                                      |
| `mockDeep<T>({ funcPropSupport: true })`                  | `mockDeep<T>()`: every level can be called                                               |
| `mockDeep<T>({ fallbackMockImplementation: fn }, values)` | `mockDeep<T>(values, { fallbackMockImplementation: fn })`                                |
| `.calledWith(…).mockReturnValue(v)`                       | the same                                                                                 |
| `.calledWith(…).mockResolvedValue(v)`                     | the same, or `.calledWith(…).resolveWith(v)`                                             |
| `mockFn<F>()`, `calledWithFn()`                           | `createFunctionSpy<F>('name')`                                                           |
| `mockFn(viMock)`                                          | [`adoptMock(viMock)`](/utilities/module-mocks#adoptmock-mock-options)                    |
| `mocked(obj)`, `mockedFn(fn)`                             | `asSpy(obj)`, `adoptMock(fn)`                                                            |
| `mockReset(m)`                                            | [`resetAutoSpy(m)`](/core/control-helpers#resetting-spies-—-clearautospy-resetautospy)   |
| `mockClear(m)`                                            | `clearAutoSpy(m)`                                                                        |
| `captor<T>()`                                             | `captureArg<T>()`, in assertions only                                                    |
| `stub<T>()`                                               | `createAutoMock<T>()`                                                                    |
| `VitestMockExtended.configure({ ignoreProps: ['x'] })`    | `{ x: undefined }` in the overrides of that mock                                         |
| `isMockObject(value)`                                     | no equivalent                                                                            |
| `anyString()`, `anyNumber()` and the other matchers       | Vitest's `expect.any(String)`, `expect.any(Number)` and so on; see [Matchers](#matchers) |

### A mock from an interface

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

`autoMocked` is the closest match to `mock`: its result passes where a `UserService` is expected.
`createAutoMock<T>()` builds the same mock typed as `Spy<T>`, which is not assignable to `T`. Pass
it as `asInstance(users)` there. Both are described in [Auto-mock by type](/core/auto-mock-by-type).

`mockResolvedValue` keeps working. `resolveWith` is the shorter form, typed by the method's
return type: `resolveWith` for a `Promise`, `nextWith` for an `Observable`, `failWith` to throw.

As in `vitest-mock-extended`, a member you did not set in the overrides is a spy, so it is truthy.
Set data fields up front, like `region` above.

### Answering by arguments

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

Both answer `'Ada'` for `1`, `'Guest'` for any other number and `undefined` for a call that
matches nothing. To make that last call fail instead, use `mustBeCalledWith`. Its error lists every
configured call next to the actual one:

```ts
users.getName.mustBeCalledWith(1).mockReturnValue('Ada');

users.getName(2); // throws: … matches none of its configs — argument 1: expected 1, got 2.
```

The rules are in [Control helpers](/core/control-helpers#asymmetric-matchers-in-calledwith).

### Deep mocks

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

- **The options move to the second argument.** `vitest-mock-extended` reads them from the first
  argument; here the first argument always holds values, and passing the options there does not
  compile.
- **Drop `funcPropSupport`.** Every level is a spy that can be called and has members of its own.
- **Depth still comes from reading properties.** A level you call returns `undefined` until you
  configure it, as before. For a fluent API, pass `{ selfReturning: true }`
  ([details](/core/auto-mock-by-type#depth-comes-from-property-access-not-from-calls)).

Prisma users can follow [Mocking Prisma Client](/guides/mocking-prisma), which covers the same
switch for `PrismaClient`.

### Resetting between tests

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

`resetAutoSpy` walks the whole `mockDeep` tree, like `mockReset`, and drops calls and every answer,
`calledWith` included. `clearAutoSpy` drops only the calls, like `mockClear`. A mock declared with
`using` resets itself when the block ends.

### A single function, and a `vi.mock` factory

```ts
// Before
import { mockFn } from 'vitest-mock-extended';

const add = mockFn<(a: number, b: number) => Promise<number>>();
add.calledWith(1, 2).mockResolvedValue(3);

mockFn(loadUser).calledWith(7).mockResolvedValue(ada); // loadUser comes from a vi.mock module
```

```ts
// After
import { adoptMock, createFunctionSpy } from 'vitest-auto-spy';

const add = createFunctionSpy<(a: number, b: number) => Promise<number>>('add');
add.calledWith(1, 2).resolveWith(3);

adoptMock(loadUser).calledWith(7).resolveWith(ada);
```

`createFunctionSpy` takes a name, which appears in error messages. `adoptMock` adds the helpers to
the mock in place and keeps the calls it has recorded. One difference: `mockFn(viMock)` answers an
unmatched call with the mock's previous implementation. `adoptMock` does that only while nothing is
configured; for the old behaviour pass `{ passthrough: 'unmatched' }`.

## Matchers

`calledWith` here accepts Vitest's asymmetric matchers, at any depth: inside an object, an array, a
`Map` or a `Set`. The `vitest-mock-extended` matchers are rejected by the types, so replace them:

| `vitest-mock-extended`                        | Vitest                                                       | Not the same when                                       |
| --------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------- |
| `any()`                                       | `expect.toSatisfy(() => true)`                               | `expect.anything()` rejects `null` and `undefined`      |
| `anyString()`, `anyBoolean()`, `anySymbol()`  | `expect.any(String)`, `expect.any(Boolean)`, …               | —                                                       |
| `anyNumber()`                                 | `expect.any(Number)`                                         | the argument is `NaN`: `expect.any(Number)` accepts it  |
| `anyFunction()`                               | `expect.any(Function)`                                       | —                                                       |
| `anyObject()`                                 | `expect.any(Object)`                                         | the argument is `null`: `expect.any(Object)` accepts it |
| `anyArray()`, `anyMap()`, `anySet()`          | `expect.any(Array)`, `expect.any(Map)`, `expect.any(Set)`    | —                                                       |
| `isA(Class)`                                  | `expect.any(Class)`                                          | —                                                       |
| `arrayIncludes(v)`                            | `expect.arrayContaining([v])`                                | `v` is an object: compared by value, not by reference   |
| `objectContainsKey('id')`                     | `expect.objectContaining({ id: expect.anything() })`         | the value is `null`: `expect.anything()` rejects it     |
| `notNull()` and `notUndefined()` together     | `expect.anything()`                                          | —                                                       |
| `matches(fn)`, `setHas`, `mapHas`, `notEmpty` | `expect.toSatisfy(fn)` with the same check                   | —                                                       |
| `captor()`                                    | [`captureArg()`](/recipes#an-argument-the-spec-cannot-spell) | it cannot be passed to `calledWith`, only to `expect`   |

`expect.toSatisfy` works as an asymmetric matcher from Vitest 3. On Vitest 2.1, write the check as an
object with an `asymmetricMatch(value)` method; `calledWith` accepts any such object at runtime.

## The differences that will change a spec

### Arguments compare by value

`vitest-mock-extended` 6.0.1 compares a literal argument with `===`. An object or an array you pass
to `calledWith` matches only that same object:

```ts
users.find.calledWith({ id: 1 }).mockReturnValue(ada);

users.find({ id: 1 }); // vitest-mock-extended: undefined; vitest-auto-spy: ada
```

Here arguments compare by value, and object key order does not matter
([What counts as the same argument](/core/control-helpers#what-counts-as-the-same-argument)). A
`calledWith` that never matched before can start answering after the switch. If a test relied on
that miss, it was testing the mock, not the code.

### An exact argument list wins over a matcher

`vitest-mock-extended` tries the last registered `calledWith` first. Here an exact argument list
is checked before any matcher, and matchers are tried in the order you registered them:

```ts
users.getName.calledWith(1).mockReturnValue('Ada');
users.getName.calledWith(expect.anything()).mockReturnValue('Guest');

users.getName(1); // vitest-mock-extended: 'Guest'; vitest-auto-spy: 'Ada'
```

With two matchers that both match, the first one registered answers here and the last one answered
before. Put the narrow matcher first.

### A runner-wide reset keeps `calledWith`

`vitest-mock-extended` stores `calledWith` in the mock's implementation, so `vi.resetAllMocks()`,
a method's `mockReset()` and the `mockReset: true` config drop it. Here those three keep the
`calledWith` answers; only `resetAutoSpy` and `using` drop them:

```ts
users.getName.calledWith(1).mockReturnValue('Ada');
vi.resetAllMocks();

users.getName(1); // vitest-mock-extended: undefined; vitest-auto-spy: 'Ada'
```

A mock created once per file and configured in one test keeps that answer in the next. Create the
mock in `beforeEach`, or call `resetAutoSpy` in `afterEach`.

### A nested value replaces the level

`vitest-mock-extended` takes a deep partial in `mockDeep` and turns each nested object into a deep
mock. Here a value you pass replaces the level as it is, and its type must be complete:

```ts
me.mockDeep<Api>({ repo: { user: {} } }); // vitest-mock-extended: repo.user.find is a mock
mockDeep<Api>({ repo: { user: {} } }); // vitest-auto-spy: does not compile
```

Leave the level out and configure the member you need:
`api.repo.user.find.resolveWith(ada)`. `createAutoMock` and `autoMocked` take a deep partial, as
`mock` does.

### The fallback skips a configured member

In `vitest-mock-extended`, `fallbackMockImplementation` also answers a call that matches none of the
member's `calledWith` entries. Here it answers only members nobody configured. Once a member has a
`calledWith`, a call with other arguments returns `undefined`:

```ts
api.repo.user.find.calledWith(1).resolveWith(ada);

api.repo.user.find(2); // vitest-mock-extended: the fallback throws; vitest-auto-spy: undefined
```

To fail on other arguments, use `mustBeCalledWith(1)` for that member. `onUnstubbedCall` on
`createAutoMock` follows the same rule ([Strict mode](/core/strict-mode)).

## What you give up

- **Jest.** There is no Jest entry. If you stay on Jest, keep `jest-mock-extended`.
- **The ready-made matchers.** Vitest's `expect.*` covers most of them; the rest become a
  predicate, as in the [table above](#matchers).
- **`isMockObject`.** There is no public check for "this value is a mock".
- **Global configuration.** There is no `VitestMockExtended.configure`. A small fixed list of keys
  (`then`, symbols, `toJSON` and a few protocol keys) always answers `undefined`; for any other
  key, set it to `undefined` in the overrides of that mock.
- **`useActualToJSON`.** `toJSON` is never mocked unless you set it.

## What you get

- **Classes, not only interfaces.** [`createSpyFromClass`](/core/create-spy-from-class) reads the
  real class, so stubbing a method that was renamed or misspelled fails instead of passing.
- **Helpers by return type.** `resolveWith`, `rejectWith`, `resolveWithPerCall`, `failWith` and
  `nextWith`, plus `once()` and `times(n)` on a `calledWith` chain
  ([Control helpers](/core/control-helpers)).
- **A call that matches nothing can fail.** `mustBeCalledWith` throws and prints every configured
  call; [strict mode](/core/strict-mode) does the same for any method nobody configured.
- **`vi.spyOn` on a deep member.** `vi.spyOn(api.repo, 'find')` returns the existing spy, even
  before anything read `find`.
- **Arrays in deep mocks.** A member read by index becomes a real array of deep mocks, so `map` and
  `length` work.
- **More runners and frameworks.** The same API runs on [`bun:test`](/runtimes/bun) and
  [`node:test`](/runtimes/node), with adapters for [Angular](/adapters/angular),
  [NestJS](/adapters/nestjs), [React](/adapters/react), [Vue](/adapters/vue) and
  [Svelte](/adapters/svelte).

## Versions this was written against

- `vitest-mock-extended` 6.0.1 (published 2026-11-13), peer `vitest >=4.0.0`, depending on
  `ts-essentials` ^10.2.1. 6.0.0 came out on 2026-11-09; the 5.x line ended with 5.1.1 on
  2026-08-02.
- The behaviour described here was checked by running both packages side by side on Vitest 5.1.2
  with `vitest-auto-spy` 5.73.0, on 2026-12-06.
