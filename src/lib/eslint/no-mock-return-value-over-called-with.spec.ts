import { describe, expect, it } from 'vitest';

import { runRule } from './run-rule';

const RULE = 'no-mock-return-value-over-called-with';
const CORE = `import { createAutoMock } from 'vitest-auto-spy';`;
const FRESH = `${CORE}\nconst spy = createAutoMock<Service>();`;
const BRANCH = `spy.load.calledWith(1).mockReturnValue('one');`;
const RETURN = `spy.load.mockReturnValue('all');`;

function lint(...lines: string[]): ReturnType<typeof runRule> {
  return runRule(RULE, lines.join('\n'));
}

describe(RULE, () => {
  it.each([
    [BRANCH, RETURN],
    [RETURN, BRANCH],
    [`spy.load.mustBeCalledWith().mockReturnValue('zero');`, RETURN],
  ])('reports the second statement of a conflicting pair (%s)', (first, second) => {
    expect(lint(FRESH, first, second)).toEqual([expect.objectContaining({ messageId: 'replaced', line: 4 })]);
  });

  it.each(['bun', 'bun-angular', 'rstest', 'react', 'vue', 'svelte'])('recognizes an aliased /%s import in a block', (entry) => {
    const messages = lint(
      `import { createFunctionSpy as create } from 'vitest-auto-spy/${entry}';`,
      `function setup() {`,
      `  const load = create('load');`,
      `  load.mockReturnValue('all');`,
      `  load.calledWith(1).mockReturnValue('one');`,
      `}`,
    );

    expect(messages.map((message) => message.message)).toEqual([expect.stringContaining('mockReturnValue() on load bypasses')]);
  });

  it.each([
    [
      'the node:test entry without a native return setter',
      `import { createAutoMock } from 'vitest-auto-spy/node'; const spy = createAutoMock<Service>();`,
      BRANCH,
      RETURN,
    ],
    ['different members', FRESH, BRANCH, `spy.save.mockReturnValue('all');`],
    ['different doubles', FRESH, BRANCH, `other.load.mockReturnValue('all');`],
    ['another branch', FRESH, BRANCH, BRANCH],
    ['two host returns', FRESH, RETURN, RETURN],
    ['a bare chain', FRESH, 'spy.load.calledWith(1);', RETURN],
    ['an unrelated call returning a mock', FRESH, 'spy.load.configure(1).mockReturnValue(2);', RETURN],
    ['a one-shot host return', FRESH, BRANCH, `spy.load.mockReturnValueOnce('first');`],
    ['a return setter without a value', FRESH, BRANCH, `spy.load.mockReturnValue();`],
    [
      'a different core factory without an argument',
      `import { createMock } from 'vitest-auto-spy'; const spy = createMock<Service>();`,
      BRANCH,
      RETURN,
    ],
    [
      'a different core factory with a literal',
      `import { createMock } from 'vitest-auto-spy'; const spy = createMock('all');`,
      BRANCH,
      RETURN,
    ],
    [
      'a function factory with an extra argument',
      `import { createFunctionSpy } from 'vitest-auto-spy'; const spy = createFunctionSpy('spy', null);`,
      'spy.calledWith(1).mockReturnValue(1);',
      'spy.mockReturnValue(2);',
    ],
    ['a reset between statements', FRESH, BRANCH, 'spy.load.mockReset();', RETURN],
    ['an intervening use', FRESH, BRANCH, 'subject.load(1);', RETURN],
    ['an intervening declaration', FRESH, 'const arg = 1;', BRANCH, RETURN],
    ['a reset in an argument', FRESH, BRANCH, `spy.load.mockReturnValue((reset(spy), 'all'));`],
    ['a call in a branch argument', FRESH, RETURN, `spy.load.calledWith(reset(spy)).mockReturnValue('one');`],
    ['a conditional', FRESH, BRANCH, `if (enabled) ${RETURN}`],
    ['an optional chain', FRESH, BRANCH, `spy.load?.mockReturnValue('all');`],
    ['a computed key', FRESH, BRANCH, `spy['load'].mockReturnValue('all');`],
    ['a built-in member', FRESH, BRANCH.replace('load', 'toString'), RETURN.replace('load', 'toString')],
    ['the constructor', FRESH, BRANCH.replace('load', 'constructor'), RETURN.replace('load', 'constructor')],
    ['a withheld proxy key', FRESH, BRANCH.replace('load', 'then'), RETURN.replace('load', 'then')],
    ['a seeded auto-mock', CORE, `const spy = createAutoMock({ load: custom });`, BRANCH, RETURN],
    [
      'a class spy with possible registered defaults',
      `import { createSpyFromClass } from 'vitest-auto-spy'; const spy = createSpyFromClass(Service);`,
      BRANCH,
      RETURN,
    ],
    ['a shadowed factory', CORE, `function setup(createAutoMock) { const spy = createAutoMock(); ${BRANCH} ${RETURN} }`],
    ['a type-only import', `import type { createAutoMock } from 'vitest-auto-spy'; const spy = createAutoMock();`, BRANCH, RETURN],
    ['an inline type-only import', `import { type createAutoMock } from 'vitest-auto-spy'; const spy = createAutoMock();`, BRANCH, RETURN],
    ['an unrelated import', `import { createAutoMock } from './custom'; const spy = createAutoMock();`, BRANCH, RETURN],
    ['a member factory', `const spy = custom.createAutoMock();`, BRANCH, RETURN],
    ['a destructured binding', CORE, `const { spy } = createAutoMock();`, BRANCH, RETURN],
    ['an ambient declaration', `declare const spy: Spy<Service>;`, BRANCH, RETURN],
    ['a non-factory initializer', `const spy = { load: custom };`, BRANCH, RETURN],
    ['only one statement', FRESH, BRANCH],
    ['only the declaration', FRESH],
    ['chai calledWith', FRESH, BRANCH, `expect(spy.load).to.have.been.calledWith(1);`],
    [
      'a solo function with a different receiver',
      `import { createFunctionSpy } from 'vitest-auto-spy'; const spy = createFunctionSpy('spy');`,
      'other.calledWith(1).mockReturnValue(1);',
      'spy.mockReturnValue(2);',
    ],
    [
      'a named function with a nonliteral name',
      `import { createFunctionSpy } from 'vitest-auto-spy'; const spy = createFunctionSpy(name);`,
      'spy.calledWith(1).mockReturnValue(1);',
      'spy.mockReturnValue(2);',
    ],
  ])('leaves %s alone', (_scenario, ...lines) => {
    expect(lint(...lines)).toEqual([]);
  });
});
