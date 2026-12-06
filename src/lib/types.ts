/**
 * Public type surface (mirrors `@hirez_io/auto-spies-core`).
 *
 * These types describe the *shape* of an auto-spy: which helpers get attached
 * to a method spy based on its return type, how accessor spies are exposed, and
 * what the configuration object accepts.
 */
import type { Mock, MockInstance } from './mock-types';

// ---------------------------------------------------------------------------
// The rxjs seam
// ---------------------------------------------------------------------------

/**
 * Structural stand-in for an rxjs `Observable`, and the reason this file names no rxjs type.
 *
 * `import type { Observable } from 'rxjs'` in a shipped declaration is neither free nor erasable:
 * TypeScript resolves the module for the type-only form exactly as it does for the value form, so
 * the emitted `dist/types-*.d.ts` pulled **189 rxjs `.d.ts` files** into the program of every
 * React / Vue / Svelte / Node consumer — against this package's own 1 494 lines — and raised
 * `TS2307` for anyone without the optional peer and `skipLibCheck: false`. Both halves were
 * measured against `import type` and it changes neither. Only removing the reference does.
 *
 * **`forEach` carries the element type, not `subscribe`.** TypeScript infers a type argument from
 * an overloaded source method by pairing the *trailing* signature, and rxjs 7's last `subscribe`
 * overload is the deprecated positional `subscribe(next?, error?, complete?)`; inferring `T`
 * through it yields `unknown` — the same trap {@link https://rxjs.dev/deprecations/subscribe-arguments | rxjs's own deprecation}
 * set for `expectEmission`, which is why `CallbackSubscribable` exists in `expect-emission.ts`.
 * `forEach` also keeps the match *tight*, which matters now that the check is structural rather
 * than nominal: `Array.prototype.forEach` returns `void` rather than `Promise<void>`, and
 * Angular's `OutputEmitterRef` and `Signal` have no `forEach` at all, so none of them starts
 * counting as an observable. What now matches that did not before is a second copy of rxjs in the
 * tree — `Subject` is nominal (`private currentObservers`), so a duplicated `Observable<T>` used
 * to fall through to the plain-spy branch with no hint of why.
 */
export interface ObservableLike<T> {
  subscribe(...args: never[]): { unsubscribe(): void };
  forEach(next: (value: T) => void, ...rest: never[]): Promise<void>;
}

/**
 * Structural stand-in for an rxjs `Subject` — what {@link SubjectOf} resolves to when the
 * observable layer's types are not in the program.
 */
export interface SubjectLike<T> extends ObservableLike<T> {
  next(value: T): void;
  error(err: unknown): void;
  complete(): void;
  unsubscribe(): void;
  asObservable(): ObservableLike<T>;
  readonly closed: boolean;
}

/**
 * The augmentation seam `vitest-auto-spy/rxjs` fills in, and the whole reason `returnSubject()`
 * still hands back a real rxjs `Subject` to the suites that have one.
 *
 * Empty here on purpose. `import 'vitest-auto-spy/rxjs'` — the same one import that makes the
 * observable helpers *exist* at runtime — merges `subject: Subject<T>` into this interface, and
 * every {@link SubjectOf} in the program resolves to rxjs's own type from that point on. A
 * consumer that never registers the observable layer never names rxjs, so nothing loads it.
 *
 * The consequence worth knowing: the type follows the *import*, not the installed package. A suite
 * whose only `import 'vitest-auto-spy/rxjs'` sits in a setup file outside its `tsconfig` program
 * gets {@link SubjectLike} back, which is honest — those helpers are not registered there either —
 * but reads as a puzzle. Put the import where the compiler sees it.
 */
export interface AutoSpyRxjsTypes<T> {
  /**
   * Phantom. Never present, never read, and not a key to augment.
   *
   * A registry interface has no members of its own — that is what makes it a registry — but one
   * that never mentions its own type parameter fails `noUnusedParameters`, and the parameter
   * cannot be renamed to `_T` to silence it: interface merging requires every declaration to
   * spell the parameter the same way, so an augmentation written `<T>` against a `<_T>`
   * declaration fails with `TS2428: All declarations of 'AutoSpyRxjsTypes' must have identical
   * type parameters` — a message that explains none of this.
   */
  readonly '~element'?: T;
}

/** rxjs's `Subject<T>` where {@link AutoSpyRxjsTypes} is augmented, {@link SubjectLike} otherwise. */
export type SubjectOf<T> = AutoSpyRxjsTypes<T> extends { subject: infer S } ? S : SubjectLike<T>;

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

/** Any callable. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- `Func` is the generic constraint for every spied method; `any[]`/`any` are required so `Parameters`/`ReturnType` inference (used throughout the spy types) accepts arbitrary method signatures.
export type Func = (...args: any[]) => any;

/**
 * A class this library can read: its prototype, its name, its statics.
 *
 * The construct signature is **abstract**, and that is the point of the type rather than a detail.
 * Nothing here ever calls `new` on what it is handed — `createSpyFromClass` walks the prototype
 * chain, `createSpyClass` builds a constructor of its own — so demanding a *concrete* one bought no
 * safety while rejecting the most common Angular DI-token shape there is:
 *
 * ```ts
 * abstract class LocalStorage extends AbstractStorage {}
 * // { provide: LocalStorage, useClass: BrowserLocalStorage } in production
 * provideAutoSpy(LocalStorage) // used to be `Argument of type 'typeof LocalStorage' is not assignable…`
 * ```
 *
 * A concrete constructor is assignable to an abstract one, so this only widens what is accepted —
 * no existing call changes meaning. What an abstract class cannot give is *methods*: they are
 * declared and never emitted, so its prototype is empty. That half is handled at runtime, by
 * {@link ClassType}'s only consumer that cares — see the empty-prototype fallback in
 * `createSpyFromClass`.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a class may be invoked with arbitrary constructor args; the `any` models that open shape for `createSpyFromClass`.
export type ClassType<T> = abstract new (...args: any[]) => T;

// ---------------------------------------------------------------------------
// Key filters — pick keys of `T` whose value matches a given type
// ---------------------------------------------------------------------------

// Tuples: a bare conditional on a member that failed to resolve answers `any` for the whole union.
// `NonNullable`: `x?: F`, `x: F | undefined` and `onclick: F | null` count; a bare `null` member does not.
type StringKeysForPresentType<ObjectType, PropType> = Extract<
  {
    [Key in keyof ObjectType]-?: [NonNullable<ObjectType[Key]>] extends [never]
      ? never
      : [NonNullable<ObjectType[Key]>] extends [PropType]
        ? Key
        : never;
  }[keyof ObjectType],
  string
>;

/** Keys of `T` that are methods — optional and nullable ones included. */
export type OnlyMethodKeysOf<T> = StringKeysForPresentType<T, Func>;

/** Keys of `T` that are `Observable` properties — optional and nullable ones included. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- `ObservableLike<any>` matches an observable property of *any* element type; `ObservableLike<unknown>` would not structurally match e.g. `Observable<number>` here.
export type OnlyObservablePropsOf<T> = StringKeysForPresentType<T, ObservableLike<any>>;

/** Keys of `T` that are *not* methods (plain props, getters, setters). */
export type OnlyPropsOf<ObjectType> = Extract<
  { [Key in keyof ObjectType]: ObjectType[Key] extends Func ? never : Key }[keyof ObjectType],
  string
>;

/**
 * Keys that may name an accessor — every string key of `T`, whatever its value type.
 *
 * Whether a member is a getter is a property of the *descriptor*, not of the value: a getter
 * returning a function is still a getter. Filtering by "not callable" (as {@link OnlyPropsOf} does)
 * therefore rejects exactly the case Angular's signal-based services are made of —
 * `get isCompactMode(): Signal<boolean>`, where `Signal<T>` is `(() => T) & { … }` and so *is* callable.
 * For a service whose readonly state is all signals, that leaves no nameable getter at all and the
 * element type collapses to `never`, reported as `Type 'string' is not assignable to type 'never'`
 * — a message with nothing in it about signals.
 *
 * Naming a member that has no accessor on the prototype is caught at runtime instead, with a
 * warning that says so, in the same place a mistyped `onlyMethodsToSpyOn` name is.
 */
