// Example: Valid suppression for lazy-state-init rule
// These are rare but legitimate cases where immediate call is acceptable

import { useState } from 'react'

// Valid suppression: Trivially cheap function that just returns a config value
export function ThemeProvider() {
  // lwjf-suppress: lazy-state-init
  // category: cheap-computation
  // evidence: getDefaultTheme() returns theme.default from imported config, O(1) property access
  const [theme, setTheme] = useState(getDefaultTheme())
  
  return <div data-theme={theme}>{/* children */}</div>
}

// Valid suppression: Built-in cheap constructor
export function DebugTimer() {
  // lwjf-suppress: lazy-state-init
  // category: cheap-computation  
  // evidence: Date.now() is a trivial built-in, single CPU instruction
  const [startTime, setStartTime] = useState(Date.now())
  
  return <div>Started: {startTime}</div>
}

// Mock
declare function getDefaultTheme(): string
