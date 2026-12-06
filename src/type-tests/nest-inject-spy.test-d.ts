import { expectTypeOf, it } from 'vitest';

import type { Spy } from '../auto-spy';
import { injectSpy } from '../nestjs';

abstract class Users {
  abstract count: number;
  abstract findByEmail(email: string): string;
}

it('infers the spy and accepts only method names for validation', () => {
  const moduleRef = { get: (): undefined => undefined };

  expectTypeOf(injectSpy(moduleRef, Users, { requireMethods: ['findByEmail'] })).toEqualTypeOf<Spy<Users>>();
  // @ts-expect-error Data properties cannot be checked as spy methods.
  injectSpy(moduleRef, Users, { requireMethods: ['count'] });
  // @ts-expect-error The method must exist on the injected class.
  injectSpy(moduleRef, Users, { requireMethods: ['findByName'] });
});
