#!/usr/bin/env node
// Holds every sentence that states how many ESLint rules the plugin ships, or how the recommended
// preset splits them, to the registry in src/lib/eslint/rules.ts and the preset in src/eslint-plugin.ts.
//
// Why this exists: the counts are prose the gate never read, so each new rule left a different
// surface behind — the landing page said 61 while README said 45 error / 13 warn and the plugin
// page 46. Plain node cannot import the TypeScript source, so the two object literals are read as
// text; the plugin spec already holds them to each other.
//
// A pattern that no longer matches fails too: reworded prose has to be pointed at again here.
//
// Usage:
//   node scripts/check-rule-counts.mjs   # exit 1 when a stated count differs from the source
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { argv, exit, stderr, stdout } from 'node:process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const read = (path) => readFileSync(join(ROOT, path), 'utf8');

if (argv.length > 2) {
  stderr.write(`check-rule-counts: unknown option ${argv.slice(2).join(', ')}\n`);
  exit(2);
}

function objectEntries(path, declaration) {
  const source = read(path);
  const start = source.indexOf(declaration);

  if (start === -1) {
    stderr.write(`check-rule-counts: ${path} no longer declares \`${declaration}\`\n`);
    exit(2);
  }

  const body = source.slice(start, source.indexOf('\n};', start));
  const entry = /^ {2}(?:'([a-z-]+)'|\[`\$\{PLUGIN_NAME\}\/([a-z-]+)`\]): *'?([a-zA-Z]+)'?,/gm;

  return [...body.matchAll(entry)].map((match) => ({ name: match[1] ?? match[2], value: match[3] }));
}

const coreRules = objectEntries('src/lib/eslint/rules.ts', 'export const rules:');
const jasmineRules = objectEntries('src/lib/eslint/jasmine-rules.ts', 'export const jasmineRules:');
const recommended = objectEntries('src/eslint-plugin.ts', 'const recommendedRules:');
const warnRules = recommended.filter(({ value }) => value === 'warn').map(({ name }) => name);

const counts = {
  total: coreRules.length + jasmineRules.length,
  core: coreRules.length,
  error: recommended.filter(({ value }) => value === 'error').length,
  warn: warnRules.length,
};

const EN_UNITS =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(
    ' ',
  );
const EN_TENS = ' ten twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
const RU = Object.fromEntries(
  [
    ['один одно одна', 1],
    ['два две', 2],
    ['три', 3],
    ['четыре', 4],
    ['пять', 5],
    ['шесть', 6],
    ['семь', 7],
    ['восемь', 8],
    ['девять', 9],
    ['десять', 10],
    ['одиннадцать', 11],
    ['двенадцать', 12],
    ['тринадцать', 13],
    ['четырнадцать', 14],
    ['пятнадцать', 15],
    ['шестнадцать', 16],
    ['семнадцать', 17],
    ['восемнадцать', 18],
    ['девятнадцать', 19],
    ['двадцать', 20],
    ['тридцать', 30],
    ['сорок', 40],
    ['пятьдесят', 50],
    ['шестьдесят', 60],
    ['семьдесят', 70],
    ['восемьдесят', 80],
    ['девяносто', 90],
  ].flatMap(([words, value]) => words.split(' ').map((word) => [word, value])),
);

function toNumber(text) {
  const parts = text
    .trim()
    .toLowerCase()
    .split(/[-\s]+/);

  return parts.reduce((sum, part) => {
    if (/^\d+$/.test(part)) {
      return sum + Number(part);
    }

    const value = RU[part] ?? (EN_UNITS.includes(part) ? EN_UNITS.indexOf(part) : EN_TENS.indexOf(part) * 10);

    return value > 0 || part === 'zero' ? sum + value : Number.NaN;
  }, 0);
}

// A count: digits, or one or two number words joined by a hyphen or a space.
const NUMBER = '(\\d+|[A-Za-zА-Яа-яЁё]+(?:[- ][A-Za-zА-Яа-яЁё]+)?)';
const claim = (pattern, ...expected) => ({ pattern: new RegExp(pattern.replaceAll('@N', NUMBER), 'g'), expected });

function namedBetween(text, start, end) {
  const from = text.search(start);

  if (from === -1) {
    return [];
  }

  const to = text.indexOf(end, from);

  return [...text.slice(from, to === -1 ? undefined : to).matchAll(/`([a-z]+(?:-[a-z]+)+)`/g)].map((match) => match[1]);
}

function typedCount(text, pattern) {
  const match = text.match(new RegExp(pattern.replaceAll('@N', NUMBER)));

  return match ? toNumber(match[1]) : Number.NaN;
}

