import type {
  NodeDefinitionCatalogItem,
  WorkflowGraphContract,
} from '@pertexo/contracts';
import {
  CopyIcon,
  CopyPlusIcon,
  EllipsisIcon,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  PowerOffIcon,
  Trash2Icon,
  XIcon,
} from 'lucide-react';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  describeStep,
  familyWord,
  type StepPresentation,
} from '@/features/catalog/public';
import { StepTile } from '@/features/catalog/catalog-views.public';
import { useInspectorDraftField } from '../../hooks/inspector/use-draft-field';
import type { NodeFormApi } from '../../model/inspector/node-form';

type WorkflowNode = WorkflowGraphContract['nodes'][number];

export type StepMenuActions = Readonly<{
  /** Opens quick add for a step linked after this one. */
  onAddAfter: (returnFocus: HTMLElement | null) => void;
  onDuplicate: () => void;
  onCopyId: () => void;
  onDiscuss?: () => void;
  onDelete: () => void;
  onClose: () => void;
}>;

/**
 * The step's identity: family tile, a label you edit in place (applied as
 * you type), its type and version, and ⋯ for step-level commands.
 */
export function InspectorHeader({
  node,
  definition,
  form,
  actions,
}: Readonly<{
  node: WorkflowNode;
  definition: NodeDefinitionCatalogItem | undefined;
  form: NodeFormApi;
  actions: StepMenuActions;
}>) {
  const step = describeStep(node.definition, undefined, definition);
  const disabled = node.disabled ?? false;
  const canAddAfter =
    form.editable && (definition?.ports.outputs.length ?? 0) > 0;
  // Quick add opens once the menu has finished closing, so the menu's own
  // focus return can't pull focus out of it; closing it comes back to ⋯.
  const addAfterRequested = useRef(false);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  return (
    <div className="flex items-start gap-2">
      <StepTile step={step} size="lg" />
      <StepIdentity
        node={node}
        step={step}
        form={form}
        inCatalog={definition !== undefined}
      />
      <DropdownMenu
        onOpenChangeComplete={(open) => {
          if (open || !addAfterRequested.current) return;
          addAfterRequested.current = false;
          actions.onAddAfter(menuTrigger.current);
        }}
      >
        <DropdownMenuTrigger
          ref={menuTrigger}
          aria-label="Step actions"
          render={<Button variant="ghost" size="icon-sm" />}
        >
          <EllipsisIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuGroup>
            {canAddAfter ? (
              <DropdownMenuItem
                onClick={() => {
                  addAfterRequested.current = true;
                }}
              >
                <PlusIcon aria-hidden="true" />
                Add step after
              </DropdownMenuItem>
            ) : null}
            {form.editable ? (
              <DropdownMenuItem onClick={actions.onDuplicate}>
                <CopyPlusIcon aria-hidden="true" />
                Duplicate
              </DropdownMenuItem>
            ) : null}
            {form.editable ? (
              <DropdownMenuItem
                onClick={() => {
                  form.commit({ disabled: !disabled }, `${node.id}:disabled`);
                }}
              >
                {disabled ? (
                  <PowerIcon aria-hidden="true" />
                ) : (
                  <PowerOffIcon aria-hidden="true" />
                )}
                {disabled ? 'Enable' : 'Disable'}
              </DropdownMenuItem>
            ) : null}
            {actions.onDiscuss === undefined ? null : (
              <DropdownMenuItem onClick={actions.onDiscuss}>
                Discuss this step
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={actions.onCopyId}>
              <CopyIcon aria-hidden="true" />
              Copy step ID
            </DropdownMenuItem>
          </DropdownMenuGroup>
          {form.editable ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuItem
                  variant="destructive"
                  onClick={actions.onDelete}
                >
                  <Trash2Icon aria-hidden="true" />
                  Delete step
                </DropdownMenuItem>
              </DropdownMenuGroup>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label="Close step panel"
        onClick={actions.onClose}
      >
        <XIcon />
      </Button>
    </div>
  );
}

function StepIdentity({
  node,
  step,
  form,
  inCatalog,
}: Readonly<{
  node: WorkflowNode;
  step: StepPresentation;
  form: NodeFormApi;
  inCatalog: boolean;
}>) {
  const labelId = `node-label-${node.id}`;
  const label = useInspectorDraftField<string | undefined>({
    value: node.label,
    format: (value) => value ?? '',
    parse: (text) => ({
      ok: true,
      value: text.trim() === '' ? undefined : text.trim(),
    }),
    commit: (value) => {
      form.commit({ label: value }, `${node.id}:label`);
    },
    onScratchChange: (scratch) => {
      form.reportScratch('label', scratch);
    },
  });
  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={labelId} className="sr-only">
        Label
      </label>
      <div className="relative">
        <input
          id={labelId}
          name="nodeLabel"
          autoComplete="off"
          placeholder={step.name}
          value={label.text}
          disabled={!form.editable}
          className="focus-ring peer -mx-1 w-full min-w-0 text-ellipsis rounded-sm bg-transparent px-1 font-heading text-lg leading-tight font-semibold tracking-[-0.02em] outline-none placeholder:text-foreground enabled:pr-6 enabled:hover:bg-surface-ink/4 enabled:focus-visible:bg-recess-ink/25"
          onChange={(event) => {
            label.change(event.currentTarget.value);
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-1 flex items-center text-muted-foreground peer-disabled:hidden"
        >
          <PencilIcon className="size-3" />
        </span>
      </div>
      {/* The family supplies the subtitle when the title is already the type. */}
      <p className="mt-0.5 truncate text-xs text-subtle-foreground">
        {label.text.trim() === '' ? familyWord(step.family) : step.name} ·{' '}
        <span className="font-mono">v{node.definition.version}</span>
        {inCatalog ? '' : ' · not in catalog'}
        {node.disabled ? ' · disabled' : ''}
      </p>
    </div>
  );
}
