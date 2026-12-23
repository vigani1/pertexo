import {
  DRAFT_PROPOSAL_MAX_REQUEST_CHARACTERS,
  type WorkflowGraphContract,
} from '@pertexo/contracts';
import { useId, useLayoutEffect, useRef, type RefObject } from 'react';
import { AssistantDisclosure } from '@/components/patterns/actions/assistant-disclosure';
import { Disclosure } from '@/components/ui/disclosure';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { describeCommandError } from '@/lib/api/error-copy';
import type { WorkflowValidationTarget } from '@/features/workflow-publish/public';
import {
  useAssistantPanel,
  useAssistantPanelFocus,
  useEscapeFromPanel,
} from '../hooks/use-assistant-panel';
import { AssistantNotConfigured } from '@/features/connections/connections-views.public';
import { DraftProposalReview } from './draft-proposal-review';
import { AssistantHeader } from './draft-proposal-header';
import { CANVAS_COVER_ATTRIBUTE } from '../model/canvas/framing';
import { useEditorSession, useEditorStore } from '../model/state/context';

const outcomeCopy = {
  connection_unavailable: 'The workspace AI connection is unavailable.',
  confirmation_changed:
    'The draft or assistant settings changed. Check the assistant again.',
  timeout: 'The model request timed out.',
  request_too_large: 'This draft is too large to send to the AI assistant.',
  response_too_large: 'The proposal exceeded the size limit.',
  output_truncated:
    'The model ran out of output space before it finished. Try a shorter request or a model with more output.',
  invalid_response: 'The model returned an unreadable proposal.',
  provider_failure: 'The AI provider could not complete the request.',
} as const;

/** The assistant reviews one proposal and saves it only on Apply. */
export function DraftProposal({
  open,
  active,
  onClose,
  onPreview,
  onShowStep,
}: Readonly<{
  open: boolean;
  active: boolean;
  onClose: () => void;
  onPreview: (graph: WorkflowGraphContract | undefined) => void;
  onShowStep: (() => void) | undefined;
}>) {
  const { editing } = useEditorSession();
  const graph = useEditorStore((state) => state.graph);
  if (!open || !editing.canUpdate || editing.paused) return null;
  return (
    <AssistantPanel
      active={active}
      onClose={onClose}
      onShowStep={onShowStep}
      graph={graph}
      onPreview={onPreview}
      onFix={editing.actions.navigation.fix}
    />
  );
}

function AssistantPanel({
  active,
  onClose,
  onShowStep,
  graph,
  onPreview,
  onFix,
}: Readonly<{
  active: boolean;
  onClose: () => void;
  onShowStep: (() => void) | undefined;
  graph: WorkflowGraphContract;
  onPreview: (graph: WorkflowGraphContract | undefined) => void;
  onFix: (target: WorkflowValidationTarget) => void;
}>) {
  const titleId = useId();
  const requestRef = useRef<HTMLTextAreaElement>(null);
  const panel = useAssistantPanel({ requestRef, onApplied: onClose });
  const { canRequest, destination, review, pending, stale } = panel;
  const reviewed = review?.kind === 'inspected' && !stale ? review : undefined;
  const preview = reviewed?.draft.graph;
  useLayoutEffect(() => {
    onPreview(preview);
    return () => {
      onPreview(undefined);
    };
  }, [onPreview, preview]);
  const { panelRef, reviewRef, scrollRef } = useAssistantPanelFocus({
    active,
    canRequest,
    requestRef,
    review,
  });
  const requestForm = canRequest ? (
    <RequestForm
      requestRef={requestRef}
      request={panel.request}
      replacing={review !== undefined}
      pending={pending}
      onChange={panel.setRequest}
      onSend={panel.send}
    />
  ) : null;
  const close = () => {
    if (!pending) onClose();
  };
  useEscapeFromPanel(panelRef, active, close);
  return (
    <aside
      ref={panelRef}
      tabIndex={-1}
      hidden={!active}
      inert={!active}
      aria-labelledby={titleId}
      data-slot="assistant-panel"
      {...{ [CANVAS_COVER_ATTRIBUTE]: '' }}
      className="lens pointer-events-auto absolute inset-x-0 top-0 bottom-16 z-50 flex flex-col overflow-hidden rounded-xl [&[hidden]]:hidden md:left-auto md:w-[min(26rem,100%)] lg:bottom-0"
    >
      <AssistantHeader
        titleId={titleId}
        pending={pending}
        onClose={close}
        onShowStep={onShowStep}
      />
      <div
        ref={scrollRef}
        className="relative grid min-h-0 flex-1 content-start gap-6 overflow-y-auto overscroll-contain px-4.5 pt-2 pb-4.5"
      >
        {review === undefined ? (
          <ProposalDisclosure destination={destination} />
        ) : null}
        {panel.asked === undefined ? null : (
          <AskedRequest
            asked={panel.asked}
            pending={pending}
            onEdit={
              stale
                ? undefined
                : () => {
                    panel.edit();
                    requestRef.current?.focus();
                  }
            }
          />
        )}
        {review === undefined ? null : (
          <section
            ref={reviewRef}
            tabIndex={-1}
            aria-label="Proposal"
            className="grid gap-4 focus:outline-none"
          >
            <DraftProposalReview
              result={review}
              graph={graph}
              onFix={(target) => {
                onClose();
                onFix(target);
              }}
            />
          </section>
        )}
        {review === undefined ? null : (
          <ProposalDisclosure destination={destination} collapsed />
        )}
        <ProposalFeedback
          activity={panel.activity}
          error={panel.error}
          stale={panel.stale}
          outcome={panel.outcome}
        />
        {panel.recheck ? (
          <Button
            type="button"
            variant="outline"
            className="justify-self-start"
            disabled={pending}
            onClick={panel.checkAssistant}
          >
            {stale ? 'Regenerate' : 'Check again'}
          </Button>
        ) : null}
        {review === undefined ? null : requestForm}
      </div>
      {reviewed === undefined ? null : (
        <div className="border-t border-border px-4.5 py-3">
          <ProposalActions
            pending={pending}
            onDiscard={panel.discard}
            onApply={() => {
              panel.apply(reviewed);
            }}
          />
        </div>
      )}
      {review === undefined ? requestForm : null}
    </aside>
  );
}

