import type { ReactNode } from 'react';
import type { WorkflowTag } from '@pertexo/contracts';
import { Button } from '@/components/ui/button';
import { LabelledField } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ProgressButton } from '@/components/ui/progress-button';
import type { useFieldValidation } from '@/components/ui/use-field-validation';
import type { useWorkflowOrganizationCommand } from '../../../data/organization/workflow-organization-command.mutations';
import type { WorkflowOrganizationInput } from '../../../model/organization/requests';
const TAG_HINT = 'Lowercase letters, numbers and hyphens, like eu-region.';
export function TagNameActions({
  current,
  disabled,
  command,
  pendingKind,
  onCancel,
}: Readonly<{
  current: WorkflowTag | undefined;
  disabled: boolean;
  command: ReturnType<typeof useWorkflowOrganizationCommand>;
  pendingKind: WorkflowOrganizationInput['kind'] | undefined;
  onCancel: () => void;
}>) {
  return (
    <>
      {current === undefined ? null : (
        <Button
          type="button"
          variant="ghost"
          disabled={disabled}
          onClick={() => {
            onCancel();
          }}
        >
          Cancel
        </Button>
      )}
      <ProgressButton
        type="submit"
        variant="primary"
        disabled={disabled}
        pending={
          command.pending &&
          (pendingKind === 'create-tag' || pendingKind === 'rename-tag')
        }
        pendingLabel="Saving…"
      >
        {current === undefined ? 'Add tag' : 'Save name'}
      </ProgressButton>
    </>
  );
}

/** What else can be done with the chosen tag. */
export function TagManagementActions({
  current,
  disabled,
  onCleanup,
  onDelete,
}: Readonly<{
  current: WorkflowTag;
  disabled: boolean;
  onCleanup: (tag: WorkflowTag) => void;
  onDelete: () => void;
}>) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={() => {
          onCleanup(current);
        }}
      >
        See workflows using it
      </Button>
      <Button
        type="button"
        variant="destructive-ghost"
        disabled={disabled}
        onClick={onDelete}
      >
        Delete tag
      </Button>
    </div>
  );
}

export function TagNameField({
  id,
  current,
  name,
  disabled,
  fields,
  onChange,
  actions,
}: Readonly<{
  id: string;
  current: WorkflowTag | undefined;
  name: string;
  disabled: boolean;
  fields: ReturnType<typeof useFieldValidation<'name'>>;
  onChange: (value: string) => void;
  /** Sits beside the field: it saves this one name. */
  actions: ReactNode;
}>) {
  return (
    <LabelledField
      id={id}
      label={current === undefined ? 'New tag' : `Rename #${current.key}`}
      error={fields.error('name')}
      description={TAG_HINT}
    >
      {(control) => (
        <div className="flex flex-wrap items-center gap-2">
          <Input
            {...control}
            className="min-w-40 flex-1"
            ref={fields.register('name')}
            name="tag-key"
            autoComplete="off"
            spellCheck={false}
            value={name}
            disabled={disabled}
            onChange={(event) => {
              onChange(event.target.value);
            }}
          />
          {actions}
        </div>
      )}
    </LabelledField>
  );
}
