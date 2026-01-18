// Example: Properly deferred awaits - check conditions before fetching

// Fixed 1: Check skipProcessing before awaiting
async function handleRequest(userId: string, skipProcessing: boolean) {
  if (skipProcessing) {
    return { skipped: true }  // Returns immediately, no await
  }
  
  const userData = await fetchUserData(userId)  // Only fetched when needed
  return processUserData(userData)
}

// Fixed 2: Check resource existence before fetching permissions
async function updateResource(resourceId: string, userId: string) {
  const resource = await getResource(resourceId)
  
  if (!resource) {
    return { error: 'Not found' }  // Returns early, no permissions fetch
  }
  
  const permissions = await fetchPermissions(userId)
  
  if (!permissions.canEdit) {
    return { error: 'Forbidden' }
  }
  
  return updateResourceData(resource, permissions)
}

// Fixed 3: Check dryRun before expensive operations
async function processPayment(orderId: string, dryRun: boolean) {
  if (dryRun) {
    return { preview: true }  // Returns immediately
  }
  
  const order = await getOrder(orderId)
  const [inventory, shipping] = await Promise.all([
    checkInventory(order.items),
    calculateShipping(order.address)
  ])
  
  return submitPayment(order, inventory, shipping)
}

// Also valid: When awaited value IS used in condition
async function getUser(userId: string, requireActive: boolean) {
  const user = await fetchUser(userId)  // Must await - used in condition
  
  if (!user) {
    return null  // user IS checked here
  }
  
  if (requireActive && !user.isActive) {
    return null  // user IS checked here
  }
  
  return user
}

// Mock types and functions
declare function fetchUserData(id: string): Promise<object>
declare function processUserData(data: object): object
declare function fetchPermissions(id: string): Promise<{ canEdit: boolean }>
declare function getResource(id: string): Promise<object | null>
declare function updateResourceData(r: object, p: object): object
declare function getOrder(id: string): Promise<{ items: string[]; address: string }>
declare function checkInventory(items: string[]): Promise<object>
declare function calculateShipping(addr: string): Promise<number>
declare function submitPayment(o: object, i: object, s: number): object
declare function fetchUser(id: string): Promise<{ isActive: boolean } | null>
