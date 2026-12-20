/**
 * `passthrough: true` is a third answer to "what does an unconfigured call do", next to `undefined`
 * and strict mode's refusal, so most of what is pinned here is precedence: which answer wins when
 * more than one is in play, and that the two that contradict each other on one call are refused.
 */
import { type Observable, of } from 'rxjs';
import { afterAll, afterEach, assert, beforeAll, describe, expect, it, vi } from 'vitest';

import { createSpyFromInstance, restoreSpiedInstance } from './create-spy-from-instance';
import { enableJasmineCompat } from './enable-jasmine';
import { setDefaultStrictMode, takeStrictViolations } from './function-spy';
import { resetJasmineSupport } from './jasmine-support';
import type { JasmineMethodSpy } from './jasmine-types';
import { getMockAdapter, registerMockAdapter } from './mock-adapter';
import { assertNamedGetterPassthrough } from './mock-adapter-contract';
import { countMockedProps, mockAccessorsProp, restoreMockedProps } from './prop-mock';
import { clearAutoSpy, resetAutoSpy } from './reset-auto-spy';
import { clearAutoSpyDefaults, registerAutoSpyDefaults } from './spy-defaults';
import { setSpyEngine } from './spy-engine';
import type { GetterPassthroughConfiguration, InstanceSpyConfiguration, OnlyMethodKeysOf } from './types';
import { vitestMockAdapter } from './vitest-adapter';

beforeAll(() => {
  registerMockAdapter(vitestMockAdapter);
});

class BaseStore {
  describe(): string {
    return `store of ${this.name()}`;
  }

  name(): string {
    return 'base';
  }
}

class CartStore extends BaseStore {
  items: string[] = [];

  label = (prefix: string): string => `${prefix}:${this.items.length}`;

  add(item: string): number {
    this.items.push(item);

    return this.count();
  }

  count(): number {
    return this.items.length;
  }

  load(id: number): Promise<string> {
    return Promise.resolve(`real-${id}`);
  }

  fail(): never {
    throw new Error('real failure');
  }

  get total(): number {
    return this.items.length * 10;
  }

  ngOnDestroy(): void {
    this.items = [];
  }
}

/** Declares a method no instance carries, so passthrough has nothing real to run for it. */
class PhantomStore extends CartStore {
  declare extra: () => string;
}

const spied: object[] = [];

function spyOn<T extends object>(
  instance: T,
  config?: GetterPassthroughConfiguration<T> | OnlyMethodKeysOf<T>[],
): ReturnType<typeof createSpyFromInstance<T>> {
  spied.push(instance);

  return createSpyFromInstance(instance, config);
}

afterEach(() => {
  spied.splice(0).forEach(restoreSpiedInstance);
  setDefaultStrictMode(undefined);
  clearAutoSpyDefaults();
  takeStrictViolations();
});

