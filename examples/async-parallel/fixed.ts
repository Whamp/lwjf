// Example: Correctly parallelized async operations
// This should NOT trigger any warnings

export async function loadDashboard(userId: string) {
  // All independent fetches run in parallel
  const [user, posts, notifications] = await Promise.all([
    fetchUser(userId),
    fetchPosts(userId),
    fetchNotifications(userId)
  ])
  
  return { user, posts, notifications }
}

export async function loadHomePage() {
  // Four independent fetches in parallel
  const [featured, recent, popular, categories] = await Promise.all([
    getFeaturedItems(),
    getRecentItems(),
    getPopularItems(),
    getCategories()
  ])
  
  return { featured, recent, popular, categories }
}

export async function loadUserProfile(userId: string) {
  // Mixed: some parallel, some sequential due to dependencies
  
  // First: fetch things that don't depend on each other
  const [user, settings] = await Promise.all([
    fetchUser(userId),
    fetchSettings(userId)
  ])
  
  // Then: fetch things that depend on user
  const posts = await fetchPosts(user.blogId)
  
  return { user, settings, posts }
}

// Mock functions for type checking
declare function fetchUser(id: string): Promise<{ id: string; name: string; blogId: string }>
declare function fetchPosts(blogId: string): Promise<{ id: string; title: string }[]>
declare function fetchNotifications(userId: string): Promise<{ id: string; message: string }[]>
declare function fetchSettings(userId: string): Promise<{ theme: string }>
declare function getFeaturedItems(): Promise<any[]>
declare function getRecentItems(): Promise<any[]>
declare function getPopularItems(): Promise<any[]>
declare function getCategories(): Promise<any[]>
