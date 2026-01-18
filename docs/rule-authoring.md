# Rule Authoring Guide

How to add new rules to the LWJF framework.

## Overview

A complete LWJF rule consists of:

1. **Rule YAML** (`rules/<rule-id>.yaml`) - Classification and metadata
2. **Detector** (`detectors/*.js`) - Oxlint plugin for detection (if lintable)
3. **Evaluation Prompt** (`prompts/<rule-id>.md`) - Judge guidance
4. **Examples** (`examples/<rule-id>/`) - Test cases

## Step 1: Classify the Rule

Before implementing, determine the rule type:

| Type | Detection | Edit-time | Pre-commit | When to Use |
|------|-----------|-----------|------------|-------------|
| **exact** | No false positives | error | skip | Pattern is always wrong |
| **heuristic** | May have false positives | warn | judge | Pattern is usually wrong |
| **semantic** | Requires understanding | off | off | Can't detect statically |
| **config** | Build config issue | off | off | Solved by tooling |
| **suggestion** | Pattern to add | off | off | Enhancement, not violation |

### Decision Tree

```
Can you detect it with AST?
├─ No → semantic, config, or suggestion
└─ Yes
   └─ Will it have false positives?
      ├─ No → exact (error at edit-time)
      └─ Yes → heuristic (warn + judge)
```

## Step 2: Create Rule YAML

Copy the template and fill in:

```bash
cp ~/.lwjf/rules/_template.yaml ~/.lwjf/rules/my-rule.yaml
```

Key fields:

```yaml
rule:
  id: "my-rule"                    # Unique identifier
  name: "Human Readable Name"      # Display name
  source: "your-source"            # Origin (e.g., "vercel-react-best-practices")

impact:
  level: HIGH                      # CRITICAL | HIGH | MEDIUM | LOW
  description: "Why this matters"

classification:
  type: heuristic                  # exact | heuristic | semantic | config
  detection:
    method: ast                    # ast | regex | import-graph | none
    pattern: "What the detector looks for"
    false_positive_examples:
      - "When this fires incorrectly"

enforcement:
  edit_time:
    action: warn                   # error | warn | off
    message: "Warning shown to developer"
  pre_commit:
    action: judge                  # judge | skip | block
  ci:
    action: verify                 # verify | audit | skip

suppression:
  allowed: true
  valid_reasons:
    - category: "category-name"
      description: "When to use this category"
      evidence_required: "What the suppression must show"
  invalid_reasons:
    - "Common lazy suppressions to reject"

judge:
  evaluation_prompt: "prompts/my-rule.md"
  context_lines: 10

tags:
  - performance
  - react
```

## Step 3: Create Detector (If Lintable)

For `exact` or `heuristic` rules, add detection logic to a detector plugin.

### Option A: Add to Existing Plugin

If your rule fits an existing category, add to that plugin:

```javascript
// In detectors/react-perf-*.js

// Add your rule to the rules object
"my-new-rule": {
  create(context) {
    return {
      // AST visitor
      CallExpression(node) {
        if (/* condition */) {
          context.report({
            node,
            message: "Description of the issue"
          });
        }
      }
    };
  }
}
```

### Option B: Create New Plugin

For a new category:

```javascript
// detectors/my-category.js
export default {
  meta: {
    name: "my-category",
    version: "1.0.0"
  },
  rules: {
    "my-rule": {
      create(context) {
        return {
          // AST visitors
        };
      }
    }
  }
};
```

Then add to `.oxlintrc.json`:

```json
{
  "jsPlugins": [
    "~/.lwjf/detectors/my-category.js"
  ]
}
```

### AST Node Types

Common AST nodes to match:

| Pattern | Node Type | Example |
|---------|-----------|---------|
| Function calls | `CallExpression` | `fetchData()` |
| Await expressions | `AwaitExpression` | `await fetch()` |
| Import statements | `ImportDeclaration` | `import { x } from 'y'` |
| JSX elements | `JSXElement` | `<Button />` |
| Variable declarations | `VariableDeclarator` | `const x = ...` |
| Arrow functions | `ArrowFunctionExpression` | `() => {}` |

### Testing Detectors

