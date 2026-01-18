/**
 * React Performance: Rendering Patterns Plugin for Oxlint
 * 
 * Detects rendering patterns that cause bugs or unexpected output.
 * Part of the LWJF (Lint-Warn-Judge-Fix) framework.
 * 
 * Rules:
 * - conditional-render: Flags {count && <X/>} that may render "0"
 */

const conditionalRender = {
  meta: {
    type: "problem",
    docs: {
      description: "Detect && conditional rendering with numeric conditions that may render '0'",
      category: "Correctness",
      recommended: true,
    },
    messages: {
      conditionalRender:
        "{{{name}} && <...>} will render '{{name}}' as text when {{name}} is 0 or NaN. " +
        "Use {{name}} > 0 ? <...> : null, or !!{{name}} && <...> for explicit boolean coercion.",
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.getSourceCode();

    /**
     * Check if identifier name suggests it could be a number
     */
    function looksLikeNumber(name) {
      const numberPatterns = [
        /count/i, /num/i, /total/i, /sum/i, /length/i, /size/i,
        /amount/i, /quantity/i, /qty/i, /index/i, /idx/i,
        /price/i, /cost/i, /balance/i, /score/i, /rating/i,
        /age/i, /year/i, /month/i, /day/i, /hour/i, /minute/i,
        /width/i, /height/i, /x$/, /y$/, /z$/
      ];
      return numberPatterns.some(p => p.test(name));
    }

    /**
     * Check if the left side is already safely boolean
     */
    function isSafeBoolean(node) {
      // !!something - double negation
      if (node.type === "UnaryExpression" && 
          node.operator === "!" &&
          node.argument.type === "UnaryExpression" &&
          node.argument.operator === "!") {
        return true;
      }
      
      // Boolean(something)
      if (node.type === "CallExpression" &&
          node.callee.type === "Identifier" &&
          node.callee.name === "Boolean") {
        return true;
      }
      
      // Comparison operators: >, <, >=, <=, ===, !==
      if (node.type === "BinaryExpression") {
        const comparisonOps = [">", "<", ">=", "<=", "===", "!==", "==", "!="];
        if (comparisonOps.includes(node.operator)) {
          return true;
        }
      }
      
      // Logical NOT
      if (node.type === "UnaryExpression" && node.operator === "!") {
        return true;
      }
      
      return false;
    }

    /**
     * Get the identifier name from a node
     */
    function getIdentifierName(node) {
      if (node.type === "Identifier") {
        return node.name;
      }
      if (node.type === "MemberExpression" && node.property.type === "Identifier") {
        return node.property.name;
      }
      return null;
    }

    /**
     * Check if there's a suppression comment
     */
    function hasSuppression(node) {
      let stmt = node;
      while (stmt.parent && stmt.type !== "JSXExpressionContainer") {
        stmt = stmt.parent;
      }
      
      const comments = sourceCode.getCommentsBefore(stmt);
      return comments.some(comment =>
        comment.value.includes("lwjf-suppress") &&
        comment.value.includes("conditional-render")
      );
    }

    return {
      // Match: {something && <JSXElement>}
      "JSXExpressionContainer > LogicalExpression[operator='&&']"(node) {
        const left = node.left;
        const right = node.right;
        
        // Only care if right side is JSX
        if (right.type !== "JSXElement" && right.type !== "JSXFragment") {
          return;
        }
        
        // Skip if already safely boolean
        if (isSafeBoolean(left)) {
          return;
        }
        
        // Get the name and check if it looks like a number
        const name = getIdentifierName(left);
        if (!name || !looksLikeNumber(name)) {
          return;
        }
        
        // Skip if suppressed
        if (hasSuppression(node)) {
          return;
        }

        context.report({
          node: left,
          messageId: "conditionalRender",
          data: { name },
        });
      },
    };
  },
};

// Export plugin
const plugin = {
  meta: {
    name: "react-perf-rendering",
    version: "1.0.0",
  },
  rules: {
    "conditional-render": conditionalRender,
  },
};

export default plugin;
