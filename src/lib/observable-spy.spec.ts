/**
 * A function spy owns one return-value container for its whole life, and the promise helpers
 * publish onto it flags (`_isRejectedPromise`, `valuesPerCalls`) that the dispatcher reads *before*
 * the plain value. These specs pin that the observable helpers take those leftovers down when they
 * publish, so the configuration written last is the one that answers — `rejectWith` used to win
 * forever, silently ignoring every `nextWith` after it.
 */
import { type Observable, firstValueFrom, of, take, tap } from 'rxjs';
import { beforeAll, describe, expect, it, vi } from 'vitest';

import { createAutoMock } from './auto-mock';
import { createSpyFromClass } from './create-spy-from-class';
import { createSpyFromInstance } from './create-spy-from-instance';
import { advanceTimers, withFakeTimers } from './fake-timers';
import { createFunctionSpy } from './function-spy';
import { setMisconfigurationReaction } from './misconfiguration';
import { registerMockAdapter } from './mock-adapter';
import {
  addObservableHelpersToCalledWithObject,
  addObservableHelpersToFunctionSpy,
  createFunctionSpyStream,
  createObservablePropSpy,
  createObservableWithValues,
} from './observable-spy';
import { registerObservableSupport } from './observable-support';
import { mockValueProp } from './prop-mock';
import { clearAutoSpy, resetAutoSpy } from './reset-auto-spy';
import { vitestMockAdapter } from './vitest-adapter';

beforeAll(() => {
  registerMockAdapter(vitestMockAdapter);
  registerObservableSupport({
    addToFunctionSpy: addObservableHelpersToFunctionSpy,
    streamForFunctionSpy: createFunctionSpyStream,
    addToCalledWithObject: addObservableHelpersToCalledWithObject,
    createPropSpy: createObservablePropSpy,
  });
});

/** The promise helpers sit on every function spy; the typed surface only exposes them on a promise-returning one. */
interface PromiseHelpers {
  rejectWith(value?: unknown): void;
  resolveWithPerCall(configs: { delay?: number; value: unknown }[]): void;
}

/** A spy of a method the specs configure through both the promise and the observable helpers. */
function createMixedSpy(): PromiseHelpers & ReturnType<typeof createFunctionSpy<() => Observable<string>>> {
  return createFunctionSpy<() => Observable<string>>('load') as PromiseHelpers &
    ReturnType<typeof createFunctionSpy<() => Observable<string>>>;
}

describe('observable helpers, publishing over a previous configuration', () => {
  it('lets nextWith override an earlier rejectWith instead of being ignored', async () => {
    const load = createMixedSpy();

    load.rejectWith(new Error('stale'));
    load.nextWith('fresh');

    await expect(firstValueFrom(load())).resolves.toBe('fresh');
  });

  it('lets nextWith override an earlier per-call batch', async () => {
    const load = createMixedSpy();

    load.resolveWithPerCall([{ value: 'stale' }]);
    load.nextWith('fresh');

    await expect(firstValueFrom(load())).resolves.toBe('fresh');
  });

  it('lets nextWithPerCall override an earlier rejectWith', async () => {
    const load = createMixedSpy();

    load.rejectWith(new Error('stale'));
    load.nextWithPerCall([{ value: 'fresh' }]);

    await expect(firstValueFrom(load())).resolves.toBe('fresh');
  });

  it('keeps both a function and its calledWith chain configured when nextWithPerCall is called without arguments', async () => {
    const load = createFunctionSpy<(id: number) => Observable<string>>('load');
    const chain = load.calledWith(1);
    load.nextWithPerCall([{ value: 'default' }]);
    chain.nextWithPerCall([{ value: 'matching' }]);

    expect(load.nextWithPerCall()).toEqual([]);
    expect(chain.nextWithPerCall()).toEqual([]);
    await expect(firstValueFrom(load(2))).resolves.toBe('default');
    await expect(firstValueFrom(load(1))).resolves.toBe('matching');
  });

  it('does the same on a calledWith chain, which reuses one container across its own helpers', async () => {
    const load = createMixedSpy();
    const chain = load.calledWith();

    chain.nextWithPerCall([{ value: 'stale' }]);
    chain.nextWith('fresh');

    await expect(firstValueFrom(load())).resolves.toBe('fresh');
  });
});