describe('createSpyFromInstance — passthrough', () => {
  it('delegates only unmatched calls to the original instance', () => {
    const cart = spyOn(new CartStore(), { passthrough: 'unmatched' });
    cart.add.calledWith('pear').mockReturnValue(99);
    const add = cart.add;

    expect(add('pear')).toBe(99);
    expect(add('apple')).toBe(1);
    expect(cart.count()).toBe(1);
    cart.add.mustBeCalledWith('peach').mockReturnValue(2);
    expect(() => add('plum')).toThrow();
    expect(cart.count()).toBe(1);
  });

  it('prefers an explicit undefined default to the original on a miss', () => {
    const store = { read: (_id: number): string | undefined => 'original' };
    const spy = spyOn(store, { passthrough: 'unmatched', returnsUndefined: ['read'] });
    spy.read.calledWith(1).mockReturnValue('one');

    expect(spy.read(1)).toBe('one');
    expect(spy.read(2)).toBeUndefined();
  });

  it('runs the real method for every unconfigured member and records the call', async () => {
    const cart = spyOn(new CartStore(), { passthrough: true });

    expect(cart.add('apple')).toBe(1);
    expect(cart.items).toEqual(['apple']);
    expect(cart.label('n')).toBe('n:1');
    expect(cart.describe()).toBe('store of base');
    await expect(cart.load(7)).resolves.toBe('real-7');

    expect(cart.add).toHaveBeenCalledWith('apple');
    expect(cart.label).toHaveBeenCalledWith('n');
    expect(cart.load.mock.results[0]?.type).toBe('return');
  });

  it('runs the real method with the instance as this, so its internal calls are recorded too', () => {
    const cart = spyOn(new CartStore(), { passthrough: true });
    const { add } = cart;

    expect(add('detached')).toBe(1);
    expect(cart.count).toHaveBeenCalledTimes(1);
    expect(cart.describe()).toBe('store of base');
    expect(cart.name).toHaveBeenCalledTimes(1);
  });

  it('lets the real method throw, and records the throw', () => {
    const cart = spyOn(new CartStore(), { passthrough: true });

    expect(() => cart.fail()).toThrow('real failure');
    expect(cart.fail.mock.results[0]?.type).toBe('throw');
  });

  it('hands a configured method over entirely, whichever helper configured it', async () => {
    const cart = spyOn(new CartStore(), { passthrough: true, returns: { count: 42 } });

    cart.load.resolveWith('fake');
    cart.name.mockReturnValue('fake-name');
    cart.add.calledWith('pear').mockReturnValue(99);

    expect(cart.count()).toBe(42);
    await expect(cart.load(1)).resolves.toBe('fake');
    expect(cart.describe()).toBe('store of fake-name');
    expect(cart.add('pear')).toBe(99);
    // A calledWith chain configures the method, not one argument list: the rest answers undefined.
    expect(cart.add('plum')).toBeUndefined();
    expect(cart.items).toEqual([]);
  });

  it('hands the real method back on resetAutoSpy, and keeps it through clearAutoSpy', () => {
    const cart = spyOn(new CartStore(), { passthrough: true });

    cart.count.mockReturnValue(5);
    cart.add('a');
    clearAutoSpy(cart);

    expect(cart.count()).toBe(5);
    expect(cart.add).not.toHaveBeenCalled();

    resetAutoSpy(cart);

    expect(cart.count()).toBe(1);
    expect(cart.add('b')).toBe(2);
  });

  it('puts the real methods back on restoreSpiedInstance', () => {
    const store = new CartStore();
    const original = store.label;

    spyOn(store, { passthrough: true });
    restoreSpiedInstance(store);

    expect(store.label).toBe(original);
    expect(Object.prototype.hasOwnProperty.call(store, 'add')).toBe(false);
  });

  it('leaves Angular lifecycle hooks real and unspied, so the framework teardown still runs', () => {
    const cart = spyOn(new CartStore(), { passthrough: true });

    cart.add('a');
    cart.ngOnDestroy();

    expect(cart.items).toEqual([]);
    expect(Object.prototype.hasOwnProperty.call(cart, 'ngOnDestroy')).toBe(false);
  });

  it('leaves a discovered callable with an API of its own real, and spies it only when named', () => {
    let value = 0;
    const counter = Object.assign(() => value, {
      set: (next: number): void => {
        value = next;
      },
    });
    const discovered = spyOn({ counter, bump: (): number => (counter.set(counter() + 1), counter()) }, { passthrough: true });

    expect(discovered.bump()).toBe(1);
    expect(discovered.counter).toBe(counter);

    const named = spyOn({ counter }, { passthrough: true, methodsToSpyOn: ['counter'] });

    expect(named.counter()).toBe(1);
    expect(named.counter).toHaveBeenCalledTimes(1);
  });

  it('leaves a discovered class real, and makes a named one a plain double, having no way to construct it', () => {
    class Worker {
      readonly kind = 'real';
    }

    const discovered = spyOn({ Worker }, { passthrough: true });

    expect(new discovered.Worker().kind).toBe('real');

    // A constructor typed as callable, as a legacy factory declaration is: its prototype is locked like a class's.
    const legacyFactory = Object.defineProperty((): string => 'real', 'prototype', { value: {}, writable: false });
    const named = spyOn({ legacyFactory }, { passthrough: true, methodsToSpyOn: ['legacyFactory'] });

    expect(named.legacyFactory()).toBeUndefined();
  });

  it('spies a copy of a module namespace, the form a module mock factory hands back', async () => {
    const real = await import('./plain-record');
    const mocked = spyOn({ ...real }, { passthrough: true });

    expect(mocked.isPlainRecord({})).toBe(true);
    expect(mocked.isPlainRecord).toHaveBeenCalledTimes(1);
  });

  it('keeps named accessors as plain doubles', () => {
    const cart = spyOn(new CartStore(), { passthrough: true, gettersToSpyOn: ['total'] });

    cart.add('a');

    expect(cart.total).toBeUndefined();

    cart.accessorSpies.getters.total.mockReturnValue(3);

    expect(cart.total).toBe(3);
  });

  it('answers undefined from a named member the object does not carry, having no real method to run', () => {
    const cart = spyOn(new PhantomStore(), { passthrough: true, methodsToSpyOn: ['extra'] });

    expect(cart.extra()).toBeUndefined();
  });

  it('is off for the array form and for passthrough: false', () => {
    expect(spyOn(new CartStore(), ['label']).count()).toBeUndefined();
    expect(spyOn(new CartStore(), { passthrough: false }).count()).toBeUndefined();
  });
});

