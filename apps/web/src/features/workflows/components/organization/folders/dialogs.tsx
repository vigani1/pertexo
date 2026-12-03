import { WORKFLOW_FOLDER_LIMITS } from '@pertexo/contracts';
import { formatCount } from '@/lib/format/count';
import { useId, useState, type ReactNode } from 'react';
import {
  workflowFolderNameInputSchema,
  type WorkflowFolder,
} from '@pertexo/contracts';
import { ActionDialog } from '@/components/patterns/actions/dialog';
import {
  ConfirmDialog,
  ConfirmationDetails,
} from '@/components/patterns/actions/confirm-dialog';
import { Button } from '@/components/ui/button';
import { SheetClose } from '@/components/ui/sheet';
import { LabelledField } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { ProgressButton } from '@/components/ui/progress-button';
import { useFieldValidation } from '@/components/ui/use-field-validation';
import type { WorkflowOrganizationCommand } from '../../../data/organization/workflow-organization-command.mutations';
import type { useAudienceMove } from '../../../data/organization/audience-move.mutations';
import { folderMoveDestinations } from '../../../model/organization/folder-navigation';
import { AudienceMoveReview } from './audience-review';
import { WorkflowFolderPicker } from './picker';
type Audience = ReturnType<typeof useAudienceMove>;
function CommandProblem({
  command,
}: Readonly<{
  command: WorkflowOrganizationCommand;
}>) {
  return command.error === undefined ? null : (
    <Notice tone="destructive">{command.error}</Notice>
  );
}
/** Create a folder at the current level, or rename one. */
export function FolderNameDialog({
  workspaceId,
  target,
  command,
  onClose,
  revisionReview,
}: Readonly<{
  workspaceId: string;
  target:
    | Readonly<{
        kind: 'create';
        parent: WorkflowFolder | null;
      }>
    | Readonly<{
        kind: 'rename';
        folder: WorkflowFolder;
      }>;
  command: WorkflowOrganizationCommand;
  onClose: () => void;
  revisionReview?: ReactNode;
}>) {
  const id = useId();
  const fields = useFieldValidation<'name'>();
  const [name, setName] = useState(
    target.kind === 'rename' ? target.folder.name : '',
  );
  const nameError = (value: string) => {
    if (workflowFolderNameInputSchema.safeParse(value).success) {
      return undefined;
    }
    if (value.trim() === '') {
      return 'Enter a folder name.';
    }
    return `Use a shorter name, up to ${formatCount(WORKFLOW_FOLDER_LIMITS.nameBytes, 'character')}, on one line.`;
  };
  const locked = command.pending;
  const submit = () => {
    if (
      locked ||
      command.revisionConflict ||
      !fields.submit({ name: nameError(name) })
    )
      return;
    void command.start(
      target.kind === 'create'
        ? {
            workspaceId,
            kind: 'create-folder',

            body: { name, parentId: target.parent?.id ?? null },
          }
        : {
            workspaceId,
            kind: 'rename-folder',
            folderId: target.folder.id,

            body: { name, expectedFolderRevision: target.folder.revision },
          },
    );
  };
  return (
    <ActionDialog
      surface="drawer"
      title={
        target.kind === 'create' ? 'New folder' : `Rename ${target.folder.name}`
      }
      description={folderPlacementDescription(target)}
      locked={command.pending}
      onClose={onClose}
      footer={
        <>
          <SheetClose
            render={
              <Button
                type="button"
                variant="ghost"
                disabled={command.pending}
              />
            }
          >
            Cancel
          </SheetClose>
          <ProgressButton
            type="submit"
            form={id}
            variant="primary"
            pending={command.pending}
            disabled={command.revisionConflict}
            pendingLabel={target.kind === 'create' ? 'Creating…' : 'Saving…'}
            onClick={undefined}
          >
            {folderSubmitLabel({
              kind: target.kind,
            })}
          </ProgressButton>
        </>
      }
    >
      <form
        id={id}
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <LabelledField
          id={`${id}-name`}
          label="Name"
          error={fields.error('name')}
        >
          {(control) => (
            <Input
              {...control}
              ref={fields.register('name')}
              name="folder-name"
              autoComplete="off"
              value={name}
              disabled={locked}
              onChange={(event) => {
                setName(event.target.value);
                fields.change('name', nameError(event.target.value));
              }}
            />
          )}
        </LabelledField>
      </form>
      {revisionReview}
      <CommandProblem command={command} />
    </ActionDialog>
  );
}
/** Move a folder and everything inside it. A move that loosens access is reviewed first. */
export function FolderMoveDialog({
  workspaceId,
  folder,
  folders,
  command,
  audience,
  onClose,
  revisionReview,
}: Readonly<{
  workspaceId: string;
  folder: WorkflowFolder;
  folders: readonly WorkflowFolder[];
  command: WorkflowOrganizationCommand;
  audience: Audience;
  onClose: () => void;
  revisionReview?: ReactNode;
}>) {
  const [parentId, setParentId] = useState<string | null>(folder.parentId);
  const busy = command.pending || audience.pending;
  const reviewing = audience.review !== undefined;
  return (
    <ActionDialog
      surface="drawer"
      title={`Move ${folder.name}`}
      description="Everything inside moves with it."
      locked={busy}
      onClose={() => {
        audience.cancel();
        onClose();
      }}
      footer={
        reviewing ? null : (
          <>
            <SheetClose
              render={<Button type="button" variant="ghost" disabled={busy} />}
            >
              Cancel
            </SheetClose>
            <ProgressButton
              type="button"
              variant="primary"
              pending={busy}
              pendingLabel="Moving…"
              disabled={
                command.revisionConflict || parentId === folder.parentId
              }
              onClick={() => {
                void audience.begin({
                  workspaceId,
                  kind: 'move-folder',
                  folderId: folder.id,

                  body: { parentId, expectedFolderRevision: folder.revision },
                });
              }}
            >
              {'Move folder'}
            </ProgressButton>
          </>
        )
      }
    >
      {reviewing && audience.review !== undefined ? (
        <AudienceMoveReview
          key={audience.review.report.items.map((item) => item.token).join(':')}
          report={audience.review.report}
          administrator
          pending={command.pending}
          onConfirm={() => {
            void audience.confirm();
          }}
          onCancel={audience.cancel}
        />
      ) : (
        <WorkflowFolderPicker
          folders={folderMoveDestinations(folders, folder)}
          value={parentId}
          onChange={setParentId}
          disabled={busy}
          label="Move to"
          rootLabel="Top level"
        />
      )}
      {audience.error === undefined ? null : (
        <Notice tone="warning">{audience.error}</Notice>
      )}
      {revisionReview}
      <CommandProblem command={command} />
    </ActionDialog>
  );
}
export function FolderDeleteDialog({
  workspaceId,
  folder,
  command,
  onClose,
  revisionReview,
}: Readonly<{
  workspaceId: string;
  folder: WorkflowFolder;
  command: WorkflowOrganizationCommand;
  onClose: () => void;
  revisionReview?: ReactNode;
}>) {
  const changeConfirmationOpen = (open: boolean) => {
    if (!open) onClose();
  };
  return (
    <ConfirmDialog
      state={{
        open: true,
        onOpenChange: changeConfirmationOpen,
        locked: command.pending,
      }}
      title={`Delete ${folder.name}?`}
      description="Only an empty folder can be deleted. Move its workflows, including archived ones, and its folders out first."
      onSubmit={() =>
        command.start({
          workspaceId,
          kind: 'delete-folder',
          folderId: folder.id,

          body: { expectedFolderRevision: folder.revision },
        })
      }
      submitDisabled={command.pending || command.revisionConflict}
      actions={{
        cancel: {
          kind: 'close',
          label: 'Cancel',
          variant: 'ghost',
          disabled: command.pending,
        },
        confirm: {
          label: 'Delete folder',
          type: 'submit',
          variant: 'destructive',
          pending: command.pending,
          pendingLabel: 'Deleting…',
        },
      }}
    >
      {revisionReview}
      <ConfirmationDetails error={command.error} tone="destructive" />
    </ConfirmDialog>
  );
}
function folderPlacementDescription(
  target:
    | Readonly<{
        kind: 'create';
        parent: WorkflowFolder | null;
      }>
    | Readonly<{
        kind: 'rename';
        folder: WorkflowFolder;
      }>,
) {
  if (target.kind === 'rename') return 'Workflows inside keep their place.';
  if (target.parent === null) return 'It appears at the top of your workflows.';
  return `It appears inside ${target.parent.name}, with the same access.`;
}
function folderSubmitLabel(
  input: Readonly<{
    kind: 'create' | 'rename';
  }>,
) {
  return input.kind === 'create' ? 'Create folder' : 'Save name';
}
