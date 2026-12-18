import { findBinding, importSpecifierOf } from './bindings';
import { defineRule } from './define-rule';
import {
  type EsCallExpression,
  type EsNode,
  type RuleContext,
  isCallExpression,
  isIdentifier,
  isMemberExpression,
  isObjectExpression,
  memberName,
  propertyName,
  propertyValue,
} from './rule-types';

function isVitestExpect(context: RuleContext, node: EsNode): boolean {
  const call = isMemberExpression(node) && memberName(node) === 'not' ? node.object : node;

  if (!isCallExpression(call) || call.arguments.length !== 1) {
    return false;
  }

  const { callee } = call;
  const expect = isMemberExpression(callee) && memberName(callee) === 'soft' ? callee.object : callee;

  if (!isIdentifier(expect)) {
    return false;
  }

  const binding = findBinding(context.sourceCode.getScope(call), expect.name);

  if (!binding || binding.defs.length === 0) {
    return expect.name === 'expect';
  }

  const specifier = importSpecifierOf(binding);

  return (
    specifier?.parent.source.value === 'vitest' &&
    specifier.parent.importKind !== 'type' &&
    Reflect.get(specifier, 'importKind') !== 'type' &&
    isIdentifier(specifier.imported) &&
    specifier.imported.name === 'expect'
  );
}

function isStrictTrueLiteral(context: RuleContext, node: EsNode): boolean {
  if (!isObjectExpression(node)) {
    return false;
  }

  const [property] = node.properties;

  return (
    property !== undefined &&
    node.properties.length === 1 &&
    propertyName(property) === 'strict' &&
    context.sourceCode.getText(propertyValue(property)) === 'true'
  );
}

export const noRedundantSignalStrict = defineRule({
  name: 'no-redundant-signal-strict',
  description: 'Omit strict: true from toHaveSignalValue when the matcher already compares strictly',
  messages: {
    redundantStrict: 'Remove `{ strict: true }`: the configured default for `toHaveSignalValue` is already strict.',
  },
  fixable: true,
  schema: [{ type: 'object', properties: { strictByDefault: { type: 'boolean' } }, additionalProperties: false }],
  create: (context) => {
    if (Reflect.get(Object(context.options[0]), 'strictByDefault') !== true) {
      return {};
    }

    const { sourceCode } = context;

    return {
      CallExpression: (node: EsCallExpression): void => {
        const { arguments: args, callee } = node;
        const [expected, option] = args;

        if (
          expected === undefined ||
          option === undefined ||
          args.length > 2 ||
          expected.type === 'SpreadElement' ||
          !isMemberExpression(callee) ||
          memberName(callee) !== 'toHaveSignalValue' ||
          !isStrictTrueLiteral(context, option) ||
          !isVitestExpect(context, callee.object)
        ) {
          return;
        }

        const comma = sourceCode.getTokenBefore(option);

        if (sourceCode.getText(comma) !== ',') {
          return;
        }

        const closingParen = sourceCode.getLastToken(node);
        const optionTokens = sourceCode.getTokensBetween(comma, closingParen, { includeComments: true });

        if (optionTokens.some((token) => token.type === 'Block' || token.type === 'Line')) {
          return;
        }

        const range: [number, number] = [comma.range[0], option.range[1]];

        context.report({ node: option, messageId: 'redundantStrict', fix: (fixer) => fixer.replaceTextRange(range, '') });
      },
    };
  },
});
