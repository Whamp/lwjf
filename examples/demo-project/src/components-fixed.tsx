// React components with FIXED code - no violations
import React, { useState, useEffect, useMemo } from 'react';

// ============================================
// FIXED: useState with lazy initializer
// ============================================
// Lazy function only runs once on mount
function ProductList({ products, searchTerm }: { products: Product[]; searchTerm: string }) {
  // GOOD: Lazy initializer - expensiveFilter only runs once
  const [filtered, setFiltered] = useState(() => expensiveFilter(products, searchTerm));
  
  return (
    <ul>
      {filtered.map(p => <li key={p.id}>{p.name}</li>)}
    </ul>
  );
}

// ============================================
// FIXED: Memoized options object
// ============================================
// useMemo ensures stable reference
function UserProfile({ user }: { user: User }) {
  const options = useMemo(() => ({ includeDetails: true, format: 'full' }), []);
  
  useEffect(() => {
    // Now this only runs when user.id changes
    fetchUserData(user.id, options);
  }, [user.id, options]);
  
  return <div>{user.name}</div>;
}

// ============================================
// FIXED: Explicit boolean check
// ============================================
// count > 0 is always boolean, never renders "0"
function NotificationBadge({ count }: { count: number }) {
  return (
    <div>
      {count > 0 && <span className="badge">{count}</span>}
    </div>
  );
}

// Types and mocks
interface Product {
  id: string;
  name: string;
  price: number;
}

interface User {
  id: string;
  name: string;
}

declare function expensiveFilter(products: Product[], term: string): Product[];
declare function fetchUserData(id: string, options: object): Promise<void>;

export { ProductList, UserProfile, NotificationBadge };
