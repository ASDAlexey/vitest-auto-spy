use super::*;
use serde_json::json;
use tempfile::{TempDir, tempdir};

const TAG: &str = "refs/tags/v1.2.3";
const BASE_MANIFEST: &str = r#"{"name":"vitest-auto-spy","version":"1.2.2"}"#;
const RELEASE_MANIFEST: &str = r#"{"name":"vitest-auto-spy","version":"1.2.3"}"#;

struct Fixture {
    _temp: TempDir,
    repo: std::path::PathBuf,
    remote: std::path::PathBuf,
    artifact: std::path::PathBuf,
    release: Release,
}

impl Fixture {
    fn new() -> Result<Self> {
        let temp = tempdir()?;
        let repo = temp.path().join("repo");
        let remote = temp.path().join("origin.git");
        let artifact = temp.path().join("artifact");
        for path in [&repo, &remote, &artifact] {
            fs::create_dir(path)?;
        }
        git(&repo, ["init", "--initial-branch=master"])?;
        git(&remote, ["init", "--bare", "--initial-branch=master"])?;
        git(&repo, ["config", "user.name", "Release Fixture"])?;
        git(&repo, ["config", "user.email", "release@example.test"])?;
        git(&repo, ["config", "commit.gpgsign", "false"])?;
        git(&repo, ["config", "tag.gpgsign", "false"])?;
        git(
            &repo,
            [
                "remote",
                "add",
                "origin",
                remote.to_str().context("fixture path")?,
            ],
        )?;
        fs::write(repo.join(PACKAGE_JSON), BASE_MANIFEST)?;
        git(&repo, ["add", PACKAGE_JSON])?;
        git(&repo, ["commit", "-m", "fix: correct return value"])?;
        let base = git(&repo, ["rev-parse", "HEAD"])?.trim().to_owned();
        git(&repo, ["push", "origin", "HEAD:refs/heads/master"])?;
        fs::write(repo.join("README.md"), "Package description")?;
        git(&repo, ["add", "README.md"])?;
        git(
            &repo,
            [
                "commit",
                "-m",
                "chore(readme): sync minzip badge with the built bundle [skip ci]",
            ],
        )?;
        fs::write(repo.join(PACKAGE_JSON), RELEASE_MANIFEST)?;
        git(&repo, ["add", PACKAGE_JSON])?;
        git(&repo, ["commit", "-m", "chore(release): 1.2.3 [skip ci]"])?;
        let commit = git(&repo, ["rev-parse", "HEAD"])?.trim().to_owned();
        git(&repo, ["tag", "-am", "Release 1.2.3", "v1.2.3"])?;
        let tag_object = git(&repo, ["rev-parse", TAG])?.trim().to_owned();
        let bundle = artifact.join("release.bundle");
        git(
            &repo,
            [
                "bundle",
                "create",
                bundle.to_str().context("fixture path")?,
                TAG,
                &format!("^{base}"),
            ],
        )?;
        fs::create_dir(temp.path().join("package"))?;
        fs::write(temp.path().join("package/package.json"), RELEASE_MANIFEST)?;
        let tarball = artifact.join("package.tgz");
        checked(
            Command::new("tar")
                .current_dir(temp.path())
                .arg("-czf")
                .arg(&tarball)
                .arg("package/package.json")
                .output()?,
            "create the fixture tarball",
        )?;
        let integrity = format!(
            "sha512-{}",
            STANDARD.encode(Sha512::digest(fs::read(tarball)?))
        );
        fs::write(
            artifact.join("release.json"),
            serde_json::to_vec(&json!({
                "version": "1.2.3", "base": base, "commit": commit, "tag_object": tag_object, "integrity": integrity,
            }))?,
        )?;
        fs::write(artifact.join("release-notes.md"), "Fix the return value.")?;
        Ok(Self {
            _temp: temp,
            repo,
            remote,
            artifact,
            release: Release {
                version: "1.2.3".into(),
                base,
                commit,
                tag_object,
                integrity,
            },
        })
    }

    fn state(&self) -> Result<Refs> {
        remote_refs(&self.repo, &self.release)
    }

    fn push(&self) -> Result<()> {
        push(&self.repo, &self.release)
    }

