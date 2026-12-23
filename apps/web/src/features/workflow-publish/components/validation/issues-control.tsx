import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import {
  StatusMark,
  type StatusTone,
} from '@/components/patterns/status/status-mark';
import type { IssuesState } from '../../model/validation/issues-state';
import type { EmptyDraftHint } from '../../model/publication/readiness';
import { countIssues } from '../../model/validation/issues';
import { formatCount } from '@/lib/format/count';

type IssuesControlProps = Readonly<{
  state: IssuesState;
  emptyHint: EmptyDraftHint | undefined;
  open: boolean;
  /** The button that opened the list gets the focus back when it closes. */
  onOpenChange: (open: boolean, opener?: HTMLButtonElement) => void;
}>;

/**
 * What the last check found, in the workflow's bar, and the way into the
 * list. One width for every answer, so a check never moves its neighbours.
 */
export function IssuesButton({
  state,
  emptyHint,
  open,
  onOpenChange,
}: IssuesControlProps) {
  const { label, tone } = issuesSummary(state, emptyHint);
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="w-34 justify-start max-sm:hidden xl:max-2xl:w-32"
      aria-expanded={open}
      onClick={(event) => {
        onOpenChange(!open, event.currentTarget);
      }}
    >
      <StatusMark display="mark" tone={tone} />
      <span className="min-w-0 truncate">{label}</span>
    </Button>
  );
}

/** The same answer in the phone's ⋯ menu, where the bar has no room for it. */
export function IssuesMenuItem({
  state,
  emptyHint,
  open,
  onOpenChange,
}: IssuesControlProps) {
  const { label, tone } = issuesSummary(state, emptyHint);
  return (
    <DropdownMenuItem
      onClick={() => {
        onOpenChange(!open);
      }}
    >
      <StatusMark display="mark" tone={tone} />
      {label}
    </DropdownMenuItem>
  );
}

function issuesSummary(
  state: IssuesState,
  emptyHint: EmptyDraftHint | undefined,
): Readonly<{ label: string; tone: StatusTone }> {
  const count = state.groups === undefined ? 0 : countIssues(state.groups);
  if (count > 0) return { label: formatCount(count, 'issue'), tone: 'failure' };
  if (emptyHint !== undefined)
    return { label: emptyHint.missing, tone: 'neutral' };
  if (state.groups !== undefined)
    return { label: 'No issues', tone: 'success' };
  if (state.checking) return { label: 'Checking…', tone: 'neutral' };
  return {
    label: state.error === undefined ? 'Not checked' : 'Couldn’t check',
    tone: 'neutral',
  };
}
