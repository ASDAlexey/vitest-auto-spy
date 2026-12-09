/**
 * `prefer-provide-auto-spy` — every shape a provider hands DI a double in, and the one call that
 * replaces them.
 *
 * The rule lives here rather than in `rules.ts` because it reads four provider slots and now a fifth
 * shape, and the readings are worth having next to each other. Three of them are somebody's hand-
 * written double — an object of `vi.fn()`s in a `useValue`, a stub class behind `useClass:` or
 * `useExisting:`, a factory building either — and are read through `hand-rolled-doubles.ts` and
 * `stub-class.ts`. The fourth is this file's own: the provider that spells `provideAutoSpy` out.
 *
 * `{ provide: X, useValue: createSpyFromClass(X) }` is not a hand-rolled anything — it is the
 * factory's body, `provideAutoSpy(X, config)` being `{ provide: X, useValue: createSpyFromClass(X,
 * config) }` and nothing else — and the object reading, which looks for an object *literal* in the
 * slot, never saw it. Measured on a suite of 1771 spec files that is otherwise clean against
 * `recommended`: 91 providers in 49 files, none of them reported.
 *
 * Two neighbours are deliberately not this, and both would cost more than they are worth:
 *
 * - **A different class** — `{ provide: LocalStorage, useValue: createSpyFromClass(BaseLocalStorage) }`,
 *   51 sites in 41 files on the same suite. The token is an abstract class and the spy is built from
 *   an implementation of it, because an abstract prototype carries none of the methods the double
 *   needs: `provideAutoSpy(LocalStorage)` would spy nothing at all. There is no shorter spelling of
 *   that provider, so there is nothing to report.
 * - **A call parked in a name** — `const cart = createSpyFromClass(Cart);` with `useValue: cart`
 *   below it. The double is configured through that name afterwards, so the replacement is
 *   `provideAutoSpy(Cart)` *plus* an `injectSpy(Cart)` at every use — a rewrite of the file rather
 *   than of the provider.
 */
import { count as plural } from '../message-text';
import { PACKAGE, angularEntryOf, bindingState, dropNamedImport, findBinding, importNamed, importSpecifierOf } from './bindings';
import { isDeclarableProvider } from './declarable-provider';
import { defineRule } from './define-rule';
import { handRolledProvider, providedDouble, providesToken } from './hand-rolled-doubles';
import { argumentList, excerpt, excerptOr } from './message-data';
import { OVERRIDE_PROVIDER_CALL, overrideDescriptor } from './provider-override';
import { namesActivatedRoute } from './route-double';
import {
  type EsCallExpression,
  type EsFix,
  type EsFixer,
  type EsNode,
  type EsObjectExpression,
  type EsProperty,
  type RuleContext,
  type RuleModule,
  type TsNode,
  findProperty,
  isCallExpression,
  isIdentifier,
  isObjectExpression,
  memberName,
  propertyName,
  propertyValue,
} from './rule-types';
import { stubClassProvider } from './stub-class';
import { askChecker, checkerServices } from './use-value-types';

interface ProviderDeclaration extends TsNode {
  readonly modifiers?: readonly { getText(): string; readonly expression?: { readonly expression?: TsNode } }[];
  readonly name?: { readonly escapedText?: string };
  readonly parent?: ProviderDeclaration;
  readonly questionToken?: unknown;
  getSourceFile(): { readonly fileName: string };
}

interface ProviderSymbol {
  readonly declarations?: readonly ProviderDeclaration[];
  getName(): string;
}

interface ProviderType {
  getSymbol(): ProviderSymbol | undefined;
  getProperty(name: string): ProviderSymbol | undefined;
  getProperties(): readonly ProviderSymbol[];
  getConstructSignatures(): readonly { getReturnType(): ProviderType }[];
  getCallSignatures(): readonly unknown[];
}

interface ProviderChecker {
  getTypeAtLocation(node: TsNode): ProviderType;
  getResolvedSignature(node: TsNode): { readonly declaration?: ProviderDeclaration } | undefined;
}

