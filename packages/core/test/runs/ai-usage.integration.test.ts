import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import {
  afterAllFixture3,
  beforeAllFixture1,
  beforeEachFixture2,
  busyWorkspace,
  inWorkspace,
  intake,
  person,
  quietWorkspace,
  runs,
} from './runs-statistics.fixture.js';

beforeAll(beforeAllFixture1);
beforeEach(beforeEachFixture2);
afterAll(afterAllFixture3);

it('reads retained AI diagnostics by invocation and hides data from other workspaces', async () => {
  const runId = randomUUID();
  await inWorkspace('api', busyWorkspace, {
    text: `insert into app.workflow_runs
      (id, workspace_id, workflow_id, workflow_version_id, trigger_type, status, completed_at)
      select $1, $2, $3, id, 'api', 'succeeded', statement_timestamp()
      from app.workflow_versions where workspace_id = $2 and workflow_id = $3`,
    values: [runId, busyWorkspace, intake],
  });
  await addInvocation(runId, 'agent', 'agent');
  await addInvocation(runId, 'agent', 'model-turn-one', {
    tokens: [10, 5],
    work: 'model_turn',
  });
  await addInvocation(runId, 'agent', 'model-turn-two', {
    tokens: [25, 5],
    work: 'model_turn',
  });
  await addInvocation(runId, 'agent', 'tool-one', { work: 'tool_call' });
  await addInvocation(runId, 'agent', 'claimed-tool', {
    work: 'tool_call',
    status: 'failed',
  });
  await addInvocation(runId, 'agent', 'unstarted-tool', {
    work: 'tool_call',
    status: 'ready',
  });
  await addInvocation(runId, 'model', 'model', { tokens: [4, 2] });
  await addInvocation(runId, 'model-without-total', 'model-without-total', {
    tokens: [8, null],
  });

  const read = {
    actorId: person,
    workspaceId: busyWorkspace,
    runId,
    includeAiUsage: true,
  };
  const result = await runs.get(read);
  expect(
    result?.nodes.flatMap(({ invocationKey, aiUsage }) =>
      aiUsage === undefined ? [] : [{ invocationKey, aiUsage }],
    ),
  ).toEqual(
    expect.arrayContaining([
      {
        invocationKey: 'agent',
        aiUsage: { kind: 'agent', toolCalls: 1, tokens: 45 },
      },
      { invocationKey: 'model', aiUsage: { kind: 'model', tokens: 6 } },
      {
        invocationKey: 'model-without-total',
        aiUsage: { kind: 'model', tokens: null },
      },
    ]),
  );
  expect(
    result?.nodes.filter(({ aiUsage }) => aiUsage !== undefined),
  ).toHaveLength(3);
  await expect(
    runs.get({ ...read, workspaceId: quietWorkspace }),
  ).resolves.toBeUndefined();

  await inWorkspace('owner', busyWorkspace, {
    text: `update app.workflow_runs set details_purged_at = statement_timestamp() where id = $1`,
    values: [runId],
  });
  const expired = await runs.get(read);
  expect(expired?.nodes).toHaveLength(8);
  expect(expired?.nodes.every(({ aiUsage }) => aiUsage === undefined)).toBe(
    true,
  );
});

async function addInvocation(
  runId: string,
  nodeId: string,
  key: string,
  options: {
    tokens?: readonly [number, number | null];
    work?: 'tool_call' | 'model_turn';
    status?: 'ready' | 'failed' | 'succeeded';
  } = {},
) {
  const id = randomUUID();
  const status = options.status ?? 'succeeded';
  await inWorkspace('owner', busyWorkspace, {
    text: `insert into app.node_runs
      (id, workspace_id, workflow_run_id, node_id, invocation_key, status, side_effect_class, started_at)
      values ($1, $2, $3, $4, $5, $6, 'safe',
        case when $6::varchar = 'ready' then null else statement_timestamp() end)`,
    values: [id, busyWorkspace, runId, nodeId, key, status],
  });
  if (options.work === 'tool_call' && status !== 'ready')
    await inWorkspace('owner', busyWorkspace, {
      text: `insert into app.node_attempts
        (id, workspace_id, node_run_id, attempt_number, status, side_effect_class, started_at, dispatch_marked_at)
        values (gen_random_uuid(), $1, $2, 1, $3, 'safe', statement_timestamp(),
          case when $3::varchar = 'succeeded' then statement_timestamp() end)`,
      values: [busyWorkspace, id, status],
    });
  if (options.tokens !== undefined) {
    const [inputTokens, outputTokens] = options.tokens;
    await inWorkspace('owner', busyWorkspace, {
      text: `insert into app.node_attempts
        (id, workspace_id, node_run_id, attempt_number, status, side_effect_class, diagnostics)
        values (gen_random_uuid(), $1, $2, 1, 'succeeded', 'safe', $3)`,
      values: [
        busyWorkspace,
        id,
        {
          kind: 'model_usage',
          modelUsage: {
            kind: outputTokens === null ? 'incomplete' : 'complete',
            model: 'local-test-model',
            inputTokens,
            outputTokens,
          },
        },
      ],
    });
  }
  if (options.work !== undefined)
    await inWorkspace('owner', busyWorkspace, {
      text: `insert into app.run_events
        (workspace_id, workflow_run_id, sequence, type, payload)
        values ($1, $2, (select coalesce(max(sequence),0)+1 from app.run_events where workflow_run_id=$2), 'node.ready', $3)`,
      values: [
        busyWorkspace,
        runId,
        {
          invocationKey: key,
          agentWork: {
            parentInvocationKey: 'agent',
            turn: 1,
            work: {
              kind: options.work,
              ...(options.work === 'tool_call' ? { ordinal: 1 } : {}),
            },
            definition: { key: 'test.step', version: 1 },
          },
        },
      ],
    });
}
