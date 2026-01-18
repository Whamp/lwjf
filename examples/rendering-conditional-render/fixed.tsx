// Example: Correctly handling conditional rendering with numbers
// These patterns won't render "0" unexpectedly

// Correct 1: Comparison operator
export function Badge({ count }: { count: number }) {
  return (
    <div>
      {count > 0 ? <span className="badge">{count}</span> : null}
    </div>
  )
}

// Correct 2: Double negation for boolean coercion
export function ItemList({ items }: { items: string[] }) {
  return (
    <div>
      {!!items.length && <span>({items.length} items)</span>}
    </div>
  )
}

// Correct 3: Boolean() for explicit coercion
export function CartSummary({ total }: { total: number }) {
  return (
    <div>
      {Boolean(total) && <div className="total">Total: ${total}</div>}
    </div>
  )
}

// Correct 4: Ternary with null
export function Notifications({ numItems }: { numItems: number }) {
  return (
    <header>
      {numItems > 0 ? <span className="notification-badge">{numItems}</span> : null}
    </header>
  )
}

// Correct 5: Boolean variable (not number)
export function FeatureFlag({ isEnabled }: { isEnabled: boolean }) {
  return (
    <div>
      {isEnabled && <span>Feature is on!</span>}
    </div>
  )
}

// Correct 6: String check (falsy string is empty, not rendered as "0")
export function UserGreeting({ name }: { name: string }) {
  return (
    <div>
      {name && <span>Hello, {name}!</span>}
    </div>
  )
}
