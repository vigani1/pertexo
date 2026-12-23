import { useId, useState } from 'react';
import { ActionDialog } from '@/components/patterns/actions/dialog';
import { SheetClose } from '@/components/ui/sheet';
import { isAdministrativeRole } from '@pertexo/policy';
import { AudienceMoveReview } from './folders/audience-review';
import { Button } from '@/components/ui/button';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { ProgressButton } from '@/components/ui/progress-button';
import { WorkflowOrganizationOutcomes } from './outcomes';
import type { Props } from '../../hooks/organization/use-edit';
import { useOrganizationEdit } from '../../hooks/organization/use-edit';
import { OrganizationFields } from './fields';
import {
  canEditOrganization,
  type OrganizationOperation,
} from '../../model/organization/selection-editing';
import { pluralWord } from '@/lib/format/count';
export function WorkflowOrganizationDialog(props: Props) {
  const editor = useOrganizationEdit(props);
  const { selected, selectionValid, command, reading, locked } = editor;
  const { workspace, onClose } = props;
  const formId = useId();
  const [operation, setOperation] = useState<OrganizationOperation>('move');
  const finished = command.result !== undefined;
  const allowed = canEditOrganization(workspace, editor.current, operation);
  const blocked =
    locked || reading || editor.failedRead || command.error !== undefined;
  return (
    <ActionDialog
      title={`Organize ${pluralWord(
        selected.length,
        'workflow',
        `${String(selected.length)} workflows`,
      )}`}
      description={`Move ${pluralWord(selected.length, 'it', 'them')} to a folder or change ${pluralWord(selected.length, 'its', 'their')} tags.`}
      locked={locked}
      onClose={onClose}
      footer={
        <>
          <SheetClose
            render={<Button type="button" variant="ghost" disabled={locked} />}
          >
            {finished ? 'Done' : 'Cancel'}
          </SheetClose>
          {finished || command.denied || !selectionValid ? null : (
            <ProgressButton
              type="submit"
              form={formId}
              variant="primary"
              pending={editor.preparing || command.pending}
              pendingLabel="Saving…"
              disabled={blocked || !allowed || !organizationReady(editor)}
            >
              {operation === 'move'
                ? pluralWord(selected.length, 'Move workflow', 'Move workflows')
                : 'Save tags'}
            </ProgressButton>
          )}
        </>
      }
    >
      {command.denied ? null : (
        <ul
          aria-label="Selected workflows"
          className="text-sm break-words text-muted-foreground"
        >
          {selected.map(({ workflow }) => (
            <li key={workflow.id}>{workflow.name}</li>
          ))}
        </ul>
      )}
      <OrganizationNotices editor={editor} />
      {editor.audience.review ? (
        <AudienceMoveReview
          key={editor.audience.review.report.items
            .map((item) => item.token)
            .join(':')}
          report={editor.audience.review.report}
          administrator={isAdministrativeRole(workspace.role)}
          pending={command.pending}
          onConfirm={() => {
            void editor.audience.confirm();
          }}
          onCancel={editor.audience.cancel}
        />
      ) : null}
      {organizationReady(editor) ? (
        <OrganizationFields
          key={editor.formEpoch}
          formId={formId}
          operation={operation}
          onOperation={setOperation}
          allowed={allowed}
          workflows={editor.current}
          folders={editor.folders.data?.items ?? []}
          tags={editor.tags.data?.pages.flatMap((page) => page.items) ?? []}
          locked={blocked || finished}
          onConfirm={editor.confirm}
        />
      ) : null}
      <OrganizationEditResult editor={editor} />
      <OrganizationRecoveryActions editor={editor} finished={finished} />
    </ActionDialog>
  );
}

/** What stands in the way of the change, or is still loading. */
function OrganizationNotices({
  editor,
}: Readonly<{ editor: ReturnType<typeof useOrganizationEdit> }>) {
  const { selectionValid, feedback, command, reading, audience } = editor;
  return (
    <>
      {selectionValid ? null : (
        <Notice tone="destructive">
          Select 1–50 different workflows from the list.
        </Notice>
      )}
      {feedback === undefined ? null : (
        <Notice role="alert" tone="destructive">
          {feedback}
        </Notice>
      )}
      {command.denied || !reading ? null : (
        <Notice>Reading current organization…</Notice>
      )}
      {audience.error ? <Notice tone="warning">{audience.error}</Notice> : null}
    </>
  );
}

/** Whether every selected workflow and the choices for it are loaded. */
function organizationReady({
  command,
  selectionValid,
  current,
  selected,
  folders,
  tags,
}: ReturnType<typeof useOrganizationEdit>) {
  return (
    !command.denied &&
    selectionValid &&
    current.length === selected.length &&
    folders.data !== undefined &&
    tags.data !== undefined
  );
}
function OrganizationEditResult({
  editor,
}: Readonly<{
  editor: ReturnType<typeof useOrganizationEdit>;
}>) {
  const { command, selected } = editor;
  if (command.result === undefined) return null;
  if ('items' in command.result)
    return (
      <WorkflowOrganizationOutcomes
        items={command.result.items.filter(
          (item) => item.status !== 'detached',
        )}
        workflows={command.denied ? [] : selected}
      />
    );
  return <Notice tone="success">Saved. The list updates in a moment.</Notice>;
}
function OrganizationRecoveryActions({
  editor,
  finished,
}: Readonly<{
  editor: ReturnType<typeof useOrganizationEdit>;
  finished: boolean;
}>) {
  const { command, tags, preparing, locked, refresh, feedback } = editor;
  // Only after a change or a failure is there anything new to read.
  const refreshable = !command.denied && (finished || feedback !== undefined);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {tags.hasNextPage && !command.denied ? (
        <ProgressButton
          variant="ghost"
          pending={tags.isFetchingNextPage}
          pendingLabel="Loading tags…"
          disabled={locked}
          onClick={() => {
            void tags.fetchNextPage();
          }}
        >
          Load more tags
        </ProgressButton>
      ) : null}

      {!refreshable ? null : (
        <ProgressButton
          variant="outline"
          pending={preparing}
          pendingLabel="Refreshing…"
          disabled={command.pending}
          onClick={() => {
            void refresh();
          }}
        >
          {finished ? 'Make another change' : 'Check again'}
        </ProgressButton>
      )}
    </div>
  );
}