export type AccessorKeysOf<ObjectType> = Extract<keyof ObjectType, string>;

// ---------------------------------------------------------------------------
// Value configs (sequences of emissions for observable/promise spies)
// ---------------------------------------------------------------------------

/** A single value to emit/resolve on a specific call. */
export type ValueConfigPerCall<T> = { value: T; delay?: number; doNotComplete?: boolean };

/** Emit a value (optionally delayed). */
export type NextValueConfig<T> = { value: T; delay?: number };

/** Error the stream (optionally delayed). */
export type ErrorValueConfig = { errorValue: unknown; delay?: number };

/** Complete the stream (optionally delayed). */
export type CompleteValueConfig = { complete?: boolean; delay?: number };

/** One entry in a precise emission sequence. */
export type ValueConfig<T> = CompleteValueConfig | ErrorValueConfig | NextValueConfig<T>;

// ---------------------------------------------------------------------------
// Helper bundles attached to a method spy by its return type
// ---------------------------------------------------------------------------

/**
 * The one helper every method spy carries regardless of what it returns.
 *
 * Kept apart from the three return-type bundles because it is attached at a different place — once,
 * to the spy itself — and because putting it inside any of them would claim it for the observable
 * *properties* that reuse {@link AddObservableSpyMethods}, where nothing attaches it.
 */
export interface AddThrowHelper {
  /**
   * Throw `error` on every call, until something else configures the spy.
   *
   * The sync counterpart of {@link AddPromiseSpyMethods.rejectWith} and of the observable
   * {@link AddObservableSpyMethods.throwWith}, and the cross-runtime answer to Vitest 4.1's
   * `mockThrow`: Bun and `node:test` ship no equivalent, so a suite that has to run on all three
   * would otherwise write `mockImplementation(() => { throw error })` by hand — and no runtime at
   * all can make one `calledWith` chain throw while its siblings answer normally.
   *
   * ```ts
   * cart.checkout.failWith(new HttpErrorResponse({ status: 500 }));
   * expect(() => cart.checkout(1)).toThrow();
   *
   * cart.checkout.calledWith(BAD_ID).failWith(new Error('unknown cart'));
   * ```
   *
   * **Not `throwWith`.** That name belongs to the observable helper that errors the stream
   * ({@link AddObservableSpyMethods.throwWith}), and at runtime every spy carries every bundle —
   * only the types tell them apart. One name for both would mean whichever bundle is attached last
   * silently wins, on every spy in the run.
   */
  failWith(error?: unknown): void;
}

/** Helpers attached to an `Observable`-returning spy. */
export interface AddObservableSpyMethods<T, Property extends boolean = false> {
  /**
   * Emit `value` — buffered, so a subscription taken afterwards still receives it.
   *
   * @remarks
   * Every helper here exists only once the observable layer is registered: `import
   * 'vitest-auto-spy/rxjs'` once, in the setup file. Without it they are absent from a method spy
   * (`… .nextWith is not a function`) and `observablePropsToSpyOn` throws
   * `Observable spies require rxjs`. The buffer is a `ReplaySubject(1)` and it is *configuration*,
   * in the sense a `calledWith` chain is — `vi.clearAllMocks()` cannot reach it, so a spy that
   * outlives its test (a `TestBed` built in `beforeAll`) replays the previous test's value ahead of
   * whatever this one configured; call `resetAutoSpy(spy)` in `beforeEach` there. Prefer
   * {@link returnSubject} when the spec drives the stream itself, {@link nextWithPerCall} when each
   * call needs its own.
   */
  nextWith(value?: T): void;
  /** Emit one value then complete. */
  nextOneTimeWith(value?: T): void;
  /** Use `{ mode: 'push' }` on a property spy to run the sequence on its backing subject. */
  nextWithValues(valuesConfigs: ValueConfig<T>[], ...options: Property extends true ? [options?: { mode: 'push' }] : []): void;
  nextWithPerCall(valuesPerCall?: ValueConfigPerCall<T>[]): SubjectOf<T>[];
  throwWith(value: unknown): void;
  complete(): void;
  returnSubject(): SubjectOf<T>;
}

/** What an observable *property* spy adds on top of {@link AddObservableSpyMethods}. */
export interface ObservablePropSpyMethods {
  /**
   * How many subscriptions to this property are open right now — taken, and neither unsubscribed
   * nor ended by the stream. `0` after `fixture.destroy()` is the assertion that a component let go.
   */
  subscriberCount(): number;
}

/** Helpers attached to a `Promise`-returning spy. */
export interface AddPromiseSpyMethods<T> {
  resolveWith(value?: T): void;
  rejectWith(value?: unknown): void;
  resolveWithPerCall(valuesPerCall: ValueConfigPerCall<T>[]): void;
}

/**
 * A configured return-value continuation for a `calledWith`/`mustBeCalledWith`
 * chain. `mockReturnValue` is the native name; `returnValue` is the
 * `jest-auto-spies` alias, kept so migrating tests are a pure import swap.
 */
export type WithMockReturnValue<Method extends Func> = AddThrowHelper & {
  mockReturnValue: (value: ReturnType<Method>) => void;
  returnValue: (value: ReturnType<Method>) => void;
  /**
   * Answer the next matching call only; later ones fall back to what these arguments answered
   * before, or to the spy's default. Stacked answers are consumed last-configured first.
   */
  once(): Omit<WithMockReturnValue<Method>, 'once' | 'times'>;
  /** {@link once} for the next `count` matching calls; `count` is a positive whole number. */
  times(count: number): Omit<WithMockReturnValue<Method>, 'once' | 'times'>;
};

/** Argument-matching helpers attached to a plain (sync) spy. */
export interface AddCalledWithSpyMethods<Method extends Func> {
  /**
   * Configure what the spy answers for exactly these arguments.
   *
   * @remarks
   * **Lenient on a miss:** a call matching no chain falls through to the spy's default
   * (`mockReturnValue`, `resolveWith`, … — or `undefined`), so a wrong expectation here is silent.
   * {@link mustBeCalledWith} throws instead, printing wanted beside actual. Matching is positional
   * and arity-exact — `calledWith(1)` never answers `load(1, undefined)` — and accepts asymmetric
   * matchers (`expect.any(String)`, `expect.objectContaining({…})`). The chain is built at the call,
   * from the spy this helper is reached through, so `const { calledWith } = spy.load` compiles and
   * then throws `calledWith was called off its spy`: call it as a method — `spy.load.calledWith(…)`
   * — or bind it first.
   */
  calledWith(...args: Parameters<Method>): WithMockReturnValue<Method>;
  mustBeCalledWith(...args: Parameters<Method>): WithMockReturnValue<Method>;
}

/**
 * Argument-matching helpers for a method whose return type is `any`, where every bundle is honest.
 *
 * `[any] extends [Promise<infer P>]` is **true**, so such a method used to be typed as a promise
 * spy and nothing else: `calledWith(1).mockReturnValue(…)` did not compile — the chain offered
 * `resolveWith` / `rejectWith` instead — on a member that at runtime answers to all of them. A
 * legacy service and a JavaScript wrapper are where `any` comes from, which is to say a migration
 * off `jest-auto-spies`, where the same line compiled.
 */
export type AddCalledWithAny<Method extends Func> = {
  /** Argument-matched and lenient on a miss — see {@link AddCalledWithSpyMethods.calledWith}. */
  calledWith(...args: Parameters<Method>): AnyReturnHelpers & WithMockReturnValue<Method>;
  mustBeCalledWith(...args: Parameters<Method>): AnyReturnHelpers & WithMockReturnValue<Method>;
};

/** Every value-shaped bundle at once — what a member typed `any` can legitimately be told to answer. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the member's own return type is `any`; narrowing the helpers here would reject configuration the runtime accepts.
export type AnyReturnHelpers = AddObservableSpyMethods<any> & AddPromiseSpyMethods<any>;

/** Argument-matching helpers that resolve to observable helpers. */
export type AddCalledWithObservable<Method extends Func, O> = {
  /** Argument-matched and lenient on a miss — see {@link AddCalledWithSpyMethods.calledWith}. */
  calledWith(...args: Parameters<Method>): AddObservableSpyMethods<O> & AddThrowHelper;
  mustBeCalledWith(...args: Parameters<Method>): AddObservableSpyMethods<O> & AddThrowHelper;
};

