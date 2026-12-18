use anyhow::{Context, Result};
use regex::Regex;
use std::{collections::HashMap, fs, path::Path, sync::LazyLock};

const CORE_PATH: &str = "src/lib/eslint/rules.ts";
const JASMINE_PATH: &str = "src/lib/eslint/jasmine-rules.ts";
const PRESET_PATH: &str = "src/eslint-plugin.ts";
const README: &str = "README.md";
const PLUGIN_EN: &str = "docs-site/utilities/eslint-plugin.md";
const PLUGIN_RU: &str = "docs-site/ru/utilities/eslint-plugin.md";
const AGENT_DOC: &str = "agent-docs/eslint.md";
const RULES_EN: &str = "docs-site/utilities/eslint-rules.md";
const RULES_RU: &str = "docs-site/ru/utilities/eslint-rules.md";
const NUMBER: &str = r"(\d+|[A-Za-zА-Яа-яЁё]+(?:[- ][A-Za-zА-Яа-яЁё]+)?)";

static ENTRY: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"^ {2}(?:'([a-z-]+)'|\[`\$\{PLUGIN_NAME\}/([a-z-]+)`\]): *'?([a-zA-Z]+)'?,")
        .expect("valid rule entry pattern")
});
static RULE_NAME: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"`([a-z]+(?:-[a-z]+)+)`").expect("valid rule name pattern"));
static RULE_IMPORT: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?m)^import \{ ([A-Za-z, ]+) \} from '\./([a-z-]+)';\r?$")
        .expect("valid local rule import pattern")
});
static RULE_DEFINITION: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(
        r"(?ms)^(?:export )?const (\w+)(?:: RuleModule)? = defineRule\(\{\r?\n(.*?)^\}\);\r?$",
    )
    .expect("valid rule definition pattern")
});
static FIXABLE: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?m)^ {2}fixable: ([^,\r\n]+),").expect("valid fixable option pattern")
});
static LEVEL_TWO_HEADING: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(?m)^## (.+)\r?$").expect("valid catalog heading pattern"));
static TABLE_SEPARATOR: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"^\|(?:[ \t]*:?-+:?[ \t]*\|)+[ \t]*$").expect("valid table separator pattern")
});
static RULE_ROW: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"^\|[ \t]*\[`([a-z0-9]+(?:-[a-z0-9]+)+)`\](?:\([^)]+\)|\[[^\]]+\])[ \t]*\|")
        .expect("valid catalog row pattern")
});
static NUMBER_SEPARATOR: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"[-\s]+").expect("valid number separator pattern"));

const EN_UNITS: &[&str] = &[
    "zero",
    "one",
    "two",
    "three",
    "four",
    "five",
    "six",
    "seven",
    "eight",
    "nine",
    "ten",
    "eleven",
    "twelve",
    "thirteen",
    "fourteen",
    "fifteen",
    "sixteen",
    "seventeen",
    "eighteen",
    "nineteen",
];
const EN_TENS: &[&str] = &[
    "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety",
];

struct Counts {
    total: usize,
    core: usize,
    error: usize,
    warn: usize,
    typed: usize,
    autofix: usize,
}

struct RegisteredRule<'a> {
    name: &'a str,
    typed: bool,
    autofix: bool,
}

#[derive(Clone, Copy)]
enum Expected {
    Total,
    Core,
    Error,
    Warn,
    FileOnly,
    Typed,
    Autofix,
}
use Expected::{Autofix, Core, Error, FileOnly, Total, Typed, Warn};

struct Claim(&'static str, &'static [Expected]);

const CATALOGS: &[(&str, &str)] = &[
    (README, "ESLint plugin"),
    (PLUGIN_EN, "Rules"),
    (PLUGIN_RU, "Правила {#rules}"),
];

