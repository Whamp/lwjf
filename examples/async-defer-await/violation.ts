// Example: Await before conditional that could be deferred

// Violation 1: Await before skipProcessing check
async function handleRequest(userId: string, skipProcessing: boolean) {
  const userData = await fetchUserData(userId)  // Blocks even when skipping!
  
  if (skipProcessing) {
    return { skipped: true }  // userData not used here
  }
  
  return processUserData(userData)
}

// Violation 2: Await before existence check
async function updateResource(resourceId: string, userId: string) {
  const permissions = await fetchPermissions(userId)  // Fetched before we know if resource exists
  const resource = await getResource(resourceId)
  
  if (!resource) {
    return { error: 'Not found' }  // permissions not used in this path
  }
  
  if (!permissions.canEdit) {
    return { error: 'Forbidden' }
  }
  
  return updateResourceData(resource, permissions)
}

// Violation 3: Multiple awaits before early return
async function processPayment(orderId: string, dryRun: boolean) {
  const order = await getOrder(orderId)
  const inventory = await checkInventory(order.items)
  const shipping = await calculateShipping(order.address)
  
  if (dryRun) {
    return { preview: true }  // None of the awaited values used!
  }
  
  return submitPayment(order, inventory, shipping)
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
