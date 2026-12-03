import * as tsParser from '@typescript-eslint/parser';
import { Linter } from 'eslint';
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** What a type-aware spec lints through: the fixture directory, a linter bound to it, and the parser options of its program. */
export interface TypedFixtureRoot {
  root: string;
  linter: Linter;
  parserOptions: { disallowAutomaticSingleRunInference: true; project: string[]; tsconfigRootDir: string };
  remove: () => void;
}

export interface TypedFixtureOptions {
  compilerOptions?: object;
  /** Links the repository's `node_modules`, for fixtures that import a real package. */
  linkNodeModules?: boolean;
}

const STRICT_COMPILER_OPTIONS = {
  target: 'ES2022',
  module: 'ESNext',
  moduleResolution: 'bundler',
  strict: true,
  skipLibCheck: true,
};

/** For the `beforeAll` that builds the program: one that imports Angular takes over 10 s under the loaded gate. */
export const TYPED_PROGRAM_TIMEOUT = 60_000;

// No DOM lib or ambient @types: the program builds ~5x faster. Built here, in beforeAll, its cost
// stays out of the first test's 5 s timeout, which kept failing on a loaded machine.
export function createTypedFixtureRoot(
  prefix: string,
  fixtures: Record<string, string>,
  options: TypedFixtureOptions = {},
): TypedFixtureRoot {
  const root = mkdtempSync(join(tmpdir(), prefix));
  const { compilerOptions = STRICT_COMPILER_OPTIONS, linkNodeModules = false } = options;

  if (linkNodeModules) {
    symlinkSync(join(process.cwd(), 'node_modules'), join(root, 'node_modules'), 'dir');
  }

  writeFileSync(
    join(root, 'tsconfig.json'),
    JSON.stringify({ compilerOptions: { lib: ['ES2022'], types: [], ...compilerOptions }, include: ['*.ts'] }),
  );
  Object.entries(fixtures).forEach(([name, code]) => writeFileSync(join(root, name), code));

  const parserOptions = { disallowAutomaticSingleRunInference: true as const, project: ['./tsconfig.json'], tsconfigRootDir: root };

  Object.entries(fixtures)
    .slice(0, 1)
    .forEach(([name, code]) => tsParser.parseForESLint(code, { ...parserOptions, filePath: join(root, name) }));

  return {
    root,
    linter: new Linter({ configType: 'flat', cwd: root }),
    parserOptions,
    remove: () => rmSync(root, { recursive: true, force: true }),
  };
}
