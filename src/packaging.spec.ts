/**
 * The published manifest and the workflows that publish it, asserted rather than reviewed.
 *
 * Everything here is a property that was wrong at least once and is invisible to every other suite:
 * a release that went out ahead of its own CI verdict, an OIDC credential handed to `npm ci`, an
 * action pinned to a tag somebody else can move, a `sideEffects` list that did not name the chunk
 * the Bun adapter registers itself from, and an `exports` map with no `./package.json` in it.
 */
import { load } from 'js-yaml';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

interface WorkflowStep {
  if?: string;
  uses?: string;
  with?: Record<string, unknown>;
  run?: string;
}

interface WorkflowJob {
  permissions?: Record<string, string>;
  steps?: WorkflowStep[];
  uses?: string;
}

interface Workflow {
  on?: Record<string, unknown>;
  permissions?: Record<string, string>;
  jobs?: Record<string, WorkflowJob>;
}

interface Manifest {
  files: string[];
  exports: Record<string, unknown>;
  sideEffects: string[];
  peerDependencies: Record<string, string>;
  peerDependenciesMeta: Record<string, { optional?: boolean }>;
  scripts: Record<string, string>;
}

const WORKFLOWS = '.github/workflows';

const manifest: Manifest = JSON.parse(readFileSync('package.json', 'utf8'));

const workflowNames = readdirSync(WORKFLOWS).filter((name) => name.endsWith('.yml'));

const workflows = new Map<string, Workflow>(
  workflowNames.map((name) => [name, load(readFileSync(join(WORKFLOWS, name), 'utf8')) as Workflow]),
);

function steps(workflow: Workflow): WorkflowStep[] {
  return Object.values(workflow.jobs ?? {}).flatMap((job) => job.steps ?? []);
}

/** `uses: owner/action@<sha> # v1.2.3` — the only pin a mutable tag cannot be moved under. */
const PINNED = /^[^@]+@[0-9a-f]{40}$/;

/** The `sideEffects` globs as matchers over a flat `dist/`, as a bundler reads them. */
function declaredSideEffect(file: string): boolean {
  return manifest.sideEffects.some((pattern) => {
    const tail = pattern.startsWith('**/') ? pattern.slice(3) : pattern;

    return new RegExp(`^${tail.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`).test(file);
  });
}

/**
 * A statement that runs when the module is imported: a bare `import 'x';`, or a call at column
 * zero, which is how every entry here registers its mock adapter (`useVitestAdapter();`).
 */
