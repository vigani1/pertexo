import { FILE_PAGE_LIMITS, formatByteSize } from '@pertexo/node-sdk';
import { useState, type ReactNode } from 'react';
import { UploadIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetFooter,
  SheetContent,
  SheetBody,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from '@/components/ui/sheet';
import { LabelledField } from '@/components/ui/field';
import { FileDrop } from '@/components/ui/file-drop';
import { Notice } from '@/components/patterns/notices/inline-notice';
import {
  StatusMark,
  type StatusTone,
} from '@/components/patterns/status/status-mark';
import type { WorkspaceApiScope } from '@/lib/api/workspace-scope';
import {
  useUpload,
  useUploadedFileUse,
} from '../data/artifact-upload.mutations';
import type { FileReference, UploadPhase } from '../model/artifact-upload';
import { DATA_RETENTION_DAYS } from '@pertexo/workflow-model';
import { formatCount } from '@/lib/format/count';

export type FileUploadScope = WorkspaceApiScope;
type Props = Readonly<{
  scope: FileUploadScope;
  /** A target change cancels this session while keeping its opener mounted. */
  targetKey: string;
  disabled?: boolean;
  label?: string;
  useLabel?: string;
  description: string;
  children?: (state: Readonly<{ disabled: boolean }>) => ReactNode;
  /** A returned reason leaves the finalized reference available for correction. */
  onUse: (
    reference: FileReference,
    signal: AbortSignal,
  ) => string | undefined | Promise<string | undefined>;
}>;

export function UploadFile(props: Props) {
  return (
    <ScopedUpload
      key={`${props.scope.userId}:${props.scope.workspaceId}`}
      {...props}
    />
  );
}

function ScopedUpload(props: Props) {
  const [openedFor, setOpenedFor] = useState<string>();
  const open = openedFor === props.targetKey && !(props.disabled ?? false);
  if (openedFor !== undefined && !open) setOpenedFor(undefined);
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        setOpenedFor(next ? props.targetKey : undefined);
      }}
    >
      <SheetTrigger
        disabled={props.disabled}
        render={<Button type="button" variant="outline" size="sm" />}
      >
        <UploadIcon data-icon="inline-start" />
        {props.label ?? 'Upload file'}
      </SheetTrigger>
      <SheetContent closeLabel="Dismiss drawer">
        {open ? (
          <UploadSession
            {...props}
            onClose={() => {
              setOpenedFor(undefined);
            }}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

const phases: Readonly<
  Record<
    Exclude<UploadPhase, 'empty'>,
    Readonly<{ label: string; tone: StatusTone }>
  >
> = {
  hashing: { label: 'Checking file…', tone: 'live' },
  reserving: { label: 'Preparing upload…', tone: 'live' },
  uploading: { label: 'Sending file…', tone: 'live' },
  finalizing: { label: 'Verifying stored bytes…', tone: 'live' },
  available: { label: 'File ready', tone: 'success' },
  uncertain: { label: 'Needs attention', tone: 'attention' },
};

function UploadSession({
  scope,
  description,
  children,
  onUse,
  useLabel = 'Use file',
  onClose,
}: Pick<Props, 'scope' | 'description' | 'children' | 'onUse' | 'useLabel'> &
  Readonly<{ onClose: () => void }>) {
  const attachment = useUploadedFileUse(onUse);
  const upload = useUpload(scope.apiClient, scope.workspaceId);
  const [attachmentError, setAttachmentError] = useState<string>();
  const phase =
    upload.state.phase === 'empty' ? undefined : phases[upload.state.phase];
  function close() {
    attachment.abort();
    upload.cancel();
    onClose();
  }
  return (
    <>
      <SheetHeader>
        <SheetTitle>Upload a file</SheetTitle>
        <SheetDescription>{description}</SheetDescription>
      </SheetHeader>
      <SheetBody className="flex flex-col gap-5">
        <LabelledField
          id="upload-file"
          label="File"
          description={`Up to ${formatByteSize(FILE_PAGE_LIMITS.fileBytes)} (or the server’s lower storage limit). Files are not virus-checked.`}
        >
          {(control) => (
            <FileDrop
              {...control}
              disabled={upload.pending || attachment.pending}
              onChoose={(file) => {
                setAttachmentError(undefined);
                void upload.select(file);
              }}
            />
          )}
        </LabelledField>
        <div
          className={
            phase === undefined
              ? 'sr-only'
              : 'flex min-w-0 flex-col gap-2 rounded-lg border border-surface-ink/8 bg-recess-ink/18 p-3'
          }
          role="status"
          aria-live="polite"
          aria-atomic="true"
        >
          {phase === undefined ? null : (
            <StatusMark tone={phase.tone}>{phase.label}</StatusMark>
          )}
        </div>
        {upload.state.error === undefined ? null : (
          <Notice tone="warning">{upload.state.error}</Notice>
        )}
        {children?.({ disabled: attachment.pending })}
        {attachmentError === undefined ? null : (
          <Notice tone="destructive">{attachmentError}</Notice>
        )}
        <p className="text-xs leading-relaxed text-subtle-foreground">
          Only a verified file reference is inserted. Saved drafts, versions,
          input cases and runs keep their files. Unused finalized files expire
          after {formatCount(DATA_RETENTION_DAYS.unusedUploads, 'day')}.
        </p>
      </SheetBody>
      <SheetFooter>
        <Button type="button" variant="ghost" onClick={close}>
          {upload.pending ? 'Cancel upload' : 'Cancel'}
        </Button>
        {upload.state.phase === 'uncertain' && upload.canRetry ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              void upload.retry();
            }}
          >
            Check and retry same file
          </Button>
        ) : null}
        <Button
          type="button"
          variant="primary"
          disabled={
            upload.state.reference === undefined ||
            upload.pending ||
            attachment.pending
          }
          onClick={() => {
            if (upload.state.reference === undefined) return;
            const reference = upload.state.reference;
            void attachment.run(reference).then((outcome) => {
              if (outcome.kind === 'done') {
                setAttachmentError(outcome.value);
                if (outcome.value === undefined) close();
              } else if (outcome.kind === 'failed')
                setAttachmentError(
                  'The workflow input could not be checked. Try again; the file is already uploaded.',
                );
            });
          }}
        >
          {useLabel}
        </Button>
      </SheetFooter>
    </>
  );
}
