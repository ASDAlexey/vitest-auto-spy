use anyhow::{Context, Result, ensure};
use serde::{Deserialize, Serialize};
use std::{collections::BTreeMap, fs, io, path::Path};

#[derive(Deserialize, Serialize)]
struct Graph {
    modules: u64,
    bytes: u64,
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct Tolerance {
    ratio: f64,
    min_module_slack: u64,
}

#[derive(Deserialize, Serialize)]
#[serde(rename_all = "camelCase")]
struct Measurement {
    measured_on: String,
    node: String,
    tolerance: Tolerance,
    entries: BTreeMap<String, Graph>,
}

#[derive(Serialize)]
struct Release<'a> {
    version: &'a str,
    entries: &'a BTreeMap<String, Graph>,
}

#[derive(Serialize)]
struct Baseline<'a> {
    #[serde(flatten)]
    current: &'a Measurement,
    released: Release<'a>,
}

fn stamp(path: &Path, version: &str, measurement: &Measurement) -> Result<()> {
    ensure!(!measurement.entries.is_empty(), "no module graphs measured");
    let baseline = Baseline {
        current: measurement,
        released: Release {
            version,
            entries: &measurement.entries,
        },
    };
    let text = serde_json::to_string_pretty(&baseline)?;
    fs::write(path, format!("{text}\n")).with_context(|| format!("writing {}", path.display()))
}

pub(crate) fn record(root: &Path, version: &str) -> Result<bool> {
    let measurement =
        serde_json::from_reader(io::stdin().lock()).context("reading measured module graphs")?;
    stamp(&root.join("cold-import.json"), version, &measurement)?;
    println!("cold-import: measured graphs are now the {version} release baseline");
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::{Value, json};

    #[test]
    fn stamps_measured_graph_instead_of_copying_the_old_entries() -> Result<()> {
        let dir = tempfile::tempdir()?;
        let path = dir.path().join("cold-import.json");
        fs::write(&path, r#"{"entries":{".":{"modules":2,"bytes":1000}}}"#)?;
        let current = json!({
            "measuredOn": "2026-12-20", "node": "v26.13.0",
            "tolerance": {"ratio": 0.02, "minModuleSlack": 1},
            "entries": {".": {"modules": 2, "bytes": 1015}}
        });
        let measured = serde_json::from_value(current.clone())?;

        stamp(&path, "1.0.1", &measured)?;

        let result: Value = serde_json::from_slice(&fs::read(path)?)?;
        assert_eq!(result["entries"], current["entries"]);
        assert_eq!(
            result["released"],
            json!({"version":"1.0.1", "entries":current["entries"]})
        );
        assert_eq!(result["tolerance"], current["tolerance"]);
        assert_eq!(result["measuredOn"], current["measuredOn"]);
        Ok(())
    }

    #[test]
    fn empty_measurement_does_not_replace_the_baseline() -> Result<()> {
        let dir = tempfile::tempdir()?;
        let path = dir.path().join("cold-import.json");
        fs::write(&path, "previous baseline")?;
        let measurement = serde_json::from_value(json!({
            "measuredOn": "2026-12-20", "node": "v26.13.0",
            "tolerance": {"ratio": 0.02, "minModuleSlack": 1}, "entries": {}
        }))?;
        assert!(stamp(&path, "1.0.1", &measurement).is_err());
        assert_eq!(fs::read_to_string(path)?, "previous baseline");
        Ok(())
    }
}
