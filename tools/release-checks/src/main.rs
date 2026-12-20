mod a11y;
mod graph_baseline;
mod release;
mod rule_counts;
mod size_baseline;

use std::{env, path::Path, process::ExitCode};

fn main() -> ExitCode {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let args: Vec<_> = env::args_os().skip(1).collect();
    let result = match args.as_slice() {
        [command] if command == "rule-counts" => rule_counts::check(&root),
        [command] if command == "docs-a11y" => a11y::check(&root, None),
        [command, dist] if command == "docs-a11y" => a11y::check(&root, Some(Path::new(dist))),
        [command, version] if command == "graph-release-baseline" => {
            graph_baseline::record(&root, &version.to_string_lossy())
        }
        [command, version, note] if command == "size-release-baseline" => {
            size_baseline::record(&root, &version.to_string_lossy(), &note.to_string_lossy())
        }
        [command, artifact, base] if command == "release-plan" => {
            release::plan(Path::new(artifact), base)
        }
        [command, artifact] if command == "release-finalize" => {
            release::finalize(Path::new(artifact))
        }
        _ => {
            eprintln!(
                "Usage: release-checks rule-counts | docs-a11y [dist-dir] | \
                 size-release-baseline <version> <note> | graph-release-baseline <version> | \
                 release-plan <artifact-dir> <expected-base-or-empty> | release-finalize <artifact-dir>"
            );
            return ExitCode::from(2);
        }
    };

    match result {
        Ok(passed) => ExitCode::from(u8::from(!passed)),
        Err(error) => {
            eprintln!("{error:#}");
            ExitCode::from(2)
        }
    }
}
