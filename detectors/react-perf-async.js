/**
 * React Performance: Async Patterns Plugin for Oxlint
 * 
 * Detects sequential await statements that may be parallelizable.
 * Part of the LWJF (Lint-Warn-Judge-Fix) framework.
 * 
 * Rules:
 * - sequential-awaits: Flags consecutive await statements in same block
 * - defer-await: Flags await before conditional branch when result may not be needed
 */

const sequentialAwaits = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Detect sequential await statements that may be parallelizable with Promise.all()",
      category: "Performance",
      recommended: true,
    },
    messages: {
      sequentialAwaits: 
        "Sequential await statements detected ({{count}} in sequence). " +
        "If these operations are independent, use Promise.all() for {{improvement}}. " +
        "If they have dependencies, add a lwjf-suppress comment explaining why.",
    },
    schema: [
      {
        type: "object",
        properties: {
          minSequence: {
            type: "integer",
            minimum: 2,
            default: 2,
            description: "Minimum consecutive awaits to flag",
          },
        },
        additionalProperties: false,
      },
    ],
  },

  create(context) {
    const options = context.options[0] || {};
    const minSequence = options.minSequence || 2;
    const sourceCode = context.getSourceCode();

    /**
     * Check if a node is an await expression (including variable declarations)
     */
    function isAwaitStatement(node) {
      // Direct await: await fetchUser()
      if (node.type === "ExpressionStatement" && 
          node.expression.type === "AwaitExpression") {
        return true;
      }
      
      // Variable with await: const user = await fetchUser()
      if (node.type === "VariableDeclaration") {
        return node.declarations.some(
          decl => decl.init && decl.init.type === "AwaitExpression"
        );
      }
      
      return false;
    }

    /**
     * Check if there's a suppression comment for this location
     */
    function hasSuppression(node) {
      const comments = sourceCode.getCommentsBefore(node);
      return comments.some(comment => 
        comment.value.includes("lwjf-suppress") && 
        comment.value.includes("sequential-awaits")
      );
    }

    /**
     * Get the await call name for context
     */
    function getAwaitCallName(node) {
      let awaitExpr = null;
      
      if (node.type === "ExpressionStatement") {
        awaitExpr = node.expression;
      } else if (node.type === "VariableDeclaration") {
        const declWithAwait = node.declarations.find(
          d => d.init && d.init.type === "AwaitExpression"
        );
        if (declWithAwait) {
          awaitExpr = declWithAwait.init;
        }
      }
      
      if (awaitExpr && awaitExpr.argument) {
        const arg = awaitExpr.argument;
        if (arg.type === "CallExpression" && arg.callee) {
          if (arg.callee.type === "Identifier") {
            return arg.callee.name;
          }
          if (arg.callee.type === "MemberExpression" && arg.callee.property) {
            return arg.callee.property.name;
          }
        }
      }
      
      return "operation";
    }

    /**
     * Estimate improvement based on sequence length
     */
    function estimateImprovement(count) {
      if (count >= 4) return "4×+ faster execution";
      if (count === 3) return "3× faster execution";
      return "2× faster execution";
    }

    return {
      // Check function bodies and arrow function bodies
      BlockStatement(node) {
        const body = node.body;
        if (!body || body.length < minSequence) {
          return;
        }

        let sequenceStart = -1;
        let sequenceNodes = [];

        for (let i = 0; i < body.length; i++) {
          const stmt = body[i];
          
          if (isAwaitStatement(stmt)) {
            if (sequenceStart === -1) {
              sequenceStart = i;
              sequenceNodes = [stmt];
            } else {
              sequenceNodes.push(stmt);
            }
          } else {
            // Sequence broken - report if long enough
            if (sequenceNodes.length >= minSequence) {
              reportSequence(sequenceNodes);
            }
            sequenceStart = -1;
            sequenceNodes = [];
          }
        }

        // Check final sequence
        if (sequenceNodes.length >= minSequence) {
          reportSequence(sequenceNodes);
        }

        function reportSequence(nodes) {
          // Check if first node has suppression
          if (hasSuppression(nodes[0])) {
            return;
          }

          const callNames = nodes.map(getAwaitCallName);
          const count = nodes.length;

          context.report({
            node: nodes[0],
            messageId: "sequentialAwaits",
            data: {
              count: count.toString(),
              improvement: estimateImprovement(count),
              operations: callNames.join(", "),
            },
          });
        }
      },
    };
  },
};

