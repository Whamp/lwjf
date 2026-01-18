# Rule: react-perf-async/defer-await

## What This Rule Detects

`await` expressions before conditional branches (if statements with early returns) where the awaited value isn't used in the condition or early return.

**Pattern flagged:**
```typescript
async function handleRequest(userId: string, skipProcessing: boolean) {
  const userData = await fetchUserData(userId)  // Blocks even when skipping
  
  if (skipProcessing) {
    return { skipped: true }  // userData not used here!
  }
  
  return processUserData(userData)
}
```

**Better pattern:**
```typescript
async function handleRequest(userId: string, skipProcessing: boolean) {
  if (skipProcessing) {
    return { skipped: true }  // Returns immediately, no await
  }
  
  const userData = await fetchUserData(userId)  // Only fetched when needed
  return processUserData(userData)
}
```

## Why It Matters

When you `await` before a conditional check:
1. The early exit path is blocked waiting for the fetch
2. Server resources are held unnecessarily
3. Latency increases for requests that would have returned early

This is especially costly when:
- The early return path is frequently taken
- The deferred operation is expensive (network, database)

## Your Evaluation Task

Look at the flagged code and determine:

1. **Is the awaited value used in the condition?**
   ```typescript
   const user = await getUser()
   if (!user) return null  // Used in condition - VALID, don't change
   ```

2. **Is the awaited value used in the early return?**
   ```typescript
   const data = await fetchData()
   if (error) return { error, data }  // Used in return - VALID, don't change
   ```

3. **Is prefetching intentional?**
   - Sometimes you want to warm a cache
   - Sometimes parallel fetch is started before the check

## Valid Suppression Categories

| Category | When Valid | Evidence Required |
|----------|------------|-------------------|
| `used-in-condition` | Awaited value is used in the if test | Show the condition using the variable |
| `used-in-return` | Awaited value is in the early return | Show the return statement |
| `cache-warming` | Intentionally fetching early for cache | Explain the caching strategy |

## Examples

### Example 1: Should FIX (unused in early path)

```typescript
async function updateResource(resourceId: string, userId: string) {
  const permissions = await fetchPermissions(userId)
  const resource = await getResource(resourceId)
  
  if (!resource) {
    return { error: 'Not found' }  // permissions not used!
  }
  
  if (!permissions.canEdit) {
    return { error: 'Forbidden' }
  }
  
  return await updateResourceData(resource, permissions)
}
```

**Verdict:** FIX - Fetch `resource` first, then `permissions` only if resource exists

### Example 2: Should SUPPRESS (used in condition)

```typescript
async function getUser(userId: string, requireActive: boolean) {
  const user = await fetchUser(userId)
  
  if (!user) {
    return null
  }
  
  if (requireActive && !user.isActive) {
    return null
  }
  
  return user
}
```

**Verdict:** SUPPRESS
- Category: `used-in-condition`
- Evidence: `!user` check requires the awaited value

### Example 3: Should SUPPRESS (used in return)

```typescript
async function processOrder(orderId: string, dryRun: boolean) {
  const order = await fetchOrder(orderId)
  
  if (dryRun) {
    return { dryRun: true, order }  // order IS returned
  }
  
  return processOrder(order)
}
```

**Verdict:** SUPPRESS
- Category: `used-in-return`
- Evidence: `{ dryRun: true, order }` includes the awaited value

### Example 4: Should FIX (reorder awaits)

```typescript
async function handleUpload(fileId: string, userId: string) {
  const quota = await checkQuota(userId)
  const file = await getFile(fileId)
  
  if (!file) {
    return { error: 'File not found' }
  }
  
  if (quota.exceeded) {
    return { error: 'Quota exceeded' }
  }
  
  return uploadFile(file)
}
```

**Verdict:** FIX - Check file existence first (cheaper), then check quota:
```typescript
const file = await getFile(fileId)
if (!file) return { error: 'File not found' }

const quota = await checkQuota(userId)
if (quota.exceeded) return { error: 'Quota exceeded' }
```
