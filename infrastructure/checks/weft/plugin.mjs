import {
  changesAppearance,
  fivePixelRadius,
  rawColor,
  rawColorMessage,
  unthemedColor,
  utility,
} from './class-utilities.mjs';
import {
  classStrings,
  currentOwner,
  sharedComponent,
  sourcePath,
  webPath,
} from './shared-components.mjs';

function rule(message, create) {
  return { meta: { schema: [], messages: { weft: message } }, create };
}

function utilityRule(message, rejects) {
  return rule(message, (context) => {
    function inspect(node, value) {
      for (const token of value.match(/\S+/g) ?? []) {
        if (rejects(utility(token))) {
          context.report({ node, messageId: 'weft', data: { token } });
        }
      }
    }
    return stringVisitors(inspect);
  });
}

function stringVisitors(inspect) {
  return {
    Literal(node) {
      if (typeof node.value === 'string') inspect(node, node.value);
    },
    TemplateElement(node) {
      inspect(node, node.value.cooked ?? node.value.raw);
    },
  };
}

const tokenCanvasFiles = new Set([
  'src/lib/canvas-scene.ts',
  'src/features/auth/components/stage/converging-threads-scene.ts',
  'src/features/workflow-runs/components/run-detail/timeline/loading-wave-renderer.ts',
]);

