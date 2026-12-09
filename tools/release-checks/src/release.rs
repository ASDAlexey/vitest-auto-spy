use std::{
    env,
    ffi::OsStr,
    fs::{self, File},
    io::{self, Write},
    path::Path,
    process::{Command, Output},
    thread,
    time::Duration,
};

use anyhow::{Context, Result, bail, ensure};
use base64::{Engine as _, engine::general_purpose::STANDARD};
use serde::Deserialize;
use serde_json::Value;
use sha2::{Digest, Sha512};

const PACKAGE: &str = "vitest-auto-spy";
const MASTER: &str = "refs/heads/master";
const PACKAGE_JSON: &str = "package.json";
// npm may take several minutes to list a published version; this stays inside the 15-minute job.
const CONFIRM_DELAYS_SECS: [u64; 12] = [5, 10, 20, 30, 45, 60, 60, 60, 60, 60, 60, 60];

#[derive(Deserialize)]
#[serde(deny_unknown_fields)]
struct Release {
    version: String,
    base: String,
    commit: String,
    tag_object: String,
    integrity: String,
}

impl Release {
    fn tag(&self) -> String {
        format!("v{}", self.version)
    }

    fn tag_ref(&self) -> String {
        format!("refs/tags/{}", self.tag())
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Registry {
    Missing,
    Matching,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Refs {
    Unstamped,
    Stamped { at_tip: bool, newer_tag: bool },
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Next {
    Publish,
    Push,
    Finish { latest: bool, pages: bool },
}

fn next(refs: Refs, registry: Registry) -> Result<Next> {
    match (refs, registry) {
        (Refs::Unstamped, Registry::Missing) => Ok(Next::Publish),
        (Refs::Unstamped, Registry::Matching) => Ok(Next::Push),
        (Refs::Stamped { at_tip, newer_tag }, Registry::Matching) => Ok(Next::Finish {
            latest: at_tip && !newer_tag,
            pages: at_tip && !newer_tag,
        }),
        (Refs::Stamped { .. }, Registry::Missing) => {
            bail!("The release tag is already on master, but the exact version is absent from npm")
        }
    }
}

pub(crate) fn plan(dir: &Path, expected_base: &OsStr) -> Result<bool> {
    let repo = env::current_dir()?;
    let release = validate_artifact(&repo, dir, expected_base)?;
    let published = registry(&release)?;
    let action = next(remote_refs(&repo, &release)?, published)?;
    outputs(&format!(
        "tag={}\npublish={}\n",
        release.tag(),
        action == Next::Publish
    ))?;
    Ok(true)
}

pub(crate) fn finalize(dir: &Path) -> Result<bool> {
    let repo = env::current_dir()?;
    let release = validate_artifact(&repo, dir, OsStr::new(""))?;
    confirm_registry(&release.version, || registry(&release), thread::sleep)?;

    let mut action = next(remote_refs(&repo, &release)?, Registry::Matching)?;
    if action == Next::Push {
        push(&repo, &release)?;
        action = next(remote_refs(&repo, &release)?, Registry::Matching)?;
    }
    let Next::Finish { latest, pages } = action else {
        bail!("The exact release tag was not confirmed on master after push");
    };
    let pages_sha = if pages { release.commit.as_str() } else { "" };
    outputs(&format!(
        "release_sha={}\ntag_object={}\nlatest={latest}\npages_sha={pages_sha}\n",
        release.commit, release.tag_object
    ))?;
    Ok(true)
}

fn confirm_registry(
    version: &str,
    mut lookup: impl FnMut() -> Result<Registry>,
    mut wait: impl FnMut(Duration),
) -> Result<()> {
    for delay in CONFIRM_DELAYS_SECS {
        if lookup()? == Registry::Matching {
            return Ok(());
        }
        wait(Duration::from_secs(delay));
    }
    ensure!(
        lookup()? == Registry::Matching,
        "npm did not confirm {PACKAGE}@{version}; retry with the original release artifact once npm lists the version"
    );
    Ok(())
}

fn outputs(data: &str) -> Result<()> {
    if let Some(path) = env::var_os("GITHUB_OUTPUT") {
        fs::OpenOptions::new()
            .append(true)
            .open(path)?
            .write_all(data.as_bytes())?;
    } else {
        print!("{data}");
    }
    Ok(())
}

fn version(text: &str) -> Option<[u64; 3]> {
    let mut parts = text.split('.');
    let mut values = [0; 3];
    for value in &mut values {
        let part = parts.next()?;
        if !part.bytes().all(|byte| byte.is_ascii_digit())
            || (part.len() > 1 && part.starts_with('0'))
        {
            return None;
        }
        *value = part.parse().ok()?;
    }
    parts.next().is_none().then_some(values)
}

fn object_id(text: &str) -> bool {
    text.len() == 40
        && text
            .bytes()
            .all(|byte| matches!(byte, b'0'..=b'9' | b'a'..=b'f'))
        && text.bytes().any(|byte| byte != b'0')
}

fn validate_artifact(repo: &Path, dir: &Path, expected_base: &OsStr) -> Result<Release> {
    let file = |name| -> Result<_> {
        let path = dir.join(name);
        ensure!(
            fs::symlink_metadata(&path)
                .with_context(|| format!("Missing artifact file: {}", path.display()))?
                .is_file(),
            "Artifact entry must be a regular file: {}",
            path.display()
        );
        Ok(path)
    };
    let release: Release = serde_json::from_reader(File::open(file("release.json")?)?)?;
    ensure!(
        version(&release.version).is_some(),
        "Invalid release version"
    );
    ensure!(
        [&release.base, &release.commit, &release.tag_object]
            .into_iter()
            .all(|value| object_id(value)),
        "Invalid Git object ID in release manifest"
    );
    ensure!(
        expected_base.is_empty() || expected_base == OsStr::new(&release.base),
        "The artifact base does not match the CI-tested SHA"
    );
    let tarball = file("package.tgz")?;
    let mut digest = Sha512::new();
    io::copy(&mut File::open(&tarball)?, &mut digest)?;
    let actual = format!("sha512-{}", STANDARD.encode(digest.finalize()));
    ensure!(
        actual == release.integrity,
        "Tarball SHA-512 integrity mismatch"
    );
    file("release-notes.md")?;

    let bundle = file("release.bundle")?.canonicalize()?;
    let heads = git(
        repo,
        [
            OsStr::new("bundle"),
            OsStr::new("list-heads"),
            bundle.as_os_str(),
        ],
    )?;
    ensure!(
        heads.trim_end() == format!("{} {}", release.tag_object, release.tag_ref()),
        "Bundle must advertise only the exact release tag object"
    );
    git(
        repo,
        [
            OsStr::new("bundle"),
            OsStr::new("unbundle"),
            bundle.as_os_str(),
        ],
    )?;
    validate_stamp(repo, &release)?;

    let packed = checked(
        Command::new("tar")
            .args(["-xOzf"])
            .arg(tarball)
            .arg("package/package.json")
            .output()?,
        "read packed package.json",
    )?;
    let manifest: Value = serde_json::from_slice(&packed)?;
    let stamped = package_json(repo, &release.commit)?;
    ensure!(
        manifest == stamped,
        "Tarball package.json does not match the release commit"
    );
    let mut base = package_json(repo, &release.base)?;
    let prior = base["version"]
        .as_str()
        .and_then(version)
        .context("Invalid base package version")?;
    ensure!(
        base["name"] == PACKAGE
            && stamped["version"] == release.version
            && version(&release.version).is_some_and(|current| current > prior),
        "Invalid package identity or version in release commit"
    );
    base["version"] = Value::String(release.version.clone());
    ensure!(
        base == stamped,
        "The release stamp changed package metadata other than version"
    );
    Ok(release)
}

fn package_json(repo: &Path, commit: &str) -> Result<Value> {
    Ok(serde_json::from_str(&git(
        repo,
        ["show", &format!("{commit}:{PACKAGE_JSON}")],
    )?)?)
}

fn validate_stamp(repo: &Path, release: &Release) -> Result<()> {
    let tag = git(repo, ["cat-file", "tag", &release.tag_object])?;
    ensure!(
        tag.starts_with(&format!(
            "object {}\ntype commit\ntag {}\n",
            release.commit,
            release.tag()
        )),
        "Annotated tag does not bind the recorded release version and commit"
    );
    let stamp = git(repo, ["show", "-s", "--format=%P%n%s", &release.commit])?;
    let (parent, subject) = stamp
        .trim_end()
        .split_once('\n')
        .context("Invalid release commit")?;
    ensure!(object_id(parent), "Release stamp needs exactly one parent");
    ensure!(
        subject == format!("chore(release): {} [skip ci]", release.version),
        "Unexpected release commit subject"
    );
    if parent != release.base {
        let badge = git(repo, ["show", "-s", "--format=%P%n%s", parent])?;
        ensure!(
            badge.trim_end()
                == format!(
                    "{}\nchore(readme): sync minzip badge with the built bundle [skip ci]",
                    release.base
                ),
            "Release commit must descend directly from the base, optionally through a badge commit"
        );
        validate_changes(repo, &release.base, parent, |path| path == "README.md")?;
    }
    validate_changes(repo, parent, &release.commit, |path| {
        matches!(
            path,
            PACKAGE_JSON
                | "package-lock.json"
                | "CHANGELOG.md"
                | "cold-import.json"
                | "size-entries.json"
                | ".claude-plugin/marketplace.json"
                | ".claude-plugin/plugin.json"
                | "src/cli/checks/export-map.generated.ts"
                | "src/lib/eslint/plugin-version.ts"
        ) || path.starts_with("alias/")
    })
}

fn validate_changes(
    repo: &Path,
    parent: &str,
    commit: &str,
    allowed: impl Fn(&str) -> bool,
) -> Result<()> {
    let diff = git(
        repo,
        [
            "diff-tree",
            "--no-commit-id",
            "--raw",
            "-r",
            "-z",
            "--no-renames",
            parent,
            commit,
        ],
    )?;
    let mut entries = diff.split_terminator('\0');
    while let Some(header) = entries.next() {
        let path = entries.next().context("Missing path in release diff")?;
        let regular = |mode| matches!(mode, "100644" | "000000");
        let mut modes = header.trim_start_matches(':').split_whitespace();
        ensure!(
            allowed(path) && modes.next().is_some_and(regular) && modes.next().is_some_and(regular),
            "Unexpected path or file mode in stamped commit: {path:?}"
        );
    }
    Ok(())
}

fn registry(release: &Release) -> Result<Registry> {
    let exact = format!("https://registry.npmjs.org/{PACKAGE}/{}", release.version);
    let (status, body) = npm_get(&exact, "application/json")?;
    if status == "404" {
        let package = format!("https://registry.npmjs.org/{PACKAGE}");
        let (status, body) = npm_get(&package, "application/vnd.npm.install-v1+json")?;
        return registry_packument(release, &status, &body);
    }
    registry_response(release, &status, &body)
}

fn npm_get(url: &str, accept: &str) -> Result<(String, String)> {
    let response = checked(
        Command::new("curl")
            .args([
                "--disable",
                "--silent",
                "--show-error",
                "--max-time",
                "30",
                "--header",
                &format!("Accept: {accept}"),
                "--header",
                "Cache-Control: no-cache",
                "--write-out",
                "\n%{http_code}",
                url,
            ])
            .output()?,
        "read npm metadata",
    )?;
    let response = String::from_utf8(response)?;
    let (body, status) = response
        .rsplit_once('\n')
        .context("No HTTP status from npm")?;
    Ok((status.to_owned(), body.to_owned()))
}

// The exact-version 404 body is not a stable contract (npm changed it in 2026-12); the packument is.
fn registry_packument(release: &Release, status: &str, body: &str) -> Result<Registry> {
    ensure!(status == "200", "npm package lookup returned HTTP {status}");
    let packument: Value =
        serde_json::from_str(body).context("Invalid package response from npm")?;
    ensure!(
        packument["name"] == PACKAGE && packument["versions"].is_object(),
        "npm returned a different package or no version list"
    );
    match packument["versions"].get(&release.version) {
        Some(metadata) => verify_npm_metadata(release, metadata),
        None => Ok(Registry::Missing),
    }
}

fn registry_response(release: &Release, status: &str, body: &str) -> Result<Registry> {
    ensure!(
        status == "200",
        "Exact npm version lookup returned HTTP {status}"
    );
    let metadata = serde_json::from_str(body).context("Invalid exact-version response from npm")?;
    verify_npm_metadata(release, &metadata)
}

fn verify_npm_metadata(release: &Release, metadata: &Value) -> Result<Registry> {
    ensure!(
        metadata["name"] == PACKAGE && metadata["version"] == release.version,
        "npm returned a different package or version"
    );
    ensure!(
        metadata["dist"]["integrity"] == release.integrity,
        "npm dist.integrity does not match the original tarball for {}",
        release.tag()
    );
    Ok(Registry::Matching)
}

fn remote_refs(repo: &Path, release: &Release) -> Result<Refs> {
    let tag_ref = release.tag_ref();
    let refs = git(
        repo,
        ["ls-remote", "--refs", "origin", MASTER, "refs/tags/v*"],
    )?;
    let mut master = None;
    let mut tag = None;
    let mut newer_tag = false;
    let current_version = version(&release.version).context("Invalid release version")?;
    for line in refs.lines() {
        let (id, name) = line.split_once('\t').context("Invalid remote Git ref")?;
        ensure!(object_id(id), "Invalid remote Git object ID");
        if name == MASTER {
            ensure!(master.replace(id).is_none(), "Duplicate remote master ref");
        } else if name == tag_ref {
            ensure!(tag.replace(id).is_none(), "Duplicate release tag ref");
        } else if let Some(other) = name.strip_prefix("refs/tags/v").and_then(version) {
            newer_tag |= other > current_version;
        }
    }
    let master = master.context("Remote master ref is missing")?;
    match tag {
        None if master == release.base && !newer_tag => Ok(Refs::Unstamped),
        None => bail!(
            "Release tag is absent but master or the version tags advanced (master: {master}, expected base: {})",
            release.base
        ),
        Some(id) if id != release.tag_object => bail!(
            "Remote {} points to {id}, not the original tag object {}",
            release.tag(),
            release.tag_object
        ),
        Some(_) => {
            let at_tip = master == release.commit;
            if !at_tip {
                git(
                    repo,
                    [
                        "fetch",
                        "--no-tags",
                        "--no-recurse-submodules",
                        "--no-write-fetch-head",
                        "origin",
                        master,
                    ],
                )?;
                let result = git_output(
                    repo,
                    ["merge-base", "--is-ancestor", &release.commit, master],
                )?;
                ensure!(
                    result.status.code() != Some(1),
                    "The original tag is not on remote master ({master})"
                );
                checked(result, "verify release ancestry")?;
            }
            Ok(Refs::Stamped { at_tip, newer_tag })
        }
    }
}

fn push(repo: &Path, release: &Release) -> Result<()> {
    let tag_ref = release.tag_ref();
    git(
        repo,
        [
            "-c",
            "push.followTags=false",
            "push",
            "--atomic",
            &format!("--force-with-lease={MASTER}:{}", release.base),
            &format!("--force-with-lease={tag_ref}:"),
            "origin",
            &format!("{}:{MASTER}", release.commit),
            &format!("{}:{tag_ref}", release.tag_object),
        ],
    )?;
    Ok(())
}

fn git_output(repo: &Path, args: impl IntoIterator<Item = impl AsRef<OsStr>>) -> Result<Output> {
    Ok(Command::new("git")
        .current_dir(repo)
        .args([
            "--no-replace-objects",
            "-c",
            "core.hooksPath=/dev/null",
            "-c",
            "fetch.fsckObjects=true",
            "-c",
            "transfer.fsckObjects=true",
        ])
        .args(args)
        .output()?)
}

fn git(repo: &Path, args: impl IntoIterator<Item = impl AsRef<OsStr>>) -> Result<String> {
    let args: Vec<_> = args.into_iter().collect();
    let command = args
        .iter()
        .map(|arg| arg.as_ref().to_string_lossy())
        .collect::<Vec<_>>()
        .join(" ");
    Ok(String::from_utf8(checked(
        git_output(repo, &args)?,
        &format!("git {command}"),
    )?)?)
}

fn checked(result: Output, operation: &str) -> Result<Vec<u8>> {
    ensure!(
        result.status.success(),
        "Failed to {operation} ({}): {}",
        result.status,
        String::from_utf8_lossy(&result.stderr).trim()
    );
    Ok(result.stdout)
}

#[cfg(test)]
mod tests;
