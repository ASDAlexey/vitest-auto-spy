export function pendingChangelog(text: string, versionToRead: string, options?: { exact?: boolean }): string;

export function hasSizeNote(pending: string, subpath: string): boolean;

export function readPendingChangelog(repoRoot: string, options?: { exact?: boolean }): { version: string; pending: string };
