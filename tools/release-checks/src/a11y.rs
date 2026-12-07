use anyhow::{Context, Result, bail};
use serde::{Deserialize, Serialize};
use std::{
    path::{Path, PathBuf},
    process::Command,
};

const PAGES: [&str; 5] = [
    "index.html",
    "core/introduction.html",
    "404.html",
    "ru/index.html",
    "ru/core/introduction.html",
];
const KNOWN: [(&str, &str); 3] = [
    ("nested-interactive", ".VPSidebarItem"),
    ("landmark-no-duplicate-contentinfo", ".VPDocFooter"),
    ("landmark-unique", ".VPDocFooter"),
];

#[derive(Serialize)]
struct Page<'a> {
    name: &'a str,
    file: PathBuf,
}

#[derive(Deserialize)]
struct Node {
    target: String,
    within: Vec<String>,
}

#[derive(Deserialize)]
struct Violation {
    page: String,
    rule: String,
    impact: Option<String>,
    help: String,
    nodes: Vec<Node>,
}

fn retained_targets(violation: &Violation) -> Vec<&str> {
    violation
        .nodes
        .iter()
        .filter(|node| {
            !KNOWN.iter().any(|(rule, scope)| {
                violation.rule == *rule && node.within.iter().any(|matched| matched == scope)
            })
        })
        .map(|node| node.target.as_str())
        .collect()
}

pub(crate) fn check(root: &Path, dist: Option<&Path>) -> Result<bool> {
    let dist = dist
        .map(std::path::absolute)
        .transpose()?
        .unwrap_or_else(|| root.join("docs-site/.vitepress/dist"));
    if !dist.is_dir() {
        eprintln!(
            "No build to check at {} — run `bun run build` in docs-site/ first.",
            dist.display()
        );
        return Ok(false);
    }

    let mut pages = Vec::new();
    let mut missing = Vec::new();
    for name in PAGES {
        let file = dist.join(name);
        if file.is_file() {
            pages.push(Page { name, file });
        } else {
            missing.push(name);
        }
    }

    let scopes: std::collections::BTreeMap<_, _> = KNOWN.into_iter().collect();
    let input = serde_json::json!({ "pages": pages, "scopes": scopes });
    let result = Command::new("node")
        .arg(root.join("scripts/axe-dom-adapter.mjs"))
        .arg(input.to_string())
        .output()
        .context("launching the axe/jsdom adapter")?;
    if !result.status.success() {
        bail!(
            "axe/jsdom adapter failed ({}): {}",
            result.status,
            String::from_utf8_lossy(&result.stderr)
        );
    }
    let violations: Vec<Violation> =
        serde_json::from_slice(&result.stdout).context("invalid axe/jsdom adapter output")?;
    let present: Vec<_> = violations
        .iter()
        .filter_map(|violation| {
            let targets = retained_targets(violation);
            (!targets.is_empty()).then_some((violation, targets))
        })
        .collect();

    if present.is_empty() && missing.is_empty() {
        println!(
            "axe: no violations on {} pages (color-contrast is not checked in jsdom).",
            PAGES.len()
        );
        return Ok(true);
    }

    eprintln!(
        "Accessibility violations in the built docs ({}):\n",
        dist.display()
    );
    for page in missing {
        eprintln!("  {page} — missing-page: {page} is not in the build");
    }
    for (violation, targets) in present {
        let Violation {
            page,
            rule,
            impact,
            help,
            ..
        } = violation;
        let impact = impact
            .as_ref()
            .map_or_else(String::new, |level| format!(" ({level})"));
        eprintln!("  {page} — {rule}{impact}: {help}");
        for target in targets.iter().take(5) {
            eprintln!("      {target}");
        }
        if targets.len() > 5 {
            eprintln!("      … and {} more", targets.len() - 5);
        }
    }
    Ok(false)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exception_requires_both_the_rule_and_the_component_scope() {
        let mut violation = Violation {
            page: "index.html".into(),
            rule: "nested-interactive".into(),
            impact: None,
            help: String::new(),
            nodes: vec![
                Node {
                    target: "#known".into(),
                    within: vec![".VPSidebarItem".into()],
                },
                Node {
                    target: "#outside".into(),
                    within: vec![],
                },
            ],
        };
        assert_eq!(retained_targets(&violation), ["#outside"]);
        violation.rule = "button-name".into();
        assert_eq!(retained_targets(&violation), ["#known", "#outside"]);
    }
}
