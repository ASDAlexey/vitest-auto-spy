import { PACKAGE } from './bindings';
import { defineRule } from './define-rule';
import { directLibraryImport } from './direct-library-import';
import {
  type EsCallExpression,
  type EsIdentifier,
  type EsNode,
  type EsSourceCode,
  isIdentifier,
  isObjectExpression,
  isVariableDeclarator,
  propertyName,
  propertyValue,
} from './rule-types';

const ANGULAR_ENTRIES = new Set([`${PACKAGE}/angular`, `${PACKAGE}/bun-angular`]);

interface ProviderCandidate extends EsCallExpression {
  arguments: [EsNode, EsNode];
}

function overridesArgument(call: ProviderCandidate): EsIdentifier | undefined {
  const [token, config] = call.arguments;

  if (call.typeArguments || !isIdentifier(token) || !isObjectExpression(config)) {
    return undefined;
  }

  const keys = config.properties.map(propertyName);
  const index = keys.indexOf('overrides');
  const property = config.properties[index];

  if (!property || keys.includes(undefined) || keys.lastIndexOf('overrides') !== index) {
    return undefined;
  }

  const value = propertyValue(property);

  return isIdentifier(value) ? value : undefined;
}

function singleUseLiteral(source: EsSourceCode, argument: EsIdentifier): EsIdentifier | undefined {
  const scope = source.getScope(argument);
  const binding = scope.variables.find((variable) => variable.name === argument.name);

  if (binding?.references.length !== 2 || !binding.references.some((reference) => reference.identifier === argument)) {
    return undefined;
  }

  const declaration = binding.defs.map((definition) => definition.node).find(isVariableDeclarator);

  if (!declaration) {
    return undefined;
  }

  const { id, init, parent } = declaration;

  if (
    !('kind' in parent && parent.kind === 'const') ||
    parent.parent.type === 'ExportNamedDeclaration' ||
    !isIdentifier(id) ||
    id.typeAnnotation ||
    !init ||
    !isObjectExpression(init) ||
    init.properties.length === 0 ||
    !init.properties.every((property) => propertyName(property) !== undefined)
  ) {
    return undefined;
  }

  return id;
}

export const preferTypedOverrides = defineRule({
  name: 'prefer-typed-overrides',
  description: 'Check a single-use provideAutoSpy overrides bag where its object literal is declared',
  messages: {
    untyped:
      'Check {{bag}} at its declaration against DeepPartial of the provided instance type. Use a type annotation to expose that type, or satisfies if you want to keep the literal’s narrower type.',
  },
  create(context) {
    if (!/\.(?:[cm]?ts|tsx)$/.test(context.filename)) {
      return {};
    }

    return {
      'CallExpression[arguments.length=2]'(call: ProviderCandidate): void {
        const { sourceCode } = context;

        if (directLibraryImport(sourceCode, call.callee, ANGULAR_ENTRIES) !== 'provideAutoSpy') {
          return;
        }

        const argument = overridesArgument(call);
        const declaration = argument && singleUseLiteral(sourceCode, argument);

        if (declaration) {
          context.report({
            node: declaration,
            messageId: 'untyped',
            data: { bag: declaration.name },
          });
        }
      },
    };
  },
});