function ProposalDisclosure({
  destination,
  collapsed = false,
}: Readonly<{
  destination: ReturnType<typeof useAssistantPanel>['destination'];
  collapsed?: boolean;
}>) {
  if (destination?.kind !== 'ready') return null;
  const detail = (
    <AssistantDisclosure destination={destination} inDialog={false}>
      The request includes your description, draft structure, step settings and
      input mappings, and relevant catalog definitions. Protected settings and
      connections are masked.
    </AssistantDisclosure>
  );
  return collapsed ? (
    <Disclosure summary="What the assistant receives">{detail}</Disclosure>
  ) : (
    detail
  );
}

function AskedRequest({
  asked,
  pending,
  onEdit,
}: Readonly<{
  asked: string;
  pending: boolean;
  onEdit: (() => void) | undefined;
}>) {
  return (
    <section aria-label="Your request" className="grid gap-2">
      <div className="flex items-center justify-between gap-3">
        <span className="text-meta font-medium text-muted-foreground">
          Your request
        </span>
        {onEdit === undefined ? null : (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={onEdit}
          >
            Edit
          </Button>
        )}
      </div>
      <p className="wrap-anywhere text-foreground">{asked}</p>
    </section>
  );
}

function ProposalActions({
  pending,
  onDiscard,
  onApply,
}: Readonly<{ pending: boolean; onDiscard: () => void; onApply: () => void }>) {
  return (
    <div className="flex justify-end gap-2">
      <Button
        type="button"
        variant="ghost"
        disabled={pending}
        onClick={onDiscard}
      >
        Discard
      </Button>
      <Button
        type="button"
        variant="primary"
        disabled={pending}
        onClick={onApply}
      >
        Apply to draft
      </Button>
    </div>
  );
}

function RequestForm({
  requestRef,
  request,
  replacing,
  pending,
  onChange,
  onSend,
}: Readonly<{
  requestRef: RefObject<HTMLTextAreaElement | null>;
  request: string;
  /** A proposal is on screen, which the next request replaces. */
  replacing: boolean;
  pending: boolean;
  onChange: (value: string) => void;
  onSend: () => void;
}>) {
  return (
    <form
      className="grid gap-2 border-t border-border px-3.5 pt-3 pb-3.5"
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
    >
      <label className="grid gap-2 text-meta font-medium">
        What should the workflow do?
        <Textarea
          ref={requestRef}
          className={replacing ? 'min-h-12' : undefined}
          value={request}
          placeholder={
            replacing
              ? 'New request · replaces this proposal'
              : 'Describe a change to this workflow'
          }
          onChange={(event) => {
            onChange(event.target.value);
          }}
          onKeyDown={(event) => {
            if (
              event.key !== 'Enter' ||
              event.shiftKey ||
              event.nativeEvent.isComposing
            )
              return;
            event.preventDefault();
            onSend();
          }}
          maxLength={DRAFT_PROPOSAL_MAX_REQUEST_CHARACTERS}
          disabled={pending}
        />
      </label>
      <div className="flex items-center justify-between gap-3">
        <p className="text-meta text-muted-foreground">
          Each request starts fresh from the current draft; the assistant
          doesn&apos;t keep a conversation.
        </p>
        <Button
          type="submit"
          size="sm"
          disabled={pending || request.trim() === ''}
        >
          Send to model
        </Button>
      </div>
    </form>
  );
}

function ProposalFeedback({
  activity,
  error,
  stale,
  outcome,
}: Readonly<{
  activity: string | undefined;
  error: Error | null;
  stale: boolean;
  outcome: string | undefined;
}>) {
  const { scope } = useEditorSession();
  return (
    <>
      {outcome === 'not_configured' ? (
        <p role="status" className="text-sm text-muted-foreground">
          <AssistantNotConfigured workspace={scope.workspace} />
        </p>
      ) : null}
      {activity === undefined ? null : (
        <p role="status" className="text-sm text-muted-foreground">
          {activity}
        </p>
      )}
      {error === null ? null : (
        <p role="alert" className="text-sm text-destructive">
          {stale
            ? 'The draft changed. Regenerate the proposal against the latest revision.'
            : describeCommandError(error, 'the draft proposal')}
        </p>
      )}
      {outcome !== undefined && Object.hasOwn(outcomeCopy, outcome) ? (
        <p role="status" className="text-sm text-muted-foreground">
          {outcomeCopy[outcome as keyof typeof outcomeCopy]}
        </p>
      ) : null}
    </>
  );
}
