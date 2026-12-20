import { describe, expect, it } from 'vitest';

import plugin from '../../eslint-plugin';
import { enableJasmineCompat } from '../enable-jasmine';
import { getJasmineSupport, registerJasmineSupport, resetJasmineSupport } from '../jasmine-support';
import { countMockedProps } from '../prop-mock';
import { clearAutoSpyDefaults, registerAutoSpyDefaults } from '../spy-defaults';
import { trackStrayListeners } from '../stray-listeners';
import { trackStrayRejections } from '../stray-rejections';
import { trackStrayTimers } from '../stray-timers';
import * as generated from './hook-registering-helpers.generated';

const { hookRegisteringHelpers, matcherRegisteringHelpers, installOnceHelpers } = plugin;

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
  it('exposes hook and matcher registrars in their respective lists', () => {
    expect(hookRegisteringHelpers).toBe(generated.hookRegisteringHelpers);
    expect(matcherRegisteringHelpers).toBe(generated.matcherRegisteringHelpers);
    expect(hookRegisteringHelpers).toContain('setupAutoSpy');
    expect(hookRegisteringHelpers).not.toContain('registerSignalMatchers');
    expect(matcherRegisteringHelpers).toContain('registerSignalMatchers');
    expect(matcherRegisteringHelpers).not.toContain('setupAutoSpy');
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
