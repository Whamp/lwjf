# Rule: react-perf-rerender/lazy-state-init

## What This Rule Detects

`useState()` calls with an immediate function call as the initial value, instead of a lazy initializer function.

**Pattern flagged:**
```typescript
const [state, setState] = useState(computeValue())
```

**Required fix:**
```typescript
const [state, setState] = useState(() => computeValue())
```

## Why It Matters

Without the lazy form, `computeValue()` runs on **every render**, not just the initial one. React ignores the result after the first render, but the computation still happens.

For expensive operations (JSON.parse, building indexes, DOM measurements), this wastes CPU on every re-render.

## Your Evaluation Task

This is an **exact** rule with high confidence. The pattern is almost always wrong.

Only evaluate if developer provides a suppression comment. Check:

1. **Is the function genuinely cheap?**
   - Returning a constant?
   - Simple arithmetic with no I/O?
   - Built-in constructors like `Boolean()`, `String()`?

2. **Is per-render behavior intentional?**
   - Does the code rely on getting a different value each render?
   - This is extremely rare and usually indicates a design problem.

## Valid Suppression Categories

| Category | When Valid | Evidence Required |
|----------|------------|-------------------|
| `cheap-computation` | Function is O(1) with no I/O | Show the function body |
| `intentional-per-render` | Value must differ per render | Explain the use case |

## Examples

### Example 1: Should FIX (common case)

```typescript
const [items, setItems] = useState(JSON.parse(localStorage.getItem('items') || '[]'))
```

**Verdict:** FIX - JSON.parse is expensive and runs every render

### Example 2: Should FIX (function call)

```typescript
const [index, setIndex] = useState(buildSearchIndex(data))
```

**Verdict:** FIX - Building an index is expensive

### Example 3: Allow (cheap built-in)

```typescript
const [timestamp, setTimestamp] = useState(Date.now())
```

**Verdict:** Allow - `Date.now()` is trivially cheap (though lazy form is still cleaner)

### Example 4: Valid Suppression

```typescript
// lwjf-suppress: lazy-state-init
// category: cheap-computation
// evidence: getDefaultValue() returns a constant from an imported config object
const [mode, setMode] = useState(getDefaultValue())
```

**Verdict:** SUPPRESS - Evidence shows the function is just a property access
