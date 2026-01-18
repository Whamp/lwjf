// Example: Correctly handling array sorting with immutability
// These patterns don't mutate the original array

interface User {
  id: string;
  name: string;
  active: boolean;
}

// Correct 1: Using toSorted() (modern browsers)
export function UserList({ users }: { users: User[] }) {
  // toSorted() creates a new array
  const sorted = users.toSorted((a, b) => a.name.localeCompare(b.name))
  return <div>{sorted.map(u => <span key={u.id}>{u.name}</span>)}</div>
}

// Correct 2: Spread first, then sort
export function UserListCompat({ users }: { users: User[] }) {
  // Spread creates a copy
  const sorted = [...users].sort((a, b) => a.name.localeCompare(b.name))
  return <div>{sorted.map(u => <span key={u.id}>{u.name}</span>)}</div>
}

// Correct 3: After filter (filter returns new array)
export function ActiveUsers({ users }: { users: User[] }) {
  // filter() already returns a new array
  const sorted = users
    .filter(u => u.active)
    .sort((a, b) => a.name.localeCompare(b.name))
  return <div>{sorted.map(u => <span key={u.id}>{u.name}</span>)}</div>
}

// Correct 4: After map (map returns new array)
export function TransformedUsers({ users }: { users: User[] }) {
  // map() already returns a new array
  const sorted = users
    .map(u => ({ ...u, displayName: u.name.toUpperCase() }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
  return <div>{sorted.map(u => <span key={u.id}>{u.displayName}</span>)}</div>
}

// Correct 5: State update with toSorted
export function SortableList() {
  const [items, setItems] = useState<User[]>([])
  
  const handleSort = () => {
    setItems(prev => prev.toSorted((a, b) => a.name.localeCompare(b.name)))
  }
  
  return <button onClick={handleSort}>Sort</button>
}

// Mock imports
import { useState } from 'react'
