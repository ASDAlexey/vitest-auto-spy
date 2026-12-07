---
title: Mock an Angular service in Vitest
description: Replace an injected Angular service in a Vitest TestBed spec with provideAutoSpy and injectSpy - a typed spy for every method, no providers for the service's own dependencies - compared with a hand-written useValue object of vi.fn() calls.
---

# Mock an Angular service in Vitest

To mock an Angular service in a Vitest spec, add `provideAutoSpy(UserService)` to the `TestBed`
providers. Angular injects that spy into `GreetingService`; `injectSpy(UserService)` gives the
test the same object, typed so you can configure and assert on its methods. The real `UserService`
is never created, so you do not need to provide its `HttpClient` dependency.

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

The services in this example:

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

What each piece does:

- **`provideAutoSpy(UserService)`** is a `{ provide: UserService, useValue: spy }` provider built from
  the class. It wins over `providedIn: 'root'`, so `GreetingService` receives the spy.
- **`injectSpy(UserService)`** returns that spy typed as `Spy<UserService>`. `TestBed.inject` would
  type it as `UserService` and hide the spy helpers.
- **`calledWith(1).nextWith(...)`** makes `load(1)` emit that user. Both are checked against the
  class: `calledWith('1')` or a value that is not a `User` does not compile. A call with another id
  gets no answer, so a wrong id fails the test.
- **`import 'vitest-auto-spy/rxjs'`** turns on `nextWith` and the other Observable helpers. Put it
  once in your setup file instead of in every spec. See [RxJS](/runtimes/rxjs).
- **`users.save`** is a spy too, although the test never configured it, so
  `not.toHaveBeenCalled()` works.

The spec needs a `TestBed` environment: the `@angular/build:unit-test` builder or Analog's Vite
plugin with a setup file. [Installation](/core/installation) covers both.

## Compared with a hand-written `vi.fn()` object

The common recipe writes the double by hand and passes it with `useValue`:

```ts
const users = { load: vi.fn() };

TestBed.configureTestingModule({ providers: [{ provide: UserService, useValue: users }] });
users.load.mockReturnValue(of({ id: 1, name: 'Ada' }));
```

This works. The differences show up as the service changes:

|                                    | `useValue: { load: vi.fn() }`                                         | `provideAutoSpy(UserService)`            |
| ---------------------------------- | --------------------------------------------------------------------- | ---------------------------------------- |
| Methods on the double              | the ones you write                                                    | every method of the class                |
| A method the code starts calling   | missing: production code throws `this.users.save is not a function`   | already a spy, no spec change            |
| Argument and answer types          | none; `vi.fn<UserService['load']>()` types one method at a time       | from the class, for every method         |
| An answer for one argument only    | `mockImplementation((id) => (id === 1 ? of(ada) : EMPTY))`            | `calledWith(1).nextWith(ada)`            |
| Checked against the service        | no: Angular accepts any object in `useValue`                          | built from the class                     |
| Getting the double in a later hook | keep the object in a variable; `TestBed.inject` returns `UserService` | `injectSpy(UserService)`, typed as a spy |

A hand-written object is still fine for a one-method dependency used in a single test.

## Next steps

- [Pick a factory](/core/auto-mock-by-type#what-each-factory-gives-you-by-default): a class, an
  interface, a nested object or plain data. For an `InjectionToken`, use
  [`provideAutoSpyForToken`](/adapters/angular#a-dependency-behind-an-injectiontoken).
- [Angular](/adapters/angular): answers set in the provider, signals, components and shallow
  rendering.
- [Migrating from jasmine-auto-spies](/migrating-jasmine): moving a Karma or Jasmine suite to Vitest.
  Coming from `jasmine.createSpyObj`? See [its Vitest equivalent](/guides/createspyobj-vitest).
