/**
 * Observable-returning spy helpers.
 *
 * Attaches `nextWith` / `nextWithValues` / `throwWith` / `complete` / … to
 * function spies, `calledWith` objects and observable properties, all backed by
 * a controllable `ReplaySubject`.
 */
// The operators come from the root entry, not `rxjs/operators`: rxjs 7.2 re-exported them there and
// rxjs 8 drops the deep path entirely, so the legacy specifier would break a consumer on 8.
import {
  EMPTY,
  Observable,
  ReplaySubject,
  Subject,
  concatMap,
  defer,
  delay,
  from,
  map,
  merge,
  of,
  switchMap,
  take,
  takeUntil,
  throwError,
  timer,
} from 'rxjs';

import { REPLAY_BUFFER_SIZE } from './constants';
import * as DOCS_LINKS from './docs-links';
import type { CalledWithObject, ReturnValueContainer } from './internal-types';
import { withDocs } from './message-link';
import { misconfigurationThrows, reportMisconfiguration } from './misconfiguration';
import type { ObservablePropertySpyMethods } from './observable-method-types';
import { type ObservableStream, type UnfedSubscriptionListener } from './observable-support';
import { attachHelpers, decorate, detachedHelperError } from './spy-decoration';
import { hooksOf, markAsStream } from './spy-mark';
import type { ValueConfig, ValueConfigPerCall } from './types';
import { isCompleteConfig, isErrorConfig, isNextValueConfig } from './value-config-guards';

function createReplaySubject<T>(): ReplaySubject<T> {
  return new ReplaySubject<T>(REPLAY_BUFFER_SIZE);
}

/**
 * Turn a sequence of `ValueConfig`s into an observable that emits values,
 * errors and completion in order — while still forwarding anything pushed onto
 * `subject` until an explicit `{ complete: true }` entry is reached.
 */
function mergeSubjectWithDefaultValues<T>(subject: ReplaySubject<T>, valuesConfigs: ValueConfig<T>[]): Observable<T> {
  // Per subscription: a shared notifier closed the subject branch of every subscriber at the first one's completion.
  return defer(() => mergeOnce(subject, valuesConfigs));
}

function mergeOnce<T>(subject: ReplaySubject<T>, valuesConfigs: ValueConfig<T>[]): Observable<T> {
  const onCompleteSubject = new ReplaySubject<void>(REPLAY_BUFFER_SIZE);

  const results$ = from(valuesConfigs).pipe(
    concatMap((config) => {
      if (isCompleteConfig(config) && config.complete) {
        const completion$: Observable<unknown> = config.delay ? timer(config.delay) : of(undefined);

        return completion$.pipe(
          switchMap(() => {
            onCompleteSubject.next();

            return EMPTY;
          }),
        );
      }

      if (isNextValueConfig(config)) {
        return config.delay ? of(config.value).pipe(delay(config.delay)) : of(config.value);
      }

      if (isErrorConfig(config)) {
        return config.delay
          ? timer(config.delay).pipe(switchMap(() => throwError(() => config.errorValue)))
          : throwError(() => config.errorValue);
      }

      return EMPTY;
    }),
    takeUntil(onCompleteSubject),
  );

  return merge(results$, subject.pipe(takeUntil(onCompleteSubject)));
}

/**
 * The backing subject of one observable target, created on first use and replaced after it closes.
 *
 * A class with two fields rather than a closure over two variables: every function spy the rxjs
 * layer touches used to allocate the handle as an object plus three closures, on top of six more
 * closures for the helpers themselves — a dozen objects per method a spec called, before the mock.
 * The targets below extend it, so a function spy's whole observable state is one object.
 *
 * `terminated` is tracked here rather than read off the subject, because rxjs's own `isStopped` is
 * deprecated — but the three helpers are *not* the only things that can close it. `returnSubject()`
 * hands the same subject to the spec, and AGENTS.md offers it "for anything the helpers miss", so a
 * spec that calls `subject.complete()` itself used to leave this flag saying `false`: the next
 * `nextWith(2)` then pushed into a dead subject and the value was silently lost. The subject
 * therefore reports its own closing, through its two closing methods rather than through an extra
 * subscription — a subscriber would make every subject `observed` for ever, which is the thing
 * specs read to check that a component unsubscribed.
 */
