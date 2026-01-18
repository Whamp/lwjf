// Example: Code that SHOULD trigger the tosorted-immutable warning
// These patterns mutate arrays that shouldn't be mutated

interface User {
  id: string;
  name: string;
  active: boolean;
}

// Violation 1: Sorting props directly
export function UserList({ users }: { users: User[] }) {
  // MUTATES the parent's users array!
  const sorted = users.sort((a, b) => a.name.localeCompare(b.name))
  return <div>{sorted.map(u => <span key={u.id}>{u.name}</span>)}</div>
}

// Violation 2: Sorting inside useMemo (still mutates!)
export function MemoizedList({ users }: { users: User[] }) {
  // useMemo doesn't prevent mutation
  const sorted = useMemo(
    () => users.sort((a, b) => a.name.localeCompare(b.name)),
    [users]
  )
  return <div>{sorted.map(u => <span key={u.id}>{u.name}</span>)}</div>
}

// Violation 3: Sorting state
export function SortableList() {
  const [items, setItems] = useState<User[]>([])
  
  const handleSort = () => {
    // MUTATES state directly!
    const sorted = items.sort((a, b) => a.name.localeCompare(b.name))
    setItems(sorted)
  }
  
  return <button onClick={handleSort}>Sort</button>
}

// Violation 4: Variable that might be reused
export function processUsers(users: User[]): User[] {
  // Caller's array gets mutated
  return users.sort((a, b) => a.name.localeCompare(b.name))
}

// Mock imports
import { useState, useMemo } from 'react'
