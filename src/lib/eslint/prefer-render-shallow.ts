/**
 * `prefer-render-shallow`, in its own module for the same reason the newer rules are: the registry
 * counts every rule it still defines inline against its own line budget.
 */
import { defineRule } from './define-rule';
import { RENDER_MESSAGES, rendersOnlyWhatIsRead, templateFreeListeners, templatePolicy } from './dom-reads';
import { argumentList } from './message-data';
import { renderShallowSuggestion } from './render-shallow-fold';
import type { EsCallExpression, RuleModule } from './rule-types';
import { TEMPLATE_CATEGORIES } from './template-categories.constant';

export const preferRenderShallow: RuleModule = defineRule({
  name: 'prefer-render-shallow',
  description: 'Render through renderShallow() when the spec never reads the rendered template',
  hasSuggestions: true,
  schema: [
    {
      type: 'object',
      properties: {
        templates: { enum: ['as-needed', 'never'] },
        categories: { type: 'array', items: { enum: Object.values(TEMPLATE_CATEGORIES) }, uniqueItems: true },
      },
      additionalProperties: false,
    },
  ],
  messages: RENDER_MESSAGES,
  create: (context) => {
    // The exemption is about the whole file, and the file does not change while it is being linted:
    // a spec with forty `TestBed.createComponent` calls used to re-read all 1.7 MB of it forty times.
    let exempt: boolean | undefined;

    const strict = templatePolicy(context) === 'never';
    const categories: unknown = Reflect.get(Object(context.options[0]), 'categories');
    const enabled = (category: string): boolean => !Array.isArray(categories) || categories.includes(category);
    const renderTemplates = enabled(TEMPLATE_CATEGORIES.templateRendering);

    return {
      ...(strict
        ? templateFreeListeners(
            context,
            enabled(TEMPLATE_CATEGORIES.domAccess),
            renderTemplates,
            enabled(TEMPLATE_CATEGORIES.testComponent),
          )
        : {}),
      ...(!strict || renderTemplates
        ? {
            'CallExpression[callee.object.name="TestBed"][callee.property.name="createComponent"]': (node: EsCallExpression): void => {
              exempt ??= rendersOnlyWhatIsRead(context);

              if (exempt) {
                return;
              }

              const messageId = strict ? 'templatesNever' : 'preferRenderShallow';
              const suggestion = renderShallowSuggestion(context, node);
              const report = { node, messageId, data: { component: argumentList(context, node) } };

              context.report(suggestion ? { ...report, suggest: [suggestion] } : report);
            },
          }
        : {}),
    };
  },
});
