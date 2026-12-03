import {
  importDraftReducer,
  initialImportDraft,
  readyImportPreview,
} from './workflow-import-state';
import {
  startAnotherImport,
  chooseImportFile,
  checkImportPreview,
  type ImportPhaseContext,
} from '../data/portability/import-phases';
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useRef,
  useReducer,
} from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import type {
  AccessibleWorkspace,
  NodeDefinitionCatalogItem,
  NodeDefinitionListResponse,
} from '@pertexo/contracts';
import type {
  PortableConnectionBinding,
  WorkflowPortableManifest,
} from '@pertexo/workflow-model';
import { useFieldValidation } from '@/components/ui/use-field-validation';
import type { ApiClient } from '@/lib/api/client';
import { workflowNameError } from '../model/rename';
import {
  connectionSlotKey,
  optionalConnectionSlots,
} from '../model/portability';
import { authoringCatalogQueryOptions } from '@/features/catalog/catalog-queries.public';
import { QUERY_FRESHNESS } from '@/lib/api/query-timings';
import { CURATED_WORKFLOW_TEMPLATES } from '@pertexo/templates';
import { usePortabilityLifetime } from '../data/portability/portability-lifetime';
import { useWorkflowImportCommand } from '../data/portability/mutations';
import {
  configureTemplate,
  templateOrigin,
  templateUnavailableReasons,
  type CuratedTemplate,
} from '../model/templates/curated-setup';
/** Owns source edits and the validity of the import preview. */
// oxlint-disable-next-line max-lines-per-function -- One form owns source edits and preview validity; async file and preview phases live separately.
export function useImportDraft(
  apiClient: ApiClient,
  userId: string,
  workspace: AccessibleWorkspace,
  {
    initialName = '',
    initialExample,
    examplesVisible = false,
  }: Readonly<{
    initialName?: string | undefined;
    initialExample?: string | undefined;
    examplesVisible?: boolean;
  }> = {},
) {
  const [draft, dispatch] = useReducer(
    importDraftReducer,
    { initialName, initialExample },
    (initial) =>
      initialImportDraft(initial.initialName, initial.initialExample),
  );
  const {
    template,
    setupValues,
    manifest,
    name,
    bindings,
    preview,
    error,
    fileGeneration,
  } = draft;
  const reading = draft.activity === 'reading';
  const previewing = draft.activity === 'previewing';
  const sourceIntent = useRef(0);
  const commandClear = useRef<() => void>(() => undefined);
  const validation = useFieldValidation<string>();
  const clear = useCallback((name = '', example?: string) => {
    sourceIntent.current += 1;
    dispatch({ type: 'reset', name, example });
    commandClear.current();
  }, []);
  const lifetime = usePortabilityLifetime(userId, workspace.id, {
    clear,
    readScope: 'collection',
  });
  const command = useWorkflowImportCommand(
    apiClient,
    userId,
    workspace.id,
    lifetime,
  );
  useEffect(() => {
    commandClear.current = command.clear;
  }, [command.clear]);
  const locked = lifetime.denied || command.state.kind !== 'editable';
  const configuredManifest =
    template === undefined
      ? manifest
      : configureTemplate(template, setupValues);
  const canReadExamples = examplesVisible && !lifetime.denied;
  const catalog = useImportCatalog(apiClient, userId, {
    hasManifest: manifest !== undefined,
    showExamples: canReadExamples,
  });
  // Accept the requested default once, before rendering a partial form.
  // The reducer consumes it, so a refetch cannot reset a person's edits.
  if (draft.openingExample !== undefined && canReadExamples && !locked) {
    const opening = availableOpeningExample(draft.openingExample, catalog);
    if (opening !== undefined)
      dispatch({ type: 'template-chosen', template: opening });
  }
  const { optionalSlots, complete } = importConnectionSetup(
    manifest,
    catalog.data?.definitions.items,
    bindings,
  );
  const readyPreview = readyImportPreview(draft, complete);
  const context: ImportPhaseContext = {
    draft,
    dispatch,
    apiClient,
    workspaceId: workspace.id,
    configuredManifest,
    complete,
    locked,
    lifetime,
    command,
    validation,
    sourceIntent,
    clear,
  };
  function submitImport() {
    if (lifetime.denied || command.state.kind === 'sending') return;
    if (
      configuredManifest !== undefined &&
      readyPreview !== undefined &&
      validation.submit({ name: workflowNameError(name) })
    ) {
      command.start({
        manifest: configuredManifest,
        ...(template === undefined
          ? {}
          : { templateOrigin: templateOrigin(template) }),
        bindings,
        name,
        expectedCompatibilityFingerprint: readyPreview.compatibilityFingerprint,
      });
      dispatch({ type: 'import-sent' });
    }
  }
  const startAnother = () => {
    startAnotherImport(context);
  };
  const chooseFile = (file: File | undefined) => {
    sourceIntent.current += 1;
    return chooseImportFile(context, file);
  };
  const checkPreview = () => checkImportPreview(context);
  function chooseTemplate(next: CuratedTemplate) {
    if (locked || next === template) return;
    sourceIntent.current += 1;
    validation.reset();
    dispatch({ type: 'template-chosen', template: next });
  }
  // An example that needs nothing filled in is checked as soon as it's
  // chosen, so Import is the next click; one with setup waits for values.
  const checkChosenExample = useEffectEvent(() => {
    void checkPreview();
  });
  const autoChecked = useRef<CuratedTemplate>(undefined);
  useEffect(() => {
    if (template === undefined) {
      autoChecked.current = undefined;
      return;
    }
    if (template.setupTargets.length > 0 || autoChecked.current === template)
      return;
    autoChecked.current = template;
    checkChosenExample();
  }, [template]);
  function changeName(next: string) {
    dispatch({ type: 'source-edited', edit: { field: 'name', value: next } });
  }
  function changeSetup(index: number, next: string) {
    dispatch({
      type: 'source-edited',
      edit: { field: 'setup', index, value: next },
    });
  }
  function changeBindings(next: PortableConnectionBinding[]) {
    dispatch({
      type: 'source-edited',
      edit: { field: 'bindings', value: next },
    });
  }
  return {
    catalog,
    template,
    setupValues,
    name,
    bindings,
    manifest: configuredManifest ?? manifest,
    preview,
    error,
    reading,
    previewing,
    fileGeneration,
    validation,
    denied: lifetime.denied,
    locked,
    complete,
    optionalSlots,
    commandState: command.state,
    canImport:
      readyPreview !== undefined && workflowNameError(name) === undefined,
    unresolved:
      !lifetime.denied &&
      (command.state.kind === 'sending' || command.state.kind === 'uncertain'),
    retryImport: command.retry,
    startNewImportAttempt: command.clear,
    resetSource: (name: string, example?: string) => {
      if (locked) return;
      clear(name, example);
      validation.reset();
    },
    chooseTemplate,
    chooseFile,
    changeName,
    changeSetup,
    changeBindings,
    checkPreview,
    submitImport,
    startAnother,
  };
}

