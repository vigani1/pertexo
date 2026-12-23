import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { ChevronLeftIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/class-names';

/**
 * A list beside the detail of its chosen item. Below about 900 px the two
 * take turns: the list, then the detail with a back link to the list.
 * `showing` says which one a narrow screen shows; wide screens show both.
 */
export function ListDetail({
  header,
  list,
  detail,
  showing,
  backLabel,
  onBack,
  backDisabled = false,
  className,
}: Readonly<{
  /** Above both panes, so opening an item never moves the page's controls. */
  header?: ReactNode;
  list: ReactNode;
  detail: ReactNode;
  showing: 'list' | 'detail';
  /** The back link's words on a narrow screen, such as “All versions”. */
  backLabel: string;
  onBack: () => void;
  backDisabled?: boolean;
  className?: string;
}>) {
  const hasDetail = detail !== null && detail !== undefined;
  const listPane = useRef<HTMLDivElement>(null);
  const back = useRef<HTMLButtonElement>(null);
  const selectedControl = useRef<HTMLElement>(null);
  const previous = useRef(showing);
  useLayoutEffect(() => {
    if (previous.current === showing) return;
    previous.current = showing;
    if (showing === 'detail') {
      if (back.current?.getClientRects().length) back.current.focus();
    } else if (selectedControl.current?.isConnected) {
      selectedControl.current.focus();
    } else {
      listPane.current?.focus();
    }
  }, [showing]);
  const panes = (
    <div
      className={cn(
        'grid min-w-0 items-start gap-10',
        hasDetail && [
          'min-[56.25rem]:grid-cols-[clamp(22.5rem,28vw,26.25rem)_minmax(0,1fr)] min-[56.25rem]:gap-14',
          className,
        ],
      )}
    >
      <div
        ref={listPane}
        role="group"
        data-showing={showing}
        tabIndex={-1}
        onKeyDown={(event) => {
          if (event.defaultPrevented) return;
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
          if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey)
            return;
          if (!(event.target instanceof HTMLElement)) return;
          const controls = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>(
              '[data-slot="detail-row-control"]:not(:disabled):not([aria-disabled="true"])',
            ),
          );
          const index = controls.indexOf(event.target);
          if (index === -1) return;
          event.preventDefault();
          controls[index + (event.key === 'ArrowDown' ? 1 : -1)]?.focus();
        }}
        onClickCapture={(event) => {
          if (event.target instanceof Element)
            selectedControl.current =
              event.target.closest<HTMLElement>('button, a[href]');
        }}
        className={cn(
          'group/list-pane min-w-0',
          hasDetail && showing === 'detail' && 'max-[56.25rem]:hidden',
        )}
      >
        {list}
      </div>
      <div
        className={cn(
          'flex min-w-0 flex-col',
          showing === 'list' && 'max-[56.25rem]:hidden',
          !hasDetail && 'hidden',
        )}
      >
        <Button
          ref={back}
          disabled={backDisabled}
          type="button"
          variant="ghost"
          size="sm"
          className="mb-4 self-start min-[56.25rem]:hidden"
          onClick={onBack}
        >
          <ChevronLeftIcon aria-hidden="true" data-icon="inline-start" />
          {backLabel}
        </Button>
        {detail}
      </div>
    </div>
  );
  if (header === undefined) return panes;
  return (
    <div className="list-page">
      <div
        className={cn(
          hasDetail && showing === 'detail' && 'max-[56.25rem]:hidden',
        )}
      >
        {header}
      </div>
      {panes}
    </div>
  );
}
