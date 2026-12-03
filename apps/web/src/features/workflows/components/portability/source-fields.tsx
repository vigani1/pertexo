import type { WorkflowPortableManifest } from '@pertexo/workflow-model';
import { FieldGroup, LabelledField } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import type { useFieldValidation } from '@/components/ui/use-field-validation';
import type { ComponentProps } from 'react';
import { workflowNameError } from '../../model/rename';
import type { CuratedTemplate } from '../../model/templates/curated-setup';
import { CuratedTemplateChoice } from '../templates/curated-choice';
import { CuratedSetupFields } from '../templates/setup-fields';
import { WorkflowFileDrop } from './file-drop';

/** Editable source selection; reading, previewing and commands stay in the owner. */
export function WorkflowImportSourceFields({
  locked,
  validation,
  source,
  fields,
}: Readonly<{
  locked: boolean;
  validation: ReturnType<typeof useFieldValidation<string>>;
  source: Readonly<{
    template: CuratedTemplate | undefined;
    manifest: WorkflowPortableManifest | undefined;
    optionalSlots: ReadonlySet<string>;
    fileGeneration: number;
    reading: boolean;
    /** Absent when importing a file. */
    catalog:
      ComponentProps<typeof CuratedTemplateChoice>['catalog'] | undefined;
    onChooseTemplate: (template: CuratedTemplate) => void;
    onChooseFile: (file: File | undefined) => void;
  }>;
  fields: Readonly<{
    setupValues: readonly string[];
    name: string;
    onNameChange: (name: string) => void;
    onSetupChange: (index: number, value: string) => void;
  }>;
}>) {
  const {
    template,
    manifest,
    optionalSlots,
    fileGeneration,
    reading,
    catalog,
    onChooseTemplate,
    onChooseFile,
  } = source;

  const { setupValues, name, onNameChange, onSetupChange } = fields;

  return (
    <>
      {catalog === undefined ? (
        <WorkflowFileDrop
          key={fileGeneration}
          inputRef={validation.register('file')}
          error={validation.error('file')}
          locked={locked}
          reading={reading}
          manifest={manifest}
          optionalSlots={optionalSlots}
          onChoose={onChooseFile}
        />
      ) : (
        <CuratedTemplateChoice
          catalog={catalog}
          disabled={locked}
          selectedId={template?.templateId}
          onChoose={onChooseTemplate}
        />
      )}
      <FieldGroup>
        <LabelledField
          id="portable-workflow-name"
          label="New workflow name"
          error={validation.error('name')}
        >
          {(control) => (
            <Input
              {...control}
              ref={validation.register('name')}
              name="workflow-name"
              value={name}
              maxLength={128}
              disabled={locked}
              autoComplete="off"
              onChange={(event) => {
                onNameChange(event.target.value);
                validation.change(
                  'name',
                  workflowNameError(event.target.value),
                );
              }}
            />
          )}
        </LabelledField>
      </FieldGroup>
      {template === undefined ? null : (
        <CuratedSetupFields
          targets={template.setupTargets}
          values={setupValues}
          locked={locked}
          validation={validation}
          onChange={onSetupChange}
        />
      )}
    </>
  );
}
