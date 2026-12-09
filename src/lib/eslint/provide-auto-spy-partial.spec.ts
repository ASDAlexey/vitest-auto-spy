import * as tsParser from '@typescript-eslint/parser';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { PARTIAL_PROVIDER_FIXTURES } from './provide-auto-spy-partial.mock';
import { type RuleRun, fixRule, runRule } from './run-rule';
import { TYPED_PROGRAM_TIMEOUT, type TypedFixtureRoot, createTypedFixtureRoot } from './typed-fixture-root';

const RULE = 'prefer-provide-auto-spy';
type Fixture = keyof typeof PARTIAL_PROVIDER_FIXTURES;

let fixtureRoot: TypedFixtureRoot;

beforeAll(() => {
  fixtureRoot = createTypedFixtureRoot('vas-partial-provider-', PARTIAL_PROVIDER_FIXTURES, { linkNodeModules: true });
}, TYPED_PROGRAM_TIMEOUT);

afterAll(() => fixtureRoot.remove());

function typedRun(filename: Fixture): RuleRun {
  return {
    filename,
    linter: fixtureRoot.linter,
    languageOptions: { parser: tsParser, parserOptions: fixtureRoot.parserOptions },
  };
}

describe('prefer-provide-auto-spy for partial service values', () => {
  it.each([
    ['service.spec.ts', 'preferProvideAutoSpy'],
    ['injectable.spec.ts', 'preferProvideAutoSpy'],
    ['router.spec.ts', 'preferProvideAutoSpy'],
    ['override.spec.ts', 'preferProvideAutoSpyInOverride'],
    ['named-literal.spec.ts', 'preferProvideAutoSpy'],
  ] satisfies [Fixture, string][])('reports %s without rewriting it', (fixture, expectedMessageId) => {
    const code = PARTIAL_PROVIDER_FIXTURES[fixture];
    const result = fixRule(RULE, code, typedRun(fixture));

    expect(result).toMatchObject({ fixed: false, output: code });
    expect(result.messages).toMatchObject([{ messageId: expectedMessageId }]);
    expect(result.messages.map(({ suggestions }) => suggestions)).toStrictEqual([undefined]);
  });

  it.each([
    ['token-config.spec.ts', 'a partial value using a known InjectionToken config key'],
    ['complete-value.spec.ts', 'a complete service value'],
    ['undecorated.spec.ts', 'an undecorated class'],
    ['non-di.spec.ts', 'a standalone fixture with a providers array'],
    ['fake-testbed.spec.ts', 'a non-Angular TestBed'],
    ['factory.spec.ts', 'a fixture factory call'],
    ['multi.spec.ts', 'a multi provider'],
    ['callback.spec.ts', 'a callback passed as a service member'],
  ] satisfies [Fixture, string][])('leaves %s alone (%s)', (fixture, _reason) => {
    expect(runRule(RULE, PARTIAL_PROVIDER_FIXTURES[fixture], typedRun(fixture))).toStrictEqual([]);
  });

  it('leaves a partial service value alone without a TypeScript program', () => {
    const filename = 'service.spec.ts';

    expect(runRule(RULE, PARTIAL_PROVIDER_FIXTURES[filename], { filename })).toStrictEqual([]);
  });
});
