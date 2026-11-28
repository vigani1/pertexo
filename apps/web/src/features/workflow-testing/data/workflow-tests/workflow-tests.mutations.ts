import { useTestHistory } from '../../hooks/use-test-history';
import { commandIsLive } from '../../model/test-ownership';
import { useTestSuites } from '../test-suites/workflow-test-suites.mutations';
import { getStepSample } from '../samples/step-samples.api';
import { useEffect, useRef, useState, type RefObject } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  workflowTestStartRequestSchema,
  type WorkflowTestPreparation,
  type WorkflowTestStartRequest,
} from '@pertexo/contracts';
import { useRetainedCommand } from '@/lib/api/commands/use-retained';
import { runAdmissionError } from '@/lib/workflows/command-errors';
import { describeCommandError } from '@/lib/api/error-copy';
import { isApiError, UserFacingError } from '@/lib/api/error';
import {
  prepareWorkflowTest,
  startWorkflowTest,
  cancelWorkflowTest,
  type WorkflowTestScope,
} from './workflow-tests.api';
import { workflowTestsKey } from './workflow-tests.queries';

const TEST_START_FEEDBACK = {
  action: 'starting the workflow test',
  failureMessage: runAdmissionError,
};

export function useWorkflowTests({
  scope,
  enabled,
  ensureSaved,
  verifyIdentity,
}: Readonly<{
  scope: WorkflowTestScope;
  enabled: boolean;
  ensureSaved: () => Promise<{ revision: number }>;
  verifyIdentity: () => Promise<void>;
}>) {
  const display = useTestPanel();
  const suites = useTestSuites({
    scope,
    enabled,
    ensureSaved,
    verifyIdentity,
    onStarted: display.showHistory,
  });
  const queryClient = useQueryClient();
  const lifetime = useRef<AbortController | undefined>(undefined);
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    return () => {
      controller.abort();
    };
  }, []);
  const [open, setOpen] = useState(false);
  const [preparation, setPreparation] = useState<WorkflowTestPreparation>();
  const [preparing, setPreparing] = useState(false);
  const [preparationError, setPreparationError] = useState<string>();
  const preparationFence = usePreparationFence(lifetime);
  const { history, snapshot, progress, activeId, selectRun, blocked } =
    useTestHistory({ scope, enabled });
  async function signal() {
    const controller = lifetime.current;
    if (controller === undefined || controller.signal.aborted || !enabled)
      throw new DOMException('Aborted', 'AbortError');
    await verifyIdentity();
    return controller.signal;
  }
  const start = useRetainedCommand<WorkflowTestStartRequest, { runId: string }>(
    async (body, key) => startWorkflowTest(scope, body, key, await signal()),
    async (result) => {
      if (!commandIsLive(lifetime.current)) return;
      selectRun(result.runId);
      setOpen(false);
      display.showStartedRun();
      await queryClient.invalidateQueries({
        queryKey: [...workflowTestsKey(scope), 'list'],
        exact: true,
      });
    },
    TEST_START_FEEDBACK,
  );
  const cancel = useRetainedCommand<string, undefined>(
    async (runId) => {
      await cancelWorkflowTest(scope, runId, await signal());
      return undefined;
    },
    async () => {
      await queryClient.invalidateQueries({
        queryKey: [...workflowTestsKey(scope), 'list'],
        exact: true,
      });
    },
    { action: 'canceling the workflow test' },
  );
  async function prepare() {
    if (preparing || start.pending || start.uncertain) return;
    start.reset();
    preparationFence.renew();
    setPreparing(true);
    setPreparationError(undefined);
    setPreparation(undefined);
    setOpen(true);
    try {
      const saved = await ensureSaved();
      const result = await prepareWorkflowTest(scope, await signal());
      if (!commandIsLive(lifetime.current)) return;
      if (result.draftRevision !== saved.revision)
        throw new UserFacingError(
          'The saved draft changed. Save and prepare again.',
        );
      setPreparation(result);
    } catch (error) {
      if (commandIsLive(lifetime.current))
        setPreparationError(
          isApiError(error)
            ? (error.problem?.detail ??
                describeCommandError(error, 'preparing the test'))
            : describeCommandError(error, 'preparing the test'),
        );
    } finally {
      if (commandIsLive(lifetime.current)) setPreparing(false);
    }
  }
  async function submit({
    input,
    acknowledgeSideEffects,
  }: Readonly<{ input: unknown; acknowledgeSideEffects: boolean }>) {
    if (preparation === undefined) return;
    await start.send(
      workflowTestStartRequestSchema.parse({
        expectedRevision: preparation.draftRevision,
        expectedSamples: preparation.samples,
        expectedEffectfulSteps: preparation.effectfulSteps.map(
          (step) => step.nodeId,
        ),
        input,
        acknowledgeSideEffects,
      }),
    );
  }
  return {
    suites,
    loadTriggerInput: (nodeId: string) =>
      loadTriggerSample(
        {
          scope,
          signal,
          isCurrent: preparationFence.capture(),
          onError: setPreparationError,
        },
        nodeId,
      ),
    scope,
    open,
    setOpen,
    prepare,
    preparing,
    preparation,
    preparationError,
    submit,
    start,
    cancel,
    history,
    snapshot,
    progress,
    activeId,
    selectRun,
    blocked: blocked || suites.blocked,
    enabled,
    panel: display.panel,
    showHistory: display.showHistory,
    showSummary: display.showSummary,
    hidePanel: display.hidePanel,
  };
}
export type WorkflowTests = ReturnType<typeof useWorkflowTests>;

/**
 * Each Prepare starts a new preparation. A read captures the one it began for
 * and stops counting once the hook unmounts or a newer preparation starts.
 */
function usePreparationFence(lifetime: RefObject<AbortController | undefined>) {
  const generation = useRef(0);
  return {
    renew: () => {
      generation.current += 1;
    },
    capture: () => {
      const captured = generation.current;
      return () =>
        commandIsLive(lifetime.current) && generation.current === captured;
    },
  };
}

async function loadTriggerSample(
  {
    scope,
    signal,
    isCurrent,
    onError,
  }: Readonly<{
    scope: WorkflowTestScope;
    signal: () => Promise<AbortSignal>;
    /** False once the hook unmounts or a newer preparation replaced this one. */
    isCurrent: () => boolean;
    /** Sets the preparation's notice; `undefined` clears it. */
    onError: (message: string | undefined) => void;
  }>,
  nodeId: string,
) {
  // Loading is offered only once a preparation succeeded, so the notice can
  // only hold an earlier sample load's failure, which this attempt replaces.
  onError(undefined);
  try {
    const sample = await getStepSample(scope, nodeId, await signal());
    return isCurrent() ? sample.output : undefined;
  } catch (error) {
    if (isCurrent())
      onError(describeCommandError(error, 'loading the trigger sample'));
    return undefined;
  }
}

function useTestPanel() {
  // The tests bar shows only for test activity: a test or suite started here,
  // or history the person asked for. A running test shows it regardless.
  const [panel, setPanel] = useState<'hidden' | 'summary' | 'history'>(
    'hidden',
  );
  return {
    panel,
    showHistory: () => {
      setPanel('history');
    },
    showSummary: () => {
      setPanel('summary');
    },
    hidePanel: () => {
      setPanel('hidden');
    },
    showStartedRun: () => {
      setPanel((current) => (current === 'history' ? current : 'summary'));
    },
  };
}
