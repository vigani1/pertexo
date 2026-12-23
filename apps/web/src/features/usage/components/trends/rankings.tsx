import { Link } from '@tanstack/react-router';
import type { UsageTrendsResponse } from '@pertexo/contracts';
import { FORMAT_LOCALE } from '@/lib/format/locale';
import { Row, RowList } from '@/components/patterns/lists/row';
export function WorkflowRankings({
  items,
  metric,
  workspaceId,
  canOpen,
}: Readonly<{
  items: UsageTrendsResponse['busiest'];
  metric: 'runs' | 'failures';
  workspaceId: string;
  canOpen: boolean;
}>) {
  return items.length === 0 ? (
    <p className="text-sm text-muted-foreground">
      {metric === 'failures'
        ? 'No failures in this period.'
        : 'No runs in this period.'}
    </p>
  ) : (
    <RowList
      aria-label={
        metric === 'runs' ? 'Runs by workflow' : 'Failures by workflow'
      }
    >
      {items.map((item) => (
        <Row
          key={item.workflowId}
          className="grid-cols-[minmax(0,1fr)_auto]"
          lift={canOpen ? 'pointer' : 'none'}
        >
          <span className="min-w-0 truncate">
            {canOpen ? (
              <Link
                className="font-medium outline-none after:absolute after:inset-0 after:rounded-lg after:content-[''] hover:text-accent-foreground focus-visible:after:ring-2 focus-visible:after:ring-ring/60"
                to="/w/$workspaceId/workflows/$workflowId"
                params={{ workspaceId, workflowId: item.workflowId }}
              >
                {item.workflowName ?? 'Workflow'}
              </Link>
            ) : (
              'Workflow'
            )}
          </span>
          <span className="shrink-0 font-mono text-xs text-muted-foreground">
            {item[metric].toLocaleString(FORMAT_LOCALE)}{' '}
            {metricNoun(metric, item[metric])}
          </span>
        </Row>
      ))}
    </RowList>
  );
}

function metricNoun(metric: 'runs' | 'failures', count: number): string {
  if (count !== 1) return metric;
  return metric === 'runs' ? 'run' : 'failure';
}