abstract class ObservableTarget<T> {
  subject: ReplaySubject<T> | undefined = undefined;
  terminated = false;
  /** The subject buffers a `nextWith` value, which every later subscriber is replayed first. */
  holdsValue = false;
  #warnedAboutStaleValue = false;
  /** The `nextWithValues` stream still built on the current subject, which `returnSubject()` must keep. */
  #configured: { over: ReplaySubject<T>; stream: Observable<T> } | undefined = undefined;
  #pendingSubjects: Set<ReplaySubject<T>> | undefined;

  get(): ReplaySubject<T> {
    if (!this.subject || this.terminated) {
      this.subject = this.#selfReporting(createReplaySubject<T>());
      this.terminated = false;
      this.holdsValue = false;
    }

    return this.subject;
  }

  /** The same subject, with `complete()` and `error()` reporting back here whoever calls them. */
  #selfReporting(subject: ReplaySubject<T>): ReplaySubject<T> {
    const { complete, error } = subject;

    subject.complete = (): void => {
      this.terminate(subject);
      complete.call(subject);
    };

    subject.error = (reason: unknown): void => {
      this.terminate(subject);
      error.call(subject, reason);
    };

    return subject;
  }

  terminate(subject: ReplaySubject<T>): void {
    if (subject === this.subject) {
      this.terminated = true;
      this.onTerminate();
    }
  }

  protected onTerminate(): void {
    // Only properties have pushes to cancel.
  }

  reset(): void {
    this.subject = undefined;
    this.terminated = false;
    this.holdsValue = false;
    this.#configured = undefined;
  }

  #hasSubscriber(subject: ReplaySubject<T>): boolean {
    return subject.observed === true || this.#pendingSubjects?.has(subject) === true;
  }

  publishValues(valuesConfigs: ValueConfig<T>[]): void {
    // A buffer with no current or pending subscriber would replay after the new cold values.
    if (this.holdsValue && this.subject && !this.#hasSubscriber(this.subject)) {
      this.reset();
    }

    const over = this.get();
    const stream = new Observable<T>((subscriber) => {
      // The cold branch emits before the subject branch attaches.
      const pending = (this.#pendingSubjects ??= new Set());
      const wasPending = pending.has(over);
      pending.add(over);

      try {
        return mergeOnce(over, valuesConfigs).subscribe(subscriber);
      } finally {
        if (!wasPending) {
          pending.delete(over);
        }
      }
    });

    this.#configured = { over, stream };
    this.publish(stream);
  }

  publishSubject(subject: ReplaySubject<T>): void {
    this.#configured = undefined;
    this.publish(subject);
  }

  /** What `returnSubject()` publishes: the configured values over `subject` when they are built on it. */
  streamOver(subject: ReplaySubject<T>): Observable<T> {
    return this.#configured?.over === subject ? this.#configured.stream : subject;
  }

  /** What a report calls this stream: `Class.member` where it is known. */
  abstract label(): string;

  /**
   * `throwWith` over a buffered `nextWith` value with nobody subscribed: no subscriber is told
   * "emit, then fail" — the next one is replayed the stale value ahead of the error.
   */
  failingOverStaleValue(): void {
    if (!this.subject || !this.holdsValue || this.terminated || this.#hasSubscriber(this.subject)) {
      return;
    }

    if (this.#warnedAboutStaleValue && !misconfigurationThrows()) {
      return;
    }

    this.#warnedAboutStaleValue = true;

    const name = this.label();

    reportMisconfiguration(
      withDocs(
        `[vitest-auto-spy] ${name}.throwWith() ran on a stream that still holds a value from an earlier nextWith() and has no ` +
          'subscriber, so the next one gets that value first and the error after it — the code under test runs its success ' +
          'branch on stale data. Seed a request/response method (HTTP, IPC) with nextOneTimeWith(), which completes and lets a ' +
          'later throwWith() start a fresh stream, or call resetAutoSpy() on the spy before throwWith(). When "emit, then fail" ' +
          'is the point, say it in one call: nextWithValues([{ value }, { errorValue }]).',
        DOCS_LINKS.requestMethods,
      ),
    );
  }

  /**
   * Called before `nextWithValues` replaces the published stream, for a target that has to say
   * something about the subscribers already on the old one.
   */
  replacingStream(): void {
    // Nothing to say for a function spy or a `calledWith` chain: their stream is read per call.
  }

  /** Where a configured stream goes: the spy's return container, a `calledWith` slot, or a prop's published stream. */
  abstract publish(stream: Observable<T>): void;
}

