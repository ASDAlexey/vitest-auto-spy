---
title: Getting started
description: Install vitest-auto-spy and write your first Angular spec with a typed spy of a whole service, on Vitest.
---

# Getting started

This quickstart uses Angular with Vitest (`ng test`).
Test that `UserService` requests the right user without sending an HTTP request.
Replace `ApiService` with a spy that returns a preset response and records the requested URL.

## 1. Install

In an Angular project where `ng test` already runs Vitest, install the package:

```bash
npm i -D vitest-auto-spy
```

Using Vitest without Angular, or another runner? Follow the [installation guide](./installation#wiring-it-up).

## 2. Write the spec

Create `user.service.ts` with these two services. The test will call the real `UserService.load`.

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

Save the test beside it as `user.service.spec.ts`. Register the spy with `provideAutoSpy(ApiService)`.
Use `injectSpy(ApiService)` to set the response on the same spy that `UserService` will call.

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

## 3. Run it

```bash
ng test
```

The test passes when `load(1)` returns the preset user and calls the spy with `/users/1`.

With `{ strict: true }`, a missing response fails at the call instead of returning `undefined`.
Try it: pass `{ strict: true }` as the second argument to `provideAutoSpy`, remove the
`apiService.get.resolveWith(...)` line, and run the test. Restore the line to make the test pass again.

## Next steps

- [Compare the four factories](./auto-mock-by-type#what-each-factory-gives-you-by-default) to choose a double for a class, interface, nested object or plain data.
- [Set a signal on a dependency or component](/recipes#set-a-signal-on-a-dependency-or-on-the-component) when the code under test reads a signal.
- [Check the real HTTP request](/adapters/angular-http) when the test must see the URL, body and response instead of a spied service.
