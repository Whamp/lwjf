---
name: lwjf
description: Lint-Warn-Judge-Fix framework for converting best practices into tiered enforcement. Fast linting at edit-time, agent judgment at pre-commit, audit at CI.
---

# Lint-Warn-Judge-Fix (LWJF)

> Fast detection. Thoughtful judgment. Separate concerns.

LWJF is a framework for converting best practices into tiered enforcement that acknowledges the limits of static analysis while maximizing automated feedback.

## Table of Contents

- [Philosophy](#philosophy)
- [Quick Start](#quick-start)
- [Installation](#installation)
- [Usage](#usage)
- [Configuration](#configuration)
- [Rules](#rules)
- [Suppressions](#suppressions)
- [CI Integration](#ci-integration)
- [Troubleshooting](#troubleshooting)
- [FAQ](#faq)

## Philosophy

**The problem:** Not all best practices are equally detectable.
- Some are **exact** (AST can catch precisely)
- Some are **heuristic** (AST can catch patterns, but with false positives)
- Some are **semantic** (require understanding intent)

**The solution:** Match enforcement strategy to detectability.

| Stage | Speed | What Runs | Trust Model |
|-------|-------|-----------|-------------|
| Edit-time | <100ms | Oxlint (hard + heuristic rules) | Machine only |
| Pre-commit | 5-30s | Judge agent evaluates warnings | Agent judgment |
| CI | 1-5min | Verify suppressions, audit stats | Full validation |

**Key principle:** The agent that wrote the code should not judge warnings about that code. The Judge runs in fresh context with no sunk-cost bias.

## Quick Start

```bash
# 1. Install LWJF
git clone https://github.com/youruser/lwjf ~/.lwjf
~/.lwjf/install.sh

# 2. Initialize in your project
cd your-project
lwjf init

# 3. Run lint to see warnings
oxlint -c .oxlintrc.json src/

# 4. Commit - pre-commit hook handles judgment
git add . && git commit -m "My changes"
```

## Installation

### Prerequisites

- **Node.js** 18+ (for oxlint)
- **oxlint** - `npm install -g oxlint`
- **jq** - `apt install jq` or `brew install jq`
- **pi** - For Judge agent invocation (optional for lint-only mode)

### Install LWJF

```bash
# Clone the repository
git clone https://github.com/youruser/lwjf ~/.lwjf

# Run installer (adds to PATH)
~/.lwjf/install.sh

# Restart shell or source config
source ~/.bashrc  # or ~/.zshrc
```

### Initialize a Project

```bash
cd your-project
lwjf init
```

This creates:
- `.oxlintrc.json` - Oxlint config with LWJF plugins
- `.lwjf.yaml` - Suppression budget config  
- `.git/hooks/pre-commit` - Pre-commit hook (symlink)

```json
{
  "$schema": "https://raw.githubusercontent.com/oxc-project/oxc/main/npm/oxlint/configuration_schema.json",
  "plugins": ["react", "react-perf"],
  "rules": {
    "react-perf/jsx-no-new-object-as-prop": "warn",
    "react-perf/jsx-no-new-array-as-prop": "warn"
  },
  "jsPlugins": [
    "~/.lwjf/detectors/react-perf-async.js",
    "~/.lwjf/detectors/react-perf-rerender.js",
    "~/.lwjf/detectors/react-perf-js.js",
    "~/.lwjf/detectors/react-perf-rendering.js",
    "~/.lwjf/detectors/react-perf-bundle.js"
  ]
}
```

## Usage

### CLI Commands

```bash
lwjf init           # Initialize LWJF in current project
lwjf judge          # Evaluate a lint warning
lwjf verify         # Audit suppressions (for CI)
lwjf cache          # Manage verdict cache
lwjf help           # Show help
```

### Normal Workflow

1. **Write code** - Oxlint runs in editor (if configured), shows warnings
2. **Stage changes** - `git add .`
3. **Commit** - Pre-commit hook evaluates warnings:
   - **FIX**: Block commit, show what to fix
   - **SUPPRESS**: Allow commit, log decision
   - **ESCALATE**: Block commit, ask human
4. **Push** - CI verifies suppression format and budgets

### Manual Commands

```bash
# Run linter manually
oxlint -c .oxlintrc.json src/

# Invoke judge on specific warning
lwjf judge \
  --rule "react-perf-async/sequential-awaits" \
  --file "src/api.ts" \
  --line 42

# Check suppression validity
lwjf verify src/

# View cache stats
lwjf cache stats

# Clear cache
lwjf cache clear --all
```

### Bypassing Checks

```bash
# Skip LWJF entirely for one commit
git commit --no-verify -m "WIP"

# Allow ESCALATE verdicts through
LWJF_FAIL_ON_ESCALATE=0 git commit -m "Fix later"

# Disable caching for fresh evaluation
LWJF_NO_CACHE=1 git commit -m "Re-evaluate"
```

## Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `LWJF_SKILL_DIR` | `~/.lwjf` | Path to LWJF skill |
| `LWJF_JUDGE_MODEL` | `google-antigravity/gemini-3-pro-low` | Model for Judge agent |
| `LWJF_BATCH_LIMIT` | `25` | Max warnings per commit |
| `LWJF_FAIL_ON_ESCALATE` | `1` | Block on ESCALATE verdicts |
| `LWJF_NO_CACHE` | `0` | Disable verdict caching |
| `LWJF_CACHE_TTL` | `604800` | Cache TTL in seconds (7 days) |
| `LWJF_DEBUG` | `0` | Enable debug output |

### .lwjf.yaml

```yaml
# Suppression budget limits
suppressions:
  max_per_file: 5
  max_per_pr: 15
  requires_human_above: 10

# File patterns to exclude
exclude:
  - "**/*.test.ts"
  - "**/*.spec.ts"
  - "**/node_modules/**"
```

## Rules

### Available Rules

| Rule | Type | What it Detects |
|------|------|-----------------|
| `async-parallel` | heuristic | Sequential awaits that could be parallelized |
| `async-api-routes` | heuristic | Sequential awaits in API route handlers |
| `async-defer-await` | heuristic | Await before conditional when not needed |
| `bundle-barrel-imports` | exact | Imports from barrel files |
| `rerender-lazy-state-init` | exact | `useState(fn())` instead of `useState(() => fn())` |
| `rerender-dependencies` | heuristic | Objects in useEffect/useMemo dependency arrays |
| `js-hoist-regexp` | exact | RegExp in function body (should be hoisted) |
| `js-tosorted-immutable` | heuristic | `.sort()` mutation when `.toSorted()` available |
| `rendering-conditional-render` | heuristic | `{count && <X/>}` with falsy number risk |

### Config-Only Rules (No Detection)

| Rule | Recommendation |
|------|----------------|
| `bundle-dynamic-imports` | Use `next/dynamic` for heavy components |
| `bundle-defer-third-party` | Defer analytics, error tracking after hydration |
| `rendering-content-visibility` | Use CSS `content-visibility: auto` for long lists |

### Adding Custom Rules

1. Copy template: `cp ~/.lwjf/rules/_template.yaml ~/.lwjf/rules/my-rule.yaml`
2. Fill in classification, detection method, suppression categories
3. Create detector in `detectors/` if lintable
4. Create evaluation prompt in `prompts/my-rule.md`
5. Add test cases in `examples/my-rule/`

## Suppressions

### Format

Three formats supported (all equivalent):

```typescript
// Compact format (recommended)
// lwjf-suppress: sequential-awaits | dependency | fetchPosts needs user.blogId

// Multi-line format
// lwjf-suppress: sequential-awaits
// category: dependency
// evidence: fetchPosts needs user.blogId from first await

// Inline format
const posts = await fetchPosts(user.blogId) // lwjf-suppress: sequential-awaits | dependency | uses user.blogId
```

### Requirements

1. **Category** - Must be valid for the rule
2. **Evidence** - Must be specific (≥10 characters)
3. **Budget** - Stay under file/PR limits

### Valid Categories by Rule

See `~/.lwjf/templates/suppression-format.md` for complete list.

## CI Integration

### GitHub Actions

Add to `.github/workflows/lwjf.yaml`:

```yaml
name: LWJF Audit
on:
  pull_request:
    paths: ['**.ts', '**.tsx', '**.js', '**.jsx']

jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Run LWJF Audit
        run: |
          ~/.lwjf/bin/lwjf-ci-verify --strict --format json src/ > results.json
      - name: Check Results
        run: |
          if [ $(jq '.stats.invalid' results.json) -gt 0 ]; then
            echo "Invalid suppressions found"
            exit 1
          fi
```

See `~/.lwjf/templates/github-action.yaml` for full example with PR comments.

## Troubleshooting

### Pre-commit hook not running

```bash
# Check hook exists and is executable
ls -la .git/hooks/pre-commit

# Make executable
chmod +x .git/hooks/pre-commit

# Test manually
.git/hooks/pre-commit
```

### Oxlint not finding custom plugins

```bash
# Check jsPlugins paths are correct
cat .oxlintrc.json | jq '.jsPlugins'

# Ensure detectors have package.json with type: module
cat ~/.lwjf/detectors/package.json
```

### Judge not invoked

```bash
# Check pi is available
which pi

# Test judge directly
~/.lwjf/bin/lwjf-judge --help

# Enable debug mode
LWJF_DEBUG=1 git commit -m "test"
```

### Cache issues

```bash
# View cache stats
~/.lwjf/bin/lwjf-cache stats

# Clear and retry
~/.lwjf/bin/lwjf-cache clear --all
```

### CI verify failing

```bash
# Run locally first
~/.lwjf/bin/lwjf-ci-verify --strict src/

# Check format of suppressions
grep -r "lwjf-suppress" src/
```

## FAQ

### Why separate detection from judgment?

**Speed**: Linting must be instant (<100ms) for good editor feedback. LLM judgment is slow (5-30s). Running both at edit-time would be unusable.

**Trust**: The agent that wrote code has sunk-cost bias when judging its own work. A fresh agent with no context is more objective.

### Why not just use ESLint?

Oxlint is 50-100x faster than ESLint, which matters for edit-time feedback. LWJF uses oxlint for detection and a separate Judge agent for evaluation.

### Can I use a different LLM for the Judge?

Yes. Set `LWJF_JUDGE_MODEL` to any model supported by pi:

```bash
LWJF_JUDGE_MODEL=anthropic/claude-sonnet-4-20250514 git commit -m "test"
```

### Why cache verdicts?

The Judge is slow. If you amend a commit without changing the flagged code, re-evaluating wastes time. The cache uses content hashes, so changing the code invalidates the cache.

### What if the Judge is wrong?

- **FIX when should SUPPRESS**: Add proper suppression comment
- **SUPPRESS when should FIX**: File an issue, improve the rule/prompt
- **ESCALATE too often**: Improve rule-specific prompt with more examples

### How do I add rules from other sources?

1. Classify the rule (exact/heuristic/semantic/config)
2. Create YAML in `rules/`
3. If lintable, add detector to `detectors/`
4. Create evaluation prompt in `prompts/`
5. Test with examples

### Can I use LWJF without pi?

The Judge requires an LLM. You could replace `lwjf-judge` with any script that invokes an LLM and returns the verdict format.

## Directory Structure

```
~/.lwjf/
├── README.md                          # This file
├── LICENSE                            # MIT License
├── install.sh                         # Installer script
├── bin/
│   ├── lwjf                           # Main CLI
│   ├── lwjf-judge                     # Judge invocation
│   ├── lwjf-pre-commit                # Git hook
│   ├── lwjf-ci-verify                 # CI audit script
│   └── lwjf-cache                     # Cache management
├── detectors/
│   ├── package.json                   # Module type declaration
│   └── *.js                           # Oxlint plugins
├── rules/
│   ├── _template.yaml                 # Template for new rules
│   └── *.yaml                         # Rule classifications
├── prompts/
│   ├── judge-system.md                # Judge system prompt
│   └── *.md                           # Rule-specific evaluation
├── templates/
│   ├── suppression-format.md          # Suppression guide
│   ├── github-action.yaml             # CI workflow
│   └── lwjf-config.yaml               # Sample config
├── docs/
│   ├── rule-authoring.md              # How to add rules
│   └── DEVELOPMENT.md                 # Development roadmap
├── schema/
│   └── rule-classification.yaml       # Schema definition
└── examples/
    ├── demo-project/                  # Working demo
    └── */                             # Per-rule test cases
```

## Contributing

See `docs/DEVELOPMENT.md` for the development roadmap and `docs/rule-authoring.md` for adding new rules.

## License

MIT - See LICENSE file.

## References

- [Factory.ai: Using Linters to Direct Agents](https://factory.ai/blog/using-linters-to-direct-agents)
- [Oxlint Documentation](https://oxc-project.github.io/docs/guide/usage/linter.html)
