/**
 * The one rule here that needs a type checker, so the one spec that has to build a real program.
 *
 * The other rules are linted from a string; this one cannot be. `parserOptions.project` resolves
 * against files on disk, so every fixture is written into a throwaway directory with its own
 * `tsconfig.json` **before** the first parse — one program, built once, covering all of them. A
 * fixture written afterwards would be linted against a program that predates it, and the rule would
 * report nothing for reasons that have nothing to do with the rule.
 *
 * The false-positive cases carry the weight here. A syntactic version of this rule reports
 * `process.env['X']`, `params['id']` and an indexed access type, which in a real suite is hundreds of
 * reports on correct code — so those shapes are pinned as *silent*, next to the ones that must speak.
 */
import * as tsParser from '@typescript-eslint/parser';
import type { LintMessage, Linter } from 'eslint';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { hiddenMemberOf } from './private-access';
import { FIXTURES } from './private-access.mock';
import type { EsMemberExpression, ParserServices, RuleContext } from './rule-types';
import { runRule } from './run-rule';
import { TYPED_PROGRAM_TIMEOUT, type TypedFixtureRoot, createTypedFixtureRoot } from './typed-fixture-root';

/** Built in `beforeAll`: a flat config matches `files` against the linter's own cwd, and the
 * fixtures live in a throwaway directory rather than under the repository. */
let linter: Linter;

/**
 * Single-run inference off, because this suite lints one fixture more than once.
 *
 * `@typescript-eslint/parser` infers a "single run" from `CI=true` or an `eslint` binary in `argv`,
 * and in that mode the **second** parse of a file falls back to an isolated one-file program — no
 * `./card`, no `paths`, no `baseUrl`. Left inferred, this file passes on a laptop and fails on a
 * runner. The option is the parser's own opt-out, and it is what makes the program the same one in
 * both places.
 */
const TYPED = { disallowAutomaticSingleRunInference: true } as const;

let root: string;
let fixtureRoot: TypedFixtureRoot;

beforeAll(() => {
  fixtureRoot = createTypedFixtureRoot('vas-private-access-', FIXTURES);
  ({ root, linter } = fixtureRoot);
}, TYPED_PROGRAM_TIMEOUT);

afterAll(() => {
  fixtureRoot.remove();
});

/** Lint one fixture with the rule on and a real program behind it. */
function lintTyped(fixture: string): LintMessage[] {
  return runRule('no-private-member-access', FIXTURES[fixture] ?? '', {
    filename: fixture,
    linter,
    languageOptions: { parser: tsParser, parserOptions: { ...TYPED, project: ['./tsconfig.json'], tsconfigRootDir: root } },
  });
}

/** The same lint with the inference left alone, which is what a runner gets. */
function lintInferred(fixture: string): LintMessage[] {
  return runRule('no-private-member-access', FIXTURES[fixture] ?? '', {
    filename: fixture,
    linter,
    languageOptions: { parser: tsParser, parserOptions: { project: ['./tsconfig.json'], tsconfigRootDir: root } },
  });
}

/** The same fixture with no project behind it — the configuration most suites start from. */
function lintUntyped(fixture: string): LintMessage[] {
  return runRule('no-private-member-access', FIXTURES[fixture] ?? '', {
    filename: fixture,
    linter,
    languageOptions: { parser: tsParser },
  });
}

