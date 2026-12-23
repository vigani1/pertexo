import { DialogFooter } from './dialog';
import { usePopupFocus } from './popup-focus';
import type { ComponentProps } from 'react';
import { Dialog as SheetPrimitive } from '@base-ui/react/dialog';
import { cva, type VariantProps } from 'class-variance-authority';
import { XIcon } from 'lucide-react';
import { cn } from '@/lib/class-names';
import { buttonVariants } from './button-variants';

export const Sheet = SheetPrimitive.Root;
export const SheetTrigger = SheetPrimitive.Trigger;
export const SheetClose = SheetPrimitive.Close;

const sheetContentVariants = cva(
  'lens fixed z-50 flex flex-col text-sm text-popover-foreground outline-none transition-[transform,opacity] duration-(--duration-enter) ease-unspool data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none',
  {
    variants: {
      placement: {
        // As tall as its content. Held near the top, so a message or another
        // field grows it downward instead of moving its title.
        center:
          'inset-x-0 top-[14svh] mx-auto max-h-[calc(86svh-1.5rem)] rounded-2xl data-ending-style:scale-95 data-starting-style:scale-95 max-[600px]:top-3 max-[600px]:max-h-[calc(100dvh-1.5rem)]',
        right:
          'inset-y-3 right-3 rounded-2xl min-[601px]:right-[calc(0.75rem+100%-100dvw)] max-[600px]:inset-0 max-[600px]:w-dvw max-[600px]:rounded-none data-ending-style:translate-x-8 data-starting-style:translate-x-8',
        bottom:
          'inset-x-2 bottom-2 max-h-[85svh] rounded-2xl max-[600px]:inset-x-0 max-[600px]:bottom-0 max-[600px]:rounded-b-none data-ending-style:translate-y-8 data-starting-style:translate-y-8',
      },
      width: { regular: '', wide: '' },
    },
    compoundVariants: [
      {
        placement: 'center',
        width: 'regular',
        className: 'w-[min(32rem,100%-1.5rem)]',
      },
      {
        placement: 'center',
        width: 'wide',
        className: 'w-[min(44rem,100%-1.5rem)]',
      },
      {
        placement: 'right',
        width: 'regular',
        className: 'w-[min(27.5rem,calc(100vw-1.5rem))]',
      },
      {
        placement: 'right',
        width: 'wide',
        className: 'w-[min(36rem,calc(100vw-1.5rem))]',
      },
    ],
    defaultVariants: { placement: 'center', width: 'regular' },
  },
);

/**
 * A floating lens over the page. A form or a question opens in the middle and
 * is only as tall as it needs. `right` is for reading something beside the page
 * it belongs to, and `bottom` for the phone's menus.
 */
export function SheetContent({
  className,
  children,
  placement = 'center',
  width,
  id,
  initialFocus,
  closeDisabled,
  ...props
}: SheetPrimitive.Popup.Props &
  VariantProps<typeof sheetContentVariants> &
  Readonly<{ closeDisabled?: boolean }>) {
  const { popupId, focusFirstUnlessChosen } = usePopupFocus(id);
  return (
    <SheetPrimitive.Portal>
      <SheetPrimitive.Backdrop className="scrim fixed inset-0 z-50 transition-opacity duration-(--duration-enter) data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
      <SheetPrimitive.Popup
        data-slot="sheet-content"
        data-placement={placement}
        id={popupId}
        initialFocus={initialFocus ?? focusFirstUnlessChosen}
        className={cn(sheetContentVariants({ placement, width }), className)}
        {...props}
      >
        {children}
        {/* Not "Close": many footers have a button with that name. */}
        <SheetPrimitive.Close
          aria-label="Dismiss"
          disabled={closeDisabled}
          className={cn(
            buttonVariants({ variant: 'ghost', size: 'icon-sm' }),
            'absolute top-4 right-4',
          )}
        >
          <XIcon aria-hidden="true" />
        </SheetPrimitive.Close>
      </SheetPrimitive.Popup>
    </SheetPrimitive.Portal>
  );
}

export function SheetHeader({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="sheet-header"
      className={cn('flex shrink-0 flex-col gap-1 px-5 pt-5 pb-4', className)}
      {...props}
    />
  );
}

export function SheetBody({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="sheet-body"
      className={cn(
        'min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5',
        className,
      )}
      {...props}
    />
  );
}

export function SheetFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <DialogFooter
      data-slot="sheet-footer"
      appearance="sheet"
      className={className}
      {...props}
    />
  );
}

export function SheetTitle({
  className,
  ...props
}: SheetPrimitive.Title.Props) {
  return (
    <SheetPrimitive.Title
      data-slot="sheet-title"
      // Clear of the close button beside it.
      className={cn('overlay-title pr-9', className)}
      {...props}
    />
  );
}

export function SheetDescription({
  className,
  ...props
}: SheetPrimitive.Description.Props) {
  return (
    <SheetPrimitive.Description
      data-slot="sheet-description"
      className={cn(
        'mt-1 text-sm leading-relaxed wrap-anywhere text-muted-foreground',
        className,
      )}
      {...props}
    />
  );
}