/** What `nextWithPerCall` needs on top: the container it fills, and a hook for a target that has to register it. */
interface PerCallTarget {
  readonly container: ReturnValueContainer;
  configured(): void;
}

/** How a helper finds its target from `this` — a closure over one target, or a lookup through the spy's mark. */
type Resolve<Self, Target> = (self: Self, helper: string) => Target;

/** Publish the terminal stream before notifying subscribers, which may configure a new one. */
function closeAndPublish<T>(target: ObservableTarget<T>, close: (subject: ReplaySubject<T>) => void): void {
  const subject = target.get();
  target.publishSubject(subject);
  target.terminate(subject);
  close(subject);
}

/**
 * The six stream helpers, written against `this` and built once per *resolver*.
 *
 * On a function spy the resolver reads the spy's state through its mark, so one set of six
 * functions serves every spy in the run and materialising a method allocates none of them. A
 * `calledWith` chain and an observable prop still get a set each, because their resolver closes
 * over the one target — a chain is configuration built on demand, and a class has a handful of
 * observable props, so there is nothing to save there.
 */
function observableHelpers<Self, T>(
  resolve: Resolve<Self, ObservableTarget<T>>,
): {
  nextWith(this: Self, value: T): void;
  nextOneTimeWith(this: Self, value: T): void;
  nextWithValues(this: Self, valuesConfigs: ValueConfig<T>[]): void;
  throwWith(this: Self, value: unknown): void;
  complete(this: Self): void;
  returnSubject(this: Self): ReplaySubject<T>;
} {
  return {
    nextWith(this: Self, value: T): void {
      const target = resolve(this, 'nextWith');
      const subject = target.get();
      target.holdsValue = true;
      target.publishSubject(subject);
      subject.next(value);
    },
    nextOneTimeWith(this: Self, value: T): void {
      closeAndPublish(resolve(this, 'nextOneTimeWith'), (subject) => {
        subject.next(value);
        subject.complete();
      });
    },
    nextWithValues(this: Self, valuesConfigs: ValueConfig<T>[]): void {
      if (valuesConfigs.length === 0) {
        return;
      }

      const target = resolve(this, 'nextWithValues');

      target.replacingStream();
      target.publishValues(valuesConfigs);
    },
    throwWith(this: Self, value: unknown): void {
      const target = resolve(this, 'throwWith');

      target.failingOverStaleValue();
      closeAndPublish(target, (subject) => subject.error(value));
    },
    complete(this: Self): void {
      closeAndPublish(resolve(this, 'complete'), (subject) => subject.complete());
    },
    returnSubject(this: Self): ReplaySubject<T> {
      const target = resolve(this, 'returnSubject');
      const subject = target.get();
      target.publish(target.streamOver(subject));

      return subject;
    },
  };
}

function clearPreviousConfig(container: ReturnValueContainer): void {
  container._isRejectedPromise = false;
  container._isThrown = false;
  container.valuesPerCalls = undefined;
}

function buildPerCallObservable<T>(replaySubject: ReplaySubject<T>, config: ValueConfigPerCall<T>): Observable<T> {
  let observable: Observable<T> = replaySubject.asObservable();

  if (config.delay) {
    observable = observable.pipe(delay(config.delay));
  }

  if (!config.doNotComplete) {
    observable = observable.pipe(take(1));
  }

  return observable;
}

/** `nextWithPerCall`, written against `this` like the six above — see {@link observableHelpers}. */
function nextWithPerCallHelper<Self, T>(
  resolve: Resolve<Self, PerCallTarget>,
): { nextWithPerCall(this: Self, valueConfigsPerCall?: ValueConfigPerCall<T>[]): ReplaySubject<T>[] } {
  return {
    nextWithPerCall(this: Self, valueConfigsPerCall: ValueConfigPerCall<T>[] = []): ReplaySubject<T>[] {
      const returnedSubjects: ReplaySubject<T>[] = [];

      if (valueConfigsPerCall.length === 0) {
        return returnedSubjects;
      }

      const target = resolve(this, 'nextWithPerCall');
      const valuesPerCalls: ReturnValueContainer['valuesPerCalls'] = [];
      valueConfigsPerCall.forEach((config) => {
        const replaySubject = createReplaySubject<T>();
        replaySubject.next(config.value);
        returnedSubjects.push(replaySubject);

        valuesPerCalls.push({ wrappedValue: buildPerCallObservable(replaySubject, config) });
      });
      clearPreviousConfig(target.container);
      target.container.valuesPerCalls = valuesPerCalls;

      target.configured();

      return returnedSubjects;
    },
  };
}

