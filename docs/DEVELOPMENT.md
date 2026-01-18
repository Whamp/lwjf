# LWJF Implementation Plan

> Handoff document for continuing LWJF development across sessions.

## Background: How We Got Here

### The Problem We're Solving

Converting best practices (like Vercel's React performance guidelines) into enforceable rules is hard because:

1. **Not all rules are equally detectable** - Some are exact (AST catches precisely), some are heuristic (pattern match with false positives), some are semantic (require understanding intent)
2. **Agents can't be trusted to judge their own work** - Same context window, sunk cost bias, motivation to be "done"
3. **Speed matters** - Linting must be instant at edit-time; slow checks belong at commit-time

### The Solution: LWJF (Lint-Warn-Judge-Fix)

A tiered enforcement framework:

| Stage | Speed | What Runs | Trust Model |
|-------|-------|-----------|-------------|
| Edit-time | <100ms | Oxlint (hard + heuristic rules) | Machine only |
| Pre-commit | 5-30s | Judge agent evaluates warnings | Separate agent, fresh context |
| CI | 1-5min | Verify suppressions, audit stats | Full validation |

**Key insight:** Separate detection (fast, runs constantly) from judgment (slow, runs at checkpoints).

### Key Decisions Made

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Judge model | `google-antigravity/gemini-3-pro-low` | Balance of speed and quality for focused evaluation |
| Suppression format | Structured 3-line comments | Parseable, auditable, forces specific justification |
| Batch limit | 25 warnings/commit | Prevents lazy blanket handling |
| Separate Judge | Fresh context, adversarial framing | Avoids self-judgment bias |
| Classification schema | YAML with enforcement per stage | Single source of truth for rule behavior |

### What Exists Now

```
~/skills/lwjf/
├── SKILL.md                           # Main documentation
├── PLAN.md                            # This file
├── schema/rule-classification.yaml    # Schema definition
├── rules/
│   ├── _template.yaml                 # For adding new rules
│   ├── async-parallel.yaml            # Heuristic: sequential awaits
│   ├── async-api-routes.yaml          # Heuristic: API route waterfalls
│   ├── async-defer-await.yaml         # Heuristic: await before conditional
│   ├── bundle-barrel-imports.yaml     # Exact: barrel file imports
│   ├── rerender-lazy-state-init.yaml  # Exact: useState(fn()) fix
│   ├── rerender-dependencies.yaml     # Heuristic: object in deps array
│   ├── js-hoist-regexp.yaml           # Exact: RegExp in function body
│   ├── js-tosorted-immutable.yaml     # Heuristic: .sort() mutation
│   ├── rendering-conditional-render.yaml # Heuristic: {count && <X/>}
│   ├── bundle-dynamic-imports.yaml    # Config: next/dynamic for heavy components
│   ├── bundle-defer-third-party.yaml  # Config: defer analytics/tracking
│   └── rendering-content-visibility.yaml # Config: CSS content-visibility
├── detectors/
│   ├── package.json                   # Module type declaration
│   ├── react-perf-async.js            # Plugin: sequential-awaits, defer-await
│   ├── react-perf-rerender.js         # Plugin: lazy-state-init, narrow-dependencies
│   ├── react-perf-js.js               # Plugin: hoist-regexp, tosorted-immutable
│   ├── react-perf-rendering.js        # Plugin: conditional-render
│   └── react-perf-bundle.js           # Plugin: barrel-imports
├── prompts/
│   ├── judge-system.md                # Judge agent system prompt
│   ├── async-parallel.md              # Rule-specific evaluation
│   ├── async-api-routes.md            # Rule-specific evaluation
│   ├── async-defer-await.md           # Rule-specific evaluation
│   ├── bundle-barrel-imports.md       # Rule-specific evaluation
│   ├── rerender-lazy-state-init.md    # Rule-specific evaluation
│   ├── rerender-dependencies.md       # Rule-specific evaluation
│   ├── js-hoist-regexp.md             # Rule-specific evaluation
│   ├── js-tosorted-immutable.md       # Rule-specific evaluation
│   ├── rendering-conditional-render.md # Rule-specific evaluation
│   ├── bundle-dynamic-imports.md      # Config rule: next/dynamic
│   ├── bundle-defer-third-party.md    # Config rule: defer third-party
│   └── rendering-content-visibility.md # Config rule: CSS optimization
├── bin/
│   ├── lwjf-judge                     # Invokes pi as judge (with caching)
│   ├── lwjf-pre-commit                # Git hook (shows cache stats)
│   ├── lwjf-ci-verify                 # CI suppression auditor
│   └── lwjf-cache                     # Cache management utility
├── docs/
│   ├── external-references.md         # Oxlint, ESLint, Ultracite docs index
│   └── suppression-strategy.md        # Native vs custom suppression decision
├── templates/
│   ├── agents-section.md              # AGENTS.md template
│   ├── suppression-format.md          # Comment format guide
│   ├── lwjf-config.yaml               # Sample .lwjf.yaml config
│   └── github-action.yaml             # GitHub Actions workflow
└── examples/
    ├── oxlintrc.json                  # Working oxlint config (all rules)
    ├── ci-verify-test/                # CI verify test cases
    ├── async-parallel/                # Test cases
    ├── async-api-routes/              # Test cases
    ├── async-defer-await/             # Test cases
    ├── bundle-barrel-imports/         # Test cases
    ├── rerender-lazy-state-init/      # Test cases
    ├── rerender-dependencies/         # Test cases
    ├── js-hoist-regexp/               # Test cases
    ├── js-tosorted-immutable/         # Test cases
    └── rendering-conditional-render/  # Test cases
```

**Validated:** All 9 lintable rules detect violations correctly. 3 config rules are documentation-only (no detection). Heuristic rules may have false positives that the Judge evaluates.

---

## Phase 1: Real Oxlint Integration ✅ COMPLETE

### Status
Completed in initial session. Oxlint JS plugins work as expected.

### What Was Done
1. Installed oxlint globally
2. Tested the detector plugin with oxlint's `jsPlugins` config
3. Fixed JSON format parsing in pre-commit hook (line is at `labels[0].span.line`)
4. Added `package.json` with `"type": "module"` to detectors directory
5. Created example `oxlintrc.json` config
6. Validated full flow: oxlint → JSON → judge → verdict

### Key Findings
- Oxlint JS plugins are **experimental but functional**
- Plugin format is ESLint-compatible (our code worked as-is)
- JSON output format: `{ diagnostics: [{ code, filename, labels: [{ span: { line } }] }] }`
- Suppression comments (`// lwjf-suppress: ...`) work correctly

### Files Created/Modified
- `examples/oxlintrc.json` - Example config showing jsPlugins usage
- `detectors/package.json` - Module type declaration
- `bin/lwjf-judge` - Fixed JSON parsing for oxlint format
- `bin/lwjf-pre-commit` - Fixed JSON parsing for oxlint format

### Example Usage
```bash
cd ~/skills/lwjf/examples
oxlint -c oxlintrc.json async-parallel/violation.ts
# Shows warnings

oxlint -c oxlintrc.json --format json async-parallel/violation.ts | jq '.diagnostics'
# JSON output for pre-commit hook
```

---

## Phase 2: Add More Rules ✅ COMPLETE

### Objective
Convert additional vercel-react-best-practices rules to LWJF format.

### Context
We have 45 rules in the source skill. We traced `async-parallel` end-to-end. Now we need to:
1. Classify each rule by type (exact/heuristic/semantic/config/suggestion)
2. Create artifacts for lintable rules

### Batch 1: Exact rules ✅ COMPLETE

All 4 rules implemented with detectors, prompts, and examples:

| Rule | Classification | Detector | Status |
|------|---------------|----------|--------|
| `rerender-lazy-state-init` | exact | react-perf-rerender.js | ✅ Working |
| `js-hoist-regexp` | exact | react-perf-js.js | ✅ Working |
| `js-tosorted-immutable` | heuristic | react-perf-js.js | ✅ Working |
| `rendering-conditional-render` | heuristic | react-perf-rendering.js | ✅ Working |

### Batch 2: Heuristic rules ✅ COMPLETE

All 4 rules implemented with detectors, prompts, and examples:

| Rule | Classification | Detector | Status |
|------|---------------|----------|--------|
| `async-api-routes` | heuristic | react-perf-async.js (sequential-awaits) | ✅ Working |
| `async-defer-await` | heuristic | react-perf-async.js (defer-await) | ✅ Working |
| `bundle-barrel-imports` | exact | react-perf-bundle.js | ✅ Working |
| `rerender-dependencies` | heuristic | react-perf-rerender.js (narrow-dependencies) | ✅ Working |

**Total: 9 rules implemented (including async-parallel from Phase 1)**

### Batch 3: Config rules ✅ COMPLETE

All 3 config rules documented with YAML definitions and judge prompts:

| Rule | Classification | Detection | Status |
|------|---------------|-----------|--------|
| `bundle-dynamic-imports` | config | none | ✅ Documented |
| `bundle-defer-third-party` | config | none | ✅ Documented |
| `rendering-content-visibility` | config | none | ✅ Documented |

**Total: 12 rules implemented (9 with detectors, 3 config-only)**

### Tasks Per Rule

1. Create `rules/<rule-id>.yaml` from template
2. Classify: exact, heuristic, semantic, config, or suggestion
3. If lintable: add detection to appropriate `detectors/*.js`
4. Create `prompts/<rule-id>.md` with evaluation criteria
5. Add examples to `examples/<rule-id>/`
6. Test with judge

### Success Criteria
- At least 10 rules fully classified
- At least 5 rules with working detectors
- All rules have judge prompts

### Files to Create
- `rules/*.yaml` (one per rule)
- `prompts/*.md` (one per lintable rule)
- `detectors/react-perf-bundle.js` (bundle rules)
- `detectors/react-perf-rerender.js` (rerender rules)
- `detectors/react-perf-js.js` (JS perf rules)
- `examples/<rule>/` directories

### Reference
- Source rules: `~/skills/vercel-react-best-practices/rules/`
- Classification criteria: `~/skills/lwjf/schema/rule-classification.yaml`

---

## Phase 3: CI Verification Script ✅ COMPLETE

### Objective
Create a script that audits suppressions at CI time.

### What Was Done
1. Created `bin/lwjf-ci-verify` - full-featured CI verification script
2. Created `templates/github-action.yaml` - GitHub Actions workflow example
3. Created `templates/lwjf-config.yaml` - sample budget configuration
4. Created `examples/ci-verify-test/` - test cases for the script

### Features Implemented
- Parse all `lwjf-suppress` comments in codebase
- Validate each has: rule-id, category, evidence
- Check evidence length (>10 chars to be meaningful)
- Count suppressions per file, per rule
- Compare against budget limits (configurable)
- Output formats: pretty, json, summary
- `--strict` mode for CI (exit 1 on any error)

### Usage
```bash
# Pretty output (default)
lwjf-ci-verify path/to/files...

# JSON output for CI integration
lwjf-ci-verify --format json --strict src/

# With custom budget
lwjf-ci-verify --budget-file .lwjf.yaml src/

# Environment overrides
LWJF_MAX_PER_FILE=3 LWJF_MAX_PER_PR=10 lwjf-ci-verify src/
```

### Files Created
- `bin/lwjf-ci-verify`
- `templates/github-action.yaml`
- `templates/lwjf-config.yaml`
- `examples/ci-verify-test/test-suppressions.ts`

---

## Phase 4: Verdict Caching ✅ COMPLETE

### Objective
Cache Judge verdicts to avoid re-evaluating unchanged code.

### What Was Done
1. Created `bin/lwjf-cache` - full cache management utility
2. Updated `bin/lwjf-judge` - integrated caching with `--no-cache` and `--cache-only` options
3. Updated `bin/lwjf-pre-commit` - shows cache hit/miss stats

### Features Implemented
- **Content-based cache keys**: Hash of code snippet + rule (not file path)
- **ESCALATE never cached**: These need fresh human evaluation
- **Prompt invalidation**: Cache auto-clears when prompts change
- **TTL expiration**: 7-day default, configurable via `LWJF_CACHE_TTL`
- **Statistics**: `lwjf-cache stats` shows cache state

### Cache Key Design
```
Hash(code_context + rule_id) → 16-char hex key
```
- Uses code content, not file path (same content = same key)
- Includes 10 lines of context around flagged line
- Different rules on same code = different keys

### Usage
```bash
# Cache management
lwjf-cache stats                    # Show statistics
lwjf-cache clear --all              # Clear all entries
lwjf-cache key file.ts 10 rule-id   # Generate cache key

# Judge with cache control
lwjf-judge --warning '...'          # Uses cache (default)
lwjf-judge --no-cache --warning ... # Skip cache
lwjf-judge --cache-only --warning . # Only check cache

# Pre-commit shows cache stats
LWJF_NO_CACHE=1 git commit          # Disable caching for commit
```

### Files Created/Modified
- `bin/lwjf-cache` (NEW)
- `bin/lwjf-judge` (updated with caching)
- `bin/lwjf-pre-commit` (updated with cache stats)

---

## Phase 5: Suppression Format Refinement ✅ COMPLETE

### Objective
Iterate on suppression comment format based on real usage.

### What Was Done
1. Added **compact format**: `// lwjf-suppress: rule | category | evidence`
2. Added **inline format**: `code // lwjf-suppress: rule | category | evidence`
3. Updated `lwjf-ci-verify` to parse all three formats
4. Updated `judge-system.md` to output ready-to-use suppression comments
5. Created comprehensive `suppression-format.md` documentation

### Format Options

| Format | Use Case | Example |
|--------|----------|---------|
| Multi-line | Complex justifications | Separate `category:` and `evidence:` lines |
| Compact | Most common use | `rule \| category \| evidence` |
| Inline | Single-line suppression | At end of code line |

### Key Improvements
- **Copy-paste ready**: Judge outputs `SUPPRESSION:` field with complete comment
- **Less verbose**: Compact format reduces 3 lines to 1
- **Flexible**: All formats accepted, use what fits
- **Same validation**: All formats checked for category + evidence

### Files Modified
- `templates/suppression-format.md` (comprehensive rewrite)
- `bin/lwjf-ci-verify` (multi-format parser)
- `prompts/judge-system.md` (SUPPRESSION field in output)
- `prompts/async-parallel.md` (example with compact format)
- `examples/ci-verify-test/test-formats.ts` (test cases)
- `bin/lwjf-ci-verify`
- Rule-specific prompts as needed

---

## Phase 6: Documentation and Polish ✅ COMPLETE

### Objective
Make LWJF ready for others to use.

### What Was Done

1. **Comprehensive SKILL.md** - Complete rewrite with:
   - Table of contents
   - Full installation guide
   - Usage examples
   - Configuration reference
   - Rule listing
   - Troubleshooting section
   - FAQ (10+ questions)

2. **Rule Authoring Guide** (`docs/rule-authoring.md`):
   - Step-by-step process
   - Classification decision tree
   - Detector implementation
   - Evaluation prompt writing
   - Testing checklist

3. **Demo Project** (`examples/demo-project/`):
   - Working package.json with npm scripts
   - .oxlintrc.json with all plugins
   - .lwjf.yaml with budget config
   - Source files with intentional violations
   - Fixed versions of all files
   - README with setup instructions

### Files Created/Modified
- `SKILL.md` (comprehensive rewrite - 12KB)
- `docs/rule-authoring.md` (8KB guide)
- `examples/demo-project/` (complete project)
  - `README.md`
  - `package.json`
  - `.oxlintrc.json`
  - `.lwjf.yaml`
  - `tsconfig.json`
  - `src/api.ts` / `src/api-fixed.ts`
  - `src/components.tsx` / `src/components-fixed.tsx`
  - `src/utils.ts` / `src/utils-fixed.ts`

### Success Criteria Met
- ✅ New user can set up LWJF in 10 minutes (Quick Start section)
- ✅ All common questions answered (FAQ section)
- ✅ Example project works out of the box
- ✅ Rule authoring is documented

---

## Quick Reference: Key Files

| Purpose | Location |
|---------|----------|
| Main skill doc | `~/skills/lwjf/SKILL.md` |
| Classification schema | `~/skills/lwjf/schema/rule-classification.yaml` |
| Rule template | `~/skills/lwjf/rules/_template.yaml` |
| Example rule | `~/skills/lwjf/rules/async-parallel.yaml` |
| Judge system prompt | `~/skills/lwjf/prompts/judge-system.md` |
| Judge invocation | `~/skills/lwjf/bin/lwjf-judge` |
| Pre-commit hook | `~/skills/lwjf/bin/lwjf-pre-commit` |
| Source rules | `~/skills/vercel-react-best-practices/rules/` |
| Agent-native reference | `~/skills/agent-native-linting/` |

## Quick Reference: Commands

```bash
# Test judge on a code snippet
~/skills/lwjf/bin/lwjf-judge \
  --rule "react-perf-async/sequential-awaits" \
  --file "path/to/file.ts" \
  --line 10 \
  --code "$(cat snippet.ts)"

# Verify skill is discovered
pi --no-session -p "Do you see the lwjf skill?"

# Parse YAML files
python3 -c "import yaml; yaml.safe_load(open('file.yaml'))"
```

---

## Session Handoff Checklist

When starting a new session on any phase:

1. ☐ Read this plan document (`~/skills/lwjf/PLAN.md`)
2. ☐ Read the relevant phase section
3. ☐ Check current state of files mentioned
4. ☐ Understand the success criteria
5. ☐ Ask clarifying questions before implementing
