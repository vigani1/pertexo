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
    <span className={cn('shrink-0', statusToneText[tone])}>
      v{versionNumber}
    </span>
  );
}

export function UnpublishedChangeCount({
  changes,
}: Readonly<{ changes: number | undefined }>) {
  // Nothing waiting is what Publish says; only a count is news here.
  if (changes === undefined || changes === 0) return null;
  return (
    <span className="min-w-0 truncate">
      <span aria-hidden="true" className="sm:hidden">
        {formatCount(changes, 'change')}
      </span>
      <span className="max-sm:sr-only">
        {formatCount(changes, 'unpublished change')}
      </span>
    </span>
  );
}