const PROVIDER_CHECKER_METHODS = ['getTypeAtLocation', 'getResolvedSignature'];
const ANGULAR_CORE_PATH = /(?:^|[/\\])@angular[/\\]core[/\\]/;

function fromAngular(declaration: ProviderDeclaration): boolean {
  return ANGULAR_CORE_PATH.test(declaration.getSourceFile().fileName);
}

function angularServiceInstance(checker: ProviderChecker, token: ProviderType): ProviderType | undefined {
  const instance = token.getConstructSignatures()[0]?.getReturnType();
  const declarations = token.getSymbol()?.declarations;

  if (!instance || !declarations) {
    return undefined;
  }

  const injectable = token.getProperty('ɵprov');

  if (injectable?.declarations?.some(({ parent }) => parent && declarations.includes(parent))) {
    return instance;
  }

  const decorated = declarations.some((declaration) =>
    declaration.modifiers?.some((modifier) => {
      const callee = modifier.expression?.expression;

      if (!callee) {
        return false;
      }

      const decorator = checker.getTypeAtLocation(callee).getSymbol();
      const name = decorator?.getName();

      return (name === 'InjectableDecorator' || name === 'ServiceDecorator') && decorator?.declarations?.some(fromAngular);
    }),
  );

  return decorated ? instance : undefined;
}

function testingModuleCall(descriptor: EsObjectExpression): EsCallExpression | undefined {
  const array = descriptor.parent;

  if (array.type !== 'ArrayExpression' || propertyName(array.parent) !== 'providers' || propertyValue(array.parent) !== array) {
    return undefined;
  }

  const metadata = array.parent.parent;
  const call = metadata.parent;

  return isCallExpression(call) && call.arguments[0] === metadata && memberName(call.callee) === 'configureTestingModule'
    ? call
    : undefined;
}

function partialServiceValue(
  context: RuleContext,
  descriptor: EsObjectExpression,
  target: { token: EsNode; override?: EsCallExpression },
): EsProperty | undefined {
  const useValue = findProperty(descriptor, 'useValue');

  if (!useValue || descriptor.properties.length !== (target.override ? 1 : 2)) {
    return undefined;
  }

  const literal = providedDouble(context, useValue.value);
  const call = target.override ?? testingModuleCall(descriptor);

  if (!call || !literal?.properties.length) {
    return undefined;
  }

  const services = checkerServices<ProviderChecker>(context, PROVIDER_CHECKER_METHODS);

  return (
    services &&
    askChecker(() => {
      const { checker, toTs } = services;
      const declaration = checker.getResolvedSignature(toTs.get(call))?.declaration;

      if (!declaration || !fromAngular(declaration)) {
        return undefined;
      }

      const instance = angularServiceInstance(checker, checker.getTypeAtLocation(toTs.get(target.token)));

      if (!instance) {
        return undefined;
      }

      const keys = new Set<string>();

      for (const property of literal.properties) {
        const key = propertyName(property);

        if (
          key === undefined ||
          !instance.getProperty(key) ||
          checker.getTypeAtLocation(toTs.get(propertyValue(property))).getCallSignatures().length > 0
        ) {
          return undefined;
        }

        keys.add(key);
      }

      const incomplete = instance
        .getProperties()
        .some((member) => !keys.has(member.getName()) && member.declarations?.some(isRequiredPublicMember));

      return incomplete ? useValue : undefined;
    })
  );
}

function isRequiredPublicMember(declaration: ProviderDeclaration): boolean {
  return (
    !declaration.questionToken &&
    declaration.name?.escapedText !== undefined &&
    !String(declaration.name.escapedText).startsWith('#') &&
    !declaration.modifiers?.some((modifier) => ['private', 'protected'].includes(modifier.getText()))
  );
}

/** The factory the long form calls, and the one that replaces the whole literal. */
const SPY_FROM_CLASS = 'createSpyFromClass';
const PROVIDE_AUTO_SPY = 'provideAutoSpy';