const SURFACES: &[(&str, &[Claim])] = &[
    (
        README,
        &[
            Claim("has @N lint rules", &[Total]),
            Claim("@N rules fix with `--fix`", &[Autofix]),
            Claim(
                "In `recommended`, @N rules are `error` and @N are `warn`",
                &[Error, Warn],
            ),
        ],
    ),
    (
        "docs-site/index.md",
        &[Claim("<dt>Lint rules</dt><dd>@N</dd>", &[Total])],
    ),
    (
        "docs-site/ru/index.md",
        &[Claim("<dt>Правила линтера</dt><dd>@N</dd>", &[Total])],
    ),
    (
        PLUGIN_EN,
        &[
            Claim(
                "all @N rules: @N at `error`, @N at `warn`",
                &[Total, Error, Warn],
            ),
            Claim("all @N rules at `error`", &[Total]),
            Claim("The recommended preset treats @N rules as errors", &[Error]),
            Claim(r"@N rules are `warn`\.", &[Warn]),
            Claim("the @N core rules work", &[Core]),
            Claim("all @N rules; set", &[Total]),
            Claim("All @N rules apply", &[Total]),
            Claim("The @N `warn` rules are already warnings", &[Warn]),
            Claim("The @N `warn` rules are graded", &[Warn]),
            Claim(
                "@N of the @N rules rewrite code under `--fix`",
                &[Autofix, Total],
            ),
            Claim("@N rules read only the file itself", &[FileOnly]),
            Claim("@N rules read TypeScript types", &[Typed]),
        ],
    ),
    (
        PLUGIN_RU,
        &[
            Claim(
                "все @N правил[оа]?: @N на `error`, @N на `warn`",
                &[Total, Error, Warn],
            ),
            Claim("все @N правил[оа]? на `error`", &[Total]),
            Claim("В рекомендуемой конфигурации @N правил", &[Error]),
            Claim("@N правил[оа]? стоят на `warn`", &[Warn]),
            Claim("работают @N основных правил", &[Core]),
            Claim("все @N правил[оа]?; поставьте", &[Total]),
            Claim("Действует @N правил", &[Total]),
            Claim("@N правил[оа]? на `warn` и так", &[Warn]),
            Claim("@N правил[оа]? на `warn` выбраны", &[Warn]),
            Claim(
                "@N из @N правил[оа]? переписывают код под `--fix`",
                &[Autofix, Total],
            ),
            Claim("@N правил[оа]? читают только сам файл", &[FileOnly]),
            Claim("@N правил[оа]? читают типы TypeScript", &[Typed]),
        ],
    ),
    (
        RULES_EN,
        &[
            Claim("## The @N rules", &[Total]),
            Claim(r"\*\*@N rules? uses? type information:\*\*", &[Typed]),
        ],
    ),
    (
        RULES_RU,
        &[
            Claim(r"## @N правил[оа]? \{", &[Total]),
            Claim(
                r"\*\*@N правил[оа]? использу[ею]т информацию о типах:\*\*",
                &[Typed],
            ),
        ],
    ),
    (
        "docs-site/comparison.md",
        &[Claim(r"\[@N ESLint rules\]", &[Total])],
    ),
    (
        "docs-site/ru/comparison.md",
        &[Claim(r"\[@N правил[оа]? ESLint\]", &[Total])],
    ),
    (
        AGENT_DOC,
        &[
            Claim(r"@N rules, \*\*every one an `error` except", &[Total]),
            Claim("The @N `warn`s do not rank", &[Warn]),
            Claim("@N are syntactic;", &[FileOnly]),
        ],
    ),
    (
        "skills/vitest-auto-spy/SKILL.md",
        &[Claim("The @N rules in", &[Total])],
    ),
];

const WARN_LISTS: &[(&str, &str, &str)] = &[
    (PLUGIN_EN, r"rules are `warn`\.", "\n\nA rule"),
    (PLUGIN_RU, r"правил[оа]? стоят на `warn`", "\n\nПравило,"),
    (AGENT_DOC, "every one an `error` except", "**;"),
];

const TYPED_LISTS: &[(&str, &str, &str)] = &[
    (
        PLUGIN_EN,
        "rules? reads? TypeScript types:",
        ". Without type",
    ),
    (PLUGIN_RU, "читают типы TypeScript:", ". Без информации"),
    (
        RULES_EN,
        r"rules? uses? type information:\*\*",
        ". Without it",
    ),
    (
        RULES_RU,
        r"использу[ею]т информацию о типах:\*\*",
        ". Без неё",
    ),
    (AGENT_DOC, "are syntactic;", "read types"),
];

