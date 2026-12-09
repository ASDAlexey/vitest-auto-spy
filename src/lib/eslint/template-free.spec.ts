import * as tsParser from '@typescript-eslint/parser';
import { type LintMessage, Linter } from 'eslint';
import { describe, expect, it } from 'vitest';

import plugin from '../../eslint-plugin';
import { runRule } from './run-rule';

const RULE = 'prefer-render-shallow';
const NEVER = { templates: 'never' };

function verify(code: string): LintMessage[] {
  return runRule(RULE, code, { options: NEVER });
}

function findings(messages: (LintMessage & { messageId?: string })[]): [number, string | undefined][] {
  return messages.map(({ line, messageId }) => [line, messageId]);
}

function reads(code: string): string[] {
  return verify(code).map((message) => message.message.split(' ')[0] ?? '');
}

describe('prefer-render-shallow, { templates: "never" } on a whole spec', () => {
  it('reports every DOM read, once per statement, and links to the recipe', () => {
    const code = [
      'const { component, fixture } = renderShallow(CardComponent);',
      "expect(fixture.nativeElement.querySelector('.row').textContent).toBe('x');",
      'fixture.debugElement.query(By.all());',
      "expect(el.classList).toContain('open');",
      'getComputedStyle(el);',
      "el['innerText'];",
    ].join('\n');
    const messages = verify(code);

    expect(messages.map((message) => message.line)).toEqual([2, 3, 4, 5, 6]);
    expect(messages[0]?.message).toContain('`nativeElement` reads the DOM');
    expect(messages[0]?.message).toContain('/guides/testing-without-the-dom');
  });

  it('reports a read spelled as words of a name, not one only contained in a longer word', () => {
    expect(reads('nativeElementOf(fixture);\nfixture.debugElements;')).toEqual(['`nativeElementOf`', '`debugElements`']);
    expect(reads('layersApi.getAttributesLayer();\nconst textContentsByRow = 1;')).toEqual([]);
  });

  it('allows Angular element references and named DOM doubles but reports actual reads', () => {
    const code = [
      "import { ElementRef } from '@angular/core';",
      'const mockElementRef: ElementRef<HTMLElement> = new ElementRef(stub);',
      'const bodyQuerySelector = createSpy();',
      'const mockGetComputedStyle = createSpy();',
      "const QUERY_SELECTOR_MESSAGE = 'Invalid selector';",
      'setupMockElementRef(bodyQuerySelector, mockGetComputedStyle, QUERY_SELECTOR_MESSAGE);',
      'mockElementRef.nativeElement;',
      "mockElementRef['nativeElement'];",
      "host.querySelector('.row');",
      "host['querySelectorAll']('.row');",
      'getComputedStyle(host);',
    ].join('\n');

    expect(reads(code)).toStrictEqual([
      '`nativeElement`',
      "`'nativeElement'`",
      '`querySelector`',
      "`'querySelectorAll'`",
      '`getComputedStyle`',
    ]);
  });

  it('reports the document, however the spec reaches it', () => {
    expect(reads('document.body.append(host);')).toEqual(['`document`']);
    expect(reads('const doc = TestBed.inject(DOCUMENT);')).toEqual(['`DOCUMENT`']);
    expect(reads('const doc = inject(DOCUMENT);')).toEqual(['`DOCUMENT`']);
    expect(reads('const doc = injectSpy(DOCUMENT);')).toEqual(['`DOCUMENT`']);
    expect(reads('TestBed.inject(Api);\ninject(Router);')).toEqual([]);
    expect(reads('TestBed.configureTestingModule({ providers: [{ provide: DOCUMENT, useValue: fake }] });')).toEqual([]);
    expect(reads('const document = fakeDocument();\ndocument.title;')).toEqual([]);
    expect(reads('win.document;\nconst x = { document: 1 };\nlog(DOCUMENT);\nDOCUMENT();\nnew Holder(DOCUMENT);')).toEqual([]);
    expect(reads("strategies.By;\nconst By = 1;\nrow['id'];")).toEqual([]);
  });

  it('reports a By query on a line of its own', () => {
    expect(reads('const rows = query(By.all());')).toEqual(['`By`']);
  });

  it('reports once per statement, wherever the statement sits', () => {
    const code = [
      'beforeEach(() => {',
      '  el.classList;',
      '  el.textContent;',
      '});',
      'class Static { static { el.classList; el.textContent; } }',
      'switch (mode) { case 1: el.classList; el.textContent; }',
      'class Fields { a = el.classList; b = el.textContent; }',
      'run(() => el.classList, () => el.textContent);',
      "for (const item of host.querySelectorAll('li')) item.classList;",
      'run(host.textContent, (text = host.innerText) => text);',
    ].join('\n');

    expect(verify(code).map(({ line, message }) => [line, message.split(' ')[0]])).toStrictEqual([
      [2, '`classList`'],
      [3, '`textContent`'],
      [5, '`classList`'],
      [5, '`textContent`'],
      [6, '`classList`'],
      [6, '`textContent`'],
      [7, '`classList`'],
      [7, '`textContent`'],
      [8, '`classList`'],
      [8, '`textContent`'],
      [9, '`querySelectorAll`'],
      [10, '`textContent`'],
    ]);
  });

  it('reports a component declared with markup, and a template handed to a shallow render', () => {
    const code = [
      "@Component({ selector: 'host', template: '<app-card />' }) class Host {}",
      "@Component({ templateUrl: './host.html' }) class Other {}",
      "@Component({ template: '' }) class Blank {}",
      '@Component({ template: `` }) class AlsoBlank {}',
      "renderShallow(CardComponent, { template: '<p>{{ total }}</p>' });",
      'prepareShallow(CardComponent, { template: `<p></p>` });',
      "renderShallow(CardComponent, { template: '' });",
      'renderShallow(CardComponent, { template: `${markup}` });',
    ].join('\n');

    expect(verify(code).map((message) => [message.line, message.message.slice(0, 20)])).toEqual([
      [1, 'This `@Component` re'],
      [2, 'This `@Component` re'],
      [5, '`template:` puts mar'],
      [6, '`template:` puts mar'],
      [8, '`template:` puts mar'],
    ]);
  });

  it('leaves templates that are not markup of the spec alone', () => {
    const code = [
      "@Pipe({ name: 'x', template: '<p></p>' }) class P {}",
      "Component({ template: '<p></p>' });",
      "build({ template: '<p></p>' });",
      "renderShallow(CardComponent, options, { template: '<p></p>' });",
      "renderShallow({ template: '<p></p>' });",
      "renderShallow(CardComponent, { templateUrl: './x.html' });",
      "const config = { template: '<p></p>' };",
      "factory.renderShallow(CardComponent, { template: '<p></p>' });",
      "const options = { ['template']: '<p></p>' };",
    ].join('\n');

    expect(verify(code)).toEqual([]);
  });

  it('reports keepTemplate only in inline shallow-render options', () => {
    const code = [
      'const config = { keepTemplate: true };',
      'configure(Card, { keepTemplate: true });',
      'renderShallow(Card, { keepTemplate: false });',
      "renderShallow(Card, { 'keepTemplate': true });",
      'prepareShallow(Card, { keepTemplate: true });',
      'prepareShallow(Card, { keepTemplate: enabled });',
      'renderShallow(Card, { nested: { keepTemplate: true } });',
    ].join('\n');
    const messages = verify(code);

    expect(findings(messages)).toStrictEqual([
      [4, 'keepTemplate'],
      [5, 'keepTemplate'],
    ]);
    expect(messages[0]?.message).toContain('`keepTemplate: true` puts the real template back');
  });

  it('keeps a directive harness file legal, DOM reads included', () => {
    const code = [
      "import { createDirectiveHost } from 'vitest-auto-spy/angular';",
      "const { fixture } = createDirectiveHost({ template: '<div appTooltip></div>', scope: [TooltipDirective] });",
      "expect(fixture.nativeElement.querySelector('div').classList).toContain('open');",
      "@Component({ template: '<div appTooltip></div>' }) class Host {}",
    ].join('\n');

    expect(verify(code)).toEqual([]);
  });

  it.each([
    "import { 'createDirectiveHost' as makeHost } from 'vitest-auto-spies/angular';",
    "import * as angular from 'vitest-auto-spy/angular'; function build() { angular.createDirectiveHost(); }",
  ])('recognizes a library harness: %s', (harness) => {
    expect(verify(`${harness}\nTestBed.createComponent(Card);\ndocument.body;`)).toStrictEqual([]);
  });

  it.each([
    'const createDirectiveHost = 0;',
    "import { createDirectiveHost } from './test-helpers'; createDirectiveHost();",
    "import { createDirectiveHost } from 'vitest-auto-spy';",
    "import { renderShallow as createDirectiveHost } from 'vitest-auto-spy/angular';",
    "import type { createDirectiveHost } from 'vitest-auto-spy/angular';",
    "import { type createDirectiveHost } from 'vitest-auto-spy/angular';",
    'angular.createDirectiveHost();',
    'Object.createDirectiveHost();',
    'factory().createDirectiveHost();',
    "import * as angular from './test-helpers'; angular.createDirectiveHost();",
    "import * as angular from 'vitest-auto-spy/angular'; angular.renderShallow(Card);",
    "import * as angular from 'vitest-auto-spy/angular'; function build(angular: Angular) { angular.createDirectiveHost(); }",
  ])('does not exempt a spec without a library harness: %s', (prefix) => {
    const code = `${prefix}\nTestBed.createComponent(Card);\ndocument.body;`;

    expect(findings(verify(code))).toStrictEqual([
      [2, 'templatesNever'],
      [3, 'domAccess'],
    ]);
  });

  it('adds nothing under the default policy', () => {
    expect(runRule(RULE, "document.body;\n@Component({ template: '<p></p>' }) class Host {}")).toEqual([]);
  });
});

