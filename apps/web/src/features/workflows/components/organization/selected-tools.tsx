import type {
  AccessibleWorkspace,
  WorkflowOrganizationProjectionResponse,
} from '@pertexo/contracts';
import { PROMOTION_LIMITS } from '@pertexo/workflow-model';
import { Link } from '@tanstack/react-router';
import { XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { promotionSearch } from '@/features/workflow-promotions/public';

/** What can be done with the ticked workflows, floating over their list. */
export function SelectedWorkflowTools({
  workspace,
  selected,
  disabled,
  onOrganize,
  onClear,
}: Readonly<{
  workspace: AccessibleWorkspace;
  selected: readonly WorkflowOrganizationProjectionResponse[];
  disabled: boolean;
  onOrganize: () => void;
  onClear: () => void;
}>) {
  return (
    <div
      role="toolbar"
      aria-label="Selected workflows"
      data-floating-actions="always"
      className="lens fixed bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+4.75rem)] left-1/2 z-40 flex -translate-x-1/2 items-center gap-1 rounded-xl py-1.5 pr-1.5 pl-3.5 motion-safe:animate-[rise_0.25s_var(--ease-unspool)] md:bottom-6"
    >
      <span
        aria-hidden="true"
        className="mr-1 size-2.5 shrink-0 rounded-full bg-action ring-2 ring-action-soft"
      />
      <span
        className="mr-2 text-sm whitespace-nowrap text-foreground"
        aria-live="polite"
      >
        {String(selected.length)} selected
        {selected.length >= 50 ? (
          <span className="text-muted-foreground"> · the most at once</span>
        ) : null}
      </span>
      <Button
        variant="default"
        size="sm"
        aria-label="Organize selected…"
        disabled={disabled}
        onClick={() => {
          onOrganize();
        }}
      >
        Organize…
      </Button>
      {workspace.capabilities.includes('workflow:update') &&
      selected.length <= PROMOTION_LIMITS.workflows &&
      selected.every((item) => item.workflow.publishedVersionId !== null) ? (
        <Button
          variant="outline"
          size="sm"
          render={
            <Link
              to="/w/$workspaceId/settings/promotion"
              params={{ workspaceId: workspace.id }}
              search={promotionSearch(
                selected.flatMap((item) =>
                  item.workflow.publishedVersionId === null
                    ? []
                    : [
                        {
                          workflowId: item.workflow.id,
                          versionId: item.workflow.publishedVersionId,
                        },
                      ],
                ),
              )}
            />
          }
        >
          Promote…
        </Button>
      ) : null}
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Clear selection"
        title="Clear selection"
        disabled={disabled}
        onClick={() => {
          onClear();
        }}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </div>
  );
}