pub(crate) fn check(root: &Path) -> Result<bool> {
    let core_source = read(root, CORE_PATH)?;
    let core_rules = registered_rules(root, &core_source, CORE_PATH, "export const rules:")?;
    let jasmine_source = read(root, JASMINE_PATH)?;
    let jasmine_rules = registered_rules(
        root,
        &jasmine_source,
        JASMINE_PATH,
        "export const jasmineRules:",
    )?;
    let rules = core_rules.iter().chain(&jasmine_rules);
    let rule_names: Vec<_> = rules.clone().map(|rule| rule.name).collect();
    let typed_rules: Vec<_> = rules
        .clone()
        .filter(|rule| rule.typed)
        .map(|rule| rule.name)
        .collect();
    let core = core_rules.len();
    let jasmine = jasmine_rules.len();
    let preset_source = read(root, PRESET_PATH)?;
    let recommended = object_entries(&preset_source, PRESET_PATH, "const recommendedRules:")?;
    let warn_rules: Vec<_> = recommended
        .iter()
        .filter(|(_, value)| *value == "warn")
        .map(|(name, _)| *name)
        .collect();
    let counts = Counts {
        total: core + jasmine,
        core,
        error: recommended
            .iter()
            .filter(|(_, value)| *value == "error")
            .count(),
        warn: warn_rules.len(),
        typed: typed_rules.len(),
        autofix: rules.filter(|rule| rule.autofix).count(),
    };

    let mut problems = Vec::new();
    for &(path, claims) in SURFACES {
        let text = read(root, path)?;
        for claim in claims {
            check_claim(path, &text, claim, &counts, &mut problems)?;
        }
        if let Some(&(_, heading)) = CATALOGS.iter().find(|&&(catalog, _)| catalog == path) {
            check_catalog(path, &text, heading, &rule_names, &mut problems);
        }
    }
    for &(path, start, end) in TYPED_LISTS {
        check_typed_list(
            path,
            &read(root, path)?,
            start,
            end,
            &typed_rules,
            &mut problems,
        )?;
    }
    for &(path, start, end) in WARN_LISTS {
        let text = read(root, path)?;
        check_warn_list(
            path,
            &named_between(&text, start, end)?,
            &warn_rules,
            &mut problems,
        );
    }

    if problems.is_empty() {
        println!(
            "check-rule-counts: {} rules ({} core, {jasmine} jasmine), recommended {} error / {} warn, {} autofix",
            counts.total, counts.core, counts.error, counts.warn, counts.autofix
        );
        Ok(true)
    } else {
        for problem in problems {
            eprintln!("check-rule-counts: {problem}");
        }
        Ok(false)
    }
}

fn read(root: &Path, path: &str) -> Result<String> {
    fs::read_to_string(root.join(path))
        .with_context(|| format!("check-rule-counts: cannot read {path}"))
}

fn object_entries<'a>(
    source: &'a str,
    path: &str,
    declaration: &str,
) -> Result<Vec<(&'a str, &'a str)>> {
    let start = source
        .find(declaration)
        .with_context(|| format!("check-rule-counts: {path} no longer declares `{declaration}`"))?;
    let body = &source[start..];
    // A missing terminator uses the same slice end as JavaScript's slice(start, -1).
    let end = body.find("\n};").unwrap_or_else(|| {
        body.char_indices()
            .next_back()
            .map_or(0, |(index, _)| index)
    });
    Ok(body[..end]
        .split(['\n', '\r', '\u{2028}', '\u{2029}'])
        .filter_map(|line| ENTRY.captures(line))
        .map(|entry| {
            let name = entry
                .get(1)
                .or_else(|| entry.get(2))
                .expect("rule name capture");
            (
                name.as_str(),
                entry.get(3).expect("rule value capture").as_str(),
            )
        })
        .collect())
}

fn registered_rules<'a>(
    root: &Path,
    registry: &'a str,
    path: &str,
    declaration: &str,
) -> Result<Vec<RegisteredRule<'a>>> {
    let imports: HashMap<_, _> = RULE_IMPORT
        .captures_iter(registry)
        .flat_map(|entry| {
            let (_, [bindings, module]) = entry.extract();
            bindings.split(", ").map(move |binding| (binding, module))
        })
        .collect();
    object_entries(registry, path, declaration)?
        .into_iter()
        .map(|(name, binding)| {
            let imported;
            let (source, source_path) = if let Some(module) = imports.get(binding) {
                let module_path = format!("src/lib/eslint/{module}.ts");
                imported = read(root, &module_path)?;
                (imported.as_str(), module_path)
            } else {
                (registry, path.to_owned())
            };
            let definition = RULE_DEFINITION
                .captures_iter(source)
                .map(|entry| entry.extract::<2>().1)
                .find_map(|[candidate, options]| (candidate == binding).then_some(options))
                .with_context(|| {
                    format!("check-rule-counts: {source_path}: no defineRule declaration for `{binding}` (`{name}`)")
                })?;
            let autofix = match FIXABLE.captures(definition).as_ref().map(|entry| &entry[1]) {
                None | Some("false") => false,
                Some("true") => true,
                Some(value) => anyhow::bail!(
                    "check-rule-counts: {source_path}: unsupported `fixable` option `{value}` for `{binding}`"
                ),
            };
            // Direct type reads can live in functions alongside the rule definition.
            let typed = source.lines().map(str::trim_start).any(|line| {
                line.starts_with("const ")
                    && (line.ends_with(" = context.sourceCode.parserServices;")
                        || line.contains(" = checkerServices<"))
            });
            Ok(RegisteredRule { name, typed, autofix })
        })
        .collect()
}