/** Argument-matching helpers that resolve to promise helpers. */
export type AddCalledWithPromise<Method extends Func, P> = {
  /** Argument-matched and lenient on a miss — see {@link AddCalledWithSpyMethods.calledWith}. */
  calledWith(...args: Parameters<Method>): AddPromiseSpyMethods<P> & AddThrowHelper;
  mustBeCalledWith(...args: Parameters<Method>): AddPromiseSpyMethods<P> & AddThrowHelper;
};

/**
 * The zero-argument `mockReturnValue()` a `void` method should accept.
 *
 * The runner's own `Mock` types the argument as `any`, which is not `void`, so
 * `spy.dispose.mockReturnValue()` fails with `TS2554: Expected 1 arguments, but got 0` on a method
 * whose whole point is that it returns nothing. This is an *added* overload, not a replacement: a
 * call that does pass a value still resolves against the runner's signature first and keeps its
 * chainable return type.
 */
export interface AddVoidReturnHelpers {
  mockReturnValue(value?: undefined): void;
  returnValue(value?: undefined): void;
}

/** `true` for a union, `false` for anything else — an intersection included. */
type IsUnion<T, Whole = T> = T extends unknown ? ([Whole] extends [T] ? false : true) : never;

/**
 * The signature a stub is checked against: the method's own, or one signature for a union of them.
 *
 * `MockInstance<A | B>` types `mockImplementation` as `(() => A) | (() => B)`, which a function
 * returning `A | B` matches neither half of. `@ngrx/signals` hands every nullable object slice of a
 * store over as exactly such a union — `DeepSignal<Angle> | Signal<null>` for `Angle | null` — so
 * `store.angle.mockImplementation(() => angle())` could not compile against a real signal.
 */
type StubSignature<Method extends Func> = true extends IsUnion<Method> ? (...args: Parameters<Method>) => ReturnType<Method> : Method;

/**
 * Wrap a method's spy with the helper bundle chosen by its return type.
 *
 * Two details here are load-bearing rather than stylistic, and both come from the same bug report:
 * a spy member that silently became `never`, reported as
 * `Property 'mockReturnValue' does not exist on type 'never'` with nothing connecting it to the
 * method it came from.
 *
 * 1. **The fallback is the sync bundle, not `never`.** A generic method with a conditional return
 *    type — `get<K extends keyof this>(k: K): this[K] extends Stringified<infer R> ? R : never`, the
 *    shape of every typed configuration service — does *not* match
 *    `(...args: any[]) => infer ReturnType`: the return type cannot be inferred to anything
 *    concrete, so the conditional takes its false branch. Annihilating the member there threw away
 *    every helper it should have had.
 * 2. **Each comparison is on tuples** (`[X] extends [Y]`), which switches distribution off. A bare
 *    `ReturnType extends Promise<…>` distributes over the `infer`-bound parameter, and distributing
 *    over `never` yields `never` — the same collapse by a different route, for a method whose
 *    return type does resolve, to `never`.
 * 3. **The mock surface is `MockInstance`, not `Mock`.** `Mock` is `Mock<Procedure>` here, and
 *    `Procedure` is `(...args: any[]) => any` — so it contributed a call signature that swallows
 *    anything. An intersection accepts a call matching *either* member, so on a double of
 *    `read(key: string)` all three of `read(1)`, `read('ok', 'extra')` and `read()` compiled, none
 *    of them compiles on the real instance, and the spec stayed green while calling the double the
 *    way production code never could. `MockInstance` is the same surface *without* the call and
 *    construct signatures, so the only call signature left is `Method`'s own. Side effect worth
 *    knowing: with one call signature instead of two, `expectTypeOf(spy.method).parameters` and
 *    `.returns` resolve instead of collapsing to `never`.
 * 4. **It is `MockInstance<Method>`, and the type argument is the whole point.** Left bare it
 *    defaults to `Procedure` again, and every *configuration* helper on the surface then took
 *    `any`: `spy.getPosters.mockReturnValue(42)` compiled on a method returning `Poster[][]`, so
 *    did `mockReturnValue(undefined)`, and so did `mockImplementation(() => of(null))` on one
 *    returning `Observable<Token>`. That is the half of the promise a typed spy exists for — the
 *    *arguments* had been checked since the `Mock` → `MockInstance` change above, the *stub* had
 *    not — and the asymmetry was visible inside this very file: the `calledWith(…)` continuation
 *    ({@link WithMockReturnValue}) has always typed `mockReturnValue` against `ReturnType<Method>`,
 *    while the bare call next to it accepted anything. With the argument in place the runner types
 *    `mockReturnValue` / `mockReturnValueOnce` as `MockReturnType<Method>`, `mockImplementation` /
 *    `mockImplementationOnce` / `withImplementation` as `(...args: Parameters<Method>) =>
 *    ReturnType<Method>`, `mockResolvedValue` as the awaited return, and `mock.calls` /
 *    `mock.lastCall` / `getMockImplementation()` follow. Reported from a migration off
 *    `jest-auto-spies` by two people who had each written a standalone `tsc --strict` probe,
 *    because a spy that does not reject a wrong stub reads as a spy that is not typed at all.
 *    Cost: 274 type instantiations on the `types:budget` fixture, 9044 → 9318 of a budget of
 *    11 000.
 * 5. **`any` is answered first**, by `0 extends ReturnType & 1` — the one test that tells `any` from
 *    every other type. Without it `[any] extends [Promise<infer P>]` is true, so a method a legacy
 *    service declares as `any` was typed as a promise spy and lost `mockReturnValue` on its
 *    `calledWith` chain. See {@link AddCalledWithAny}.
 */
export type AddSpyMethodsByReturnTypes<Method extends Func> = AddThrowHelper &
  Method &
  MockInstance<StubSignature<Method>> &
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the `(...args: any[]) => infer ReturnType` conditional only extracts the return type; the parameter shape is irrelevant here and a narrower signature would fail to match arbitrary methods.
  (Method extends (...args: any[]) => infer ReturnType
    ? 0 extends ReturnType & 1
      ? AddCalledWithAny<Method> & AnyReturnHelpers
      : [ReturnType] extends [never]
        ? AddCalledWithSpyMethods<Method>
        : [ReturnType] extends [Promise<infer P>]
          ? AddCalledWithPromise<Method, P> & AddPromiseSpyMethods<P>
          : [ReturnType] extends [ObservableLike<infer O>]
            ? AddCalledWithObservable<Method, O> & AddObservableSpyMethods<O>
            : [ReturnType] extends [void]
              ? AddCalledWithSpyMethods<Method> & AddVoidReturnHelpers
              : AddCalledWithSpyMethods<Method>
    : AddCalledWithSpyMethods<Method>);

/**
 * What `createFunctionSpy<Fn>()` returns — the name to declare a variable with:
 * `let onSave: FunctionSpy<(draft: Draft) => void>;`, then `onSave.mustBeCalledWith(draft)`.
 */
export type FunctionSpy<Fn extends Func> = AddSpyMethodsByReturnTypes<Fn>;

// ---------------------------------------------------------------------------
// Overload selection
// ---------------------------------------------------------------------------

/**
 * Every call signature of `F`, in declaration order.
 *
 * `Parameters<F>` and `ReturnType<F>` read the **last** overload, which for a generated API client
 * is the one nobody calls: `ng-openapi-gen` and `openapi-generator` emit `observe: 'body'` first and
 * `observe: 'events'` last, so `Spy<VenuesService>` types a method against `HttpEvent<T>` and
 * `nextWith(body)` stops compiling — with no hint that overload order is what happened.
 *
 * Sixteen signatures is the ceiling — `HttpClient.get` has fifteen. TypeScript pairs the *trailing*
 * signatures, so past sixteen the list starts at the seventeenth-from-last and `'first'` is not the
 * first. A function with fewer matches the same pattern with its first signature repeated in front,
 * and those repeats are dropped here.
 */
export type Overloads<F> = DropLeadingRepeats<SixteenSignatures<F>>;

