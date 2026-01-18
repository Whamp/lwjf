# Rule: react-perf-rendering/conditional-render

## What This Rule Detects

`{count && <Component/>}` patterns where `count` could be `0` or `NaN`, causing those values to render as text instead of hiding the component.

**Pattern flagged:**
```tsx
{count && <Badge>{count}</Badge>}
// When count = 0, renders: 0 (not nothing!)
```

**Correct patterns:**
```tsx
{count > 0 ? <Badge>{count}</Badge> : null}
// or
{!!count && <Badge>{count}</Badge>}
// or
{Boolean(count) && <Badge>{count}</Badge>}
```

## Why It Matters

In JavaScript:
- `0 && anything` evaluates to `0` (not `false`)
- `NaN && anything` evaluates to `NaN`

React renders `0` and `NaN` as text content. So `{0 && <Badge/>}` outputs `0` in the DOM.

## Your Evaluation Task

Look at the flagged code and determine:

1. **Can the variable actually be 0 or NaN?**
   - Is it typed as `number`?
   - What are the possible values?
   - Is there validation that ensures it's always positive?

2. **Is it already safely handled?**
   - `!!count && ...` - Double negation, safe
   - `count > 0 && ...` - Comparison, safe
   - `Boolean(count) && ...` - Explicit coercion, safe

3. **Is showing "0" intentional?**
   - Some UIs want to display "0" as meaningful content
   - This is rare but valid

## Valid Suppression Categories

| Category | When Valid | Evidence Required |
|----------|------------|-------------------|
| `always-positive` | Value is always > 0 | Show validation or invariant |
| `boolean-typed` | Variable is boolean, not number | Show type annotation |
| `intentional-zero-display` | Showing "0" is intended | Explain the UX decision |

## Examples

### Example 1: Should FIX (number that can be 0)

```tsx
function Badge({ count }: { count: number }) {
  return (
    <div>
      {count && <span className="badge">{count}</span>}
    </div>
  )
}
```

**Verdict:** FIX - `count: number` can be 0, will render "0" unexpectedly

### Example 2: Should FIX (length can be 0)

```tsx
function ItemList({ items }: { items: string[] }) {
  return (
    <div>
      {items.length && <span>({items.length} items)</span>}
    </div>
  )
}
```

**Verdict:** FIX - `items.length` is 0 for empty arrays, will render "0"

### Example 3: Allow (comparison operator)

```tsx
function Badge({ count }: { count: number }) {
  return (
    <div>
      {count > 0 && <span className="badge">{count}</span>}
    </div>
  )
}
```

**Verdict:** Allow - `count > 0` is a boolean expression

### Example 4: Allow (double negation)

```tsx
function Badge({ count }: { count: number }) {
  return (
    <div>
      {!!count && <span className="badge">{count}</span>}
    </div>
  )
}
```

**Verdict:** Allow - `!!count` coerces to boolean

### Example 5: Valid Suppression

```tsx
function PositiveRating({ rating }: Props) {
  // lwjf-suppress: conditional-render
  // category: always-positive
  // evidence: rating is validated in useRating hook to always be 1-5, never 0
  return (
    <div>
      {rating && <Stars count={rating}/>}
    </div>
  )
}
```

**Verdict:** SUPPRESS - Evidence shows rating is always 1-5
