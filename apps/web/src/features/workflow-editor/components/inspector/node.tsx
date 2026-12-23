import { useInspectorSession } from '../../hooks/inspector/use-session';
import { findDefinition } from '../../model/graph/adapter';

import type { Connection } from '@xyflow/react';
import { StatusMark } from '@/components/patterns/status/status-mark';
import { CheckIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Kbd } from '@/components/ui/kbd';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useEditorStore, useEditorStoreApi } from '../../model/state/context';
import type { EditorFocusTarget } from '../../hooks/use-editor-actions';
import type { InspectorTab } from '../../hooks/use-inspector-navigation';
import { updateWorkflowNode } from '../../model/graph/workflow-graph-commands';
import {
  findStep,
  isForEach,
  type GraphLevel,
  type WorkflowNode,
} from '../../model/graph/scopes';
import { isSlackStep } from '../../model/inspector/slack-channel';
import { createScratchTracker } from '../../hooks/inspector/use-draft-field';
import { hasNothingToSet } from '../../model/inspector/draft';
import { nodeUsesRunInputDirectly } from '../../model/inspector/input-mappings/draft';
import { AboutTab } from './tabs/about';
import { InputsTab } from './tabs/inputs';
import { InspectorHeader, type StepMenuActions } from './header';
import { LoopBodySection } from './loop-body-section';
import {
  fieldControlId,
  type NodeFormApi,
} from '../../model/inspector/node-form';
import { SetupTab } from './tabs/setup';
import { SlackChannelField } from './fields/slack-channel';
import { shortcut } from '@/lib/shortcut-keys';

export type NodeInspectorActions = StepMenuActions &
  Readonly<{
    onConnect: (link: Connection) => void;
    onRemoveEdge: (edgeId: string) => void;
    onDiscardScratch: () => void;
    /** Shows another step in the inspector, e.g. one inside this body. */
    onSelectStep: (nodeId: string) => void;
    /** Opens the step picker for this For each's body. */
    onAddToBody: (opener: HTMLElement) => void;
  }>;

/**
 * One step's inspector. Keyed by step, so its local scratch never leaks to
 * another step; every valid edit is applied to the draft as it happens. A
 * step inside a For each body sees only its body: its siblings to link
 * and map from, and the item the body runs for.
 */
export type NodeInspectorView = Readonly<{
  editable: boolean;
  tab: InspectorTab;
  onTabChange: (tab: InspectorTab) => void;
  focusTarget:
    (EditorFocusTarget & Readonly<{ requestId: number }>) | undefined;
}>;

type NodeInspectorProps = Readonly<{
  node: WorkflowNode;
  graph: GraphLevel;
  loopPorts: readonly string[];
  view: NodeInspectorView;
  panels: Readonly<{
    testPanel: ReactNode;
    runsPanel?: ReactNode;
    failureSetup?: ReactNode;
  }>;
  actions: NodeInspectorActions;
}>;

