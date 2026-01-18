// Example: Invalid suppressions that should be rejected
// These suppressions don't provide valid justification

import { useState } from 'react'

// Invalid: No evidence provided
export function BadSuppression1() {
  // lwjf-suppress: lazy-state-init
  // category: cheap-computation
  // evidence: it's fine
  const [data, setData] = useState(fetchInitialData())
  
  return <div>{data}</div>
}

// Invalid: Wrong category
export function BadSuppression2() {
  // lwjf-suppress: lazy-state-init
  // category: performance-not-critical
  // evidence: this page doesn't need to be fast
  const [config, setConfig] = useState(loadHeavyConfig())
  
  return <div>{JSON.stringify(config)}</div>
}

// Invalid: Claiming cheap when it's not
export function BadSuppression3() {
  // lwjf-suppress: lazy-state-init
  // category: cheap-computation
  // evidence: JSON.parse is fast
  const [items, setItems] = useState(JSON.parse(localStorage.getItem('bigList') || '[]'))
  
  return <div>{items.length} items</div>
}

// Invalid: Missing required fields
export function BadSuppression4() {
  // lwjf-suppress: lazy-state-init
  const [state, setState] = useState(computeExpensiveValue())
  
  return <div>{state}</div>
}

// Mock functions
declare function fetchInitialData(): any
declare function loadHeavyConfig(): object
declare function computeExpensiveValue(): any
