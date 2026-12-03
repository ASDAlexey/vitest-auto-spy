/**
 * `explainSpy` — the configured arguments of a double and its recorded calls, printed side by side
 * *before* anything has failed.
 *
 * `mustBeCalledWith` already prints wanted next to actual, but only on the call that breaks. The
 * question a spec author has while the test is red for some other reason — which of my configs did
 * this call hit, and which one never fired at all — has no answer short of reading the setup back
 * and matching it by eye. This answers it: every configured list, numbered, and every recorded call
 * attributed to the config it matched or to the default it fell through to.
 *
 * It never throws. A value that is not one of this library's doubles is reported as such, because a
 * diagnostic that fails is worse than no diagnostic: it is reached from a spec that is already
 * failing for another reason.
 */
import { type ArgsMap, isArgsMap } from './args-map';
import { type MockFn, getMockAdapter } from './mock-adapter';
import { serializeValue } from './serialize-args';
import { AUTO_SPY_MARK, isMarkedMock } from './spy-mark';

/** The two `calledWith` chains, named as the spec author wrote them, in the order a call consults them. */
const CHAIN_NAMES = ['calledWith', 'mustBeCalledWith'] as const;

const HEADER = '[vitest-auto-spy] explainSpy';

const PASS_A_DOUBLE = 'Pass a double built by createSpyFromClass, createAutoMock, createFunctionSpy or mockDeep';

/** What a value handed to `explainSpy` actually is, so the report says more than "not a spy". */
function describeValue(value: unknown): string {
  if (value === null || value === undefined) {
    return String(value);
  }

  if (typeof value === 'function') {
    const mock: unknown = Reflect.get(value, 'mock');

    return typeof mock === 'object' && mock !== null ? 'a plain runner mock (vi.fn())' : `a function (${value.name || 'anonymous'})`;
  }

  if (typeof value !== 'object') {
    return `${typeof value} ${serializeValue(value)}`;
  }

  const prototype: unknown = Object.getPrototypeOf(value);

  if (prototype === null) {
    return 'an object with no prototype';
  }

  const constructor: unknown = Reflect.get(Object(prototype), 'constructor');

  return `an object (${typeof constructor === 'function' && constructor.name ? constructor.name : 'anonymous class'})`;
}

/** The action for this value: a runner mock can be adopted, anything else has to be replaced. */
function nextStep(value: unknown, name: string): string {
  const mock: unknown = typeof value === 'function' ? Reflect.get(value, 'mock') : undefined;

  return typeof mock === 'object' && mock !== null ? `\`adoptMock(${name})\` gives it the library's helpers.` : `${PASS_A_DOUBLE}.`;
}

function notADouble(method: string | symbol, value: unknown): string {
  const name = keyName(method);

  return `${name} is ${describeValue(value)}, not a spy created by vitest-auto-spy, so it has no configured arguments to read. ${nextStep(value, name)}`;
}

function nothingFound(spy: unknown): string {
  return `nothing to explain: this value is ${describeValue(spy)} and holds no spy created by vitest-auto-spy. ${nextStep(spy, 'mock')}`;
}

const NO_MATCH_OUTCOME = 'no configured arguments matched; the default value was used';

/** One spied member of a double: the mock, plus the name to print it under. */
interface SpiedMember {
  /** How the member is printed — `load`, or `get name` for the getter half of an accessor spy. */
  readonly name: string;
  /** The property it belongs to, which is what a caller names in `explainSpy(spy, 'name')`. */
  readonly property: PropertyKey;
  readonly mock: MockFn;
}

/** One configured argument list of one spy, numbered across both of its chains. */
interface ConfigLine {
  readonly index: number;
  /** `calledWith(1)` — the chain call that registered it, which is the line the reader wrote. */
  readonly text: string;
  readonly matches: (actualArgs: unknown[]) => boolean;
}

function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}

/** `1,'a'` — an argument list without the brackets the serializer wraps it in, so it reads as a call. */
function bareArgs(bracketed: string): string {
  return bracketed.substring(1, bracketed.length - 1);
}

/**
 * `[Symbol(refresh)]` — a symbol key as the computed key a spec writes, rendered like a symbol argument.
 * Symbols sharing a description are numbered, since the description is all a symbol prints.
 */
function keyName(key: PropertyKey, ordinal?: { readonly index: number; readonly of: number }): string {
  if (typeof key !== 'symbol') {
    return String(key);
  }

  return ordinal && ordinal.of > 1 ? `[${key.toString()} ${ordinal.index} of ${ordinal.of}]` : `[${key.toString()}]`;
}