export function NodeInspector({
  node,
  graph,
  loopPorts,
  view,
  panels,
  actions,
}: NodeInspectorProps) {
  const { editable, onTabChange, focusTarget } = view;
  const { testPanel, runsPanel, failureSetup } = panels;
  const { definitions, connectionLookup } = useInspectorSession();
  const definition = findDefinition(definitions, node);
  const [setupChosen, setSetupChosen] = useState(false);
  // A step decided only by its inputs opens there, not on an empty Setup,
  // unless Setup is asked for by hand or by Fix.
  const startsOnInputs =
    !setupChosen &&
    focusTarget?.nodeId !== node.id &&
    hasNothingToSet(node, definition) &&
    definition?.connectionRequirements.length === 0 &&
    !nodeUsesRunInputDirectly(node.definition) &&
    !isForEach(node);
  const tab = view.tab === 'setup' && startsOnInputs ? 'inputs' : view.tab;
  const scratch = useEditorStore((state) => state.inspectorScratch);
  const panelRef = useRef<HTMLDivElement>(null);
  const form = useNodeForm(node, editable, connectionLookup);

  useEffect(() => {
    if (focusTarget?.nodeId !== node.id) return;
    focusInspectorField(panelRef.current, focusTarget);
  }, [focusTarget, node.id]);

  return (
    <div ref={panelRef} className="flex min-h-0 flex-1 flex-col">
      <div className="px-4 pt-4">
        <InspectorHeader
          node={node}
          definition={definition}
          form={form}
          actions={actions}
        />
      </div>
      <Tabs
        value={tab}
        onValueChange={(value: InspectorTab) => {
          setSetupChosen(value === 'setup');
          onTabChange(value);
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <TabsList divided className="mt-3 shrink-0 px-4 pb-2">
          <TabsTrigger value="setup">Setup</TabsTrigger>
          <TabsTrigger value="inputs">Inputs</TabsTrigger>
          <TabsTrigger value="test">Test</TabsTrigger>
          {runsPanel === undefined ? null : (
            <TabsTrigger value="runs">Runs</TabsTrigger>
          )}
          <TabsTrigger value="about">About</TabsTrigger>
        </TabsList>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
          <TabsContent value="setup" keepMounted>
            <div className="flex flex-col gap-4">
              {isForEach(node) ? (
                <LoopBodySection
                  node={node}
                  form={form}
                  onSelectStep={actions.onSelectStep}
                  onAddStep={actions.onAddToBody}
                />
              ) : null}
              <SetupTab
                node={node}

                definition={definition}

                form={form}
                graph={graph}
                loopPorts={loopPorts}
                onOpenInputs={() => {
                  onTabChange('inputs');
                }}
              />
              {failureSetup}
              {isSlackStep(node) ? (
                <SlackChannelField
                  node={node}
                  form={form}
                  lookup={connectionLookup}
                />
              ) : null}
            </div>
          </TabsContent>
          <TabsContent value="inputs" keepMounted>
            <InputsTab
              node={node}
              graph={graph}
              loopPorts={loopPorts}
              definition={definition}

              form={form}
              focusTarget={focusTarget}
              onConnect={actions.onConnect}
              onRemoveEdge={actions.onRemoveEdge}
            />
          </TabsContent>
          <TabsContent value="test" keepMounted>
            {testPanel}
          </TabsContent>
          {/* Only while open: it reads the step's history from real runs. */}
          <TabsContent value="runs">{runsPanel}</TabsContent>
          <TabsContent value="about" keepMounted>
            <AboutTab node={node} definition={definition} />
          </TabsContent>
        </div>
      </Tabs>
      <InspectorFooter
        scratch={scratch}
        editable={editable}
        onDiscard={actions.onDiscardScratch}
      />
    </div>
  );
}

/** The step's draft edits, committed into the open workflow. */
function useNodeForm(
  node: NodeInspectorProps['node'],
  editable: boolean,
  connectionLookup: ReturnType<typeof useInspectorSession>['connectionLookup'],
): NodeFormApi {
  const store = useEditorStoreApi();
  const [reportScratch] = useState(() =>
    createScratchTracker((hasScratch) => {
      store.getState().setInspectorScratch(hasScratch);
    }),
  );
  return useMemo<NodeFormApi>(
    () => ({
      nodeId: node.id,
      lookup: { scope: connectionLookup, connectionRefs: node.connectionRefs },
      editable,
      reportScratch,
      commit: (update, coalesceKey) => {
        const state = store.getState();
        const current = findStep(state.graph, node.id);
        if (current === undefined) return;
        const resolved =
          typeof update === 'function' ? update(current) : update;
        state.transact(updateWorkflowNode(state.graph, node.id, resolved), {
          coalesceKey,
        });
      },
    }),
    [
      connectionLookup,
      editable,
      node.id,
      node.connectionRefs,
      reportScratch,
      store,
    ],
  );
}

function InspectorFooter({
  scratch,
  editable,
  onDiscard,
}: Readonly<{ scratch: boolean; editable: boolean; onDiscard: () => void }>) {
  if (!editable) return null;
  return (
    <div
      role="status"
      className="flex min-h-11 shrink-0 items-center gap-2 border-t border-surface-ink/7 px-4 py-2 text-xs text-subtle-foreground"
    >
      {scratch ? (
        <>
          <StatusMark
            tone="attention"
            className="min-w-0 flex-1 shrink whitespace-normal"
          >
            An edit isn’t valid yet, so it isn’t saved.
          </StatusMark>
          <Button type="button" size="xs" variant="ghost" onClick={onDiscard}>
            Discard it
          </Button>
        </>
      ) : (
        <>
          <CheckIcon aria-hidden="true" className="size-3.5" />
          Changes save automatically
          {/* A key to press only where there's a keyboard. */}
          <span className="pointer-coarse:hidden">
            · <Kbd>{shortcut('Z')}</Kbd> to undo
          </span>
        </>
      )}
    </div>
  );
}

function pulse(element: Element | null | undefined) {
  const motionUnavailable =
    element === null ||
    element === undefined ||
    typeof element.animate !== 'function' ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (motionUnavailable) return;
  element.animate(
    [
      {
        boxShadow: '0 0 0 0 var(--action-line)',
      },
      {
        boxShadow: '0 0 0 10px transparent',
      },
    ],
    { duration: 700, iterations: 2, easing: 'ease-out' },
  );
}

function focusInspectorField(
  panel: HTMLDivElement | null,
  focusTarget: NonNullable<NodeInspectorView['focusTarget']>,
) {
  if (focusTarget.testOutput ?? false) {
    panel?.querySelector<HTMLElement>('[data-slot="test-result"]')?.focus();
    return;
  }
  const element = inspectorField(panel, focusTarget);
  element?.focus();
  pulse(element?.closest('[data-slot="field"]') ?? element);
}
function inspectorField(
  panel: HTMLDivElement | null,
  target: NonNullable<NodeInspectorView['focusTarget']>,
) {
  if (target.mappingKey !== undefined)
    return [
      ...(panel?.querySelectorAll<HTMLInputElement>('input[name$=".key"]') ??
        []),
    ].find((input) => input.value === target.mappingKey);
  const id =
    target.fieldKey === undefined
      ? `node-label-${target.nodeId}`
      : fieldControlId(target.nodeId, target.fieldKey);
  return document.getElementById(id);
}
