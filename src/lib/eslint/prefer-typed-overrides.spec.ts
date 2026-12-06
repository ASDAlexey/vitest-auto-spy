import { Linter } from 'eslint';
import { describe, expect, it } from 'vitest';

import plugin from '../../eslint-plugin';
import { runRule } from './run-rule';

const RULE = 'prefer-typed-overrides';
const ANGULAR = `import { provideAutoSpy } from 'vitest-auto-spy/angular';`;
const BAG = `const overrides = { enabled: true };`;
const PROVIDER = `provideAutoSpy(FlagsService, { overrides });`;

function lint(code: string): ReturnType<typeof runRule> {
  return runRule(RULE, `${ANGULAR}\n${code}`);
}

describe(RULE, () => {
  it('reports the declaration of a single-use shorthand bag', () => {
    expect(lint(`${BAG}\n${PROVIDER}`)).toEqual([expect.objectContaining({ messageId: 'untyped', line: 2 })]);
  });

  it('recognizes an explicit property and an aliased Bun Angular import', () => {
    const code = `import { provideAutoSpy as provide } from 'vitest-auto-spy/bun-angular';
      function setup() {
        const flags = { enabled: true };
        return provide(FlagsService, { returns: {}, 'overrides': flags });
      }`;

    expect(runRule(RULE, code)).toEqual([expect.objectContaining({ message: expect.stringContaining('Check flags at its declaration') })]);
  });

  it.each([
    ['an inline bag', 'provideAutoSpy(FlagsService, { overrides: { enabled: true } });'],
    ['an annotated bag', `const overrides: DeepPartial<FlagsService> = { enabled: true }; ${PROVIDER}`],
    ['a satisfies check', `const overrides = { enabled: true } satisfies DeepPartial<FlagsService>; ${PROVIDER}`],
    ['an assertion', `const overrides = { enabled: true } as const; ${PROVIDER}`],
    ['an empty bag', `const overrides = {}; ${PROVIDER}`],
    ['a bag built by a factory', `const overrides = buildFlags(); ${PROVIDER}`],
    ['a spread mixed with a known key inside the bag', `const overrides = { enabled: true, ...flags }; ${PROVIDER}`],
    ['a computed key inside the bag', `const overrides = { [flag]: true }; ${PROVIDER}`],
    ['a spread in the configuration', `${BAG} provideAutoSpy(FlagsService, { overrides, ...other });`],
    ['a duplicate overrides key', `${BAG} provideAutoSpy(FlagsService, { overrides, 'overrides': {} });`],
    ['a configuration without overrides', `${BAG} provideAutoSpy(FlagsService, { returns: overrides });`],
    ['a configuration from a variable', `${BAG} const config = { overrides }; provideAutoSpy(FlagsService, config);`],
    ['an explicit type argument', `${BAG} provideAutoSpy<Flags>(FlagsService, { overrides });`],
    ['an indirect token', `${BAG} provideAutoSpy(getToken(), { overrides });`],
    ['a reused bag', `${BAG} ${PROVIDER} ${PROVIDER}`],
    ['a bag used as a type', `${BAG} type Flags = typeof overrides; ${PROVIDER}`],
    ['an exported bag', `export ${BAG} ${PROVIDER}`],
    ['a bag exported by name', `${BAG} export { overrides }; ${PROVIDER}`],
    ['a mutable binding', `let overrides = { enabled: true }; ${PROVIDER}`],
    ['a bag from destructuring', `const { overrides } = setup(); ${PROVIDER}`],
    ['a captured bag', `${BAG} function setup() { ${PROVIDER} }`],
    [
      'a default parameter using the outer bag',
      `const overrides = loadFlags(); function setup(provider = provideAutoSpy(FlagsService, { overrides })) { ${BAG} use(overrides); }`,
    ],
    ['a parameter shadowing the bag', `${BAG} function setup(overrides: Flags) { use(overrides); ${PROVIDER} }`],
    ['a shadowed provider', `${BAG} function setup(provideAutoSpy: ProviderFactory) { ${PROVIDER} }`],
  ])('leaves %s alone', (_scenario, code) => {
    expect(lint(code)).toEqual([]);
  });

  it('ignores third-party providers', () => {
    expect(runRule(RULE, `import { provideAutoSpy } from './helpers'; ${BAG} ${PROVIDER}`)).toEqual([]);
  });

  it.each([
    ['flags.spec.js', false],
    ['flags.spec.ts.js', false],
    ['flags.spec.ats', false],
    ['flags.mts', true],
    ['flags.cts', true],
    ['flags.tsx', true],
  ])('checks only TypeScript file extensions (%s)', (filename, reports) => {
    const id = `vitest-auto-spy/${RULE}`;
    const config = [{ files: ['**/*.*'], plugins: plugin.configs.recommended.plugins, rules: { [id]: 'error' as const } }];

    expect(new Linter().verify(`${ANGULAR}\n${BAG}\n${PROVIDER}`, config, filename).map((message) => message.ruleId)).toEqual(
      reports ? [id] : [],
    );
  });
});
