import { createRequire } from 'node:module';
import { join } from 'node:path';

import { parseJsonc, pathExists, readTextFile } from '../fs-scan';
import { type Profile, isRecord } from '../profile';
import type { Finding } from '../report';

const PLUGIN = 'vitest-auto-spy';
const LEGACY_PACKAGE = 'eslint-plugin-vitest-auto-spy';
const LEGACY_CONFIGS = ['.eslintrc.json', '.eslintrc', 'package.json'];
const FLAT_EXTENSIONS = ['js', 'mjs', 'cjs', 'ts', 'mts', 'cts'];

function namesLegacyPlugin(cwd: string, file: string): boolean {
  const parsed = parseJsonc(readTextFile(join(cwd, file)) ?? '');

  if (!isRecord(parsed)) {
    return false;
  }

  const config = file === 'package.json' ? parsed['eslintConfig'] : parsed;

  return isRecord(config) && Array.isArray(config['plugins']) && config['plugins'].includes(PLUGIN);
}

function resolvesLegacyPackage(cwd: string): boolean {
  try {
    createRequire(join(cwd, 'package.json')).resolve(LEGACY_PACKAGE);

    return true;
  } catch {
    return false;
  }
}

export function checkEslintLegacyPlugin(profile: Profile): Finding[] {
  const { cwd, dependencies } = profile;

  if (
    dependencies[PLUGIN] === undefined ||
    dependencies[LEGACY_PACKAGE] !== undefined ||
    FLAT_EXTENSIONS.some((extension) => pathExists(join(cwd, `eslint.config.${extension}`)))
  ) {
    return [];
  }

  const files = LEGACY_CONFIGS.filter((file) => namesLegacyPlugin(cwd, file));

  if (files.length === 0 || resolvesLegacyPackage(cwd)) {
    return [];
  }

  return files.map((file) => ({
    check: 'eslint-plugin-legacy-config',
    severity: 'info',
    file,
    message:
      'Legacy ESLint resolves the plugin name `vitest-auto-spy` as `eslint-plugin-vitest-auto-spy`, not as the `vitest-auto-spy/eslint-plugin` export.',
    fix: 'In a flat ESLint config, import the plugin from `vitest-auto-spy/eslint-plugin` and register it as `vitest-auto-spy`.',
  }));
}