/**
 * A function spy's observable state: the subject handle and the spy's own return container, in one
 * object. Reached from `this` through the spy's mark, so it costs no property of its own on the
 * spy; `reset` — inherited — is what `resetAutoSpy` calls to drop the buffered subject.
 */
class SpyObservableState<T> extends ObservableTarget<T> implements ObservableStream, PerCallTarget {
  readonly container: ReturnValueContainer;
  readonly #name: string;

  constructor(container: ReturnValueContainer, name: string) {
    super();
    this.container = container;
    this.#name = name;
  }

  label(): string {
    return this.#name;
  }

  publish(stream: Observable<T>): void {
    clearPreviousConfig(this.container);
    this.container.value = stream;
  }

  configured(): void {
    // The spy's own container is what its dispatch already reads; there is nothing to register.
  }
}

/** The observable state behind `this`, for a helper installed on a function spy. */
function spyObservableStateOf(self: unknown, helper: string): SpyObservableState<unknown> {
  const hooks = typeof self === 'function' || (typeof self === 'object' && self !== null) ? hooksOf(self) : undefined;
  const state = hooks?.observable;

  if (state instanceof SpyObservableState) {
    hooks?.configuringDefault?.(helper);

    return state;
  }

  throw detachedHelperError(helper);
}

/** One set for every function spy in the run — see {@link observableHelpers}. `@__PURE__` keeps it out of entries that build no spy. */
const SPY_OBSERVABLE_HELPERS = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ observableHelpers<unknown, unknown>(spyObservableStateOf),
  /* @__PURE__ */ nextWithPerCallHelper<unknown, unknown>(spyObservableStateOf),
);

export function addObservableHelpersToFunctionSpy(spyFunction: object): void {
  attachHelpers(spyFunction, SPY_OBSERVABLE_HELPERS);
}

export function createFunctionSpyStream(valueContainer: ReturnValueContainer, name = 'this spy'): ObservableStream {
  return new SpyObservableState(valueContainer, name);
}

/** A `calledWith` chain's observable target: its own container, registered for the chain's arguments once configured. */
class ChainObservableTarget<T> extends ObservableTarget<T> implements PerCallTarget {
  readonly container: ReturnValueContainer = { value: undefined };

  readonly #calledWithObject: CalledWithObject;
  readonly #calledWithArgs: unknown[];

  constructor(calledWithObject: CalledWithObject, calledWithArgs: unknown[]) {
    super();
    this.#calledWithObject = calledWithObject;
    this.#calledWithArgs = calledWithArgs;
  }

  publish(stream: Observable<T>): void {
    clearPreviousConfig(this.container);
    this.container.value = stream;
    this.configured();
  }

  label(): string {
    return 'this calledWith() chain';
  }

  configured(): void {
    this.#calledWithObject.argsToValuesMap.set(this.#calledWithArgs, this.container);
  }
}

export function addObservableHelpersToCalledWithObject(calledWithObject: CalledWithObject, calledWithArgs: unknown[]): void {
  const target = new ChainObservableTarget<unknown>(calledWithObject, calledWithArgs);
  const resolve = (): ChainObservableTarget<unknown> => target;

  decorate(calledWithObject, {
    ...observableHelpers<CalledWithObject, unknown>(resolve),
    ...nextWithPerCallHelper<CalledWithObject, unknown>(resolve),
  });
}

export function createObservableWithValues<T>(valuesConfigs: ValueConfig<T>[]): Observable<T>;
export function createObservableWithValues<T>(
  valuesConfigs: ValueConfig<T>[],
  config: { returnSubject: true },
): { values$: Observable<T>; subject: ReplaySubject<T> };
export function createObservableWithValues<T>(
  valuesConfigs: ValueConfig<T>[],
  config?: { returnSubject: boolean },
): Observable<T> | { values$: Observable<T>; subject: ReplaySubject<T> } {
  const subject = createReplaySubject<T>();
  const values$ = mergeSubjectWithDefaultValues(subject, valuesConfigs);

  return config?.returnSubject ? { values$, subject } : values$;
}