/** `load(1,'a')` — one call in the shape the spec wrote it. */
function asCall(name: string, args: unknown[]): string {
  return `${name}(${bareArgs(serializeValue(args))})`;
}

/**
 * The spy's own name, for the shape that carries no other one: `explainSpy(users.load)`.
 *
 * Read through `getMockName`, which every runner-backed mock in this library answers, rather than
 * `Function.name` — a mock is an anonymous function on most runtimes, and the name the factory was
 * given is the method name a reader is looking for.
 */
function mockNameOf(mock: MockFn): string {
  const read: unknown = Reflect.get(mock, 'getMockName');
  const name: unknown = typeof read === 'function' ? read.call(mock) : undefined;

  return typeof name === 'string' && name !== 'vi.fn()' ? name : 'spy';
}

/**
 * The argument maps behind a spy's two chains, in lookup order.
 *
 * Read off the spy's mark, which is where `function-spy` keeps the state a chain writes into. A
 * mock branded with plain `true` — the accessor spies, a hand-marked double — carries no state and
 * answers with nothing configured, which is the truth about it.
 */
function chainsOf(mock: MockFn): { name: string; map: ArgsMap }[] {
  const mark: unknown = Reflect.get(mock, AUTO_SPY_MARK);
  const state: unknown = isObject(mark) ? Reflect.get(mark, 'state') : undefined;

  if (!isObject(state)) {
    return [];
  }

  const chains: { name: string; map: ArgsMap }[] = [];

  for (const name of CHAIN_NAMES) {
    const chain: unknown = Reflect.get(state, name);
    const map: unknown = isObject(chain) ? Reflect.get(chain, 'argsToValuesMap') : undefined;

    if (isArgsMap(map)) {
      chains.push({ name, map });
    }
  }

  return chains;
}

/** Both chains' configs flattened into one numbering, so a call can be attributed to a single number. */
function configLines(mock: MockFn): ConfigLine[] {
  const lines: ConfigLine[] = [];

  for (const chain of chainsOf(mock)) {
    for (const entry of chain.map.configuredEntries()) {
      lines.push({
        index: lines.length + 1,
        text: `${chain.name}(${bareArgs(entry.args)})`,
        matches: (actualArgs: unknown[]): boolean => entry.matches(actualArgs),
      });
    }
  }

  return lines;
}

/** `load — 3 calls, 2 configured, none matched` — the whole state of one member in one line. */
function headline(name: string, callCount: number, configCount: number, matchedCount: number): string {
  const calls = callCount === 0 ? 'never called' : `${callCount} ${callCount === 1 ? 'call' : 'calls'}`;

  if (configCount === 0) {
    return `${name} — ${calls}, nothing configured`;
  }

  // The two states a reader most often arrives in deserve saying outright, not leaving to be
  // inferred from a list of configs next to a list of calls that share no number.
  const verdict = callCount > 0 && matchedCount === 0 ? ', none matched' : '';

  return `${name} — ${calls}, ${configCount} configured${verdict}`;
}

function explainMember(member: SpiedMember): string {
  const configs = configLines(member.mock);
  const calls = getMockAdapter().getCalls(member.mock);
  const hits = calls.map((args) => configs.find((config) => config.matches(args)));
  const lines = [headline(member.name, calls.length, configs.length, hits.filter((hit) => hit !== undefined).length)];

  if (configs.length > 0) {
    lines.push('  configured:', ...configs.map((config) => `    #${config.index} ${config.text}`));
  }

  if (calls.length > 0) {
    lines.push('  calls:', ...calls.map((args, position) => callLine(member.name, args, position, configs.length, hits[position])));
  }

  return lines.join('\n');
}

/** One recorded call and what answered it — nothing to attribute when the spy has no configs at all. */
function callLine(name: string, args: unknown[], position: number, configCount: number, hit: ConfigLine | undefined): string {
  const call = `    #${position + 1} ${asCall(name, args)}`;

  if (configCount === 0) {
    return call;
  }

  return `${call} -> ${hit ? `matched #${hit.index}` : NO_MATCH_OUTCOME}`;
}

/** The accessor spies a class-based double keeps in its `accessorSpies` bag, read without touching the live accessors. */
function accessorMembers(spy: object): SpiedMember[] {
  const bag: unknown = Object.getOwnPropertyDescriptor(spy, 'accessorSpies')?.value;

  if (!isObject(bag)) {
    return [];
  }

  return [...bagHalf(bag, 'getters', 'get'), ...bagHalf(bag, 'setters', 'set')];
}

