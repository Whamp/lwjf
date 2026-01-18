// Example: API routes with sequential awaits that could be parallelized

// Violation 1: Independent fetches done sequentially
export async function GET(request: Request) {
  // auth() and fetchConfig() don't depend on each other
  const session = await auth()
  const config = await fetchConfig()
  const data = await fetchData(session.user.id)
  return Response.json({ data, config })
}

// Violation 2: Multiple independent calls after auth
export async function POST(request: Request) {
  const session = await auth()
  // These 3 calls only depend on session, not each other
  const profile = await getProfile(session.userId)
  const settings = await getSettings(session.userId)
  const notifications = await getNotifications(session.userId)
  return Response.json({ profile, settings, notifications })
}

// Violation 3: Database queries that could be parallel
export async function PUT(request: Request) {
  const body = await request.json()
  const user = await db.users.findOne({ id: body.userId })
  const products = await db.products.findMany({ ids: body.productIds })
  const inventory = await db.inventory.check(body.productIds)
  return Response.json({ user, products, inventory })
}

// Mock types and functions
declare function auth(): Promise<{ user: { id: string }; userId: string }>
declare function fetchConfig(): Promise<object>
declare function fetchData(userId: string): Promise<object>
declare function getProfile(userId: string): Promise<object>
declare function getSettings(userId: string): Promise<object>
declare function getNotifications(userId: string): Promise<object[]>
declare const db: {
  users: { findOne: (q: any) => Promise<object> }
  products: { findMany: (q: any) => Promise<object[]> }
  inventory: { check: (ids: string[]) => Promise<object> }
}
