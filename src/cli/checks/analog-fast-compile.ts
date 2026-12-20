import { compareVersions, parseVersion } from '../../lib/angular-build-notice';
import type { Profile } from '../profile';
import type { Finding } from '../report';
import { type SourceGraph, type TextPass, codeOnly, inOnePass } from './graph';
import type { Span } from './literals';
import { installedVersionOf, isKey, isRunnerConfig, runnerConfigKeys } from './vitest-5-facts';

const ANGULAR_DECORATORS = new Set(['Injectable', 'Service', 'Component']);
const DECORATOR = /@\s*(?:([$A-Z_a-z][\w$]*)|(?=\())/y;
const DECORATOR_SUFFIX = /\s*(?:(\??\.\s*#?[$A-Z_a-z][\w$]*)|(?:\?\.\s*)?([(<]))/y;
const WHITESPACE = /\s*/y;
const CLASS_HEAD = /(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+([$A-Z_a-z][\w$]*)[^{]*{/y;
const CONSTRUCTOR = /(?:(?:public|protected|private)\s+)?constructor\s*\(/y;
const MEMBER_CONTINUATION =
  /(?:[!%&*+,./:<=>?^|~-]|[^\w#$.](?:static|declare|abstract|accessor|override|readonly|async|get|set|new|as|satisfies|instanceof|in|typeof|void|delete|await|yield))$/;
const EXPRESSION_TYPE_ARGUMENTS_TAIL = /^[(),.[\]]?$/;
const NEXT_PARAMETER = /\s*[$A-Z_a-z][\w$]*\s*\??\s*[:=]/y;
const PARAMETER_DECORATOR = /\s*@([$A-Z_a-z][\w$]*(?:\s*\.\s*[$A-Z_a-z][\w$]*)*)\s*(\()?/y;
const IMPORT_BINDINGS =
  /(?<![\w$.])import\b\s*(type\s+)?(?:([$A-Z_a-z][\w$]*)(?:\s*,\s*|(?=\s+from\b)))?(?:\*\s*as\s+([$A-Z_a-z][\w$]*)|{([^{}]*)})?\s*from\s*(" *"|' *')/g;
const NAMED_BINDING = /^(type\s+)?([$A-Z_a-z][\w$]*|" *"|' *')(?:\s+as\s+([$A-Z_a-z][\w$]*))?$/;
const SHOWN = 10;
const ANALOG_PLUGIN = '@analogjs/vite-plugin-angular';
const CTOR_PARAMETERS_FROM = [2, 9, 0];
const TYPED_DEFAULTS_FROM = [3, 1, 0];

const OPENERS = new Set(['(', '[', '{']);
const CLOSERS = new Set([')', ']', '}']);
const NO_SPANS: readonly Span[] = [];

function spanAt(spans: readonly Span[], index: number): Span | undefined {
  return spans.find((candidate) => candidate.start === index);
}

/** The index of the bracket closing the one at `open`, literals skipped; `-1` when it never closes. */
export function closingIndex(text: string, spans: readonly Span[], open: number): number {
  let depth = 0;

  for (let index = open; index < text.length; index += 1) {
    const span = spanAt(spans, index);

    if (span !== undefined) {
      index = span.end - 1;

      continue;
    }

    const char = text.charAt(index);

    depth += '([{'.includes(char) ? 1 : ')]}'.includes(char) ? -1 : 0;

    if (depth === 0) {
      return index;
    }
  }

  return -1;
}

function* topLevelSeparators(code: string, separator: ',' | '='): Generator<number> {
  let operandStart: number | undefined;

  for (let index = 0; index < code.length; index += 1) {
    const char = code.charAt(index);

    if (OPENERS.has(char)) {
      const end = closingIndex(code, NO_SPANS, index);

      if (end === -1) {
        return;
      }

      index = end;
    } else if (char === '<') {
      const inDefault = operandStart !== undefined && index !== operandStart;
      const end = typeArgumentsEnd(code, index, inDefault);

      if (end !== undefined && (!inDefault || EXPRESSION_TYPE_ARGUMENTS_TAIL.test(code.charAt(tokenAtOrAfter(code, end + 1))))) {
        index = end;
      }
    } else if (char === ',' || (char === '=' && code.charAt(index + 1) !== '>')) {
      operandStart = char === ',' ? undefined : tokenAtOrAfter(code, index + 1);

      if (char === separator) {
        yield index;
      }
    }
  }
}

/** Top-level pieces of a parameter list, split at commas outside brackets and type arguments. */
export function splitParameters(list: string): string[] {
  const pieces: string[] = [];
  let start = 0;

  for (const index of topLevelSeparators(codeOnly(list), ',')) {
    pieces.push(list.slice(start, index));
    start = index + 1;
  }

  pieces.push(list.slice(start));

  return pieces.map((piece) => piece.trim()).filter((piece) => piece !== '');
}

function hasDefaultValue(code: string): boolean {
  return topLevelSeparators(code, '=').next().done === false;
}

function importedNames(text: string): ReadonlyMap<string, string> {
  const names = new Map<string, string>();

  for (const match of codeOnly(text).matchAll(IMPORT_BINDINGS)) {
    const [, typeOnly, defaultName, namespace, named, module] = match;
    const end = match.index + match[0].length;
    const angular = typeOnly === undefined && text.slice(end - String(module).length + 1, end - 1) === '@angular/core';

    for (const name of [defaultName, namespace]) {
      if (name !== undefined) {
        names.set(name, '');
      }
    }

    for (const binding of named?.split(',') ?? []) {
      const parsed = NAMED_BINDING.exec(binding.trim());

      if (parsed !== null) {
        const [, typeOnlyBinding, original, local] = parsed;

        names.set(local ?? String(original), angular && typeOnlyBinding === undefined ? String(original) : '');
      }
    }
  }

  return names;
}

function parameterDecorators(code: string, imports?: ReadonlyMap<string, string>): ReadonlySet<string> {
  const names = new Set<string>();
  const decorator = new RegExp(PARAMETER_DECORATOR);

  for (let match = decorator.exec(code); match !== null; match = decorator.exec(code)) {
    if (match[2] === undefined) {
      continue;
    }

    const end = closingIndex(code, [], decorator.lastIndex - 1);

    if (end === -1) {
      break;
    }

    const name = String(match[1]);

    names.add(imports?.get(name) ?? name);
    decorator.lastIndex = end + 1;
  }

  return names;
}

interface ParameterFacts {
  needsTypeToken: boolean;
  defaultedWithoutToken: boolean;
  optional: boolean;
}

function parameterFacts(parameter: string, imports?: ReadonlyMap<string, string>): ParameterFacts {
  const code = codeOnly(parameter);
  const decorators = parameterDecorators(code, imports);
  const explicitToken = decorators.has('Inject') || decorators.has('Attribute');
  const defaulted = hasDefaultValue(code);

  return {
    needsTypeToken: code.trim() !== '' && !explicitToken && !defaulted,
    defaultedWithoutToken: !explicitToken && defaulted,
    optional: decorators.has('Optional'),
  };
}

/** Explicit DI tokens survive in metadata; a default stops `Function.length`, which Angular reads. */
export function needsTypeToken(parameter: string): boolean {
  return parameterFacts(parameter).needsTypeToken;
}

export function defaultedWithoutToken(parameter: string): boolean {
  return parameterFacts(parameter).defaultedWithoutToken;
}

function tokenAtOrAfter(code: string, index: number): number {
  WHITESPACE.lastIndex = index;
  WHITESPACE.exec(code);

  return WHITESPACE.lastIndex;
}

function typeArgumentsEnd(code: string, start: number, inDefault = false): number | undefined {
  let depth = 1;

  for (let index = start + 1; index < code.length; index += 1) {
    const char = code.charAt(index);

    if (char === '@' || char === ';' || CLOSERS.has(char)) {
      break;
    }

    if (char === ',' && depth === 1 && inDefault) {
      NEXT_PARAMETER.lastIndex = index + 1;

      if (NEXT_PARAMETER.test(code)) {
        break;
      }
    }

    if (OPENERS.has(char)) {
      const end = closingIndex(code, NO_SPANS, index);

      if (end === -1) {
        break;
      }

      index = end;
    } else if (char === '<') {
      depth += 1;
    } else if (char === '>' && code.charAt(index - 1) !== '=') {
      depth -= 1;

      if (depth === 0) {
        return index;
      }
    }
  }

  return undefined;
}

function decoratorAt(code: string, start: number): { end: number; name: string | undefined } | undefined {
  DECORATOR.lastIndex = start;
  const head = DECORATOR.exec(code);

  if (head === null) {
    return undefined;
  }

  let end = DECORATOR.lastIndex;
  const firstToken = tokenAtOrAfter(code, end);
  let name: string | undefined;

  for (;;) {
    DECORATOR_SUFFIX.lastIndex = end;
    const suffix = DECORATOR_SUFFIX.exec(code);

    if (suffix === null) {
      return { end, name };
    }

    const afterSuffix = DECORATOR_SUFFIX.lastIndex;

    if (suffix[1] !== undefined) {
      name = undefined;
      end = afterSuffix;

      continue;
    }

    let open = afterSuffix - 1;

    if (suffix[2] === '<') {
      const typeEnd = typeArgumentsEnd(code, open);

      if (typeEnd === undefined) {
        return undefined;
      }

      open = tokenAtOrAfter(code, typeEnd + 1);

      if (code.charAt(open) !== '(') {
        return undefined;
      }
    }

    name = open === firstToken ? head[1] : undefined;
    end = closingIndex(code, NO_SPANS, open) + 1;

    if (end === 0) {
      return undefined;
    }
  }
}

function* decoratedClassHeads(code: string): Generator<{ bodyOpen: number; name: string; decorators: string[] }> {
  let offset = 0;

  for (let start = code.indexOf('@', offset); start !== -1; start = code.indexOf('@', offset)) {
    const decorators: string[] = [];

    offset = start + 1;

    for (let decorator = decoratorAt(code, start); decorator !== undefined; decorator = decoratorAt(code, offset)) {
      const { name, end } = decorator;

      if (name !== undefined && ANGULAR_DECORATORS.has(name)) {
        decorators.push(name);
      }

      offset = tokenAtOrAfter(code, end);
    }

    CLASS_HEAD.lastIndex = offset;
    const head = decorators.length === 0 ? null : CLASS_HEAD.exec(code);

    if (head !== null) {
      offset = CLASS_HEAD.lastIndex;
      yield { bodyOpen: offset - 1, name: String(head[1]), decorators };
    }
  }
}

function startsClassMember(text: string, code: string, index: number, previous: number, typeEnd: number | undefined): boolean {
  return (
    /[;{}]/.test(code.charAt(previous)) ||
    (/[\n\r\u2028\u2029]/.test(text.slice(previous + 1, index)) &&
      (previous === typeEnd || !MEMBER_CONTINUATION.test(code.slice(0, previous + 1))))
  );
}

/** The parameter list of the constructor declared directly in the body `[open, close]`, if any. */
function constructorParameters(text: string, code: string, open: number, close: number): string | undefined {
  let previous = open;
  let typeEnd: number | undefined;

  for (let index = tokenAtOrAfter(code, open + 1); index < close; index = tokenAtOrAfter(code, previous + 1)) {
    CONSTRUCTOR.lastIndex = index;
    const match = CONSTRUCTOR.exec(code);

    if (match !== null && startsClassMember(text, code, index, previous, typeEnd)) {
      const paren = CONSTRUCTOR.lastIndex - 1;

      return text.slice(paren + 1, closingIndex(code, NO_SPANS, paren));
    }

    const char = code.charAt(index);

    if (char === '<' && (typeEnd === undefined || index > typeEnd)) {
      typeEnd = typeArgumentsEnd(code, index);
    } else if (char === '=') {
      typeEnd = undefined;
    }

    previous = OPENERS.has(char) ? closingIndex(code, NO_SPANS, index) : index;
  }

  return undefined;
}

function breaksBeforeCtorParameters(parameter: string, decorator: string, imports: ReadonlyMap<string, string>): boolean {
  const facts = parameterFacts(parameter, imports);

  return decorator === 'Component' ? facts.defaultedWithoutToken : facts.needsTypeToken || (facts.optional && facts.defaultedWithoutToken);
}

function breaksWithCtorParameters(parameter: string, _decorator: string, imports: ReadonlyMap<string, string>): boolean {
  return parameterFacts(parameter, imports).defaultedWithoutToken;
}

export function constructorInjectedClasses(
  text: string,
  breaks: (parameter: string, decorator: string, imports: ReadonlyMap<string, string>) => boolean = breaksBeforeCtorParameters,
): string[] {
  if (!/\b(?:Injectable|Service|Component)\b/.test(text)) {
    return [];
  }

  const code = codeOnly(text);
  const found: string[] = [];
  let imports: ReadonlyMap<string, string> | undefined;

  for (const { bodyOpen, name, decorators } of decoratedClassHeads(code)) {
    const parameters = constructorParameters(text, code, bodyOpen, closingIndex(code, [], bodyOpen));

    if (parameters === undefined) {
      continue;
    }

    const names = (imports ??= importedNames(text));

    if (splitParameters(parameters).some((parameter) => decorators.some((decorator) => breaks(parameter, decorator, names)))) {
      found.push(name);
    }
  }

  return found;
}

/** Runner configs that turn `fastCompile` on without leaving JIT mode. */
export function fastCompileConfigs(graph: SourceGraph): string[] {
  const keys = runnerConfigKeys(graph);
  const aot = new Set(keys.filter((key) => isKey(key, 'jit') && /^false\b/.test(key.value)).map((key) => key.file));
  const on = keys.filter((key) => isKey(key, 'fastCompile') && /^true\b/.test(key.value) && !aot.has(key.file));

  return [...new Set(on.map((key) => key.file))];
}

export function checkAnalogFastCompile(graph: SourceGraph, profile?: Profile): Finding[] {
  return inOnePass(graph, [analogFastCompilePass(graph, profile)]);
}

export function analogFastCompilePass(graph: SourceGraph, profile?: Profile): TextPass | undefined {
  const configs = fastCompileConfigs(graph);

  if (configs.length === 0) {
    return undefined;
  }

  const analog = profile === undefined ? undefined : installedVersionOf(profile.cwd, ANALOG_PLUGIN);
  const version = parseVersion(analog ?? '');
  const legacy = analog === undefined || (version !== undefined && compareVersions(version, CTOR_PARAMETERS_FROM) < 0);
  const typedDefaults = version !== undefined && compareVersions(version, TYPED_DEFAULTS_FROM) >= 0;
  const classes: string[] = [];

  return {
    visit: (file, text): void => {
      if (!isRunnerConfig(file)) {
        classes.push(
          ...constructorInjectedClasses(text, legacy ? breaksBeforeCtorParameters : breaksWithCtorParameters).map(
            (name) => `${file}: ${name}`,
          ),
        );
      }
    },
    finish: (): Finding[] =>
      legacy ? fastCompileFindings(configs, classes) : defaultedFindings(configs, classes, String(analog), typedDefaults),
  };
}

const INJECT_FIELDS =
  'move those dependencies to `inject()` field initializers (`ng generate @angular/core:inject` migrates a project), or name each token with `@Inject(TaxService)` on the parameter';

function fastCompileFindings(configs: readonly string[], classes: readonly string[]): Finding[] {
  return findings(
    configs,
    classes,
    'constructor parameters that can fail with NG0202: before 2.9.0, type-only or defaulted `@Optional()` parameters on `@Injectable`; defaulted parameters on `@Component` are also affected (analogjs/analog#2821).',
    `Upgrade \`${ANALOG_PLUGIN}\` to 2.9.0 or newer for type-only \`@Injectable\` parameters. That does not fix defaulted parameters. For any affected parameter, ${INJECT_FIELDS}; or turn \`fastCompile\` off.`,
  );
}

function defaultedFindings(configs: readonly string[], classes: readonly string[], analog: string, typedDefaults: boolean): Finding[] {
  if (typedDefaults) {
    return findings(
      configs,
      classes,
      `a constructor parameter with a default value and no explicit DI token. ${ANALOG_PLUGIN} ${analog} is installed. ` +
        'With Angular 22.2.0, Analog 3.1.0 preserves runtime class tokens for typed defaults in components and `@Optional()` service parameters. ' +
        'Inferred defaults such as `dep = inject(Dependency)` still lack a token and can cause NG0202 in both. ' +
        'This scan cannot tell whether an annotation supplies a runtime DI token.',
      `If the parameter causes NG0202, ${INJECT_FIELDS}; or turn \`fastCompile\` off (analogjs/analog#2821).`,
    );
  }

  return findings(
    configs,
    classes,
    `a constructor parameter with a default value: ${ANALOG_PLUGIN} ${analog} emits \`ctorParameters\` without a token for defaulted parameters on \`@Injectable\` and \`@Component\`, including \`= inject(X)\`. Angular can throw NG0202 when it creates the class.`,
    `To fix, ${INJECT_FIELDS}; or turn \`fastCompile\` off until the plugin gives a defaulted parameter its token (analogjs/analog#2821).`,
  );
}

function findings(configs: readonly string[], classes: readonly string[], reason: string, fix: string): Finding[] {
  if (classes.length === 0) {
    return [];
  }

  const details = classes.length > SHOWN ? [...classes.slice(0, SHOWN), `… and ${classes.length - SHOWN} more`] : classes;
  const counted = classes.length === 1 ? '1 class takes' : `${classes.length} classes take`;

  return configs.map((file) => ({
    check: 'analog-fast-compile-ctor-injection',
    severity: 'warning',
    file,
    message: `Analog \`fastCompile\` is on in JIT mode, the default under Vitest, and ${counted} ${reason}`,
    details,
    fix,
  }));
}
