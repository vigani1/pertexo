import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/class-names';
import { Row, RowList } from '@/components/patterns/lists/row';
import { RuleHeading } from '@/components/patterns/lists/rule-heading';

/**
 * A group of settings under one rule heading, one row each. Plain sections
 * with normal fields: no boxes, no choices inside sentences.
 */
export function SettingsGroup({
  title,
  children,
  id,
  className,
}: Readonly<{
  title: string;
  children: ReactNode;
  id?: string;
  className?: string;
}>) {
  const headingId = useId();
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      tabIndex={id === undefined ? undefined : -1}
      className={cn('flex min-w-0 flex-col', className)}
    >
      <RuleHeading id={headingId}>{title}</RuleHeading>
      <RowList aria-labelledby={headingId} className="mt-1">
        {children}
      </RowList>
    </section>
  );
}

/**
 * One setting in a group, or a standalone section with its own rule heading.
 * The words stand on the left. What changes the setting stands on the right:
 * an `action` at the edge, or fields as `children` that fill their column.
 * A `section` holds lists and charts, so its children take the full width;
 * `section-fields` is a section that holds one form.
 */
export function SettingRow({
  title,
  description,
  action,
  children,
  layout = 'row',
  className,
}: Readonly<{
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
  layout?: 'row' | 'section' | 'section-fields';
  className?: string;
}>) {
  const headingId = useId();
  const standalone = layout !== 'row';
  const beside =
    layout === 'section-fields' ||
    (layout === 'row' && action === undefined && children !== undefined);
  const words =
    description === undefined ? null : (
      <div className="max-w-prose text-meta text-muted-foreground">
        {description}
      </div>
    );
  const section = (
    <section
      aria-labelledby={headingId}
      className={cn('@container min-w-0', standalone && 'py-4', className)}
    >
      {layout === 'section-fields' ? (
        <RuleHeading id={headingId} className="mb-3">
          {title}
        </RuleHeading>
      ) : null}
      <div
        className={cn(
          'grid min-w-0 items-start gap-x-4 gap-y-1',
          beside &&
            '@2xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @2xl:gap-x-12',
          action !== undefined &&
            // A section's action ends its rule heading at every width.
            (standalone
              ? 'grid-cols-[minmax(0,1fr)_auto]'
              : 'sm:grid-cols-[minmax(0,1fr)_auto]'),
        )}
      >
        <div className="flex min-w-0 flex-col gap-1">
          {layout === 'section' ? (
            <RuleHeading id={headingId}>{title}</RuleHeading>
          ) : null}
          {layout === 'row' ? (
            <h3
              id={headingId}
              className="text-lead font-semibold wrap-break-word"
            >
              {title}
            </h3>
          ) : null}
          {words}
        </div>
        {action === undefined ? null : (
          <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">
            {action}
          </div>
        )}
        {children === undefined ? null : (
          <div
            className={cn(
              'flex min-w-0 flex-col gap-4 pt-2',
              beside ? '@2xl:pt-0' : 'col-span-full',
            )}
          >
            {children}
          </div>
        )}
      </div>
    </section>
  );
  return standalone ? (
    section
  ) : (
    <Row lift="none" className="py-4">
      {section}
    </Row>
  );
}

/** A setting form's buttons, ending where every row's action ends. */
export function SettingActions({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      {children}
    </div>
  );
}
