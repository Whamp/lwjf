// Example: Code that SHOULD trigger the sequential-awaits warning
// This is a valid violation - these operations are independent

export async function loadDashboard(userId: string) {
  // These three fetches don't depend on each other's results
  // They should be parallelized with Promise.all()
  const user = await fetchUser(userId)
  const posts = await fetchPosts(userId)
  const notifications = await fetchNotifications(userId)
  
  return { user, posts, notifications }
}

export async function loadHomePage() {
  // Another example - all independent fetches
  const featured = await getFeaturedItems()
  const recent = await getRecentItems()
  const popular = await getPopularItems()
  const categories = await getCategories()
  
  return { featured, recent, popular, categories }
}

// Mock functions for type checking
declare function fetchUser(id: string): Promise<{ id: string; name: string }>
declare function fetchPosts(userId: string): Promise<{ id: string; title: string }[]>
declare function fetchNotifications(userId: string): Promise<{ id: string; message: string }[]>
declare function getFeaturedItems(): Promise<any[]>
declare function getRecentItems(): Promise<any[]>
declare function getPopularItems(): Promise<any[]>
declare function getCategories(): Promise<any[]>
