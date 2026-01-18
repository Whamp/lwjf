/**
 * React/JS Performance: JavaScript Patterns Plugin for Oxlint
 * 
 * Detects JavaScript patterns that cause performance issues.
 * Part of the LWJF (Lint-Warn-Judge-Fix) framework.
 * 
 * Rules:
 * - hoist-regexp: Flags new RegExp() inside function bodies that should be hoisted
 * - tosorted-immutable: Flags .sort() calls that should use .toSorted() for immutability
 */

const hoistRegexp = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Detect new RegExp() inside function bodies that should be hoisted or memoized",
      category: "Performance",
      recommended: true,
    },
    messages: {
      hoistRegexp:
        "new RegExp() inside function body creates a new regex on every call. " +
        "Hoist to module scope for static patterns, or wrap with useMemo() for dynamic patterns.",
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.getSourceCode();
    
    // Track if we're inside a useMemo callback
    let useMemoDepth = 0;

    /**
     * Check if node is at module/program level (not inside any function)
     */
    function isModuleLevel(node) {
      let current = node.parent;
      while (current) {
        if (
          current.type === "FunctionDeclaration" ||
          current.type === "FunctionExpression" ||
          current.type === "ArrowFunctionExpression"
        ) {
          return false;
        }
        current = current.parent;
      }
      return true;
    }

    /**
     * Check if we're inside a useMemo callback
     */
    function isInUseMemo() {
      return useMemoDepth > 0;
    }

    /**
     * Check if there's a suppression comment
     */
    function hasSuppression(node) {
      // Find the containing statement
      let stmt = node;
      while (stmt.parent && 
             stmt.parent.type !== "BlockStatement" && 
             stmt.parent.type !== "Program") {
        stmt = stmt.parent;
      }
      
      const comments = sourceCode.getCommentsBefore(stmt);
      return comments.some(comment =>
        comment.value.includes("lwjf-suppress") &&
        comment.value.includes("hoist-regexp")
      );
    }

    return {
      // Track entering useMemo callbacks
      CallExpression(node) {
        if (
          node.callee.type === "Identifier" &&
          node.callee.name === "useMemo" &&
          node.arguments.length > 0 &&
          (node.arguments[0].type === "ArrowFunctionExpression" ||
           node.arguments[0].type === "FunctionExpression")
        ) {
          useMemoDepth++;
        }
      },
      
      "CallExpression:exit"(node) {
        if (
          node.callee.type === "Identifier" &&
          node.callee.name === "useMemo" &&
          node.arguments.length > 0 &&
          (node.arguments[0].type === "ArrowFunctionExpression" ||
           node.arguments[0].type === "FunctionExpression")
        ) {
          useMemoDepth--;
        }
      },

      NewExpression(node) {
        // Check if it's new RegExp()
        if (node.callee.type !== "Identifier" || node.callee.name !== "RegExp") {
          return;
        }

        // Skip if at module level (already hoisted)
        if (isModuleLevel(node)) {
          return;
        }

        // Skip if inside useMemo (properly memoized)
        if (isInUseMemo()) {
          return;
        }

        // Skip if suppressed
        if (hasSuppression(node)) {
          return;
        }

        context.report({
          node,
          messageId: "hoistRegexp",
        });
      },
    };
  },
};

const tosortedImmutable = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Detect .sort() calls that should use .toSorted() for immutability",
      category: "Performance",
      recommended: true,
    },
    messages: {
      tosortedImmutable:
        ".sort() mutates the array in place. Use .toSorted() for immutability, " +
        "or [...array].sort() if toSorted() is not available.",
      tosortedImmutableProps:
        ".sort() on props mutates the parent's data. Use .toSorted() or [...{{name}}].sort().",
      tosortedImmutableState:
        ".sort() on state/setState data mutates React state. Use .toSorted() or spread first.",
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.getSourceCode();

    /**
     * Check if the array is already a copy (safe to mutate)
     */
    function isAlreadyCopied(node) {
      // Check if it's a method call that returns a new array
      if (node.type === "CallExpression" && node.callee.type === "MemberExpression") {
        const methodName = node.callee.property.name;
        const copyMethods = ["filter", "map", "slice", "concat", "flat", "flatMap", "toReversed", "toSpliced"];
        if (copyMethods.includes(methodName)) {
          return true;
        }
      }
      
      // Check if it's a spread into array: [...something]
      if (node.type === "ArrayExpression" && 
          node.elements.length === 1 && 
          node.elements[0]?.type === "SpreadElement") {
        return true;
      }
      
      // Check if it's Array.from()
      if (node.type === "CallExpression" &&
          node.callee.type === "MemberExpression" &&
          node.callee.object.name === "Array" &&
          node.callee.property.name === "from") {
        return true;
      }
      
      return false;
    }

    /**
     * Check if identifier looks like props or state
     */
    function looksLikePropsOrState(node) {
      if (node.type === "MemberExpression") {
        // props.items, this.state.items, etc
        const obj = node.object;
        if (obj.type === "Identifier") {
          return ["props", "state"].includes(obj.name);
        }
        if (obj.type === "MemberExpression" && obj.property.type === "Identifier") {
          return ["props", "state"].includes(obj.property.name);
        }
      }
      return false;
    }

    /**
     * Get identifier name for error message
     */
    function getIdentifierName(node) {
      if (node.type === "Identifier") {
        return node.name;
      }
      if (node.type === "MemberExpression" && node.property.type === "Identifier") {
        return node.property.name;
      }
      return "array";
    }

    /**
     * Check if there's a suppression comment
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
        comment.value.includes("tosorted-immutable")
      );
    }

    return {
      // Match: something.sort() or something.sort(compareFn)
      "CallExpression[callee.type='MemberExpression'][callee.property.name='sort']"(node) {
        const arrayNode = node.callee.object;
        
        // Skip if already copied
        if (isAlreadyCopied(arrayNode)) {
          return;
        }
        
        // Skip if suppressed
        if (hasSuppression(node)) {
          return;
        }

        const name = getIdentifierName(arrayNode);
        
        // Choose message based on context
        if (looksLikePropsOrState(arrayNode)) {
          context.report({
            node,
            messageId: "tosortedImmutableProps",
            data: { name },
          });
        } else {
          context.report({
            node,
            messageId: "tosortedImmutable",
          });
        }
      },
    };
  },
};

// Export plugin
const plugin = {
  meta: {
    name: "react-perf-js",
    version: "1.0.0",
  },
  rules: {
    "hoist-regexp": hoistRegexp,
    "tosorted-immutable": tosortedImmutable,
  },
};

export default plugin;
