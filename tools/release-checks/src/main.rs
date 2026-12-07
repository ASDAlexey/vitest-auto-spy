mod a11y;
mod rule_counts;

use std::{env, path::Path, process::ExitCode};

fn main() -> ExitCode {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../..");
    let args: Vec<_> = env::args_os().skip(1).collect();
    let result = match args.as_slice() {
        [command] if command == "rule-counts" => rule_counts::check(&root),
        [command] if command == "docs-a11y" => a11y::check(&root, None),
        [command, dist] if command == "docs-a11y" => a11y::check(&root, Some(Path::new(dist))),
        _ => {
            eprintln!("Usage: release-checks rule-counts | docs-a11y [dist-dir]");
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
