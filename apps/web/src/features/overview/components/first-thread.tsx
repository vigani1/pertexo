import { Row } from '@/components/patterns/lists/row';
import { StatusMark } from '@/components/patterns/status/status-mark';
import { Link } from '@tanstack/react-router';
import { ArrowRightIcon, PlayIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { ProgressButton } from '@/components/ui/progress-button';
import { cn } from '@/lib/class-names';
import { Disclosure } from '@/components/ui/disclosure';
import { RuleHeading } from '@/components/patterns/lists/rule-heading';
import { GuideLink } from '@/components/patterns/guidance/guide-link';
import { HELP_LINKS } from '@/lib/help/guides';
import type {
  FirstThreadDestination,
  FirstThreadStep,
} from '../model/first-thread';

// Each task reads as a link: the action's colour, an arrow, an underline on hover.
const linkClass =
  'group/step inline-flex items-center gap-1 rounded-sm text-sm font-semibold text-accent-foreground underline-offset-4 outline-none hover:underline focus-ring';

function StepLabel({ label }: Readonly<{ label: string }>): ReactNode {
  return (
    <>
      {label}
      <ArrowRightIcon
        aria-hidden="true"
        className="size-3.5 transition-transform group-hover/step:translate-x-0.5 motion-reduce:transition-none"
      />
    </>
  );
}

function StepLink({
  destination,
  workspaceId,
  label,
}: Readonly<{
  destination: FirstThreadDestination;
  workspaceId: string;
  label: string;
}>) {
  switch (destination.to) {
    case 'workflow':
      return (
        <Link
          to="/w/$workspaceId/workflows/$workflowId"
          params={{ workspaceId, workflowId: destination.workflowId }}
          className={linkClass}
        >
          <StepLabel label={label} />
        </Link>
      );
    case 'workflows':
      return (
        <Link
          to="/w/$workspaceId/workflows"
          params={{ workspaceId }}
          search={(destination.create ?? false) ? { create: true } : {}}
          className={linkClass}
        >
          <StepLabel label={label} />
        </Link>
      );
    case 'connections':
      return (
        <Link
          to="/w/$workspaceId/connections"
          params={{ workspaceId }}
          search={{ add: destination.add }}
          className={linkClass}
        >
          <StepLabel label={label} />
        </Link>
      );
    case 'alerts':
      return (
        <Link
          to="/w/$workspaceId/settings/alerts"
          params={{ workspaceId }}
          className={linkClass}
        >
          <StepLabel label={label} />
        </Link>
      );
    case 'team':
      return (
        <Link
          to="/w/$workspaceId/team"
          params={{ workspaceId }}
          search={{ invite: destination.invite }}
          className={linkClass}
        >
          <StepLabel label={label} />
        </Link>
      );
  }
}

/** A one-click first run: the example with nothing to set up. */
export type FirstRunOffer = Readonly<{
  starting: boolean;
  onStart: () => void;
}>;

/**
 * Getting started: the setup tasks that are still worth doing, each a link
 * to where it's done, tied off along one line as it's done. A new
 * workspace sees it first, with a one-click example run; later it stays,
 * quieter, until every task is done.
 */
export function FirstThread({
  steps,
  workspaceId,
  firstRun,
  compact = false,
  folded = false,
}: Readonly<{
  steps: readonly FirstThreadStep[];
  workspaceId: string;
  firstRun?: FirstRunOffer | undefined;
  /** After the first run: the remaining tasks, below what's running. */
  compact?: boolean;
  folded?: boolean;
}>) {
  const done = steps.filter((step) => step.done).length;
  const contents = (
    <>
      <GuideLink href={HELP_LINKS.firstWorkflow} className="mt-2">
        Read the first-workflow guide
      </GuideLink>
      {firstRun === undefined ? null : (
        <Row
          render={<div />}
          frame="bare"
          lift="none"
          transition="none"
          className="mt-5 flex flex-col items-start gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm">
            <span className="font-semibold">See a run in about a minute.</span>{' '}
            <span className="text-muted-foreground">
              Create a ready-made example that needs nothing set up, then
              publish and run it with a guide.
            </span>
          </p>
          <ProgressButton
            type="button"
            variant="default"
            pending={firstRun.starting}
            pendingLabel="Setting it up…"
            icon={<PlayIcon aria-hidden="true" data-icon="inline-start" />}
            className="shrink-0"
            onClick={firstRun.onStart}
          >
            Try the example
          </ProgressButton>
        </Row>
      )}
      <ol
        className={cn('flex flex-col', compact ? 'mt-4 gap-3' : 'mt-6 gap-5')}
      >
        {steps.map((step) => (
          <li key={step.key}>
            <div className="flex flex-wrap items-baseline gap-x-2">
              <StepLink
                destination={step.destination}
                workspaceId={workspaceId}
                label={step.label}
              />
              <StatusMark tone={step.done ? 'success' : 'off'}>
                {step.done ? 'Done' : 'To do'}
              </StatusMark>
            </div>
            <p className="mt-0.5 text-sm text-muted-foreground">{step.hint}</p>
          </li>
        ))}
      </ol>
    </>
  );
  return (
    <section aria-labelledby="first-thread-title" className="min-w-0">
      {folded ? (
        <Disclosure
          lazy
          summary={
            <>
              <span id="first-thread-title">Getting started</span>
              <span className="text-muted-foreground">
                {done} of {steps.length} done · Continue
              </span>
            </>
          }
          appearance={{ tone: 'strong' }}
        >
          {contents}
        </Disclosure>
      ) : (
        <>
          <RuleHeading
            id="first-thread-title"
            count={`${String(done)} of ${String(steps.length)}`}
          >
            Getting started
          </RuleHeading>
          <p className="mt-2 text-sm text-muted-foreground">
            {done} of {steps.length} done.
            {compact
              ? null
              : ' Once something runs, this page shows every run as it happens.'}
          </p>
          {contents}
        </>
      )}
    </section>
  );
}
