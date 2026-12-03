import { useId } from 'react';
import { LabelledField } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { SheetBody, SheetFooter } from '@/components/ui/sheet';
import { cn } from '@/lib/class-names';
import type { RenameFormProps } from './inline-rename.types';
import { useRenameDraft } from './use-draft';
import { RenameOutcome, SaveActions } from './outcome';
/**
 * The drawer rename form: the field, then Save and Cancel. Save sends the revision
 * the edit started from; if someone renamed it meanwhile, people choose
 * between their name and the newer one ("Use theirs / Keep mine"). A
 * confirmed rename, Cancel and Escape all call `onClose`.
 */
export function RenameForm({
  value,
  field,
  command,
  onClose,
  className,
  ...rest
}: RenameFormProps &
  Readonly<{
    onClose: () => void;
  }>) {
  const { name } = value;
  const { subject, label } = field;
  const id = useId();
  const rename = useRenameDraft({
    ...value,
    validate: field.validate,
    command,
    onClose,
    ...rest,
  });
  return (
    <form
      noValidate
      className={cn('flex min-h-0 min-w-0 flex-1 flex-col', className)}
      onSubmit={(event) => {
        event.preventDefault();
        rename.submit();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !rename.locked) rename.close();
      }}
    >
      <SheetBody className="flex flex-col gap-3">
        <LabelledField
          id={`${id}-name`}
          label={label}
          error={rename.validation.error('name')}
        >
          {(control) => (
            <Input
              {...control}
              ref={rename.validation.register('name')}
              autoComplete="off"
              maxLength={128}
              value={rename.draft}
              disabled={rename.locked}
              onChange={(event) => {
                rename.change(event.currentTarget.value);
              }}
            />
          )}
        </LabelledField>
        <RenameOutcome
          name={name}
          subject={subject}
          command={command}
          rename={rename}
        />
      </SheetBody>
      {rename.conflict ? null : (
        <SheetFooter>
          <SaveActions
            accepted={rename.accepted}
            pending={command.pending}
            refreshPending={command.refreshPending ?? false}
            onCancel={rename.close}
          />
        </SheetFooter>
      )}
    </form>
  );
}
