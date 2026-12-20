/**
 * Type-level tests for `createSpyFromInstance`.
 *
 * The runtime spec proves the object was patched; only the compiler can prove the *same* object
 * comes back as a `Spy<T>` — the one claim that separates this factory from `vi.mockObject`, whose
 * result is typed as a plain `T` and therefore carries none of the helpers.
 *
 * Imported from `lib/` rather than from the barrel: the export line for `src/auto-spy.ts` is handed
 * to the maintainer with this change and is not written here.
 */
import { type Observable, of } from 'rxjs';
import { describe, expectTypeOf, it } from 'vitest';

import type { GetterPassthroughConfiguration, InstanceSpyConfiguration, Spy } from '../auto-spy';
import { createSpyFromClass } from '../lib/create-spy-from-class';
import { createSpyFromInstance, restoreSpiedInstance } from '../lib/create-spy-from-instance';

class PaymentsClient {
  readonly currency: string = 'EUR';

  charge = (value: number): string => `charged ${value}`;

  refund(id: string): string {
    return id;
  }

  get fees(): number {
    return 0;
  }

  get feeCalculator(): (amount: number) => number {
    return (amount) => amount * 0.02;
  }

  get feeUpdates(): Observable<number> {
    return of(1);
  }
}

describe('createSpyFromInstance', () => {
  it('hands the instance back as a Spy<T>, helpers and all', () => {
    const spy = createSpyFromInstance(new PaymentsClient());

    expectTypeOf(spy).toEqualTypeOf<Spy<PaymentsClient>>();
    expectTypeOf(spy.refund).toBeCallableWith('7');
    expectTypeOf(spy.refund('7')).toEqualTypeOf<string>();
    expectTypeOf(spy.charge.mockReturnValue).toBeCallableWith('stubbed');
    expectTypeOf(spy.refund.calledWith('7')).toBeObject();
  });

  it('keeps non-method members at their own type', () => {
    const spy = createSpyFromInstance(new PaymentsClient());

    expectTypeOf(spy.currency).toEqualTypeOf<string>();
    expectTypeOf(spy.fees).toEqualTypeOf<number>();
  });

  it('rejects arguments the real method rejects', () => {
    const spy = createSpyFromInstance(new PaymentsClient());

    // @ts-expect-error -- wrong argument type
    spy.refund(1);
    // @ts-expect-error -- too many arguments
    spy.refund('7', '8');
  });

  it('takes a plain object, not only a class instance', () => {
    const spy = createSpyFromInstance({ send: (body: string): number => body.length });

    expectTypeOf(spy.send).toBeCallableWith('body');
    expectTypeOf(spy.send('body')).toEqualTypeOf<number>();
  });

  it('takes the same configuration as the class factory, and only method keys in the name lists', () => {
    const spy = createSpyFromInstance(new PaymentsClient(), {
      onlyMethodsToSpyOn: ['refund'],
      gettersToSpyOn: ['fees'],
      returns: { refund: 'done' },
      strict: true,
    });

    expectTypeOf(spy.accessorSpies.getters.fees.mockReturnValue).toBeFunction();

    // @ts-expect-error -- `currency` is not a method
    createSpyFromInstance(new PaymentsClient(), { onlyMethodsToSpyOn: ['currency'] });
    // @ts-expect-error -- `refund` returns a string
    createSpyFromInstance(new PaymentsClient(), { returns: { refund: 1 } });
  });

  it('takes the array shorthand as method names', () => {
    expectTypeOf(createSpyFromInstance(new PaymentsClient(), ['refund'])).toEqualTypeOf<Spy<PaymentsClient>>();
  });

  it('takes passthrough, keeps the result a Spy<T>, and is the only factory that does', () => {
    const spy = createSpyFromInstance(new PaymentsClient(), { passthrough: 'unmatched', returns: { refund: 'done' } });

    expectTypeOf(spy).toEqualTypeOf<Spy<PaymentsClient>>();
    expectTypeOf<InstanceSpyConfiguration<PaymentsClient>['passthrough']>().toEqualTypeOf<boolean | 'unmatched' | undefined>();

    // @ts-expect-error -- a class factory builds the double, so there is no real method to pass through to
    createSpyFromClass(PaymentsClient, { passthrough: true });
  });

  it('is Disposable, so `using` restores the object at the end of the block', () => {
    expectTypeOf<ReturnType<typeof createSpyFromInstance<PaymentsClient>>>().toExtend<Disposable>();
  });
});

