# Rule: react-perf-async/sequential-awaits (API Routes Context)

## What This Rule Detects

Sequential `await` statements in API route handlers (GET, POST, PUT, DELETE, etc.) that might be parallelizable.

**Pattern flagged:**
```typescript
export async function GET(request: Request) {
  const session = await auth()
  const config = await fetchConfig()
  const data = await fetchData(session.user.id)
  return Response.json({ data, config })
}
```

**Potential fix (start independent operations immediately):**
```typescript
export async function GET(request: Request) {
  const sessionPromise = auth()
  const configPromise = fetchConfig()
  const session = await sessionPromise
  const [config, data] = await Promise.all([
    configPromise,
    fetchData(session.user.id)
  ])
  return Response.json({ data, config })
}
```

## Why It Matters in API Routes

API route latency directly impacts user experience and TTFB (Time to First Byte). Sequential awaits in route handlers are especially costly because:

1. Each await adds network round-trip time
2. Server resources are held while waiting
3. Cold start time compounds with sequential fetches

## Your Evaluation Task

Look at the flagged code and determine:

1. **Which operations are truly independent?**
   - `auth()` and `fetchConfig()` - likely independent
   - `fetchData(session.user.id)` - depends on `session`

2. **Can we start independent operations early?**
   - Even if we need to await `session` eventually, we can start `configPromise` immediately

3. **Are there partial parallelization opportunities?**
   - Sometimes 2 of 4 operations are independent

## Valid Suppression Categories

| Category | When Valid | Evidence Required |
|----------|------------|-------------------|
| `dependency` | Second operation uses first's result | Show the variable usage |
| `side-effect-ordering` | Side effects must be ordered (e.g., audit log before action) | Describe the side effects |
| `error-semantics` | Must stop on first error | Explain why partial execution is harmful |

## Examples

### Example 1: Should FIX (auth and config are independent)

```typescript
export async function GET(request: Request) {
  const session = await auth()
  const config = await fetchConfig()  // Doesn't need session!
  const data = await fetchData(session.user.id)
  return Response.json({ data, config })
}
```

**Verdict:** FIX - `fetchConfig()` doesn't depend on `session`, can start immediately

**Suggested fix:**
```typescript
export async function GET(request: Request) {
  const sessionPromise = auth()
  const configPromise = fetchConfig()  // Start immediately
  const session = await sessionPromise
  const [config, data] = await Promise.all([
    configPromise,
    fetchData(session.user.id)
  ])
  return Response.json({ data, config })
}
```

### Example 2: Should SUPPRESS (strict dependency chain)

```typescript
export async function POST(request: Request) {
  const session = await auth()
  const user = await getUser(session.userId)
  const permissions = await getPermissions(user.role)
  return Response.json({ permissions })
}
```

**Verdict:** SUPPRESS
- Category: `dependency`
- Evidence: `getUser(session.userId)` needs session, `getPermissions(user.role)` needs user

### Example 3: Should FIX (partial parallelization possible)

```typescript
export async function GET(request: Request) {
  const session = await auth()
  const profile = await getProfile(session.userId)
  const settings = await getSettings(session.userId)
  const notifications = await getNotifications(session.userId)
  return Response.json({ profile, settings, notifications })
}
```

**Verdict:** FIX (partial) - After getting `session`, the next 3 calls are independent:
```typescript
const session = await auth()
const [profile, settings, notifications] = await Promise.all([
  getProfile(session.userId),
  getSettings(session.userId),
  getNotifications(session.userId)
])
```

### Example 4: Should ESCALATE

```typescript
export async function POST(request: Request) {
  const order = await createOrder(request)
  const payment = await processPayment(order.id)
  const confirmation = await sendConfirmation(payment.id)
  return Response.json({ confirmation })
}
```

**Verdict:** ESCALATE - This looks like a transactional sequence where order matters, but unclear if these MUST be sequential or if error handling allows parallelization. Need human to clarify business requirements.