describe('the backing subject does not outlive the configuration that filled it', () => {
  class AccountService {
    createTransition(): Observable<string> {
      throw new Error('not implemented in the double');
    }
  }

  /** Everything one subscription saw, without an `expect` inside a `subscribe` callback. */
  function record(source$: Observable<string>): { values: string[]; error?: unknown; completed: boolean } {
    const seen: { values: string[]; error?: unknown; completed: boolean } = { values: [], completed: false };

    source$.subscribe({
      next: (value) => seen.values.push(value),
      error: (error) => (seen.error = error),
      complete: () => (seen.completed = true),
    });

    return seen;
  }

  it.each(['completion', 'error'] as const)('keeps push configuration made from the %s callback', (terminal) => {
    const items$ = createObservablePropSpy<string>();
    const onTerminal = (): void => items$.nextWithValues([{ value: 'fresh' }], { mode: 'push' });
    const original = items$.subscribe({ complete: onTerminal, error: onTerminal });

    if (terminal === 'completion') {
      items$.complete();
    } else {
      items$.throwWith(new Error('closed'));
    }

    expect(original.closed).toBe(true);
    expect(record(items$)).toEqual({ values: ['fresh'], completed: false });
  });

  it('keeps a fresh configuration made from the one-shot value callback', () => {
    const load = createSpyFromClass(AccountService).createTransition;
    const source$ = load.returnSubject();
    const original = record(source$);
    source$.pipe(take(1)).subscribe(() => load.nextWith('fresh'));

    load.nextOneTimeWith('last');

    expect(original).toEqual({ values: ['last'], completed: true });
    expect(record(load())).toEqual({ values: ['fresh'], completed: false });
  });

  it('keeps a cold configuration made from a nextWith callback', () => {
    const load = createSpyFromClass(AccountService).createTransition;
    load
      .returnSubject()
      .pipe(take(1))
      .subscribe(() => load.nextWithValues([{ value: 'fresh' }]));

    load.nextWith('old');
    load.returnSubject();

    expect(record(load()).values).toEqual(['fresh', 'old']);
  });

  it.each(['complete', 'error'] as const)('does not let a stale subject %s the current chain', (terminal) => {
    const load = createSpyFromClass(AccountService).createTransition;
    const chain = load.calledWith();
    chain.nextWith('stale');
    const stale = chain.returnSubject();
    chain.nextWithValues([{ value: 'initial' }]);
    const current = record(load());

    if (terminal === 'complete') {
      stale.complete();
    } else {
      stale.error(new Error('stale'));
    }
    chain.nextWith('live');

    expect(current).toEqual({ values: ['initial', 'live'], completed: false });
  });

  it('does not replay a previous configuration ahead of a `throwWith`', () => {
    // The quietest defect this library has had: the `ReplaySubject(1)` was created once per spy and
    // kept its buffer for the life of the spy, so a value configured for one test arrived first in
    // the next one — the code under test walked the SUCCESS branch on stale data, and the failure
    // the test was written for came one emission late, if at all.
    const service = createSpyFromClass(AccountService);
    const failure = new Error('boom');

    service.createTransition.nextWith('uri://stale');
    resetAutoSpy(service);
    service.createTransition.throwWith(failure);

    const seen = record(service.createTransition());

    expect(seen.values).toEqual([]);
    expect(seen.error).toBe(failure);
  });

  it('starts a new stream after `throwWith` closed the old one', () => {
    // `error()` and `complete()` close a Subject permanently, so every later `nextWith` pushed into
    // a dead subject and emitted nothing at all — silence where the spec had configured a value.
    const service = createSpyFromClass(AccountService);

    service.createTransition.throwWith(new Error('boom'));
    service.createTransition.nextWith('uri://after');

    expect(record(service.createTransition()).values).toEqual(['uri://after']);
  });

  it('starts a new stream after `complete()` too', () => {
    const service = createSpyFromClass(AccountService);

    service.createTransition.complete();
    service.createTransition.nextWith('uri://after');

    expect(record(service.createTransition()).values).toEqual(['uri://after']);
  });

  it('starts a new stream after `nextOneTimeWith`, which completes as well', () => {
    const service = createSpyFromClass(AccountService);

    service.createTransition.nextOneTimeWith('first');
    service.createTransition.nextOneTimeWith('second');

    expect(record(service.createTransition()).values).toEqual(['second']);
  });

  it('keeps "emit, then fail" working inside one test', () => {
    // The sequence the fix must not break: within a test both calls are one story, and only a
    // reset (or a terminal call) starts a new one.
    const service = createSpyFromClass(AccountService);
    const failure = new Error('later');
    const restore = mockValueProp(console, 'warn', () => undefined);

    try {
      service.createTransition.nextWith('a');
      service.createTransition.throwWith(failure);
    } finally {
      restore();
    }

    const seen = record(service.createTransition());

    expect(seen.values).toEqual(['a']);
    expect(seen.error).toBe(failure);
  });

  it('does the same for an observable property spy', () => {
    class Store {
      products$!: Observable<string>;
    }

    const store = createSpyFromClass(Store, { observablePropsToSpyOn: ['products$'] });

    store.products$.complete();
    store.products$.nextWith('after');

    expect(record(store.products$).values).toEqual(['after']);
  });

  it('starts a new stream after a spec closed the subject it was handed', () => {
    // `returnSubject()` hands the same subject to the spec, and AGENTS.md offers it "for anything
    // the helpers miss". A `complete()` called on it left the target believing the stream was open,
    // so the next `nextWith` pushed into a dead subject and its value was lost without a word.
    const service = createSpyFromClass(AccountService);

    service.createTransition.returnSubject().complete();
    service.createTransition.nextWith('uri://after');

    expect(record(service.createTransition()).values).toEqual(['uri://after']);
  });

  it('starts a new stream after a spec errored the subject it was handed', () => {
    const service = createSpyFromClass(AccountService);

    service.createTransition.returnSubject().error(new Error('closed by the spec'));
    service.createTransition.nextWith('uri://after');

    const seen = record(service.createTransition());

    expect(seen.values).toEqual(['uri://after']);
    expect(seen.error).toBeUndefined();
  });
});

