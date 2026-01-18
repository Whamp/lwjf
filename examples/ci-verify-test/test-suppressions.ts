// Test file for lwjf-ci-verify
// Contains valid and invalid suppressions for testing

// Valid suppression - has all required fields
// lwjf-suppress: react-perf-async/sequential-awaits
// category: dependency
// evidence: fetchPosts requires user.blogId from first await result
async function validExample() {
  const user = await fetchUser(userId);
  const posts = await fetchPosts(user.blogId);
  return { user, posts };
}

// Invalid suppression - missing category
// lwjf-suppress: react-perf-async/sequential-awaits
// evidence: some reason
async function missingCategory() {
  const a = await fetchA();
  const b = await fetchB();
  return { a, b };
}

// Invalid suppression - missing evidence
// lwjf-suppress: react-perf-async/sequential-awaits
// category: dependency
async function missingEvidence() {
  const a = await fetchA();
  const b = await fetchB();
  return { a, b };
}

// Invalid suppression - evidence too short
// lwjf-suppress: react-perf-async/sequential-awaits
// category: dependency
// evidence: depends
async function shortEvidence() {
  const a = await fetchA();
  const b = await fetchB();
  return { a, b };
}

// Valid suppression with different category
// lwjf-suppress: react-perf-async/sequential-awaits
// category: rate-limiting
// evidence: External payment API requires max 1 concurrent request per user session
async function rateLimitExample() {
  const charge = await createCharge(amount);
  const receipt = await generateReceipt(charge.id);
  return receipt;
}
