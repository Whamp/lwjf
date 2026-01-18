# Judge Prompt: bundle-dynamic-imports

You are evaluating whether a component should use `next/dynamic` for lazy loading.

## Rule Summary

Heavy components (>50KB) should be lazy-loaded using `next/dynamic` to avoid blocking the main bundle. This improves TTI (Time to Interactive) and LCP (Largest Contentful Paint).

## When This Applies

This is a **config rule** - not automatically detected. Apply during code review when you see:

1. Direct imports of known heavy libraries
2. Components that bundle significant dependencies
3. Features not needed for initial render

## Known Heavy Libraries

| Library | Typical Size | Should Lazy Load? |
|---------|--------------|-------------------|
| Monaco Editor | ~300KB | Yes |
| CodeMirror | ~150KB | Yes |
| Recharts | ~100KB | Usually |
| Chart.js | ~60KB | Usually |
| Mapbox GL | ~200KB | Yes |
| PDF.js | ~300KB | Yes |
| Markdown + Prism | ~80KB | Depends on use |

## Evaluation Criteria

### APPROVE if:
- Component is small (<30KB bundled)
- Component is critical for initial render (above the fold)
- Component is used on every page load
- Already using dynamic import correctly

### RECOMMEND CHANGE if:
- Large component imported statically
- Component only used in specific user flows
- Component is below the fold or behind interaction

## Correct Pattern

```tsx
import dynamic from 'next/dynamic'

const HeavyComponent = dynamic(
  () => import('./heavy-component').then(m => m.HeavyComponent),
  { 
    ssr: false,
    loading: () => <Skeleton />  // Optional loading state
  }
)
```

## Notes

- `ssr: false` prevents server-side rendering (use for browser-only libs)
- Always provide a loading state for better UX
- Check bundle analyzer to identify heavy components
- This is a recommendation, not a blocking lint rule
