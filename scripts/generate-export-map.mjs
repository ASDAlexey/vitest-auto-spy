#!/usr/bin/env node

/**
 * Generate the CLI export map and ESLint helper lists from this package's public entry points.
 *
 * Two `doctor` checks need to know which entry point exports which name: `helper-from-wrong-entry`
 * ("`provideAutoSpy` is imported from the root, which does not export it") and
 * `no-unawaited-helper` ("this `expectEmission` call is dropped on the floor"). Both claim zero
 * false positives, and a hand-written table cannot make that claim — it drifts the first time a
 * helper moves between entries, and it drifts silently, because nothing type-checks a list of
 * strings against the barrels it describes.
 *
 * So the table is derived: `exports` gives the subpath → `dist/<name>.d.ts` mapping, `dist` maps
 * back to `src/<name>.ts`, and the TypeScript API is asked for the exported symbols of each barrel
 * — which is the only way to see through the `export *` chains the barrels are made of. The same
 * program answers the second question: which of those exports have call signatures that *all*
 * return a promise. That set is `AWAITABLE_HELPERS`; nothing about it is a judgement call.
 *
 * The CLI table ships in the same tarball as the CLI, so it always describes the version that
 * is running. Drift against the consumer's *installed* version is handled at check time, not here.
 *
 * Usage:
 *   node scripts/generate-export-map.mjs           # rewrite the generated files
 *   node scripts/generate-export-map.mjs --check    # fail if a generated file is stale
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const EXPORT_MAP = 'src/cli/checks/export-map.generated.ts';
const HOOK_HELPERS = 'src/lib/eslint/hook-registering-helpers.generated.ts';
const SOURCE_PREFIX = `${join(REPO, 'src').replaceAll('\\', '/')}/`;
const HOOKS = new Set(['beforeEach', 'afterEach', 'beforeAll', 'afterAll']);
const INSTALL_ONCE_HELPERS = [
  'enableJasmineCompat',
  'registerAutoSpyDefaults',
  'trackStrayListeners',
  'trackStrayRejections',
  'trackStrayTimers',
];
const require = createRequire(import.meta.url);

function fail(message) {
  process.stderr.write(`generate-export-map: ${message}\n`);
  process.exit(1);
}

/** Subpath → the source barrel behind it, e.g. `./angular` → `src/angular.ts`. */
function entrySources(packageJson) {
  const entries = new Map();

  for (const [subpath, value] of Object.entries(packageJson.exports)) {
    // `./package.json` is exported for tools that resolve the manifest — there is no barrel behind
    // it and no export list to read.
    if (typeof value === 'string') {
      continue;
    }

    const types = typeof value.types === 'string' ? value.types : value.import?.types;

    if (typeof types !== 'string') {
      fail(`the "${subpath}" export declares no types entry`);
    }

    const specifier = subpath === '.' ? packageJson.name : `${packageJson.name}${subpath.slice(1)}`;

    entries.set(specifier, join('src', `${basename(types).replace(/\.d\.ts$/, '')}.ts`));
  }

  return entries;
}

function runtimeSources(packageJson) {
  return new Set(
    Object.values(packageJson.exports).flatMap((entry) => {
      const target = typeof entry === 'string' ? entry : typeof entry.import === 'string' ? entry.import : entry.import?.default;
      const match = /^\.\/dist\/(.+)\.js$/.exec(target ?? '');

      return match ? [join('src', `${match[1]}.ts`)] : [];
    }),
  );
}

function buildProgram(ts, sources) {
  return ts.createProgram(
    sources.map((source) => resolve(REPO, source)),
    {
      target: ts.ScriptTarget.ESNext,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      skipLibCheck: true,
      strict: true,
    },
  );
}

/** `true` when every call signature the symbol has returns a promise — so dropping the call is a bug. */
function isAwaitable(ts, checker, symbol) {
  const declaration = symbol.declarations?.[0];

  if (declaration === undefined) {
    return false;
  }

  const signatures = checker.getTypeOfSymbolAtLocation(symbol, declaration).getCallSignatures();

  return (
    signatures.length > 0 &&
    signatures.every((signature) => /^Promise[<(]/.test(checker.typeToString(checker.getReturnTypeOfSignature(signature))))
  );
}

function functionBody(ts, symbol) {
  for (const declaration of symbol?.declarations ?? []) {
    if ((ts.isFunctionDeclaration(declaration) || ts.isMethodDeclaration(declaration)) && declaration.body !== undefined) {
      return declaration.body;
    }

    if (ts.isVariableDeclaration(declaration) && declaration.initializer !== undefined) {
      const fn = declaration.initializer;

      if (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) {
        return fn.body;
      }
    }
  }

  return undefined;
}

function classifySetupExport(ts, checker, exported, { hooks, matchers, patchedInstallers }) {
  const unalias = (symbol) => (symbol !== undefined && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol);
  const name = exported.getName();
  const installOnce = INSTALL_ONCE_HELPERS.includes(name);
  const seen = new Set();
  const visit = (node) => {
    if (seen.has(node)) {
      return;
    }

    seen.add(node);

    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const member = ts.isPropertyAccessExpression(callee);
      const identifier = member ? callee.name : callee;
      const target = unalias(checker.getSymbolAtLocation(identifier));

      if (ts.isIdentifier(identifier) && HOOKS.has(identifier.text)) {
        hooks.add(name);
      }

      if (member && callee.name.text === 'extend' && ts.isIdentifier(callee.expression) && callee.expression.text === 'expect') {
        matchers.add(name);
      }

      if (installOnce && target?.getName() === 'mockValueProp') {
        patchedInstallers.add(name);
      }

      const body = functionBody(ts, target);

      if (body?.getSourceFile().fileName.startsWith(SOURCE_PREFIX)) {
        visit(body);
      }
    }

    ts.forEachChild(node, visit);
  };
  const body = functionBody(ts, unalias(exported));

  if (body !== undefined) {
    visit(body);
  }
}