describe('no-private-member-access — the shapes it must report', () => {
  it.each([
    ['private-field.spec.ts', 'secret', 'private'],
    ['protected-field.spec.ts', 'shielded', 'protected'],
    ['private-method.spec.ts', 'hide', 'private'],
    ['parameter-property.spec.ts', 'http', 'private'],
  ])('reports %s', (fixture, name, accessibility) => {
    const [message, ...rest] = lintTyped(fixture);

    expect(rest).toEqual([]);
    expect(message?.message).toMatch(new RegExp(`^\`\\w+\\['${name}'\\]\` reaches a \`${accessibility}\` member`));
  });

  it('reports bracket and cast access when every union constituent hides the member', () => {
    const messages = lintTyped('union-hidden.spec.ts');

    expect(messages).toMatchObject([
      { line: 4, column: 6 },
      { line: 5, column: 6 },
    ]);
    expect(messages[0]?.message).toContain('a `private` member');
    expect(messages[1]?.message).toContain('the `protected` check');
  });

  it('resolves a key parked in a const, because the name comes from the type and not the source', () => {
    expect(lintTyped('const-key.spec.ts').map((message) => /reaches a `\w+` member/.exec(message.message)?.[0])).toEqual([
      'reaches a `private` member',
    ]);
  });

  it('names the public surface and the template, rather than only saying no', () => {
    const [message] = lintTyped('private-field.spec.ts');

    expect(message?.message).toContain('public API or the rendered template');
  });

  /**
   * The third escape, and the one that needs the checker most: the access itself is dotted, so the
   * compiler *did* check visibility — against a type the spec substituted a line earlier. Reported
   * from a suite where five of them sat in one file.
   */
  it.each([
    ['cast-any.spec.ts', 'secret', 'private'],
    ['cast-double.spec.ts', 'hide', 'private'],
    ['cast-decoy.spec.ts', 'shielded', 'protected'],
    ['cast-angle.spec.ts', 'secret', 'private'],
  ])('reports %s', (fixture, name, accessibility) => {
    const [message, ...rest] = lintTyped(fixture);

    expect(rest).toEqual([]);
    expect(message?.message).toMatch(new RegExp(`^The cast in \`\\(.+\\)\\.${name}\` switches off the \`${accessibility}\` check`));
  });

  it('unwraps the cast for a bracket read too, where the cast would otherwise hide the type', () => {
    // `(card as any)['secret']` resolves the key fine and then asks `any` for the member, which
    // answers nothing — so the computed branch has to look underneath the cast as well.
    expect(lintTyped('cast-bracket.spec.ts')).toHaveLength(1);
  });

  it('reports a spy taken through Object.getPrototypeOf, which needs no types at all', () => {
    const [message, ...rest] = lintTyped('prototype-spy.spec.ts');

    expect(rest).toEqual([]);
    expect(message?.message).toMatch(/^`vi\.spyOn\(Object\.getPrototypeOf\(card\), [^`]*\)` spies through the prototype/);
  });
});

/**
 * Why this half is longer than the half above: bracket access is ordinary TypeScript, and the rule
 * is only worth having if it stays quiet on all of it. Each of these was counted in a real suite
 * before the rule existed — index signatures on `process.env`, on a route's `queryParams`, on a
 * `dataset`, and an indexed access type in a type position.
 */
describe('no-private-member-access — the shapes it must not report', () => {
  it.each([
    ['public-member.spec.ts'],
    ['union-mixed.spec.ts'],
    ['dynamic-key.spec.ts'],
    ['index-signatures.spec.ts'],
    ['indexed-access-type.spec.ts'],
    ['library-declaration.spec.ts'],
    ['ordinary-spy.spec.ts'],
    ['cast-public.spec.ts'],
    ['dotted-no-cast.spec.ts'],
  ])('says nothing about %s', (fixture) => {
    expect(lintTyped(fixture)).toEqual([]);
  });

  it('says nothing at all without a project, rather than falling back to the syntax', () => {
    // A type-aware rule that degrades into a syntactic one is the noisy rule wearing a hat: every
    // `env['KEY']` in the suite would be reported by a rule the reader believes checks types.
    expect(lintUntyped('private-field.spec.ts')).toEqual([]);
    // The prototype escape needs no checker, so that half keeps working either way.
    expect(lintUntyped('prototype-spy.spec.ts').map((message) => message.message.slice(0, 30))).toEqual(['`vi.spyOn(Object.getPrototypeO']);
  });
});

/**
 * The two halves of "no type information" that a linted file cannot tell apart.
 *
 * ESLint hands a rule `{}` for a parser that publishes nothing, and `@typescript-eslint/parser`
 * publishes the two node maps but no `program` when it was given no project. Both mean the same
 * thing here — say nothing — and only a direct call can put the second one in front of the rule.
 */
describe('hiddenMemberOf without a full set of services', () => {
  const node = { type: 'MemberExpression' } as unknown as EsMemberExpression;

  const contextWith = (parserServices: ParserServices): RuleContext =>
    ({ sourceCode: { parserServices }, options: [], report: () => undefined }) as unknown as RuleContext;

  it.each([
    ['nothing published at all', {}],
    ['maps but no program', { esTreeNodeToTSNodeMap: { get: () => ({}) }, tsNodeToESTreeNodeMap: { get: () => undefined } }],
    [
      'a program but no maps',
      {
        program: {
          getTypeChecker: () => ({
            getTypeAtLocation: () => ({ getProperty: () => undefined, getProperties: () => [], getCallSignatures: () => [] }),
          }),
        },
      },
    ],
  ])('answers nothing given %s', (_case, services: ParserServices) => {
    expect(hiddenMemberOf(contextWith(services), node)).toBeUndefined();
  });

  it('answers nothing when the checker throws instead of answering', () => {
    const throwing = {
      program: {
        getTypeChecker: () => ({
          getTypeAtLocation: () => {
            throw new TypeError("Cannot read properties of undefined (reading 'includes')");
          },
        }),
      },
      esTreeNodeToTSNodeMap: { get: () => ({}) },
      tsNodeToESTreeNodeMap: { get: () => undefined },
    } as unknown as ParserServices;
    const computed = { type: 'MemberExpression', computed: true, object: {}, property: {} } as unknown as EsMemberExpression;

    expect(hiddenMemberOf(contextWith(throwing), computed)).toBeUndefined();
  });
});

/**
 * The failure that got past every local run and took a release build down.
 *
 * `@typescript-eslint/parser` infers a single run from `CI=true`, and in that mode the second parse
 * of one file falls back to an isolated one-file program. TypeScript 6.0.3 then throws while
 * building an error message for it — `getLocalModuleSpecifier` on a program with neither `paths` nor
 * `baseUrl` — and the throw came back out of the rule and ended the whole lint run. The isolated
 * program cannot see `./card`, so nothing to report is the right answer; the crash was not.
 */
describe('a second parse of one file in single-run mode', () => {
  it('reports on the first parse and stays silent on the second, rather than throwing', () => {
    process.env['TSESTREE_SINGLE_RUN'] = 'true';

    try {
      expect(lintInferred('single-run.spec.ts')).toHaveLength(1);
      expect(lintInferred('single-run.spec.ts')).toEqual([]);
    } finally {
      delete process.env['TSESTREE_SINGLE_RUN'];
    }
  });
});
