# Rule: react-perf-bundle/barrel-imports

## What This Rule Detects

Imports from known "barrel file" packages that re-export thousands of modules, causing significant import costs.

**Pattern flagged:**
```typescript
import { Check, X, Menu } from 'lucide-react'
// Loads 1,583 modules, takes ~2.8s extra in dev
// Runtime cost: 200-800ms on every cold start
```

**Preferred fix (direct imports):**
```typescript
import Check from 'lucide-react/dist/esm/icons/check'
import X from 'lucide-react/dist/esm/icons/x'
import Menu from 'lucide-react/dist/esm/icons/menu'
// Loads only 3 modules
```

**Alternative fix (Next.js 13.5+):**
```javascript
// next.config.js
module.exports = {
  experimental: {
    optimizePackageImports: ['lucide-react', '@mui/material']
  }
}
```

## Why It Matters

Barrel files are index files that `export * from './module'` for many modules. When you import from them:

1. **All modules are loaded** - Even if you only use 3 icons, all 1,583 are parsed
2. **Dev server slows down** - 2-4 seconds added to startup
3. **Cold starts suffer** - 200-800ms on every serverless cold start
4. **HMR becomes sluggish** - Every change re-evaluates the barrel

**Why tree-shaking doesn't help:** External packages aren't analyzed by the bundler.

## Affected Packages

| Package | Modules | Direct Import Pattern |
|---------|---------|----------------------|
| `lucide-react` | 1,583 | `lucide-react/dist/esm/icons/{{kebab}}` |
| `@mui/material` | 2,225 | `@mui/material/{{Name}}` |
| `@mui/icons-material` | 5,000+ | `@mui/icons-material/{{Name}}` |
| `react-icons` | 10,000+ | `react-icons/{{prefix}}/{{Name}}` |
| `@tabler/icons-react` | 3,000+ | `@tabler/icons-react/dist/esm/icons/{{Name}}` |
| `lodash` | 300+ | `lodash/{{name}}` |
| `date-fns` | 200+ | `date-fns/{{name}}` |

## Your Evaluation Task

1. **Check for optimizePackageImports**
   - Look for `next.config.js` or `next.config.ts`
   - Check if the package is in `optimizePackageImports`

2. **Check if bundler handles it**
   - Some bundlers (Turbopack, modern Vite) optimize barrels
   - Look for explicit configuration

3. **Check if it's production code**
   - Test files may not need optimization
   - Storybook files are dev-only

## Valid Suppression Categories

| Category | When Valid | Evidence Required |
|----------|------------|-------------------|
| `optimize-configured` | Package in optimizePackageImports | Show next.config.js |
| `bundler-optimized` | Bundler handles barrels | Name bundler + config |
| `dev-only` | File excluded from production | Show build config |

## Examples

### Example 1: Should FIX (no optimization configured)

```typescript
import { Button, TextField, Select } from '@mui/material'
```

**Verdict:** FIX - Use direct imports:
```typescript
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Select from '@mui/material/Select'
```

### Example 2: Valid Suppression (optimizePackageImports)

```typescript
// lwjf-suppress: barrel-imports
// category: optimize-configured
// evidence: next.config.js has optimizePackageImports: ['lucide-react']
import { Check, X, Menu } from 'lucide-react'
```

**Verdict:** SUPPRESS - Next.js will transform to direct imports at build time

### Example 3: Should FIX (lodash)

```typescript
import { debounce, throttle, cloneDeep } from 'lodash'
```

**Verdict:** FIX - Use direct imports:
```typescript
import debounce from 'lodash/debounce'
import throttle from 'lodash/throttle'
import cloneDeep from 'lodash/cloneDeep'
```

### Example 4: Valid Suppression (test file)

```typescript
// lwjf-suppress: barrel-imports
// category: dev-only
// evidence: This is a test file (*.test.tsx), excluded from production build
import { render } from '@testing-library/react'
import { Button, TextField } from '@mui/material'
```

**Verdict:** SUPPRESS - Test files don't affect production bundle
