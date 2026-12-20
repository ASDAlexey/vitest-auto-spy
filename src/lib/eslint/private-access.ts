/**
 * Reading a `private` / `protected` member out of a spec — the two spellings that get past the
 * compiler, and the only rule here that needs a type checker.
 *
 * `instance['secret']` is not a loophole TypeScript forgot to close: bracket access is how an index
 * signature is read, and the visibility check is deliberately spelled only on the dotted form. So a
 * spec written that way compiles, runs, and pins a member the class never promised anybody —
 * renaming it is a green refactor that turns red in a test file, and the test proves nothing about
 * what a caller can actually do.
 *
 * **The whole rule is the type check.** The same brackets are ordinary and everywhere:
 * `process.env['APP_FEATURE_ENABLED']`, `dataset['error']`, `queryParams['isCheckoutModalOpen']` are index
 * signatures, and `ProductOffer['subscription']` in a type position is an indexed access type. A
 * syntactic version of this rule would report all of them, be switched off within a day, and leave
 * the suite worse off than with no rule — so nothing is reported unless the checker resolves the
 * name to a class member declared `private` or `protected`. Without parser services
 * (`parserOptions.project` / `projectService` absent) it reports nothing at all rather than
 * guessing: a type-aware rule that degrades into a syntactic one is the noisy rule wearing a hat.
 *
 * Resolution goes through the **object's type**, not through `getSymbolAtLocation` on the element
 * access — that answers nothing for `a['b']`, which is the shape this rule exists for. The name
 * comes from the literal *type* of the key rather than from the source text, so a key parked in a
 * `const` resolves the same way an inline string does.
 *
 * The second shape needs no types at all, because nothing about it is ambiguous:
 * `vi.spyOn(Object.getPrototypeOf(component), 'privateMethod')` reaches the prototype precisely to
 * step around the modifier, and `Object.getPrototypeOf` is typed `any`, so no checker would have an
 * opinion on it anyway.
 */
import { defineRule } from './define-rule';
import { argumentList, excerpt } from './message-data';
import {
  type EsCallExpression,
  type EsMemberExpression,
  type EsNode,
  type EsToTsMap,
  type RuleContext,
  type RuleModule,
  type TsNode,
  isCallExpression,
  isCast,
  isIdentifier,
  isMemberCall,
} from './rule-types';

/** The modifiers that make a member somebody else's business. */
const HIDDEN = new Set(['private', 'protected']);

/** `vi.spyOn` / `jest.spyOn`, the call the prototype escape is always written for. */
const RUNNERS = new Set(['jest', 'vi']);

const SPY_ON = new Set(['spyOn']);

const GET_PROTOTYPE_OF = new Set(['getPrototypeOf']);

const OBJECT = new Set(['Object']);

/** What a resolved report needs: which modifier hides the member, and what it is called. */
interface HiddenMember {
  accessibility: string;
  name: string;
}

interface MemberType {
  getProperty(name: string): { readonly declarations?: readonly TsNode[] } | undefined;
  isUnion?(): this is { readonly types: readonly MemberType[] };
  readonly value?: unknown;
}

/** The parser's type-aware services, once both of them are known to be there. */
interface TypeServices {
  checker: {
    getTypeAtLocation(node: TsNode): MemberType;
  };
  toTs: EsToTsMap;
}

/**
 * The services `@typescript-eslint/parser` publishes when it was given a project, and nothing when
 * it was not.
 *
 * Both or neither: the property is `{}` under a parser with no type information at all, and
 * `program` is absent under `@typescript-eslint/parser` without `project` / `projectService`. Both
 * are the same answer for this rule — say nothing.
 */
function typeServices(context: RuleContext): TypeServices | undefined {
  const { program, esTreeNodeToTSNodeMap } = context.sourceCode.parserServices;

  if (!program || !esTreeNodeToTSNodeMap) {
    return undefined;
  }

  return { checker: program.getTypeChecker(), toTs: esTreeNodeToTSNodeMap };
}

/**
 * The member name a computed key spells, read off its **type**.
 *
 * A literal type is the only kind carrying a `value`, and a string one is the only kind that names a
 * member — so this one check covers the inline `obj['secret']` and the `const KEY = 'secret'` parked
 * above it, and answers nothing for `obj[key]` where `key` is a plain `string`, which is an index
 * read and none of this rule's business.
 */
function keyName(services: TypeServices, property: EsNode): string | undefined {
  const value: unknown = services.checker.getTypeAtLocation(services.toTs.get(property)).value;

  return typeof value === 'string' ? value : undefined;
}

/**
 * `'private'` / `'protected'` when a declaration of the member carries one, otherwise nothing.
 *
 * The modifier is read as **text** off the TypeScript declaration. Two alternatives were tried and
 * are worse. `ts.SyntaxKind` numbers would pin this plugin to a TypeScript version and put
 * `typescript` in the way of every consumer of the published `.d.ts`. The ESTree `accessibility`
 * field is the obvious answer and was the first implementation — but it is only reachable through
 * `tsNodeToESTreeNodeMap`, a map that covers the **linted file alone**, and the class under test is
 * declared in another file nine times out of ten. That version reported nothing at all on the shape
 * the rule exists for, while passing every single-file test written for it.
 *
 * A declaration with no modifiers is the quiet case this rule is built around, and it is also what a
 * member of `lib.es5.d.ts` or of a package's `.d.ts` looks like from here.
 */
function hiddenBy(declarations: readonly TsNode[]): string | undefined {
  return declarations
    .flatMap((declaration) => declaration.modifiers ?? [])
    .map((modifier) => modifier.getText())
    .find((text) => HIDDEN.has(text));
}

