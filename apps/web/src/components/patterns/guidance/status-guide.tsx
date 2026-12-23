import { useRef } from 'react';
import { CircleHelpIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  StatusMark,
  type StatusTone,
} from '@/components/patterns/status/status-mark';
import { HELP_LINKS } from '@/lib/help/guides';
import { GuideLink } from './guide-link';

export type GuideEntry = Readonly<{
  label: string;
  meaning: string;
  /** Shown as the status itself, in its colour, when it is one. */
  tone?: StatusTone;
}>;

export type GuideSection = Readonly<{
  title: string;
  entries: readonly GuideEntry[];
}>;

/**
 * "What these mean": every status and term a page uses, each in one plain
 * sentence, one tap away instead of spread across tooltips.
 */
export function StatusGuide({
  title = 'What these mean',
  sections,
  compact = false,
  variant = 'quiet',
  size = 'xs',
  className,
}: Readonly<{
  title?: string;
  sections: readonly GuideSection[];
  /** On a phone, only the question mark, so a toolbar keeps to one row. */
  compact?: boolean;
  variant?: 'quiet' | 'outline';
  /** `default` beside a page header's other buttons. */
  size?: 'xs' | 'default';
  className?: string;
}>) {
  const popupRef = useRef<HTMLDivElement>(null);
  return (
    <Popover>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant={variant}
            size={size}
            className={className}
          />
        }
      >
        <CircleHelpIcon aria-hidden="true" />
        <span className={compact ? 'max-sm:sr-only' : undefined}>{title}</span>
      </PopoverTrigger>
      <PopoverContent
        ref={popupRef}
        // Focus stays on the popup: moving it to the glossary link at the
        // end would open the guide scrolled past everything it explains.
        initialFocus={popupRef}
        align="end"
        className="max-h-[min(26rem,var(--available-height))] w-[min(27rem,calc(100vw-2rem))] p-5"
      >
        <PopoverTitle compact>{title}</PopoverTitle>
        {sections.map((section) => (
          <section key={section.title} className="mt-4 font-sans">
            <h3 className="font-sans text-xs font-semibold text-subtle-foreground">
              {section.title}
            </h3>
            <dl className="mt-2 flex flex-col gap-2.5">
              {section.entries.map((entry) => (
                <div
                  key={entry.label}
                  className="flex flex-col gap-0.5 sm:grid sm:grid-cols-[9.5rem_minmax(0,1fr)] sm:items-baseline sm:gap-3"
                >
                  <dt className="text-label font-medium">
                    {entry.tone === undefined ? (
                      entry.label
                    ) : (
                      <StatusMark tone={entry.tone}>{entry.label}</StatusMark>
                    )}
                  </dt>
                  <dd className="text-label leading-relaxed text-muted-foreground">
                    {entry.meaning}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        <GuideLink href={HELP_LINKS.glossary} size="compact" className="mt-5">
          More words explained in the glossary
        </GuideLink>
      </PopoverContent>
    </Popover>
  );
}
