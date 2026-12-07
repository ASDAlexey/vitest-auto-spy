import { cpuUsage } from 'node:process';
import { expect, it } from 'vitest';

import { parseJsonc } from '../lib/jsonc';

function documentOf(size: number): string {
  const entries = Array.from({ length: size }, (_, index) => `"k${String(index).padStart(5, '0')}": "v, ]", // note\n`);

  return ['{\n', ...entries, '}'].join('');
}

function measure(text: string): number {
  const start = cpuUsage();

  parseJsonc(text);

  const { user, system } = cpuUsage(start);

  return user + system;
}

it('does not take quadratic time to parse a comment-heavy JSONC document', () => {
  const small = documentOf(10_000);
  const large = documentOf(80_000);
  const ratios: number[] = [];

  for (let index = 0; index < 12; index += 1) {
    const reversed = index % 2 === 1;
    const first = measure(reversed ? large : small);
    const second = measure(reversed ? small : large);

    if (index >= 3) {
      ratios.push(reversed ? first / second : second / first);
    }
  }

  expect(ratios.sort((a, b) => a - b)[4], `CPU time ratios: ${ratios.join(', ')}`).toBeLessThan(24);
});
