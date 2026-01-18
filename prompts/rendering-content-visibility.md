# Judge Prompt: rendering-content-visibility

You are evaluating whether long lists should use CSS `content-visibility: auto`.

## Rule Summary

Apply `content-visibility: auto` to list items in long scrollable lists. The browser skips layout and paint for off-screen items, dramatically improving initial render time.

## When This Applies

This is a **config rule** - not automatically detected. Apply during code review when you see:

1. Lists rendering 50+ items
2. Scrollable containers with many children
3. Feed-style interfaces (messages, posts, notifications)
4. Data tables with hundreds of rows

## Performance Impact

| List Size | Without | With content-visibility |
|-----------|---------|------------------------|
| 100 items | ~50ms | ~10ms |
| 500 items | ~250ms | ~15ms |
| 1000 items | ~500ms | ~20ms |

## Evaluation Criteria

### APPROVE if:
- List has few items (<50)
- Already using content-visibility
- Using virtualization instead (react-window, react-virtualized)
- Items must all render immediately (print layout, PDF export)

### RECOMMEND CHANGE if:
- Long scrollable list without content-visibility
- Performance issues reported on list-heavy pages
- Initial render is slow on list views

## Correct Pattern

```css
.list-item {
  content-visibility: auto;
  contain-intrinsic-size: 0 80px;  /* Estimate item height */
}
```

```tsx
function MessageList({ messages }: { messages: Message[] }) {
  return (
    <div className="overflow-y-auto h-screen">
      {messages.map(msg => (
        <div key={msg.id} className="list-item">
          <Avatar user={msg.author} />
          <div>{msg.content}</div>
        </div>
      ))}
    </div>
  )
}
```

## Key Considerations

| Aspect | Guidance |
|--------|----------|
| `contain-intrinsic-size` | Set to approximate item height for accurate scrollbar |
| Variable heights | Works but scrollbar may jump - consider fixed heights |
| Browser support | Modern browsers only - check caniuse.com |
| vs Virtualization | content-visibility is simpler, virtualization is more powerful |

## Notes

- Combine with `contain: layout style paint` for more aggressive optimization
- Test scrollbar behavior with your specific list heights
- This is a CSS recommendation, not a blocking lint rule
- Consider react-window for very long lists (10,000+ items)
