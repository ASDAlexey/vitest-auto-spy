mod a11y;
mod release;
mod rule_counts;

use std::{env, path::Path, process::ExitCode};

fn main() -> ExitCode {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let args: Vec<_> = env::args_os().skip(1).collect();
    let result = match args.as_slice() {
        [command] if command == "rule-counts" => rule_counts::check(&root),
        [command] if command == "docs-a11y" => a11y::check(&root, None),
        [command, dist] if command == "docs-a11y" => a11y::check(&root, Some(Path::new(dist))),
        [command, artifact, base] if command == "release-plan" => {
            release::plan(Path::new(artifact), base)
        }
        [command, artifact] if command == "release-finalize" => {
            release::finalize(Path::new(artifact))
        }
        _ => {
            eprintln!(
                "Usage: release-checks rule-counts | docs-a11y [dist-dir] | \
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
