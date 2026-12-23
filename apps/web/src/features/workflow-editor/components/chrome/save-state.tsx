import { Notice } from '@/components/patterns/notices/inline-notice';
import type { ReactNode } from 'react';
import type { WorkflowDraftAttributionResponse } from '@pertexo/contracts';
import { memberAttributionLabel } from '@/lib/format/member-attribution';
import { formatShortTime } from '@/lib/format/time';
import { useOnlineStatus } from '@/lib/hooks/use-online-status';
import { cn } from '@/lib/class-names';
import type { EditorState } from '../../model/state/workflow-editor.store';
import { useEditorStore } from '../../model/state/context';

/**
 * The save state as a sentence under the workflow name: Saved 14:31,
 * Saving…, Unsaved, Couldn't save · Retry, Changed elsewhere · Review, and
 * Offline · changes kept while unsaved work waits for the connection.
 * It takes the rest of the row, so neither the sentence nor the count of
 * unpublished changes after it (`children`) can move the header; the count
 * gives its room to a recovery action. The phone row is compact and recovery
 * buttons size their own touch targets.
 */
export function SaveState({
  onRetry,
  onReview,
  attribution,
  children,
}: Readonly<{
  onRetry: () => void;
  onReview: () => void;
  attribution?: WorkflowDraftAttributionResponse | undefined;
  children?: ReactNode;
}>) {
  const save = useEditorStore((state) => state.save);
  const savedAt = useEditorStore((state) => state.savedAt);
  const revision = useEditorStore((state) => state.revision);
  const author =
    attribution?.revision === revision
      ? memberAttributionLabel(attribution.updatedBy)
      : undefined;
  const scratch = useEditorStore((state) => state.inspectorScratch);
  const online = useOnlineStatus();
  const settled =
    save.status === 'clean' ||
    (online && ['dirty', 'saving'].includes(save.status));
  return (
    <span
      role="status"
      aria-live="polite"
      className="inline-flex h-5 min-w-0 flex-1 items-center gap-x-2 max-sm:gap-x-1 whitespace-nowrap max-sm:h-7 sm:pointer-coarse:h-10"
    >
      <span aria-hidden="true" className="-mr-1 max-sm:hidden">
        ·
      </span>
      <Sentence
        status={scratch && save.status === 'clean' ? 'dirty' : save.status}
        online={online}
        savedAt={savedAt}
        author={author}
        error={'error' in save ? save.error : null}
        recovery={'recovery' in save ? save.recovery : undefined}
        onRetry={onRetry}
        onReview={onReview}
      />
      {settled ? children : null}
    </span>
  );
}

// One editor session renders the status and its banner together.
const SAVE_FAILURE_REASON_ID = 'editor-save-failure-reason';

export function SaveFailureNotice() {
  const save = useEditorStore((state) => state.save);
  if (save.status !== 'failed' && save.status !== 'uncertain') return null;
  const recovery = save.recovery ?? 'retry';
  return (
    <Notice
      id={SAVE_FAILURE_REASON_ID}
      role="alert"
      tone={save.status === 'uncertain' ? 'warning' : 'destructive'}
      className="[overflow-wrap:anywhere]"
    >
      <span>{save.error}</span>
      {recovery === 'retry' ? null : (
        <span className="block text-sm">{saveRecoveryAdvice(recovery)}</span>
      )}
    </Notice>
  );
}

function Sentence({
  status,
  online,
  savedAt,
  author,
  error,
  onRetry,
  onReview,
  recovery,
}: Readonly<{
  recovery?: 'retry' | 'access' | 'edit' | 'wait' | undefined;
  status: EditorState['save']['status'];
  online: boolean;
  savedAt: string | null;
  author: string | undefined;
  error: string | null;
  onRetry: () => void;
  onReview: () => void;
}>) {
  // Retry can't help without a connection; saving resumes on reconnect.
  if (!online && status !== 'clean' && status !== 'conflict')
    return (
      <span
        className="text-warning"
        title="Your changes save when the connection returns."
      >
        Offline · changes kept
      </span>
    );
  switch (status) {
    case 'clean':
      return savedAt === null ? (
        <span>Saved</span>
      ) : (
        <span
          className="shrink-0"
          title={author === undefined ? undefined : `Saved by ${author}`}
        >
          Saved{' '}
          <time className="max-sm:sr-only" dateTime={savedAt}>
            {formatShortTime(savedAt)}
          </time>
          {author === undefined ? null : (
            <span className="sr-only"> by {author}</span>
          )}
        </span>
      );
    case 'saving':
      return <span>Saving…</span>;
    case 'conflict':
      return (
        <InlineAction
          tone="warning"
          label="Changed elsewhere"
          action="Review"
          onClick={onReview}
        />
      );
    case 'failed':
    case 'uncertain':
      return (
        <SaveFailure
          status={status}
          recovery={recovery}
          error={error}
          onRetry={onRetry}
        />
      );
    case 'dirty':
      return <span>Unsaved</span>;
  }
}

function InlineAction({
  tone,
  label,
  action,
  title,
  onClick,
}: Readonly<{
  tone: 'warning' | 'destructive';
  label: string;
  action: string;
  title?: string | undefined;
  onClick: () => void;
}>) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex min-w-0 items-center gap-1',
        tone === 'warning' ? 'text-warning' : 'text-destructive',
      )}
    >
      <span className="min-w-0 max-[380px]:sr-only">{label} ·</span>
      <button
        type="button"
        className="inline-flex shrink-0 items-center underline decoration-current/40 underline-offset-2 outline-none hover:decoration-current focus-ring pointer-coarse:min-h-10 pointer-coarse:min-w-10"
        onClick={onClick}
        aria-describedby={
          title === undefined ? undefined : SAVE_FAILURE_REASON_ID
        }
      >
        {action}
      </button>
    </span>
  );
}

function saveRecoveryAdvice(recovery: 'access' | 'edit' | 'wait'): string {
  if (recovery === 'access')
    return 'Ask a workspace owner to restore editing access. Your changes are kept here.';
  if (recovery === 'edit')
    return 'Correct the step setup to save your draft. Your changes are kept here.';
  return 'Saving resumes automatically after the wait.';
}

function SaveFailure({
  status,
  recovery,
  error,
  onRetry,
}: Readonly<{
  status: 'failed' | 'uncertain';
  recovery?: 'retry' | 'access' | 'edit' | 'wait' | undefined;
  error: string | null;
  onRetry: () => void;
}>) {
  if (recovery !== undefined && recovery !== 'retry')
    return (
      <span className="text-destructive" title={error ?? undefined}>
        Couldn’t save
      </span>
    );
  return (
    <InlineAction
      tone={status === 'failed' ? 'destructive' : 'warning'}
      label={status === 'failed' ? 'Couldn’t save' : 'Save unconfirmed'}
      action="Retry"
      title={error ?? undefined}
      onClick={onRetry}
    />
  );
}
