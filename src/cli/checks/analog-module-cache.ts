/**
 * `fsModuleCache` under the Analog Vite plugin before 2.9.0, in a suite with inline component `styles`:
 * the cold run passes and writes the cache, and every warm run after it fails to load the virtual
 * module the plugin compiles those styles into, in JIT mode — the mode the plugin runs tests in unless
 * told otherwise. `@angular/build:unit-test` bundles before Vitest sees a file, so it has no such module.
 */
import type { Profile } from '../profile';
import type { Finding } from '../report';
import { type SourceGraph, type TextPass, extractSpecifiers, inOnePass } from './graph';
import { configKeys, declaredVitestMajor, installedVersionOf, isBelow, isKey, isRunnerConfig, textsOf } from './vitest-5-facts';
import { type CacheSetting, moduleCacheSetting } from './vitest-5-upgrade';

const ANALOG_PACKAGES = new Set(['@analogjs/vite-plugin-angular', '@analogjs/vitest-angular']);
const ANALOG_PLUGIN = '@analogjs/vite-plugin-angular';

/** analogjs/analog#2613: measured broken on 2.8.1, fixed on 2.9.0, 2.9.8 and 3.0.1. */
export const ANALOG_CACHE_FIXED_IN = [2, 9, 0];

const COMPONENT = /@Component\s*\(/;
/** `styles:` inside the decorator, before the class it decorates. */
const STYLES_BEFORE_CLASS = /^(?:(?!\bclass\s)[^])*?\bstyles\s*:/;

function hasInlineStyles(text: string): boolean {
  return text
    .split(COMPONENT)
    .slice(1)
    .some((decorator) => STYLES_BEFORE_CLASS.test(decorator));
}

function analogConfig(graph: SourceGraph): string | undefined {
  return textsOf(graph, isRunnerConfig).find(
    ({ file, text }) =>
      extractSpecifiers(text).some((specifier) => ANALOG_PACKAGES.has(specifier)) &&
      !configKeys(file, text).some((key) => isKey(key, 'jit') && /^false\b/.test(key.value)),
  )?.file;
}

export function checkAnalogModuleCache(profile: Profile, graph: SourceGraph): Finding[] {
  return inOnePass(graph, [analogModuleCachePass(profile, graph)]);
}

export function analogModuleCachePass(profile: Profile, graph: SourceGraph): TextPass | undefined {
  const major = declaredVitestMajor(profile);
  const analog = installedVersionOf(profile.cwd, ANALOG_PLUGIN);
  const config = analogConfig(graph);

  if (major === undefined || major < 4 || config === undefined || !isBelow(analog, ANALOG_CACHE_FIXED_IN)) {
    return undefined;
  }

  const setting = moduleCacheSetting(profile, graph, major);

  if (setting === undefined) {
    return undefined;
  }

  let styled: string | undefined;

  return {
    visit: (file, text): void => {
      if (styled === undefined && hasInlineStyles(text)) {
        styled = file;
      }
    },
    finish: (): Finding[] => (styled === undefined ? [] : [inlineStylesFinding(setting, config, analog, styled)]),
  };
}

function inlineStylesFinding(setting: CacheSetting, config: string, analog: string | undefined, styled: string): Finding {
  return {
    check: 'analog-module-cache-inline-styles',
    severity: 'warning',
    file: setting.file,
    message: `\`fsModuleCache\` is on for a suite that ${config} runs through ${ANALOG_PLUGIN} ${String(analog)} in JIT mode, and ${styled} declares inline component \`styles\`: the first run passes and fills the cache, and every run after it fails the specs that reach such a component with \`Cannot find module '/@id/__x00__virtual:angular:jit:style:inline;<hash>'\`. Analog 2.9.0 fixed it.`,
    fix: `Upgrade \`@analogjs/vite-plugin-angular\` and \`@analogjs/vitest-angular\` to 2.9.0 or newer, or turn \`fsModuleCache\` off in ${setting.file} until then. \`@angular/build:unit-test\` has no such break: it bundles the code before Vitest sees it.`,
  };
}
