import type { AccessibleWorkspace } from '@pertexo/contracts';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { ProgressButton } from '@/components/ui/progress-button';
import type { ApiClient } from '@/lib/api/client';
import { WorkflowImportLeaveGuard } from './workflow-import-leave-guard';
import { WorkflowImportReview } from './workflow-import-review';
import {
  WorkflowImportActions,
  WorkflowImportFeedback,
} from './import-actions';
import { WorkflowImportSourceFields } from './source-fields';
import { useImportDraft } from '../../forms/workflow-import';
import { PortabilityAccessDeniedDialog } from './access-denied-dialog';

type WorkflowImportDialogProps = Readonly<{
  draft?: ReturnType<typeof useImportDraft>;
  onClose: () => void;
  onCreated: (workflowId: string) => void;
  open?: boolean;
  onReopen?: () => void;
  /**
   * The ready-made example to start from. Without one the dialog imports a
   * file; with one it sets up that example, and the others stay a click away.
   */
  example?: string | undefined;
  initialName?: string | undefined;
  scope: Readonly<{
    apiClient: ApiClient;
    userId: string;
    workspace: AccessibleWorkspace;
  }>;
}>;

export function WorkflowImportDialog(props: WorkflowImportDialogProps) {
  if (
    props.scope.workspace.status !== 'active' ||
    !props.scope.workspace.capabilities.includes('workflow:create')
  )
    return (
      <PortabilityAccessDeniedDialog
        operation="import"
        open={props.open ?? true}
        onClose={props.onClose}
      />
    );
  return props.draft === undefined ? (
    <OwnedImportDialog
      key={JSON.stringify([
        props.scope.userId,
        props.scope.workspace.id,
        props.example,
        props.initialName,
      ])}
      {...props}
    />
  ) : (
    <WorkflowImportSession {...props} draft={props.draft} />
  );
}

function OwnedImportDialog(props: WorkflowImportDialogProps) {
  const { apiClient, userId, workspace } = props.scope;
  const draft = useImportDraft(apiClient, userId, workspace, {
    initialName: props.initialName,
    initialExample: props.example,
    examplesVisible: (props.open ?? true) && props.example !== undefined,
  });
  return <WorkflowImportSession {...props} draft={draft} />;
}

function WorkflowImportSession({
  onClose,
  onCreated,
  open = true,
  onReopen,
  example,
  draft,
  scope,
}: WorkflowImportDialogProps &
  Readonly<{ draft: ReturnType<typeof useImportDraft> }>) {
  const { apiClient, userId, workspace } = scope;

  return (
    <>
      <WorkflowImportLeaveGuard
        workspaceId={workspace.id}
        unresolved={draft.unresolved}
        onReopen={() => onReopen?.()}
      />
      <Sheet
        open={open}
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <SheetContent closeLabel="Dismiss drawer">
          <SheetHeader>
            <SheetTitle>
              {example === undefined
                ? 'Import workflow'
                : 'Start from an example'}
            </SheetTitle>
            <SheetDescription>
              {importDescription({
                denied: draft.denied,
                fromExample: example !== undefined,
                workspaceName: workspace.name,
              })}
            </SheetDescription>
          </SheetHeader>
          <SheetBody className="flex flex-col gap-5">
            {draft.denied ? null : (
              <div className="flex flex-col gap-5">
                <WorkflowImportSourceFields
                  locked={draft.locked}
                  validation={draft.validation}
                  fields={{
                    setupValues: draft.setupValues,
                    name: draft.name,
                    onNameChange: draft.changeName,
                    onSetupChange: draft.changeSetup,
                  }}
                  source={{
                    template: draft.template,
                    manifest: draft.manifest,
                    optionalSlots: draft.optionalSlots,
                    fileGeneration: draft.fileGeneration,
                    reading: draft.reading,
                    catalog: example === undefined ? undefined : draft.catalog,
                    onChooseTemplate: draft.chooseTemplate,
                    onChooseFile: (file) => void draft.chooseFile(file),
                  }}
                />
                {draft.locked ? null : (
                  <div className="self-start">
                    <ProgressButton
                      variant="outline"
                      pending={draft.previewing}
                      pendingLabel="Checking…"
                      disabled={!draft.complete || draft.reading}
                      onClick={() => void draft.checkPreview()}
                    >
                      {draft.commandState.kind === 'editable' &&
                      draft.commandState.failure?.recovery === 'preview'
                        ? 'Preview again'
                        : 'Preview import'}
                    </ProgressButton>
                  </div>
                )}
                <WorkflowImportReview
                  manifest={draft.manifest}
                  preview={draft.preview}
                  bindings={draft.bindings}
                  optionalSlots={draft.optionalSlots}
                  disabled={draft.locked}
                  onBindingsChange={draft.changeBindings}
                  scope={{
                    apiClient,
                    userId,
                    workspace,
                  }}
                />
                {draft.manifest === undefined ? null : (
                  <Notice tone="warning">
                    Imported steps can call services and send messages once you
                    publish and run them. Check each step’s setup in Build
                    before publishing; this check doesn’t run anything.
                  </Notice>
                )}
              </div>
            )}
            <WorkflowImportFeedback
              state={draft.commandState}
              error={draft.error}
              denied={draft.denied}
              onStartNewAttempt={draft.startNewImportAttempt}
            />
          </SheetBody>
          <WorkflowImportActions
            commandState={draft.commandState}
            onStartAnotherImport={draft.startAnother}
            onOpenWorkflow={onCreated}
            onSubmitImport={draft.submitImport}
            onRetryImport={draft.retryImport}
            access={{
              accessDenied: draft.denied,
              canImport: draft.canImport,
            }}
          />
        </SheetContent>
      </Sheet>
    </>
  );
}

function importDescription(
  input: Readonly<{
    denied: boolean;
    fromExample: boolean;
    workspaceName: string;
  }>,
) {
  if (input.denied)
    return 'Access changed. The file, preview and retained command have been cleared.';
  if (input.fromExample)
    return `Set up a ready-made workflow in “${input.workspaceName}” as an unpublished draft. Nothing runs until you publish it.`;
  return `Bring a workflow into “${input.workspaceName}” as an unpublished draft. Nothing runs until you publish it.`;
}