```bash
# Test your detector
cd ~/.lwjf/examples
oxlint -c oxlintrc.json my-rule/violation.ts

# Should show warning for violation.ts
# Should be clean for fixed.ts
```

## Step 4: Create Evaluation Prompt

Create `prompts/<rule-id>.md`:

```markdown
# Rule: <rule-id>

## What This Rule Detects

[Describe the pattern being flagged]

## Why It Matters

[Explain the impact - performance, correctness, etc.]

## Your Evaluation Task

[Guide the Judge on what to look for]

1. **First check**: ...
2. **Second check**: ...

## Valid Suppression Categories

| Category | When Valid | Evidence Required |
|----------|------------|-------------------|
| `category-1` | When X is true | Show Y |
| `category-2` | When Z applies | Name the API/constraint |

## Examples

### Example 1: Should FIX

```typescript
// Code that should be fixed
```

**Verdict:** FIX - [explanation]

### Example 2: Should SUPPRESS

```typescript
// Code with valid reason to suppress
```

**Verdict:** SUPPRESS
- Category: `category-1`
- Evidence: [specific evidence]
- Suppression: `// lwjf-suppress: rule | category | evidence`

### Example 3: Should ESCALATE

```typescript
// Ambiguous case
```

**Verdict:** ESCALATE - [why human judgment needed]
```

## Step 5: Create Test Cases

Create `examples/<rule-id>/`:

```
examples/my-rule/
├── violation.ts       # Code that SHOULD trigger warning
├── fixed.ts           # Same code, properly fixed
├── valid-suppression.ts    # Valid suppression examples
└── invalid-suppression.ts  # Invalid suppression examples
```

### violation.ts

```typescript
// Example: Code that violates the rule
// This SHOULD trigger the warning

export function badExample() {
  // ... violating code ...
}
```

### fixed.ts

```typescript
// Example: Correct code
// This should NOT trigger the warning

export function goodExample() {
  // ... correct code ...
}
```

## Step 6: Test Everything

```bash
# 1. Verify detector catches violations
oxlint -c examples/oxlintrc.json examples/my-rule/violation.ts
# Should show warning

# 2. Verify detector doesn't flag fixed code
oxlint -c examples/oxlintrc.json examples/my-rule/fixed.ts
# Should be clean

# 3. Test judge evaluation
~/.lwjf/bin/lwjf-judge \
  --rule "my-rule" \
  --file "examples/my-rule/violation.ts" \
  --line 5

# 4. Test CI verify on suppressions
~/.lwjf/bin/lwjf-ci-verify examples/my-rule/
```

## Step 7: Update oxlintrc.json

Add your rule to the example config:

```json
{
  "jsPlugins": [
    "~/.lwjf/detectors/my-category.js"
  ],
  "rules": {
    "my-category/my-rule": "warn"
  }
}
```

## Checklist

- [ ] Rule YAML created with all fields
- [ ] Classification type is correct
- [ ] Detector implemented (if lintable)
- [ ] Evaluation prompt written
- [ ] violation.ts triggers warning
- [ ] fixed.ts is clean
- [ ] Valid/invalid suppression examples
- [ ] oxlintrc.json updated
- [ ] Tested end-to-end

## Tips

### Writing Good Evaluation Prompts

1. **Be specific** about what to check
2. **Provide examples** for each verdict type
3. **List edge cases** the Judge might encounter
4. **Define categories clearly** with evidence requirements

### Choosing Impact Levels

| Level | When to Use |
|-------|-------------|
| CRITICAL | User-visible performance (LCP, TTI) |
| HIGH | Significant but not immediate |
| MEDIUM | Measurable improvement |
| LOW | Minor optimization |

### False Positive Categories

Common valid suppression reasons:
- **Dependency**: Operation depends on previous result
- **Ordering**: Side effects must happen in sequence
- **External constraint**: API/library requirement
- **Intentional**: Deliberate design choice (must explain why)

### Avoiding Common Mistakes

1. **Don't make exact rules heuristic** - If there are no false positives, use `error`
2. **Don't skip evidence requirements** - Vague suppressions are useless
3. **Don't forget edge cases** - Think about when the pattern is actually fine
4. **Do test with real code** - Synthetic examples may miss nuances