const IMPORT_TIME_EFFECT = /^(?:import ['"]|[A-Za-z_$][\w$]*\()/m;

/** The ESM target of one `exports` entry, through the two shapes this map uses. */
function esmTarget(target: unknown): string | undefined {
  if (typeof target === 'string') {
    return target;
  }

  if (typeof target !== 'object' || target === null || !('import' in target)) {
    return undefined;
  }

  const imported = target.import;
  const built = typeof imported === 'object' && imported !== null && 'default' in imported ? imported.default : imported;

  return typeof built === 'string' ? built : undefined;
}

/** Every ESM entry of the `exports` map, as its `dist/` filename and the source it is built from. */
function esmEntries(): { file: string; source: string }[] {
  return Object.values(manifest.exports).flatMap((target) => {
    const built = esmTarget(target);

    if (built === undefined || !built.endsWith('.js')) {
      return [];
    }

    const file = built.replace('./dist/', '');
    const source = `src/${file.replace(/\.js$/, '.ts')}`;

    return existsSync(source) ? [{ file, source: readFileSync(source, 'utf8') }] : [];
  });
}

describe('the published manifest', () => {
  it('exports package.json, so a tool can resolve the manifest', () => {
    expect(manifest.exports['./package.json']).toBe('./package.json');
  });

  it('names the perf reporter the CLI hands Vitest, so a config or a builder target can write it by name', () => {
    expect(manifest.exports['./perf-reporter']).toEqual({
      types: './dist/perf-reporter.d.ts',
      import: './dist/perf-reporter.js',
      default: './dist/perf-reporter.js',
    });
    expect(readFileSync('src/perf-reporter.ts', 'utf8')).toMatch(/^export default /m);
  });

  it('ships the changelog, so a consumer reads what an upgrade changed from node_modules', () => {
    expect(manifest.files).toContain('CHANGELOG.md');
  });

  it('packs the current major of the changelog and puts the full one back after', () => {
    expect(manifest.scripts['prepack']).toContain('pack-changelog.mjs --trim');
    expect(manifest.scripts['postpack']).toContain('pack-changelog.mjs --restore');
  });

  it('moves the released size baselines only when a version is cut', () => {
    expect(manifest.scripts['version']).toContain('size-entries.mjs --release');
    expect(manifest.scripts['version']).toContain('cold-import.mjs --release');
  });

  it('keeps vitest an optional peer, since /bun and /node run on another runner', () => {
    expect(manifest.peerDependencies['vitest']).toBeDefined();
    expect(manifest.peerDependenciesMeta['vitest']?.optional).toBe(true);
  });

  // 5.9.0–5.18.0 declared @angular/forms >=22, and npm refuses the install on every Angular 20/21 app.
  it('declares every Angular peer from the floor the CI Angular matrix installs', () => {
    const job = workflows.get('ci.yml')?.jobs?.['angular-range'] as WorkflowJob & {
      strategy: { matrix: { angular: string[] } };
    };
    // The matrix names exact floors ('20.0.0') and bare majors ('21') side by side; only a full
    // version comparison picks the lowest, and `Number('20.0.0')` is NaN.
    const comparable = (parts: number[]) => (parts[0] ?? 0) * 1e4 + (parts[1] ?? 0) * 1e2 + (parts[2] ?? 0);
    const [major, minor = 0, patch = 0] = job.strategy.matrix.angular
      .map((version) => version.split('.').map(Number))
      .reduce((lowest, parts) => (comparable(parts) < comparable(lowest) ? parts : lowest));
    const angular = Object.entries(manifest.peerDependencies).filter(([name]) => name.startsWith('@angular/'));

    expect(angular.length).toBeGreaterThan(0);
    for (const [name, range] of angular) {
      expect({ name, range }).toEqual({ name, range: `>=${major}.${minor}.${patch}` });
    }
  });

  it('names the emitted chunks in sideEffects, whatever their content hash', () => {
    // `src/bun.ts` registers the Bun adapter at module scope and `src/bun-angular.ts` imports it
    // for that side effect alone, so esbuild puts the registration in a shared chunk that both
    // entries reach with a bare import. A bundler is free to drop a bare import of a file the
    // manifest calls pure, and the consumer then gets "No mock adapter registered".
    expect(declaredSideEffect('chunk-M6VMOOZ2.js')).toBe(true);
    expect(declaredSideEffect('bun.js')).toBe(true);
    expect(declaredSideEffect('setup.js')).toBe(true);
  });

  /**
   * The same failure one level up, and the one the Angular split walked into: `src/angular-doubles.ts`
   * registers the mock adapter at module scope and `src/angular-matchers.ts` imports `@angular/compiler`
   * for its own side effect, and neither entry was named in `sideEffects` — while `angular.js`, which
   * does the same registration, was. `check-dist.mjs` cannot see it: its rule is about a dist file
   * reached only by a bare relative import, not about an entry's own top-level statements.
   *
   * One direction only. Declaring a pure entry costs a consumer's bundler some tree-shaking and can
   * never break it, which is why `/angular-http`, `/jasmine-compat` and `/observer-spy` stay listed.
   */
  it('names every entry whose module does something on import', () => {
    const undeclared = esmEntries().filter(({ file, source }) => IMPORT_TIME_EFFECT.test(source) && !declaredSideEffect(file));

    expect(undeclared.map(({ file }) => file)).toEqual([]);
  });
});

describe('every workflow', () => {
  it('pins each action to a commit sha with the version beside it', () => {
    for (const [name, workflow] of workflows) {
      const external = steps(workflow)
        .map((step) => step.uses)
        .filter((uses): uses is string => typeof uses === 'string');

      for (const uses of external) {
        expect(PINNED.test(uses), `${name} uses ${uses}`).toBe(true);
      }

      const source = readFileSync(join(WORKFLOWS, name), 'utf8');

      // A reusable workflow of this repository is named by path, and a path has no sha to pin.
      const lines = source.split('\n').filter((candidate) => /^\s*(?:-\s+)?uses:/.test(candidate) && !candidate.includes('uses: ./'));

      for (const line of lines) {
        // A sha alone says nothing about what it is; the comment is what a reader and Dependabot
        // both read.
        expect(line, `${name}: ${line.trim()}`).toMatch(/# v\d+\.\d+\.\d+$/);
      }
    }
  });

  it('asks for its permissions per job, never workflow-wide', () => {
    for (const [name, workflow] of workflows) {
      expect(workflow.permissions, `${name} declares workflow-wide permissions`).toBeUndefined();

      for (const [job, definition] of Object.entries(workflow.jobs ?? {})) {
        expect(definition.permissions, `${name}: job ${job}`).toBeDefined();
      }
    }
  });

  // A called workflow gets at most what its caller job grants; asking for more is a startup_failure.
  it('grants a reusable workflow every permission its jobs ask for', () => {
    const LEVEL: Record<string, number> = { none: 0, read: 1, write: 2 };

    for (const [name, workflow] of workflows) {
      for (const [job, caller] of Object.entries(workflow.jobs ?? {})) {
        const called = caller.uses?.startsWith('./.github/workflows/')
          ? workflows.get(caller.uses.slice('./.github/workflows/'.length))
          : undefined;

        for (const child of Object.values(called?.jobs ?? {})) {
          for (const [scope, level] of Object.entries(child.permissions ?? {})) {
            const granted = caller.permissions?.[scope] ?? 'none';

            expect(LEVEL[granted], `${name}: job ${job} grants ${scope}: ${granted}, needs ${level}`).toBeGreaterThanOrEqual(
              LEVEL[level] ?? 0,
            );
          }
        }
      }
    }
  });

  it('never hands setup-node a registry-url, which would break the OIDC exchange', () => {
    for (const [name, workflow] of workflows) {
      for (const step of steps(workflow)) {
        if (step.uses?.startsWith('actions/setup-node@')) {
          expect(step.with?.['registry-url'], `${name}`).toBeUndefined();
        }
      }
    }
  });
});

describe('the release workflow', () => {
  const release = workflows.get('auto-release.yml');

  it('starts from a finished CI run rather than from the push itself', () => {
    const trigger = release?.on?.['workflow_run'] as { workflows?: string[]; types?: string[] } | undefined;

    expect(trigger?.workflows).toContain('CI');
    expect(trigger?.types).toContain('completed');
    expect(release?.on?.['push']).toBeUndefined();
  });

  it('keeps the publishing credential out of every job that runs third-party code', () => {
    for (const [name, job] of Object.entries(release?.jobs ?? {})) {
      const installs = (job.steps ?? []).some((step) => step.run?.includes('npm ci') === true);

      if (installs) {
        expect(job.permissions?.['id-token'], `job ${name} installs dependencies`).toBeUndefined();
      }
    }
  });

  it('publishes the tarball the unprivileged job packed, and installs nothing to do it', () => {
    const publish = release?.jobs?.['publish'];

    expect(publish?.permissions?.['id-token']).toBe('write');
    const jobSteps = publish?.steps ?? [];
    const upload = jobSteps.find((step) => step.run?.includes('npm publish '));

    expect(upload?.run).toContain('"${RUNNER_TEMP}/release/package.tgz" --ignore-scripts');
    expect(jobSteps.some((step) => /\b(?:npm (?:ci|i|install)|cargo build)\b/.test(step.run ?? ''))).toBe(false);
    expect(release?.jobs?.['release-tool']?.permissions?.['id-token']).toBeUndefined();
  });

  it('validates the original artifact and remote state before publishing', () => {
    const jobSteps = release?.jobs?.['publish']?.steps ?? [];
    const preflight = jobSteps.findIndex((step) => step.run?.includes('release-plan'));
    const upload = jobSteps.findIndex((step) => step.run?.includes('npm publish '));
    const finalize = jobSteps.findIndex((step) => step.run?.includes('release-finalize'));

    expect(preflight).toBeGreaterThanOrEqual(0);
    expect(upload).toBeGreaterThan(preflight);
    expect(jobSteps[upload]?.if).toBe("steps.plan.outputs.publish == 'true'");
    expect(finalize).toBeGreaterThan(upload);
  });
});