function collect(ts, entries, runtime) {
  const program = buildProgram(ts, [...new Set([...entries.values(), ...runtime])]);
  const checker = program.getTypeChecker();
  const specifiers = [...entries.keys()];
  const exportedBy = new Map();
  const awaitable = new Set();
  const setup = { hooks: new Set(), matchers: new Set(), patchedInstallers: new Set() };

  specifiers.forEach((specifier, index) => {
    const source = program.getSourceFile(resolve(REPO, entries.get(specifier)));
    const moduleSymbol = source === undefined ? undefined : checker.getSymbolAtLocation(source);

    if (moduleSymbol === undefined) {
      fail(`${entries.get(specifier)} is not a module`);
    }

    for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
      const name = symbol.getName();

      exportedBy.set(name, [...(exportedBy.get(name) ?? []), index]);

      if (isAwaitable(ts, checker, symbol)) {
        awaitable.add(name);
      }
    }
  });

  for (const path of runtime) {
    const source = program.getSourceFile(resolve(REPO, path));
    const module = source && checker.getSymbolAtLocation(source);

    if (module === undefined) {
      fail(`could not find the runtime entry ${path}`);
    }

    for (const symbol of checker.getExportsOfModule(module)) {
      classifySetupExport(ts, checker, symbol, setup);
    }
  }

  if (setup.patchedInstallers.size > 0) {
    fail(`install-once helpers must not call mockValueProp: ${[...setup.patchedInstallers].sort().join(', ')}`);
  }

  return { specifiers, exportedBy, awaitable, setup };
}

const HEADER = `/**
 * Which entry point exports which name — generated from this package's own \`exports\` map.
 *
 * Never edit by hand: \`npm run export-map\` rewrites it and \`npm run export-map:check\` fails the
 * gate when it is stale. A hand-written copy would drift the first time a helper moved between
 * entries, and it would drift silently, which is exactly the claim \`helper-from-wrong-entry\` makes
 * it cannot afford.
 */
`;

function render({ specifiers, exportedBy, awaitable }, version) {
  const rows = [...exportedBy.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, indices]) => `  ${name}: '${indices.join(' ')}',`)
    .join('\n');

  return [
    HEADER,
    `/** The version this table describes. Compared against the consumer's installed one at check time. */`,
    `export const EXPORT_MAP_VERSION = '${version}';`,
    ``,
    `/** Every published entry specifier, in \`exports\` order. \`EXPORTED_BY\` indexes into this list. */`,
    `export const ENTRY_SPECIFIERS = '${specifiers.join(' ')}';`,
    ``,
    `/** Export name → the space-separated indices of every entry that exports it. */`,
    `export const EXPORTED_BY: Readonly<Record<string, string>> = {`,
    rows,
    `};`,
    ``,
    `/** Exports whose every call signature returns a promise — calling one and dropping it is a bug. */`,
    `export const AWAITABLE_HELPERS = '${[...awaitable].sort().join(' ')}';`,
    ``,
  ].join('\n');
}

function renderHookHelpers({ hooks, matchers }) {
  const lists = { hookRegisteringHelpers: hooks, matcherRegisteringHelpers: matchers, installOnceHelpers: INSTALL_ONCE_HELPERS };
  const declarations = Object.entries(lists).map(
    ([name, helpers]) => `export const ${name}: readonly string[] = Object.freeze(${JSON.stringify([...helpers].sort())});`,
  );

  return ['// Run `npm run export-map` to regenerate these lists.', ...declarations, ''].join('\n');
}

function checkOutput(path, file, content) {
  let current;

  try {
    current = readFileSync(path, 'utf8');
  } catch (error) {
    if (error?.code !== 'ENOENT') {
      throw error;
    }
    fail(`${file} is missing — run \`npm run export-map\``);
  }

  if (current !== content) {
    fail(`${file} is stale — run \`npm run export-map\``);
  }
}

async function main() {
  const check = process.argv.includes('--check');
  const packageJson = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));
  const ts = require('typescript');
  const prettier = await import('prettier');
  const collected = collect(ts, entrySources(packageJson), runtimeSources(packageJson));
  const outputs = [
    [EXPORT_MAP, render(collected, packageJson.version)],
    [HOOK_HELPERS, renderHookHelpers(collected.setup)],
  ];

  for (const [file, source] of outputs) {
    const filepath = join(REPO, file);
    const options = await prettier.resolveConfig(filepath);
    const content = await prettier.format(source, { ...options, filepath });

    if (check) {
      checkOutput(filepath, file, content);
    } else {
      writeFileSync(filepath, content);
    }
  }

  process.stdout.write(
    check
      ? 'generate-export-map: up to date\n'
      : `generate-export-map: wrote ${collected.exportedBy.size} names over ${collected.specifiers.length} entries and the ESLint helper lists\n`,
  );
}

await main();
