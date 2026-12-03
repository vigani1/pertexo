import { RESOURCE_NAME_MAX_LENGTH } from '@pertexo/workflow-model';
import { formatCount } from '@/lib/format/count';
import { useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import {
  API_TOKEN_DEFAULT_LIFETIME_DAYS,
  API_TOKEN_MAX_LIFETIME_DAYS,
  apiTokenCreateRequestSchema,
  type ApiTokenCreateRequest,
  type ApiTokenScope,
} from '@pertexo/contracts';
import { Button } from '@/components/ui/button';
import { SheetBody, SheetFooter } from '@/components/ui/sheet';
import { Checkbox } from '@/components/ui/checkbox';
import { FieldGroup, LabelledField } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ProgressButton } from '@/components/ui/progress-button';
import { SCOPE_COPY } from '../model/token-copy';

export function CreateTokenForm({
  availableScopes,
  pending,
  onCreate,
  onClose,
  feedback,
}: Readonly<{
  availableScopes: readonly ApiTokenScope[];
  pending: boolean;
  feedback: ReactNode;
  onClose: () => void;
  onCreate: (request: ApiTokenCreateRequest) => Promise<void>;
}>) {
  const id = useId();
  const nameInput = useRef<HTMLInputElement>(null);
  const scopeGroup = useRef<HTMLFieldSetElement>(null);
  const expiryInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState('');
  const [days, setDays] = useState(String(API_TOKEN_DEFAULT_LIFETIME_DAYS));
  const [scopes, setScopes] = useState<ApiTokenScope[]>([]);
  const selectedScopes = new Set(scopes);
  const [errors, setErrors] = useState<
    Partial<Record<'name' | 'scopes' | 'expiresInDays', string | undefined>>
  >({});
  return (
    <form
      noValidate
      className="flex min-h-0 flex-1 flex-col"
      onSubmit={(event) => {
        event.preventDefault();
        if (pending) return;
        const parsed = apiTokenCreateRequestSchema.safeParse({
          name,
          scopes,
          expiresInDays: Number(days),
        });
        if (!parsed.success) {
          const next = describeCreationErrors(parsed.error.issues);
          setErrors(next);
          if (next.name !== undefined) nameInput.current?.focus();
          else if (next.scopes !== undefined) scopeGroup.current?.focus();
          else expiryInput.current?.focus();
          return;
        }
        setErrors({});
        void onCreate(parsed.data);
      }}
    >
      <SheetBody className="flex flex-col gap-5">
        {feedback}
        <FieldGroup>
          <LabelledField
            id={`${id}-name`}
            label="Token name"
            error={errors.name}
            description="Where you will use it, for example your build runner."
          >
            {(props) => (
              <Input
                {...props}
                ref={nameInput}
                autoComplete="off"
                maxLength={RESOURCE_NAME_MAX_LENGTH}
                value={name}
                disabled={pending}
                onChange={(event) => {
                  setName(event.target.value);
                  setErrors((previous) => ({ ...previous, name: undefined }));
                }}
              />
            )}
          </LabelledField>
          <ScopePicker
            id={id}
            groupRef={scopeGroup}
            availableScopes={availableScopes}
            selectedScopes={selectedScopes}
            disabled={pending}
            error={errors.scopes}
            onToggle={({ scope, checked }) => {
              setScopes((previous) =>
                checked
                  ? [...previous, scope]
                  : previous.filter((value) => value !== scope),
              );
              setErrors((previous) => ({ ...previous, scopes: undefined }));
            }}
          />
          <LabelledField
            id={`${id}-expiry`}
            label="Expires in (days)"
            error={errors.expiresInDays}
            description={`From 1 to ${String(API_TOKEN_MAX_LIFETIME_DAYS)} days. There is no unlimited expiry.`}
          >
            {(props) => (
              <Input
                {...props}
                ref={expiryInput}
                type="number"
                min={1}
                max={API_TOKEN_MAX_LIFETIME_DAYS}
                step={1}
                value={days}
                disabled={pending}
                onChange={(event) => {
                  setDays(event.target.value);
                  setErrors((previous) => ({
                    ...previous,
                    expiresInDays: undefined,
                  }));
                }}
              />
            )}
          </LabelledField>
        </FieldGroup>
      </SheetBody>
      <SheetFooter>
        <Button
          type="button"
          variant="ghost"
          disabled={pending}
          onClick={onClose}
        >
          Cancel
        </Button>
        <ProgressButton
          type="submit"
          variant="primary"
          pending={pending}
          pendingLabel="Creating token…"
        >
          Create token
        </ProgressButton>
      </SheetFooter>
    </form>
  );
}