/** Create an observable property spy (deferred subscription to a controllable subject). */
/**
 * An observable prop's target: the currently-published stream. It starts as the backing subject,
 * but `nextWithValues` swaps in a merged observable; `defer` re-reads it on each subscription, so
 * late reconfiguration is honoured — and it re-reads the *subject* too, so a `nextWith` after a
 * `complete()` publishes the fresh subject rather than pushing into the closed one.
 */
class PropObservableTarget<T> extends ObservableTarget<T> {
  published$: Observable<T> = defer(() => this.get());
  fed = false;
  #warnedAboutLateValues = false;
  #stopPush: Subject<void> | undefined;
  readonly #name: string | undefined;

  constructor(name?: string) {
    super();
    this.#name = name;
  }

  publish(stream: Observable<T>): void {
    this.published$ = stream;
    this.fed = true;
  }

  pushValues(valuesConfigs: ValueConfig<T>[]): void {
    if (valuesConfigs.length === 0) {
      return;
    }

    const subject = this.get();
    this.publishSubject(subject);
    const stop = (this.#stopPush ??= new Subject<void>());

    from(valuesConfigs)
      .pipe(
        concatMap((config) => {
          let emit: () => void;

          if (isCompleteConfig(config) && config.complete) {
            emit = (): void => subject.complete();
          } else if (isNextValueConfig(config)) {
            emit = (): void => {
              this.holdsValue = true;
              subject.next(config.value);
            };
          } else if (isErrorConfig(config)) {
            emit = (): void => subject.error(config.errorValue);
          } else {
            return EMPTY;
          }

          return config.delay ? timer(config.delay).pipe(map(() => emit)) : of(emit);
        }),
        takeUntil(stop),
      )
      .subscribe((emit) => emit());
  }

  protected override onTerminate(): void {
    this.#cancelPushes();
  }

  #cancelPushes(): void {
    const stop = this.#stopPush;
    this.#stopPush = undefined;
    stop?.next();
  }

  /** `resetAutoSpy` drops the buffered value and the published stream, as it does for a function spy. */
  override reset(): void {
    this.#cancelPushes();
    super.reset();
    this.published$ = defer(() => this.get());
    this.fed = false;
  }

  clear(): void {
    // Nothing recorded: what a prop spy holds is configuration, which only a reset drops.
  }

  label(): string {
    return this.#name ?? 'this observable property';
  }

  /**
   * `nextWithValues` publishes a *new* stream, and `defer` only re-reads it for the next
   * subscription — so a component that subscribed in `ngOnInit` sees nothing, with no error and no
   * timeout unless the spec also awaits an emission. Its siblings do not have the problem: they
   * push into the subject everyone is already on. Said once per property, and only when there is
   * somebody to miss it.
   */
  override replacingStream(): void {
    if (this.subject?.observed !== true || (this.#warnedAboutLateValues && !misconfigurationThrows())) {
      return;
    }

    this.#warnedAboutLateValues = true;

    const property = this.label();

    reportMisconfiguration(
      withDocs(
        `[vitest-auto-spy] ${property}.nextWithValues() ran after something subscribed to ${property}, and it publishes a ` +
          'new stream that subscriber never sees — these values will not reach it. Call nextWithValues() before the code ' +
          'under test subscribes, or push into the stream it holds with nextWith().',
        DOCS_LINKS.nextWithValuesLate,
      ),
    );
  }
}

export function createObservablePropSpy<T>(
  onUnfedSubscription?: UnfedSubscriptionListener,
  name?: string,
): Observable<T> & ObservablePropertySpyMethods<T> {
  const target = new PropObservableTarget<T>(name);
  const helpers = observableHelpers<Observable<T>, T>(() => target);
  let active = 0;
  const observableSpy = decorate(
    new Observable<T>((subscriber) => {
      if (onUnfedSubscription && !target.fed) {
        onUnfedSubscription(() => !target.fed);
      }

      active += 1;

      const inner = target.published$.subscribe(subscriber);

      return (): void => {
        active -= 1;
        inner.unsubscribe();
      };
    }),
    {
      ...helpers,
      nextWithValues(this: Observable<T>, valuesConfigs: ValueConfig<T>[], options?: { mode: 'push' }): void {
        if (options?.mode === 'push') {
          target.pushValues(valuesConfigs);
        } else {
          helpers.nextWithValues.call(this, valuesConfigs);
        }
      },
      subscriberCount: (): number => active,
    },
  );

  markAsStream(observableSpy, target);

  return observableSpy;
}
