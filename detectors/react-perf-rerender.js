/**
 * React Performance: Rerender Patterns Plugin for Oxlint
 * 
 * Detects patterns that cause unnecessary re-renders or wasted computation.
 * Part of the LWJF (Lint-Warn-Judge-Fix) framework.
 * 
 * Rules:
 * - lazy-state-init: Flags useState with immediate function call instead of lazy initializer
 * - narrow-dependencies: Flags objects in useEffect/useMemo/useCallback dependency arrays
 */

const lazyStateInit = {
  meta: {
    type: "problem",
    docs: {
      description: "Detect useState with immediate function call that should use lazy initializer",
      category: "Performance",
      recommended: true,
    },
    messages: {
      lazyStateInit:
        "useState({{funcName}}()) runs on every render. Use lazy initializer: useState(() => {{funcName}}())",
    },
    fixable: "code",
    schema: [],
  },

  create(context) {
    const sourceCode = context.getSourceCode();

    /**
     * Check if a node is a CallExpression calling useState
     */
    function isUseStateCall(node) {
      if (node.type !== "CallExpression") return false;
      
      // useState(...)
      if (node.callee.type === "Identifier" && node.callee.name === "useState") {
        return true;
      }
      
      // React.useState(...)
      if (
        node.callee.type === "MemberExpression" &&
        node.callee.object.type === "Identifier" &&
        node.callee.object.name === "React" &&
        node.callee.property.type === "Identifier" &&
        node.callee.property.name === "useState"
      ) {
        return true;
      }
      
      return false;
    }

    /**
     * Get function name from a CallExpression
     */
    function getFuncName(callExpr) {
      if (callExpr.callee.type === "Identifier") {
        return callExpr.callee.name;
      }
      if (callExpr.callee.type === "MemberExpression") {
        const obj = callExpr.callee.object;
        const prop = callExpr.callee.property;
        if (obj.type === "Identifier" && prop.type === "Identifier") {
          return `${obj.name}.${prop.name}`;
        }
        if (prop.type === "Identifier") {
          return prop.name;
        }
      }
      return "fn";
    }

    /**
     * Check if a CallExpression is "cheap" (allowlisted patterns)
     */
    function isCheapCall(callExpr) {
      const funcName = getFuncName(callExpr);
      // These are trivially cheap - no lint needed
      const cheapPatterns = [
        "Boolean",
        "String", 
        "Number",
        "Date.now",
      ];
      return cheapPatterns.includes(funcName);
    }

    /**
     * Check if there's a suppression comment
     */
    function hasSuppression(node) {
      const comments = sourceCode.getCommentsBefore(node);
      return comments.some(comment =>
        comment.value.includes("lwjf-suppress") &&
        comment.value.includes("lazy-state-init")
      );
    }

    return {
      CallExpression(node) {
        if (!isUseStateCall(node)) return;
        
        // Check if there's exactly one argument
        if (node.arguments.length !== 1) return;
        
        const arg = node.arguments[0];
        
        // Check if the argument is a CallExpression (immediate function call)
        if (arg.type !== "CallExpression") return;
        
        // Skip cheap built-in calls
        if (isCheapCall(arg)) return;
        
        // Find the statement containing this useState call for suppression check
        let stmt = node;
        while (stmt.parent && stmt.parent.type !== "BlockStatement" && stmt.parent.type !== "Program") {
          stmt = stmt.parent;
        }
        
        if (hasSuppression(stmt)) return;
        
        const funcName = getFuncName(arg);
        
        context.report({
          node: arg,
          messageId: "lazyStateInit",
          data: { funcName },
          fix(fixer) {
            const argText = sourceCode.getText(arg);
            return fixer.replaceText(arg, `() => ${argText}`);
          },
        });
      },
    };
  },
};

const narrowDependencies = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Detect objects in useEffect/useMemo/useCallback dependency arrays",
      category: "Performance",
      recommended: true,
    },
    messages: {
      narrowDependencies:
        "Object '{{name}}' in dependency array may cause unnecessary re-runs. " +
        "Consider using specific properties (e.g., {{name}}.id) if only certain fields are used.",
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.getSourceCode();

    // Common primitive-like names that are likely safe
    const LIKELY_PRIMITIVES = new Set([
      'id', 'key', 'index', 'count', 'length', 'size',
      'name', 'title', 'label', 'value', 'status', 'type',
      'isOpen', 'isActive', 'isLoading', 'isDisabled', 'isVisible',
      'enabled', 'disabled', 'visible', 'hidden', 'loading',
      'width', 'height', 'top', 'left', 'right', 'bottom',
      'x', 'y', 'z', 'min', 'max', 'step',
    ]);

    // Common object-like names that should be flagged
    const LIKELY_OBJECTS = new Set([
      'user', 'data', 'config', 'options', 'settings', 'props',
      'state', 'context', 'theme', 'style', 'styles',
      'item', 'items', 'list', 'result', 'results', 'response',
      'error', 'errors', 'values', 'formData', 'payload',
      'query', 'params', 'filters', 'pagination',
      'ref', 'refs', 'node', 'element',
    ]);

    /**
     * Check if name looks like it could be an object
     */
    function looksLikeObject(name) {
      // Explicit object patterns
      if (LIKELY_OBJECTS.has(name)) return true;
      
      // Skip if it looks like a primitive
      if (LIKELY_PRIMITIVES.has(name)) return false;
      
      // Skip if it's a known hook result pattern
      if (name.startsWith('set') || name.startsWith('is') || name.startsWith('has')) {
        return false;
      }
      
      // Flag if it ends with common object suffixes
      if (name.endsWith('Data') || name.endsWith('Config') || name.endsWith('Options')) {
        return true;
      }
      if (name.endsWith('State') || name.endsWith('Context') || name.endsWith('Props')) {
        return true;
      }
      
      return false;
    }

    /**
     * Check for suppression
     */
    function hasSuppression(node) {
      let stmt = node;
      while (stmt.parent && 
             stmt.parent.type !== "BlockStatement" && 
             stmt.parent.type !== "Program") {
        stmt = stmt.parent;
      }
      
      const comments = sourceCode.getCommentsBefore(stmt);
      return comments.some(comment =>
        comment.value.includes("lwjf-suppress") &&
        comment.value.includes("narrow-dependencies")
      );
    }

    return {
      CallExpression(node) {
        // Check if it's useEffect, useMemo, or useCallback
        if (node.callee.type !== "Identifier") return;
        if (!['useEffect', 'useMemo', 'useCallback'].includes(node.callee.name)) return;
        
        // Get the dependency array (second argument)
        const depsArg = node.arguments[1];
        if (!depsArg || depsArg.type !== "ArrayExpression") return;
        
        // Check each element in the dependency array
        for (const element of depsArg.elements) {
          if (!element) continue;
          
          // Only flag plain Identifiers (not member expressions like user.id)
          if (element.type !== "Identifier") continue;
          
          const name = element.name;
          
          // Check if it looks like an object
          if (!looksLikeObject(name)) continue;
          
          // Check for suppression
          if (hasSuppression(node)) continue;
          
          context.report({
            node: element,
            messageId: "narrowDependencies",
            data: { name },
          });
        }
      },
    };
  },
};

// Export plugin
const plugin = {
  meta: {
    name: "react-perf-rerender",
    version: "1.0.0",
  },
  rules: {
    "lazy-state-init": lazyStateInit,
    "narrow-dependencies": narrowDependencies,
  },
};

export default plugin;
