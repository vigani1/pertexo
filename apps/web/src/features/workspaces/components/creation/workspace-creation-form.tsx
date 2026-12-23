import {
  RESOURCE_NAME_MAX_LENGTH,
  WORKSPACE_TEXT_LIMITS,
} from '@pertexo/workflow-model';
import { formatCount } from '@/lib/format/count';
import { workspaceCreateRequestSchema } from '@pertexo/contracts';
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type SyntheticEvent,
} from 'react';
import { ProgressButton } from '@/components/ui/progress-button';
import { Button } from '@/components/ui/button';
import { FieldGroup, LabelledField } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { useFieldValidation } from '@/components/ui/use-field-validation';
import type { WorkspaceCreationCommand } from '../../data/mutations/use-workspace-creation';
type Field = 'name' | 'slug';
const FIELD_MESSAGES: Record<Field, string> = {
  name: `Give the workspace a name of up to ${formatCount(RESOURCE_NAME_MAX_LENGTH, 'character')}.`,
  slug: `Use lowercase letters, numbers and single hyphens, up to ${formatCount(WORKSPACE_TEXT_LIMITS.slugCharacters, 'character')}.`,
};
function suggestWorkspaceSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, '-')
    .replaceAll(/^-+|-+$/gu, '')
    .slice(0, 64)
    .replace(/-+$/u, '');
}
function fieldProblem(field: Field, value: string): string | undefined {
  return workspaceCreateRequestSchema.shape[field].safeParse(value).success
    ? undefined
    : FIELD_MESSAGES[field];
}
function submitLabel(command: WorkspaceCreationCommand): string {
  if (command.pending) return 'Creating…';
  if (command.refreshPending) return 'Opening…';
  return command.created ? 'Open workspace' : 'Create workspace';
}
function HandlePreview({
  slug,
  disabled,
  onEdit,
}: Readonly<{
  slug: string;
  disabled: boolean;
  onEdit: () => void;
}>) {
  return (
    <p className="flex min-w-0 flex-wrap items-center gap-x-2 text-label text-muted-foreground">
      Handle
      {slug === '' ? (
        <span>follows the name.</span>
      ) : (
        <code className="max-w-full truncate rounded-sm bg-select px-1.5 py-0.5 text-foreground">
          {slug}
        </code>
      )}
      <Button
        type="button"
        variant="link"
        size="sm"
        className="h-auto px-0"
        aria-label="Edit handle"
        disabled={disabled}
        onClick={onEdit}
      >
        Edit
      </Button>
    </p>
  );
}
/** Uncertain requests can be checked again or dropped; nothing else. */
function CreationActions({
  command,
  onCancel,
}: Readonly<{
  command: WorkspaceCreationCommand;
  onCancel: (() => void) | undefined;
}>) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {onCancel !== undefined && !command.created ? (
        <Button
          type="button"
          variant="ghost"
          disabled={command.pending}
          onClick={onCancel}
        >
          Cancel
        </Button>
      ) : null}
      <ProgressButton
        type="submit"
        variant="primary"
        pending={command.pending || command.refreshPending}
        pendingLabel={submitLabel(command)}
      >
        {submitLabel(command)}
      </ProgressButton>
    </div>
  );
}
/** The handle follows the workspace name until edited. */
export function WorkspaceCreationForm({
  idPrefix,
  command,
  onCancel,
}: Readonly<{
  idPrefix: string;
  command: WorkspaceCreationCommand;
  onCancel?: (() => void) | undefined;
}>) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  // Read only when the name or the form changes; it draws nothing itself.
  const slugEdited = useRef(false);
  const [editingSlug, setEditingSlug] = useState(false);
  const validation = useFieldValidation<Field>();
  const slugRef = useRef<HTMLInputElement | null>(null);
  const focusSlugOnMount = useRef(false);
  const locked = command.locked || command.created;
  // A taken handle is the server's answer to this request, shown in place.
  const slugError =
    validation.error('slug') ??
    (command.error?.field === 'slug' ? command.error.message : undefined);
  const slugVisible = editingSlug || slugError !== undefined;
  // The fields are disabled while sending, which drops focus; a failed
  // answer puts it back in the field to fix, or the name to send again.
  const failedField =
    command.error === undefined ? undefined : (command.error.field ?? 'name');
  const focusFailedField = useEffectEvent((field: Field) => {
    if (field === 'slug') slugRef.current?.focus();
    else validation.focus('name');
  });
  useEffect(() => {
    if (failedField !== undefined) focusFailedField(failedField);
  }, [failedField, command.error?.message]);
  function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (command.created) {
      void command.refresh();
      return;
    }
    const nameProblem = fieldProblem('name', name);
    // A handle that follows a missing name isn't a second problem to fix.
    const errors = {
      name: nameProblem,
      slug:
        slugEdited.current || nameProblem === undefined
          ? fieldProblem('slug', slug)
          : undefined,
    };
    if (!validation.submit(errors)) {
      if (errors.name === undefined && slugRef.current === null)
        focusSlugOnMount.current = true;
      if (errors.slug !== undefined) setEditingSlug(true);
      return;
    }
    const parsed = workspaceCreateRequestSchema.parse({ name, slug });
    void command.start({ body: parsed });
  }
  return (
    <form noValidate className="flex flex-col gap-5" onSubmit={submit}>
      <FieldGroup className="gap-4">
        <LabelledField
          id={`${idPrefix}-name`}
          label="Workspace name"
          error={validation.error('name')}
        >
          {(control) => (
            <Input
              {...control}
              ref={validation.register('name')}
              autoComplete="off"
              maxLength={128}
              disabled={locked}
              value={name}
              onChange={(event) => {
                const nextName = event.target.value;
                setName(nextName);
                command.clearError();
                if (!slugEdited.current) {
                  const nextSlug = suggestWorkspaceSlug(nextName);
                  setSlug(nextSlug);
                  validation.change('slug', fieldProblem('slug', nextSlug));
                }
                validation.change('name', fieldProblem('name', nextName));
              }}
            />
          )}
        </LabelledField>
        {slugVisible ? (
          <LabelledField
            id={`${idPrefix}-slug`}
            label="Handle"
            description="It names the workspace in links and references."
            error={slugError}
          >
            {(control) => (
              <Input
                {...control}
                ref={(element) => {
                  validation.register('slug')(element);
                  slugRef.current = element;
                  if (element !== null && focusSlugOnMount.current) {
                    focusSlugOnMount.current = false;
                    element.focus();
                  }
                }}
                autoComplete="off"
                spellCheck={false}
                maxLength={64}
                // Set like its preview, so the handle reads the same.
                typography="mono"
                disabled={locked}
                value={slug}
                onChange={(event) => {
                  setSlug(event.target.value);
                  slugEdited.current = true;
                  // A field shown for the server's refusal stays open once
                  // edited; the refusal clears as soon as they type.
                  setEditingSlug(true);
                  command.clearError();
                  validation.change(
                    'slug',
                    fieldProblem('slug', event.target.value),
                  );
                }}
              />
            )}
          </LabelledField>
        ) : (
          <HandlePreview
            slug={slug}
            disabled={locked}
            onEdit={() => {
              focusSlugOnMount.current = true;
              setEditingSlug(true);
            }}
          />
        )}
      </FieldGroup>
      <CreationFailure command={command} />
      <CreationActions command={command} onCancel={onCancel} />
    </form>
  );
}
function CreationFailure({
  command,
}: Readonly<{
  command: WorkspaceCreationCommand;
}>) {
  const message =
    command.error?.field === undefined ? command.error?.message : undefined;
  if (message === undefined) return null;
  return (
    <Notice role="alert" tone={command.created ? 'warning' : 'destructive'}>
      {message}
    </Notice>
  );
}
