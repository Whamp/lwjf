// Example: Code that SHOULD trigger the lazy-state-init error
// These patterns run the function on every render unnecessarily

import { useState } from 'react'

// Violation 1: JSON.parse in useState
export function UserSettings() {
  // JSON.parse runs on EVERY render, even though value only used once
  const [settings, setSettings] = useState(JSON.parse(localStorage.getItem('settings') || '{}'))
  
  return <div>{JSON.stringify(settings)}</div>
}

// Violation 2: Expensive computation
export function SearchableList({ items }: { items: string[] }) {
  // buildSearchIndex() runs on EVERY render
  const [index, setIndex] = useState(buildSearchIndex(items))
  
  return <div>Index size: {index.size}</div>
}

// Violation 3: Function call returning object
export function FormWithDefaults() {
  // getDefaultFormValues() runs on EVERY render
  const [formData, setFormData] = useState(getDefaultFormValues())
  
  return <form>{/* form fields */}</form>
}

// Violation 4: Method call
export function ConfiguredComponent() {
  // config.getInitialState() runs on EVERY render
  const [state, setState] = useState(config.getInitialState())
  
  return <div>{state.mode}</div>
}

// Mock types and functions
declare function buildSearchIndex(items: string[]): Map<string, number>
declare function getDefaultFormValues(): Record<string, string>
declare const config: { getInitialState: () => { mode: string } }
