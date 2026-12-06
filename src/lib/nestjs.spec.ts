/**
 * The NestJS helpers are a thin `{ provide, useValue }` wrapper plus a typed
 * `moduleRef.get` shorthand. No `@nestjs/*` package is imported: `injectSpy` is
 * exercised against a fake module ref typed only by the structural
 * {@link NestModuleRef} contract.
 */
import { describe, expect, expectTypeOf, it, vi } from 'vitest';

import { createAutoMock } from './auto-mock';
import { createSpyFromClass } from './create-spy-from-class';
import { createFunctionSpy } from './function-spy';
import { registerMockAdapter } from './mock-adapter';
import { type NestModuleRef, injectSpy, provideAutoSpy } from './nestjs';
import type { ClassType, Spy } from './types';
import { vitestMockAdapter } from './vitest-adapter';

// `provideAutoSpy` builds real spies through the IoC adapter registry; the lib
// helper itself never registers one (the `vitest-auto-spy/nestjs` entry does),
// so install the default Vitest adapter here.
registerMockAdapter(vitestMockAdapter);

class FooService {
  greet(name: string): string {
    return `hello ${name}`;
  }

  add(a: number, b: number): number {
    return a + b;
  }
}

describe('nestjs helpers', () => {
  it('provideAutoSpy returns { provide, useValue } with a working spy', () => {
    const provider = provideAutoSpy(FooService);

    expect(provider.provide).toBe(FooService);
    expect(vi.isMockFunction(provider.useValue.greet)).toBe(true);
    expect(vi.isMockFunction(provider.useValue.add)).toBe(true);

    provider.useValue.greet.mockReturnValue('hi');
    expect(provider.useValue.greet('ada')).toBe('hi');
    expect(provider.useValue.greet).toHaveBeenCalledWith('ada');
  });

  it('injectSpy resolves the value from a structural module ref', () => {
    const spy = provideAutoSpy(FooService).useValue;

    const moduleRef: NestModuleRef = {
      get: (token: unknown): unknown => (token === FooService ? spy : undefined),
    };

    const injected: Spy<FooService> = injectSpy(moduleRef, FooService as ClassType<FooService>);

    expect(injected).toBe(spy);
    expect(vi.isMockFunction(injected.add)).toBe(true);
  });

  it('leaves a real provider unchanged unless methods are required', () => {
    const real = new FooService();
    const moduleRef: NestModuleRef = { get: () => real };

    expect(injectSpy(moduleRef, FooService)).toBe(real);
    expect(() => injectSpy(moduleRef, FooService, { requireMethods: ['greet'] })).toThrow(
      'injectSpy(FooService): greet is not an auto-spy method. Register provideAutoSpy(FooService)',
    );
  });

  it('checks every requested method without requiring the full class surface', () => {
    const spy = provideAutoSpy(FooService, { onlyMethodsToSpyOn: ['greet'], lazySpies: 'proxy' }).useValue;
    const moduleRef: NestModuleRef = { get: () => spy };

    const injected = injectSpy(moduleRef, FooService, { requireMethods: ['greet'] });

    expectTypeOf(injected).toEqualTypeOf<Spy<FooService>>();
    expect(injected).toBe(spy);
    expect(() => injectSpy(moduleRef, FooService, { requireMethods: ['greet', 'add'] })).toThrow('add is not an auto-spy method');
  });

  it('accepts auto-spy methods supplied outside provideAutoSpy', () => {
    const manual = { greet: createFunctionSpy<FooService['greet']>('greet') };
    const byClass = createSpyFromClass(FooService);
    const byType = createAutoMock<FooService>();

    expect(injectSpy({ get: () => manual }, FooService, { requireMethods: ['greet'] })).toBe(manual);
    expect(injectSpy({ get: () => byClass }, FooService, { requireMethods: ['greet'] })).toBe(byClass);
    expect(injectSpy({ get: () => byType }, FooService, { requireMethods: ['add'] })).toBe(byType);
  });

  it('does not read provider properties unless requested', () => {
    const spy = provideAutoSpy(FooService).useValue;
    const reads: PropertyKey[] = [];
    const provider = new Proxy(spy, {
      get(target, property, receiver) {
        reads.push(property);
        return Reflect.get(target, property, receiver);
      },
    });
    const moduleRef: NestModuleRef = { get: () => provider };

    expect(injectSpy(moduleRef, FooService)).toBe(provider);
    expect(reads).toStrictEqual([]);
    expect(injectSpy(moduleRef, FooService, { requireMethods: ['greet'] })).toBe(provider);
    expect(reads).toStrictEqual(['greet']);
  });

  it('keeps native mocks usable through the unchecked lookup', () => {
    const manual = { greet: vi.fn<FooService['greet']>() };
    const moduleRef: NestModuleRef = { get: () => manual };

    expect(injectSpy(moduleRef, FooService, { requireMethods: [] })).toBe(manual);
    expect(() => injectSpy(moduleRef, FooService, { requireMethods: ['greet'] })).toThrow('greet is not an auto-spy method');
  });

  it('reports a missing value without masking a lookup error', () => {
    const error = new Error('Nest lookup failed');
    const failingModuleRef: NestModuleRef = {
      get: () => {
        throw error;
      },
    };

    expect(() => injectSpy({ get: () => undefined }, FooService, { requireMethods: ['greet'] })).toThrow('greet is not an auto-spy method');
    expect(() => injectSpy(failingModuleRef, FooService, { requireMethods: ['greet'] })).toThrow(error);
  });
});
