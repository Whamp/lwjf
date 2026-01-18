# Judge Prompt: bundle-defer-third-party

You are evaluating whether third-party libraries should be deferred using `next/dynamic`.

## Rule Summary

Non-critical third-party libraries (analytics, error tracking, chat widgets) should load after hydration. They don't block user interaction and shouldn't delay the initial bundle.

## When This Applies

This is a **config rule** - not automatically detected. Apply during code review when you see:

1. Analytics providers imported at top level
2. Error tracking SDKs in the main bundle
3. Chat/support widgets loaded eagerly
4. Any third-party that doesn't affect initial render

## Libraries to Defer

| Category | Examples | Should Defer? |
|----------|----------|---------------|
| Analytics | @vercel/analytics, GA4, Segment, Mixpanel | Yes |
| Error Tracking | Sentry, Bugsnag, LogRocket, Rollbar | Yes |
| Chat Widgets | Intercom, Crisp, Drift, Zendesk | Yes |
| A/B Testing | LaunchDarkly, Optimizely, Split | Usually* |
| Session Replay | FullStory, Hotjar, Clarity | Yes |
| Social Embeds | Twitter widgets, Instagram embeds | Yes |

*A/B testing may need early load if it affects initial render

## Evaluation Criteria

### APPROVE if:
- Library is already lazy loaded
- Library is critical for initial render (rare for third-party)
- Library must initialize before hydration (specific use case)

### RECOMMEND CHANGE if:
- Analytics/tracking imported statically in layout
- Error tracking SDK bundled with main chunk
- Chat widget loads on initial page load

## Correct Pattern

```tsx
import dynamic from 'next/dynamic'

// Deferred - loads after hydration
const Analytics = dynamic(
  () => import('@vercel/analytics/react').then(m => m.Analytics),
  { ssr: false }
)

// In layout
export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <Analytics />  {/* Loads after main content */}
      </body>
    </html>
  )
}
```

## Notes

- Check Network tab to verify deferred loading
- Some libraries have built-in lazy loading options
- Consider `next/script` with `strategy="lazyOnload"` for script tags
- This is a recommendation, not a blocking lint rule
