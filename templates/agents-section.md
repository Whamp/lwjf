# LWJF Integration for AGENTS.md

Add this section to your project's AGENTS.md to document LWJF integration.

---

## Linting: LWJF Framework

This project uses **Lint-Warn-Judge-Fix (LWJF)** for tiered enforcement of performance best practices.

### How It Works

| Stage | What Happens | Your Action |
|-------|--------------|-------------|
| **Edit-time** | Oxlint shows warnings | Fix or note for later |
| **Pre-commit** | Judge agent evaluates warnings | Address verdicts |
| **CI** | Audit suppressions | Review if flagged |

### Responding to Warnings

When you see a warning:

1. **If the warning is valid** → Fix the code
2. **If it's a false positive** → Add a suppression comment (see format below)
3. **If you're unsure** → The Judge will evaluate at pre-commit

### Suppression Format

```typescript
// lwjf-suppress: <rule-id>
// category: <valid-category>
// evidence: <specific justification>
```

Example:
```typescript
// lwjf-suppress: react-perf-async/sequential-awaits
// category: dependency
// evidence: fetchPosts(user.blogId) requires user.blogId from first await
const user = await fetchUser(userId)
const posts = await fetchPosts(user.blogId)
```

### Active Rules

| Rule | Impact | Enforcement |
|------|--------|-------------|
| `react-perf-async/sequential-awaits` | CRITICAL | warn → judge |

### Pre-commit Verdicts

The Judge agent will respond with:

- **FIX** - You must fix the code before committing
- **SUPPRESS** - The warning is a false positive, suppression approved
- **ESCALATE** - Unclear, needs human decision

### Bypassing (Use Sparingly)

```bash
# Skip pre-commit hook entirely
git commit --no-verify

# Skip escalation blocking (still evaluates)
LWJF_FAIL_ON_ESCALATE=0 git commit
```

---
