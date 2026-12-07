import { randomUUID } from 'node:crypto';
import { mkdirSync, realpathSync, renameSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const OWNER_WRITE = 0o200;

function existing(path: string): { target: string; mode: number | undefined } {
  try {
    const target = realpathSync(path);

    return { target, mode: statSync(target).mode & 0o7777 };
  } catch {
    return { target: path, mode: undefined };
  }
}

/**
 * Writes through a temporary file in the same directory and a rename, so a crash or a full disk
 * leaves the old file or the new one, never half of either. A symlink is written through, and an
 * existing file keeps its mode. A read-only file is refused, as a plain write would refuse it: the
 * rename replaces it whatever its mode. No fsync: at ~5 ms a file it would dominate a codemod run.
 */
export function writeFileAtomic(path: string, text: string): void {
  const { target, mode } = existing(path);

  if (mode !== undefined && (mode & OWNER_WRITE) === 0) {
    throw Object.assign(new Error(`EACCES: ${target} is read-only, so it was left as it is`), { code: 'EACCES' });
  }

  const temporary = join(dirname(target), `.vitest-auto-spy.${randomUUID()}.tmp`);

  mkdirSync(dirname(target), { recursive: true });

  try {
    writeFileSync(temporary, text, { encoding: 'utf8', mode });
    renameSync(temporary, target);
  } catch (error) {
    try {
      unlinkSync(temporary);
    } catch {
      // Cleanup must not hide the write or rename error.
    }

    throw error;
  }
}