function describeCreationErrors(
  issues: readonly Readonly<{ path: readonly PropertyKey[] }>[],
) {
  return {
    ...(issues.some((issue) => issue.path[0] === 'name')
      ? {
          name: `Enter a name, up to ${formatCount(RESOURCE_NAME_MAX_LENGTH, 'character')}, without control characters.`,
        }
      : {}),
    ...(issues.some((issue) => issue.path[0] === 'scopes')
      ? { scopes: 'Choose at least one scope.' }
      : {}),
    ...(issues.some((issue) => issue.path[0] === 'expiresInDays')
      ? {
          expiresInDays: `Choose a whole number from 1 to ${String(API_TOKEN_MAX_LIFETIME_DAYS)}.`,
        }
      : {}),
  };
}

function ScopePicker({
  id,
  groupRef,
  availableScopes,
  selectedScopes,
  disabled,
  error,
  onToggle,
}: Readonly<{
  id: string;
  groupRef: RefObject<HTMLFieldSetElement | null>;
  availableScopes: readonly ApiTokenScope[];
  selectedScopes: ReadonlySet<ApiTokenScope>;
  disabled: boolean;
  error: string | undefined;
  onToggle: (
    change: Readonly<{ scope: ApiTokenScope; checked: boolean }>,
  ) => void;
}>) {
  return (
    <fieldset
      ref={groupRef}
      tabIndex={-1}
      aria-describedby={`${id}-scopes-description${error === undefined ? '' : ` ${id}-scopes-error`}`}
      aria-invalid={error !== undefined}
      disabled={disabled}
      className="flex min-w-0 flex-col gap-3 rounded-sm outline-none focus-ring"
    >
      <legend className="mb-2 text-sm font-semibold">Scopes</legend>
      <p
        id={`${id}-scopes-description`}
        className="text-xs leading-relaxed text-muted-foreground"
      >
        Choose only what this script needs. Scopes are independent and cannot
        exceed your current access.
      </p>
      {availableScopes.map((scope) => (
        <label
          key={scope}
          className="flex cursor-pointer items-start gap-3 py-1 text-sm"
        >
          <Checkbox
            aria-labelledby={`${id}-${scope.replace(':', '-')}-label`}
            disabled={disabled}
            checked={selectedScopes.has(scope)}
            onCheckedChange={(checked) => {
              onToggle({ scope, checked });
            }}
            aria-describedby={`${id}-${scope.replace(':', '-')}-hint`}
          />
          <span className="flex min-w-0 flex-col gap-1">
            <span id={`${id}-${scope.replace(':', '-')}-label`}>
              {SCOPE_COPY[scope].label}
            </span>
            <span
              id={`${id}-${scope.replace(':', '-')}-hint`}
              className="text-xs leading-relaxed text-muted-foreground"
            >
              {SCOPE_COPY[scope].description}
            </span>
          </span>
        </label>
      ))}
      {error === undefined ? null : (
        <p
          id={`${id}-scopes-error`}
          role="alert"
          className="text-xs text-destructive"
        >
          {error}
        </p>
      )}
    </fieldset>
  );
}
