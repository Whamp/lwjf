# LWJF External Documentation Reference

Quick reference for external docs relevant to LWJF development.

## Oxlint Documentation

Base URL: https://oxc.rs/docs/guide/usage/linter/

| Topic | URL | Key Points |
|-------|-----|------------|
| **JS Plugins** | /js-plugins | ESLint-compatible API. Use `jsPlugins` in config. Experimental but functional. |
| **Configuration** | /config | `.oxlintrc.json` format. `rules`, `plugins`, `jsPlugins`, `overrides`, `extends` |
| **Ignore Comments** | /ignore-comments | `// oxlint-disable-next-line rule-name` or `/* oxlint-disable */`. Also supports `eslint-*` prefix for compatibility. |
| **Native Plugins** | /plugins | Built-in: eslint, typescript, unicorn, react, react-perf, import, jest, etc. |
| **Rules Reference** | /rules | 655+ rules across categories: correctness, suspicious, pedantic, perf, style, restriction |
| **CLI Reference** | /cli | `--format json`, `-c config.json`, `-D error`, `-W warn` |

### Oxlint Ignore Comment Formats

```javascript
// Disable for rest of file
/* oxlint-disable */
/* oxlint-disable rule-name */

// Disable for next line
// oxlint-disable-next-line rule-name

// Disable for current line
code(); // oxlint-disable-line rule-name

// Re-enable
/* oxlint-enable rule-name */
```

**ESLint compatibility:** `eslint-disable-*` prefixes also work.

### Oxlint JSON Output Format

```json
{
  "diagnostics": [{
    "message": "...",
    "code": "plugin-name(rule-name)",
    "severity": "warning",
    "filename": "path/to/file.ts",
    "labels": [{
      "span": {
        "offset": 302,
        "length": 36,
        "line": 7,
        "column": 3
      }
    }]
  }]
}
```

---

## ESLint Custom Rules

Base URL: https://eslint.org/docs/latest/extend/

| Topic | URL | Key Points |
|-------|-----|------------|
| **Custom Rules** | /custom-rules | Rule structure: `meta` + `create(context)`. Context has `report()`, `sourceCode`, `options`. |
| **Selectors** | /selectors | CSS-like syntax for AST matching. Supports attributes, regex, descendants, siblings. |

### ESLint Selector Syntax

```javascript
// Node type
"Identifier"

// Child
"VariableDeclarator > Identifier"

// Attribute
"[attr='value']"
"[attr=/regex/]"
"[params.length>3]"

// Descendant
"FunctionExpression ReturnStatement"

// Sibling
"VariableDeclaration ~ VariableDeclaration"

// Negation
":not(ForStatement)"

// Classes
":statement", ":expression", ":function", ":declaration"

// Exit (on way up)
"FunctionDeclaration:exit"
```

### Common AST Node Types (React/TS)

```
Program, BlockStatement, ExpressionStatement
FunctionDeclaration, FunctionExpression, ArrowFunctionExpression
VariableDeclaration, VariableDeclarator
CallExpression, MemberExpression, Identifier
AwaitExpression, ReturnStatement
ImportDeclaration, ExportNamedDeclaration
JSXElement, JSXAttribute, JSXIdentifier
```

### Rule Structure

```javascript
module.exports = {
  meta: {
    type: "problem" | "suggestion" | "layout",
    docs: { description: "..." },
    messages: { errorId: "Message with {{placeholder}}" },
    fixable: "code",  // if has fixer
    schema: [],       // options schema
  },
  create(context) {
    return {
      Identifier(node) {
        context.report({ node, messageId: "errorId", data: {...} });
      }
    };
  }
};
```

---

## Ultracite

Base URL: https://docs.ultracite.ai/

Zero-config linting preset supporting:
- **Biome** (Rust, modern)
- **ESLint + Prettier** (mature)  
- **Oxlint + Oxfmt** (fastest)

Setup: `npx ultracite init`

---

## AST Explorer

https://astexplorer.net/

Use with parser: `@typescript-eslint/parser` to see exact AST structure for any code snippet.

---

## Key Decisions for LWJF

Based on docs review:

1. **Use oxlint native disable syntax** for simple cases:
   - `// oxlint-disable-next-line react-perf-async(sequential-awaits)`
   - Our custom `// lwjf-suppress:` comments are for **structured justification**, not just disabling

2. **Selector syntax works** - oxlint supports ESLint selectors in JS plugins

3. **JSON format confirmed** - diagnostics at `.diagnostics[]`, line at `.labels[0].span.line`

4. **react-perf plugin exists natively** - but as built-in, not for custom rules. Our JS plugin uses same namespace pattern.
