import { chmodSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { writeFileAtomic } from './atomic-write';
import { createTempRepo, linkInRepo, removeTempRepos } from './temp-repo';

afterEach(removeTempRepos);

describe('writeFileAtomic', () => {
  it('creates the parent directories and leaves no temporary file behind', () => {
    const root = createTempRepo({});

    writeFileAtomic(join(root, 'a/b/c.ts'), 'one');

    expect(readFileSync(join(root, 'a/b/c.ts'), 'utf8')).toBe('one');
    expect(readdirSync(join(root, 'a/b'))).toEqual(['c.ts']);
  });

  it('replaces an existing file and leaves no temporary file behind', () => {
    const root = createTempRepo({ 'run.sh': 'old' });
    const path = join(root, 'run.sh');

    writeFileAtomic(path, 'new');

    expect(readFileSync(path, 'utf8')).toBe('new');
    expect(readdirSync(root)).toEqual(['run.sh']);
  });

  it.skipIf(process.platform === 'win32')('keeps the mode of an existing file', () => {
    const root = createTempRepo({ 'run.sh': 'old' });
    const path = join(root, 'run.sh');

    chmodSync(path, 0o755);
    writeFileAtomic(path, 'new');

    expect(statSync(path).mode & 0o777).toBe(0o755);
  });

  it('refuses a read-only file and leaves it as it was', () => {
    const root = createTempRepo({ 'locked.ts': 'old' });
    const path = join(root, 'locked.ts');

    chmodSync(path, 0o444);

    try {
      expect(() => writeFileAtomic(path, 'new')).toThrow(
        expect.objectContaining({ code: 'EACCES', message: expect.stringContaining('read-only') }),
      );
      expect(readFileSync(path, 'utf8')).toBe('old');
      expect(readdirSync(root)).toEqual(['locked.ts']);
    } finally {
      chmodSync(path, 0o644);
    }
  });

  it('writes through a symlink rather than replacing it', () => {
    const root = createTempRepo({ 'real.ts': 'old' });

    linkInRepo(root, 'link.ts', 'real.ts');
    writeFileAtomic(join(root, 'link.ts'), 'new');

    expect(readFileSync(join(root, 'real.ts'), 'utf8')).toBe('new');
  });

  it('replaces a file at the filesystem name limit', () => {
    const name = 'a'.repeat(255);
    const root = createTempRepo({ [name]: 'old' });
    const path = join(root, name);

    writeFileAtomic(path, 'new');

    expect(readFileSync(path, 'utf8')).toBe('new');
    expect(readdirSync(root)).toEqual([name]);
  });

  it('preserves the rename error when the destination name is too long', () => {
    const root = createTempRepo({});

    expect(() => writeFileAtomic(join(root, 'a'.repeat(256)), 'new')).toThrow(expect.objectContaining({ syscall: 'rename' }));
    expect(readdirSync(root)).toEqual([]);
  });

  it('removes the temporary file and rethrows when the rename fails', () => {
    const root = createTempRepo({ 'dir/inner.ts': 'x' });

    expect(() => writeFileAtomic(join(root, 'dir'), 'text')).toThrow();
    expect(readdirSync(root)).toEqual(['dir']);
  });
});