/** The entry point `provideAutoSpy` is imported from, which is not the package root. */
const ANGULAR_ENTRY = `${PACKAGE}/angular`;

/**
 * The `createSpyFromClass(X, …)` a provider hands over for the very class it stands in for.
 *
 * The two names are compared rather than resolved: a provider and the spy inside it are written on
 * one line of one file, so a name meaning a different class three scopes up is a shape nobody
 * writes — and resolving them would still not say whether two imported names are the same class.
 */
function longFormAutoSpy(descriptor: EsObjectExpression): EsCallExpression | undefined {
  const provide = findProperty(descriptor, 'provide');
  const useValue = findProperty(descriptor, 'useValue');

  if (!provide || !useValue || findProperty(descriptor, 'multi')) {
    return undefined;
  }

  const token = propertyValue(provide);
  const call = propertyValue(useValue);

  if (!isCallExpression(call) || !isIdentifier(call.callee) || call.callee.name !== SPY_FROM_CLASS) {
    return undefined;
  }

  const [read] = call.arguments;

  return read && isIdentifier(read) && isIdentifier(token) && token.name === read.name ? call : undefined;
}

/** The provider that spells the factory out instead of calling it — fixed where the rewrite is exact. */
function reportLongForm(context: RuleContext, descriptor: EsObjectExpression): void {
  const call = longFormAutoSpy(descriptor);

  if (!call) {
    return;
  }

  const report = { node: descriptor, messageId: 'preferProvideAutoSpyOverLongForm', data: { token: argumentList(context, call) } };

  context.report(
    isLongFormFixable(context, descriptor, call)
      ? { ...report, fix: (fixer: EsFixer): EsFix[] => longFormFixes(context, fixer, descriptor, call) }
      : report,
  );
}

/**
 * The report for `ActivatedRoute`, wherever the double for it is written.
 *
 * Drawn only where the rule would have said something anyway — a hand-rolled double, or the long
 * form of the factory — so the token changes the advice rather than widening the rule.
 */
function reportRouteToken(context: RuleContext, descriptor: EsObjectExpression, reported: EsNode | undefined): void {
  const node = reported ?? (longFormAutoSpy(descriptor) ? descriptor : undefined);

  if (node) {
    context.report({ node, messageId: 'preferProvideActivatedRoute' });
  }
}

/**
 * Whether the replacement is a transposition rather than a change of meaning.
 *
 * The type arguments are what this really guards. `createSpyFromClass<T, Options>` takes two and
 * `provideAutoSpy<T>` one, so a call that spells either — `createSpyFromClass<CartService>(…)` — has
 * no `provideAutoSpy` form that says the same thing, and a fixer dropping them would change what the
 * spy's type is. A third property in the literal has nowhere to go either, and neither does an
 * argument list the factory does not take.
 */
function isTransposition(descriptor: EsObjectExpression, call: EsCallExpression): boolean {
  return (
    descriptor.properties.length === 2 &&
    call.typeArguments === undefined &&
    call.arguments.length <= 2 &&
    call.arguments.every((argument) => argument.type !== 'SpreadElement')
  );
}

/** Whether a mention of the factory is the callee of a provider this rule rewrites away. */
function rewrittenAway(context: RuleContext, identifier: EsNode): boolean {
  const call = identifier.parent;

  if (!isCallExpression(call) || call.callee !== identifier) {
    return false;
  }

  const descriptor = call.parent.parent;

  return (
    isObjectExpression(descriptor) &&
    longFormAutoSpy(descriptor) === call &&
    isTransposition(descriptor, call) &&
    !isDeclarableProvider(context, findProperty(descriptor, 'provide')?.value)
  );
}

/**
 * Rewrite the literal as the call, import `provideAutoSpy`, and drop the import the rewrite orphans.
 *
 * The arguments are carried over as **source text**, from the callee to the closing parenthesis, so a
 * configuration object spread over ten lines — which is what most of them are — arrives character for
 * character, and the fix is a rename of the call in all but name.
 *
 * The import is dropped when every surviving mention of the factory is a provider this rule rewrites,
 * not only when this is the last one: ESLint applies as many non-overlapping fixes per pass as it
 * can, so a file with three of them would otherwise fix the last two together and leave the import
 * behind with nothing reported to clean it up. Asking the wider question makes every fix in such a
 * file overlap at the import, which serialises them over the passes ESLint already runs.
 */
