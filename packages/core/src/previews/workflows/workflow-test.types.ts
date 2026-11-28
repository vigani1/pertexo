import type { JsonValue, WorkflowGraph } from '@pertexo/workflow-model';
import type { WorkflowTestCompilation } from '@pertexo/workflow-engine';
import type { WorkflowTestPins } from '@pertexo/workflow-engine/server';
import type { WorkflowActor } from '../../shared/access/workflow-actor.types.js';

export type WorkflowTestPreparation = Readonly<{
  draftRevision: number;
  samples: readonly Readonly<{ nodeId: string; sampleId: string }>[];
  effectfulSteps: readonly Readonly<{ nodeId: string; label: string }>[];
}>;
export type WorkflowTestCommand = WorkflowActor &
  Readonly<{
    idempotencyKey: string;
    request: Readonly<{
      expectedRevision: number;
      expectedSamples: WorkflowTestPreparation['samples'];
      expectedEffectfulSteps: readonly string[];
      input: JsonValue;
      acknowledgeSideEffects: boolean;
    }>;
  }>;
export type WorkflowTestRunInput = WorkflowActor & Readonly<{ runId: string }>;
export type WorkflowTestSummary = Readonly<{
  runId: string;
  startedBy: string | null;
  draftRevision: number;
  status: string;
  publishedVersionNumber?: number;
  createdAt: string;
  expiresAt: string;
}>;
export type WorkflowTestDetail = WorkflowTestSummary &
  Readonly<{
    graph: unknown;
    dispositions: Readonly<
      Record<
        string,
        | 'pinned'
        | 'wait_skipped'
        | 'response_skipped'
        | 'pin_required'
        | 'execute'
      >
    >;
  }>;

export type WorkflowTestCompiler = (
  graph: WorkflowGraph,
  pins: WorkflowTestPins,
) => WorkflowTestCompilation;

export type WorkflowTestOptions = Readonly<{
  workflowTestCompiler: WorkflowTestCompiler | undefined;
}>;
