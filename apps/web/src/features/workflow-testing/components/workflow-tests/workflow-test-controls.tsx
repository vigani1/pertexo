import type { ReactNode } from 'react';
import {
  ChevronDownIcon,
  HistoryIcon,
  ListChecksIcon,
  PlayIcon,
  Table2Icon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button-variants';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LoadingOrb } from '@/components/ui/loading-orb';
import type { WorkflowTests } from '../../data/workflow-tests/workflow-tests.mutations';

function testBusy(tests: WorkflowTests) {
  return tests.preparing || tests.blocked || tests.start.pending;
}

/**
 * Test the current draft, or open all the ways to test and run this workflow.
 */
export function WorkflowTestButton({
  tests,
  runItems = null,
  runPending = false,
}: Readonly<{
  tests: WorkflowTests;
  runItems?: ReactNode;
  runPending?: boolean;
}>) {
  if (!tests.enabled && runItems === null) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={runPending ? 'Starting…' : 'Test and run actions'}
        aria-busy={runPending || undefined}
        disabled={runPending}
        data-pending={runPending ? '' : undefined}
        className={buttonVariants({ variant: 'outline', size: 'sm' })}
      >
        {runPending ? (
          <>
            <LoadingOrb data-icon="inline-start" />
            Starting…
          </>
        ) : (
          <>
            <PlayIcon aria-hidden="true" />
            <span className="max-sm:sr-only">
              {tests.enabled ? 'Test' : 'Run'}
            </span>
            <ChevronDownIcon aria-hidden="true" className="max-sm:hidden" />
          </>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {tests.enabled ? <WorkflowTestMenuItems tests={tests} /> : null}
        {runItems}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function WorkflowTestMenuItems({ tests }: Readonly<{ tests: WorkflowTests }>) {
  const suiteActionsBlocked =
    tests.blocked ||
    tests.suites.preparing ||
    tests.suites.start.pending ||
    tests.start.pending;
  return (
    <>
      <DropdownMenuItem
        disabled={testBusy(tests)}
        onClick={() => void tests.prepare()}
      >
        <PlayIcon aria-hidden="true" />
        Test workflow
      </DropdownMenuItem>
      <DropdownMenuItem
        disabled={suiteActionsBlocked}
        onClick={() => void tests.suites.prepare()}
      >
        <ListChecksIcon aria-hidden="true" />
        Run all tests
      </DropdownMenuItem>
      <DropdownMenuItem
        disabled={suiteActionsBlocked}
        onClick={() => void tests.suites.prepare('table')}
      >
        <Table2Icon aria-hidden="true" />
        Evaluate data table
      </DropdownMenuItem>
      <DropdownMenuItem onClick={tests.showHistory}>
        <HistoryIcon aria-hidden="true" />
        Test history
      </DropdownMenuItem>
    </>
  );
}

/** Uncertain starts keep the same request; a fresh preparation needs fresh consent. */
export function WorkflowTestActions({
  tests,
  inputBlocked,
  acknowledged,
  onSubmit,
  onClose,
  onPrepare,
}: Readonly<{
  tests: WorkflowTests;
  inputBlocked: boolean;
  acknowledged: boolean;
  onSubmit: () => void;
  onClose: () => void;
  onPrepare: () => void;
}>) {
  const locked = tests.start.pending || tests.start.uncertain;
  const testStartBlocked =
    tests.preparation === undefined ||
    locked ||
    inputBlocked ||
    (tests.preparation.effectfulSteps.length > 0 && !acknowledged);
  return (
    <>
      <Button
        variant="ghost"
        disabled={locked && !tests.start.expired}
        onClick={onClose}
      >
        Close
      </Button>
      {(tests.preparationError !== undefined ||
        tests.start.error !== undefined) &&
      !locked ? (
        <Button variant="outline" onClick={onPrepare}>
          Prepare again
        </Button>
      ) : null}
      {tests.start.uncertain ? (
        <Button
          variant="primary"
          disabled={tests.start.pending || tests.start.expired}
          onClick={tests.start.retry}
        >
          Retry same test request
        </Button>
      ) : (
        <Button
          variant="primary"
          disabled={testStartBlocked}
          onClick={onSubmit}
        >
          {tests.start.pending ? 'Starting…' : 'Start test'}
        </Button>
      )}
    </>
  );
}