export const rules = {
  'no-raw-colors': rule(rawColorMessage, (context) => {
    if (tokenCanvasFiles.has(webPath(context.filename))) return {};
    return stringVisitors((node, value) => {
      if (
        !fragmentReference(node) &&
        rawColor.test(value.replace(/url\(['"]?#[\w-]+['"]?\)/g, ''))
      ) {
        context.report({ node, messageId: 'weft' });
      }
    });
  }),
  'semantic-color-utilities': utilityRule(
    'Replace {{token}} with a semantic Weft color utility.',
    unthemedColor,
  ),
  'quick-duration-token': utilityRule(
    'Replace {{token}} with duration-(--duration-quick).',
    (name) => name === 'duration-150',
  ),
  'control-radius-token': utilityRule(
    'Replace {{token}} with the shared control radius (rounded-xs).',
    (name) => fivePixelRadius.test(name),
  ),
  'shared-component-appearance': rule(
    'Use the shared component’s appearance, variant or shape props for {{tokens}}. Keep className for layout.',
    (context) => ({
      JSXAttribute(node) {
        if (node.name.name !== 'className') return;
        const component = sharedComponent(context, node.parent.name);
        if (!component) return;
        const tokens = classStrings(node.value, context.sourceCode)
          .flatMap((value) => value.match(/\S+/g) ?? [])
          .filter((token) => overridesAppearance(component, utility(token)));
        if (tokens.length) {
          context.report({
            node,
            messageId: 'weft',
            data: { tokens: [...new Set(tokens)].join(' ') },
          });
        }
      },
    }),
  ),
  'no-retired-component-imports': rule(
    'This Weft component path has been retired. Use {{owner}}.',
    (context) => {
      function inspect(node, specifiers = []) {
        if (typeof node?.value !== 'string') return;
        const path = sourcePath(context.filename, node.value);
        const owner = currentOwner(path);
        if (owner) {
          context.report({ node, messageId: 'weft', data: { owner } });
          return;
        }
        for (const specifier of specifiers) {
          const name = specifier.imported?.name ?? specifier.local?.name;
          const replacement = currentOwner(`${path}:${name}`);
          if (replacement) {
            context.report({
              node: specifier,
              messageId: 'weft',
              data: { owner: replacement },
            });
          }
        }
      }
      return {
        ImportDeclaration: (node) => inspect(node.source, node.specifiers),
        ExportNamedDeclaration: (node) => inspect(node.source, node.specifiers),
        ExportAllDeclaration: (node) => inspect(node.source),
        ImportExpression: (node) => inspect(node.source),
      };
    },
  ),
  'feature-hook-placement': rule(
    'Place feature hooks under the feature’s hooks/ directory.',
    (context) => {
      const file = webPath(context.filename);
      if (!/^src\/features\/[^/]+\/components\//.test(file)) return {};
      if (/(?:^|\/)use-[^/]+\.tsx?$/.test(file)) {
        return {
          Program: (node) => context.report({ node, messageId: 'weft' }),
        };
      }
      function reportHook(identifier) {
        if (/^use[A-Z]/.test(identifier?.name ?? '')) {
          context.report({ node: identifier, messageId: 'weft' });
        }
      }
      return {
        ExportNamedDeclaration(node) {
          if (node.source || node.exportKind === 'type') return;
          const declaration = node.declaration;
          if (declaration?.type === 'FunctionDeclaration') {
            reportHook(declaration.id);
          }
          if (declaration?.type === 'VariableDeclaration') {
            for (const binding of declaration.declarations)
              reportHook(binding.id);
          }
          for (const specifier of node.specifiers) {
            if (specifier.exportKind !== 'type') reportHook(specifier.exported);
          }
        },
      };
    },
  ),
  'status-glyph-owner': rule(
    'Choose a StatusMark presentation instead of styling its status glyph slot.',
    (context) => ({
      JSXAttribute(node) {
        if (node.name.name !== 'className') return;
        const component = sharedComponent(context, node.parent.name);
        if (
          component?.path === 'components/patterns/status/status-mark' &&
          component.name === 'StatusMark' &&
          classStrings(node.value, context.sourceCode).some((value) =>
            /\[data-slot\s*=\s*['"]?status-glyph['"]?\]/.test(value),
          )
        )
          context.report({ node, messageId: 'weft' });
      },
    }),
  ),
  'row-divider-owner': rule('Use Row to render the row divider.', (context) => {
    const file = webPath(context.filename);
    if (
      !file.startsWith('src/') ||
      file === 'src/components/patterns/lists/row.tsx'
    )
      return {};
    return stringVisitors((node, value) => {
      if (
        value.split(/\s+/).some((token) => utility(token) === 'row-divider')
      ) {
        context.report({ node, messageId: 'weft' });
      }
    });
  }),
  'date-control-owner': rule(
    'Use a Weft date control for dates and local date-times.',
    (context) => {
      if (!webPath(context.filename).startsWith('src/features/')) return {};
      return {
        JSXAttribute(node) {
          if (node.name.name !== 'type') return;
          const value =
            node.value?.type === 'JSXExpressionContainer'
              ? node.value.expression
              : node.value;
          if (
            value?.type !== 'Literal' ||
            !['date', 'datetime-local'].includes(value.value)
          )
            return;
          const input = node.parent.name;
          const component = sharedComponent(context, input);
          if (
            input.name === 'input' ||
            (component?.path === 'components/ui/input' &&
              component.name === 'Input')
          ) {
            context.report({ node, messageId: 'weft' });
          }
        },
      };
    },
  ),
  'date-time-format-owner': rule(
    'Use date and time formatting from @/lib/format/time.',
    (context) => {
      const file = webPath(context.filename);
      if (!file.startsWith('src/') || file === 'src/lib/format/time.ts')
        return {};
      return {
        NewExpression({ callee }) {
          if (
            callee.type === 'MemberExpression' &&
            callee.object.type === 'Identifier' &&
            callee.object.name === 'Intl' &&
            (callee.computed ? callee.property.value : callee.property.name) ===
              'DateTimeFormat'
          )
            context.report({ node: callee, messageId: 'weft' });
        },
      };
    },
  ),
  'tsx-requires-jsx': rule(
    'Use a .ts extension for modules without JSX.',
    (context) => {
      if (!context.filename.endsWith('.tsx')) return {};
      let hasJsx = false;
      return {
        'JSXElement, JSXFragment'() {
          hasJsx = true;
        },
        'Program:exit'(node) {
          if (!hasJsx) context.report({ node, messageId: 'weft' });
        },
      };
    },
  ),
  'native-disclosure-owner': rule(
    'Use Disclosure from @/components/ui/disclosure.',
    (context) => {
      if (webPath(context.filename) === 'src/components/ui/disclosure.tsx')
        return {};
      return {
        JSXOpeningElement(node) {
          if (node.name.name === 'details' || node.name.name === 'summary') {
            context.report({ node, messageId: 'weft' });
          }
        },
      };
    },
  ),
};

function overridesAppearance({ path, name }, utilityName) {
  return (
    changesAppearance(utilityName) ||
    (path === 'components/ui/disclosure' &&
      name === 'Disclosure' &&
      /^border-t(?:-|$)/.test(utilityName)) ||
    (path === 'components/ui/toggle-group' &&
      name === 'ToggleGroup' &&
      utilityName === 'border-0')
  );
}

function fragmentReference(node) {
  const value = node.type === 'TemplateElement' ? node.parent : node;
  const use =
    value.parent.type === 'JSXExpressionContainer'
      ? value.parent.parent
      : value.parent;
  return (
    (use.type === 'JSXAttribute' &&
      /^(?:href|xlinkHref|src|hash)$/.test(use.name.name)) ||
    (use.type === 'CallExpression' &&
      use.callee.type === 'MemberExpression' &&
      /^(?:querySelector|querySelectorAll|closest|matches)$/.test(
        use.callee.property.name,
      ))
  );
}
