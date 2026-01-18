// Example: Correctly handling RegExp creation
// These patterns avoid recreating RegExp on every render

import { useMemo } from 'react'

// Module-level constant for static patterns
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

// Correct 1: Static pattern hoisted to module scope
export function EmailValidator({ email }: { email: string }) {
  return <div>{EMAIL_REGEX.test(email) ? 'Valid' : 'Invalid'}</div>
}

// Correct 2: Dynamic pattern with useMemo
export function Highlighter({ text, query }: { text: string; query: string }) {
  const regex = useMemo(
    () => new RegExp(`(${escapeRegex(query)})`, 'gi'),
    [query]
  )
  const parts = text.split(regex)
  
  return <span>{parts.map((p, i) => <span key={i}>{p}</span>)}</span>
}

// Correct 3: Factory function that caches (for non-React contexts)
const regexCache = new Map<string, RegExp>()
function getCachedRegex(pattern: string, flags: string = ''): RegExp {
  const key = `${pattern}:${flags}`
  if (!regexCache.has(key)) {
    regexCache.set(key, new RegExp(pattern, flags))
  }
  return regexCache.get(key)!
}

export function countMatches(text: string, pattern: string): number {
  const regex = getCachedRegex(pattern, 'g')
  // Reset lastIndex for global regex
  regex.lastIndex = 0
  return (text.match(regex) || []).length
}

// Helper to escape special regex characters
function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
