import { findBinding, importSpecifierOf } from './bindings';
import { type EsNode, type EsSourceCode, isIdentifier } from './rule-types';

export function directLibraryImport(source: EsSourceCode, node: EsNode, entries: ReadonlySet<string>): string | undefined {
  if (!isIdentifier(node)) {
    return undefined;
  }

  const binding = findBinding(source.getScope(node), node.name);
  const specifier = binding && importSpecifierOf(binding);

  if (!specifier || specifier.parent.importKind === 'type' || ('importKind' in specifier && specifier.importKind === 'type')) {
    return undefined;
  }

  return entries.has(String(specifier.parent.source.value)) && isIdentifier(specifier.imported) ? specifier.imported.name : undefined;
}
