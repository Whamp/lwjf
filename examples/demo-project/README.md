# LWJF Demo Project

A minimal project demonstrating LWJF setup and usage.

## Setup

```bash
# 1. Initialize git (if not already)
git init

# 2. Install dependencies
npm install

# 3. Install pre-commit hook
cp ~/.lwjf/bin/lwjf-pre-commit .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit

# 4. Run lint to see warnings
npm run lint
```

## Project Structure

```
demo-project/
├── package.json          # Dependencies
├── .oxlintrc.json        # Oxlint config with LWJF plugins
├── .lwjf.yaml            # LWJF budget config
├── .gitignore            # Ignore cache
├── src/
│   ├── api.ts            # Has violations (for testing)
│   ├── api-fixed.ts      # Same code, properly fixed
│   ├── components.tsx    # React component examples
│   └── utils.ts          # Utility function examples
└── README.md             # This file
```

## Testing

### See Violations

```bash
npm run lint
```

You should see warnings for:
- `src/api.ts` - Sequential awaits
- `src/components.tsx` - useState with function call
- `src/utils.ts` - RegExp in function body

### See Clean Code

```bash
npm run lint:fixed
```

The fixed versions should have no warnings.

### Test Pre-commit Hook

```bash
# Stage a file with violations
git add src/api.ts

# Try to commit - should invoke Judge
git commit -m "Test LWJF"

# The hook will evaluate each warning and may block
```

### Test CI Verify

```bash
# Check suppression validity
~/.lwjf/bin/lwjf-ci-verify src/
```

## Files Explained

### .oxlintrc.json

Configures oxlint with LWJF detector plugins:

```json
{
  "jsPlugins": [
    "~/.lwjf/detectors/react-perf-async.js",
    "~/.lwjf/detectors/react-perf-rerender.js",
    "~/.lwjf/detectors/react-perf-js.js"
  ]
}
```

### .lwjf.yaml

Sets suppression budgets:

```yaml
suppressions:
  max_per_file: 5
  max_per_pr: 15
```

### src/api.ts

Contains intentional violations for testing:

```typescript
// Sequential awaits - should trigger warning
const user = await fetchUser(id)
const posts = await fetchPosts(id)  // Independent!
```

### src/api-fixed.ts

Same code, properly parallelized:

```typescript
// Parallelized - no warning
const [user, posts] = await Promise.all([
  fetchUser(id),
  fetchPosts(id)
])
```

## Workflow Example

1. Developer writes code with violation
2. Oxlint shows warning in editor (if configured)
3. Developer attempts to commit
4. Pre-commit hook runs Judge agent
5. Judge evaluates: FIX, SUPPRESS, or ESCALATE
6. If FIX: commit blocked, developer fixes code
7. If SUPPRESS: developer adds suppression comment
8. If ESCALATE: developer reviews manually
9. CI verifies suppression format and budget
