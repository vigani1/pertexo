import type { WorkflowSummary } from '@pertexo/contracts';
import { formatCount } from '@/lib/format/count';
import { statusToneText } from '@/components/patterns/status/status-tone';
import { describeWorkflowState } from '@/features/workflows/public';
import { cn } from '@/lib/class-names';

export function LiveVersion({
  workflow,
  versionNumber,
}: Readonly<{
  workflow: WorkflowSummary | undefined;
  versionNumber: number | undefined;
}>) {
  if (workflow?.lifecycleStatus !== 'active' || versionNumber === undefined)
    return null;
  const { tone } = describeWorkflowState(workflow);
  return (
    <span className={cn('sm:-ml-1.5', statusToneText[tone])}>
      v{versionNumber}
    </span>
  );
}

export function UnpublishedChangeCount({
  changes,
}: Readonly<{ changes: number | undefined }>) {
  if (changes === undefined) return null;
  return (
    <span className="shrink-0 whitespace-nowrap">
      <span aria-hidden="true" className="sm:hidden">
        {formatCount(changes, 'change')}
      </span>
      <span className="max-sm:sr-only">
        {formatCount(changes, 'unpublished change')}
      </span>
    </span>
  );
}
