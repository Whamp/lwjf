// Example: Correctly using lazy state initialization
// These patterns only run the function on initial render

import { useState } from 'react'

// Correct 1: Arrow function wrapper for JSON.parse
export function UserSettings() {
  // JSON.parse only runs on initial render
  const [settings, setSettings] = useState(() => 
    JSON.parse(localStorage.getItem('settings') || '{}')
  )
  
  return <div>{JSON.stringify(settings)}</div>
}

// Correct 2: Arrow function for expensive computation
export function SearchableList({ items }: { items: string[] }) {
  // buildSearchIndex() only runs on initial render
  const [index, setIndex] = useState(() => buildSearchIndex(items))
  
  return <div>Index size: {index.size}</div>
}

// Correct 3: Arrow function for object initialization
export function FormWithDefaults() {
  // getDefaultFormValues() only runs on initial render
  const [formData, setFormData] = useState(() => getDefaultFormValues())
  
  return <form>{/* form fields */}</form>
}

// Correct 4: Arrow function for method call
export function ConfiguredComponent() {
  // config.getInitialState() only runs on initial render
  const [state, setState] = useState(() => config.getInitialState())
  
  return <div>{state.mode}</div>
}

// Also correct: Simple values don't need lazy initialization
export function Counter() {
  const [count, setCount] = useState(0)  // Primitive - no function call
  const [name, setName] = useState('')   // Primitive - no function call
  return <div>{count} - {name}</div>
}

// Mock types and functions
declare function buildSearchIndex(items: string[]): Map<string, number>
declare function getDefaultFormValues(): Record<string, string>
declare const config: { getInitialState: () => { mode: string } }