describe('throwWith over a value nextWith left in the buffer', () => {
  class AccountService {
    createTransition(): Observable<string> {
      throw new Error('not implemented in the double');
    }
  }

  class Feed {
    items$!: Observable<number>;
  }

  /** Runs `act` with `console.warn` captured, and returns what it printed. */
  function warningsOf(act: () => void): string[] {
    const warnings: string[] = [];
    const restore = mockValueProp(console, 'warn', (line: string) => {
      warnings.push(line);
    });

    try {
      act();
    } finally {
      restore();
    }

    return warnings;
  }

  it('warns once that the next subscriber is replayed the stale value ahead of the error', () => {
    // The beforeEach shape: a success seeded for every test, the failure configured in one of them.
    const service = createSpyFromClass(AccountService);

    const warnings = warningsOf(() => {
      service.createTransition.nextWith('seeded');
      service.createTransition.throwWith(new Error('first'));
      service.createTransition.nextWith('again');
      service.createTransition.throwWith(new Error('second'));
    });

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatch(
      /^\[vitest-auto-spy\] createTransition\.throwWith\(\) ran on a stream that still holds a value from an earlier nextWith\(\) and has no subscriber/,
    );
    expect(warnings[0]).toContain('nextOneTimeWith()');
    expect(warnings[0]).toContain('resetAutoSpy() on the spy');
    expect(warnings[0]).toContain('nextWithValues([{ value }, { errorValue }])');
    expect(warnings[0]).toMatch(/\nDocs: \S+\/runtimes\/rxjs#a-request-method-answers-once-nextonetimewith$/);
  });

  it('names the class on a strict double, and throws on every call under the throw grade', () => {
    const service = createSpyFromClass(AccountService, { strict: true });

    setMisconfigurationReaction('throw');

    try {
      service.createTransition.nextWith('seeded');
      expect(() => service.createTransition.throwWith(new Error('x'))).toThrow(
        '[vitest-auto-spy] AccountService.createTransition.throwWith() ran on a stream',
      );
      service.createTransition.nextWith('seeded');
      expect(() => service.createTransition.throwWith(new Error('y'))).toThrow('AccountService.createTransition.throwWith()');
    } finally {
      setMisconfigurationReaction(undefined);
    }
  });

  it('stays quiet when a subscriber is on the stream, which is told "emit, then fail" as it happens', () => {
    const service = createSpyFromClass(AccountService);
    const values: string[] = [];
    const failure = new Error('later');
    let error: unknown;

    const warnings = warningsOf(() => {
      service.createTransition.nextWith('a');
      service.createTransition().subscribe({ next: (value) => values.push(value), error: (reason: unknown) => (error = reason) });
      service.createTransition.throwWith(failure);
    });

    expect(warnings).toEqual([]);
    expect(values).toEqual(['a']);
    expect(error).toBe(failure);
  });

  it('lets a pending cold subscriber trigger a live value and an error in strict mode', () => {
    const load = createSpyFromClass(AccountService, { strict: true }).createTransition;
    const events: unknown[] = [];
    const failure = new Error('later');
    load.nextWithValues([{ value: 'cold' }]);
    setMisconfigurationReaction('throw');

    try {
      load()
        .pipe(
          tap((value) => {
            events.push(value);
            if (value === 'cold') {
              load.nextWith('live');
              load.throwWith(failure);
            }
          }),
        )
        .subscribe({ error: (error: unknown) => events.push(error) });
    } finally {
      setMisconfigurationReaction(undefined);
    }

    expect(events).toEqual(['cold', 'live', failure]);
    expect(events[2]).toBe(failure);
  });

  it('stays quiet after nextOneTimeWith, a reset, or a throwWith on a stream with no value', () => {
    const service = createSpyFromClass(AccountService);

    const warnings = warningsOf(() => {
      service.createTransition.nextOneTimeWith('once');
      service.createTransition.throwWith(new Error('a'));
      service.createTransition.nextWith('seeded');
      resetAutoSpy(service);
      service.createTransition.throwWith(new Error('b'));
      service.createTransition.returnSubject().next('pushed by the spec');
      service.createTransition.throwWith(new Error('c'));
    });

    expect(warnings).toEqual([]);
  });

  it('names an observable property and a calledWith chain by what they are', () => {
    const feed = createSpyFromClass(Feed, { observablePropsToSpyOn: ['items$'] });
    const load = createFunctionSpy<(id: number) => Observable<string>>('load');
    const chain = load.calledWith(1);

    const warnings = warningsOf(() => {
      feed.items$.nextWith(1);
      feed.items$.throwWith(new Error('feed'));
      chain.nextWith('one');
      chain.throwWith(new Error('chain'));
    });

    expect(warnings).toHaveLength(2);
    expect(warnings[0]).toContain('[vitest-auto-spy] items$.throwWith() ran on a stream');
    expect(warnings[1]).toContain('[vitest-auto-spy] this calledWith() chain.throwWith() ran on a stream');
  });

  it('falls back to a generic label for a stream built without a name', () => {
    const container = { value: undefined };
    const stream = createFunctionSpyStream(container);

    expect(stream).toBeDefined();
    setMisconfigurationReaction('throw');

    try {
      const items$ = createObservablePropSpy<number>();

      items$.nextWith(1);
      expect(() => items$.throwWith(new Error('x'))).toThrow('[vitest-auto-spy] this observable property.throwWith()');
    } finally {
      setMisconfigurationReaction(undefined);
    }
  });
});

describe('a stream helper after mockImplementation replaced the dispatch', () => {
  /** Runs `act` with `console.warn` captured, and returns what it printed. */
  function warningsOf(act: () => void): string[] {
    const warnings: string[] = [];
    const restore = mockValueProp(console, 'warn', (line: string) => {
      warnings.push(line);
    });

    try {
      act();
    } finally {
      restore();
    }

    return warnings;
  }

  it('reports a throwWith that the installed implementation still answers over', () => {
    const load = createFunctionSpy<() => Observable<string>>('load');
    const failure = new Error('configured later');

    const warnings = warningsOf(() => {
      load.mockImplementation(() => of('from mockImplementation'));
      load.throwWith(failure);
    });

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("throwWith() was configured on 'load' after mockImplementation() had replaced its dispatch");
    expect(warnings[0]).toContain('mockReset()');
    expect(collectValues(load())).toEqual(['from mockImplementation']);
  });

  it('reports every container helper, and throws under the throw grade', () => {
    const load = createMixedSpy();

    load.mockReturnValue(of('flat'));
    setMisconfigurationReaction('throw');

    try {
      expect(() => load.nextWith('a')).toThrow("nextWith() was configured on 'load' after mockReturnValue()");
      expect(() => load.nextOneTimeWith('a')).toThrow('nextOneTimeWith() was configured');
      expect(() => load.nextWithValues([{ value: 'a' }])).toThrow('nextWithValues() was configured');
      expect(() => load.nextWithPerCall([{ value: 'a' }])).toThrow('nextWithPerCall() was configured');
      expect(() => load.complete()).toThrow('complete() was configured');
      expect(() => load.returnSubject()).toThrow('returnSubject() was configured');
      expect(() => load.rejectWith(new Error('x'))).toThrow('rejectWith() was configured');
      expect(() => load.resolveWithPerCall([{ value: 'a' }])).toThrow('resolveWithPerCall() was configured');
    } finally {
      setMisconfigurationReaction(undefined);
    }
  });

  it('stays quiet once mockReset put the dispatch back, and the later throwWith answers', () => {
    const load = createFunctionSpy<() => Observable<string>>('load');
    const failure = new Error('configured later');
    let error: unknown;

    const warnings = warningsOf(() => {
      load.mockImplementation(() => of('from mockImplementation'));
      load.mockReset();
      load.throwWith(failure);
    });

    load().subscribe({ error: (reason: unknown) => (error = reason) });

    expect(warnings).toEqual([]);
    expect(error).toBe(failure);
  });

  it('stays quiet for the Once family, whose queue drains back onto the dispatch', () => {
    const load = createFunctionSpy<() => Observable<string>>('load');

    const warnings = warningsOf(() => {
      load.mockReturnValueOnce(of('once'));
      load.nextWith('default');
    });

    expect(warnings).toEqual([]);
    expect(collectValues(load())).toEqual(['once']);
    expect(collectValues(load())).toEqual(['default']);
  });
});

/** The values one synchronous subscription saw. */
function collectValues<T>(source$: Observable<T>): T[] {
  const values: T[] = [];

  source$.subscribe((value) => values.push(value));

  return values;
}

describe('nextWithValues on a property somebody is already subscribed to', () => {
  class Feed {
    items$!: Observable<number>;
  }

  it('says so, once, instead of emitting into a stream nobody is on', () => {
    const feed = createSpyFromClass(Feed, { observablePropsToSpyOn: ['items$'] });
    const seen: number[] = [];
    const warnings: string[] = [];
    const restore = mockValueProp(console, 'warn', (line: string) => {
      warnings.push(line);
    });

    try {
      // The Angular shape: the component subscribed in `ngOnInit`, and the spec configures the feed
      // afterwards. `nextWithValues` publishes a *new* stream, which `defer` only reads for the
      // next subscription — so these values never reach the subscriber that is already there.
      feed.items$.subscribe((value) => seen.push(value));
      feed.items$.nextWithValues([{ value: 1 }, { value: 2 }]);
      feed.items$.nextWithValues([{ value: 3 }]);
    } finally {
      restore();
    }

    expect(seen).toEqual([]);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('[vitest-auto-spy] items$.nextWithValues() ran after something subscribed to items$');
    expect(warnings[0]).toMatch(
      /Call nextWithValues\(\) before the code under test subscribes[\s\S]*\nDocs: \S+\/runtimes\/rxjs#nextwith-pushes-nextwithvalues-republishes$/,
    );
  });

  it('names the property it was built for, and throws on every late call under the throw grade', () => {
    const items$ = createObservablePropSpy<number>(undefined, 'Feed.items$');

    items$.subscribe(() => undefined);
    setMisconfigurationReaction('throw');

    try {
      expect(() => items$.nextWithValues([{ value: 1 }])).toThrow(
        '[vitest-auto-spy] Feed.items$.nextWithValues() ran after something subscribed to Feed.items$',
      );
      expect(() => items$.nextWithValues([{ value: 2 }])).toThrow('Feed.items$.nextWithValues()');
    } finally {
      setMisconfigurationReaction(undefined);
    }
  });

  it('falls back to a generic label for a property spy built without a name', () => {
    const items$ = createObservablePropSpy<number>();

    items$.subscribe(() => undefined);
    setMisconfigurationReaction('throw');

    try {
      expect(() => items$.nextWithValues([{ value: 1 }])).toThrow(
        '[vitest-auto-spy] this observable property.nextWithValues() ran after something subscribed to this observable property',
      );
    } finally {
      setMisconfigurationReaction(undefined);
    }
  });

  it('stays quiet when the property is configured before anybody subscribes', () => {
    const feed = createSpyFromClass(Feed, { observablePropsToSpyOn: ['items$'] });
    const warnings: string[] = [];
    const restore = mockValueProp(console, 'warn', (line: string) => {
      warnings.push(line);
    });

    try {
      feed.items$.nextWithValues([{ value: 1 }]);
    } finally {
      restore();
    }

    expect(warnings).toEqual([]);
  });

  it('stays quiet for a function spy, whose stream is read per call', () => {
    const load = createFunctionSpy<() => Observable<string>>('load');
    const warnings: string[] = [];
    const restore = mockValueProp(console, 'warn', (line: string) => {
      warnings.push(line);
    });

    try {
      load.returnSubject().subscribe(() => undefined);
      load.nextWithValues([{ value: 'a' }]);
    } finally {
      restore();
    }

    expect(warnings).toEqual([]);
  });
});

describe('nextWithValues in push mode', () => {
  it('pushes to existing subscribers in strict mode and only replays the latest value', () => {
    const items$ = createObservablePropSpy<number>();
    const first: number[] = [];
    const second: number[] = [];
    const a = items$.subscribe((value) => first.push(value));
    const b = items$.subscribe((value) => second.push(value));
    setMisconfigurationReaction('throw');

    try {
      items$.nextWithValues([{ value: 0 }, { complete: false }, {}, { complete: false, value: 2 }], { mode: 'push' });
      const late: number[] = [];
      const c = items$.subscribe((value) => late.push(value));
      items$.nextWith(3);

      expect([first, second, late]).toEqual([
        [0, 2, 3],
        [0, 2, 3],
        [2, 3],
      ]);
      expect(items$.subscriberCount()).toBe(3);
      c.unsubscribe();
    } finally {
      a.unsubscribe();
      b.unsubscribe();
      setMisconfigurationReaction(undefined);
    }
  });

  it('starts delays at configuration and completes current and late subscribers', async () => {
    await withFakeTimers(async () => {
      const items$ = createObservablePropSpy<number>();
      const first: (number | string)[] = [];
      const late: (number | string)[] = [];
      const events = (seen: (number | string)[]) => ({ next: (value: number) => seen.push(value), complete: () => seen.push('done') });
      items$.subscribe(events(first));
      items$.nextWithValues([{ value: 1 }, { value: 2, delay: 10 }, { complete: true, delay: 5 }, { value: 3 }], { mode: 'push' });

      await advanceTimers(9);
      expect(first).toEqual([1]);
      await advanceTimers(1);
      expect(first).toEqual([1, 2]);
      await advanceTimers(4);
      expect(items$.subscriberCount()).toBe(1);
      await advanceTimers(1);

      items$.subscribe(events(late));
      expect([first, late, items$.subscriberCount()]).toEqual([[1, 2, 'done'], [2, 'done'], 0]);
    });
  });

  it('errors the backing subject and starts fresh on the next push', async () => {
    await withFakeTimers(async () => {
      const items$ = createObservablePropSpy<number>();
      const first: unknown[] = [];
      const late: unknown[] = [];
      const events = (seen: unknown[]) => ({ next: (value: number) => seen.push(value), error: (error: unknown) => seen.push(error) });
      items$.subscribe(events(first));
      items$.nextWithValues([{ value: 1 }, { value: 2 }, { errorValue: '', delay: 10 }, { value: 3 }], { mode: 'push' });
      await advanceTimers(9);
      expect(first).toEqual([1, 2]);
      await advanceTimers(1);
      items$.subscribe(events(late));
      items$.nextWithValues([{ value: 4 }], { mode: 'push' });

      expect([first, late]).toEqual([
        [1, 2, ''],
        [2, ''],
      ]);
      await expect(firstValueFrom(items$)).resolves.toBe(4);
    });
  });

  it('keeps the cold configuration for an empty push and replaces it for a nonempty push', async () => {
    const items$ = createObservablePropSpy<number>();
    items$.nextWithValues([{ value: 1 }]);
    items$.nextWithValues([], { mode: 'push' });
    const current: number[] = [];
    const subscription = items$.subscribe((value) => current.push(value));
    items$.nextWithValues([{ value: 2 }, { value: 3 }], { mode: 'push' });
    const late = await firstValueFrom(items$);
    subscription.unsubscribe();

    expect([current, late]).toEqual([[1, 2, 3], 3]);
  });

  it('replays the full cold sequence per subscriber without a stale pushed value', () => {
    const items$ = createObservablePropSpy<number>();
    items$.nextWithValues([{ value: 1 }], { mode: 'push' });
    items$.nextWithValues([{ value: 4 }, { value: 5 }]);
    const first: number[] = [];
    const second: number[] = [];
    items$.subscribe((value) => first.push(value)).unsubscribe();
    items$.subscribe((value) => second.push(value)).unsubscribe();

    expect([first, second]).toEqual([
      [4, 5],
      [4, 5],
    ]);
  });

  it('keeps an existing cold sequence running when the shared subject completes', async () => {
    await withFakeTimers(async () => {
      const items$ = createObservablePropSpy<number>();
      const current: (number | string)[] = [];
      items$.nextWithValues([{ value: 1, delay: 10 }]);
      const subscription = items$.subscribe({ next: (value) => current.push(value), complete: () => current.push('done') });
      items$.nextWithValues([{ value: 2 }, { complete: true }], { mode: 'push' });

      expect([current, subscription.closed]).toEqual([[2], false]);
      await advanceTimers(10);
      expect([current, subscription.closed]).toEqual([[2, 1, 'done'], true]);
    });
  });

  it('cancels another push when an overlapping call completes', async () => {
    await withFakeTimers(async () => {
      const items$ = createObservablePropSpy<number>();
      items$.nextWithValues([{ errorValue: new Error('cancelled'), delay: 10 }], { mode: 'push' });
      expect(vi.getTimerCount()).toBe(1);
      items$.nextWithValues([{ value: 2 }, { complete: true }], { mode: 'push' });

      expect(vi.getTimerCount()).toBe(0);
      await expect(firstValueFrom(items$)).resolves.toBe(2);
    });
  });

  it('keeps the current stream live when a subject kept before reset closes', async () => {
    await withFakeTimers(async () => {
      const items$ = createObservablePropSpy<number>();
      const previous = items$.returnSubject();
      resetAutoSpy(items$);
      const seen: number[] = [];
      const subscription = items$.subscribe((value) => seen.push(value));
      items$.nextWithValues([{ value: 2, delay: 10 }], { mode: 'push' });
      previous.complete();
      items$.nextWith(1);

      await advanceTimers(10);
      subscription.unsubscribe();
      expect(seen).toEqual([1, 2]);
    });
  });

  it.each(['reset', 'complete'] as const)('cancels pending pushes on %s', async (stop) => {
    await withFakeTimers(async () => {
      const items$ = createObservablePropSpy<number>();
      const seen: number[] = [];
      const subscription = items$.subscribe((value) => seen.push(value));
      items$.nextWithValues([{ value: 1 }, { value: 2, delay: 10 }], { mode: 'push' });
      const end = { reset: () => resetAutoSpy(items$), complete: () => items$.returnSubject().complete() };
      expect(vi.getTimerCount()).toBe(1);
      end[stop]();
      expect(vi.getTimerCount()).toBe(0);
      await advanceTimers(10);
      items$.nextWith(3);
      subscription.unsubscribe();

      expect(seen).toEqual([1]);
      await expect(firstValueFrom(items$)).resolves.toBe(3);
    });
  });
});

describe('nextWithValues on a falsy value', () => {
  class Flags {
    isEnabled(): Observable<boolean> {
      throw new Error('not implemented in the double');
    }

    count(): Observable<number> {
      throw new Error('not implemented in the double');
    }
  }

  /** Everything one subscription saw, without an `expect` inside a `subscribe` callback. */
  function collect<T>(source$: Observable<T>): { values: T[]; error?: unknown; completed: boolean } {
    const seen: { values: T[]; error?: unknown; completed: boolean } = { values: [], completed: false };

    source$.subscribe({
      next: (value) => seen.values.push(value),
      error: (error) => (seen.error = error),
      complete: () => (seen.completed = true),
    });

    return seen;
  }

  it('emits `false`, which a truthiness check used to drop', () => {
    // `{ value: false }` is an ordinary boolean stream, and it emitted nothing at all: the entry was
    // mapped to EMPTY, so the subscriber kept its initial state and the test failed — if it failed —
    // somewhere else entirely.
    const flags = createSpyFromClass(Flags);

    flags.isEnabled.nextWithValues([{ value: false }]);

    expect(collect(flags.isEnabled()).values).toEqual([false]);
  });

  it('emits `0` and an empty string just the same', () => {
    const flags = createSpyFromClass(Flags);

    flags.count.nextWithValues([{ value: 0 }, { value: Number.NaN }]);

    expect(collect(flags.count()).values).toEqual([0, Number.NaN]);
  });

  it('honours a delay on a falsy value rather than skipping the entry', async () => {
    const flags = createSpyFromClass(Flags);

    flags.isEnabled.nextWithValues([{ delay: 1, value: false }]);

    await withFakeTimers(async () => {
      const seen = collect(flags.isEnabled());

      expect(seen.values).toEqual([]);
      await advanceTimers(1);
      expect(seen.values).toEqual([false]);
    });
  });

  it('throws a falsy error value instead of ignoring the entry', () => {
    const flags = createSpyFromClass(Flags);

    flags.isEnabled.nextWithValues([{ errorValue: '' }]);

    expect(collect(flags.isEnabled()).error).toBe('');
  });

  it('still treats an entry that is neither a value nor an error as nothing to emit', () => {
    // `{ complete: false }` carries no `value` and no `errorValue`, so it maps to EMPTY — the branch
    // the presence checks leave standing.
    const flags = createSpyFromClass(Flags);

    flags.isEnabled.nextWithValues([{ complete: false }, { value: true }]);

    expect(collect(flags.isEnabled()).values).toEqual([true]);
  });
});

/**
 * The stream helpers on a function spy are shared functions that find the spy's stream state
 * through its mark — one set for the run, not seven closures per method. A detached call has no
 * spy to configure and fails at the call, naming the helper.
 */
describe('stream helpers are methods of their spy', () => {
  it('refuses a helper destructured off its spy', () => {
    const load = createFunctionSpy<() => Observable<string>>('load');
    const { nextWith } = load;

    expect(() => nextWith('value')).toThrow(/nextWith was called off its spy/);
  });

  it('refuses a receiver that is not an object, or one that carries no stream state', () => {
    const load = createFunctionSpy<() => Observable<string>>('load');

    expect(() => load.complete.call(undefined)).toThrow(/complete was called off its spy/);
    expect(() => load.throwWith.call(null, new Error('x'))).toThrow(/throwWith was called off its spy/);
    expect(() => load.nextWithPerCall.call({}, [{ value: 'x' }])).toThrow(/nextWithPerCall was called off its spy/);
  });

  it('works once bound, and on a calledWith chain, where the helpers close over their target', async () => {
    const load = createFunctionSpy<(id: number) => Observable<string>>('load');
    const nextWith = load.nextWith.bind(load);

    nextWith('bound');
    load.calledWith(1).nextWith('chained');

    await expect(firstValueFrom(load(2))).resolves.toBe('bound');
    await expect(firstValueFrom(load(1))).resolves.toBe('chained');
  });
});

describe('subscriberCount on an observable property spy', () => {
  class Feed {
    items$!: Observable<number>;
  }

  it('counts the subscriptions still open, and drops the ones that ended or let go', () => {
    const feed = createSpyFromClass(Feed, { observablePropsToSpyOn: ['items$'] });

    expect(feed.items$.subscriberCount()).toBe(0);

    const first = feed.items$.subscribe();
    const second = feed.items$.subscribe();

    expect(feed.items$.subscriberCount()).toBe(2);

    first.unsubscribe();
    expect(feed.items$.subscriberCount()).toBe(1);

    feed.items$.complete();
    expect(second.closed).toBe(true);
    expect(feed.items$.subscriberCount()).toBe(0);
  });

  it('does not count a subscription the stream ended synchronously', async () => {
    const feed = createSpyFromClass(Feed, { observablePropsToSpyOn: ['items$'] });

    feed.items$.nextOneTimeWith(1);

    await expect(firstValueFrom(feed.items$)).resolves.toBe(1);
    expect(feed.items$.subscriberCount()).toBe(0);
  });
});

describe('configuration order across stream helpers', () => {
  class Catalog {
    items$!: Observable<number>;

    load(): Observable<number> {
      throw new Error('not implemented in the double');
    }
  }

  function valuesOf(source$: Observable<number>): number[] {
    const values: number[] = [];

    source$.subscribe((value) => values.push(value));

    return values;
  }

  it('lets nextWithValues replace a nextWith value nobody received yet', () => {
    const catalog = createSpyFromClass(Catalog, { observablePropsToSpyOn: ['items$'] });

    catalog.load.nextWith(1);
    catalog.load.nextWithValues([{ value: 2 }]);
    catalog.items$.nextWith(1);
    catalog.items$.nextWithValues([{ value: 2 }, { value: 3 }]);

    expect(valuesOf(catalog.load())).toEqual([2]);
    expect(valuesOf(catalog.items$)).toEqual([2, 3]);
  });

  it('keeps the subject a subscriber is already on, so a later nextWith still reaches it', () => {
    const catalog = createSpyFromClass(Catalog);

    catalog.load.nextWith(1);
    const early = valuesOf(catalog.load());
    catalog.load.nextWithValues([{ value: 2 }]);
    catalog.load.nextWith(3);

    expect(early).toEqual([1, 3]);
  });

  it('keeps cold emissions ahead of pushes and keeps pushing to that subscription after reconfiguration', () => {
    const load = createSpyFromClass(Catalog).load;
    const seen: number[] = [];
    load.nextWithValues([{ value: 1 }, { value: 2 }]);
    const source$ = load();
    const early = source$.subscribe((value) => {
      seen.push(value);
      if (value === 1) {
        source$.pipe(take(1)).subscribe();
        load.nextWith(3);
        load.nextWithValues([{ value: 4 }]);
      }
    });

    expect(seen).toEqual([1, 2, 3]);
    const late = valuesOf(load());
    load.nextWith(5);
    early.unsubscribe();

    expect(seen).toEqual([1, 2, 3, 5]);
    expect(late).toEqual([4, 3, 5]);
  });

  it('does not treat a pending subscription to a stale subject as one to the current subject', () => {
    const load = createSpyFromClass(Catalog).load;
    load.nextWithValues([{ value: 1 }]);
    const stale$ = load();

    resetAutoSpy(load);
    load.nextWith(2);
    stale$.pipe(take(1)).subscribe(() => load.nextWithValues([{ value: 3 }]));

    expect(valuesOf(load())).toEqual([3]);
  });

  it('lets reconfiguration discard the buffer after a synchronous subscription releases it', () => {
    const load = createSpyFromClass(Catalog).load;
    load.nextWithValues([{ value: 1 }]);
    load()
      .pipe(take(1))
      .subscribe(() => load.nextWith(2));
    load.nextWithValues([{ value: 3 }]);

    expect(valuesOf(load())).toEqual([3]);
  });

  it('keeps an unbuffered subject handed out before cold configuration', () => {
    const load = createSpyFromClass(Catalog).load;
    const subject = load.returnSubject();

    load.nextWithValues([{ value: 1 }]);
    const seen = valuesOf(load());
    subject.next(2);

    expect(seen).toEqual([1, 2]);
  });

  it('keeps the values nextWithValues configured when returnSubject() is called after it', () => {
    const catalog = createSpyFromClass(Catalog, { observablePropsToSpyOn: ['items$'] });

    catalog.load.nextWithValues([{ value: 1 }]);
    const subject = catalog.load.returnSubject();
    const seen = valuesOf(catalog.load());
    subject.next(9);

    catalog.items$.nextWithValues([{ value: 1 }]);
    const propSubject = catalog.items$.returnSubject();
    const propSeen = valuesOf(catalog.items$);
    propSubject.next(9);

    expect(seen).toEqual([1, 9]);
    expect(propSeen).toEqual([1, 9]);
  });

  it('hands back the bare subject once a later helper replaced the configured values', () => {
    const catalog = createSpyFromClass(Catalog);

    catalog.load.nextWithValues([{ value: 1 }]);
    catalog.load.nextWith(5);
    catalog.load.returnSubject();

    expect(valuesOf(catalog.load())).toEqual([5]);

    catalog.load.nextWithValues([{ value: 1 }]);
    catalog.load.complete();
    const fresh = catalog.load.returnSubject();
    const seen = valuesOf(catalog.load());
    fresh.next(7);

    expect(seen).toEqual([7]);
  });

  it('keeps the subject open until a delayed cold value and its following completion', async () => {
    await withFakeTimers(async () => {
      const load = createSpyFromClass(Catalog).load;
      const seen: (number | string)[] = [];
      load.nextWithValues([{ value: 1, delay: 10 }, { complete: true }, { value: 9 }]);
      const subject = load.returnSubject();
      const subscription = load().subscribe({ next: (value) => seen.push(value), complete: () => seen.push('done') });

      await advanceTimers(9);
      load.nextWith(2);
      expect(seen).toEqual([2]);
      await advanceTimers(1);
      subject.next(3);

      expect(seen).toEqual([2, 1, 'done']);
      expect(subscription.closed).toBe(true);
    });
  });

  it('starts a delayed completion after preceding delayed cold values on each subscriber timeline', async () => {
    await withFakeTimers(async () => {
      const load = createSpyFromClass(Catalog).load;
      load.nextWithValues([
        { value: 1, delay: 10 },
        { complete: true, delay: 100 },
      ]);
      const subject = load.returnSubject();
      const first = valuesOf(load());
      await advanceTimers(60);
      const second = valuesOf(load());
      await advanceTimers(45);
      subject.next(7);

      expect(first).toEqual([1, 7]);
      expect(second).toEqual([1, 7]);

      await advanceTimers(5);
      subject.next(8);
      expect(first).toEqual([1, 7]);
      expect(second).toEqual([1, 7, 8]);
      await advanceTimers(60);
    });
  });

  it('keeps live pushes until a delayed cold error beats later entries', async () => {
    await withFakeTimers(async () => {
      const load = createSpyFromClass(Catalog).load;
      const seen: unknown[] = [];
      const failure = new Error('cold failure');
      load.nextWithValues([{ value: 1, delay: 10 }, { errorValue: failure, delay: 5 }, { complete: true }, { value: 9 }]);
      const subject = load.returnSubject();
      const subscription = load().subscribe({ next: (value) => seen.push(value), error: (error: unknown) => seen.push(error) });

      await advanceTimers(14);
      subject.next(2);
      expect(seen).toEqual([1, 2]);
      await advanceTimers(1);
      subject.next(3);

      expect(seen).toEqual([1, 2, failure]);
      expect(subscription.closed).toBe(true);
    });
  });

  it('does not wait on complete: false or end a cold stream without a terminal entry', () => {
    const { values$, subject } = createObservableWithValues([{ complete: false, delay: 10 }, { value: 1 }], { returnSubject: true });
    const seen: (number | string)[] = [];
    const subscription = values$.subscribe({ next: (value) => seen.push(value), complete: () => seen.push('done') });
    subject.next(2);
    subscription.unsubscribe();

    expect(seen).toEqual([1, 2]);
  });

  it('skips stale subject replay when an explicit completion is synchronous', () => {
    const { values$, subject } = createObservableWithValues([{ value: 1 }, { complete: true }, { value: 9 }], { returnSubject: true });
    const seen: (number | string)[] = [];
    subject.next(2);
    const subscription = values$.subscribe({ next: (value) => seen.push(value), complete: () => seen.push('done') });

    expect(seen).toEqual([1, 'done']);
    expect(subscription.closed).toBe(true);
  });
});

describe('resetAutoSpy on observable props', () => {
  class Store {
    data$!: Observable<number>;

    refresh(): void {
      // Spied.
    }
  }

  function valuesOf(source$: Observable<number>): number[] {
    const values: number[] = [];

    source$.subscribe((value) => values.push(value));

    return values;
  }

  it('drops the buffered value of a class double prop', () => {
    const store = createSpyFromClass(Store, { observablePropsToSpyOn: ['data$'] });

    store.data$.nextWith(5);
    resetAutoSpy(store);

    expect(valuesOf(store.data$)).toEqual([]);

    store.data$.nextWith(6);
    expect(valuesOf(store.data$)).toEqual([6]);
  });

  it('drops a configured stream as well, and resets a prop handed over on its own', () => {
    const store = createSpyFromClass(Store, { observablePropsToSpyOn: ['data$'] });

    store.data$.nextWithValues([{ value: 1 }]);
    resetAutoSpy(store.data$);

    expect(valuesOf(store.data$)).toEqual([]);
  });

  it('drops the buffered value of a createAutoMock prop', () => {
    const store = createAutoMock<Store>(undefined, { observablePropsToSpyOn: ['data$'] });

    store.data$.nextWith(5);
    resetAutoSpy(store);

    expect(valuesOf(store.data$)).toEqual([]);
  });

  it('drops the buffered value of a prop installed on an instance', () => {
    const store = createSpyFromInstance(new Store(), { observablePropsToSpyOn: ['data$'] });

    store.data$.nextWith(5);
    resetAutoSpy(store);

    expect(valuesOf(store.data$)).toEqual([]);
  });

  it('keeps the buffer on clearAutoSpy, which keeps configuration', () => {
    const store = createSpyFromClass(Store, { observablePropsToSpyOn: ['data$'] });

    store.data$.nextWith(5);
    clearAutoSpy(store);

    expect(valuesOf(store.data$)).toEqual([5]);
  });
});
