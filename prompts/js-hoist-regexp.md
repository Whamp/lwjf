# Rule: react-perf-js/hoist-regexp

## What This Rule Detects

`new RegExp()` calls inside function or component bodies that get recreated on every call/render.

**Pattern flagged:**
```typescript
function Highlighter({ text, query }) {
  const regex = new RegExp(query, 'gi')  // Created every render!
  return text.split(regex).map(...)
}
```

**Fixes (choose based on use case):**

Static pattern - hoist to module scope:
```typescript
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateEmail(email: string) {
  return EMAIL_REGEX.test(email)
}
```

Dynamic pattern - memoize:
```typescript
function Highlighter({ text, query }) {
  const regex = useMemo(
    () => new RegExp(escapeRegex(query), 'gi'),
    [query]
  )
  return text.split(regex).map(...)
}
```

## Why It Matters

Creating a RegExp is not free - the pattern must be parsed and compiled. For static patterns, this happens once at module load. For dynamic patterns inside components, it happens on every render unless memoized.

## Your Evaluation Task

Look at the flagged code and determine:

1. **Is the pattern static or dynamic?**
   - Does it use any variables or props?
   - If static, it should be hoisted to module scope.

2. **If dynamic, is it properly memoized?**
   - Look for `useMemo` wrapping the RegExp creation
   - Check that dependencies are correct

3. **Is this actually a React component or hook?**
   - If it's a utility function called once, the warning may be noise

## Valid Suppression Categories

| Category | When Valid | Evidence Required |
|----------|------------|-------------------|
| `memoized` | RegExp is inside useMemo with correct deps | Show the useMemo code |
| `one-time` | Function only runs once, not per-render | Explain calling pattern |
| `dynamic-pattern` | Pattern must change per-call, caching not beneficial | Show why caching doesn't help |

## Examples

### Example 1: Should FIX (hoist static pattern)

```typescript
function validateEmail(email: string) {
  const regex = new RegExp('^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$')
  return regex.test(email)
}
```

**Verdict:** FIX - Pattern is static, should be hoisted to module scope as a regex literal

### Example 2: Should FIX (add useMemo)

```typescript
function Highlighter({ text, query }: Props) {
  const regex = new RegExp(`(${query})`, 'gi')
  return text.split(regex).map(renderPart)
}
```

**Verdict:** FIX - Pattern depends on `query` prop, should use useMemo

### Example 3: Allow (already memoized)

```typescript
function Highlighter({ text, query }: Props) {
  const regex = useMemo(
    () => new RegExp(`(${escapeRegex(query)})`, 'gi'),
    [query]
  )
  return text.split(regex).map(renderPart)
}
```

**Verdict:** Allow - Properly memoized with correct dependency

### Example 4: Valid Suppression

```typescript
// lwjf-suppress: hoist-regexp
// category: one-time
// evidence: parseConfig is only called once at app startup, not during rendering
function parseConfig(configString: string) {
  const keyValueRegex = new RegExp('(\\w+)\\s*=\\s*(.+)', 'g')
  // ... parsing logic
}
```

**Verdict:** SUPPRESS - Function is called once at startup, not per-render
