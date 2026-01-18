// React components with INTENTIONAL VIOLATIONS for testing LWJF
import React, { useState, useEffect, useMemo } from 'react';

// ============================================
// VIOLATION: useState with function call
// ============================================
// The expensive filter runs on EVERY render, not just initialization
function ProductList({ products, searchTerm }: { products: Product[]; searchTerm: string }) {
  // BAD: expensiveFilter runs every render
  const [filtered, setFiltered] = useState(expensiveFilter(products, searchTerm));
  
  return (
    <ul>
      {filtered.map(p => <li key={p.id}>{p.name}</li>)}
    </ul>
  );
}

// ============================================
// VIOLATION: Object in dependency array
// ============================================
// Creates new object reference on every render, causing infinite loop
function UserProfile({ user }: { user: User }) {
  const options = { includeDetails: true, format: 'full' };
  
  useEffect(() => {
    // This effect runs on EVERY render because options is new each time
    fetchUserData(user.id, options);
  }, [user.id, options]); // options is always a new object!
  
  return <div>{user.name}</div>;
}

// ============================================
// VIOLATION: Conditional render with falsy number
// ============================================
// When count is 0, this renders "0" instead of nothing
function NotificationBadge({ count }: { count: number }) {
  return (
    <div>
      {count && <span className="badge">{count}</span>}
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
