/**
 * NestJS testing helpers (bonus): a `{ provide, useValue }` provider tailored
 * for `Test.createTestingModule({ providers: [...] })`, and a typed `get`
 * shorthand for pulling a spy out of the resulting `TestingModule`.
 *
 * Dependency-free by design: `@nestjs/common` / `@nestjs/testing` are optional
 * peers, so the module reference is described by a minimal structural type
 * instead of being imported.
 */
import { createSpyFromClass } from './create-spy-from-class';
import { nestInjectSpy } from './docs-links';
import type { FromClassOnly } from './internal-types';
import { withDocs } from './message-link';
import { isMarkedMock } from './spy-mark';
import type { ClassSpyConfiguration, ClassType, OnlyMethodKeysOf, Spy } from './types';

/** `{ provide, useValue }` shape consumed by NestJS's `providers`. */
export type NestValueProvider<T> = { provide: ClassType<T>; useValue: Spy<T> };

/**
 * The slice of NestJS's `TestingModule` / `ModuleRef` the helper needs: a single
 * `get(token)` lookup. Typed structurally so this entry never imports
 * `@nestjs/testing`.
 */
export interface NestModuleRef {
  get(token: unknown): unknown;
}

/**
 * Shorthand NestJS provider: `{ provide, useValue: createSpyFromClass(...) }`.
 *
 * @example
 * ```ts
 * const moduleRef = await Test.createTestingModule({
 *   providers: [AuthService, provideAutoSpy(UserService)],
 * }).compile();
 * ```
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- read only while a generic class argument is deferred; the class then decides `T`.
export function provideAutoSpy<T = any>(
  ObjectClass: ClassType<T>,
  methodsToSpyOnOrConfig?: FromClassOnly<T, ClassSpyConfiguration<T> | OnlyMethodKeysOf<T>[]>,
): NestValueProvider<T> {
  return {
    provide: ObjectClass,
    useValue: createSpyFromClass(ObjectClass, methodsToSpyOnOrConfig),
  };
}

/**
 * Resolve a provider from a NestJS `TestingModule`, already typed as `Spy<T>`.
 *
 * @example
 * ```ts
 * const users = injectSpy(moduleRef, UserService); // the module reference comes FIRST
 *
 * users.findByEmail.resolveWith({ id: 1 });
 * ```
 *
 * @remarks
 * Without `requireMethods`, this is an unchecked lookup: a real provider also comes back typed
 * as `Spy<T>`. Pass `{ requireMethods: ['findByEmail'] }` to check that the listed methods are
 * auto-spy mocks. Methods not listed are not checked.
 */
export function injectSpy<T>(
  moduleRef: NestModuleRef,
  token: ClassType<T> | (abstract new (...args: never[]) => T),
  options: { requireMethods?: readonly OnlyMethodKeysOf<NoInfer<T>>[] } | undefined = undefined,
): Spy<T> {
  const injected = moduleRef.get(token);

  for (const method of options?.requireMethods ?? []) {
    if (!isMarkedMock(Reflect.get(Object(injected), method))) {
      throw new TypeError(
        withDocs(
          `[vitest-auto-spy] injectSpy(${token.name}): ${method} is not an auto-spy method. Register provideAutoSpy(${token.name}) or supply an auto-spy mock for that method.`,
          nestInjectSpy,
        ),
      );
    }
  }

  // eslint-disable-next-line @typescript-eslint/consistent-type-assertions -- the structural lookup returns unknown, and only the requested methods are checked.
  return injected as Spy<T>;
}