type SixteenSignatures<F> = F extends {
  (...args: infer A1): infer R1;
  (...args: infer A2): infer R2;
  (...args: infer A3): infer R3;
  (...args: infer A4): infer R4;
  (...args: infer A5): infer R5;
  (...args: infer A6): infer R6;
  (...args: infer A7): infer R7;
  (...args: infer A8): infer R8;
  (...args: infer A9): infer R9;
  (...args: infer A10): infer R10;
  (...args: infer A11): infer R11;
  (...args: infer A12): infer R12;
  (...args: infer A13): infer R13;
  (...args: infer A14): infer R14;
  (...args: infer A15): infer R15;
  (...args: infer A16): infer R16;
}
  ? [
      (...args: A1) => R1,
      (...args: A2) => R2,
      (...args: A3) => R3,
      (...args: A4) => R4,
      (...args: A5) => R5,
      (...args: A6) => R6,
      (...args: A7) => R7,
      (...args: A8) => R8,
      (...args: A9) => R9,
      (...args: A10) => R10,
      (...args: A11) => R11,
      (...args: A12) => R12,
      (...args: A13) => R13,
      (...args: A14) => R14,
      (...args: A15) => R15,
      (...args: A16) => R16,
    ]
  : never;

type Identical<A, B> = (<G>() => G extends A ? 1 : 2) extends <G>() => G extends B ? 1 : 2 ? true : false;

type DropLeadingRepeats<List> = List extends [infer Head, infer Next, ...infer Rest]
  ? Identical<Head, Next> extends true
    ? DropLeadingRepeats<[Next, ...Rest]>
    : List
  : List;

type OverloadIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15;

/** One call signature of an overloaded function, by declaration index — `Overload<Client['get'], 0>`. */
export type Overload<F, N extends OverloadIndex> = Overloads<F> extends infer List extends readonly unknown[] ? List[N] : never;

/** Which call signature to read, for one method or for the whole double. */
export type OverloadChoice = 'first' | 'last';

/** How {@link Spy} should read a method that has more than one call signature. */
export interface SpyOptions {
  /**
   * Which overload the spy's helpers are typed against. Default `'last'`, which is what
   * `Parameters` / `ReturnType` do on their own and therefore what every existing `Spy<T>` means.
   *
   * **The symptom that leads here** is a stub of the real response shape being rejected, with
   * nothing in the message about overloads —
   * `TS2345: Argument of type 'Page' is not assignable to parameter of type 'HttpEvent<Page>'` on a
   * `nextWith(body)` / `resolveWith(body)` / `mockReturnValue(of(body))` against a generated
   * `observe` client. Neither the double nor the stub is wrong; both are being checked against the
   * signature nobody calls. `@ts-expect-error` on that line is the wrong answer twice over — it
   * stops checking the response shape, which is the thing the line exists to describe.
   *
   * **A map picks per method**, which is what a real type usually needs: `'first'` applied to the
   * whole double moves *every* overloaded member at once, and on a type as wide as `Response` or
   * `Performance` that breaks the members nobody was complaining about — five `TS2769`s on
   * `download` in the file where `getEntriesByType` was the one being fixed.
   *
   * ```ts
   * let perf: Spy<Performance, { overload: { getEntriesByType: 'first' } }>;
   * ```
   *
   * A name the type does not have is not an error — it simply never matches, so a rename leaves a
   * dead entry rather than a red build. That is the same trade `instanceMethodsToSpyOn` makes, and
   * for the same reason: the map is keyed by `string` so that a member reached through an
   * augmentation, or one only present under some `lib`, can still be named.
   */
  overload?: OverloadChoice | Record<string, OverloadChoice>;
  /**
   * The getter names `gettersToSpyOn` was called with, so the {@link AddAccessorsSpies} bag offers
   * exactly the members the runtime built — a key in neither this list nor
   * {@link SpyOptions.settersToSpyOn} is a compile error instead of a `Mock` that reads
   * `undefined` at runtime.
   *
   * ```ts
   * const thermo = createSpyFromClass<Thermo, { gettersToSpyOn: ['level'] }>(Thermo, {
   *   gettersToSpyOn: ['level'],
   * });
   * thermo.accessorSpies.getters.level.mockReturnValue(3);
   * thermo.accessorSpies.setters.level(3); // a declared pair is mirrored into both bags
   * ```
   *
   * A type-level echo of a value the factory already takes, and no more: the names still reach the
   * runtime through the configuration argument, and an options type that pins no list — the default
   * `Spy<T>` among them — keeps the bag over every key of `T`, exactly as before this field
   * existed, because a list the options leave open is a list the type cannot see. A non-literal
   * `string[]` pins no name either and falls back to the same every-key bag.
   */
  gettersToSpyOn?: readonly string[];
  /** The setter names `settersToSpyOn` was called with — see {@link SpyOptions.gettersToSpyOn}. */
  settersToSpyOn?: readonly string[];
}

/** The choice that applies to one member: the map's entry, the flat value, or the default. */
type OverloadFor<Options extends SpyOptions, Key extends PropertyKey> = Options['overload'] extends OverloadChoice
  ? Options['overload']
  : Key extends keyof Options['overload']
    ? Options['overload'][Key]
    : 'last';

/**
 * Apply {@link SpyOptions.overload} to one method type. The `Pick` keeps what a callable object carries
 * beside its call signature — a `WritableSignal`'s `set` / `update` and its brand.
 */
type SelectOverload<Method extends Func, Options extends SpyOptions, Key extends PropertyKey> =
  OverloadFor<Options, Key> extends 'first'
    ? SixteenSignatures<Method>[0] extends infer First extends Func
      ? First & Pick<Method, keyof Method>
      : Method
    : Method;

// ---------------------------------------------------------------------------
// Accessor spies + the assembled `Spy<T>`
// ---------------------------------------------------------------------------

/**
 * The `[Symbol.dispose]()` every double this package builds carries.
 *
 * It calls `resetAutoSpy(this)`, so `using` releases the double at the end of the block and the
 * `afterEach` that existed only to reset one spy can go:
 *
 * ```ts
 * it('loads', () => {
 *   using users = createSpyFromClass(UserService); // reset when the block ends
 *   users.load.resolveWith([]);
 * });
 * ```
 *
 * Declared here rather than referenced as the global `Disposable`, for the same reason Vitest
 * declares its own: `Disposable` lives in `lib.esnext.disposable`, and a consumer whose `lib` stops
 * at ES2022 and who has no `@types/node` would see the published `.d.ts` fail on the name. Keyed by
 * {@link DisposeKey}, so it compiles where `Symbol.dispose` is untyped too — and `Spy<T>` stays
 * assignable to `Disposable` wherever that type does exist.
 *
 * A type alias rather than an interface, deliberately: an interface has no implicit index
 * signature, and `Spy<T>` picking one up in its intersection would stop it being assignable to
 * `Record<string, unknown>` — which specs and helpers here do rely on.
 *
 * There is deliberately no `[Symbol.asyncDispose]`. `resetAutoSpy` is synchronous, so an async half
 * would add a microtask and advertise teardown that does not exist; `await using` already accepts a
 * sync-disposable (the spec falls back to `@@dispose` when `@@asyncDispose` is absent), so nothing
 * is lost.
 */