    fn add_commit(&self, parent: &str) -> Result<String> {
        git(&self.repo, ["checkout", "--detach", parent])?;
        git(
            &self.repo,
            ["commit", "--allow-empty", "-m", "docs: clarify examples"],
        )?;
        Ok(git(&self.repo, ["rev-parse", "HEAD"])?.trim().to_owned())
    }
}

#[test]
fn exact_npm_version_and_integrity_determine_recovery() -> Result<()> {
    let release = Release {
        version: "1.2.3".into(),
        base: String::new(),
        commit: String::new(),
        tag_object: String::new(),
        integrity: "sha512-original".into(),
    };
    let matching =
        r#"{"name":"vitest-auto-spy","version":"1.2.3","dist":{"integrity":"sha512-original"}}"#;
    let packument = r#"{"name":"vitest-auto-spy","versions":{"1.2.2":{}}}"#;
    let missing = registry_packument(&release, "200", packument)?;
    let found = registry_response(&release, "200", matching)?;
    let visible_in_packument =
        format!(r#"{{"name":"vitest-auto-spy","versions":{{"1.2.3":{matching}}}}}"#);
    assert_eq!(
        registry_packument(&release, "200", &visible_in_packument)?,
        Registry::Matching
    );
    let mismatch = registry_packument(
        &release,
        "200",
        &visible_in_packument.replace("sha512-original", "sha512-other"),
    )
    .expect_err("the published tarball must match the original");
    assert!(
        mismatch
            .to_string()
            .contains("dist.integrity does not match")
    );
    assert!(
        registry_packument(
            &release,
            "200",
            r#"{"name":"vitest-auto-spy","versions":{"1.2.3":{}}}"#
        )
        .is_err()
    );
    assert!(registry_packument(&release, "200", r#"{"name":"other","versions":{}}"#).is_err());
    assert!(registry_packument(&release, "200", r#"{"name":"vitest-auto-spy"}"#).is_err());
    assert!(registry_packument(&release, "404", packument).is_err());
    assert!(registry_response(&release, "404", matching).is_err());
    assert_eq!(next(Refs::Unstamped, missing)?, Next::Publish);
    assert_eq!(next(Refs::Unstamped, found)?, Next::Push);
    let stamped = Refs::Stamped {
        at_tip: true,
        newer_tag: false,
    };
    assert!(next(stamped, missing).is_err());
    assert_eq!(
        next(stamped, found)?,
        Next::Finish {
            latest: true,
            pages: true
        }
    );
    assert_eq!(
        next(
            Refs::Stamped {
                at_tip: true,
                newer_tag: true
            },
            found
        )?,
        Next::Finish {
            latest: false,
            pages: false
        }
    );
    assert!(
        registry_response(
            &release,
            "200",
            &matching.replace("sha512-original", "sha512-other")
        )
        .is_err()
    );
    assert!(registry_response(&release, "200", &matching.replace("1.2.3", "1.2.4")).is_err());
    assert!(registry_response(&release, "200", &matching.replace("dist", "other")).is_err());
    assert!(registry_response(&release, "404", "<html>Not Found</html>").is_err());
    for status in ["000", "301", "403", "429", "500", "503"] {
        assert!(registry_response(&release, status, matching).is_err());
    }
    Ok(())
}

#[test]
fn confirmation_waits_through_delayed_npm_visibility() -> Result<()> {
    let mut checks = 0;
    let mut delays = Vec::new();
    confirm_registry(
        "1.2.3",
        || {
            checks += 1;
            Ok(if checks == 8 {
                Registry::Matching
            } else {
                Registry::Missing
            })
        },
        |delay| delays.push(delay.as_secs()),
    )?;
    assert_eq!(checks, 8);
    assert_eq!(delays, [5, 10, 20, 30, 45, 60, 60]);
    Ok(())
}

#[test]
fn confirmation_stops_when_version_remains_missing() {
    let mut checks = 0;
    let mut elapsed = Duration::ZERO;
    let error = confirm_registry(
        "1.2.3",
        || {
            checks += 1;
            Ok(Registry::Missing)
        },
        |delay| elapsed += delay,
    )
    .expect_err("an absent version must not finalize");
    assert_eq!(checks, 13);
    assert_eq!(elapsed, Duration::from_secs(530));
    assert!(error.to_string().contains("vitest-auto-spy@1.2.3"));
}

#[test]
fn confirmation_does_not_retry_a_lookup_error() {
    let error = confirm_registry(
        "1.2.3",
        || bail!("integrity mismatch"),
        |_| panic!("must not wait after a mismatch"),
    )
    .expect_err("a mismatched version must not finalize");
    assert_eq!(error.to_string(), "integrity mismatch");
}

#[test]
fn imports_the_original_objects_and_rejects_a_tampered_tarball_or_base() -> Result<()> {
    let f = Fixture::new()?;
    let checkout = f._temp.path().join("checkout");
    git(
        &f.repo,
        [
            "clone",
            f.remote.to_str().context("fixture path")?,
            checkout.to_str().context("fixture path")?,
        ],
    )?;
    assert!(
        !git_output(&checkout, ["cat-file", "-e", &f.release.commit])?
            .status
            .success()
    );
    let actual = validate_artifact(&checkout, &f.artifact, OsStr::new(&f.release.base))?;
    assert_eq!(actual.commit, f.release.commit);
    assert_eq!(actual.tag_object, f.release.tag_object);
    assert!(
        git_output(&checkout, ["cat-file", "-e", &f.release.commit])?
            .status
            .success()
    );
    assert!(validate_artifact(&checkout, &f.artifact, OsStr::new(&f.release.commit)).is_err());
    fs::write(f.artifact.join("package.tgz"), "another tarball")?;
    assert!(validate_artifact(&checkout, &f.artifact, OsStr::new("")).is_err());
    Ok(())
}

#[test]
fn resumes_after_atomic_push_without_replacing_latest_or_pages_when_master_moves() -> Result<()> {
    let f = Fixture::new()?;
    assert_eq!(f.state()?, Refs::Unstamped);
    git(&f.repo, ["tag", "v1.2.1", &f.release.base])?;
    f.push()?;
    assert_eq!(
        f.state()?,
        Refs::Stamped {
            at_tip: true,
            newer_tag: false
        }
    );
    assert_eq!(
        git(&f.remote, ["rev-parse", MASTER])?.trim(),
        f.release.commit
    );
    assert_eq!(
        git(&f.remote, ["rev-parse", TAG])?.trim(),
        f.release.tag_object
    );
    assert!(
        !git_output(&f.remote, ["show-ref", "--verify", "refs/tags/v1.2.1"])?
            .status
            .success()
    );
    let advanced = f.add_commit(&f.release.commit)?;
    git(&f.repo, ["push", "origin", &format!("{advanced}:{MASTER}")])?;
    assert_eq!(
        next(f.state()?, Registry::Matching)?,
        Next::Finish {
            latest: false,
            pages: false
        }
    );
    Ok(())
}

#[test]
fn atomic_push_leaves_master_unchanged_when_a_conflicting_tag_appears() -> Result<()> {
    let f = Fixture::new()?;
    assert_eq!(f.state()?, Refs::Unstamped);
    git(
        &f.repo,
        ["push", "origin", &format!("{}:{TAG}", f.release.base)],
    )?;
    assert!(f.state().is_err());
    assert!(f.push().is_err());
    assert_eq!(
        git(&f.remote, ["rev-parse", MASTER])?.trim(),
        f.release.base
    );
    assert_eq!(git(&f.remote, ["rev-parse", TAG])?.trim(), f.release.base);
    Ok(())
}

#[test]
fn atomic_push_does_not_create_a_tag_if_master_moves() -> Result<()> {
    let f = Fixture::new()?;
    assert_eq!(f.state()?, Refs::Unstamped);
    let advanced = f.add_commit(&f.release.base)?;
    git(&f.repo, ["push", "origin", &format!("{advanced}:{MASTER}")])?;
    assert!(f.state().is_err());
    assert!(f.push().is_err());
    assert_eq!(git(&f.remote, ["rev-parse", MASTER])?.trim(), advanced);
    assert!(
        !git_output(&f.remote, ["show-ref", "--verify", TAG])?
            .status
            .success()
    );
    git(
        &f.repo,
        ["push", "origin", &format!("{}:{TAG}", f.release.tag_object)],
    )?;
    assert!(f.state().is_err());
    Ok(())
}
