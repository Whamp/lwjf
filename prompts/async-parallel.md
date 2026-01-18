# Rule: react-perf-async/sequential-awaits

## What This Rule Detects

Sequential `await` statements in the same block that might be parallelizable with `Promise.all()`.

**Pattern flagged:**
```typescript
const a = await fetchA()
const b = await fetchB()
const c = await fetchC()
```

**Potential fix:**
```typescript
const [a, b, c] = await Promise.all([
  fetchA(),
  fetchB(),
  fetchC()
])
```

## Why It Matters

Sequential awaits execute one after another. If the operations are independent (don't depend on each other's results), parallelizing them can provide 2-10× speedup.

## Your Evaluation Task

Look at the flagged code and determine:

1. **Are the operations independent?**
   - Does `fetchB()` use any result from `fetchA()`?
   - Check the function arguments carefully
   - Check if variables from earlier awaits appear in later ones

2. **Are there ordering requirements?**
   - Side effects that must happen in sequence?
   - Rate limiting on the API?
   - Transactional semantics?

3. **Is the fix safe?**
   - Would Promise.all() change error handling behavior?
   - Are there any try/catch blocks that depend on order?

## Valid Suppression Categories

| Category | When Valid | Evidence Required |
|----------|------------|-------------------|
| `dependency` | Second operation uses first's result | Show the variable usage |
| `side-effect-ordering` | Side effects must be ordered | Describe the side effects |
| `rate-limiting` | API requires sequential access | Name the API constraint |
| `error-semantics` | Must stop on first error | Explain why partial success fails |

## Examples

### Example 1: Should FIX

```typescript
async function loadDashboard() {
  const user = await fetchUser()
  const posts = await fetchPosts()
  const notifications = await fetchNotifications()
  return { user, posts, notifications }
}
```

**Verdict:** FIX - All three fetches are independent (no shared arguments or results used by others)

### Example 2: Should SUPPRESS (dependency)

```typescript
async function loadUserPosts(userId: string) {
  const user = await fetchUser(userId)
  const posts = await fetchPosts(user.blogId)  // Uses user.blogId!
  return { user, posts }
}
```

**Verdict:** SUPPRESS
- Category: `dependency`
- Evidence: `fetchPosts(user.blogId)` depends on `user.blogId` from first await
- Suppression: `// lwjf-suppress: sequential-awaits | dependency | fetchPosts needs user.blogId from first await`

### Example 3: Should SUPPRESS (partial dependency)

```typescript
async function loadProfile(userId: string) {
  const user = await fetchUser(userId)
  const posts = await fetchPosts(user.blogId)
  const settings = await fetchSettings(userId)  // Independent!
}
```

**Verdict:** FIX (partial) - `settings` could run in parallel with `user`, even if `posts` must wait. Suggest:
```typescript
const [user, settings] = await Promise.all([fetchUser(userId), fetchSettings(userId)])
const posts = await fetchPosts(user.blogId)
```

### Example 4: Should ESCALATE

```typescript
async function processPayment(orderId: string) {
  const order = await validateOrder(orderId)
  const payment = await chargeCard(order.total)
  const receipt = await sendReceipt(payment.id)
}
```

**Verdict:** ESCALATE - These look like they might have transactional dependencies, but it's unclear if `chargeCard` actually needs the validation result or just the orderId. Need human to clarify payment flow requirements.
