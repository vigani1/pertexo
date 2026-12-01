import { describe, expect, it } from 'vitest';
import { WORKFLOW_FAILURE_PORT } from '@pertexo/workflow-model';
import {
  observedRunLinks,
  runLinkKey,
} from '@/features/workflow-runs/model/timeline/run-links';

function link(source: string, target: string, port = 'out') {
  return {
    id: `${source}-${port}-${target}`,
    source: { nodeId: source, port },
    target: { nodeId: target, port: 'in' },
  };
}

const opened = '2026-12-01T10:02:00.000Z';

describe('execution routes on a canvas', () => {
  const next = link('condition', 'post', 'false');
  const other = link('approval', 'post', 'approved');
  const skipped = link('condition', 'approval', 'true');
  const prior = link('invoice', 'condition');

  it('follows the used branch to the running step and leaves the untouched branch quiet', () => {
    const steps = [
      { nodeId: 'invoice', status: 'succeeded' },
      { nodeId: 'condition', status: 'succeeded' },
      { nodeId: 'approval', status: 'skipped' },
      { nodeId: 'post', status: 'running' },
    ] as const;
    const edges = [next, other, skipped, prior];
    expect(observedRunLinks(edges, steps, true)).toEqual(
      new Map([
        [runLinkKey(next), 'live'],
        [runLinkKey(prior), 'taken'],
      ]),
    );
  });

  it('keeps the observed route steady while its step waits or after the run settles', () => {
    const source = { nodeId: 'condition', status: 'succeeded' } as const;
    for (const live of [true, false]) {
      expect(
        observedRunLinks(
          [next],
          [source, { nodeId: 'post', status: 'waiting' }],
          live,
        ),
      ).toEqual(new Map([[runLinkKey(next), 'taken']]));
    }
  });

  it('leaves converging links quiet when both source steps could have provided the input', () => {
    expect(
      observedRunLinks(
        [next, other],
        [
          { nodeId: 'condition', status: 'succeeded' },
          { nodeId: 'approval', status: 'succeeded' },
          { nodeId: 'post', status: 'running' },
        ],
        true,
      ).size,
    ).toBe(0);
  });

  it('rules out a source that completed after the destination started', () => {
    expect(
      observedRunLinks(
        [next, other],
        [
          { nodeId: 'condition', status: 'succeeded', completedAt: opened },
          {
            nodeId: 'approval',
            status: 'succeeded',
            completedAt: '2026-12-01T10:03:00.000Z',
          },
          { nodeId: 'post', status: 'running', startedAt: opened },
        ],
        true,
      ),
    ).toEqual(new Map([[runLinkKey(next), 'live']]));
  });

  it('uses the recorded failure-handler entry when an ordinary route also reaches the same step', () => {
    const recovery = link('receipt', 'post', WORKFLOW_FAILURE_PORT);
    expect(
      observedRunLinks(
        [next, recovery],
        [
          { nodeId: 'condition', status: 'succeeded' },
          {
            nodeId: 'receipt',
            status: 'failed',
            failureHandling: {
              entryInvocationKey: 'post:handler',
              sinkInvocationKey: 'finish:handler',
              disposition: 'pending',
            },
          },
          { nodeId: 'post', status: 'running', invocationKey: 'post:handler' },
        ],
        true,
      ),
    ).toEqual(new Map([[runLinkKey(recovery), 'live']]));
  });

  it('keeps alternate ports and repeated loop invocations quiet when the input cannot be attributed', () => {
    const source = { nodeId: 'condition', status: 'succeeded' } as const;
    const target = { nodeId: 'post', status: 'running' } as const;
    expect(
      observedRunLinks(
        [next, link('condition', 'post', 'true')],
        [source, target],
        true,
      ).size,
    ).toBe(0);
    expect(observedRunLinks([next], [source, source, target], true).size).toBe(
      0,
    );
    expect(observedRunLinks([next], [source, target, target], true).size).toBe(
      0,
    );
  });
});
