use anyhow::{Context, Result};
use regex::Regex;
use std::{collections::HashMap, fs, path::Path, sync::LazyLock};

const CORE_PATH: &str = "src/lib/eslint/rules.ts";
const JASMINE_PATH: &str = "src/lib/eslint/jasmine-rules.ts";
const PRESET_PATH: &str = "src/eslint-plugin.ts";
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
}

#[derive(Clone, Copy)]
enum Expected {
    Total,
    Core,
    Error,
    Warn,
    FileOnly,
    Typed,
}
use Expected::{Core, Error, FileOnly, Total, Typed, Warn};

struct Claim(&'static str, &'static [Expected]);

const SURFACES: &[(&str, &[Claim])] = &[
    (
        "README.md",
        &[
            Claim("has @N lint rules", &[Total]),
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
            Claim("of the @N rules rewrite", &[Total]),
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
            Claim("из @N правил[оа]? переписывают", &[Total]),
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
    let core_rules = object_entries(&core_source, CORE_PATH, "export const rules:")?;
    let core = core_rules.len();
    let typed_rules = typed_rule_names(root, &core_source, &core_rules)?;
    let jasmine_source = read(root, JASMINE_PATH)?;
    let jasmine =
        object_entries(&jasmine_source, JASMINE_PATH, "export const jasmineRules:")?.len();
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
    };

    let mut problems = Vec::new();
    for &(path, claims) in SURFACES {
        let text = read(root, path)?;
        for claim in claims {
            check_claim(path, &text, claim, &counts, &mut problems)?;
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
            "check-rule-counts: {} rules ({} core, {jasmine} jasmine), recommended {} error / {} warn",
            counts.total, counts.core, counts.error, counts.warn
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

fn typed_rule_names<'a>(
    root: &Path,
    registry: &str,
    rules: &[(&'a str, &str)],
) -> Result<Vec<&'a str>> {
    let imports: HashMap<_, _> = RULE_IMPORT
        .captures_iter(registry)
        .flat_map(|entry| {
            let (_, [bindings, module]) = entry.extract();
            bindings.split(", ").map(move |binding| (binding, module))
        })
        .collect();
    let mut typed = Vec::new();
    for &(name, binding) in rules {
        let module = imports.get(binding).with_context(|| {
            format!("check-rule-counts: {CORE_PATH} no longer imports `{binding}` for `{name}`")
        })?;
        let source = read(root, &format!("src/lib/eslint/{module}.ts"))?;
        // Inspect direct parser-service reads, not optional type checks behind imported helpers.
        if source.lines().map(str::trim_start).any(|line| {
            line.starts_with("const ")
                && (line.ends_with(" = context.sourceCode.parserServices;")
                    || line.contains(" = checkerServices<"))
        }) {
            typed.push(name);
        }
    }
    Ok(typed)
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
                "  const services = context.sourceCode.parserServices;",
            ),
            (
                "checker-rule",
                "  const services = checkerServices<Checker>(context, methods);",
            ),
            (
                "syntax-rule",
                "  const services = optionalTypeInfo(context);",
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
        let rules = object_entries(registry, CORE_PATH, "export const rules:")?;
        assert_eq!(
            typed_rule_names(root.path(), registry, &rules)?,
            ["parser-rule", "checker-rule"]
        );
        assert!(
            typed_rule_names(root.path(), "", &rules)
                .unwrap_err()
                .to_string()
                .contains("no longer imports `parserRule`")
        );
        Ok(())
    }

    #[test]
    fn rejects_consistent_but_wrong_type_aware_and_file_only_counts() -> Result<()> {
        let counts = Counts {
            total: 5,
            core: 4,
            error: 3,
            warn: 2,
            typed: 2,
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