fn number_word(word: &str) -> Option<usize> {
    let russian = match word {
        "один" | "одно" | "одна" => 1,
        "два" | "две" => 2,
        "три" => 3,
        "четыре" => 4,
        "пять" => 5,
        "шесть" => 6,
        "семь" => 7,
        "восемь" => 8,
        "девять" => 9,
        "десять" => 10,
        "одиннадцать" => 11,
        "двенадцать" => 12,
        "тринадцать" => 13,
        "четырнадцать" => 14,
        "пятнадцать" => 15,
        "шестнадцать" => 16,
        "семнадцать" => 17,
        "восемнадцать" => 18,
        "девятнадцать" => 19,
        "двадцать" => 20,
        "тридцать" => 30,
        "сорок" => 40,
        "пятьдесят" => 50,
        "шестьдесят" => 60,
        "семьдесят" => 70,
        "восемьдесят" => 80,
        "девяносто" => 90,
        _ => {
            return EN_UNITS.iter().position(|&unit| unit == word).or_else(|| {
                EN_TENS
                    .iter()
                    .position(|&ten| ten == word)
                    .map(|index| (index + 2) * 10)
            });
        }
    };
    Some(russian)
}

fn to_number(text: &str) -> f64 {
    NUMBER_SEPARATOR
        .split(&text.trim().to_lowercase())
        .try_fold(0.0, |sum, part| {
            let value = if !part.is_empty() && part.bytes().all(|byte| byte.is_ascii_digit()) {
                part.parse::<f64>().ok()?
            } else {
                number_word(part)? as f64
            };
            Some(sum + value)
        })
        .unwrap_or(f64::NAN)
}

fn find_section<'a>(text: &'a str, start: &str, end: &str) -> Result<Option<(usize, &'a str)>> {
    let Some(start) = Regex::new(start)?.find(text) else {
        return Ok(None);
    };
    let tail = &text[start.start()..];
    Ok(Some((
        start.start(),
        &tail[..tail.find(end).unwrap_or(tail.len())],
    )))
}

fn rule_names(section: &str) -> Vec<&str> {
    RULE_NAME
        .captures_iter(section)
        .map(|entry| entry.extract::<1>().1[0])
        .collect()
}

fn named_between<'a>(text: &'a str, start: &str, end: &str) -> Result<Vec<&'a str>> {
    Ok(find_section(text, start, end)?.map_or_else(Vec::new, |(_, section)| rule_names(section)))
}

fn line_at(text: &str, offset: usize) -> usize {
    1 + text.as_bytes()[..offset]
        .iter()
        .filter(|&&byte| byte == b'\n')
        .count()
}

fn catalog_rows(section: &str) -> Vec<&str> {
    let mut rows = Vec::new();
    let mut lines = section.lines().peekable();
    let mut in_table = false;
    while let Some(line) = lines.next() {
        if !line.starts_with('|') {
            in_table = false;
        } else if lines
            .peek()
            .is_some_and(|line| TABLE_SEPARATOR.is_match(line))
        {
            lines.next();
            in_table = true;
        } else if in_table {
            rows.extend(RULE_ROW.captures(line).map(|row| row.extract::<1>().1[0]));
        }
    }
    rows
}

fn check_catalog(
    path: &str,
    text: &str,
    heading: &str,
    expected: &[&str],
    problems: &mut Vec<String>,
) {
    let mut headings = LEVEL_TWO_HEADING.captures_iter(text);
    let Some(start) = headings.find(|entry| entry[1].trim_end() == heading) else {
        problems.push(format!("{path}: no `## {heading}` rule catalog section"));
        return;
    };
    let start = start.get(0).expect("full heading match");
    let end = headings.next().map_or(text.len(), |entry| {
        entry.get(0).expect("full heading match").start()
    });
    let listed = catalog_rows(&text[start.end()..end]);
    check_rule_list(
        &format!("{path}:{}", line_at(text, start.start())),
        "rule catalog",
        &listed,
        expected,
        "which are not registered rules",
        problems,
    );
}

fn check_typed_list(
    path: &str,
    text: &str,
    start: &str,
    end: &str,
    typed_rules: &[&str],
    problems: &mut Vec<String>,
) -> Result<()> {
    let Some((offset, section)) = find_section(text, start, end)? else {
        problems.push(format!("{path}: no type-aware rule list matches /{start}/; the prose moved, so point this check at it again"));
        return Ok(());
    };
    let location = format!("{path}:{}", line_at(text, offset));
    if offset + section.len() == text.len() {
        problems.push(format!(
            "{location}: the type-aware rule list no longer ends at `{end}`; point this check at it again"
        ));
        return Ok(());
    }
    check_rule_list(
        &location,
        "type-aware list",
        &rule_names(section),
        typed_rules,
        "which read no type information",
        problems,
    );
    Ok(())
}

