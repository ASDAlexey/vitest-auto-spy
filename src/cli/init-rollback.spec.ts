import { symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import * as fsScan from './fs-scan';
import { type InitOptions, runInit } from './init';
import { readProfile } from './profile';
import { createTempRepo, removeTempRepos } from './temp-repo';

// Reset the import graph so the mock works with isolate: false without leaking to the next spec.
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

const hooks = vi.hoisted(() => ({
  beforeWrite: new Map<string, () => void>(),
  beforeRemove: new Map<string, () => void>(),
  afterWrite: new Map<string, () => void>(),
}));

vi.mock('./fs-scan', async (importOriginal) => {
  const original = await importOriginal<typeof fsScan>();
  const trigger = (pending: Map<string, () => void>, path: string): void => {
    const hook = pending.get(path);
    pending.delete(path);
    hook?.();
  };

  return {
    ...original,
    writeTextFile: (path: string, content: string): void => {
      trigger(hooks.beforeWrite, path);
      original.writeTextFile(path, content);
      trigger(hooks.afterWrite, path);
    },
    removeFile: (path: string): void => {
      trigger(hooks.beforeRemove, path);
      original.removeFile(path);
    },
  };
});

afterEach(() => {
  hooks.beforeWrite.clear();
  hooks.beforeRemove.clear();
  hooks.afterWrite.clear();
  removeTempRepos();
});

const RULE = '.cursor/rules/vitest-auto-spy.mdc';
const SKILL = '.claude/skills/vitest-auto-spy/SKILL.md';

const init = (root: string, options: Partial<InitOptions> = {}): ReturnType<typeof runInit> =>
  runInit(readProfile(root), '1.2.3', { check: false, dryRun: false, uninstall: false, ...options });

const rolledBack = (path: string, failed: string) => ({ path, status: 'skipped', note: `rolled back — ${failed} could not be written` });

describe('runInit rollback', () => {
  it('restores updated files and removes new files and directories when a later write fails', () => {
    const root = createTempRepo({ 'package.json': '{}', 'CLAUDE.md': 'mine\n', '.cursor/rules/': '' });
    const agents = join(root, 'AGENTS.md');
    const claude = join(root, 'CLAUDE.md');
    let beforeFailure: (string | undefined)[] = [];

    hooks.beforeWrite.set(join(root, RULE), () => {
      beforeFailure = [agents, claude, join(root, SKILL)].map(fsScan.readTextFile);
      throw new Error('disk full');
    });

    const result = init(root, { only: ['AGENTS.md', 'CLAUDE.md', SKILL, RULE] });

    expect(beforeFailure).toEqual(Array.from({ length: 3 }, () => expect.stringContaining('vitest-auto-spy:begin')));
    expect(result.actions).toEqual([
      rolledBack('AGENTS.md', RULE),
      rolledBack('CLAUDE.md', RULE),
      rolledBack(SKILL, RULE),
      { path: RULE, status: 'failed', note: 'disk full' },
    ]);
    expect(result.warnings).toEqual([`${RULE} could not be written (disk full).`]);
    expect(result.ok).toBe(false);
    expect([fsScan.pathExists(agents), fsScan.readTextFile(claude), fsScan.pathExists(join(root, '.claude'))]).toEqual([
      false,
      'mine\n',
      false,
    ]);
  });

  it('restores the files uninstall already changed or removed when a later removal fails', () => {
    const root = createTempRepo({ 'package.json': '{}', 'AGENTS.md': 'mine\n', '.cursor/': '' });
    const paths = ['AGENTS.md', 'GEMINI.md', RULE];
    const options = { only: paths };
    const installed = init(root, options);
    const read = (path: string): string | undefined => fsScan.readTextFile(join(root, path));
    const originals = paths.map(read);
    let beforeFailure: (string | undefined)[] = [];

    hooks.beforeRemove.set(join(root, RULE), () => {
      beforeFailure = paths.map(read);
      throw new Error('read-only file system');
    });

    const result = init(root, { ...options, uninstall: true });

    expect(installed.ok).toBe(true);
    expect(beforeFailure).toEqual(['mine\n', undefined, originals[2]]);
    expect(result.actions).toEqual([
      rolledBack('AGENTS.md', RULE),
      rolledBack('GEMINI.md', RULE),
      { path: RULE, status: 'failed', note: 'read-only file system' },
    ]);
    expect(result.ok).toBe(false);
    expect(paths.map(read)).toEqual(originals);
  });

  it('rechecks for a symlink introduced after planning before writing a target', () => {
    const root = createTempRepo({ 'package.json': '{}' });
    const external = createTempRepo({});
    hooks.afterWrite.set(join(root, 'AGENTS.md'), () => {
      symlinkSync(external, join(root, '.claude'), 'junction');
    });

    const result = init(root, { only: ['AGENTS.md', '.claude'] });

    expect(result.ok).toBe(false);
    expect(result.actions).toEqual([rolledBack('AGENTS.md', SKILL), { path: SKILL, status: 'failed', note: 'symbolic link at .claude' }]);
    expect(fsScan.pathExists(join(root, 'AGENTS.md'))).toBe(false);
    expect(fsScan.pathExists(join(external, 'skills'))).toBe(false);
  });

  it('names the file left written and the reason for both failures', () => {
    const root = createTempRepo({ 'package.json': '{}', 'AGENTS.md': 'mine\n' });
    const agents = join(root, 'AGENTS.md');
    hooks.beforeWrite.set(join(root, 'CLAUDE.md'), () => {
      hooks.beforeWrite.set(agents, () => {
        throw new Error('read-only file system');
      });
      throw 'disk full';
    });

    const result = init(root);

    expect(result.actions.slice(0, 2)).toEqual([
      { path: 'AGENTS.md', status: 'failed', note: 'written, and could not be rolled back: read-only file system' },
      { path: 'CLAUDE.md', status: 'failed', note: 'disk full' },
    ]);
    expect(result.warnings.slice(0, 2)).toEqual([
      'CLAUDE.md could not be written (disk full).',
      'AGENTS.md was written but could not be put back (read-only file system).',
    ]);
    expect(fsScan.readTextFile(agents)).toContain('vitest-auto-spy:begin');
    expect(result.ok).toBe(false);
  });
});
