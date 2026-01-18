// Example: API routes with optimized parallel fetching

// Fixed 1: Start independent operations immediately
export async function GET(request: Request) {
  // Start both immediately
  const sessionPromise = auth()
  const configPromise = fetchConfig()
  
  // Wait for session first (needed for fetchData)
  const session = await sessionPromise
  
  // Run config and data in parallel
  const [config, data] = await Promise.all([
    configPromise,
    fetchData(session.user.id)
  ])
  
  return Response.json({ data, config })
}

// Fixed 2: Parallel calls after auth
export async function POST(request: Request) {
  const session = await auth()
  
  // All 3 depend only on session, so parallelize them
  const [profile, settings, notifications] = await Promise.all([
    getProfile(session.userId),
    getSettings(session.userId),
    getNotifications(session.userId)
  ])
  
  return Response.json({ profile, settings, notifications })
}

// Fixed 3: Parallel database queries
export async function PUT(request: Request) {
  const body = await request.json()
  
  // These don't depend on each other
  const [user, products, inventory] = await Promise.all([
    db.users.findOne({ id: body.userId }),
    db.products.findMany({ ids: body.productIds }),
    db.inventory.check(body.productIds)
  ])
  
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
