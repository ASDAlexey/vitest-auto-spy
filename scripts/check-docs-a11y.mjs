#!/usr/bin/env node

/**
 * Run axe over one built page per template and locale, and fail on any violation.
 *
 * The pages are the static HTML VitePress writes, read in jsdom without running the site's scripts,
 * so this is what a reader gets before hydration and what a crawler or a screen reader on a slow
 * connection sees. jsdom has no layout, so `color-contrast` is off: contrast needs a real browser.
 * A clean run is a regression guard after a theme update, not a WCAG conformance claim.
 *
 * Usage:
 *   node scripts/check-docs-a11y.mjs [dist-dir]
 */
import axe from 'axe-core';
import { JSDOM, VirtualConsole } from 'jsdom';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.resolve(process.argv[2] ?? path.join(ROOT, 'docs-site', '.vitepress', 'dist'));

const PAGES = ['index.html', 'core/introduction.html', '404.html', 'ru/index.html', 'ru/core/introduction.html'];

// Default-theme markup the site does not own. A collapsible sidebar group is a role="button" row
// holding a caret button (VitePress 2.0 makes it one <button>); the doc footer sits outside <main>.
const KNOWN = [
  { rule: 'nested-interactive', within: '.VPSidebarItem' },
  { rule: 'landmark-no-duplicate-contentinfo', within: '.VPDocFooter' },
  { rule: 'landmark-unique', within: '.VPDocFooter' },
];

if (!fs.existsSync(DIST)) {
  console.error(`No build to check at ${DIST} — run \`bun run build\` in docs-site/ first.`);
  process.exit(1);
}

async function audit(page) {
  const file = path.join(DIST, page);
  if (!fs.existsSync(file)) return [{ page, rule: 'missing-page', help: `${page} is not in the build`, targets: [] }];

  const { window } = new JSDOM(fs.readFileSync(file, 'utf-8'), {
    url: `https://asdalexey.github.io/vitest-auto-spy/${page}`,
    runScripts: 'outside-only',
    pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
  });

  try {
    window.eval(axe.source);
    const { violations } = await window.axe.run(window.document, {
      rules: { 'color-contrast': { enabled: false } },
      resultTypes: ['violations'],
    });

    return violations.flatMap(({ id, impact, help, nodes }) => {
      const known = KNOWN.filter((entry) => entry.rule === id);
      const left = nodes.filter(
        (node) => !known.some((entry) => window.document.querySelector(node.target.join(' '))?.closest(entry.within)),
      );
      return left.length ? [{ page, rule: id, impact, help, targets: left.map((node) => node.target.join(' ')) }] : [];
    });
  } finally {
    window.close();
  }
}

const found = (await Promise.all(PAGES.map(audit))).flat();

if (found.length > 0) {
  console.error(`Accessibility violations in the built docs (${DIST}):\n`);
  for (const { page, rule, impact, help, targets } of found) {
    console.error(`  ${page} — ${rule}${impact ? ` (${impact})` : ''}: ${help}`);
    for (const target of targets.slice(0, 5)) console.error(`      ${target}`);
    if (targets.length > 5) console.error(`      … and ${targets.length - 5} more`);
  }
  process.exit(1);
}

console.log(`axe: no violations on ${PAGES.length} pages (color-contrast is not checked in jsdom).`);