describe('prefer-render-shallow categories', () => {
  const MANUAL_RENDER = 'const fixture = TestBed.createComponent(CardComponent);';
  const MIXED_SPEC = [
    MANUAL_RENDER,
    'fixture.nativeElement.textContent;',
    "renderShallow(CardComponent, { template: '<p>Card</p>' });",
    'prepareShallow(CardComponent, { template: `<p>Card</p>` });',
    'renderShallow(CardComponent, { keepTemplate: true });',
    "@Component({ template: '<p>Host</p>' }) class Host {}",
    "@Component({ templateUrl: './host.html' }) class ExternalHost {}",
  ].join('\n');

  const DOM_FINDINGS = [[2, 'domAccess']];
  const RENDER_FINDINGS = [
    [1, 'templatesNever'],
    [3, 'shallowTemplate'],
    [4, 'shallowTemplate'],
    [5, 'keepTemplate'],
  ];
  const COMPONENT_FINDINGS = [
    [6, 'templateInSpec'],
    [7, 'templateInSpec'],
  ];

  it('reports all categories when the option is omitted', () => {
    expect(findings(verify(MIXED_SPEC))).toStrictEqual([
      [1, 'templatesNever'],
      [2, 'domAccess'],
      [3, 'shallowTemplate'],
      [4, 'shallowTemplate'],
      [5, 'keepTemplate'],
      [6, 'templateInSpec'],
      [7, 'templateInSpec'],
    ]);
  });

  it.each([
    { categories: ['dom-access'], expected: DOM_FINDINGS },
    { categories: ['template-rendering'], expected: RENDER_FINDINGS },
    { categories: ['test-component'], expected: COMPONENT_FINDINGS },
    { categories: ['test-component', 'template-rendering'], expected: [...RENDER_FINDINGS, ...COMPONENT_FINDINGS] },
    { categories: [], expected: [] },
  ])('reports only the selected categories: $categories', ({ categories, expected }) => {
    expect(findings(runRule(RULE, MIXED_SPEC, { options: { ...NEVER, categories } }))).toStrictEqual(expected);
  });

  it.each([
    { templates: 'as-needed', categories: ['dom-access', 'template-rendering', 'test-component'] },
    { templates: 'as-needed', categories: [] },
    { categories: ['dom-access'] },
  ])('ignores categories under as-needed: %j', (options) => {
    expect(findings(runRule(RULE, MIXED_SPEC, { options }))).toStrictEqual([]);
    expect(findings(runRule(RULE, MANUAL_RENDER, { options }))).toStrictEqual([[1, 'preferRenderShallow']]);
  });

  it('keeps directive harness exemptions when categories are explicit, except for keepTemplate', () => {
    const harness = `import { createDirectiveHost as makeHost } from 'vitest-auto-spy/angular';\nmakeHost({ template: '<div appX></div>' });\n${MIXED_SPEC}`;
    const categories = ['dom-access', 'template-rendering', 'test-component'];

    expect(findings(runRule(RULE, harness, { options: { ...NEVER, categories } }))).toStrictEqual([[7, 'keepTemplate']]);
    expect(findings(runRule(RULE, harness, { options: { ...NEVER, categories: ['dom-access', 'test-component'] } }))).toStrictEqual([]);
  });

  it('keeps category selections independent across flat config file sets', () => {
    const linter = new Linter({ configType: 'flat' });
    const ruleId = `vitest-auto-spy/${RULE}`;
    const config = [
      { files: ['**/*.spec.ts'], languageOptions: { parser: tsParser }, plugins: { 'vitest-auto-spy': plugin } },
      { files: ['unit/**/*.spec.ts'], rules: { [ruleId]: ['error', { ...NEVER, categories: ['dom-access'] }] } },
      { files: ['integration/**/*.spec.ts'], rules: { [ruleId]: ['error', { ...NEVER, categories: ['test-component'] }] } },
    ];

    expect(findings(linter.verify(MIXED_SPEC, config, 'unit/card.spec.ts'))).toStrictEqual(DOM_FINDINGS);
    expect(findings(linter.verify(MIXED_SPEC, config, 'integration/card.spec.ts'))).toStrictEqual(COMPONENT_FINDINGS);
    expect(findings(linter.verify(MIXED_SPEC, config, 'unit/other.spec.ts'))).toStrictEqual(DOM_FINDINGS);
  });

  it.each([
    { categories: 'dom-access', reason: /should be array/ },
    { categories: ['dom-access', 'unknown'], reason: /should be equal to one of the allowed values/ },
    { categories: [1], reason: /should be equal to one of the allowed values/ },
    { categories: ['dom-access', 'dom-access'], reason: /duplicate/ },
  ])('rejects invalid categories: $categories', ({ categories, reason }) => {
    expect(() => runRule(RULE, MIXED_SPEC, { options: { ...NEVER, categories } })).toThrow(reason);
  });
});
