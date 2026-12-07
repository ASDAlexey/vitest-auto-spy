/**
 * `ArgsMap` keys argument lists for `calledWith` matching. These specs cover the
 * two strategies directly: exact string keys (fast primitive path + deep
 * circular-safe path) and asymmetric-matcher predicates, plus the precedence and
 * guard branches.
 */
import { describe, expect, it } from 'vitest';

import { ARGS_MAP_BRAND, ArgsMap, isArgsMap } from './args-map';
import { NUMBER_AND_STRING_ARGS } from './args-map.mock';

describe('ArgsMap', () => {
  it('keeps distinct large configs ahead of matchers and replaces an equal config in place', () => {
    const map = new ArgsMap();
    const part = { body: 'x'.repeat(51_000) };
    const key = (id: number, b = part) => ({ a: part, b, query: { id } });
    map.set([expect.anything()], 'fallback');
    map.set([key(1)], 'one');
    map.set([key(2)], 'two');
    map.set([key(1, { ...part })], 'updated');

    expect(map.configured()).toHaveLength(3);
    expect(map.configuredFor([key(1)])).toBe('updated');
    expect(map.configuredFor([key(3)])).toBeUndefined();
    expect(map.get([key(2, { ...part })])).toBe('two');
    expect(map.get([key(3)])).toBe('fallback');
    const entries = map.configuredEntries();
    expect(entries.map((entry) => entry.args)).toEqual(map.configured());
    expect(entries.map((entry) => [entry.index, entry.matches([key(2)])])).toEqual([
      [1, false],
      [2, true],
      [3, true],
    ]);
  });

  it('compares a large config by its rendering, the way a small one is compared', () => {
    // A symbol renders by its description, so a large key holding one matches a call holding another
    // symbol of that description, exactly as `[Symbol('id')]` matches on the small path.
    const map = new ArgsMap();
    const body = 'x'.repeat(51_000);
    map.set([{ body, tag: Symbol('id') }], 'hit');
    const call = [{ body, tag: Symbol('id') }];

    expect(map.get(call)).toBe('hit');
    expect(map.configuredEntries().map((entry) => entry.matches(call))).toEqual([true]);
    expect(map.get([{ body, tag: Symbol('other') }])).toBeUndefined();
  });

  it('matches a large unshared config with both full and shortened call keys', () => {
    const map = new ArgsMap();
    const part = { body: 'x'.repeat(51_000) };
    const full = [part, { ...part }, { id: 1 }];
    map.set(full, 'hit');

    expect(map.get(full)).toBe('hit');
    expect(map.get([part, part, { id: 1 }])).toBe('hit');
    const [entry] = map.configuredEntries();
    expect(entry?.matches(full)).toBe(true);
    expect(entry?.matches([part, part, { id: 1 }])).toBe(true);
    expect(entry?.matches([part, part, { id: 2 }])).toBe(false);
    expect(entry?.matches([part, { ...part }, { id: 2 }])).toBe(false);
    expect(entry?.matches([])).toBe(false);
  });

  it('compares a large literal beside a matcher without conflating its configs', () => {
    const map = new ArgsMap();
    const part = { value: 'x'.repeat(51_000) };
    const args = (id: number) => [expect.any(Number), [part, part, { id }]];
    map.set(args(1), 'one');
    map.set(args(2), 'two');

    expect(map.configuredFor(args(2))).toBe('two');
    expect(map.get([3, [part, part, { id: 1 }]])).toBe('one');
    expect(map.get([3, [part, part, { id: 3 }]])).toBeUndefined();
  });

  it('keeps configs distinct when a large literal and a matcher exchange positions', () => {
    const map = new ArgsMap();
    const literal = { body: 'x'.repeat(51_000) };
    const matcher = expect.anything();
    map.set([matcher, literal], 'right');
    map.set([literal, matcher], 'left');

    expect(map.configuredFor([matcher, literal])).toBe('right');
    expect(map.configuredFor([literal, matcher])).toBe('left');
    expect(map.configuredFor([expect.any(Number), literal])).toBeUndefined();
    expect(map.get([literal, 'value'])).toBe('left');
  });

  it('compares shared subgraphs without revisiting a leaf for every path', () => {
    const map = new ArgsMap();
    let reads = 0;
    const diamond = () => {
      let node: object = {
        get id() {
          reads += 1;
          return 1;
        },
      };

      for (let level = 0; level < 20; level += 1) {
        node = { left: node, right: node };
      }

      return node;
    };
    map.set([diamond()], 'hit');
    expect(map.get([diamond()])).toBe('hit');
    expect(reads).toBeLessThan(20);
  });

  it('stores and retrieves by exact primitive args (fast path)', () => {
    const map = new ArgsMap();
    map.set(NUMBER_AND_STRING_ARGS, 'v');

    expect(map.configuredFor(NUMBER_AND_STRING_ARGS)).toBe('v');
    expect(map.get(NUMBER_AND_STRING_ARGS)).toBe('v');
    expect(map.get([1, 'b'])).toBeUndefined();
  });

  it('looks a single primitive argument up by value, keeping the shapes the serializer separates', () => {
    const map = new ArgsMap();
    const first = Symbol('id');
    const second = Symbol('id');

    map.set([null], 'null');
    map.set([undefined], 'undefined');
    map.set([0], 'zero');
    map.set([-0], 'minus zero');
    map.set([Number.NaN], 'nan');
    map.set([first], 'symbol');

    expect(map.get([null])).toBe('null');
    expect(map.get([undefined])).toBe('undefined');
    expect(map.get([Number.NaN])).toBe('nan');
    // `-0` renders apart from `0` and is the same key under `SameValueZero`, so both stay on the
    // string path and keep the serializer's answer.
    expect(map.get([0])).toBe('zero');
    expect(map.get([-0])).toBe('minus zero');
    // A symbol renders by its description, so two distinct symbols that share one match each other
    // here — the behaviour the string path has always had.
    expect(map.get([first])).toBe('symbol');
    expect(map.get([second])).toBe('symbol');
  });

  it('keys regular expressions by their pattern even when they override toString', () => {
    const map = new ArgsMap();
    class DisplayPattern extends RegExp {
      override toString(): string {
        return '[Function: handle]';
      }
    }

    const handle = (): void => undefined;
    map.set([new DisplayPattern('ready', 'i')], 'pattern');
    map.set([handle], 'callback');

    expect(map.get([handle])).toBe('callback');
    expect(map.get([/ready/i])).toBe('pattern');
    expect(map.get([/ready/g])).toBeUndefined();
  });

  it('replaces an equivalent RegExp config with an own toString override', () => {
    const map = new ArgsMap();
    const pattern = Object.assign(/ready/i, { toString: () => '/preview/' });
    map.set([expect.any(RegExp)], 'fallback');
    map.set([/ready/i], 'first');
    map.set([pattern], 'second');

    expect(map.get([/ready/i])).toBe('second');
    expect(map.configuredFor([/ready/i])).toBe('second');
    expect(map.configured()).toHaveLength(2);
    expect(map.get([/ready/g])).toBe('fallback');
    expect(map.get([/pending/i])).toBe('fallback');
  });

  it('keeps two URLs apart on both the key and the matcher path', () => {
    const map = new ArgsMap();
    map.set([new URL('https://a.test/x')], 'key');
    map.set([expect.any(Number), new URL('https://a.test/x')], 'matcher');

    expect(map.get([new URL('https://a.test/x')])).toBe('key');
    expect(map.get([new URL('https://b.test/y')])).toBeUndefined();
    expect(map.get([1, new URL('https://a.test/x')])).toBe('matcher');
    expect(map.get([1, new URL('https://b.test/y')])).toBeUndefined();
  });

  it('re-configuring the same single primitive replaces the value rather than shadowing it', () => {
    const map = new ArgsMap();

    map.set([1], 'first');
    map.set([1], 'second');

    expect(map.get([1])).toBe('second');
  });

  it('matches deep object args via the circular-safe path', () => {
    const map = new ArgsMap();
    map.set([{ id: 1 }], 'obj');

    expect(map.get([{ id: 1 }])).toBe('obj');
    expect(map.get([{ id: 2 }])).toBeUndefined();
  });

  it('keys prototype-sensitive string args as plain entries', () => {
    const map = new ArgsMap();
    map.set(['__proto__'], 'a');
    map.set(['constructor'], 'b');

    expect(map.get(['__proto__'])).toBe('a');
    expect(map.get(['constructor'])).toBe('b');
    expect(map.get(['toString'])).toBeUndefined();
  });

  it('matches an asymmetric matcher arg against concrete values', () => {
    const map = new ArgsMap();
    map.set([expect.any(Number)], 'num');

    expect(map.get([7])).toBe('num');
    expect(map.get(['x'])).toBeUndefined();
  });

  it('supports objectContaining and mixed matcher/literal args', () => {
    const map = new ArgsMap();
    map.set([expect.objectContaining({ id: 1 }), 'go'], 'hit');

    expect(map.get([{ id: 1, extra: true }, 'go'])).toBe('hit');
    // literal element differs
    expect(map.get([{ id: 1, extra: true }, 'stop'])).toBeUndefined();
    // matcher element differs
    expect(map.get([{ id: 2 }, 'go'])).toBeUndefined();
  });

  it('rejects a matcher config when the arity differs', () => {
    const map = new ArgsMap();
    map.set([expect.any(Number)], 'num');

    expect(map.get([1, 2])).toBeUndefined();
  });

  it('returns undefined for a non-array lookup', () => {
    const map = new ArgsMap();
    map.set([expect.any(Number)], 'num');
    map.set([expect.anything()], 'anything');

    expect(map.get('not-an-array')).toBeUndefined();
    // A one-character string has the arity of the config and a first "argument" the matcher accepts.
    expect(map.get('x')).toBeUndefined();
  });

  it('knows the arities of exact and matcher configs alike', () => {
    const map = new ArgsMap();
    map.set([1], 'exact');
    map.set([expect.any(Number), 'x'], 'matcher');

    expect([0, 1, 2, 3].map((length) => map.hasArity(length))).toEqual([false, true, true, false]);
  });

  it('keeps a non-array key out of the arity index', () => {
    const map = new ArgsMap();
    map.set('bare', 'value');

    expect(map.get('bare')).toBe('value');
    expect(map.get([1])).toBeUndefined();
  });

  it('does not serialize a call whose arity nobody configured', () => {
    const map = new ArgsMap();
    map.set([1], 'one');

    // Reading this property throws, so the assertion is that it is never read: a two-argument call
    // cannot match a one-argument config, and the key is therefore never built.
    const unserializable = {
      get boom(): never {
        throw new Error('serialized an argument list that cannot match');
      },
    };

    expect(map.get([unserializable, 'second'])).toBeUndefined();
    expect(map.get([1])).toBe('one');
  });

  it('prefers an exact match over an asymmetric one', () => {
    const map = new ArgsMap();
    map.set([expect.any(Number)], 'any');
    map.set([5], 'exact');

    expect(map.get([5])).toBe('exact');
    expect(map.get([6])).toBe('any');
  });

  it('overrides an asymmetric config registered with an equivalent matcher', () => {
    // `expect.anything()` is a fresh instance per call, so a re-registration used to be appended
    // behind the config it was meant to replace and never reached. See issue #6.
    const map = new ArgsMap();
    map.set([12, expect.anything()], 'first');
    map.set([12, expect.anything()], 'second');

    expect(map.get([12, { y: 3 }])).toBe('second');
    expect(map.configured()).toEqual(['[12,Anything]']);
  });

  it('overrides a matcher config whose sample matches, and keeps one whose sample differs', () => {
    const map = new ArgsMap();
    map.set([expect.objectContaining({ id: 1 })], 'one');
    map.set([expect.objectContaining({ id: 2 })], 'two');
    map.set([expect.objectContaining({ id: 1 })], 'one again');

    expect(map.get([{ id: 1 }])).toBe('one again');
    expect(map.get([{ id: 2 }])).toBe('two');
  });

  it('keeps matchers of different classes apart even when their state is alike', () => {
    // Both hold the sample `'a'` and neither is inverted: only the class tells them apart.
    const map = new ArgsMap();
    map.set([expect.stringContaining('a')], 'containing');
    map.set([expect.stringMatching('a')], 'matching');

    expect(map.configured()).toHaveLength(2);
    expect(map.get(['a'])).toBe('containing');
  });

  it('keeps a matcher and its inverse apart', () => {
    const map = new ArgsMap();
    map.set([expect.objectContaining({ id: 1 })], 'containing');
    map.set([expect.not.objectContaining({ id: 1 })], 'not containing');

    expect(map.get([{ id: 1 }])).toBe('containing');
    expect(map.get([{ id: 2 }])).toBe('not containing');
  });

  it('overrides only when the literal args around the matcher match too', () => {
    const map = new ArgsMap();
    map.set([1, expect.any(Number)], 'one');
    map.set([2, expect.any(Number)], 'two');
    map.set([1, expect.any(Number)], 'one again');
    map.set([1, expect.any(String)], 'one string');

    expect(map.get([1, 5])).toBe('one again');
    expect(map.get([2, 5])).toBe('two');
    expect(map.get([1, 'x'])).toBe('one string');
  });

  it('does not treat a matcher position and a literal position as the same config', () => {
    const map = new ArgsMap();
    map.set([expect.any(Number), 'go'], 'matcher first');
    map.set(['go', expect.any(Number)], 'literal first');

    expect(map.get([5, 'go'])).toBe('matcher first');
    expect(map.get(['go', 5])).toBe('literal first');
  });

  it('does not override across a differing arity', () => {
    const map = new ArgsMap();
    map.set([expect.any(Number)], 'one arg');
    map.set([expect.any(Number), 'extra'], 'two args');

    expect(map.get([5])).toBe('one arg');
    expect(map.get([5, 'extra'])).toBe('two args');
  });

  it('compares a hand-rolled matcher by reference only', () => {
    // A duck-typed matcher carries no runner brand: its verdict lives in a closure that no
    // serialization can see, so two of them are never assumed to be the same expectation.
    const positive = { asymmetricMatch: (value: unknown): boolean => typeof value === 'number' && value > 0 };
    const negative = { asymmetricMatch: (value: unknown): boolean => typeof value === 'number' && value < 0 };

    const map = new ArgsMap();
    map.set([positive], 'positive');
    map.set([negative], 'negative');

    expect(map.get([1])).toBe('positive');
    expect(map.get([-1])).toBe('negative');

    // The same instance re-registered is the same config, and does override.
    map.set([positive], 'positive again');

    expect(map.get([1])).toBe('positive again');
    expect(map.configured()).toHaveLength(2);
  });

  it('describes a hand-rolled matcher by its class when it cannot describe itself', () => {
    const map = new ArgsMap();
    map.set([{ asymmetricMatch: (): boolean => true }], 'any');

    expect(map.configured()).toEqual(['[[object Object]]']);
  });

  it('keeps the registration order that decides between overlapping configs', () => {
    const map = new ArgsMap();
    map.set([expect.any(Number)], 'number');
    map.set([expect.anything()], 'anything');
    // Replacing in place, rather than appending, leaves the narrower config in front.
    map.set([expect.any(Number)], 'number again');

    expect(map.get([5])).toBe('number again');
    expect(map.get(['x'])).toBe('anything');
  });

  it('serializes a config arg once at set() time, not on every lookup', () => {
    // The config arg never changes after it is registered, so re-rendering it per call was pure
    // waste — an asymmetric config whose other arg is a large object paid two deep walks per
    // invocation where one is enough. A getter counts the walks the config side actually costs.
    let configReads = 0;
    const configArg = {
      get id(): number {
        configReads += 1;

        return 1;
      },
    };

    const map = new ArgsMap();
    map.set([expect.any(Number), configArg], 'hit');

    // Two walks at registration: one to decide whether the position needs a structural match, one
    // to render its key.
    expect(configReads).toBe(2);

    expect(map.get([5, { id: 1 }])).toBe('hit');
    expect(map.get([6, { id: 1 }])).toBe('hit');
    expect(map.get([7, { id: 2 }])).toBeUndefined();

    // Still 2: three lookups, and the config side was never walked again.
    expect(configReads).toBe(2);
  });

  it('renders each actual argument once per lookup, however many configs consult it', () => {
    // K configs used to re-render the same actual argument K times, on every call of the spy.
    let actualReads = 0;
    const actual = {
      get id(): number {
        actualReads += 1;

        return 9;
      },
    };

    const map = new ArgsMap();

    for (let index = 0; index < 4; index += 1) {
      map.set([{ literal: index }, expect.any(Number)], index);
    }

    expect(map.get([actual, 1])).toBeUndefined();
    expect(actualReads).toBe(1);
  });

  it('decides the matcher positions before it renders the literal ones', () => {
    // The matcher rejects every call here, so the literal position — the expensive one — is never
    // serialized at all.
    const map = new ArgsMap();
    map.set([{ id: 1 }, expect.any(Number)], 'hit');

    const unserializable = {
      get boom(): never {
        throw new Error('serialized an argument a matcher had already rejected');
      },
    };

    expect(map.get([unserializable, 'not a number'])).toBeUndefined();
  });

  it('skips the exact map for a call holding an object where no config of that arity does', () => {
    const map = new ArgsMap();
    map.set(NUMBER_AND_STRING_ARGS, 'exact');

    const unserializable = {
      get boom(): never {
        throw new Error('serialized an argument list that cannot match');
      },
    };

    expect(map.get([unserializable, 'a'])).toBeUndefined();
    // The position does hold objects once a config puts one there, and the lookup goes back through
    // the serializer.
    map.set([{ id: 1 }, 'a'], 'object');

    expect(map.get([{ id: 1 }, 'a'])).toBe('object');
  });

  describe('structural configs', () => {
    it('matches an asymmetric matcher nested inside an object or an array', () => {
      const map = new ArgsMap();
      map.set([{ id: expect.any(Number) }], 'object');
      map.set([[expect.any(String)]], 'array');

      expect(map.get([{ id: 1 }])).toBe('object');
      expect(map.get([{ id: 'x' }])).toBeUndefined();
      expect(map.get([['a']])).toBe('array');
      expect(map.get([[1]])).toBeUndefined();
    });

    it.each([
      { tagged: 'config', config: Object.assign(/ready/i, { [Symbol.toStringTag]: 'Pattern' }), actual: /ready/i },
      { tagged: 'call', config: /ready/i, actual: Object.assign(/ready/i, { [Symbol.toStringTag]: 'Pattern' }) },
    ])('ignores the custom RegExp tag on the $tagged beside a nested matcher', ({ config, actual }) => {
      const map = new ArgsMap();
      map.set([{ pattern: config, id: 0 }], 'exact');
      map.set([{ pattern: config, id: expect.any(Number) }], 'structural');

      expect(map.get([{ pattern: actual, id: 0 }])).toBe('exact');
      expect(map.get([{ pattern: actual, id: 1 }])).toBe('structural');
      expect(map.get([{ pattern: /pending/i, id: 1 }])).toBeUndefined();
      expect(map.get([{ pattern: /ready/g, id: 1 }])).toBeUndefined();
      expect(map.get([{ pattern: actual, id: '1' }])).toBeUndefined();
    });

    it('matches a matcher nested inside a Map or a Set', () => {
      const map = new ArgsMap();
      map.set([new Map([['id', expect.any(Number)]])], 'map');
      map.set([new Set([expect.any(String)])], 'set');

      expect(map.get([new Map([['id', 4]])])).toBe('map');
      expect(map.get([new Map([['id', 'four']])])).toBeUndefined();
      expect(map.get([new Set(['a'])])).toBe('set');
    });

    it('describes a nested matcher the way the runner prints it', () => {
      const map = new ArgsMap();
      map.set([{ id: expect.any(Number), name: 'a' }], 'hit');

      expect(map.configured()).toEqual(["[{id:Any<Number>,name:'a'}]"]);
    });

    it('overrides a nested-matcher config registered with an equivalent one', () => {
      const map = new ArgsMap();
      map.set([{ id: expect.any(Number) }], 'first');
      map.set([{ id: expect.any(Number) }], 'second');
      map.set([{ id: expect.any(String) }], 'string');

      expect(map.get([{ id: 1 }])).toBe('second');
      expect(map.get([{ id: 'x' }])).toBe('string');
      expect(map.configured()).toHaveLength(2);
    });

    it('tells two functions of one name apart', () => {
      // Both serialize as `[Function: handler]`, so the exact map answered one config for the
      // other's calls.
      const first = function handler(): string {
        return 'first';
      };
      const second = function handler(): string {
        return 'second';
      };

      const map = new ArgsMap();
      map.set(['click', first], 'first');
      map.set(['click', second], 'second');

      expect(map.get(['click', first])).toBe('first');
      expect(map.get(['click', second])).toBe('second');
      expect(map.get(['click', () => 'third'])).toBeUndefined();
    });

    it('keeps Errors with different messages apart and matches an equal one', () => {
      const map = new ArgsMap();
      map.set([new Error('a')], 'a');
      map.set([new Error('b')], 'b');

      expect(map.get([new Error('a')])).toBe('a');
      expect(map.get([new Error('b')])).toBe('b');
      expect(map.get([new Error('c')])).toBeUndefined();
    });

    it('answers a Set built in the other order', () => {
      const map = new ArgsMap();
      map.set([new Set([1, 2])], 'set');

      expect(map.get([new Set([2, 1])])).toBe('set');
    });

    it('keeps two matchers of one-named classes apart', () => {
      // `expect.any(A)` and `expect.any(B)` hold different classes whose `name` is the same, so
      // comparing their rendered state made the second config replace the first.
      const First = (() => class Model {})();
      const Second = (() => class Model {})();

      const map = new ArgsMap();
      map.set([expect.any(First)], 'first');
      map.set([expect.any(Second)], 'second');

      expect(map.get([new First()])).toBe('first');
      expect(map.get([new Second()])).toBe('second');
      expect(map.configured()).toHaveLength(2);
    });
  });
  it('hands out one addressable entry per config, exact configs before the asymmetric ones', () => {
    const map = new ArgsMap();
    map.set([1], 'one');
    map.set([expect.any(String)], 'any string');
    map.set([2, 'a'], 'pair');

    const entries = map.configuredEntries();

    expect(entries.map((entry) => entry.index)).toEqual([1, 2, 3]);
    // The order a lookup consults them: the exact map first, then the matcher list.
    expect(entries.map((entry) => entry.args)).toEqual(['[1]', "[2,'a']", '[Any<String>]']);
    // Same rendering `configured()` produces, so a failure message and a report agree.
    expect(entries.map((entry) => entry.args)).toEqual(map.configured());
  });

  it('numbers and renders every asymmetric entry after the exact ones', () => {
    const map = new ArgsMap();
    map.set([1], 'one');
    map.set([1, expect.any(Number)], 'number');
    map.set([2, expect.any(String)], 'string');

    const entries = map.configuredEntries();

    expect(entries.map((entry) => entry.index)).toEqual([1, 2, 3]);
    expect(entries.map((entry) => entry.args)).toEqual(['[1]', '[1,Any<Number>]', '[2,Any<String>]']);
    expect(entries.map((entry) => entry.matches([1, 5]))).toEqual([false, true, false]);
    expect(entries.map((entry) => entry.matches([2, 'x']))).toEqual([false, false, true]);
  });

  it('answers, per entry, whether an actual call hit that config', () => {
    const map = new ArgsMap();
    map.set([1], 'one');
    map.set([expect.any(String)], 'any string');

    const entries = map.configuredEntries();

    expect(entries.map((entry) => entry.matches([1]))).toEqual([true, false]);
    expect(entries.map((entry) => entry.matches(['x']))).toEqual([false, true]);
    expect(entries.map((entry) => entry.matches([2]))).toEqual([false, false]);
    expect(entries.map((entry) => entry.matches(NUMBER_AND_STRING_ARGS))).toEqual([false, false]);
  });

  it('has no entries before anything is configured', () => {
    expect(new ArgsMap().configuredEntries()).toEqual([]);
  });

  describe('isArgsMap', () => {
    it('recognises a map built by a second copy of this class', () => {
      // What the bundler produces: every entry point that reaches this file gets its own copy of
      // the class, so a map built by `vitest-auto-spy` fails `instanceof` against the copy inside
      // `vitest-auto-spy/diagnostics`. `explainSpy` answered `nothing configured` for every
      // configured double in the published package because of it. The brand is a registry symbol,
      // which both copies resolve to the same value.
      class BundledTwice {
        readonly [ARGS_MAP_BRAND] = true;
      }

      expect(new BundledTwice() instanceof ArgsMap).toBe(false);
      expect(isArgsMap(new BundledTwice())).toBe(true);
    });

    it('keys the brand by a registry name every published version shares', () => {
      expect(isArgsMap({ [Symbol.for('vitest-auto-spy.args-map')]: true })).toBe(true);
    });

    it('recognises its own instances and nothing else', () => {
      expect(isArgsMap(new ArgsMap())).toBe(true);
      expect(isArgsMap({ [ARGS_MAP_BRAND]: 'yes' })).toBe(false);
      expect(isArgsMap(new Map())).toBe(false);
      expect(isArgsMap({})).toBe(false);
      expect(isArgsMap(null)).toBe(false);
      expect(isArgsMap(undefined)).toBe(false);
    });
  });
});
