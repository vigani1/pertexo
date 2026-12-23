import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import {
  PageHeader,
  PageHeaderActions,
  PageHeaderDescription,
  PageHeaderTitle,
} from '@/components/patterns/page-header';
import { Row, RowList } from '@/components/patterns/lists/row';
import { StatusMark } from '@/components/patterns/status/status-mark';

/** Nothing starts runs yet: where to add the first trigger. */
export function NoTriggers({
  workspaceId,
  workflowId,
  published,
  runNow,
}: Readonly<{
  workspaceId: string;
  workflowId: string;
  published: boolean;
  runNow: ReactNode;
}>) {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader>
        <div>
          <PageHeaderTitle size="section">Triggers</PageHeaderTitle>
          <PageHeaderDescription>
            {published
              ? 'This version starts by hand. To start runs on their own, add a Webhook, Schedule or Form step in Build, then publish.'
              : 'Nothing is published yet. Add a trigger step in Build, then publish.'}
          </PageHeaderDescription>
        </div>
        <PageHeaderActions>
          {runNow}
          <Link
            to="/w/$workspaceId/workflows/$workflowId"
            params={{ workspaceId, workflowId }}
            className={buttonVariants({ variant: 'primary' })}
          >
            Open Build
          </Link>
        </PageHeaderActions>
      </PageHeader>
      <WaysIn byHand={published} />
    </div>
  );
}

const WAYS_IN = [
  { name: 'By hand', detail: 'Someone runs it from the workflow.' },
  { name: 'Webhook', detail: 'Another system sends it an event.' },
  { name: 'Schedule', detail: 'It runs on a timetable.' },
  { name: 'Form', detail: 'Someone submits its form.' },
  {
    name: 'On failure',
    detail: 'Another workflow fails and hands its error here.',
  },
] as const;

/** The ways a run can start; a published version can always start by hand. */
function WaysIn({ byHand }: Readonly<{ byHand: boolean }>) {
  return (
    <RowList aria-label="Ways a run can start">
      {WAYS_IN.map((way, index) => {
        const on = byHand && index === 0;
        return (
          <Row
            key={way.name}
            lift="none"
            typography="body"
            className="grid-cols-[minmax(0,1fr)_auto] py-2.5 sm:grid-cols-[6rem_minmax(0,1fr)_auto]"
          >
            <span className="font-medium">{way.name}</span>
            <span className="text-muted-foreground max-sm:col-start-1 max-sm:row-start-2 max-sm:text-xs">
              {way.detail}
            </span>
            <StatusMark tone={on ? 'success' : 'off'}>
              {on ? 'On' : 'Not added'}
            </StatusMark>
          </Row>
        );
      })}
    </RowList>
  );
}
