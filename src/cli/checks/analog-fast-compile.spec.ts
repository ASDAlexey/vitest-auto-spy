import { afterEach, describe, expect, it } from 'vitest';

import { readProfile } from '../profile';
import type { Finding } from '../report';
import { createTempRepo, removeTempRepos } from '../temp-repo';
import {
  checkAnalogFastCompile,
  closingIndex,
  constructorInjectedClasses,
  defaultedWithoutToken,
  needsTypeToken,
  splitParameters,
} from './analog-fast-compile';
import { buildGraph } from './graph';
import { literalSpans } from './literals';

afterEach(() => {
  removeTempRepos();
});

const FAST =
  "import angular from '@analogjs/vite-plugin-angular';\nexport default defineConfig({ plugins: [angular({ fastCompile: true })] });\n";

const CART = [
  "import { Injectable } from '@angular/core';",
  '@Injectable({ providedIn: "root" })',
  'export class CartService {',
  '  constructor(private readonly tax: TaxService) {}',
  '}',
].join('\n');

const COMPONENT = "@Component ({ selector: 'app-cart', template: '' }) export class CartComponent { constructor(tax: TaxService) {} }";
const DEFAULTED_COMPONENT = COMPONENT.replace('tax: TaxService', 'tax: TaxService = null');

const findingsIn = (files: Record<string, string>, analog?: string): Finding[] => {
  const installed =
    analog === undefined ? {} : { 'node_modules/@analogjs/vite-plugin-angular/package.json': JSON.stringify({ version: analog }) };
  const profile = readProfile(createTempRepo({ 'package.json': '{}', ...installed, ...files }));

  return checkAnalogFastCompile(buildGraph(profile), profile);
};

