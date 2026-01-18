# Suppression Strategy Decision

## The Question

Should LWJF use:
1. **Oxlint's native syntax:** `// oxlint-disable-next-line react-perf-async(sequential-awaits)`
2. **Custom LWJF syntax:** Multi-line with category and evidence
3. **Both:** Native for simple disable, custom for justified suppression

## Analysis

### Option 1: Native Oxlint Only

**Pros:**
- Standard, recognized by tooling
- Simpler for developers
- Works with `--report-unused-disable-directives`

**Cons:**
- No structured justification
- Can't audit WHY something was suppressed
- Easy to be lazy

### Option 2: Custom LWJF Only

**Pros:**
- Forces justification
- Auditable (category, evidence)
- Judge can validate

**Cons:**
- Non-standard
- More typing
- Tools don't recognize it

### Option 3: Hybrid (Recommended)

**Native disable** = "I know what I'm doing, skip the check"
```javascript
// oxlint-disable-next-line react-perf-async(sequential-awaits)
```

**LWJF suppress** = "Here's my justified reason for the Judge"
```javascript
// lwjf-suppress: react-perf-async/sequential-awaits
// category: dependency
// evidence: fetchPosts(user.blogId) requires user from first await
```

**Key insight:** These serve different purposes:
- Native disable: Turn off the rule entirely (no warning generated)
- LWJF suppress: Warning is generated, but Judge approves the suppression

## Recommendation

Use **both**, with clear semantics:

1. **At edit-time:** Developer adds `// lwjf-suppress:` comment with justification
2. **Oxlint runs:** Still generates warning (it doesn't know about our custom comment)
3. **Our detector checks:** If `lwjf-suppress` present → no warning
4. **At pre-commit:** If warning exists without suppression → Judge evaluates
5. **At CI:** Audit all `lwjf-suppress` comments for validity

**Alternative flow for simple cases:**
- Developer uses `// oxlint-disable-next-line` → no warning at all → nothing to judge
- This is fine for well-known false positives, but lacks audit trail

## Implementation

Our detector already checks for `lwjf-suppress` in comments and skips reporting:

```javascript
function hasSuppression(node) {
  const comments = sourceCode.getCommentsBefore(node);
  return comments.some(comment => 
    comment.value.includes("lwjf-suppress") && 
    comment.value.includes("sequential-awaits")
  );
}
```

This means:
- `lwjf-suppress` = our detector skips it
- `oxlint-disable` = oxlint skips calling our detector
- Both result in no warning, but `lwjf-suppress` leaves an auditable trail
