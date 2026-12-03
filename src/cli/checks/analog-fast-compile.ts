// Analog's JIT fastCompile emits no `ctorParameters` for `@Injectable` before 2.9.0 (analogjs/analog#2616), and from
// 2.9.0 emits `{ type: undefined }` for a parameter with a default value (#2821): either way NG0202 at inject time.
import type { Profile } from '../profile';
import type { Finding } from '../report';
import { type SourceGraph, type TextPass, inOnePass } from './graph';
import { type Span, isInsideLiteral, literalSpans } from './literals';
import { installedVersionOf, isBelow, isKey, isRunnerConfig, runnerConfigKeys } from './vitest-5-facts';

const DECORATOR = /@(?:Injectable|Service)\s*\(/g;
const CLASS_HEAD = /^\s*(?:export\s+)?(?:default\s+)?(?:abstract\s+)?class\s+([$A-Z_a-z][\w$]*)[^{]*{/;
const CONSTRUCTOR = /constructor\s*\(/y;
const SHOWN = 10;
const ANALOG_PLUGIN = '@analogjs/vite-plugin-angular';
const CTOR_PARAMETERS_FROM = [2, 9, 0];

const OPENERS = new Set(['(', '[', '{', '<']);
const CLOSERS = new Set([')', ']', '}', '>']);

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

/** Top-level pieces of a parameter list, split at commas outside brackets and type arguments. */
export function splitParameters(list: string): string[] {
  const pieces: string[] = [];
  let depth = 0;
  let start = 0;

  for (let index = 0; index < list.length; index += 1) {
    const char = list.charAt(index);

    if (OPENERS.has(char)) {
      depth += 1;
    } else if (CLOSERS.has(char) && list.charAt(index - 1) !== '=') {
      depth -= 1;
    } else if (char === ',' && depth === 0) {
      pieces.push(list.slice(start, index));
      start = index + 1;
    }
  }

  pieces.push(list.slice(start));

  return pieces.map((piece) => piece.trim()).filter((piece) => piece !== '');
}

/** `@Inject(X)` survives as parameter metadata; a default stops `Function.length`, which Angular reads. */
export function needsTypeToken(parameter: string): boolean {
  let depth = 0;

  if (/@Inject\s*\(/.test(parameter)) {
    return false;
  }

  for (let index = 0; index < parameter.length; index += 1) {
    const char = parameter.charAt(index);

    if (OPENERS.has(char)) {
      depth += 1;
    } else if (CLOSERS.has(char) && parameter.charAt(index - 1) !== '=') {
      depth -= 1;
    } else if (char === '=' && depth === 0 && parameter.charAt(index + 1) !== '>') {
      return false;
    }
  }

  return true;
}

export function defaultedWithoutToken(parameter: string): boolean {
  return !/@Inject\s*\(/.test(parameter) && !needsTypeToken(parameter);
}

/** The parameter list of the constructor declared directly in the body `[open, close]`, if any. */
function constructorParameters(text: string, spans: readonly Span[], open: number, close: number): string | undefined {
  let depth = 0;

  for (let index = open; index < close; index += 1) {
    const span = spanAt(spans, index);

    if (span !== undefined) {
      index = span.end - 1;

      continue;
    }

    const char = text.charAt(index);

    depth += char === '{' ? 1 : char === '}' ? -1 : 0;

    CONSTRUCTOR.lastIndex = index + 1;

    const match = depth === 1 && /[\s;{}]/.test(char) ? CONSTRUCTOR.exec(text) : null;

    if (match !== null) {
      const paren = index + match[0].length;

      return text.slice(paren + 1, closingIndex(text, spans, paren));
    }
  }

  return undefined;
}

/** `@Injectable` classes in `text` whose constructor takes a parameter the plugin leaves without a token. */
export function constructorInjectedClasses(text: string, breaks: (parameter: string) => boolean = needsTypeToken): string[] {
  if (!/@(?:Injectable|Service)\b/.test(text)) {
    return [];
  }

  const spans = literalSpans(text);
  const found: string[] = [];

  for (const match of text.matchAll(DECORATOR)) {
    const argsEnd = closingIndex(text, spans, match.index + match[0].length - 1);
    const head = argsEnd === -1 || isInsideLiteral(spans, match.index) ? null : CLASS_HEAD.exec(text.slice(argsEnd + 1));

    if (head === null) {
      continue;
    }

    const bodyOpen = argsEnd + head[0].length;
    const parameters = constructorParameters(text, spans, bodyOpen, closingIndex(text, spans, bodyOpen));

    if (parameters !== undefined && splitParameters(parameters).some(breaks)) {
      found.push(String(head[1]));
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
  const typed = analog === undefined || isBelow(analog, CTOR_PARAMETERS_FROM);
  const classes: string[] = [];

  return {
    visit: (file, text): void => {
      if (!isRunnerConfig(file)) {
        classes.push(...constructorInjectedClasses(text, typed ? needsTypeToken : defaultedWithoutToken).map((name) => `${file}: ${name}`));
      }
    },
    finish: (): Finding[] => (typed ? fastCompileFindings(configs, classes) : defaultedFindings(configs, classes, String(analog))),
  };
}

const NG0202 =
  '`TestBed.inject`, `Injector.create` and `createWithAutoSpies` throw NG0202 ("dependency at index N of the parameter list is invalid") for each of them';
const INJECT_FIELDS =
  'move those dependencies to `inject()` field initializers (`ng generate @angular/core:inject` migrates a project), or name each token with `@Inject(TaxService)` on the parameter';

function fastCompileFindings(configs: readonly string[], classes: readonly string[]): Finding[] {
  return findings(
    configs,
    classes,
    `constructor parameters known only by their type: before 2.9.0 the plugin emits no \`ctorParameters\` for \`@Injectable\`, so ${NG0202}.`,
    `Upgrade \`${ANALOG_PLUGIN}\` to 2.9.0 or newer, which emits \`ctorParameters\` for \`@Injectable\` (a parameter with a default value then needs \`@Inject(X)\`); or ${INJECT_FIELDS}; or turn \`fastCompile\` off. Components, directives and pipes are not affected.`,
  );
}

function defaultedFindings(configs: readonly string[], classes: readonly string[], analog: string): Finding[] {
  return findings(
    configs,
    classes,
    `a constructor parameter with a default value: ${ANALOG_PLUGIN} ${analog} emits \`ctorParameters\` for \`@Injectable\` with no token for such a parameter, a default of \`inject(X)\` included, so ${NG0202}.`,
    `To fix, ${INJECT_FIELDS}; or turn \`fastCompile\` off until the plugin gives a defaulted parameter its token (analogjs/analog#2821).`,
  );
}

function findings(configs: readonly string[], classes: readonly string[], reason: string, fix: string): Finding[] {
  if (classes.length === 0) {
    return [];
  }

  const details = classes.length > SHOWN ? [...classes.slice(0, SHOWN), `… and ${classes.length - SHOWN} more`] : classes;
  const counted = classes.length === 1 ? '1 `@Injectable` class takes' : `${classes.length} \`@Injectable\` classes take`;

  return configs.map((file) => ({
    check: 'analog-fast-compile-ctor-injection',
    severity: 'warning',
    file,
    message: `Analog \`fastCompile\` is on in JIT mode, the default under Vitest, and ${counted} ${reason}`,
    details,
    fix,
  }));
}
