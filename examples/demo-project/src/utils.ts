// Utility functions with INTENTIONAL VIOLATIONS for testing LWJF

// ============================================
// VIOLATION: RegExp in function body
// ============================================
// Creates new RegExp on every call - should be hoisted
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// ============================================
// VIOLATION: Using .sort() (mutates array)
// ============================================
// .sort() mutates the original array - use .toSorted() instead
export function getSortedScores(scores: number[]): number[] {
  return scores.sort((a, b) => b - a);
}

// ============================================
// VIOLATION: RegExp with dynamic but cacheable pattern
// ============================================
// Even with variables, if pattern is constant it should be cached
export function matchPattern(text: string, pattern: string): boolean {
  const regex = new RegExp(pattern, 'gi');
  return regex.test(text);
}
