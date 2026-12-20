use anyhow::{Context, Result, ensure};
use serde::{Deserialize, Serialize, Serializer, ser::SerializeMap};
use std::{collections::HashSet, fs, io, path::Path};

#[derive(Deserialize)]
struct Measurement {
    name: String,
    bytes: u64,
}

struct Entries<'a>(&'a [Measurement]);

impl Serialize for Entries<'_> {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let mut map = serializer.serialize_map(Some(self.0.len()))?;
        for row in self.0 {
            map.serialize_entry(&row.name, &row.bytes)?;
        }
        map.end()
    }
}

#[derive(Serialize)]
struct Released<'a> {
    version: &'a str,
    entries: Entries<'a>,
}

#[derive(Serialize)]
struct Baseline<'a> {
    entries: Entries<'a>,
    note: &'a str,
    released: Released<'a>,
}

fn stamp(path: &Path, version: &str, note: &str, measurements: &[Measurement]) -> Result<()> {
    ensure!(!measurements.is_empty(), "no entry sizes measured");
    let mut names = HashSet::new();
    for row in measurements {
        ensure!(
            names.insert(&row.name),
            "duplicate size entry: {}",
            row.name
        );
    }

    let baseline = Baseline {
        entries: Entries(measurements),
        note,
        released: Released {
            version,
            entries: Entries(measurements),
        },
    };
    let text = serde_json::to_string_pretty(&baseline)?;
    fs::write(path, format!("{text}\n")).with_context(|| format!("writing {}", path.display()))
}

pub(crate) fn record(root: &Path, version: &str, note: &str) -> Result<bool> {
    let measurements: Vec<Measurement> =
        serde_json::from_reader(io::stdin().lock()).context("reading measured entry sizes")?;
    stamp(
        &root.join("size-entries.json"),
        version,
        note,
        &measurements,
    )?;
    println!("size-entries: measured sizes are now the {version} release baseline");
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{Value, json};

    #[test]
    fn stamps_fresh_sizes_even_when_a_small_drift_could_pass_ordinary_ci() -> Result<()> {
        let directory = tempfile::tempdir()?;
        let path = directory.path().join("size-entries.json");
        fs::write(
            &path,
            r#"{"entries":{".":1000,"./removed":500},"released":{"version":"1.0.0","entries":{".":1000}}}"#,
        )?;
        let measured = serde_json::from_value::<Vec<Measurement>>(json!([
            {"name": ".", "bytes": 1015}, {"name": "./new", "bytes": 700}
        ]))?;

        stamp(&path, "1.0.1", "note", &measured)?;

        let stamped: Value = serde_json::from_slice(&fs::read(path)?)?;
        assert_eq!(stamped["entries"], json!({".":1015,"./new":700}));
        assert_eq!(stamped["released"]["entries"], stamped["entries"]);
        assert_eq!(stamped["released"]["version"], "1.0.1");
        Ok(())
    }

    #[test]
    fn invalid_measurements_leave_the_baseline_untouched() -> Result<()> {
        let directory = tempfile::tempdir()?;
        let path = directory.path().join("size-entries.json");
        fs::write(&path, "existing baseline")?;
        let duplicate = serde_json::from_value::<Vec<Measurement>>(json!([
            {"name": ".", "bytes": 1015}, {"name": ".", "bytes": 1016}
        ]))?;

        assert!(stamp(&path, "1.0.1", "note", &[]).is_err());
        assert!(stamp(&path, "1.0.1", "note", &duplicate).is_err());
        assert_eq!(fs::read_to_string(path)?, "existing baseline");
        Ok(())
    }
}