function longFormFixes(context: RuleContext, fixer: EsFixer, descriptor: EsObjectExpression, call: EsCallExpression): EsFix[] {
  const { sourceCode } = context;
  const scope = sourceCode.getScope(descriptor);
  const args = sourceCode.getText().slice(call.callee.range[1], call.range[1]);
  const edits = [fixer.replaceText(descriptor, `${PROVIDE_AUTO_SPY}${args}`)];
  const free = bindingState(scope, PROVIDE_AUTO_SPY) === 'free';
  const factory = findBinding(scope, SPY_FROM_CLASS);
  const orphaned = factory?.references.every((reference) => rewrittenAway(context, reference.identifier)) ? factory : undefined;
  const specifier = orphaned && importSpecifierOf(orphaned);

  // `/bun-angular` ships both names: the import the drop would delete is the one `provideAutoSpy` joins.
  if (free && specifier?.parent.specifiers.length === 1 && specifier.parent.source.value === angularEntryOf(descriptor)) {
    return [...edits, fixer.replaceText(specifier, PROVIDE_AUTO_SPY)];
  }

  if (free) {
    edits.push(importNamed(fixer, descriptor, PROVIDE_AUTO_SPY, ANGULAR_ENTRY));
  }

  const dropped = orphaned && dropNamedImport(sourceCode, fixer, orphaned);

  if (dropped) {
    edits.push(dropped);
  }

  return edits;
}

/** Whether the rewrite can be applied for the reader, rather than only described. */
function isLongFormFixable(context: RuleContext, descriptor: EsObjectExpression, call: EsCallExpression): boolean {
  return isTransposition(descriptor, call) && bindingState(context.sourceCode.getScope(descriptor), PROVIDE_AUTO_SPY) !== 'taken';
}

/** What a hand-rolled provider report quotes: the token, the slot the double sits in and what it holds. */
function doubleData(context: RuleContext, token: EsNode | undefined, reported: EsProperty): Record<string, string> {
  const { value } = reported;

  return {
    token: excerptOr(context, token, 'TOKEN', 40),
    slot: String(propertyName(reported)),
    what: isObjectExpression(value) ? `hand-lists ${plural(value.properties.length, 'member')}` : 'is a hand-rolled double',
    stub: excerpt(context, value, 40),
  };
}

