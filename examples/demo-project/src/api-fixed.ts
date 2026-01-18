// API module with FIXED code - no violations
// This file demonstrates the correct patterns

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
// FIXED: Parallelized with Promise.all()
// ============================================
// Independent fetches now run in parallel - 3x faster!
export async function loadDashboard(userId: string) {
  const [user, posts, notifications] = await Promise.all([
    fetchUser(userId),
    fetchPosts(userId),
    fetchNotifications(userId)
  ]);
  
  return { user, posts, notifications };
}

// ============================================
// FIXED: Parallelized API route
// ============================================
export async function GET(request: Request) {
  const userId = new URL(request.url).searchParams.get('userId')!;
  
  const [user, posts] = await Promise.all([
    fetchUser(userId),
    fetchPosts(userId)
  ]);
  
  return Response.json({ user, posts });
}

// ============================================
// CORRECTLY SEQUENTIAL: With suppression
// ============================================
// This is legitimately sequential - second call depends on first
export async function loadUserWithBlogPosts(userId: string) {
  // lwjf-suppress: sequential-awaits | dependency | fetchPosts(user.id) needs user.id from first await
  const user = await fetchUser(userId);
  const posts = await fetchPosts(user.id);
  
  return { user, posts };
}