export type SpyDisposable = {
  [Key in DisposeKey]: () => void;
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- a `unique symbol` type needs a declaration to hang off; it has no value.
declare const DISPOSE_SHIM: unique symbol;

/**
 * `typeof Symbol.dispose` where the consumer's `lib` or `@types/node` declares it, and a key of this
 * package's own where neither does — naming `Symbol.dispose` there is TS2550 in the shipped `.d.ts`.
 */
type DisposeKey = SymbolConstructor extends { readonly dispose: infer Key extends symbol } ? Key : typeof DISPOSE_SHIM;

/**
 * One configured accessor list off `Spy<T>`'s options, or `undefined` for a list the options never
 * pinned down.
 *
 * Read through a conditional rather than `Options['gettersToSpyOn']`, because an indexed access
 * errors on an options type that omits the field — `Spy<T, { overload: 'first' }>` is legal and
 * stays legal. The probe requires the property, so the merely optional declaration on
 * {@link SpyOptions} itself also reads as never pinned, which is what keeps a default `Spy<T>` on
 * the every-key bag.
 */
type ConfiguredAccessorList<Options extends SpyOptions, Name extends 'gettersToSpyOn' | 'settersToSpyOn'> =
  Options extends Record<Name, infer List> ? Exclude<List, undefined> : undefined;

/** The element keys of one configured accessor list; an unpinned list contributes none. */
type AccessorListKeys<List extends readonly string[] | undefined> = List extends readonly (infer Keys)[] ? Keys : never;

/** The bag itself, over whichever keys {@link AddAccessorsSpies} settled on. */
type AccessorSpiesBag<T, Keys extends keyof T> = {
  accessorSpies: {
    getters: { [K in Keys]: Mock<() => T[K]> };
    setters: { [K in Keys]: Mock<(value: T[K]) => void> };
  };
};

/**
 * The `accessorSpies` bag added to every auto-spy.
 *
 * Each half is typed against the member it stands for, not as a bare `Mock`: `Mock` is
 * `Mock<Procedure>`, so `accessorSpies.getters.count.mockReturnValue('not a number')` compiled on
 * `get count(): number` — the read-side twin of the hole the method surface closed by taking
 * `MockInstance<Method>` (see {@link AddSpyMethodsByReturnTypes}). `Mock<…>` rather than
 * `MockInstance<…>` keeps the call signature the bag has always had, so a spec that invokes the
 * accessor spy directly still compiles.
 *
 * **The keys are the configured lists, not all of `T`.** The runtime builds the bag from nothing
 * but `gettersToSpyOn` / `settersToSpyOn` (plus `autoSpyAccessors` discovery), so the total bag
 * this type used to map over `keyof T` typed `spy.accessorSpies.setters.name` as a callable `Mock`
 * on a double no setter was configured on — and the read answered `undefined` at runtime, three
 * steps from the configuration that caused it. The two parameters carry those lists from
 * {@link SpyOptions}; each defaults to `undefined`, a list the options never pinned, and two
 * unpinned lists select the every-key bag `Spy<T>` has always had — through the same plain mapped
 * type as before, so a double nobody narrowed pays nothing for the option existing.
 *
 * A pinned list narrows **both halves** to the union of the two: the runtime promotes a configured
 * getter into the setter list when the prototype declares the pair (and the other way round), so a
 * key in either list can honestly sit in both bags. A `string` element — a non-literal list —
 * widens the union right back to every string key, so such a configuration degrades to the old
 * bag instead of collapsing it to `never`.
 */
export type AddAccessorsSpies<
  T,
  Getters extends readonly string[] | undefined = undefined,
  Setters extends readonly string[] | undefined = undefined,
> = [Getters, Setters] extends [undefined, undefined]
  ? AccessorSpiesBag<T, keyof T>
  : AccessorSpiesBag<T, Extract<keyof T, AccessorListKeys<Getters> | AccessorListKeys<Setters>>>;

/**
 * A recursively-mocked `T`: object properties become nested deep mocks (so
 * `mock.repo.user.find()` works without seeding), methods become spies, and
 * primitive properties keep their type (seed them via `overrides` or `mockValueProp`).
 *
 * The mapping keeps `readonly`, for the reason spelled out on {@link Spy}: a plain assignment is
 * silently inert on a member replaced by a spied accessor, and `mockValueProp` is not.
 */
export type DeepMockProxy<T> = DeepMockMembers<T> & SpyDisposable;

/**
 * The members of a deep node. A callable member keeps its own properties deep too, because the
 * runtime node behind it is a Proxy like any other; a plain function has no keys and adds nothing.
 */
type DeepMockMembers<T> = {
  [K in keyof T]: [NonNullable<T[K]>] extends [never]
    ? T[K]
    : NonNullable<T[K]> extends Func
      ? Extract<T[K], null | undefined> | (AddSpyMethodsByReturnTypes<NonNullable<T[K]>> & DeepMockMembers<NonNullable<T[K]>>)
      : NonNullable<T[K]> extends object
        ? DeepMockProxy<NonNullable<T[K]>> | Extract<T[K], null | undefined>
        : T[K];
};

/**
 * Fully-typed spy of `T`.
 *
 * ```ts
 * let cart: Spy<CartService>;
 * // a generated client whose useful overload is the first one:
 * let cinemas: Spy<VenuesService, { overload: 'first' }>;
 * // the accessorSpies bag keyed by the configured accessor lists:
 * let thermo: Spy<Thermo, { gettersToSpyOn: ['level'] }>;
 * ```
 *
 * @remarks
 * A **mapped type**, so it drops `#private` and `private` members and is therefore *not* assignable
 * to `T`. Declare the variable as `Spy<T>` — never as `T`, `Mocked<T>` or `MockedObject<T>` — and
 * call `asInstance(spy)` at the one place a real `T` is wanted. The compiler reports this as missing
 * private fields and says nothing about the real cause, which is why the `no-mocked-for-spy` lint
 * rule exists. `vi.mocked(…)` is not the bridge either: it retypes the value as `MockedObject<T>`,
 * which brings `T`'s private members back and carries the runner's `mockReturnValue` but none of
 * `calledWith`, `resolveWith` or `accessorSpies` — so the assignment it was reached for still fails
 * and the helpers stop compiling. `asInstance` and `asSpy` are typed identity functions; nothing
 * about them changes at runtime.
 *
 * The mapping is homomorphic, so it **keeps** `readonly`, and that is deliberate rather than
 * incidental. Stripping the modifier was tried and reverted: it made a plain assignment compile
 * everywhere, including on a member replaced by a spied accessor (`gettersToSpyOn`), where the write
 * reaches the setter spy and the getter goes on answering `undefined`. That trades a loud `TS2540`
 * fixable in one line for a silent runtime no-op, which is the defect class this file's other types
 * exist to remove. Keeping it pushes the spec to `mockValueProp(spy, 'token', value)` — the answer
 * in both cases, and one that needs no type at all, because `readonly` does not take a key out of
 * `keyof T`.
 *
 * `Reflect.set(spy, 'token', value)` is **not** the escape hatch it looks like: it invokes the same
 * `[[Set]]`, so it is equally inert on a spied accessor, and it additionally returns `true` — which
 * misleads a caller that checks the result. Probed on node, against a spied accessor whose getter
 * answers `undefined`: plain assignment and `Reflect.set` both leave the getter at `undefined` and
 * both record on the setter spy; only `Object.defineProperty` — what `mockValueProp` does — makes
 * the value readable.
 *
 * {@link Mutable} stays the secondary answer for a spec that would rather write plain assignments to
 * plain data members. It does not help on a spied accessor either.
 */
export type Spy<T, Options extends SpyOptions = SpyOptions> = AddAccessorsSpies<
  T,
  ConfiguredAccessorList<Options, 'gettersToSpyOn'>,
  ConfiguredAccessorList<Options, 'settersToSpyOn'>
> &
  SpyDisposable & {
    // `NonNullable` so a member typed `F | undefined` or `F | null` is a spy too; the nullish half stays.
    [K in keyof T]: [NonNullable<T[K]>] extends [never]
      ? T[K]
      : NonNullable<T[K]> extends Func
        ? AddSpyMethodsByReturnTypes<SelectOverload<NonNullable<T[K]>, Options, K>> | Extract<T[K], null | undefined>
        : NonNullable<T[K]> extends ObservableLike<infer O>
          ? Extract<T[K], null | undefined> | (AddObservableSpyMethods<O, true> & NonNullable<T[K]> & ObservablePropSpyMethods)
          : T[K];
  };

/**
 * What a `mock*Prop` helper accepts as the stand-in for a member typed `V`.
 *
 * Exactly `V`, except for two deliberate widenings.
 *
 * A **callable** member also accepts a bare function of the same shape. The reason is `Spy<T>`: the
 * recommended way to reach a service in an Angular spec is `injectSpy(X)` /
 * `asSpy(TestBed.inject(X))`, and on that object a signal-valued member is typed
 * `Signal<T> & Mock & …`. Requiring the exact member type would mean no real signal could ever be
 * written into it — so the spec would have to keep the instance under a second name purely to patch
 * it, which is what this avoids.
 *
 * **Every** member also accepts `null` and `undefined`. "This member is absent in this test" is a
 * normal thing for a spec to say — `mockValueProp(navigation, 'currentFocus', null)` for a service
 * that reads the field as *has focus / has none*, `mockValueProp(window, 'AudioContext', undefined)`
 * for an API a TV platform does not ship — and interface declarations routinely omit the `| null`
 * the runtime has.
 *
 * Be clear about what that buys, because it is less than it looks: such a call *already* compiled,
 * by falling through to the untyped escape-hatch overload each of these helpers carries. Nothing
 * a `mock*Prop` helper is handed is ever rejected, and that is deliberate — the escape hatch is a
 * routine tool, not a last resort (a partial fixture for a fat type, a synthetic DOM event, a
 * `#private` field). What the widening changes is which overload answers: the checked one, whose
 * `K extends keyof T` gives the property name completions and a spelling check. The value is not
 * checked either way.
 */
export type PropStubValue<V> = (V extends (...args: infer Args) => infer Return ? V | ((...args: Args) => Return) : V) | null | undefined;

/**
 * `T` with every `readonly` modifier removed.
 *
 * ```ts
 * const options: Mutable<ReadonlyOptions> = { ...defaults };
 *
 * options.retries = 0;
 * ```
 *
 * {@link Spy} is a homomorphic mapped type, so it *preserves* `readonly` — and an abstract class
 * whose useful members are getters (`abstract get pathname(): string`, the shape `createAutoMock`
 * exists for) therefore produces a double the spec cannot assign to: `TS2540: Cannot assign to
 * 'pathname' because it is a read-only property`, even though the Proxy's `set` trap handles the
 * write perfectly well at runtime.
 *
 * ```ts
 * const location: Mutable<Spy<PlatformLocation>> = createAutoMock<PlatformLocation>();
 *
 * location.pathname = '/movies';
 * ```
 *
 * **`mockValueProp(location, 'pathname', '/movies')` is the primary answer, and this is the
 * secondary one.** `mockValueProp` needs no type at all — `readonly` does not take a key out of
 * `keyof T`, so its checked overload accepts the member as it stands — it defines the value rather
 * than assigning it, so it also works on a member replaced by a spied accessor, and
 * `restoreMockedProps()` undoes it. Reach for `Mutable` when the spec assigns directly, repeatedly,
 * to plain data members and does not want the bookkeeping; it is the same `[[Set]]` a bare
 * assignment is, so it is just as inert on a spied accessor.
 */
export type Mutable<T> = { -readonly [K in keyof T]: T[K] };

/**
 * `unknown` for a key the public type does not describe, `never` for one it does — so the loose
 * overload of `mockSignalProp` / `mockResourceProp` reaches a `protected` member without taking a
 * public one past its value check.
 */
export type NotAPublicKey<T, P extends PropertyKey> = P extends keyof T ? never : unknown;

/**
 * A partial `T` that stays partial all the way down.
 *
 * `Partial<T>` is one level deep, so a fixture for a configuration object, an account token or a
 * route snapshot — a tree the test reads one leaf of — has to name the type of every nested level
 * and build it with its own call. What it buys over `as T` is what must survive: a key that `T` does
 * not have, or that a refactor removed, is still rejected at any depth.
 *
 * **Every level also accepts the real value**, which is the `T |` in the object branch. Without it a
 * deep partial stops accepting the object it is a partial *of*: `{@link BuiltIn}` lists the values
 * that must be handed back untouched, but it can only list types from ECMAScript — naming `Node` or
 * `NodeList` here would put `lib: ["DOM"]` into the published `.d.ts`, and this package is imported
 * from `/node`, `/nestjs` and `/bun` as well. So a host object was mapped over instead, and a real
 * `NodeList` stopped being assignable to the mapping of itself:
 *
 * ```ts
 * createMock<MutationRecord>({ addedNodes: nodeList, target: element });
 * //                           ^ Type 'NodeList' is not assignable to type '{ readonly baseURI?: … }'
 * ```
 *
 * The union costs nothing at the check that matters: excess-property checking against a union
 * accepts a key present in *some* member, and both members here have exactly the keys of `T`, so a
 * key `T` does not have is still rejected — at any depth.
 */
export type DeepPartial<T> = DistributedPartial<T> | UnionCall<Extract<T, Func>>;

/**
 * One signature for a member typed as a union of them, which no distributed branch accepts as a whole:
 * `@ngrx/signals` gives a nullable slice as `DeepSignal<A> | Signal<null>`, and a `signal<A | null>()` is neither.
 */
type UnionCall<F extends Func> = true extends IsUnion<F> ? (...args: Parameters<F>) => ReturnType<F> : never;

type DistributedPartial<T> = T extends Func
  ? T | ((...args: Parameters<T>) => ReturnType<T>)
  : T extends BuiltIn
    ? T
    : T extends readonly unknown[]
      ? T | { [I in keyof T]: DeepPartial<T[I]> }
      : T extends object
        ? ConstructSignature<T> | T | { [K in keyof T]?: DeepPartial<T[K]> | PresentButUndefined<T, K> }
        : T;

/**
 * `undefined` for a key `T` itself declares optional: under `exactOptionalPropertyTypes` that is how a
 * fixture says "present, and unset" — `createFixture(base, { sites: undefined })` clears it. A required
 * key still refuses `undefined`.
 */
type PresentButUndefined<T, K extends keyof T> = Partial<Pick<T, K>> extends Pick<T, K> ? undefined : never;

/** A class-typed member also takes a bare construct signature — a mock class typed `new () => X` has no `prototype` to map. */
type ConstructSignature<T> = T extends abstract new (...args: infer A) => infer R ? new (...args: A) => R : never;

/**
 * Values {@link DeepPartial} must hand back untouched.
 *
 * Mapping over a `Date` or a `Map` would turn it into an object of optional methods — accepted by
 * the compiler, useless at runtime, and impossible to write a fixture against.
 *
 * `Error` is deliberately not here. The check is structural, so it caught every type with a `name`
 * and a `message` — an `HttpErrorResponse`, a class extending `Error` — and a partial of one
 * demanded all of it. An `Error` has no methods to lose, so it is mapped like any other object.
 */
type BuiltIn = Date | Func | Promise<unknown> | ReadonlyMap<unknown, unknown> | ReadonlySet<unknown> | RegExp;

// ---------------------------------------------------------------------------
// Configuration
// ---------------------------------------------------------------------------

/**
 * Return values for a spy's methods, keyed by method name.
 *
 * Written as part of the configuration so that a provider needs no second statement — which is what
 * pushes a shared double into module scope in the first place, where under `isolate: false` every
 * importing file then shares its spies.
 *
 * A method `Object.prototype` also has (`toString`) accepts the inherited member too: every literal
 * carries it, so `{ returns: { reload: undefined } }` was rejected on a type declaring `toString()`.
 *
 * `undefined` is accepted for any method: under `strict` it marks the method configured whose answer
 * the caller ignores — an ngrx `rxMethod` ref, a snack-bar ref — which `exactOptionalPropertyTypes`
 * otherwise refused for every return type that does not already include it.
 *
 * Extract the callable once before applying `ReturnType`: nesting it inside another conditional
 * can exhaust the compiler on a large event map. Keep `ReturnType` itself for conditional generic returns.
 */
export type MethodReturns<T> = {
  [K in Exclude<OnlyMethodKeysOf<T>, ObjectPrototypeKey>]?: ReturnType<Extract<NonNullable<T[K]>, Func>> | undefined;
} & {
  [K in Extract<OnlyMethodKeysOf<T>, ObjectPrototypeKey>]?: ObjectPrototypeMembers[K] | ReturnType<Extract<NonNullable<T[K]>, Func>>;
};

/**
 * The class each named method answers a spy of, alone or paired with the configuration that spy is
 * built with — see `ClassSpyConfiguration.returnsClass`.
 */
export type MethodReturnsClass<T> = {
  [K in OnlyMethodKeysOf<T>]?: NonNullable<T[K]> extends Func ? ReturnsClassEntry<ReturnType<NonNullable<T[K]>>> : never;
};

/**
 * One `returnsClass` entry: the class, the class and the `createSpyFromClass` configuration for it, or
 * `{ build }` — a function that builds the double, such as a preset, called once per outer double.
 */
export type ReturnsClassEntry<R> = ClassType<R> | readonly [ClassType<R>, ClassSpyConfiguration<R>] | { readonly build: () => R };

// Split so that only the few keys `Object.prototype` has pay for the extra union: a conditional on every
// key made a generic method over a large event map excessively deep (TS2589).
type ObjectPrototypeMembers = typeof Object.prototype;
type ObjectPrototypeKey = keyof ObjectPrototypeMembers;

/** Everything the strict-mode handler is told about a call nobody configured. */
export interface UnstubbedCall {
  /** The class the double was built from, the `name` a type-driven double was given, or `createAutoMock(file:line)` for one without. */
  className: string | undefined;
  /** The method that was called. */
  method: string;
  /** The arguments it was called with. */
  args: unknown[];
}

/**
 * What to do about a call nobody configured.
 *
 * Whatever it returns becomes that call's return value, so a handler can supply a blanket default
 * (`vitest-mock-extended`'s `fallbackMockImplementation`) instead of failing; throwing from it is
 * what `strict: true` does.
 */
export type UnstubbedCallHandler = (call: UnstubbedCall) => unknown;

/** What the read hook is told about a member of a double that was read — or subscribed to — with nothing configured. */
export interface UnstubbedRead {
  /** The class the double was built from, the `name` a type-driven double was given, or `createAutoMock(file:line)` for one without. */
  className: string | undefined;
  /** The spied getter that was read, or the observable property that was subscribed to. */
  member: string;
  /** `'getter'` for a spied accessor, `'observable'` for an `observablePropsToSpyOn` stream. */
  kind: 'getter' | 'observable';
  /** How many times the test read the getter, or subscribed to the stream. */
  count: number;
}

/**
 * What to do about a member a test read with nothing configured — see
 * {@link StrictSpyConfiguration.onUnstubbedRead}. Called after the test, once per member.
 */
export type UnstubbedReadHandler = (read: UnstubbedRead) => void;

/**
 * Strict-mode configuration, shared by every factory that builds a double.
 *
 * The failure this exists for is specific to wide services, which is where this library is used
 * most: on a forty-method collaborator with one method left unstubbed, the call returns `undefined`
 * and the test fails three frames later on something that has nothing to do with the omission. The
 * only tool before this was {@link ClassSpyConfiguration.onlyMethodsToSpyOn}, which *removes* the
 * method — so the failure reads `service.load is not a function` and blames the spy rather than the
 * spec.
 *
 * **What counts as stubbed.** Anything that configures the method at all: `mockReturnValue`,
 * `mockImplementation`, `returns:` in the configuration, `resolveWith` / `rejectWith` /
 * `resolveWithPerCall`, `nextWith` / `throwWith` / `complete` / `returnSubject`, or *any*
 * `calledWith` / `mustBeCalledWith` chain.
 *
 * **A `calledWith` chain that does not match the call is still stubbed**, and deliberately so.
 * `calledWith(1)` is a statement that this method is configured, and the argument-level version of
 * strictness already has a name — `mustBeCalledWith`, which throws showing wanted next to actual.
 * Making `strict` throw on an argument miss would silently reclassify every existing `calledWith`
 * into `mustBeCalledWith` and print a worse message than the one that tool already prints. Strict
 * mode answers "nobody configured this method", not "nobody configured this call".
 */
export interface StrictSpyConfiguration {
  /**
   * Throw when a method nobody configured is called, naming the class, the method and the
   * arguments, instead of returning `undefined`.
   *
   * ```ts
   * const users = createSpyFromClass(UserService, { strict: true });
   *
   * users.load.resolveWith([]);
   * users.remove(1); // throws: nothing configured UserService.remove
   * ```
   *
   * Sugar for an {@link onUnstubbedCall} that throws. An explicit `strict: false` also switches off
   * a default installed globally.
   */
  strict?: boolean | undefined;
  /**
   * The general form of {@link strict}: run this instead of returning `undefined`, and use whatever
   * it returns as the call's result.
   *
   * ```ts
   * createSpyFromClass(UserService, {
   *   onUnstubbedCall: ({ className, method }) => {
   *     unstubbed.push(`${className}.${method}`); // record, don't fail
   *   },
   * });
   * ```
   *
   * Wins over {@link strict} when both are given, and over anything installed globally.
   */
  onUnstubbedCall?: UnstubbedCallHandler | undefined;
  /**
   * Take this double's unconfigured reads instead of the report `setupAutoSpy({ unconfiguredReads })`
   * makes of them: a spied getter the test read that nothing configured, and an observable property
   * the test subscribed to that nothing fed by the time it ended.
   *
   * ```ts
   * createSpyFromClass(Router, {
   *   gettersToSpyOn: ['url'],
   *   onUnstubbedRead: ({ className, member, count }) => {
   *     unread.push(`${className}.${member} ×${count}`); // survey, don't fail
   *   },
   * });
   * ```
   *
   * Called after each test, once per member, and only under `setupAutoSpy` — a test is what it marks
   * out. Wins over {@link strict} and over a suite-wide handler; the read itself still answers
   * `undefined`.
   */
  onUnstubbedRead?: UnstubbedReadHandler | undefined;
}

/** Restricts/extends what `createSpyFromClass` spies on. */
export interface ClassSpyConfiguration<T> extends StrictSpyConfiguration {
  /**
   * Extra callables to spy on, **added** to the methods discovered on the prototype.
   *
   * @remarks
   * **Additive, not a whitelist** — `jest-auto-spies`' semantics, and the single most repeated
   * mistake in this API. Discovery already finds every prototype method, so the only names worth
   * passing are the ones it cannot see: an arrow-function property, an Angular `signal()` field, a
   * method of an ngrx `signalStore()`. {@link instanceMethodsToSpyOn} is the same behaviour under a
   * name that says so. The exhaustive whitelist is {@link onlyMethodsToSpyOn}, which skips discovery
   * entirely. Dropping either option usually fixes more than it breaks.
   */
  methodsToSpyOn?: OnlyMethodKeysOf<T>[];
  /**
   * Spy on these methods and no others — prototype discovery is skipped entirely.
   *
   * @remarks
   * Every other method is then absent from the spy, so code under test that calls one fails with
   * `… is not a function`. Occasionally that is the point (a wide collaborator where an unexpected
   * call should be loud); when it is not, {@link methodsToSpyOn} is the additive option. A name here
   * that the prototype does not have is reported as a probable typo, since under a restricting list
   * a misspelling silently un-spies the real method.
   */
  onlyMethodsToSpyOn?: OnlyMethodKeysOf<T>[];
  /**
   * Callables that live on the *instance* rather than on the prototype — an arrow-function
   * property, an Angular `signal()` / `computed()` field, a method of an ngrx `signalStore()` —
   * **added** to whatever prototype discovery produced.
   *
   * @remarks
   * Behaviourally identical to {@link methodsToSpyOn}; prefer this name in new code.
   */
  instanceMethodsToSpyOn?: OnlyMethodKeysOf<T>[];
  observablePropsToSpyOn?: OnlyObservablePropsOf<T>[];
  /**
   * Getters to replace with a spied accessor.
   *
   * Any string key of `T` may be named: whether a member is an accessor is decided by its
   * descriptor on the prototype, not by the type of the value it returns — and a name that has no
   * accessor there is reported at runtime, with the reason. For a **signal-valued** getter prefer
   * `mockSignalProp(service, 'state', initial)` (`/angular`): a spied getter returns `undefined`
   * until it is configured, while a real signal keeps everything downstream of it reactive.
   *
   * These names reach the *type of* the {@link AddAccessorsSpies} bag only through the `Options`
   * type argument — see {@link SpyOptions.gettersToSpyOn}; from this list alone the bag stays over
   * every key of `T`.
   */
  gettersToSpyOn?: AccessorKeysOf<T>[];
  /** Setters to replace with a spied accessor. See {@link gettersToSpyOn}. */
  settersToSpyOn?: AccessorKeysOf<T>[];
  /** Auto-discover and spy every getter/setter on the prototype chain (merged with the explicit lists). */
  autoSpyAccessors?: boolean;
  /**
   * Answer a member the prototype never named with a spy, instead of leaving it absent.
   *
   * For a **partially abstract** class — `abstract` declarations plus at least one concrete member,
   * the ordinary Angular DI-token shape. `abstract read(): string` is erased before it reaches a
   * prototype, so discovery finds only the concrete members; the empty-prototype fallback that
   * covers a *fully* abstract class does not fire, and every abstract member is missing while
   * `Spy<T>` types it as present. The read yields `undefined` and the failure lands in production
   * code as `… is not a function`.
   *
   * ```ts
   * abstract class LocalStorage {
   *   abstract read(key: string): string | null;
   *   clear(): void {}
   * }
   *
   * provideAutoSpy(LocalStorage, { fillMissing: true });
   * ```
   *
   * Opt-in, and it has to be: TypeScript erases `abstract`, so at runtime this class and a concrete
   * one are indistinguishable, and filling every unknown key by default would silence a genuine
   * typo on every class in the suite. Naming the members in {@link instanceMethodsToSpyOn} stays the
   * alternative when the list is short and worth stating.
   *
   * The one default: a class built on an ngrx `signalStore()` gets it on, since its `withMethods` /
   * `withProps` members live on the instance whatever its own body declares. `false` turns it off.
   */
  fillMissing?: boolean;
  /**
   * What each named method returns, applied as the spy is built.
   *
   * ```ts
   * providers: [provideAutoSpy(ProductsService, { returns: { getProducts: of([]) } })];
   * ```
   *
   * The alternative is a second statement in every `beforeEach` — `injectSpy(X).m.mockReturnValue(…)`
   * — and the shortcut people take instead is an exported `const` provider carrying the values,
   * which under `isolate: false` is one set of spies shared by every file that imports it.
   *
   * It is the method's default: a `calledWith(…)` chain configured afterwards still decides the value
   * for its arguments, and a later `resolveWith` / `failWith` replaces it.
   */
  returns?: MethodReturns<T>;
  /**
   * Methods that answer **the double itself** — the `returns` entry a literal cannot spell, because
   * the double does not exist yet when the configuration is written.
   *
   * ```ts
   * provideAutoSpy(QueryBuilder, { selfReturning: ['where', 'orderBy'] });
   * ```
   *
   * For a fluent call the code under test chains off, where an unconfigured link answers `undefined`
   * and the next hop throws. It is a default in the same container as {@link returns}: it counts as
   * configured under `strict`, a later `calledWith` / `mockReturnValue` still wins, and a method also
   * named in `returns` answers that value — which is how a spec overrides a registered chain.
   * `mockDeep`'s boolean `selfReturning` is the same idea for every node of a deep double.
   */
  selfReturning?: OnlyMethodKeysOf<T>[];
  /**
   * Methods whose answer is `undefined` — `returns: { m: undefined }` for a list of names, which is
   * what a `strict` double of a store with a handful of `void` commands otherwise spells out entry by
   * entry.
   *
   * ```ts
   * provideAutoSpy(CartStore, { strict: true, returnsUndefined: ['add', 'remove', 'clear'] });
   * ```
   *
   * Counts as configured under `strict`; a method also named in `returns` answers that value.
   */
  returnsUndefined?: OnlyMethodKeysOf<T>[];
  /**
   * Methods that answer a spy of the named class — `returns: { m: asInstance(createSpyFromClass(C)) }`
   * in one entry. Every call answers the same double; reach it with `innerDouble(double, 'm')`, which
   * records no call, or `asSpy(double.m())`. A `[C, config]` pair builds that spy with `config`;
   * `{ build: () => double }` answers what the function builds, called once per outer double.
   *
   * ```ts
   * provideAutoSpy(ReportFactory, { returnsClass: { create: Report } });
   * provideAutoSpy(SnackBar, { returnsClass: { open: [SnackBarRef, { returnsUndefined: ['dismiss'] }] } });
   * provideAutoSpy(MatDialog, { returnsClass: { open: { build: () => createMatDialogRef(MatDialogRef).ref } } });
   * ```
   *
   * Counts as configured under `strict`; a method also named in `returns` answers that value.
   */
  returnsClass?: MethodReturnsClass<T>;
  /**
   * Values for members that are **not** method results — an Observable property the code under test
   * subscribes to, a plain field, a signal.
   *
   * The counterpart of {@link returns}, and the symmetry that was missing: `provideAutoSpyForToken`
   * has taken property seeds since it was introduced, while the class-based factory took only
   * method configuration, so a double needing both had to be provided in one statement and finished
   * in another. Seeded last, so a member named here wins over anything discovery or
   * `observablePropsToSpyOn` produced for the same key.
   *
   * ```ts
   * provideAutoSpy(FavoritesService, {
   *   overrides: { savedItemsChanged$: of(undefined), favoriteItems: [] },
   *   returns: { load: of([]) },
   * });
   * ```
   *
   * A seeded value is stored exactly as written and is **not** a spy — that is the difference from
   * `returns`, which configures the spy the factory built. Seed a real `Subject` here when the spec
   * drives the stream itself; name the method in `returns` when it should stay assertable.
   *
   * A plain function seeded on a method is the exception: it becomes that method's spy, running the
   * function until the test configures the spy, so the calls stay assertable as `Spy<T>` promises.
   * A `vi.fn()`, a spy, a signal or a class is kept as seeded.
   */
  overrides?: DeepPartial<T>;
  /**
   * Materialize each method spy on first access instead of building all of them up front.
   *
   * **Unset, the width of the class decides.** Below 8 methods it means `true`: an
   * `Object.defineProperty` accessor per method, replaced by a plain spy on first read. From 8 methods
   * it means `'proxy'`: the double is a `Proxy` that answers every method name from one set per class
   * and defines nothing until a method is read. The accessor path's first read drops the double into a
   * property dictionary as wide as the class; the proxy never does, so at 8–16 methods it is ~1.4 kB
   * against ~2.1 kB with one method called, and at 45 methods ~1.4 kB against ~4.4 kB, built 2–6×
   * faster. The width is the number of methods the double spies, after `onlyMethodsToSpyOn` narrows
   * it and `methodsToSpyOn` / `instanceMethodsToSpyOn` add to it.
   *
   * What a wide class's proxy double changes, and the reason to pass `lazySpies: true`: every read of
   * a member pays a trap (~20 ns); `util.types.isProxy` is `true`; `console.log` shows only the
   * methods already read; `vi.spyOn` on an unread method returns the double's own spy, so
   * `mockRestore()` resets it; `Object.create(double).method` builds on the double; an untouched
   * double is ~100 B heavier. Snapshots, `toEqual`, `Object.keys` and spread are unchanged.
   *
   * `false` builds every spy up front; use it when a spec inspects the methods through property
   * descriptors. Explicit `true`, `false` and `'proxy'` apply at any width.
   * `docs-site/core/performance.md` has the measurements.
   */
  lazySpies?: boolean | 'proxy';
}

/**
 * The configuration `createSpyFromInstance` takes: {@link ClassSpyConfiguration}, plus the one option
 * that only makes sense when a real object is being patched.
 */
export interface InstanceSpyConfiguration<T> extends ClassSpyConfiguration<T> {
  /**
   * Record every call, but run the real method until the test configures that method.
   *
   * ```ts
   * const users = createSpyFromInstance(TestBed.inject(UserService), { passthrough: true });
   *
   * await component.save(); // the real UserService.save ran, and was recorded
   * expect(users.save).toHaveBeenCalledWith({ id: 1 });
   *
   * users.load.resolveWith([]); // only load is a double now
   * ```
   *
   * With `true`, any configuration takes over the **whole** method — `calledWith`, `resolveWith`, `returns`,
   * `mockReturnValue` — and `resetAutoSpy` hands it back to the real one. The real method runs
   * with the instance as `this`. Contradicts an explicit `strict: true` or `onUnstubbedCall` on the
   * same call, which throws; a suite-wide `strict` or a registered one yields to it.
   * Use `'unmatched'` to keep calling the original on lenient `calledWith` misses without a configured default.
   */
  passthrough?: boolean | 'unmatched' | undefined;
}
