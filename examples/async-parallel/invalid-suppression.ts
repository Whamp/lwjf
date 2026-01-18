// Example: INVALID suppressions that should be rejected
// These show lazy or incorrect suppression patterns

export async function loadDashboardBadSuppress(userId: string) {
  // lwjf-suppress: react-perf-async/sequential-awaits
  // reason: intentional
  // ^^^ INVALID: "intentional" without explanation is not acceptable
  const user = await fetchUser(userId)
  const posts = await fetchPosts(userId)  // Note: uses userId, NOT user.anything
  const notifications = await fetchNotifications(userId)
  
  return { user, posts, notifications }
}

export async function loadProfileBadSuppress(userId: string) {
  // lwjf-suppress: react-perf-async/sequential-awaits
  // category: dependency
  // evidence: these depend on each other
  // ^^^ INVALID: Claims dependency but doesn't show WHICH variable
  const user = await fetchUser(userId)
  const settings = await fetchSettings(userId)  // Actually independent!
  
  return { user, settings }
}

export async function loadDataBadSuppress() {
  // lwjf-suppress: react-perf-async/sequential-awaits
  // category: performance
  // evidence: performance doesn't matter here
  // ^^^ INVALID: "performance doesn't matter" is not a valid category
  const a = await fetchA()
  const b = await fetchB()
  const c = await fetchC()
  
  return { a, b, c }
}

export async function noSuppressionAtAll(userId: string) {
  // No suppression comment at all - should still be flagged
  // and Judge should say FIX since these are clearly independent
  const user = await fetchUser(userId)
  const prefs = await fetchPreferences(userId)
  const history = await fetchHistory(userId)
  
  return { user, prefs, history }
}

export async function wrongCategorySuppress(orderId: string) {
  // lwjf-suppress: react-perf-async/sequential-awaits
  // category: rate-limiting
  // evidence: we don't want to overload the server
  // ^^^ INVALID: Claims rate-limiting but no specific API constraint named
  // This is actually just general caution, not a real rate limit
  const order = await fetchOrder(orderId)
  const items = await fetchOrderItems(orderId)
  
  return { order, items }
}

// Mock functions
declare function fetchUser(id: string): Promise<{ id: string }>
declare function fetchPosts(userId: string): Promise<any[]>
declare function fetchNotifications(userId: string): Promise<any[]>
declare function fetchSettings(userId: string): Promise<any>
declare function fetchA(): Promise<any>
declare function fetchB(): Promise<any>
declare function fetchC(): Promise<any>
declare function fetchPreferences(userId: string): Promise<any>
declare function fetchHistory(userId: string): Promise<any>
declare function fetchOrder(orderId: string): Promise<any>
declare function fetchOrderItems(orderId: string): Promise<any[]>
