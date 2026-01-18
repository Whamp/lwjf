# Rule: react-perf-rerender/narrow-dependencies

## What This Rule Detects

Object identifiers in `useEffect`, `useMemo`, or `useCallback` dependency arrays that may cause unnecessary re-runs when only specific properties are actually used.

**Pattern flagged:**
```typescript
useEffect(() => {
  console.log(user.id)
}, [user])  // user object in deps, but only user.id is used
```

**Better pattern:**
```typescript
useEffect(() => {
  console.log(user.id)
}, [user.id])  // Only the specific property
```

## Why It Matters

React compares dependencies by reference (`===`). Objects create new references on every render unless memoized, causing effects to re-run unnecessarily.

```typescript
// Every render creates a new user object
const user = { id: 1, name: 'Alice' }  // New reference each time!

useEffect(() => {
  loadUserData(user.id)
}, [user])  // Runs every render because user !== user
```

Using `user.id` (a primitive) avoids this because primitives compare by value.

## Your Evaluation Task

Look at the flagged code and determine:

1. **What properties are actually used in the effect?**
   - If only `user.id` is used, dependency should be `[user.id]`
   - If multiple properties, consider listing them all

2. **Is the object reference stable?**
   - From context/provider (usually stable)
   - From useRef (stable)
   - From useMemo with correct deps (stable)
   - From props (unstable unless parent memoizes)

3. **Is identity tracking intentional?**
   - Sometimes you want to re-run when ANY property changes
   - Document this intent if so

## Valid Suppression Categories

| Category | When Valid | Evidence Required |
|----------|------------|-------------------|
| `stable-reference` | Object is from context, ref, or properly memoized | Show where object is created |
| `identity-tracking` | Intentionally tracking object identity changes | Explain why all changes matter |
| `all-properties-used` | Effect uses all or most object properties | List the properties used |

## Examples

### Example 1: Should FIX (only id used)

```typescript
function UserProfile({ user }: { user: User }) {
  useEffect(() => {
    analytics.track('profile_view', { userId: user.id })
  }, [user])
  
  return <div>{user.name}</div>
}
```

**Verdict:** FIX - Only `user.id` is used in effect, change to `[user.id]`

### Example 2: Should FIX (derived value)

```typescript
function ResponsiveComponent({ dimensions }: Props) {
  useEffect(() => {
    if (dimensions.width < 768) {
      enableMobileMode()
    }
  }, [dimensions])
  
  return <div />
}
```

**Verdict:** FIX - Compute derived value outside effect:
```typescript
const isMobile = dimensions.width < 768

useEffect(() => {
  if (isMobile) {
    enableMobileMode()
  }
}, [isMobile])  // Boolean, only changes on breakpoint cross
```

### Example 3: Valid Suppression (stable context)

```typescript
function Component() {
  const user = useContext(UserContext)  // Stable reference from context
  
  // lwjf-suppress: narrow-dependencies
  // category: stable-reference
  // evidence: user comes from UserContext which only changes on login/logout
  useEffect(() => {
    initializeForUser(user)
  }, [user])
}
```

**Verdict:** SUPPRESS - Context values are typically stable

### Example 4: Valid Suppression (all properties used)

```typescript
function FormSync({ formData }: Props) {
  // lwjf-suppress: narrow-dependencies
  // category: all-properties-used
  // evidence: Effect syncs entire form to localStorage: name, email, phone, address
  useEffect(() => {
    localStorage.setItem('form', JSON.stringify(formData))
  }, [formData])
}
```

**Verdict:** SUPPRESS - All properties are used (JSON.stringify)

### Example 5: Should ESCALATE

```typescript
function DataSync({ config }: Props) {
  useEffect(() => {
    syncData(config)
  }, [config])
}
```

**Verdict:** ESCALATE - Unclear what `syncData` does with `config`. Need to see the function body to know if all properties are used or just some.
