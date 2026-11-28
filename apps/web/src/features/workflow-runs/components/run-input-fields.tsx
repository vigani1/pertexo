import type { ReactNode } from 'react';
import { DeadlineField } from '@/components/patterns/dates/deadline-field';
import { FieldGroup, LabelledField } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import type { RunInput } from '../hooks/use-run-input';

/** A run's input (JSON) and optional deadline, validated as one form. */
export function RunInputFields({
  idPrefix,
  inputLabel,
  runInput,
  disabled,
  attachments,
  inputReadOnly = false,
}: Readonly<{
  idPrefix: string;
  inputLabel: string;
  runInput: RunInput;
  disabled: boolean;
  attachments?: ReactNode;
  inputReadOnly?: boolean;
}>) {
  const { validation } = runInput;
  return (
    <FieldGroup>
      <LabelledField
        id={`${idPrefix}-input`}
        label={inputLabel}
        description={
          inputReadOnly
            ? 'This captured form response is fixed.'
            : 'Use {} if the workflow doesn’t read any input.'
        }
        error={validation.error('input')}
      >
        {(control) => (
          <Textarea
            {...control}
            ref={validation.register('input')}
            name={`${idPrefix}-input`}
            autoComplete="off"
            spellCheck={false}
            typography="code"
            className="min-h-32"
            disabled={disabled}
            readOnly={inputReadOnly}
            value={runInput.input}
            onChange={(event) => {
              runInput.changeInput(event.currentTarget.value);
            }}
          />
        )}
      </LabelledField>
      {attachments}
      <DeadlineField
        value={runInput.deadline}
        error={validation.error('deadline')}
        disabled={disabled}
        register={validation.register('deadline')}
        onChange={runInput.changeDeadline}
      />
    </FieldGroup>
  );
}