describe('constructorInjectedClasses', () => {
  it('names an @Injectable class whose constructor takes a required parameter', () => {
    expect(constructorInjectedClasses(CART)).toEqual(['CartService']);
    expect(constructorInjectedClasses('@Service() abstract class Store { constructor(http: Http) {} }')).toEqual(['Store']);
  });

  it('ignores classes Angular can build without a constructor token', () => {
    const text = [
      '@Injectable() export class Fields { readonly tax = inject(Tax); }',
      '@Injectable() export class Defaults { constructor(readonly tax = inject(Tax)) {} }',
      '@Injectable() export class Empty { constructor() {} }',
      '@Injectable() export class Tokens { constructor(@Inject(Tax) tax: Tax, @Optional() @Inject(RATE) rate: number) {} }',
      '@Injectable() export class Nested { run() { this.constructor(1); } }',
      "@Component({ selector: 'app-x', template: '' }) export class Cmp { constructor(tax: Tax) {} }",
      "const quoted = '@Injectable() class Quoted { constructor(tax: Tax) {} }';",
      '// @Injectable() class Commented { constructor(tax: Tax) {} }',
      '@Injectable() export const notAClass = 1;',
      '@Injectable( class Broken {',
      '@Injectable() class Unterminated { constructor(tax: Tax) {',
    ].join('\n');

    expect(constructorInjectedClasses(text)).toEqual([]);
    expect(constructorInjectedClasses('export class Plain { constructor(tax: Tax) {} }')).toEqual([]);
  });

  it('finds decorated classes through comments before the call, class, and constructor', () => {
    const text = [
      '@ /* framework decorator */ Injectable /* root scope */ ({ providedIn: "root" })',
      '/** Reads the active account. */',
      'export /* public API */ class AccountService {',
      '  constructor /* receives the current session */ (session: Session) {}',
      '}',
    ].join('\n');

    expect(constructorInjectedClasses(text)).toEqual(['AccountService']);
  });

  it('checks each recognized decorator in a stack and reports the class once', () => {
    const text = [
      '@Injectable()',
      '@trace.enabled',
      '@trace.withLabel /* format */ ({ label: "(})", match: /[})]/ })',
      '@trace.forStore<Promise<(id: string) => Store>>()',
      '@trace.onRead?. /* hook */ ()',
      '@(trace.forScope("store")).enabled',
      '@Component({ template: "" })',
      'export default /* entry point */ abstract /* base */ class /* store */ Store<T> extends Base<T> {',
      '  constructor(http: Http) { super(http); }',
      '}',
      '@Component({ template: "" })',
      '@Injectable()',
      'class Inbox { constructor(@Optional() mail: Mail | null = null) {} }',
    ].join('\n');

    expect(constructorInjectedClasses(text)).toEqual(['Store', 'Inbox']);
  });

  it('ignores decorators nested in factory arguments and does not carry them to other classes', () => {
    const text = [
      '@Trace(@Injectable() class Nested { constructor(http: Http) {} })',
      'class Traced { constructor(http: Http) {} }',
      '@Injectable() class WithDecoratedMethod { @Trace() method(http: Http) {} }',
      'class Plain { constructor(http: Http) {} }',
    ].join('\n');

    expect(constructorInjectedClasses(text)).toEqual([]);
  });

  it('does not treat a custom decorator on a similarly named namespace as an Angular decorator', () => {
    const text = [
      "import * as Injectable from './tracing';",
      '@Injectable.wrap("checkout") class Checkout { constructor(http: Http) {} }',
    ].join('\n');

    expect(constructorInjectedClasses(text)).toEqual([]);
  });

  it('does not read a nested constructor or a constructor call as the class constructor', () => {
    const text = [
      '@Injectable() class Factory { make() { return class Nested { constructor(http: Http) {} }; } }',
      '@Injectable() class Cloner { copy = source.constructor(http); }',
    ].join('\n');

    expect(constructorInjectedClasses(text)).toEqual([]);
  });

  it('does not apply a partially typed decorator stack to the next class', () => {
    const text = [
      '@Injectable()',
      '@Trace<Store',
      '@trace.when(active > 0)()',
      '@Component({ template: "" })',
      'class Draft { constructor(http: Http) {} }',
      '@Injectable() class Ready { constructor(http: Http) {} }',
    ].join('\n');

    expect(constructorInjectedClasses(text)).toEqual(['Ready']);
  });

  it('finds the next Angular decorator after type arguments with no factory call', () => {
    const text = ['@Trace<Store>', '@Injectable() class Draft { constructor(http: Http) {} }'].join('\n');

    expect(constructorInjectedClasses(text)).toEqual(['Draft']);
  });

  it('keeps separately declared classes with the same name', () => {
    const text = [
      'namespace Local { @Injectable() class Store { constructor(http: Http) {} } }',
      'namespace Remote { @Injectable() class Store { constructor(http: Http) {} } }',
    ].join('\n');

    expect(constructorInjectedClasses(text)).toEqual(['Store', 'Store']);
  });

  it('only treats @Optional in code as a decorator on a defaulted parameter', () => {
    const text = [
      '@Injectable() class BlockComment { constructor(/** Example, @Optional() */ label = "") {} }',
      '@Injectable() class CommentOnly { constructor(/* @Optional() */) {} }',
      '@Injectable() class LineComment { constructor(// Example: @Optional()\n label = "") {} }',
      '@Injectable() class StringDefault { constructor(label = "Example, @Optional()") {} }',
      '@Injectable() class TemplateDefault { constructor(label = `Example, @Optional()`) {} }',
      '@Injectable() class RegexDefault { constructor(pattern = /@Optional()/) {} }',
      '@Injectable() class Optional { constructor(@Optional /* di flag */ () label: string | null = null) {} }',
    ].join('\n');

    expect(constructorInjectedClasses(text)).toEqual(['Optional']);
  });

  it('ignores parameter decorators nested in arguments or defaults', () => {
    const nested = (name: string): string => `() => { class Nested { constructor(@${name}() value: string) {} } return Nested; }`;
    const text = [
      `@Injectable() class Argument { constructor(@Custom(${nested('Attribute')}) value: string) {} }`,
      `@Injectable() class Default { constructor(value = ${nested('Optional')}) {} }`,
    ].join('\n');

    expect(constructorInjectedClasses(text)).toEqual(['Argument']);
    expect(defaultedWithoutToken(`value = ${nested('Inject')}`)).toBe(true);
  });

  it('skips a bare decorator before a token and does not infer a token from an incomplete call', () => {
    expect(needsTypeToken('@Custom @Inject(TOKEN) value: string')).toBe(false);
    expect(needsTypeToken('@Inject(TOKEN')).toBe(true);
  });

  it('finds the constructor after members with bodies of their own', () => {
    const text =
      '@Injectable()\nexport class Late {\n  readonly map = { a: "constructor(x: X)" };\n  get x() { return 1; }\n  constructor(@Inject(TOKEN) value: string, @Optional() tax: Tax) {}\n}';

    expect(constructorInjectedClasses(text)).toEqual(['Late']);
  });
});

