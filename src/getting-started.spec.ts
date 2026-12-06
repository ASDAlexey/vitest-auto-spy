import { Component, Injectable, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { TestBed } from '@angular/core/testing';
import { Observable, catchError, of } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { injectSpy, mockSignalProp, provideAutoSpy, stable } from './angular';
import './rxjs';

interface User {
  id: number;
  name: string;
}

const ada: User = { id: 1, name: 'Ada' };

@Injectable({ providedIn: 'root' })
class ApiService {
  async get(url: string): Promise<User> {
    const response = await fetch(url);
    return response.json();
  }
}

@Injectable({ providedIn: 'root' })
class UserService {
  private readonly api = inject(ApiService);

  load(id: number): Promise<User> {
    return this.api.get(`/users/${id}`);
  }
}

describe('getting started page', () => {
  it('loads a user through the API', async () => {
    TestBed.configureTestingModule({ providers: [provideAutoSpy(ApiService)] });
    const apiService = injectSpy(ApiService);
    apiService.get.resolveWith(ada);

    await expect(TestBed.inject(UserService).load(1)).resolves.toEqual(ada);
    expect(apiService.get).toHaveBeenCalledWith('/users/1');
  });

  it('fails at the call under strict when the response is missing', () => {
    TestBed.configureTestingModule({ providers: [provideAutoSpy(ApiService, { strict: true })] });
    const apiService = injectSpy(ApiService);

    expect(() => TestBed.inject(UserService).load(1)).toThrow(
      "ApiService.get('/users/1') was called; this strict double has nothing configured for it.",
    );
    expect(apiService.get).toHaveBeenCalledWith('/users/1');
  });
});

@Injectable({ providedIn: 'root' })
class SessionService {
  readonly isAdmin = signal(false).asReadonly();
}

@Component({ selector: 'app-toolbar', template: '{{ session.isAdmin() ? "Admin" : "Guest" }}' })
class ToolbarComponent {
  protected readonly session = inject(SessionService);
}

@Injectable({ providedIn: 'root' })
class ProfileService {
  load(): Observable<User> {
    return of({ id: 0, name: '' });
  }
}

@Component({ selector: 'app-profile', template: '{{ user().name }}' })
class ProfileComponent {
  private readonly users = inject(ProfileService);
  protected readonly user = toSignal(this.users.load().pipe(catchError((error: Error) => of({ id: 0, name: `Error: ${error.message}` }))), {
    initialValue: { id: 0, name: '' },
  });
}

describe('angular page first examples', () => {
  it('drives a service signal with mockSignalProp', async () => {
    TestBed.configureTestingModule({ imports: [ToolbarComponent], providers: [provideAutoSpy(SessionService)] });
    const isAdmin = mockSignalProp(injectSpy(SessionService), 'isAdmin', false);
    const fixture = TestBed.createComponent(ToolbarComponent);
    await stable(fixture);
    expect(fixture.nativeElement.textContent).toContain('Guest');

    isAdmin.set(true);
    await stable(fixture);

    expect(fixture.nativeElement.textContent).toContain('Admin');
  });

  it('plays two values and then an error with nextWithValues', async () => {
    TestBed.configureTestingModule({ imports: [ProfileComponent], providers: [provideAutoSpy(ProfileService)] });
    const users = injectSpy(ProfileService);
    users.load.nextWithValues([{ value: ada }, { value: { id: 1, name: 'Ada Lovelace' } }, { errorValue: new Error('offline') }]);

    const names: string[] = [];
    let failure: unknown;
    users.load().subscribe({ next: (user) => names.push(user.name), error: (error: unknown) => (failure = error) });
    expect(names).toEqual(['Ada', 'Ada Lovelace']);
    expect(failure).toEqual(new Error('offline'));

    const fixture = TestBed.createComponent(ProfileComponent);
    await stable(fixture);

    expect(fixture.nativeElement.textContent).toContain('Error: offline');
  });
});
