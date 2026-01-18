// Test file for all suppression formats
// Tests: multi-line, compact (pipe-delimited), and inline formats

// === MULTI-LINE FORMAT (original) ===

// Valid multi-line
// lwjf-suppress: react-perf-async/sequential-awaits
// category: dependency
// evidence: fetchPosts requires user.blogId from first await result
async function multiLineValid() {
  const user = await fetchUser(userId);
  const posts = await fetchPosts(user.blogId);
  return { user, posts };
}

// Invalid multi-line - missing category
// lwjf-suppress: react-perf-async/sequential-awaits
// evidence: some reason here
async function multiLineMissingCategory() {
  const a = await fetchA();
  const b = await fetchB();
  return { a, b };
}

// === COMPACT FORMAT (pipe-delimited) ===

// Valid compact
// lwjf-suppress: sequential-awaits | dependency | fetchPosts needs user.blogId from first await
async function compactValid() {
  const user = await fetchUser(userId);
  const posts = await fetchPosts(user.blogId);
  return { user, posts };
}

// Valid compact with full rule ID
// lwjf-suppress: react-perf-async/sequential-awaits | rate-limiting | Stripe API limits to 1 request per 100ms
async function compactValidFull() {
  const charge = await createCharge(amount);
  const receipt = await sendReceipt(charge.id);
  return receipt;
}

// Invalid compact - missing evidence
// lwjf-suppress: sequential-awaits | dependency |
async function compactMissingEvidence() {
  const a = await fetchA();
  const b = await fetchB();
  return { a, b };
}

// === INLINE FORMAT ===

async function inlineValid() {
  const user = await fetchUser(userId);
  const posts = await fetchPosts(user.blogId); // lwjf-suppress: sequential-awaits | dependency | uses user.blogId from previous await
  return { user, posts };
}

async function inlineShortEvidence() {
  const a = await fetchA();
  const b = await fetchB(); // lwjf-suppress: sequential-awaits | dependency | short
  return { a, b };
}