function useImportCatalog(
  apiClient: ApiClient,
  userId: string,
  {
    hasManifest,
    showExamples,
  }: Readonly<{ hasManifest: boolean; showExamples: boolean }>,
): UseQueryResult<Readonly<{ definitions: NodeDefinitionListResponse }>> {
  return useQuery({
    ...authoringCatalogQueryOptions(apiClient, userId),
    enabled: showExamples || hasManifest,
    ...(showExamples ? { staleTime: QUERY_FRESHNESS.none } : {}),
  });
}

function availableOpeningExample(
  id: string,
  catalog: Readonly<{
    data: Readonly<{ definitions: NodeDefinitionListResponse }> | undefined;
    isError: boolean;
    isFetching: boolean;
  }>,
): CuratedTemplate | undefined {
  if (catalog.isFetching || catalog.isError || catalog.data === undefined)
    return undefined;
  const template = CURATED_WORKFLOW_TEMPLATES.find(
    (candidate) => candidate.templateId === id,
  );
  return template !== undefined &&
    templateUnavailableReasons(template, catalog.data.definitions).length === 0
    ? template
    : undefined;
}
function importConnectionSetup(
  manifest: WorkflowPortableManifest | undefined,
  definitions: readonly NodeDefinitionCatalogItem[] | undefined,
  bindings: readonly PortableConnectionBinding[],
) {
  const optionalSlots =
    manifest === undefined || definitions === undefined
      ? new Set<string>()
      : optionalConnectionSlots(manifest, definitions);
  const complete =
    manifest?.connectionSlots.every(
      (slot) =>
        optionalSlots.has(connectionSlotKey(slot.nodeId, slot.slot)) ||
        bindings.some(
          (binding) =>
            binding.nodeId === slot.nodeId && binding.slot === slot.slot,
        ),
    ) ?? false;
  return { optionalSlots, complete };
}
