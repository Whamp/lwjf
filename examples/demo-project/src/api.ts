// API module with INTENTIONAL VIOLATIONS for testing LWJF
// This file demonstrates patterns that trigger LWJF warnings

interface User {
  id: string;
  name: string;
  email: string;
}

interface Post {
  id: string;
  title: string;
  authorId: string;
}

interface Notification {
  id: string;
  message: string;
}

// Mock fetch functions
declare function fetchUser(id: string): Promise<User>;
declare function fetchPosts(userId: string): Promise<Post[]>;
declare function fetchNotifications(userId: string): Promise<Notification[]>;

// ============================================
// VIOLATION: Sequential awaits (independent)
// ============================================
// These three fetches are INDEPENDENT - they don't use each other's results.
// They should be parallelized with Promise.all().
export async function loadDashboard(userId: string) {
  const user = await fetchUser(userId);
  const posts = await fetchPosts(userId);
  const notifications = await fetchNotifications(userId);
  
  return { user, posts, notifications };
}

// ============================================
// VIOLATION: Sequential awaits in API route
// ============================================
// Same issue but in a route handler context
export async function GET(request: Request) {
  const userId = new URL(request.url).searchParams.get('userId')!;
  
  const user = await fetchUser(userId);
  const posts = await fetchPosts(userId);
  
  return Response.json({ user, posts });
}

// ============================================
// VALID: Dependent awaits (should NOT be flagged, or should SUPPRESS)
// ============================================
// This is a LEGITIMATE sequential pattern - second call depends on first
export async function loadUserWithBlogPosts(userId: string) {
  const user = await fetchUser(userId);
  // This ACTUALLY depends on user.id - can't parallelize
  const posts = await fetchPosts(user.id);
  
  return { user, posts };
}
