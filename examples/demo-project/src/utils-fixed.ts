// Utility functions with FIXED code - no violations

// ============================================
// FIXED: RegExp hoisted to module level
// ============================================
// Compiled once at module load, reused on every call
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email: string): boolean {
  return EMAIL_REGEX.test(email);
}

// ============================================
// FIXED: Using .toSorted() (immutable)
// ============================================
// .toSorted() returns new array, doesn't mutate original
export function getSortedScores(scores: number[]): number[] {
  return scores.toSorted((a, b) => b - a);
}

// ============================================
// FIXED: Cached RegExp with Map
// ============================================
// Cache compiled patterns for reuse
const patternCache = new Map<string, RegExp>();

export function matchPattern(text: string, pattern: string): boolean {
  let regex = patternCache.get(pattern);
  if (!regex) {
    regex = new RegExp(pattern, 'gi');
    patternCache.set(pattern, regex);
  }
  return regex.test(text);
}
