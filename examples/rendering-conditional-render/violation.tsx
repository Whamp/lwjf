// Example: Code that SHOULD trigger the conditional-render warning
// These patterns will render "0" when the condition is 0

// Violation 1: count can be 0
export function Badge({ count }: { count: number }) {
  return (
    <div>
      {count && <span className="badge">{count}</span>}
    </div>
  )
}

// Violation 2: items.length is 0 for empty array
export function ItemList({ items }: { items: string[] }) {
  return (
    <div>
      {items.length && <span>({items.length} items)</span>}
    </div>
  )
}

// Violation 3: total can be 0
export function CartSummary({ total }: { total: number }) {
  return (
    <div>
      {total && <div className="total">Total: ${total}</div>}
    </div>
  )
}

// Violation 4: numItems in expression
export function Notifications({ numItems }: { numItems: number }) {
  return (
    <header>
      {numItems && <span className="notification-badge">{numItems}</span>}
    </header>
  )
}

// Violation 5: quantity prop
export function QuantityBadge({ quantity }: { quantity: number }) {
  return (
    <div>
      {quantity && <span>{quantity} in cart</span>}
    </div>
  )
}
