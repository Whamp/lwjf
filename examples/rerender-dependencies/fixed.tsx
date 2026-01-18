// Example: Properly narrowed dependencies

import { useEffect, useMemo, useCallback } from 'react'

interface User {
  id: string
  name: string
  email: string
  settings: object
}

interface Dimensions {
  width: number
  height: number
}

// Fixed 1: Use specific property
export function UserProfile({ user }: { user: User }) {
  useEffect(() => {
    analytics.track('profile_view', { userId: user.id })
  }, [user.id])  // Only the property that's used
  
  return <div>{user.name}</div>
}

// Fixed 2: Specific property in callback
export function UserActions({ user }: { user: User }) {
  const userId = user.id
  
  const handleClick = useCallback(() => {
    deleteUser(userId)
  }, [userId])  // Primitive dependency
  
  return <button onClick={handleClick}>Delete</button>
}

// Fixed 3: Compute derived value outside
export function ResponsiveComponent({ dimensions }: { dimensions: Dimensions }) {
  const isMobile = dimensions.width < 768  // Derived boolean
  
  useEffect(() => {
    if (isMobile) {
      enableMobileMode()
    }
  }, [isMobile])  // Only changes on breakpoint transition
  
  return <div />
}

// Fixed 4: Use specific config property
export function ThemedComponent({ config }: { config: { theme: string; other: object } }) {
  const theme = config.theme
  
  const styles = useMemo(() => {
    return getStyles(theme)
  }, [theme])  // Only the theme string
  
  return <div style={styles} />
}

// Fixed 5: List multiple specific properties
export function DataDisplay({ 
  data, 
  options 
}: { 
  data: { id: string; value: number }
  options: { format: string }
}) {
  useEffect(() => {
    console.log(data.id, data.value, options.format)
  }, [data.id, data.value, options.format])  // All specific properties
  
  return <div />
}

// Also valid: When you intentionally want object identity tracking
export function FormSync({ formData }: { formData: Record<string, string> }) {
  // When you genuinely need to sync the entire object
  useEffect(() => {
    localStorage.setItem('form', JSON.stringify(formData))
  }, [formData])  // Valid - all properties are used via JSON.stringify
  
  return <div />
}

// Mock functions
declare const analytics: { track: (event: string, props: object) => void }
declare function deleteUser(id: string): void
declare function enableMobileMode(): void
declare function getStyles(theme: string): object