class Counter {
  #value = 5;

  get value(): number {
    return this.#value;
  }

  set value(next: number) {
    this.#value = next;
  }

  get doubled(): number {
    return this.#value * 2;
  }

  read(): number {
    return this.#value;
  }
}

describe('createSpyFromInstance — named getter passthrough', () => {
  it('preserves an adapter already registered when checking the runner contract', () => {
    assertNamedGetterPassthrough({ ...vitestMockAdapter });

    expect(getMockAdapter()).toBe(vitestMockAdapter);
  });

  it('records reads without calling the getter during setup and forwards the read receiver', () => {
    const get = vi.fn(function (this: { label: string }): string {
      return this.label;
    });
    const target = {
      label: 'target',
      get value(): string {
        return get.call(this);
      },
    };
    const original = Object.getOwnPropertyDescriptor(target, 'value');
    const spy = spyOn(target, { passthroughGetters: ['value'] });
    const getter = spy.accessorSpies.getters.value;

    expect(get).not.toHaveBeenCalled();
    expect(spy.value).toBe('target');
    const name = 'value' satisfies keyof typeof target;
    expect(Reflect.get(spy, name, { label: 'other' })).toBe('other');
    expect(getter).toHaveBeenCalledTimes(2);
    expect(get).toHaveBeenCalledTimes(2);

    restoreSpiedInstance(spy);

    expect(Object.getOwnPropertyDescriptor(target, 'value')).toEqual(original);
    expect(target.value).toBe('target');
    expect(getter).toHaveBeenCalledTimes(2);
  });

  it('clears calls, preserves stubs until reset, and restores the inherited descriptor', () => {
    const target = new Counter();
    const spy = spyOn(target, { passthroughGetters: ['value', 'value'] });
    const getter = spy.accessorSpies.getters.value;

    expect(spy.value).toBe(5);
    expect(spy.read()).toBeUndefined();
    expect(spy.doubled).toBe(10);
    expect(Object.keys(spy.accessorSpies.getters)).toEqual(['value']);
    expect(Object.keys(spy.accessorSpies.setters)).toEqual([]);
    expect(Object.getOwnPropertyDescriptor(spy, 'value')?.set).toBe(Object.getOwnPropertyDescriptor(Counter.prototype, 'value')?.set);

    getter.mockReturnValue(99);
    clearAutoSpy(spy);

    expect(getter).not.toHaveBeenCalled();
    expect(spy.value).toBe(99);
    spy.value = 7;

    resetAutoSpy(spy);

    expect(getter).not.toHaveBeenCalled();
    expect(spy.value).toBe(7);
    expect(getter).toHaveBeenCalledOnce();

    restoreSpiedInstance(spy);

    expect(Object.hasOwn(target, 'value')).toBe(false);
    expect(target.value).toBe(7);
  });

  it('records an own __proto__ getter without reading it at setup', () => {
    const get = vi.fn(() => 5);
    const target = {
      get __proto__(): number {
        return get();
      },
    };
    const spy = spyOn(target, { passthroughGetters: ['__proto__'] });
    const getter = spy.accessorSpies.getters.__proto__;

    expect(get).not.toHaveBeenCalled();
    expect(Object.getOwnPropertyDescriptor(spy.accessorSpies.getters, '__proto__')).toEqual({
      value: getter,
      configurable: true,
      enumerable: true,
      writable: true,
    });
    expect(spy.__proto__).toBe(5);
    expect(getter).toHaveBeenCalledOnce();
    getter.mockReturnValue(9);
    expect(spy.__proto__).toBe(9);

    resetAutoSpy(spy);

    expect(getter).not.toHaveBeenCalled();
    expect(spy.__proto__).toBe(5);
    expect(getter).toHaveBeenCalledOnce();
  });

  it('handles an explicit __proto__ setter as an own mock', () => {
    const set = vi.fn();
    const target = {
      get __proto__(): number {
        return 5;
      },
      set __proto__(value: number) {
        set(value);
      },
    };
    const spy = spyOn(target, { passthroughGetters: ['__proto__'], settersToSpyOn: ['__proto__'] });
    const setter = spy.accessorSpies.setters.__proto__;
    assert.isDefined(setter);

    spy.__proto__ = 9;

    expect(Object.getOwnPropertyDescriptor(spy.accessorSpies.setters, '__proto__')).toEqual({
      value: setter,
      configurable: true,
      enumerable: true,
      writable: true,
    });
    expect(setter).toHaveBeenCalledWith(9);
    expect(set).not.toHaveBeenCalled();
    expect(spy.__proto__).toBe(5);

    resetAutoSpy(spy);

    expect(setter).not.toHaveBeenCalled();

    spy.__proto__ = 11;

    expect(setter).toHaveBeenCalledWith(11);
    expect(set).not.toHaveBeenCalled();
  });

  it('keeps a pre-existing getter mock independent with the runner engine', () => {
    const target = new Counter();
    const original = vi.fn(() => 20);
    Object.defineProperty(target, 'value', { get: original, configurable: true });
    const restoreEngine = setSpyEngine('runner');

    try {
      const spy = spyOn(target, { passthroughGetters: ['value'] });
      const getter = spy.accessorSpies.getters.value;

      expect(getter).not.toBe(original);
      expect(spy.value).toBe(20);
      expect(original).toHaveBeenLastCalledWith();
      getter.mockReturnValue(30);
      expect(spy.value).toBe(30);

      resetAutoSpy(spy);

      expect(getter).not.toHaveBeenCalled();
      expect(spy.value).toBe(20);
      expect(original).toHaveBeenCalledTimes(2);
    } finally {
      restoreEngine();
    }
  });

  it('keeps an unpaired getter read-only', () => {
    const spy = spyOn(new Counter(), { passthroughGetters: ['doubled'] });

    expect(spy.doubled).toBe(10);
    expect(() => Object.assign(spy, { doubled: 40 })).toThrow(TypeError);
  });

  it.each([{ gettersToSpyOn: ['value'] }, { autoSpyAccessors: true }] satisfies InstanceSpyConfiguration<Counter>[])(
    'prefers the named getter and leaves a setter selected only implicitly real (%j)',
    (config) => {
      const spy = spyOn(new Counter(), { ...config, passthroughGetters: ['value'] });

      spy.value = 12;

      expect(spy.value).toBe(12);
      expect(spy.accessorSpies.getters.value).toHaveBeenCalledOnce();
      expect(Object.hasOwn(spy.accessorSpies.setters, 'value')).toBe(false);
    },
  );

  it('keeps explicit setter spies and unrelated ordinary accessors as no-op doubles', () => {
    const spy = spyOn(new Counter(), {
      passthrough: true,
      passthroughGetters: ['value'],
      gettersToSpyOn: ['doubled'],
      settersToSpyOn: ['value'],
    });

    spy.value = 9;

    expect(spy.accessorSpies.setters.value).toHaveBeenCalledWith(9);
    expect(spy.value).toBe(5);
    expect(spy.accessorSpies.getters.value).toHaveBeenCalledOnce();
    expect(spy.read()).toBe(5);
    expect(spy.doubled).toBeUndefined();
    expect(spy.accessorSpies.getters.doubled).toHaveBeenCalledOnce();
  });

  it.each(['accessorSpies', 'constructor', 'addEventListener'] as const)('rejects reserved %s without reading or patching it', (name) => {
    const get = vi.fn(() => 5);
    const target: Record<string, unknown> = {
      get value(): number {
        return 2;
      },
      read(): number {
        return 1;
      },
    };
    Object.defineProperty(target, name, { get, configurable: true });
    const before = Object.getOwnPropertyDescriptors(target);
    const patches = countMockedProps();

    expect(() => spyOn(target, { passthroughGetters: ['value', name] })).toThrow(
      `passthroughGetters cannot name reserved member '${name}'`,
    );
    expect(get).not.toHaveBeenCalled();
    expect(Object.getOwnPropertyDescriptors(target)).toEqual(before);
    expect(countMockedProps()).toBe(patches);
  });

  it.each(['targeted restore', 'journal sweep'] as const)('rejects re-layering until %s removes the active marker', (mode) => {
    const target = new Counter();
    const before = Object.getOwnPropertyDescriptors(target);
    const spy = spyOn(target, { passthroughGetters: ['value'] });
    const getter = spy.accessorSpies.getters.value;
    const patched = Object.getOwnPropertyDescriptors(target);
    const patches = countMockedProps();

    expect(() => spyOn(target)).toThrow(/active passthrough getter spies.*restoreSpiedInstance/);
    expect(() => spyOn(target, { passthroughGetters: ['doubled'] })).toThrow(/active passthrough getter spies/);
    expect(Object.getOwnPropertySymbols(target).some((name) => Object.getOwnPropertyDescriptor(target, name)?.value === true)).toBe(true);
    expect(Object.getOwnPropertyDescriptors(target)).toEqual(patched);
    expect(countMockedProps()).toBe(patches);

    getter.mockReturnValue(19);
    resetAutoSpy(spy);
    expect(spy.value).toBe(5);

    if (mode === 'targeted restore') {
      restoreSpiedInstance(target);
    } else {
      restoreMockedProps();
    }

    expect(Object.getOwnPropertyDescriptors(target)).toEqual(before);
    expect(spyOn(target, { passthroughGetters: ['value'] }).value).toBe(5);
  });

  it('spies the effective journaled getter and restores prior layers newest first', () => {
    const original = vi.fn(() => 1);
    const get = vi.fn(() => 2);
    const target = {
      get value(): number {
        return original();
      },
    };
    const realDescriptor = Object.getOwnPropertyDescriptor(target, 'value');
    const restoreOverlay = mockAccessorsProp(target, 'value', { get });
    const overlayDescriptor = Object.getOwnPropertyDescriptor(target, 'value');

    try {
      const spy = spyOn(target, { passthroughGetters: ['value'] });
      const getter = spy.accessorSpies.getters.value;

      expect(get).not.toHaveBeenCalled();
      expect(spy.value).toBe(2);
      expect(get).toHaveBeenCalledOnce();
      expect(original).not.toHaveBeenCalled();
      expect(getter).toHaveBeenCalledOnce();
      getter.mockReturnValue(3);

      resetAutoSpy(spy);

      expect(spy.value).toBe(2);
      expect(get).toHaveBeenCalledTimes(2);

      restoreSpiedInstance(target);
      expect(Object.getOwnPropertyDescriptor(target, 'value')).toEqual(overlayDescriptor);
      expect(target.value).toBe(2);
      expect(get).toHaveBeenCalledTimes(3);
    } finally {
      restoreSpiedInstance(target);
      restoreOverlay();
    }

    expect(Object.getOwnPropertyDescriptor(target, 'value')).toEqual(realDescriptor);
    expect(target.value).toBe(1);
    expect(original).toHaveBeenCalledOnce();
  });

  it('rejects re-layering a retained instance after the factory module reloads', async () => {
    const target = new Counter();
    const spy = spyOn(target, { passthroughGetters: ['value'] });
    const getter = spy.accessorSpies.getters.value;
    getter.mockReturnValue(19);

    vi.resetModules();
    const reloaded = await import('./create-spy-from-instance');

    expect(reloaded.createSpyFromInstance).not.toBe(createSpyFromInstance);
    expect(() => reloaded.createSpyFromInstance(target)).toThrow(/active passthrough getter spies/);
    resetAutoSpy(spy);
    expect(spy.value).toBe(5);
  });

  it('rejects selecting an existing library getter spy', () => {
    const target = new Counter();
    const spy = spyOn(target, { gettersToSpyOn: ['value'] });
    const getter = spy.accessorSpies.getters.value;
    getter.mockReturnValue(30);
    const before = Object.getOwnPropertyDescriptors(target);
    const patches = countMockedProps();

    expect(() => spyOn(target, { passthroughGetters: ['doubled', 'value'] })).toThrow(
      /getter already spied by this library.*restoreSpiedInstance/,
    );
    expect(Object.getOwnPropertyDescriptors(target)).toEqual(before);
    expect(countMockedProps()).toBe(patches);
    expect(getter).not.toHaveBeenCalled();
    expect(spy.value).toBe(30);

    restoreSpiedInstance(target);

    expect(spyOn(target, { passthroughGetters: ['value'] }).value).toBe(5);
  });

  it.each(['the call', 'class defaults'] as const)('rejects observable overlap from %s before patching', (source) => {
    const get = vi.fn(() => of(1));
    class Feed {
      get updates(): Observable<number> {
        return get();
      }

      read(): number {
        return 1;
      }
    }

    const target = new Feed();
    const before = Object.getOwnPropertyDescriptors(target);
    const patches = countMockedProps();
    const call = (): object => {
      if (source === 'class defaults') {
        registerAutoSpyDefaults(Feed, { observablePropsToSpyOn: ['updates'] });
        const widened: { updates: unknown } = target;

        return spyOn(widened, { passthroughGetters: ['updates'] });
      }

      // @ts-expect-error -- JavaScript callers can pass both options for an observable getter.
      return spyOn(target, { observablePropsToSpyOn: ['updates'], passthroughGetters: ['updates'] });
    };

    expect(call).toThrow(/'updates' is in both passthroughGetters and observablePropsToSpyOn/);
    expect(get).not.toHaveBeenCalled();
    expect(Object.getOwnPropertyDescriptors(target)).toEqual(before);
    expect(countMockedProps()).toBe(patches);
  });

  it.each([true, false])('rejects an override of a selected getter before patching (enumerable: %s)', (enumerable) => {
    const target = new Counter();
    const before = Object.getOwnPropertyDescriptors(target);
    const overrides = Object.defineProperty({ value: 0 }, 'value', { enumerable });

    expect(() => spyOn(target, { passthroughGetters: ['value'], overrides })).toThrow(
      /'value' is in both passthroughGetters and overrides/,
    );
    expect(Object.getOwnPropertyDescriptors(target)).toEqual(before);
  });

  it('keeps a selected getter alongside unrelated string and symbol overrides', () => {
    const key = Symbol('fee');
    const target = Object.assign(new Counter(), { label: 'original', [key]: 1 });
    const spy = spyOn(target, { passthroughGetters: ['value'], overrides: { label: 'changed', [key]: 2 } });

    expect(spy.value).toBe(5);
    expect(spy.accessorSpies.getters.value).toHaveBeenCalledOnce();
    expect(spy.label).toBe('changed');
    expect(spy[key]).toBe(2);
  });

  it.each(['missing', 'value', 'read', 'writeOnly'] as const)('rejects %s before patching any member', (name) => {
    const target = new Counter();
    const widened: { doubled: number; value: number; read: unknown; missing?: number; writeOnly?: number } = target;
    Object.defineProperties(target, {
      value: { value: 8, configurable: true },
      writeOnly: { set: vi.fn(), configurable: true },
    });
    const before = Object.getOwnPropertyDescriptors(target);
    const patches = countMockedProps();

    expect(() => spyOn(widened, { passthroughGetters: ['doubled', name] })).toThrow(
      `passthroughGetters names '${name}', which has no getter`,
    );
    expect(Object.getOwnPropertyDescriptors(target)).toEqual(before);
    expect(target.read()).toBe(5);
    expect(countMockedProps()).toBe(patches);
  });
});