describe('parameter lists', () => {
  it('skips strings and comments when finding the closing parenthesis in raw source', () => {
    const text = '("Save (draft)", /* ) */ { label: "[Draft" })';

    expect(closingIndex(text, literalSpans(text), 0)).toBe(text.length - 1);
  });
  it('splits at top-level commas only, through type arguments and arrow types', () => {
    expect(splitParameters('a: Map<string, number>, b: (x: A, y: B) => void, c: { d: 1, e: 2 }, ')).toEqual([
      'a: Map<string, number>',
      'b: (x: A, y: B) => void',
      'c: { d: 1, e: 2 }',
    ]);
  });

  it.each([
    ['LF', '\n'],
    ['CRLF', '\r\n'],
  ])('splits parameters after a %s string continuation', (_name, newline) => {
    const continued = `label = "first\\${newline}line, second"`;

    expect(splitParameters(`${continued}, tax: Tax`)).toEqual([continued, 'tax: Tax']);
  });

  it('reads a top-level `=` as a default, an arrow as a type and `@Inject` or `@Attribute` as a token', () => {
    expect(needsTypeToken('@Inject(Tax) readonly tax: Tax')).toBe(false);
    expect(needsTypeToken('@Attribute("role") role: string')).toBe(false);
    expect(needsTypeToken('@Optional() readonly tax: Tax')).toBe(true);
    expect(needsTypeToken('cb: (x: A) => void')).toBe(true);
    expect(needsTypeToken('m: Array<Map<a, b>>')).toBe(true);
    expect(needsTypeToken('m: Map<a, b> = new Map()')).toBe(false);
    expect(needsTypeToken('opts: { a: number } = { a: 1 }')).toBe(false);
  });

  it('reads a default without `@Inject` as the parameter 2.9.0 leaves without a token', () => {
    expect(defaultedWithoutToken('readonly tax = inject(Tax)')).toBe(true);
    expect(defaultedWithoutToken('@Optional() tax: Tax | null = null')).toBe(true);
    expect(defaultedWithoutToken('@Inject(RATE) rate: number = 1')).toBe(false);
    expect(defaultedWithoutToken('tax: Tax = "@Inject(TAX)"')).toBe(true);
    expect(defaultedWithoutToken('tax: Tax')).toBe(false);
  });
});

