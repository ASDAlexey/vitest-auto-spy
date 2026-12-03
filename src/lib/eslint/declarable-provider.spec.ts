import * as tsParser from '@typescript-eslint/parser';
import type { Linter } from 'eslint';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { DECLARABLE_FIXTURES } from './declarable-provider.mock';
import { fixRule, runRule } from './run-rule';
import { TYPED_PROGRAM_TIMEOUT, type TypedFixtureRoot, createTypedFixtureRoot } from './typed-fixture-root';

let fixtureRoot: TypedFixtureRoot;
let linter: Linter;

beforeAll(() => {
  fixtureRoot = createTypedFixtureRoot('vas-declarable-provider-', DECLARABLE_FIXTURES, {
    compilerOptions: { experimentalDecorators: true },
  });
  ({ linter } = fixtureRoot);
}, TYPED_PROGRAM_TIMEOUT);

afterAll(() => fixtureRoot.remove());

function lint(fixture: string): ReturnType<typeof runRule> {
  return runRule('prefer-provide-auto-spy', DECLARABLE_FIXTURES[fixture] ?? '', {
    filename: fixture,
    linter,
    languageOptions: {
      parser: tsParser,
      parserOptions: fixtureRoot.parserOptions,
    },
  });
}

describe('explicit DI providers for declarables', () => {
  it('keeps imported Angular-decorated and compiled declarables in their supported explicit provider form', () => {
    expect(lint('imported.spec.ts')).toEqual([]);
  });

  it('still reports services, directive-like names and unrelated decorators', () => {
    expect(lint('services.spec.ts')).toHaveLength(3);
  });

  it('keeps the factory import a declarable still uses when fixing a service beside it', () => {
    const fixed = fixRule('prefer-provide-auto-spy', DECLARABLE_FIXTURES['mixed.spec.ts'] ?? '', {
      filename: 'mixed.spec.ts',
      linter,
      languageOptions: {
        parser: tsParser,
        parserOptions: fixtureRoot.parserOptions,
      },
    });

    expect(fixed.output).toContain("import { createSpyFromClass } from 'vitest-auto-spy'");
    expect(fixed.output).toContain('useValue: createSpyFromClass(FocusDirective)');
    expect(fixed.output).toContain('provideAutoSpy(CartService)');
    expect(fixed.messages).toEqual([]);
  });
});
