// Example: Valid suppressions with proper justification
// These SHOULD trigger the warning but the suppression is legitimate

export async function loadUserWithPosts(userId: string) {
  // lwjf-suppress: react-perf-async/sequential-awaits
  // category: dependency
  // evidence: fetchPosts(user.blogId) requires user.blogId from first await
  const user = await fetchUser(userId)
  const posts = await fetchPosts(user.blogId)
  
  return { user, posts }
}

export async function processOrder(orderId: string) {
  // lwjf-suppress: react-perf-async/sequential-awaits
  // category: side-effect-ordering
  // evidence: Must validate before charging; charge creates payment record that receipt needs
  const order = await validateOrder(orderId)
  const payment = await chargeCard(order.id, order.total)
  const receipt = await generateReceipt(payment.transactionId)
  
  return receipt
}

export async function syncToExternalApi(items: string[]) {
  // lwjf-suppress: react-perf-async/sequential-awaits
  // category: rate-limiting
  // evidence: External API (Stripe) rate limits to 1 request per 100ms
  const result1 = await syncItem(items[0])
  const result2 = await syncItem(items[1])
  const result3 = await syncItem(items[2])
  
  return [result1, result2, result3]
}

export async function createUserWithProfile(data: UserData) {
  // lwjf-suppress: react-perf-async/sequential-awaits
  // category: error-semantics
  // evidence: If user creation fails, must not create orphaned profile; no partial state acceptable
  const user = await createUser(data.email)
  const profile = await createProfile(user.id, data.name)
  const settings = await initializeSettings(user.id)
  
  return { user, profile, settings }
}

// Types and mocks
interface UserData {
  email: string
  name: string
}

declare function fetchUser(id: string): Promise<{ id: string; blogId: string }>
declare function fetchPosts(blogId: string): Promise<any[]>
declare function validateOrder(id: string): Promise<{ id: string; total: number }>
declare function chargeCard(orderId: string, amount: number): Promise<{ transactionId: string }>
declare function generateReceipt(txId: string): Promise<{ url: string }>
declare function syncItem(id: string): Promise<{ synced: boolean }>
declare function createUser(email: string): Promise<{ id: string }>
declare function createProfile(userId: string, name: string): Promise<{ id: string }>
declare function initializeSettings(userId: string): Promise<{ id: string }>