fn claim_pattern(pattern: &str) -> Result<(String, Regex)> {
    let source = pattern.replace("@N", NUMBER);
    let regex = Regex::new(&source.replace(r"\d", "[0-9]"))?;
    Ok((source, regex))
}

impl Expected {
    fn resolve(self, counts: &Counts) -> f64 {
        (match self {
            Total => counts.total,
            Core => counts.core,
            Error => counts.error,
            Warn => counts.warn,
            FileOnly => counts.total - counts.typed,
            Typed => counts.typed,
            Autofix => counts.autofix,
        }) as f64
    }
}

fn check_claim(
    path: &str,
    text: &str,
    claim: &Claim,
    counts: &Counts,
    problems: &mut Vec<String>,
) -> Result<()> {
    let (source, regex) = claim_pattern(claim.0)?;
    let expected = claim
        .1
        .iter()
        .map(|item| item.resolve(counts))
        .collect::<Vec<_>>();
    let mut matches = regex.captures_iter(text).peekable();
    if matches.peek().is_none() {
        problems.push(format!("{path}: no sentence matches /{source}/; the prose moved, so point this check at it again"));
    }
    for entry in matches {
        let start = entry.get(0).expect("full claim match").start();
        let line = line_at(text, start);
        for (index, &want) in expected.iter().enumerate() {
            let stated = &entry[index + 1];
            if to_number(stated) != want {
                let want = if want == f64::NEG_INFINITY {
                    "-Infinity".to_owned()
                } else {
                    want.to_string()
                };
                problems.push(format!(
                    "{path}:{line}: states \"{stated}\", the source gives {want}"
                ));
            }
        }
    }
    Ok(())
}

fn check_warn_list(path: &str, listed: &[&str], warn_rules: &[&str], problems: &mut Vec<String>) {
    check_rule_list(
        path,
        "warn list",
        listed,
        warn_rules,
        "which configs.recommended does not set to warn",
        problems,
    );
}

