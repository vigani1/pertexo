import { ArrowUpFromLineIcon } from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

/**
 * One width whatever the label says. Only the widest bar has room for the
 * icon beside the workflow's name and the tabs.
 */
const BUTTON_WIDTH = 'w-22 max-w-full 2xl:w-32';

/**
 * Publish vN, the one filled action on the screen. When publishing can't
 * start yet it stays in place, disabled but focusable, and says why both in
 * a tooltip and in its accessible description.
 */
export function PublishButton({
  label,
  shortLabel,
  blockedReason,
  onClick,
}: Readonly<{
  label: string;
  /** What the button shows: its name, cut to words that fit its one width. */
  shortLabel: string;
  blockedReason: string | undefined;
  onClick: () => void;
}>) {
  const reasonId = useId();
  const content = (
    <>
      <ArrowUpFromLineIcon
        data-icon="inline-start"
        className="hidden 2xl:block"
      />
      <span className="min-w-0 truncate">{shortLabel}</span>
    </>
  );
  if (blockedReason === undefined)
    return (
      <Button
        type="button"
        size="sm"
        variant="primary"
        className={BUTTON_WIDTH}
        aria-label={label}
        onClick={onClick}
      >
        {content}
      </Button>
    );
  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            <Button
              type="button"
              size="sm"
              variant="primary"
              className={BUTTON_WIDTH}
              aria-label={label}
              disabled
              focusableWhenDisabled
              aria-describedby={reasonId}
            />
          }
        >
          {content}
        </TooltipTrigger>
        <TooltipContent>{blockedReason}</TooltipContent>
      </Tooltip>
      <span id={reasonId} className="sr-only">
        {blockedReason}
      </span>
    </>
  );
}
