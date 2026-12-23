import { UploadIcon } from 'lucide-react';
import { connectionSlotKey, portableSteps } from '../../model/portability';
import {
  WORKFLOW_PORTABILITY_LIMITS,
  type WorkflowPortableManifest,
} from '@pertexo/workflow-model';
import type { Ref } from 'react';
import { FileDrop } from '@/components/ui/file-drop';
import { SkeletonThread } from '@/components/ui/skeleton';
import { formatByteLength } from '@/lib/format/bytes';
import { PatternGlyph } from '../pattern-glyph';
import { formatCount, pluralWord } from '@/lib/format/count';

/**
 * Where a workflow file comes in: a frame to drop it on or choose it from,
 * that becomes the file once it's read, drawn as its own thread.
 */
export function WorkflowFileDrop({
  inputRef,
  error,
  locked,
  reading,
  manifest,
  optionalSlots,
  onChoose,
}: Readonly<{
  inputRef: Ref<HTMLInputElement>;
  error: string | undefined;
  locked: boolean;
  reading: boolean;
  /** The file's workflow once read; a chosen example doesn't count. */
  manifest: WorkflowPortableManifest | undefined;
  optionalSlots: ReadonlySet<string>;
  onChoose: (file: File | undefined) => void;
}>) {
  const steps = manifest === undefined ? 0 : portableSteps(manifest).length;
  // Steps that run without a connection don't count as needing one.
  const slots =
    manifest?.connectionSlots.filter(
      (slot) => !optionalSlots.has(connectionSlotKey(slot.nodeId, slot.slot)),
    ).length ?? 0;
  return (
    <div className="flex flex-col gap-1.5">
      <FileDrop
        ref={inputRef}
        aria-label="Workflow JSON file"
        name="workflow-file"
        accept=".json,application/json"
        disabled={locked}
        aria-invalid={error === undefined ? undefined : true}
        aria-describedby={
          error === undefined ? undefined : 'workflow-file-error'
        }
        onChoose={onChoose}
      >
        {({ file, dragging }) => {
          const selection = { manifest, file };
          return (
            <div className="flex min-w-0 flex-1 flex-col items-start gap-3 sm:flex-row sm:items-center">
              {isReadSelection(selection) ? (
                <span
                  aria-hidden="true"
                  className="grid h-12 w-24 shrink-0 place-items-center rounded-md bg-recess-ink/25"
                >
                  <PatternGlyph graph={selection.manifest.graph} />
                </span>
              ) : (
                <UploadIcon
                  aria-hidden="true"
                  className="size-5 shrink-0 text-action"
                />
              )}
              <div className="flex w-full min-w-0 flex-1 flex-col gap-1 sm:w-auto">
                <FileSummary
                  selection={selection}
                  reading={reading}
                  dragging={dragging}
                  steps={steps}
                  slots={slots}
                />
              </div>
              <span className="text-sm font-semibold text-accent-foreground">
                {file ? 'Choose another' : 'Choose file'}
              </span>
            </div>
          );
        }}
      </FileDrop>
      {error === undefined ? null : (
        <p id="workflow-file-error" className="text-xs text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

type SelectedFile = Readonly<Pick<File, 'name' | 'size'>>;
type FileSelection = Readonly<{
  file: SelectedFile | undefined;
  manifest: WorkflowPortableManifest | undefined;
}>;

function isReadSelection(selection: FileSelection): selection is Readonly<{
  file: SelectedFile;
  manifest: WorkflowPortableManifest;
}> {
  return selection.manifest !== undefined && selection.file !== undefined;
}

function FileSummary({
  selection,
  reading,
  dragging,
  steps,
  slots,
}: Readonly<{
  selection: FileSelection;
  reading: boolean;
  dragging: boolean;
  steps: number;
  slots: number;
}>) {
  if (reading)
    return (
      <>
        <p className="text-sm text-foreground" role="status">
          Reading {selection.file?.name ?? 'the file'}…
        </p>
        <SkeletonThread className="w-40" />
      </>
    );
  if (isReadSelection(selection))
    return (
      <>
        <p className="wrap-anywhere text-sm font-semibold text-foreground">
          {selection.file.name}
        </p>
        <p className="text-xs text-muted-foreground">
          {formatCount(steps, 'step')}
          {slots === 0
            ? ''
            : ` · needs ${pluralWord(slots, 'a connection', `${String(slots)} connections`)}`}
          {' · '}
          <span className="font-mono">
            {formatByteLength(selection.file.size)}
          </span>
        </p>
      </>
    );
  return (
    <>
      <p className="text-sm text-foreground">
        {dragging
          ? 'Release to read it'
          : (selection.file?.name ?? 'Drop a workflow file here')}
      </p>
      <p className="text-xs text-muted-foreground">
        {selection.file
          ? formatByteLength(selection.file.size)
          : `A JSON file exported from Pertexo, up to ${formatByteLength(WORKFLOW_PORTABILITY_LIMITS.bytes)}.`}
      </p>
    </>
  );
}
