/**
 * The one spec here that has to know what the checker really does with Angular's brand.
 *
 * A signal is branded through a symbol-keyed property, which the checker lists as `__@SIGNAL@53` —
 * the trailing number differs per program — and `getProperty('ɵSIGNAL')` by plain name finds none of
 * them. So the fixtures import the real `@angular/core` through a symlinked `node_modules`, and the
 * false-positive cases carry the weight: a method, a plain function, a getter and a non-matcher
 * assertion must all stay silent, because a syntactic version of this rule would report every
 * `expect(x()).toBe(…)` in a suite.
 */
import * as tsParser from '@typescript-eslint/parser';
import type { LintMessage, Linter } from 'eslint';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { FIXTURES } from './prefer-to-have-signal-value.mock';
import { fixRule, runRule } from './run-rule';
import { TYPED_PROGRAM_TIMEOUT, type TypedFixtureRoot, createTypedFixtureRoot } from './typed-fixture-root';

const RULE = 'prefer-to-have-signal-value';

let fixtureRoot: TypedFixtureRoot;

/** A linter bound to the fixture root, where `files` patterns and the program both resolve. */
let linter: Linter;

beforeAll(() => {
  fixtureRoot = createTypedFixtureRoot('vas-signal-value-', FIXTURES, { linkNodeModules: true });
  ({ linter } = fixtureRoot);
}, TYPED_PROGRAM_TIMEOUT);

afterAll(() => {
  fixtureRoot.remove();
});

/** Read per call: both are assigned in `beforeAll`, which module scope runs first. */
const typedOptions = (): { linter: Linter; languageOptions: object } => ({
  linter,
  languageOptions: { parser: tsParser, parserOptions: fixtureRoot.parserOptions },
});

const lintTyped = (fixture: string): LintMessage[] => runRule(RULE, FIXTURES[fixture] ?? '', { filename: fixture, ...typedOptions() });

describe('prefer-to-have-signal-value — the shapes it must report', () => {
  it.each([
    ['signal-to-be.spec.ts', 'counter.total'],
    ['signal-to-equal.spec.ts', 'counter.doubled'],
    ['signal-to-strict-equal.spec.ts', 'counter.total'],
    ['negated.spec.ts', 'counter.total'],
    ['generic-type-arguments.spec.ts', 'counter.total'],
    ['strict-equal-no-arguments.spec.ts', 'counter.total'],
    ['signal-to-be-null.spec.ts', 'counter.items'],
  ])('reports the signal read inline in %s', (fixture, signal) => {
    const [message] = lintTyped(fixture);

    expect(message?.message).toContain(`expect(${signal})`);
    expect(message?.ruleId).toBe(`vitest-auto-spy/${RULE}`);
  });

  it('stays silent on a method call, a plain function, a non-matcher assertion, a plain value and a matcher on something that is not expect', () => {
    expect(lintTyped('method-call.spec.ts')).toStrictEqual([]);
    expect(lintTyped('plain-function.spec.ts')).toStrictEqual([]);
    expect(lintTyped('not-expect.spec.ts')).toStrictEqual([]);
    expect(lintTyped('non-matcher.spec.ts')).toStrictEqual([]);
    expect(lintTyped('plain-value.spec.ts')).toStrictEqual([]);
  });

  it('stays silent on a toBe that checks the identity of an object, which toHaveSignalValue compares deeply', () => {
    expect(lintTyped('object-to-be.spec.ts')).toStrictEqual([]);
    expect(lintTyped('object-to-equal.spec.ts')).toHaveLength(1);
  });

  it('reports nothing without parser services, rather than guessing from the name', () => {
    const messages = runRule(RULE, FIXTURES['signal-to-be.spec.ts'] ?? '', {
      filename: 'signal-to-be.spec.ts',
      languageOptions: { parser: tsParser },
    });

    expect(messages).toStrictEqual([]);
  });
});

