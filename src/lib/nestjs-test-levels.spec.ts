import 'reflect-metadata';
import { type Observable, firstValueFrom, of, tap } from 'rxjs';
import { describe, expect, it } from 'vitest';

import { createAutoMock } from './auto-mock';
import { registerMockAdapter } from './mock-adapter';
import { type NestHttpExecutionContext, createHttpExecutionContext } from './nest-http-context';
import { createNestUnit } from './nest-unit';
import { vitestMockAdapter } from './vitest-adapter';

registerMockAdapter(vitestMockAdapter);

interface CallHandler<T> {
  handle(): Observable<T>;
}

interface HeaderResponse {
  header(name: string, value: string): void;
}

class ApiKeyService {
  isValid(key: string): boolean {
    return key.length > 0;
  }
}

class ApiKeyGuard {
  constructor(private readonly keys: ApiKeyService) {}

  canActivate(context: NestHttpExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>();
    return this.keys.isValid(request.headers['x-api-key'] ?? '');
  }
}
Reflect.defineMetadata('design:paramtypes', [ApiKeyService], ApiKeyGuard);

class LocationInterceptor {
  intercept(context: NestHttpExecutionContext, next: CallHandler<{ id: string }>): Observable<{ id: string }> {
    const response = context.switchToHttp().getResponse<HeaderResponse>();
    return next.handle().pipe(tap((body) => response.header('Location', `/images/${body.id}`)));
  }
}

describe('Nest test levels', () => {
  it('runs a guard against a spied service and an HTTP context', () => {
    const { unit: guard, spies } = createNestUnit(ApiKeyGuard);
    spies.get(ApiKeyService).isValid.calledWith('secret').mockReturnValue(true);

    expect(guard.canActivate(createHttpExecutionContext({ request: { headers: { 'x-api-key': 'secret' } } }))).toBe(true);
    expect(spies.get(ApiKeyService).isValid).toHaveBeenCalledWith('secret');
  });

  it('runs an interceptor against a CallHandler built from its type', async () => {
    const response = createAutoMock<HeaderResponse>();
    const next = createAutoMock<CallHandler<{ id: string }>>();
    next.handle.mockReturnValue(of({ id: 'img-1' }));

    const body = await firstValueFrom(new LocationInterceptor().intercept(createHttpExecutionContext({ response }), next));

    expect(body).toEqual({ id: 'img-1' });
    expect(response.header).toHaveBeenCalledWith('Location', '/images/img-1');
  });

  it('provides a typed mock under a string integration token', async () => {
    interface Repository<T> {
      findOneBy(where: Partial<T>): Promise<T | null>;
    }
    interface User {
      id: number;
      email: string;
    }
    class UsersService {
      constructor(private readonly users: Repository<User>) {}

      findByEmail(email: string): Promise<User | null> {
        return this.users.findOneBy({ email });
      }
    }
    Reflect.defineMetadata('design:paramtypes', [Object], UsersService);
    Reflect.defineMetadata('self:paramtypes', [{ index: 0, param: 'UserRepository' }], UsersService);

    const users = createAutoMock<Repository<User>>();
    const { unit, spies } = createNestUnit(UsersService, { providers: [{ provide: 'UserRepository', useValue: users }] });
    users.findOneBy.calledWith({ email: 'ada@example.com' }).resolveWith({ id: 1, email: 'ada@example.com' });

    await expect(unit.findByEmail('ada@example.com')).resolves.toEqual({ id: 1, email: 'ada@example.com' });
    expect(spies.get('UserRepository')).toBe(users);
  });
});
