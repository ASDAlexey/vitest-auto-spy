import { afterEach, describe, expect, it } from 'vitest';

import { runDoctor } from '../doctor';
import { readProfile } from '../profile';
import { createTempRepo, removeTempRepos } from '../temp-repo';
import { checkEslintLegacyPlugin } from './eslint-legacy-plugin';

const manifest = '{ "devDependencies": { "eslint": "^8", "vitest-auto-spy": "*" } }';
const legacyConfig = '{ "plugins": ["vitest-auto-spy"] }';
const profile = (files: Record<string, string>) => readProfile(createTempRepo({ 'package.json': manifest, ...files }));

const finding = {
  check: 'eslint-plugin-legacy-config',
  severity: 'info',
  message:
    'Legacy ESLint resolves the plugin name `vitest-auto-spy` as `eslint-plugin-vitest-auto-spy`, not as the `vitest-auto-spy/eslint-plugin` export.',
  fix: 'In a flat ESLint config, import the plugin from `vitest-auto-spy/eslint-plugin` and register it as `vitest-auto-spy`.',
};

describe(checkEslintLegacyPlugin, () => {
  afterEach(removeTempRepos);

  it('reports a root JSON legacy config in doctor', () => {
    const findings = runDoctor(profile({ '.eslintrc.json': legacyConfig }));

    expect(findings.filter(({ check }) => check === finding.check)).toStrictEqual([{ ...finding, file: '.eslintrc.json' }]);
  });

  it('reports an extensionless JSON config and a manifest ESLint config separately', () => {
    const repo = profile({
      '.eslintrc': legacyConfig,
      'package.json': `{ "devDependencies": { "vitest-auto-spy": "*" }, "eslintConfig": ${legacyConfig} }`,
    });

    expect(checkEslintLegacyPlugin(repo)).toStrictEqual([
      { ...finding, file: '.eslintrc' },
      { ...finding, file: 'package.json' },
    ]);
  });

  it.each(['js', 'mjs', 'cjs', 'ts', 'mts', 'cts'])('skips legacy config when eslint.config.%s exists', (extension) => {
    const repo = profile({ '.eslintrc.json': legacyConfig, [`eslint.config.${extension}`]: 'export default [];' });

    expect(checkEslintLegacyPlugin(repo)).toStrictEqual([]);
  });

  it.each([
    ['a non-JSON legacy config', { '.eslintrc': 'plugins: [vitest-auto-spy]' }],
    ['a nested config', { 'packages/app/.eslintrc.json': legacyConfig }],
    ['a different plugin name', { '.eslintrc.json': '{ "plugins": ["@example/vitest-auto-spy"] }' }],
    ['an invalid plugin list', { '.eslintrc.json': '{ "plugins": "vitest-auto-spy" }' }],
    ['a repository without the library', { '.eslintrc.json': legacyConfig, 'package.json': '{}' }],
    [
      'a declared standalone plugin',
      {
        '.eslintrc.json': legacyConfig,
        'package.json': '{ "devDependencies": { "vitest-auto-spy": "*", "eslint-plugin-vitest-auto-spy": "*" } }',
      },
    ],
    [
      'a resolvable standalone plugin',
      {
        '.eslintrc.json': legacyConfig,
        'node_modules/eslint-plugin-vitest-auto-spy/index.js': 'throw new Error("Do not load the plugin");',
      },
    ],
  ] satisfies [string, Record<string, string>][])('skips %s', (_label, files) => {
    expect(checkEslintLegacyPlugin(profile(files))).toStrictEqual([]);
  });
});
