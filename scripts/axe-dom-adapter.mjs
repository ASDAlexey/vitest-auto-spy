import { readFileSync } from 'node:fs';

import axe from 'axe-core';
import { JSDOM, VirtualConsole } from 'jsdom';

const { pages, scopes } = JSON.parse(process.argv[2]);
const found = await Promise.all(
  pages.map(async ({ name, file }) => {
    const { window } = new JSDOM(readFileSync(file, 'utf8'), {
      url: `https://asdalexey.github.io/vitest-auto-spy/${name}`,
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

      return violations.map(({ id, impact, help, nodes }) => ({
        page: name,
        rule: id,
        impact,
        help,
        nodes: nodes.map((node) => {
          const target = node.target.join(' ');
          const scope = scopes[id];
          const within = scope && window.document.querySelector(target)?.closest(scope) ? [scope] : [];

          return { target, within };
        }),
      }));
    } finally {
      window.close();
    }
  }),
);

process.stdout.write(JSON.stringify(found.flat()));