/**
 * The expression a chain of casts was applied to.
 *
 * Unwrapping is what makes the third form work, and it has to go all the way down rather than one
 * step: `service as unknown as { hidden: T }` puts `unknown` in the middle, and asking the checker
 * about *that* answers nothing. The bottom of the chain is the only node still carrying the real
 * type, and it is the one the modifier has to be read from.
 */
function underlying(node: EsNode): EsNode {
  let current = node;

  while (isCast(current)) {
    current = current.expression;
  }

  return current;
}

/**
 * The name a member access reads, or nothing when this access is none of the rule's business.
 *
 * Two spellings reach a hidden member, and they need opposite treatment. A **computed** key is
 * always worth resolving: `obj['x']` is not visibility-checked whatever `obj` is. A **dotted** one is
 * checked by the compiler and therefore fine — unless the object was cast first, which is the third
 * escape (`(service as any).hidden`). So the dotted branch asks the checker only when there is a cast
 * in front of it, which is also what keeps the rule off every `a.b` in the file.
 */
function accessedName(services: TypeServices, node: EsMemberExpression): string | undefined {
  if (node.computed) {
    return keyName(services, node.property);
  }

  return isCast(node.object) && isIdentifier(node.property) ? node.property.name : undefined;
}

function memberVisibility(type: MemberType, name: string, uniform = false): string | undefined {
  const declarations = type.getProperty(name)?.declarations;

  if (declarations === undefined) {
    return undefined;
  }

  if (!uniform) {
    return hiddenBy(declarations);
  }

  const visibility = hiddenBy(declarations.slice(0, 1));

  return visibility !== undefined && declarations.every((declaration, index) => index === 0 || hiddenBy([declaration]) === visibility)
    ? visibility
    : undefined;
}

function unionVisibility(types: readonly MemberType[], name: string): string | undefined {
  let first: string | undefined;
  const uniform = types.every((part) => {
    const visibility = memberVisibility(part, name, true);
    first ??= visibility;
    return visibility !== undefined && visibility === first;
  });

  return uniform ? first : undefined;
}

/** The member `node` reads, once the checker has resolved it. */
function resolveHiddenMember(services: TypeServices, node: EsMemberExpression): HiddenMember | undefined {
  const name = accessedName(services, node);

  if (name === undefined) {
    return undefined;
  }

  const target = services.toTs.get(underlying(node.object));
  const type = services.checker.getTypeAtLocation(target);
  const accessibility = type.isUnion?.() ? unionVisibility(type.types, name) : memberVisibility(type, name);
  return accessibility === undefined ? undefined : { accessibility, name };
}

/**
 * The member `node` reads, when the checker resolves it to one the class hid.
 *
 * Asking for a type makes the compiler check the file, and **building one of its error messages can
 * throw**: on TypeScript 6.0.3 a message that has to name a symbol from another module dies in
 * `getLocalModuleSpecifier` when the program carries neither `paths` nor `baseUrl` — which is
 * exactly the isolated program `@typescript-eslint/parser` falls back to when one file is parsed a
 * second time in single-run mode (`CI=true`, or an `eslint` binary in `argv`). A program that knows
 * nothing is a case this rule already answers with silence; a rule that rethrows takes the whole
 * lint run with it, and every other rule's findings go with it.
 */
export function hiddenMemberOf(context: RuleContext, node: EsMemberExpression): HiddenMember | undefined {
  const services = typeServices(context);

  if (!services) {
    return undefined;
  }

  try {
    return resolveHiddenMember(services, node);
  } catch {
    return undefined;
  }
}

/** Whether a call is `vi.spyOn(Object.getPrototypeOf(x), …)`, or the `jest` spelling of it. */
function spiesThroughPrototype(node: EsCallExpression): boolean {
  const [target] = node.arguments;

  return (
    isMemberCall(node, RUNNERS, SPY_ON) &&
    target !== undefined &&
    isCallExpression(target) &&
    isMemberCall(target, OBJECT, GET_PROTOTYPE_OF)
  );
}

/** `component['privateMethod']()` → a test written against something no caller can reach. */
export const noPrivateMemberAccess: RuleModule = defineRule({
  name: 'no-private-member-access',
  description: 'Do not reach a private or protected member from a spec; test through the public surface',
  messages: {
    noPrivateMemberAccess:
      "`{{object}}['{{name}}']` reaches a `{{accessibility}}` member, which TypeScript does not check through brackets, so the spec pins something no caller can use and breaks on a rename. Assert on what the public API or the rendered template shows instead.",
    noCastPastModifier:
      'The cast in `({{object}}).{{name}}` switches off the `{{accessibility}}` check, so the spec pins a member no caller can use and breaks on a rename. Assert on what the public API or the rendered template shows instead.',
    noPrototypeSpy:
      '`{{spy}}({{args}})` spies through the prototype to reach a method the class hid: it patches every instance in the worker and pins an implementation detail. Assert through the public method that calls it, or provide its collaborator with `provideAutoSpy(Class)`.',
  },
  create: (context) => ({
    MemberExpression: (node: EsMemberExpression): void => {
      const hidden = hiddenMemberOf(context, node);

      if (hidden) {
        context.report({
          node,
          messageId: isCast(node.object) ? 'noCastPastModifier' : 'noPrivateMemberAccess',
          data: { ...hidden, object: excerpt(context, node.object, 40) },
        });
      }
    },

    CallExpression: (node: EsCallExpression): void => {
      if (spiesThroughPrototype(node)) {
        context.report({
          node,
          messageId: 'noPrototypeSpy',
          data: { spy: excerpt(context, node.callee), args: argumentList(context, node) },
        });
      }
    },
  }),
});
