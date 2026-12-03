import {
  AGENT_INSERT_ROW,
  AGENT_FIND_ROWS,
  AGENT_SEND_SLACK_MESSAGE,
  AGENT_SLACK_CONNECTION_SLOT,
  isRecord,
  WORKFLOW_CALL,
} from '@pertexo/workflow-model';
import { withConfigValue, type NodeConfig } from './inspector/draft';
import type { NodeFormApi } from './inspector/node-form';

export const agentTools = [
  {
    definition: AGENT_FIND_ROWS,
    label: 'Find rows',
  },
  { definition: AGENT_INSERT_ROW, label: 'Insert row' },
  { definition: AGENT_SEND_SLACK_MESSAGE, label: 'Send Slack message' },
  { definition: WORKFLOW_CALL, label: 'Call workflow' },
] as const;

export function configuredAgentTool(config: NodeConfig) {
  const definition = isRecord(config.tool) ? config.tool.definition : undefined;
  const key = isRecord(definition) ? definition.key : undefined;
  return (
    agentTools.find((tool) => tool.definition.key === key) ?? agentTools[0]
  );
}

export function agentDraftTools(config: NodeConfig): readonly NodeConfig[] {
  return Array.isArray(config.tools)
    ? (config.tools.filter(isRecord) as readonly NodeConfig[])
    : [];
}

export function hasSlackAgentTool(tools: readonly NodeConfig[]): boolean {
  return tools.some(
    ({ definition }) =>
      isRecord(definition) && definition.key === AGENT_SEND_SLACK_MESSAGE.key,
  );
}

export function retainedAgentConnections<
  T extends Readonly<Record<string, string>>,
>(connections: T, tools: readonly NodeConfig[]) {
  if (hasSlackAgentTool(tools)) return connections;
  const { [AGENT_SLACK_CONNECTION_SLOT]: _unused, ...rest } = connections;
  return rest;
}

export function toolFormAt(form: NodeFormApi, index: number): NodeFormApi {
  return {
    ...form,
    nodeId: `${form.nodeId}-tool-${String(index)}`,
    reportScratch: (field, scratch) => {
      form.reportScratch(`tool:${String(index)}:${field}`, scratch);
    },
    commit: (update, key) => {
      form.commit(
        (node) => {
          const tools = [...agentDraftTools(node.config)];
          const current = tools[index] ?? {};
          const change =
            typeof update === 'function'
              ? update({ ...node, config: { ...node.config, tool: current } })
              : update;
          if (change.config === undefined) return change;
          const { tool, ...config } = change.config;
          tools[index] = isRecord(tool) ? tool : current;
          return {
            ...change,
            config: withConfigValue(config, 'tools', tools),
            ...(change.connectionRefs === undefined
              ? {}
              : {
                  connectionRefs: retainedAgentConnections(
                    hasSlackAgentTool(tools)
                      ? node.connectionRefs
                      : change.connectionRefs,
                    tools,
                  ),
                }),
          };
        },
        `tool:${String(index)}:${key}`,
      );
    },
  };
}