/** `{ provide: X, useValue: { a: vi.fn() } }`, `{ provide: X, useClass: XMock }` and `TestBed.overrideProvider(X, …)` → `provideAutoSpy(X)`. */
export const preferProvideAutoSpy: RuleModule = defineRule({
  name: 'prefer-provide-auto-spy',
  description: 'Provide a spied service with provideAutoSpy() instead of a hand-rolled useValue object or stub class',
  fixable: true,
  messages: {
    preferProvideAutoSpyOverLongForm:
      '`{ provide: {{token}}, useValue: createSpyFromClass({{token}}) }` is `provideAutoSpy({{token}})` spelled out, with the token written twice where a rename can split them. Write `provideAutoSpy({{token}})`; a config argument moves over as its second argument.',
    preferProvideAutoSpy:
      'The `{{slot}}` for `{{token}}` {{what}}, and the class is free to grow a method this double does not have. Write `provideAutoSpy({{token}})`, which spies every method of the real class; values the double must hold go in `{ overrides }`.',
    preferProvideAutoSpyForToken:
      'The `{{slot}}` for the token `{{token}}` {{what}}, but is not tied to the token type. Write `provideAutoSpyForToken({{token}})`, then `injectSpy({{token}})` to configure and assert its methods. Seed data in the second argument of `provideAutoSpyForToken({{token}}, overrides)`. For method results (including void), write `provideAutoSpyForToken({ token: {{token}}, options: { returns } })`; for fluent methods, use `options.selfReturning`.',
    preferProvideAutoSpyOverStubClass:
      '`{{token}}` is provided with the stub class `{{stub}}`, whose `vi.fn()` fields cover only the methods someone remembered. Write `provideAutoSpy({{token}})`, which spies every method of the real class, and delete the stub; the returns it was tuned with go in the second argument.',
    preferProvideActivatedRoute:
      'This hand-written `ActivatedRoute` double leaves the route’s instance fields (`snapshot`, `params`, …) `undefined` unless each is seeded, and its streams and snapshot can disagree. Write `provideActivatedRoute({ params: { … } })` from `vitest-auto-spy/angular-router`, which builds Angular’s own route over one state.',
    preferProvideAutoSpyInOverride:
      '`TestBed.overrideProvider({{token}}, …)` hands DI a hand-rolled double: its `{{slot}}` {{what}}. Pass `{{factory}}({{token}})` as the override instead; values the double must hold go in its second argument.',
  },
  create: (context) => {
    /**
     * What a provider descriptor hands over, whichever of the four slots it uses.
     *
     * The stub-class arm is read first because the two are disjoint: `useClass` and `useExisting`
     * are not values the object reading looks at, and a `new StubMock()` in a `useValue` is not an
     * object literal, so neither spelling can reach `handRolledProvider` at all. Whichever answers
     * owns the message.
     */
    const handedOver = (
      descriptor: EsObjectExpression,
      target: { token: EsNode; override?: EsCallExpression },
    ): { reported: EsProperty; kind: 'class-value' | 'hand-rolled' | 'stub-class' } | undefined => {
      const stubClass = stubClassProvider(context, descriptor);

      if (stubClass) {
        return { reported: stubClass, kind: 'stub-class' };
      }

      const handRolled = handRolledProvider(context, descriptor);

      if (handRolled) {
        return { reported: handRolled, kind: 'hand-rolled' };
      }

      const partial = partialServiceValue(context, descriptor, target);

      return partial ? { reported: partial, kind: 'class-value' } : undefined;
    };

    return {
      ObjectExpression: (node: EsObjectExpression): void => {
        const provide = findProperty(node, 'provide');
        // A multi registration accumulates values, which provideAutoSpy cannot preserve.
        if (!provide || findProperty(node, 'multi') || isDeclarableProvider(context, propertyValue(provide))) {
          return;
        }

        const handed = handedOver(node, { token: provide.value });

        if (namesActivatedRoute(propertyValue(provide))) {
          reportRouteToken(context, node, handed?.reported);

          return;
        }

        if (!handed) {
          reportLongForm(context, node);

          return;
        }

        const messageId =
          handed.kind === 'stub-class'
            ? 'preferProvideAutoSpyOverStubClass'
            : handed.kind === 'hand-rolled' && providesToken(context, provide.value)
              ? 'preferProvideAutoSpyForToken'
              : 'preferProvideAutoSpy';

        context.report({ node: handed.reported, messageId, data: doubleData(context, provide.value, handed.reported) });
      },
      // The same substitution from outside the array. One message for all four slots rather than
      // three more: what differs at this call site is not which factory to reach for but where the
      // replacement goes, and that paragraph is the same whichever slot the double arrived in.
      [OVERRIDE_PROVIDER_CALL]: (node: EsCallExpression): void => {
        const descriptor = overrideDescriptor(node);
        const [token] = node.arguments;
        const handed = token && descriptor && handedOver(descriptor, { token, override: node });

        if (handed && !isDeclarableProvider(context, token)) {
          const messageId = namesActivatedRoute(token) ? 'preferProvideActivatedRoute' : 'preferProvideAutoSpyInOverride';

          const factory = handed.kind !== 'class-value' && providesToken(context, token) ? 'provideAutoSpyForToken' : PROVIDE_AUTO_SPY;

          context.report({ node: handed.reported, messageId, data: { ...doubleData(context, token, handed.reported), factory } });
        }
      },
    };
  },
});