describe('checkAnalogFastCompile', () => {
  it('warns once per JIT fastCompile config and lists each constructor-injected class', () => {
    const findings = findingsIn({ 'vite.config.ts': FAST, 'src/cart.service.ts': CART });

    expect(findings).toEqual([
      expect.objectContaining({
        check: 'analog-fast-compile-ctor-injection',
        severity: 'warning',
        file: 'vite.config.ts',
        details: ['src/cart.service.ts: CartService'],
      }),
    ]);
    expect(findings[0]?.message).toContain('1 class takes constructor parameters that can fail with NG0202');
    expect(findings[0]?.fix).toContain('inject()');
  });

  it('caps the list and counts the rest', () => {
    const services = Object.fromEntries(
      Array.from({ length: 12 }, (_, index) => [`src/s${String(index).padStart(2, '0')}.service.ts`, CART]),
    );
    const [finding] = findingsIn({ 'vitest.config.mts': FAST, ...services });

    expect(finding?.message).toContain('12 classes take');
    expect(finding?.details).toHaveLength(11);
    expect(finding?.details?.at(-1)).toBe('… and 2 more');
  });

  it('names the 2.9.0 fix below it, and with no installed version keeps the type-only rule', () => {
    expect(findingsIn({ 'vite.config.ts': FAST, 'src/cart.service.ts': CART }, '2.8.1')[0]?.fix).toContain(
      'Upgrade `@analogjs/vite-plugin-angular` to 2.9.0 or newer',
    );
    expect(findingsIn({ 'vite.config.ts': FAST, 'src/cart.service.ts': CART }, 'next')).toEqual([]);

    const profile = readProfile(createTempRepo({ 'package.json': '{}', 'vite.config.ts': FAST, 'src/cart.service.ts': CART }));

    expect(checkAnalogFastCompile(buildGraph(profile))).toHaveLength(1);
  });

  it('from 2.9.0 reports defaulted parameters instead of type-only ones', () => {
    const defaulted = CART.replace('private readonly tax: TaxService', 'private readonly tax = inject(TaxService)');

    expect(findingsIn({ 'vite.config.ts': FAST, 'src/cart.service.ts': CART }, '2.9.0')).toEqual([]);

    const [finding] = findingsIn({ 'vite.config.ts': FAST, 'src/cart.service.ts': defaulted }, '3.0.1');

    expect(finding).toMatchObject({ check: 'analog-fast-compile-ctor-injection', details: ['src/cart.service.ts: CartService'] });
    expect(finding?.message).toContain(
      '1 class takes a constructor parameter with a default value: @analogjs/vite-plugin-angular 3.0.1 emits',
    );
    expect(finding?.fix).toContain('analogjs/analog#2821');
  });

  it.each(['2.7.5', '2.8.1', '2.9.0', '2.9.8', '3.0.1', '3.1.0-beta.18'])(
    'on %s reports a defaulted component parameter only when no explicit token is present',
    (analog) => {
      const findings = findingsIn(
        {
          'vite.config.ts': FAST,
          'src/component.ts': DEFAULTED_COMPONENT,
          'src/typed.ts': COMPONENT,
          'src/explicit.ts': DEFAULTED_COMPONENT.replace('tax: TaxService', '@Inject(TaxService) tax: TaxService'),
          'src/attribute.ts': COMPONENT.replace('tax: TaxService', '@Attribute("role") role: string | null = null'),
        },
        analog,
      );

      expect(findings).toEqual([
        expect.objectContaining({ check: 'analog-fast-compile-ctor-injection', details: ['src/component.ts: CartComponent'] }),
      ]);
      expect(findings[0]?.message).toContain('NG0202');
    },
  );

  it.each(['2.8.1', '2.9.0'])('on %s only accepts direct Angular imports as explicit tokens', (analog) => {
    const component = (binding: string, decorator: string): string =>
      `${binding}\n${DEFAULTED_COMPONENT.replace('tax: TaxService', `${decorator} tax: TaxService`)}`;
    const findings = findingsIn(
      {
        'vite.config.ts': FAST,
        'src/angular.ts': component("import { Attribute as ReadAttribute, } from '@angular/core';", '@ReadAttribute("role")'),
        'src/foreign.ts': component("import { makeDecorator as Attribute } from '@example/di';", '@Attribute("role")'),
        'src/default.ts': component("import Inject, { SomeDecorator } from '@example/di';", '@Inject(TAX)'),
        'src/qualified.ts': component("import * as framework from '@example/di';", '@framework.Attribute("role")'),
        'src/type.ts': component("import type { Attribute } from '@angular/core';", '@Attribute("role")'),
      },
      analog,
    );

    expect(findings[0]?.details).toEqual([
      'src/default.ts: CartComponent',
      'src/foreign.ts: CartComponent',
      'src/qualified.ts: CartComponent',
      'src/type.ts: CartComponent',
    ]);
  });

  it('below 2.9.0 reports a defaulted @Optional service parameter but not a plain inject() default', () => {
    const defaulted = CART.replace('private readonly tax: TaxService', 'private readonly tax = inject(TaxService)');
    const optional = CART.replace('private readonly tax: TaxService', '@Optional () private readonly tax: TaxService = null');
    const explicit = optional.replace('@Optional ()', '@Optional() @Inject(TaxService)');
    const angular = `import { Optional as AllowMissing } from '@angular/core';\n${optional.replace('@Optional', '@AllowMissing')}`;
    const foreign = `import { Optional } from '@example/di';\n${optional}`;
    const findings = findingsIn(
      {
        'vite.config.ts': FAST,
        'src/optional.ts': optional,
        'src/defaulted.ts': defaulted,
        'src/explicit.ts': explicit,
        'src/angular.ts': angular,
        'src/foreign.ts': foreign,
      },
      '2.8.1',
    );

    expect(findings).toEqual([expect.objectContaining({ details: ['src/angular.ts: CartService', 'src/optional.ts: CartService'] })]);
    expect(findings[0]?.fix).toContain('That does not fix defaulted parameters');
  });

  it('stays silent when fastCompile is off, runs AOT, or nothing is constructor-injected', () => {
    expect(findingsIn({ 'vite.config.ts': FAST.replace('true', 'false'), 'src/cart.service.ts': CART })).toEqual([]);
    expect(
      findingsIn({ 'vite.config.ts': FAST.replace('fastCompile: true', 'fastCompile: true, jit: false'), 'src/cart.service.ts': CART }),
    ).toEqual([]);
    expect(findingsIn({ 'vite.config.ts': FAST, 'src/cart.service.ts': CART.replace('private readonly tax: TaxService', '') })).toEqual([]);
    expect(findingsIn({ 'src/cart.service.ts': CART })).toEqual([]);
  });
});