describe('createSpyFromInstance — passthrough against strict mode', () => {
  it('refuses an explicit strict: true on the same call', () => {
    expect(() => spyOn(new CartStore(), { passthrough: true, strict: true })).toThrow(
      /createSpyFromInstance\(\w+\) was given 'passthrough: true' together with 'strict: true'[\s\S]*core\/strict-mode#passthrough/,
    );
  });

  it('refuses an explicit onUnstubbedCall on the same call', () => {
    expect(() => spyOn(new CartStore(), { passthrough: true, onUnstubbedCall: () => 'handled' })).toThrow(
      /createSpyFromInstance\(CartStore\) was given 'passthrough: true' together with 'onUnstubbedCall'.*Keep passthrough to run the real methods, or drop it to refuse unconfigured calls/,
    );
  });

  it('says "object" for an object no class built', () => {
    const bare: { load(): void } = Object.assign(Object.create(null) as object, { load: (): void => undefined });

    expect(() => spyOn(bare, { passthrough: true, strict: true })).toThrow("createSpyFromInstance(object) was given 'passthrough: true'");
  });

  it('accepts strict: false beside it, which says the same thing', () => {
    expect(spyOn(new CartStore(), { passthrough: true, strict: false }).count()).toBe(0);
  });

  it('wins over a suite-wide strict default for the members it can run', () => {
    setDefaultStrictMode({ strict: true, onUnstubbedCall: undefined });

    const cart = spyOn(new PhantomStore(), { passthrough: true, methodsToSpyOn: ['extra'] });

    expect(cart.count()).toBe(0);
    // Nothing real to run, so the suite-wide policy still decides this one.
    expect(() => cart.extra()).toThrow(/PhantomStore\.extra\(/);
  });

  it('wins over a suite-wide handler for the members it can run', () => {
    const handler = vi.fn(() => 'handled');

    setDefaultStrictMode({ strict: undefined, onUnstubbedCall: handler });

    expect(spyOn(new CartStore(), { passthrough: true }).count()).toBe(0);
    expect(handler).not.toHaveBeenCalled();
  });

  it('wins over a strict registration for the instance class', () => {
    registerAutoSpyDefaults(CartStore, { strict: true });

    expect(spyOn(new CartStore(), { passthrough: true }).count()).toBe(0);
    expect(() => spyOn(new CartStore()).count()).toThrow(/CartStore\.count\(/);
  });
});

describe('createSpyFromInstance — passthrough with the jasmine namespaces', () => {
  beforeAll(() => {
    enableJasmineCompat();
  });

  afterAll(() => {
    resetJasmineSupport();
  });

  it('goes back to the real method on and.callThrough()', () => {
    const cart = spyOn(new CartStore(), { passthrough: true });
    const count = cart.count as unknown as JasmineMethodSpy<() => number>;

    // eslint-disable-next-line vitest-auto-spy/prefer-native-spy-api -- this block tests passthrough under the jasmine compatibility layer
    count.and.returnValue(7);

    expect(cart.count()).toBe(7);

    count.and.callThrough();

    expect(cart.count()).toBe(0);
  });
});