function bagHalf(bag: object, half: 'getters' | 'setters', label: string): SpiedMember[] {
  const record: unknown = Reflect.get(bag, half);

  if (!isObject(record)) {
    return [];
  }

  return Object.entries(record).flatMap(([property, mock]) =>
    isMarkedMock(mock) ? [{ name: `${label} ${property}`, property, mock }] : [],
  );
}

/**
 * Every spied member of an assembled double, in own-key order.
 *
 * Live accessors are skipped and never read: an accessor spy would record a call just for being
 * looked at, and an un-materialised lazy method would be built only to report that it has nothing.
 */
function collectMembers(spy: object): SpiedMember[] {
  const found: { key: PropertyKey; mock: MockFn }[] = [];

  for (const key of Reflect.ownKeys(spy)) {
    const descriptor = Object.getOwnPropertyDescriptor(spy, key);

    if (!descriptor?.enumerable || descriptor.get || descriptor.set) {
      continue;
    }

    const { value } = descriptor;

    if (isMarkedMock(value)) {
      found.push({ key, mock: value });
    }
  }

  return [...numberSymbolKeys(found), ...accessorMembers(spy)];
}

function numberSymbolKeys(found: readonly { key: PropertyKey; mock: MockFn }[]): SpiedMember[] {
  const totals = new Map<string, number>();
  const seen = new Map<string, number>();

  for (const { key } of found) {
    if (typeof key === 'symbol') {
      totals.set(key.toString(), (totals.get(key.toString()) ?? 0) + 1);
    }
  }

  return found.map(({ key, mock }) => {
    const printed = typeof key === 'symbol' ? key.toString() : '';
    const index = (seen.get(printed) ?? 0) + 1;

    seen.set(printed, index);

    return { name: keyName(key, { index, of: totals.get(printed) ?? 0 }), property: key, mock };
  });
}

/**
 * The members `explainSpy(spy, 'name')` asks about.
 *
 * The accessor bag is consulted first so a getter-backed property is answered from the bag rather
 * than by invoking it. Everything else is an ordinary property read, which is what materialises a
 * lazy method or an untouched `createAutoMock` key — neither records a call.
 */
function membersNamed(spy: object, property: string | symbol): SpiedMember[] {
  const accessors = accessorMembers(spy).filter((member) => member.property === property);

  if (accessors.length > 0) {
    return accessors;
  }

  const value: unknown = Reflect.get(spy, property);

  return isMarkedMock(value) ? [{ name: keyName(property), property, mock: value }] : [];
}

function sections(spy: object | null | undefined, method: string | symbol | undefined): string[] {
  // A spec that is already red usually hands over a double that was never wired up.
  if (!isObject(spy) && typeof spy !== 'function') {
    return [nothingFound(spy)];
  }

  const members = method === undefined ? collectMembers(spy) : membersNamed(spy, method);

  if (members.length > 0) {
    return members.map(explainMember);
  }

  // Reached last, because a `mockDeep` node is a spy *and* a container: `explainSpy(api.repo, 'find')`
  // asks about the child, not about the node printed under the child's name.
  if (isMarkedMock(spy)) {
    return [explainMember({ name: method === undefined ? mockNameOf(spy) : keyName(method), property: method ?? '', mock: spy })];
  }

  return [method === undefined ? nothingFound(spy) : notADouble(method, Reflect.get(spy, method))];
}

/**
 * Explain what a double is configured to answer and what it was actually asked.
 *
 * With no `method`, every spied member that the double exposes is reported; with one, only that
 * member. The result is a report to print — `console.log(explainSpy(users))` — not something to
 * assert on.
 *
 * @example
 * ```ts
 * const users = createSpyFromClass(UserService);
 * users.load.calledWith(1).resolveWith('ok');
 *
 * await users.load(2);
 *
 * console.log(explainSpy(users, 'load'));
 * // [vitest-auto-spy] explainSpy
 * //
 * // load — 1 call, 1 configured, none matched
 * //   configured:
 * //     #1 calledWith(1)
 * //   calls:
 * //     #1 load(2) -> no configured arguments matched; the default value was used
 * ```
 *
 * @param spy A double, or a single function spy off one. `null`, `undefined` or a primitive is reported, not thrown on.
 * @param method Restrict the report to one member; a symbol key is accepted as well as a name.
 * @returns A human-readable report; never throws, whatever it was handed.
 */
export function explainSpy(spy: object | null | undefined, method?: string | symbol): string {
  return `${HEADER}\n\n${sections(spy, method).join('\n\n')}`;
}
