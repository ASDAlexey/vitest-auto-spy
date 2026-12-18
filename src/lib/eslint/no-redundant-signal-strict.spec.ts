import { describe, expect, it } from 'vitest';

import { fixRule, runRule } from './run-rule';

const RULE = 'no-redundant-signal-strict';
const STRICT = { options: { strictByDefault: true } };
const ASSERTION = 'expect(total).toHaveSignalValue(3, { strict: true });';

describe('no-redundant-signal-strict', () => {
  it('removes only the redundant argument', () => {
    expect(runRule(RULE, ASSERTION, STRICT)).toMatchObject([{ messageId: 'redundantStrict', column: 36, fix: { text: '' } }]);
    expect(fixRule(RULE, ASSERTION, STRICT)).toEqual({ fixed: true, output: 'expect(total).toHaveSignalValue(3);', messages: [] });
  });

  it('handles an aliased Vitest import, negation, and a trailing comma', () => {
    const code = `import { expect as assert } from 'vitest';
assert(total).not.toHaveSignalValue(
  (value ?? 3),
  { 'strict': true },
);`;

    expect(fixRule(RULE, code, STRICT)).toMatchObject({
      fixed: true,
      output: `import { expect as assert } from 'vitest';
assert(total).not.toHaveSignalValue(
  (value ?? 3),
);`,
      messages: [],
    });
  });

  it('handles a direct soft assertion from an aliased Vitest import', () => {
    const code = `import { expect as assert } from 'vitest';
assert.soft(total).not.toHaveSignalValue(3, { strict: true });`;

    expect(fixRule(RULE, code, STRICT)).toEqual({
      fixed: true,
      output: `import { expect as assert } from 'vitest';
assert.soft(total).not.toHaveSignalValue(3);`,
      messages: [],
    });
  });

  it('handles a configured Vitest global without discarding a comment on the expected argument', () => {
    const code = 'expect(total).toHaveSignalValue(3 /* expected total */, { strict: true });';

    expect(fixRule(RULE, code, { ...STRICT, globals: { expect: 'readonly' } })).toEqual({
      fixed: true,
      output: 'expect(total).toHaveSignalValue(3 /* expected total */);',
      messages: [],
    });
  });

  it('does not infer the default from imports or registrations when not explicitly configured', () => {
    const code = `import './test-setup';
import { registerSignalMatchers } from 'vitest-auto-spy/angular/matchers';
registerSignalMatchers({ strict: true });
${ASSERTION}`;

    expect(runRule(RULE, code)).toEqual([]);
    expect(runRule(RULE, code, { options: {} })).toEqual([]);
    expect(fixRule(RULE, code, { options: { strictByDefault: false } })).toEqual({ fixed: false, output: code, messages: [] });
  });

  it('rejects a non-boolean default in ESLint configuration', () => {
    expect(() => runRule(RULE, ASSERTION, { options: { strictByDefault: 'true' } })).toThrow(/should be boolean/u);
  });

  it.each([
    ['an explicit opt-out', 'expect(total).toHaveSignalValue(3, { strict: false });'],
    ['an options variable', 'expect(total).toHaveSignalValue(3, options);'],
    ['an empty options literal', 'expect(total).toHaveSignalValue(3, {});'],
    ['a dynamic value', 'expect(total).toHaveSignalValue(3, { strict: enabled() });'],
    ['a computed property', 'expect(total).toHaveSignalValue(3, { [key()]: true });'],
    ['a getter', 'expect(total).toHaveSignalValue(3, { get strict() { return true; } });'],
    ['a spread property', 'expect(total).toHaveSignalValue(3, { ...options, strict: true });'],
    ['another property', 'expect(total).toHaveSignalValue(3, { strict: true, note: makeNote() });'],
    ['an extra call argument', 'expect(total).toHaveSignalValue(3, { strict: true }, extra);'],
    ['a spread argument', 'expect(total).toHaveSignalValue(...values, { strict: true });'],
    ['no arguments', 'expect(total).toHaveSignalValue();'],
    ['an omitted options argument', 'expect(total).toHaveSignalValue(3);'],
    ['a dynamic matcher name', 'expect(total)[matcher](3, { strict: true });'],
    ['a different matcher', 'expect(total).toEqual(3, { strict: true });'],
    ['a standalone function', 'toHaveSignalValue(3, { strict: true });'],
    ['an assertion from a different receiver', 'checker.expect(total).toHaveSignalValue(3, { strict: true });'],
    ['an assertion with the wrong expect arity', 'expect().toHaveSignalValue(3, { strict: true });'],
    ['a function with a different name', 'check(total).toHaveSignalValue(3, { strict: true });'],
    ['a shadowed expect', `import { expect } from 'vitest';\nfunction check(expect) { ${ASSERTION} }`],
    [
      'a shadowed soft expect',
      `import { expect } from 'vitest';\nfunction check(expect) { ${ASSERTION.replace('expect(', 'expect.soft(')} }`,
    ],
    ['a computed soft member', 'expect[mode](total).toHaveSignalValue(3, { strict: true });'],
    ['a different runner', `import { expect } from '@jest/globals';\n${ASSERTION}`],
    ['a different Vitest import', `import { vi as expect } from 'vitest';\n${ASSERTION}`],
    ['a type-only declaration', `import type { expect } from 'vitest';\n${ASSERTION}`],
    ['a type-only specifier', `import { type expect } from 'vitest';\n${ASSERTION}`],
    ['a string specifier', `import { 'expect' as expect } from 'vitest';\n${ASSERTION}`],
    ['a comment before the option', 'expect(total).toHaveSignalValue(3, /* not redundant */ { strict: true });'],
    ['a comment inside the option', 'expect(total).toHaveSignalValue(3, { strict: /* intentional */ true });'],
    ['a comment after the option', 'expect(total).toHaveSignalValue(3, { strict: true } /* intentional */);'],
    ['a comment after the trailing comma', 'expect(total).toHaveSignalValue(3, { strict: true }, // intentional\n);'],
    ['a parenthesized option', 'expect(total).toHaveSignalValue(3, ({ strict: true }));'],
  ])('leaves %s alone', (_label, code) => {
    expect(fixRule(RULE, code, STRICT)).toEqual({ fixed: false, output: code, messages: [] });
  });
});
