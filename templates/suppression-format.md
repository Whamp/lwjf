# LWJF Suppression Format

When suppressing an LWJF warning, use a structured comment format that can be parsed and audited.

## Format Options

### Standard Format (Multi-line)
Best for complex justifications requiring detailed evidence.

```typescript
// lwjf-suppress: <rule-id>
// category: <category-name>
// evidence: <specific justification>
const user = await fetchUser(userId)
const posts = await fetchPosts(user.blogId)
```

### Compact Format (Single-line)
Best for simple, self-evident suppressions. Use when the evidence is short.

```typescript
// lwjf-suppress: <rule-id> | <category> | <evidence>
const user = await fetchUser(userId)
const posts = await fetchPosts(user.blogId)
```

### Inline Format
Best for suppressing a single line. Place at end of line.

```typescript
const posts = await fetchPosts(user.blogId) // lwjf-suppress: sequential-awaits | dependency | uses user.blogId
```

## Requirements

1. **Rule ID** - Must match the rule that flagged the warning (can omit plugin prefix)
2. **Category** - Must be one of the valid categories for that rule
3. **Evidence** - Must provide specific, verifiable justification (minimum 10 characters)

## Format Detection

The parser accepts all formats:

| Format | Pattern | Example |
|--------|---------|---------|
| Multi-line | Separate `category:` and `evidence:` lines | See above |
| Compact | Pipe-delimited on single line | `rule \| category \| evidence` |
| Inline | At end of code line | `code // lwjf-suppress: ...` |

## Examples by Rule

### async-parallel / sequential-awaits

**Valid Suppressions:**

```typescript
// Compact format
// lwjf-suppress: sequential-awaits | dependency | fetchPosts needs user.blogId from first await
const user = await fetchUser(userId)
const posts = await fetchPosts(user.blogId)

// Multi-line format for complex cases
// lwjf-suppress: sequential-awaits
// category: side-effect-ordering
// evidence: Must validate order before charging; charge creates payment record that receipt references
const order = await validateOrder(orderId)
const payment = await chargeCard(order.id)
const receipt = await generateReceipt(payment.id)

// Inline for single-line suppression
const config = await loadConfig() // lwjf-suppress: sequential-awaits | rate-limiting | Config API limits to 1 req/sec
```

**Invalid Suppressions:**

```typescript
// ❌ Missing category
// lwjf-suppress: sequential-awaits
// evidence: they depend on each other

// ❌ Evidence too vague
// lwjf-suppress: sequential-awaits | dependency | these are related

// ❌ Invalid category
// lwjf-suppress: sequential-awaits | performance-ok | fast enough

// ❌ No evidence
// lwjf-suppress: sequential-awaits | dependency
```

### lazy-state-init

```typescript
// lwjf-suppress: lazy-state-init | intentional-recompute | Filter must update when searchParams changes
const [items] = useState(expensiveFilter(data, searchParams))

// lwjf-suppress: lazy-state-init | negligible-cost | Array.from on small fixed array (3 items)
const [options] = useState(Array.from(defaults))
```

### barrel-imports

```typescript
// lwjf-suppress: barrel-imports | single-export-barrel | lodash-es barrel only re-exports, no side effects
import { debounce } from 'lodash-es'

// lwjf-suppress: barrel-imports | tree-shaking-verified | Verified via bundle analyzer: only Button included
import { Button } from '@/components'
```

## Valid Categories by Rule

### sequential-awaits
| Category | When to Use | Evidence Must Include |
|----------|-------------|----------------------|
| `dependency` | Second op uses first's result | The variable being passed |
| `side-effect-ordering` | Side effects must be ordered | What side effects and why order matters |
| `rate-limiting` | API requires sequential access | The API and its constraint |
| `error-semantics` | Must stop on first error | Why partial success is unacceptable |

### lazy-state-init
| Category | When to Use | Evidence Must Include |
|----------|-------------|----------------------|
| `intentional-recompute` | Value should update on re-render | What triggers the recompute |
| `negligible-cost` | Function is trivially cheap | Why it's cheap (e.g., array size) |
| `external-memoization` | Already memoized elsewhere | Where the memoization happens |

### barrel-imports
| Category | When to Use | Evidence Must Include |
|----------|-------------|----------------------|
| `single-export-barrel` | Barrel only re-exports | Name of barrel file |
| `tree-shaking-verified` | Confirmed in bundle | How you verified (e.g., bundle analyzer) |
| `build-optimization` | Build tool handles it | Which tool/plugin |

## Auditing Suppressions

At CI time, `lwjf-ci-verify` validates:

1. **Format check** - Required fields present
2. **Category check** - Category valid for this rule
3. **Evidence check** - Evidence provided and meaningful (≥10 chars)
4. **Budget check** - Not too many suppressions per file/PR

```bash
# Run audit
lwjf-ci-verify src/

# Strict mode (fail on any error)
lwjf-ci-verify --strict src/

# JSON output for CI
lwjf-ci-verify --format json src/
```

## Suppression vs. Fixing

Before suppressing, consider:

1. **Can you fix it?** Suppression is last resort
2. **Is the category honest?** Don't shoehorn into a category
3. **Would you approve this in review?** Be your own critic
4. **Is evidence specific?** Vague = likely wrong

When in doubt, fix rather than suppress.