it('takes named getter passthrough without method passthrough', () => {
  const spy = createSpyFromInstance(new PaymentsClient(), { passthroughGetters: ['fees'] });

  expectTypeOf(spy.fees).toEqualTypeOf<number>();
  expectTypeOf(spy.accessorSpies.getters.fees()).toEqualTypeOf<number>();

  // @ts-expect-error -- `missing` is not a member
  createSpyFromInstance(new PaymentsClient(), { passthroughGetters: ['missing'] });
  // @ts-expect-error -- the real callable getter does not carry method-spy helpers
  createSpyFromInstance(new PaymentsClient(), { passthroughGetters: ['feeCalculator'] });
  // @ts-expect-error -- the real observable getter does not carry observable-spy helpers
  createSpyFromInstance(new PaymentsClient(), { passthroughGetters: ['feeUpdates'] });
  // @ts-expect-error -- a class double has no real instance to read from
  createSpyFromClass(PaymentsClient, { passthroughGetters: ['fees'] });
});

it('requires named passthrough getters to appear in a pinned accessor bag', () => {
  const target = new PaymentsClient();
  const spy = createSpyFromInstance<PaymentsClient, { gettersToSpyOn: ['fees'] }>(target, { passthroughGetters: ['fees'] });

  expectTypeOf<keyof typeof spy.accessorSpies.getters>().toEqualTypeOf<'fees'>();
  expectTypeOf(spy.accessorSpies.getters.fees()).toEqualTypeOf<number>();
  expectTypeOf(spy.accessorSpies.setters.fees).toEqualTypeOf<Spy<PaymentsClient>['accessorSpies']['setters']['fees'] | undefined>();

  // @ts-expect-error -- `fees` would not appear in this explicitly narrowed bag
  createSpyFromInstance<PaymentsClient, { gettersToSpyOn: [] }>(target, { passthroughGetters: ['fees'] });
});

it('keeps setter mocks optional when an instance config may select passthrough getters', () => {
  const config: GetterPassthroughConfiguration<PaymentsClient> = { passthroughGetters: ['fees'] };
  const spy = createSpyFromInstance(new PaymentsClient(), config);

  expectTypeOf(spy.accessorSpies.setters.fees).extract<undefined>().toEqualTypeOf<undefined>();
});

it('keeps the previous accessor bag type without a named passthrough option', () => {
  type Options = { gettersToSpyOn: ['fees'] };
  const config: InstanceSpyConfiguration<PaymentsClient> = { settersToSpyOn: ['fees'] };
  const spy = createSpyFromInstance<PaymentsClient, Options>(new PaymentsClient(), config);

  expectTypeOf(spy).toEqualTypeOf<Spy<PaymentsClient, Options>>();
  expectTypeOf(spy.accessorSpies.setters.fees.mockClear).toBeFunction();
});

it('preserves discriminated union members when opting in', () => {
  type Client = { kind: 'local'; fees: number; save(): void } | { kind: 'remote'; fees: number; load(): string };

  function check(client: Client): void {
    const spy = createSpyFromInstance(client, { passthroughGetters: ['fees'] });

    if (spy.kind === 'remote') {
      expectTypeOf(spy.load()).toEqualTypeOf<string>();
    } else {
      expectTypeOf(spy.save()).toEqualTypeOf<void>();
    }
  }

  expectTypeOf(check).parameter(0).toEqualTypeOf<Client>();
});

describe('restoreSpiedInstance', () => {
  it('takes any object and returns nothing', () => {
    expectTypeOf(restoreSpiedInstance).toBeCallableWith(new PaymentsClient());
    expectTypeOf(restoreSpiedInstance(new PaymentsClient())).toEqualTypeOf<void>();
  });
});