const deferAwait = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Detect await before conditional branch when result may not be needed",
      category: "Performance",
      recommended: true,
    },
    messages: {
      deferAwait:
        "Await for '{{varName}}' before conditional return. If '{{varName}}' isn't used in the condition or early return, " +
        "consider moving the await after the condition to avoid blocking the early exit path.",
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.getSourceCode();

    /**
     * Get variable names declared with await
     */
    function getAwaitVarNames(node) {
      if (node.type !== "VariableDeclaration") return [];
      
      return node.declarations
        .filter(d => d.init && d.init.type === "AwaitExpression")
        .map(d => d.id.type === "Identifier" ? d.id.name : null)
        .filter(Boolean);
    }

    /**
     * Check if an identifier is used in a node (recursive search)
     */
    function usesIdentifier(node, name) {
      if (!node) return false;
      
      if (node.type === "Identifier" && node.name === name) {
        return true;
      }
      
      // Recursively check child nodes
      for (const key of Object.keys(node)) {
        if (key === "parent") continue;
        const child = node[key];
        if (child && typeof child === "object") {
          if (Array.isArray(child)) {
            if (child.some(c => c && typeof c === "object" && usesIdentifier(c, name))) {
              return true;
            }
          } else if (usesIdentifier(child, name)) {
            return true;
          }
        }
      }
      
      return false;
    }

    /**
     * Check if if-statement has early return
     */
    function hasEarlyReturn(ifStmt) {
      const consequent = ifStmt.consequent;
      if (consequent.type === "ReturnStatement") return true;
      if (consequent.type === "BlockStatement") {
        return consequent.body.some(s => s.type === "ReturnStatement");
      }
      return false;
    }

    /**
     * Get the return statement from if consequent
     */
    function getReturnFromIf(ifStmt) {
      const consequent = ifStmt.consequent;
      if (consequent.type === "ReturnStatement") return consequent;
      if (consequent.type === "BlockStatement") {
        return consequent.body.find(s => s.type === "ReturnStatement");
      }
      return null;
    }

    /**
     * Check for suppression
     */
    function hasSuppression(node) {
      const comments = sourceCode.getCommentsBefore(node);
      return comments.some(comment =>
        comment.value.includes("lwjf-suppress") &&
        comment.value.includes("defer-await")
      );
    }

    return {
      BlockStatement(node) {
        const body = node.body;
        if (!body || body.length < 2) return;

        for (let i = 0; i < body.length - 1; i++) {
          const stmt = body[i];
          const nextStmt = body[i + 1];
          
          // Check: VariableDeclaration with await followed by IfStatement with return
          if (stmt.type !== "VariableDeclaration") continue;
          if (nextStmt.type !== "IfStatement") continue;
          if (!hasEarlyReturn(nextStmt)) continue;
          
          const awaitVars = getAwaitVarNames(stmt);
          if (awaitVars.length === 0) continue;
          
          // For each awaited variable, check if it's used in condition or return
          for (const varName of awaitVars) {
            const usedInCondition = usesIdentifier(nextStmt.test, varName);
            const returnStmt = getReturnFromIf(nextStmt);
            const usedInReturn = returnStmt && usesIdentifier(returnStmt, varName);
            
            // If not used in condition or return, it could be deferred
            if (!usedInCondition && !usedInReturn) {
              if (hasSuppression(stmt)) continue;
              
              context.report({
                node: stmt,
                messageId: "deferAwait",
                data: { varName },
              });
            }
          }
        }
      },
    };
  },
};

// Export plugin
const plugin = {
  meta: {
    name: "react-perf-async",
    version: "1.0.0",
  },
  rules: {
    "sequential-awaits": sequentialAwaits,
    "defer-await": deferAwait,
  },
};

export default plugin;
