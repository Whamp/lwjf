# Rule: react-perf-js/tosorted-immutable

## What This Rule Detects

`.sort()` calls that mutate arrays in place, which can cause bugs with React state and props.

**Pattern flagged:**
```typescript
const sorted = users.sort((a, b) => a.name.localeCompare(b.name))
```

**Preferred fix:**
```typescript
const sorted = users.toSorted((a, b) => a.name.localeCompare(b.name))
```

**Alternative (older browser support):**
```typescript
const sorted = [...users].sort((a, b) => a.name.localeCompare(b.name))
```

## Why It Matters

`.sort()` mutates the original array. In React:
- Mutating props breaks the parent component's data
- Mutating state bypasses React's change detection
- Mutating arrays in closures causes stale data bugs

## Your Evaluation Task

Look at the flagged code and determine:

1. **Is the array already a copy?**
   - Created from spread: `[...items].sort()`
   - Result of filter/map: `items.filter(...).sort()`
   - Result of slice: `items.slice().sort()`

2. **Is it props or state?**
   - `props.items.sort()` - Always a bug
   - State from useState - Always a bug
   - Values from parent components - Usually a bug

3. **Is the array local and unused after?**
   - Created in same function
   - Only used for the sorted result
   - Original reference never accessed again

## Valid Suppression Categories

| Category | When Valid | Evidence Required |
|----------|------------|-------------------|
| `already-copied` | Array is already a copy | Show the copy operation |
| `local-only` | Array is local and won't be reused | Show creation and no further access |
| `intentional-mutation` | Mutation is deliberately desired | Explain the use case |

## Examples

### Example 1: Should FIX (props mutation)

```typescript
function UserList({ users }: { users: User[] }) {
  const sorted = users.sort((a, b) => a.name.localeCompare(b.name))
  return <div>{sorted.map(renderUser)}</div>
}
```

**Verdict:** FIX - Mutates props array, will cause bugs

### Example 2: Should FIX (useMemo without copy)

```typescript
function UserList({ users }: { users: User[] }) {
  const sorted = useMemo(
    () => users.sort((a, b) => a.name.localeCompare(b.name)),
    [users]
  )
  return <div>{sorted.map(renderUser)}</div>
}
```

**Verdict:** FIX - useMemo doesn't prevent mutation, still mutates props

### Example 3: Allow (already copied with spread)

```typescript
function UserList({ users }: { users: User[] }) {
  const sorted = [...users].sort((a, b) => a.name.localeCompare(b.name))
  return <div>{sorted.map(renderUser)}</div>
}
```

**Verdict:** Allow - Spread creates a copy first

### Example 4: Allow (filter creates copy)

```typescript
function ActiveUsers({ users }: { users: User[] }) {
  const sorted = users
    .filter(u => u.active)
    .sort((a, b) => a.name.localeCompare(b.name))
  return <div>{sorted.map(renderUser)}</div>
}
```

**Verdict:** Allow - filter() returns a new array

### Example 5: Valid Suppression

```typescript
// lwjf-suppress: tosorted-immutable
// category: local-only
// evidence: tempResults is created on line 5, only used for returning sorted, never accessed again
function processItems(items: Item[]): Item[] {
  const tempResults = items.map(transform)
  return tempResults.sort(compare)
}
```

**Verdict:** SUPPRESS - Local array from map(), mutation is safe
