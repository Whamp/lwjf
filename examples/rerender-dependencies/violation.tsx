// Example: Object dependencies that should be narrowed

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

// Violation 1: Only user.id is used
export function UserProfile({ user }: { user: User }) {
  useEffect(() => {
    analytics.track('profile_view', { userId: user.id })
  }, [user])  // Should be [user.id]
  
  return <div>{user.name}</div>
}

// Violation 2: Only user.id used in callback
export function UserActions({ user }: { user: User }) {
  const handleClick = useCallback(() => {
    deleteUser(user.id)
  }, [user])  // Should be [user.id]
  
  return <button onClick={handleClick}>Delete</button>
}

// Violation 3: Derived value should be extracted
export function ResponsiveComponent({ dimensions }: { dimensions: Dimensions }) {
  useEffect(() => {
    if (dimensions.width < 768) {
      enableMobileMode()
    }
  }, [dimensions])  // Should compute isMobile = width < 768, use [isMobile]
  
  return <div />
}

// Violation 4: Only config.theme used
export function ThemedComponent({ config }: { config: { theme: string; other: object } }) {
  const styles = useMemo(() => {
    return getStyles(config.theme)
  }, [config])  // Should be [config.theme]
  
  return <div style={styles} />
}

// Violation 5: Multiple objects when specific props would work
export function DataDisplay({ data, options }: { data: object; options: object }) {
  useEffect(() => {
    console.log(data, options)
  }, [data, options])  // Likely should be specific properties
  
  return <div />
}

// Mock functions
declare const analytics: { track: (event: string, props: object) => void }
declare function deleteUser(id: string): void
declare function enableMobileMode(): void
declare function getStyles(theme: string): object