const SURFACES = {
  'README.md': () => [
    claim('has @N lint rules', 'total'),
    claim('In `recommended`, @N rules are `error` and @N are `warn`', 'error', 'warn'),
  ],
  'docs-site/index.md': () => [claim('<dt>Lint rules</dt><dd>@N</dd>', 'total')],
  'docs-site/ru/index.md': () => [claim('<dt>Правила линтера</dt><dd>@N</dd>', 'total')],
  'docs-site/utilities/eslint-plugin.md': (text) => [
    claim('all @N rules: @N at `error`, @N at `warn`', 'total', 'error', 'warn'),
    claim('all @N rules at `error`', 'total'),
    claim('The recommended preset treats @N rules as errors', 'error'),
    claim('@N rules are `warn`\\.', 'warn'),
    claim('the @N core rules work', 'core'),
    claim('all @N rules; set', 'total'),
    claim('All @N rules apply', 'total'),
    claim('The @N `warn` rules are already warnings', 'warn'),
    claim('The @N `warn` rules are graded', 'warn'),
    claim('of the @N rules rewrite', 'total'),
    claim('@N rules read only the file itself', counts.total - typedCount(text, '@N rules read TypeScript types')),
  ],
  'docs-site/ru/utilities/eslint-plugin.md': (text) => [
    claim('все @N правил[оа]?: @N на `error`, @N на `warn`', 'total', 'error', 'warn'),
    claim('все @N правил[оа]? на `error`', 'total'),
    claim('В рекомендуемой конфигурации @N правил', 'error'),
    claim('@N правил[оа]? стоят на `warn`', 'warn'),
    claim('работают @N основных правил', 'core'),
    claim('все @N правил[оа]?; поставьте', 'total'),
    claim('Действует @N правил', 'total'),
    claim('@N правил[оа]? на `warn` и так', 'warn'),
    claim('@N правил[оа]? на `warn` выбраны', 'warn'),
    claim('из @N правил[оа]? переписывают', 'total'),
    claim('@N правил[оа]? читают только сам файл', counts.total - typedCount(text, '@N правил[оа]? читают типы TypeScript')),
  ],
  'docs-site/utilities/eslint-rules.md': () => [claim('## The @N rules', 'total')],
  'docs-site/ru/utilities/eslint-rules.md': () => [claim('## @N правил[оа]? \\{', 'total')],
  'docs-site/comparison.md': () => [claim('\\[@N ESLint rules\\]', 'total')],
  'docs-site/ru/comparison.md': () => [claim('\\[@N правил[оа]? ESLint\\]', 'total')],
  'agent-docs/eslint.md': (text) => [
    claim('@N rules, \\*\\*every one an `error` except', 'total'),
    claim('The @N `warn`s do not rank', 'warn'),
    claim('@N are syntactic;', counts.total - namedBetween(text, /are syntactic;/, 'read types').length),
  ],
  'skills/vitest-auto-spy/SKILL.md': () => [claim('The @N rules in', 'total')],
};

const WARN_LISTS = [
  ['docs-site/utilities/eslint-plugin.md', /rules are `warn`\./, '\n\nA rule'],
  ['docs-site/ru/utilities/eslint-plugin.md', /правил[оа]? стоят на `warn`/, '\n\nПравило,'],
  ['agent-docs/eslint.md', /every one an `error` except/, '**;'],
];

const problems = [];

for (const [path, claims] of Object.entries(SURFACES)) {
  const text = read(path);

  for (const { pattern, expected } of claims(text)) {
    const matches = [...text.matchAll(pattern)];

    if (matches.length === 0) {
      problems.push(`${path}: no sentence matches /${pattern.source}/; the prose moved, so point this check at it again`);
    }

    for (const match of matches) {
      const line = text.slice(0, match.index).split('\n').length;

      expected.forEach((key, index) => {
        const want = typeof key === 'number' ? key : counts[key];

        if (toNumber(match[index + 1]) !== want) {
          problems.push(`${path}:${line}: states "${match[index + 1]}", the source gives ${want}`);
        }
      });
    }
  }
}

for (const [path, start, end] of WARN_LISTS) {
  const listed = namedBetween(read(path), start, end);
  const missing = warnRules.filter((name) => !listed.includes(name));
  const extra = listed.filter((name) => !warnRules.includes(name));

  if (missing.length > 0) {
    problems.push(`${path}: the warn list leaves out ${missing.join(', ')}`);
  }

  if (extra.length > 0) {
    problems.push(`${path}: the warn list names ${extra.join(', ')}, which configs.recommended does not set to warn`);
  }
}

if (problems.length > 0) {
  stderr.write(`${problems.map((problem) => `check-rule-counts: ${problem}`).join('\n')}\n`);
  exit(1);
}

stdout.write(
  `check-rule-counts: ${counts.total} rules (${counts.core} core, ${jasmineRules.length} jasmine), recommended ${counts.error} error / ${counts.warn} warn\n`,
);