fn check_rule_list(
    location: &str,
    list: &str,
    listed: &[&str],
    expected: &[&str],
    outsider: &str,
    problems: &mut Vec<String>,
) {
    let missing: Vec<_> = expected
        .iter()
        .copied()
        .filter(|name| !listed.contains(name))
        .collect();
    let extra: Vec<_> = listed
        .iter()
        .copied()
        .filter(|name| !expected.contains(name))
        .collect();
    if !missing.is_empty() {
        problems.push(format!(
            "{location}: the {list} leaves out {}",
            missing.join(", ")
        ));
    }
    if !extra.is_empty() {
        problems.push(format!(
            "{location}: the {list} names {}, {outsider}",
            extra.join(", ")
        ));
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_registry_and_preset_entries_only_inside_the_object() -> Result<()> {
        let text = "  'before-object': ignored,\nexport const rules: Rules = {\n  'core-rule': coreRule,\r\n  [`${PLUGIN_NAME}/warn-rule`]: 'warn',\u{2028}  [`${PLUGIN_NAME}/error-rule`]: 'error',\n   'wrong-indent': ignored,\n  'rule2': ignored,\n};\n  'after-object': ignored,\n";
        assert_eq!(
            object_entries(text, CORE_PATH, "export const rules:")?,
            [
                ("core-rule", "coreRule"),
                ("warn-rule", "warn"),
                ("error-rule", "error"),
            ]
        );
        assert_eq!(
            object_entries(
                "const recommendedRules:\n  'first-rule': 'warn',\n  'last-rule': 'warn',",
                PRESET_PATH,
                "const recommendedRules:"
            )?,
            [("first-rule", "warn")]
        );
        assert_eq!(
            object_entries(text, JASMINE_PATH, "export const jasmineRules:")
                .expect_err("missing declaration")
                .to_string(),
            "check-rule-counts: src/lib/eslint/jasmine-rules.ts no longer declares `export const jasmineRules:`"
        );
        Ok(())
    }

    #[test]
    fn parses_digits_and_english_and_russian_number_words() {
        for (text, expected) in [
            ("64", 64.0),
            ("007", 7.0),
            ("Zero", 0.0),
            ("nineteen", 19.0),
            ("Forty-six", 46.0),
            ("ninety nine", 99.0),
            ("ШЕСТЬДЕСЯТ ОДНА", 61.0),
            ("сорок две", 42.0),
            ("двадцать-одно", 21.0),
            ("девяносто один", 91.0),
        ] {
            assert_eq!(to_number(text), expected, "{text}");
        }
        for text in ["", "unknown", "-three", "один unknown", "١", "ноль"] {
            assert!(to_number(text).is_nan(), "{text}");
        }
    }

    #[test]
    fn checks_every_claim_match_and_reports_missing_prose() -> Result<()> {
        let mut problems = Vec::new();
        let counts = Counts {
            total: 3,
            core: 2,
            error: 1,
            warn: 2,
            typed: 1,
            autofix: 1,
        };
        let text = "starts here\nall three rules: one at `error`, two at `warn`\nall 4 rules: two at `error`, two at `warn`\n";
        check_claim(PLUGIN_EN, text, &SURFACES[3].1[0], &counts, &mut problems)?;
        check_claim(
            PLUGIN_EN,
            text,
            &Claim("missing @N counts", &[Total]),
            &counts,
            &mut problems,
        )?;
        assert_eq!(
            problems,
            [
                format!("{PLUGIN_EN}:3: states \"4\", the source gives 3"),
                format!("{PLUGIN_EN}:3: states \"two\", the source gives 1"),
                format!(
                    "{PLUGIN_EN}: no sentence matches /missing {NUMBER} counts/; the prose moved, so point this check at it again"
                ),
            ]
        );
        Ok(())
    }

    #[test]
    fn reads_type_aware_rules_from_registered_source_modules() -> Result<()> {
        let root = tempfile::tempdir()?;
        let rule_dir = root.path().join("src/lib/eslint");
        fs::create_dir_all(&rule_dir)?;
        for (module, source) in [
            (
                "parser-rule",
                "const services = context.sourceCode.parserServices;\nexport const parserRule: RuleModule = defineRule({\n  fixable: true,\n});",
            ),
            (
                "checker-rule",
                "const services = checkerServices<Checker>(context, methods);\nexport const checkerRule = defineRule({\n});",
            ),
            (
                "syntax-rule",
                "const services = optionalTypeInfo(context);\nexport const syntaxRule = defineRule({\n});",
            ),
        ] {
            fs::write(rule_dir.join(format!("{module}.ts")), source)?;
        }
        let registry = "\
import { parserRule, unusedRule } from './parser-rule';
import { checkerRule } from './checker-rule';
import { syntaxRule } from './syntax-rule';
export const rules: Rules = {
  'parser-rule': parserRule,
  'syntax-rule': syntaxRule,
  'checker-rule': checkerRule,
};";
        let rules = registered_rules(root.path(), registry, CORE_PATH, "export const rules:")?;
        assert_eq!(
            rules
                .iter()
                .filter(|rule| rule.typed)
                .map(|rule| rule.name)
                .collect::<Vec<_>>(),
            ["parser-rule", "checker-rule"]
        );
        assert!(rules[0].autofix);
        let registry = registry.replace(
            "import { parserRule, unusedRule } from './parser-rule';",
            "",
        );
        assert!(
            registered_rules(root.path(), &registry, CORE_PATH, "export const rules:")
                .err()
                .expect("missing rule definition")
                .to_string()
                .contains("no defineRule declaration for `parserRule`")
        );
        Ok(())
    }

    #[test]
    fn counts_autofixes_only_on_the_registered_bindings_in_a_shared_module() -> Result<()> {
        let registry = "\
const noFixRule = defineRule({\r
  hasSuggestions: true,\r
});\r
const unusedRule = defineRule({
  fixable: true,
});
const fixRule = defineRule({
  fixable: true,
});
const disabledFixRule = defineRule({
  fixable: false,
});
export const jasmineRules: Rules = {
  'no-fix-rule': noFixRule,
  'fix-rule': fixRule,
  'disabled-fix-rule': disabledFixRule,
};";
        let rules = registered_rules(
            Path::new("."),
            registry,
            JASMINE_PATH,
            "export const jasmineRules:",
        )?;
        assert_eq!(rules.len(), 3);
        assert_eq!(
            rules
                .iter()
                .filter(|rule| rule.autofix)
                .map(|rule| rule.name)
                .collect::<Vec<_>>(),
            ["fix-rule"]
        );
        let registry = registry.replace("fixable: false", "fixable: unknownValue");
        assert!(
            registered_rules(
                Path::new("."),
                &registry,
                JASMINE_PATH,
                "export const jasmineRules:"
            )
            .err()
            .expect("unsupported fixable option")
            .to_string()
            .contains("unsupported `fixable` option `unknownValue` for `disabledFixRule`")
        );
        Ok(())
    }

    #[test]
    fn rejects_stale_autofix_claims_on_all_catalog_surfaces() -> Result<()> {
        let counts = Counts {
            total: 62,
            core: 58,
            error: 47,
            warn: 15,
            typed: 5,
            autofix: 9,
        };
        for (path, current, stale) in [
            (README, "Nine rules fix with `--fix`", "Eight"),
            (
                PLUGIN_EN,
                "Nine of the 62 rules rewrite code under `--fix`",
                "8",
            ),
            (
                PLUGIN_RU,
                "Девять из 62 правил переписывают код под `--fix`",
                "Восемь",
            ),
        ] {
            let claim = SURFACES
                .iter()
                .find(|&&(surface, _)| surface == path)
                .expect("documented surface")
                .1
                .iter()
                .find(|claim| claim.1.first().is_some_and(|item| matches!(item, Autofix)))
                .expect("autofix claim");
            let mut problems = Vec::new();
            check_claim(path, current, claim, &counts, &mut problems)?;
            assert!(problems.is_empty(), "{problems:?}");
            let (_, rest) = current.split_once(' ').expect("count and prose");
            check_claim(
                path,
                &format!("intro\n{stale} {rest}"),
                claim,
                &counts,
                &mut problems,
            )?;
            assert_eq!(
                problems,
                [format!("{path}:2: states \"{stale}\", the source gives 9")]
            );
        }
        Ok(())
    }

    #[test]
    fn detects_missing_catalog_rows_even_when_the_rule_is_mentioned_elsewhere() {
        for &(path, heading) in CATALOGS {
            let text = format!(
                "## Introduction\n\n## {heading}\n\n### Topic\n\n`absent-rule` also applies.\n\n| Rule | Notes |\n| --- | --- |\n| [`present-rule`](#present-rule) | Mentions [`absent-rule`](#absent-rule). |\n\n| [`absent-rule`](#absent-rule) | Stray row. |\n\n## Another section\n\n| Rule | Notes |\n| --- | --- |\n| [`absent-rule`](#absent-rule) | Not a catalog row. |\n"
            );
            let rules = ["present-rule", "absent-rule"];
            let mut problems = Vec::new();
            check_catalog(
                path,
                &text.replace("## Another section", "### Another topic"),
                heading,
                &rules,
                &mut problems,
            );
            assert!(problems.is_empty(), "{problems:?}");
            check_catalog(path, &text, heading, &rules, &mut problems);
            assert_eq!(
                problems,
                [format!("{path}:3: the rule catalog leaves out absent-rule")]
            );
        }
    }

    #[test]
    fn reports_unknown_catalog_rows_and_a_missing_section() {
        let mut problems = Vec::new();
        let text = "## ESLint plugin\r\n\r\n| Rule | Notes |\r\n| --- | --- |\r\n| [`unknown-rule`][rule-link] | Not registered. |\r\n\r\n[rule-link]: #unknown-rule\r\n";
        check_catalog(README, text, "ESLint plugin", &[], &mut problems);
        check_catalog(PLUGIN_EN, text, "Rules", &[], &mut problems);
        assert_eq!(
            problems,
            [
                format!(
                    "{README}:1: the rule catalog names unknown-rule, which are not registered rules"
                ),
                format!("{PLUGIN_EN}: no `## Rules` rule catalog section"),
            ]
        );
    }

    #[test]
    fn rejects_consistent_but_wrong_type_aware_and_file_only_counts() -> Result<()> {
        let counts = Counts {
            total: 5,
            core: 4,
            error: 3,
            warn: 2,
            typed: 2,
            autofix: 1,
        };
        let mut problems = Vec::new();
        for (path, text) in [
            (
                PLUGIN_EN,
                "two rules read only the file itself; three rules read TypeScript types",
            ),
            (
                PLUGIN_RU,
                "два правила читают только сам файл; три правила читают типы TypeScript",
            ),
            (
                AGENT_DOC,
                "two are syntactic; `read-type`, `other-type`, `extra-rule` read types",
            ),
        ] {
            let (_, claims) = SURFACES
                .iter()
                .find(|&&(surface, _)| path == surface)
                .expect("documented surface");
            for claim in claims
                .iter()
                .filter(|claim| matches!(claim.1, [FileOnly] | [Typed]))
            {
                check_claim(path, text, claim, &counts, &mut problems)?;
            }
        }
        assert_eq!(
            problems,
            [
                format!("{PLUGIN_EN}:1: states \"two\", the source gives 3"),
                format!("{PLUGIN_EN}:1: states \"three\", the source gives 2"),
                format!("{PLUGIN_RU}:1: states \"два\", the source gives 3"),
                format!("{PLUGIN_RU}:1: states \"три\", the source gives 2"),
                format!("{AGENT_DOC}:1: states \"two\", the source gives 3"),
            ]
        );
        Ok(())
    }

    #[test]
    fn reports_missing_and_extra_warn_names_in_original_order() -> Result<()> {
        let text = "`before-start` rules are `warn`. `live-rule`, `extra-rule`, `extra-rule`, `word`\n\nA rule `after-end`";
        let (path, start, end) = WARN_LISTS[0];
        let names = named_between(text, start, end)?;
        assert_eq!(names, ["live-rule", "extra-rule", "extra-rule"]);
        assert!(named_between(text, "missing start", end)?.is_empty());
        assert_eq!(
            named_between(text, start, "missing end")?.last(),
            Some(&"after-end")
        );
        let mut problems = Vec::new();
        check_warn_list(
            path,
            &names,
            &["second-rule", "live-rule", "first-rule"],
            &mut problems,
        );
        assert_eq!(
            problems,
            [
                format!("{path}: the warn list leaves out second-rule, first-rule"),
                format!(
                    "{path}: the warn list names extra-rule, extra-rule, which configs.recommended does not set to warn"
                ),
            ]
        );
        Ok(())
    }

    #[test]
    fn checks_the_typed_rule_sentence_on_the_rules_pages() -> Result<()> {
        let counts = Counts {
            total: 5,
            core: 4,
            error: 3,
            warn: 2,
            typed: 5,
            autofix: 1,
        };
        let mut problems = Vec::new();
        for (path, text) in [
            (
                RULES_EN,
                "intro\n- **Four rules use type information:** [`a-rule`](#a-rule).",
            ),
            (
                RULES_RU,
                "- **Пять правил используют информацию о типах:** [`a-rule`](#a-rule).",
            ),
            (
                RULES_RU,
                "- **Четыре правила используют информацию о типах:**",
            ),
        ] {
            let (_, claims) = SURFACES
                .iter()
                .find(|&&(surface, _)| path == surface)
                .expect("documented surface");
            for claim in claims.iter().filter(|claim| matches!(claim.1, [Typed])) {
                check_claim(path, text, claim, &counts, &mut problems)?;
            }
        }
        assert_eq!(
            problems,
            [
                format!("{RULES_EN}:2: states \"Four\", the source gives 5"),
                format!("{RULES_RU}:1: states \"Четыре\", the source gives 5"),
            ]
        );
        Ok(())
    }

    #[test]
    fn reports_typed_list_drift_with_file_and_line() -> Result<()> {
        let typed = ["first-rule", "second-rule", "third-rule"];
        let list = |path: &str| {
            TYPED_LISTS
                .iter()
                .find(|&&(surface, _, _)| surface == path)
                .copied()
                .expect("typed list surface")
        };
        let mut problems = Vec::new();
        let (path, start, end) = list(RULES_EN);
        let text = "`before-list`\n- **Three rules use type information:** [`first-rule`](#first-rule),\n  [`extra-rule`](#extra-rule) and [`third-rule`](#third-rule). Without it,\n  `second-rule` still runs.";
        check_typed_list(path, text, start, end, &typed, &mut problems)?;
        let (path, start, end) = list(RULES_RU);
        let text = "- **Три правила используют информацию о типах:**\n  [`first-rule`](#first-rule), [`second-rule`](#second-rule) и\n  [`third-rule`](#third-rule). Без неё `extra-rule` молчит.";
        check_typed_list(path, text, start, end, &typed, &mut problems)?;
        check_typed_list(path, "nothing here", start, end, &typed, &mut problems)?;
        check_typed_list(
            path,
            "\n\nтри правила используют информацию о типах:** [`first-rule`]",
            start,
            end,
            &typed,
            &mut problems,
        )?;
        let (path, start, end) = list(AGENT_DOC);
        check_typed_list(
            path,
            "Two are syntactic; `first-rule`, `second-rule` and `third-rule` read types.",
            start,
            end,
            &typed,
            &mut problems,
        )?;
        assert_eq!(
            problems,
            [
                format!("{RULES_EN}:2: the type-aware list leaves out second-rule"),
                format!(
                    "{RULES_EN}:2: the type-aware list names extra-rule, which read no type information"
                ),
                format!(
                    "{RULES_RU}: no type-aware rule list matches /{start_ru}/; the prose moved, so point this check at it again",
                    start_ru = list(RULES_RU).1
                ),
                format!(
                    "{RULES_RU}:3: the type-aware rule list no longer ends at `. Без неё`; point this check at it again"
                ),
            ]
        );
        Ok(())
    }
}