describe('prefer-to-have-signal-value — the suggestion', () => {
  /** Every report's suggestion applied, one at a time, the way an editor's quick fix would. */
  const applySuggestions = (fixture: string, source = FIXTURES[fixture] ?? ''): { output: string; messages: LintMessage[] } => {
    let output = source;

    for (;;) {
      const messages = runRule(RULE, output, { filename: fixture, ...typedOptions() });
      const fix = messages.find((message) => message.suggestions?.length)?.suggestions?.[0]?.fix;

      if (fix === undefined) {
        return { output, messages };
      }

      output = output.slice(0, fix.range[0]) + fix.text + output.slice(fix.range[1]);
    }
  };

  it('leaves the file to --fix as it was: the matcher exists only once a setup file registers it', () => {
    const [message] = lintTyped('signal-to-be.spec.ts');

    expect(fixRule(RULE, FIXTURES['signal-to-be.spec.ts'] ?? '', { filename: 'signal-to-be.spec.ts', ...typedOptions() }).fixed).toBe(
      false,
    );
    expect(message?.suggestions?.[0]?.desc).toContain('registerSignalMatchers()');
  });

  it('asks nothing about a received call with arguments, which is never a signal read', () => {
    expect(lintTyped('called-with-arguments.spec.ts')).toStrictEqual([]);
  });

  it('rewrites toBe into toHaveSignalValue over the signal itself', () => {
    expect(applySuggestions('signal-to-be.spec.ts').output).toBe(
      "import { Counter } from './counter';\ndeclare const counter: Counter;\nexpect(counter.total).toHaveSignalValue(3);\n",
    );
    expect(applySuggestions('negated.spec.ts').output).toBe(
      "import { Counter } from './counter';\ndeclare const counter: Counter;\nexpect(counter.total).not.toHaveSignalValue(3);\n",
    );
  });

  it('adds an explicit strict: false option to the suggested replacement for toEqual', () => {
    expect(applySuggestions('signal-to-equal.spec.ts').output).toBe(
      "import { Counter } from './counter';\ndeclare const counter: Counter;\nexpect(counter.doubled).toHaveSignalValue(6, { strict: false });\n",
    );
  });

  it('adds strict: false after the parenthesized expected argument in the suggestion', () => {
    const fixture = 'object-to-equal.spec.ts';
    const prefix = "import { Counter } from './counter';\ndeclare const counter: Counter;\ndeclare const list: readonly string[];\n";
    const fixed = applySuggestions(fixture, `${prefix}expect(counter.items()).not.toEqual((list),);\n`);

    expect(fixed.output).toBe(`${prefix}expect(counter.items).not.toHaveSignalValue((list), { strict: false },);\n`);
    expect(fixed.messages).toStrictEqual([]);
  });

  it('suggests void 0 for an omitted expected argument when undefined is shadowed', () => {
    const fixture = 'object-to-equal.spec.ts';
    const prefix = "import { Counter } from './counter';\ndeclare const counter: Counter;\n";
    const fixed = applySuggestions(fixture, `${prefix}function check(undefined = ['item']) { expect(counter.items()).toEqual(); }\n`);

    expect(fixed.output).toBe(
      `${prefix}function check(undefined = ['item']) { expect(counter.items).toHaveSignalValue(void 0, { strict: false }); }\n`,
    );
    expect(fixed.messages).toStrictEqual([]);
  });

  it.each(['.toEqual(list, "note")', '.toEqual(...list)'])('reports but does not suggest rewriting %s', (matcher) => {
    const fixture = 'object-to-equal.spec.ts';
    const source = (FIXTURES[fixture] ?? '').replace('.toEqual(list)', matcher);
    const [message] = runRule(RULE, source, { filename: fixture, ...typedOptions() });

    expect(message?.ruleId).toBe(`vitest-auto-spy/${RULE}`);
    expect(message?.suggestions).toBeUndefined();
  });

  it('rewrites a toBe whose signal holds a primitive or whose expected value is a primitive literal', () => {
    expect(applySuggestions('primitive-to-be.spec.ts').output).toBe(
      "import { Counter } from './counter';\n" +
        'declare const counter: Counter;\n' +
        'declare const three: number;\n' +
        'expect(counter.total).toHaveSignalValue(three);\n' +
        'expect(counter.loose).toHaveSignalValue(-1);\n' +
        'expect(counter.loose).toHaveSignalValue(undefined);\n' +
        'expect(counter.loose).toHaveSignalValue(`a`);\n',
    );
  });

  it('rewrites toBeNull and toBeUndefined into toHaveSignalValue with the value they assert, .not included', () => {
    const fixed = applySuggestions('signal-to-be-null.spec.ts');

    expect(fixed.messages).toStrictEqual([]);
    expect(fixed.output).toBe(
      "import { Counter } from './counter';\n" +
        'declare const counter: Counter;\n' +
        'expect(counter.items).toHaveSignalValue(null);\n' +
        'expect(counter.items).not.toHaveSignalValue(undefined);\n',
    );
  });

  it('keeps the strict comparison a toStrictEqual had', () => {
    expect(applySuggestions('signal-to-strict-equal.spec.ts').output).toBe(
      "import { Counter } from './counter';\ndeclare const counter: Counter;\nexpect(counter.total).toHaveSignalValue(3, { strict: true });\n",
    );
    expect(applySuggestions('strict-equal-no-arguments.spec.ts').output).toBe(
      "import { Counter } from './counter';\ndeclare const counter: Counter;\nexpect(counter.total).toHaveSignalValue();\n",
    );
  });

  it('reports but leaves a received call that carries type arguments of its own', () => {
    const [message] = lintTyped('generic-type-arguments.spec.ts');

    expect(message?.suggestions).toBeUndefined();
  });
});
