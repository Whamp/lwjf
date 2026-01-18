// Example: Code that SHOULD trigger the hoist-regexp warning
// These patterns create RegExp on every render/call

import { useMemo } from 'react'

// Violation 1: Static pattern inside component
export function EmailValidator({ email }: { email: string }) {
  // Pattern is static - should be hoisted to module scope
  const regex = new RegExp('^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$')
  
  return <div>{regex.test(email) ? 'Valid' : 'Invalid'}</div>
}

// Violation 2: Dynamic pattern without memoization
export function Highlighter({ text, query }: { text: string; query: string }) {
  // Created on every render, should use useMemo
  const regex = new RegExp(`(${query})`, 'gi')
  const parts = text.split(regex)
  
  return <span>{parts.map((p, i) => <span key={i}>{p}</span>)}</span>
}

// Violation 3: RegExp in event handler
export function SearchInput({ onSearch }: { onSearch: (matches: string[]) => void }) {
  const handleSubmit = (query: string, text: string) => {
    // Created on every call
    const regex = new RegExp(query, 'g')
    const matches = text.match(regex)
    onSearch(matches || [])
  }
  
  return <input onChange={(e) => handleSubmit(e.target.value, 'sample')} />
}

// Violation 4: Utility function that's called frequently
export function countMatches(text: string, pattern: string): number {
  // If this is called in render, RegExp is created each time
  const regex = new RegExp(pattern, 'g')
  return (text.match(regex) || []).length
}
