import { describe, expectTypeOf, it } from 'vitest';

import { type ConstructorSpy, type Spy, type SpyClassOptions, createSpyClass } from '../auto-spy';

class BaseSdk {
  static create(): string {
    return 'real';
  }
}

class Sdk extends BaseSdk {
  static readonly VERSION = '2.1.0';
  static readonly Session = class {
    constructor(readonly token: string) {}

    close(): boolean {
      return true;
    }
  };

  static instances = ['real'];

  static readonly #secret = 'hidden';

  constructor(readonly key?: string) {
    super();
  }

  static isSupported(): boolean {
    return Sdk.#secret.length > 0;
  }

  send(payload: string): string {
    return payload;
  }
}

abstract class Shape {
  static readonly unit: string = 'px';

  abstract area(): number;
}

class Box<Value> {
  value?: Value;

  static of(): number {
    return 1;
  }
}

describe('createSpyClass with { statics: true }', () => {
  it('types each static: functions as spies, data as declared, inherited ones included', () => {
    const SdkSpy = createSpyClass(Sdk, { methodsToSpyOn: ['send'] }, { statics: true });

    SdkSpy.isSupported.mockReturnValue(false);
    SdkSpy.create.mockReturnValue('stubbed');

    expectTypeOf(SdkSpy.isSupported()).toEqualTypeOf<boolean>();
    expectTypeOf<(typeof SdkSpy)['VERSION']>().toEqualTypeOf<(typeof Sdk)['VERSION']>();
    expectTypeOf(new SdkSpy('key')).toEqualTypeOf<Spy<Sdk>>();
    expectTypeOf(SdkSpy).toExtend<ConstructorSpy<Sdk>>();
  });

  it('keeps calls and instances its own and leaves private statics out', () => {
    const SdkSpy = createSpyClass(Sdk, undefined, { statics: true });

    expectTypeOf(SdkSpy.instances).toEqualTypeOf<Spy<Sdk>[]>();
    expectTypeOf(SdkSpy.calls).toEqualTypeOf<unknown[][]>();
    // @ts-expect-error — a private static is not part of the surface
    void SdkSpy.secret;
  });

  it('types a nested class as a spy that answers new', () => {
    const SdkSpy = createSpyClass(Sdk, undefined, { statics: true });

    SdkSpy.Session.mockClear();

    expectTypeOf(new SdkSpy.Session('token').close()).toEqualTypeOf<boolean>();
    // @ts-expect-error — the nested class still checks its arguments
    void new SdkSpy.Session(1);
  });

  it('accepts abstract and generic classes', () => {
    const ShapeSpy = createSpyClass(Shape, undefined, { statics: true });
    const BoxSpy = createSpyClass(Box, undefined, { statics: true });

    BoxSpy.of.mockReturnValue(2);

    expectTypeOf(ShapeSpy.unit).toEqualTypeOf<string>();
    expectTypeOf(BoxSpy.instances).toEqualTypeOf<Spy<Box<unknown>>[]>();
  });

  it('still checks the configuration against the instance', () => {
    // @ts-expect-error — not a method of Sdk
    createSpyClass(Sdk, { methodsToSpyOn: ['missing'] }, { statics: true });
  });
});

describe('createSpyClass without statics: true', () => {
  it('types the constructor side only, as before', () => {
    const options: SpyClassOptions = { statics: true };
    const SdkSpy = createSpyClass(Sdk);
    const FromOptions = createSpyClass(Sdk, undefined, options);
    const Off = createSpyClass(Sdk, undefined, { statics: false });

    expectTypeOf(SdkSpy).toEqualTypeOf<ConstructorSpy<Sdk>>();
    expectTypeOf(FromOptions).toEqualTypeOf<ConstructorSpy<Sdk>>();
    expectTypeOf(Off).toEqualTypeOf<ConstructorSpy<Sdk>>();
    // @ts-expect-error — statics are only typed when they are carried
    void SdkSpy.isSupported;
  });
});
