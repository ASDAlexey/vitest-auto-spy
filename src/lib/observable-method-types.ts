import type { ObservablePropSpyMethods, SubjectOf, ValueConfig } from './types';

export interface ObservableStreamMethods<T> {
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
   * {@link returnSubject} when the spec drives the stream itself, `nextWithPerCall` on methods when
   * each call needs its own stream.
   */
  nextWith(value?: T): void;
  /** Emit one value then complete. */
  nextOneTimeWith(value?: T): void;
  throwWith(value: unknown): void;
  complete(): void;
  returnSubject(): SubjectOf<T>;
}

export interface ObservablePropertySpyMethods<T> extends ObservableStreamMethods<T>, ObservablePropSpyMethods {
  /** Use `{ mode: 'push' }` to run the sequence on the backing subject. */
  nextWithValues(valuesConfigs: ValueConfig<T>[], options?: { mode: 'push' }): void;
}
