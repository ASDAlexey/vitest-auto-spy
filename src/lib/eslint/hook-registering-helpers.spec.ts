import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

import plugin from '../../eslint-plugin';
import { enableJasmineCompat } from '../enable-jasmine';
import { getJasmineSupport, registerJasmineSupport, resetJasmineSupport } from '../jasmine-support';
import { countMockedProps } from '../prop-mock';
import { clearAutoSpyDefaults, registerAutoSpyDefaults } from '../spy-defaults';
import { trackStrayListeners } from '../stray-listeners';
import { trackStrayRejections } from '../stray-rejections';
import { trackStrayTimers } from '../stray-timers';

const { hookRegisteringHelpers, matcherRegisteringHelpers, installOnceHelpers } = plugin;
const HOOKS = new Set(['beforeEach', 'afterEach', 'beforeAll', 'afterAll']);
const ROOT = process.cwd();
const SOURCE_PREFIX = `${join(ROOT, 'src').replaceAll('\\', '/')}/`;

interface PackageManifest {
  exports: Record<string, string | { import?: string | { default?: string } }>;
}

function publicEntries(): string[] {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8')) as PackageManifest;

  return Object.values(manifest.exports).flatMap((target) => {
    const file = typeof target === 'string' ? target : typeof target.import === 'string' ? target.import : target.import?.default;
    const match = /^\.\/dist\/(.+)\.js$/.exec(file ?? '');

    return match ? [join(ROOT, 'src', `${match[1]}.ts`)] : [];
  });
}

function functionBody(symbol: ts.Symbol | undefined): ts.Node | undefined {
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

function collectSetupExports() {
  const program = ts.createProgram(publicEntries(), {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    skipLibCheck: true,
    noEmit: true,
  });
  const checker = program.getTypeChecker();
  const hooks = new Set<string>();
  const matchers = new Set<string>();
  const patchedInstallers = new Set<string>();
  const unalias = (symbol: ts.Symbol | undefined): ts.Symbol | undefined =>
    symbol !== undefined && symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;

  const visitExport = (exported: ts.Symbol): void => {
    const name = exported.getName();
    const seen = new Set<ts.Node>();
    const visit = (node: ts.Node): void => {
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

        if (installOnceHelpers.includes(name) && target?.getName() === 'mockValueProp') {
          patchedInstallers.add(name);
        }

        const body = functionBody(target);

        if (body?.getSourceFile().fileName.startsWith(SOURCE_PREFIX)) {
          visit(body);
        }
      }

      ts.forEachChild(node, visit);
    };
    const body = functionBody(unalias(exported));

    if (body !== undefined) {
      visit(body);
    }
  };

  for (const entry of program.getRootFileNames()) {
    const source = program.getSourceFile(entry);
    const module = source && checker.getSymbolAtLocation(source);

    for (const exported of module ? checker.getExportsOfModule(module) : []) {
      visitExport(exported);
    }
  }

  return { hooks: [...hooks].sort(), matchers: [...matchers].sort(), patchedInstallers: [...patchedInstallers] };
}

function installJasmineCompat(): () => void {
  const previous = getJasmineSupport();

  enableJasmineCompat();

  return () => (previous ? registerJasmineSupport(previous) : resetJasmineSupport());
}

function installDefaults(): () => void {
  class UserService {
    load(): string {
      return 'user';
    }
  }

  registerAutoSpyDefaults(UserService, { returns: { load: 'default' } });

  return () => clearAutoSpyDefaults(UserService);
}

const installers = {
  enableJasmineCompat: installJasmineCompat,
  registerAutoSpyDefaults: installDefaults,
  trackStrayListeners: () => trackStrayListeners([{ name: 'events', target: new EventTarget() }]),
  trackStrayRejections: () => trackStrayRejections({ Promise, Zone: { __symbol__: (name) => `__zone_symbol__${name}` } }),
  trackStrayTimers: () => trackStrayTimers({ setTimeout, clearTimeout, setInterval, clearInterval }),
};

describe('helper lists for vitest/require-hook', () => {
  it('matches the public hook and matcher registrars and keeps install-once helpers free of mockValueProp', { timeout: 60_000 }, () => {
    expect(collectSetupExports()).toStrictEqual({
      hooks: [...hookRegisteringHelpers],
      matchers: [...matcherRegisteringHelpers],
      patchedInstallers: [],
    });
  });

  it('lists only the declared install-once helpers', () => {
    expect(installOnceHelpers).toStrictEqual(Object.keys(installers));
  });

  it.each(Object.entries(installers))('%s installs without journaling a per-test patch', (_name, install) => {
    const before = countMockedProps();
    const undo = install();

    try {
      expect(countMockedProps()).toBe(before);
    } finally {
      undo();
    }
  });

  it('keeps per-test patches out of allowedFunctionCalls', () => {
    const allowed = [...hookRegisteringHelpers, ...matcherRegisteringHelpers, ...installOnceHelpers];

    const perTestPatches = ['blockNetwork', 'mockValueProp', 'stubIntersectionObserver', 'stubMutationObserver', 'stubResizeObserver'];

    expect(allowed.filter((name) => perTestPatches.includes(name))).toStrictEqual([]);
  });

  it('freezes every list', () => {
    expect([hookRegisteringHelpers, matcherRegisteringHelpers, installOnceHelpers].every(Object.isFrozen)).toBe(true);
  });
});
