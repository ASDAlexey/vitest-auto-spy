import { isObjectMethodKey, isWithheldKey } from '../proxy-props';
import { PACKAGE } from './bindings';
import { defineRule } from './define-rule';
import { directLibraryImport } from './direct-library-import';
import {
  type EsBlockStatement,
  type EsCallExpression,
  type EsNode,
  type EsSourceCode,
  type EsVariableDeclarator,
  isCallExpression,
  isExpressionStatement,
  isIdentifier,
  isMemberExpression,
  memberName,
} from './rule-types';

const RETURN_VALUE_ENTRIES = new Set(
  ['', '/bun', '/bun-angular', '/rstest', '/react', '/vue', '/svelte'].map((entry) => `${PACKAGE}${entry}`),
);

interface LocalDeclarator extends EsVariableDeclarator {
  parent: EsNode & { parent: EsBlockStatement };
}

function literalArguments(call: EsCallExpression): boolean {
  return call.arguments.every((argument) => argument.type === 'Literal');
}

function returnValueReceiver(call: EsNode): EsNode | undefined {
  if (!isCallExpression(call) || call.arguments.length !== 1 || !literalArguments(call)) {
    return undefined;
  }

  return isMemberExpression(call.callee) && memberName(call.callee) === 'mockReturnValue' ? call.callee.object : undefined;
}

function chainReceiver(node: EsNode): EsNode | undefined {
  if (!isCallExpression(node) || !literalArguments(node) || !isMemberExpression(node.callee)) {
    return undefined;
  }

  const name = memberName(node.callee);

  return name === 'calledWith' || name === 'mustBeCalledWith' ? node.callee.object : undefined;
}

function spyName(receiver: EsNode, binding: string, factory: string): string | undefined {
  if (factory === 'createFunctionSpy') {
    return isIdentifier(receiver) && receiver.name === binding ? binding : undefined;
  }

  if (!isMemberExpression(receiver) || !isIdentifier(receiver.object) || receiver.object.name !== binding) {
    return undefined;
  }

  const key = memberName(receiver);

  return key && key !== 'constructor' && !isObjectMethodKey(key) && !isWithheldKey(key) ? `${binding}.${key}` : undefined;
}

function freshFactory(source: EsSourceCode, call: EsCallExpression): string | undefined {
  const factory = directLibraryImport(source, call.callee, RETURN_VALUE_ENTRIES);

  if (factory === 'createAutoMock' && call.arguments.length === 0) {
    return factory;
  }

  if (factory === 'createFunctionSpy' && call.arguments.length === 1 && literalArguments(call)) {
    return factory;
  }

  return undefined;
}

export const noMockReturnValueOverCalledWith = defineRule({
  name: 'no-mock-return-value-over-called-with',
  description: 'Report a mockReturnValue that bypasses an argument-specific stub on the same fresh spy',
  messages: {
    replaced:
      'mockReturnValue() on {{spy}} bypasses its argument-specific stub. Keep the branch and remove the host mockReturnValue(), or remove the branch if every call should return the same value.',
  },
  create(context) {
    return {
      ':matches(Program, BlockStatement) > VariableDeclaration[kind="const"][declarations.length=1] > VariableDeclarator'(
        declaration: LocalDeclarator,
      ): void {
        const { id, init } = declaration;

        if (!isIdentifier(id) || !init || !isCallExpression(init)) {
          return;
        }

        const factory = freshFactory(context.sourceCode, init);

        if (!factory) {
          return;
        }

        const statement = declaration.parent;
        const { body } = statement.parent;
        const index = body.indexOf(statement);
        const first = body[index + 1];
        const second = body[index + 2];

        // Adjacency and literal arguments leave no intervening code to use, reset, or replace the spy.
        if (!first || !second || !isExpressionStatement(first) || !isExpressionStatement(second)) {
          return;
        }

        const firstReceiver = returnValueReceiver(first.expression);
        const secondReceiver = returnValueReceiver(second.expression);

        if (!firstReceiver || !secondReceiver) {
          return;
        }

        const firstChain = chainReceiver(firstReceiver);
        const secondChain = chainReceiver(secondReceiver);
        const host = firstChain ? secondReceiver : firstReceiver;
        const chain = firstChain ?? secondChain;
        const name = spyName(host, id.name, factory);

        if (chain && name && spyName(chain, id.name, factory) === name) {
          context.report({ node: second, messageId: 'replaced', data: { spy: name } });
        }
      },
    };
  },
});
