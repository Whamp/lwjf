/**
 * React Performance: Bundle Optimization Plugin for Oxlint
 * 
 * Detects import patterns that cause bundle bloat.
 * Part of the LWJF (Lint-Warn-Judge-Fix) framework.
 * 
 * Rules:
 * - barrel-imports: Flags imports from known barrel file packages
 */

// Known packages with barrel file issues and their direct import patterns
const BARREL_PACKAGES = {
  'lucide-react': {
    directPath: 'lucide-react/dist/esm/icons/{{kebab}}',
    severity: 'critical',
    modules: '1,583',
  },
  '@mui/material': {
    directPath: '@mui/material/{{name}}',
    severity: 'critical',
    modules: '2,225',
  },
  '@mui/icons-material': {
    directPath: '@mui/icons-material/{{name}}',
    severity: 'critical',
    modules: '5,000+',
  },
  'react-icons': {
    directPath: 'react-icons/{{prefix}}/{{name}}',
    severity: 'critical',
    modules: '10,000+',
  },
  '@tabler/icons-react': {
    directPath: '@tabler/icons-react/dist/esm/icons/{{name}}',
    severity: 'high',
    modules: '3,000+',
  },
  'lodash': {
    directPath: 'lodash/{{name}}',
    severity: 'high',
    modules: '300+',
  },
  'date-fns': {
    directPath: 'date-fns/{{name}}',
    severity: 'medium',
    modules: '200+',
  },
  '@headlessui/react': {
    directPath: '@headlessui/react',
    note: 'Use Next.js optimizePackageImports',
    severity: 'medium',
  },
  'react-use': {
    directPath: 'react-use/lib/{{name}}',
    severity: 'medium',
    modules: '100+',
  },
};

/**
 * Convert PascalCase to kebab-case
 */
function toKebabCase(str) {
  return str.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
}

const barrelImports = {
  meta: {
    type: "suggestion",
    docs: {
      description: "Detect imports from known barrel file packages that should use direct imports",
      category: "Performance",
      recommended: true,
    },
    messages: {
      barrelImport:
        "Importing from '{{package}}' barrel file loads {{modules}} modules. " +
        "Use direct import: {{suggestion}}. Or configure Next.js optimizePackageImports.",
    },
    schema: [],
  },

  create(context) {
    const sourceCode = context.getSourceCode();

    /**
     * Check for suppression comment
     */
    function hasSuppression(node) {
      const comments = sourceCode.getCommentsBefore(node);
      return comments.some(comment =>
        comment.value.includes("lwjf-suppress") &&
        comment.value.includes("barrel-imports")
      );
    }

    /**
     * Get direct import suggestion for a specifier
     */
    function getSuggestion(packageName, specifierName) {
      const config = BARREL_PACKAGES[packageName];
      if (!config || !config.directPath) return null;
      
      let path = config.directPath;
      path = path.replace('{{name}}', specifierName);
      path = path.replace('{{kebab}}', toKebabCase(specifierName));
      
      return `import ${specifierName} from '${path}'`;
    }

    return {
      ImportDeclaration(node) {
        const source = node.source.value;
        
        // Check if it's a known barrel package
        if (!BARREL_PACKAGES[source]) {
          return;
        }
        
        // Skip if suppressed
        if (hasSuppression(node)) {
          return;
        }
        
        const config = BARREL_PACKAGES[source];
        
        // Get first named import for suggestion
        const namedImports = node.specifiers.filter(s => s.type === 'ImportSpecifier');
        let suggestion = `import X from '${config.directPath.replace(/\{\{.*?\}\}/g, 'x')}'`;
        
        if (namedImports.length > 0) {
          const firstName = namedImports[0].imported.name;
          suggestion = getSuggestion(source, firstName) || suggestion;
        }
        
        context.report({
          node,
          messageId: "barrelImport",
          data: {
            package: source,
            modules: config.modules || 'many',
            suggestion,
          },
        });
      },
    };
  },
};

// Export plugin
const plugin = {
  meta: {
    name: "react-perf-bundle",
    version: "1.0.0",
  },
  rules: {
    "barrel-imports": barrelImports,
  },
};

export default plugin;
