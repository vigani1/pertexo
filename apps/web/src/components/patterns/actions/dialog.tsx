import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useState, type ReactNode } from 'react';
import { XIcon } from 'lucide-react';
import {
  Dialog,
  DialogFooter,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/class-names';

/**
 * A dialog for one action: title and close at the top, the form in the
 * middle, its buttons at the bottom. While the action is in flight the dialog
 * can't be dismissed, so its outcome has one place to appear.
 */
export function ActionDialog({
  title,
  surface = 'dialog',
  description,
  locked,
  onClose,
  footer,
  className,
  children,
}: Readonly<{
  title: string;
  surface?: 'dialog' | 'drawer';
  description: ReactNode;
  locked: boolean;
  onClose: () => void;
  footer: ReactNode;
  className?: string;
  children: ReactNode;
}>) {
  const [drawerOpen, setDrawerOpen] = useState(true);
  if (surface === 'drawer')
    return (
      <Sheet
        open={drawerOpen}
        onOpenChange={(open) => {
          if (!open && !locked) setDrawerOpen(false);
        }}
        onOpenChangeComplete={(open) => {
          if (!open && !drawerOpen) onClose();
        }}
      >
        <SheetContent
          className={className}
          closeLabel="Dismiss drawer"
          closeDisabled={locked}
        >
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
            <SheetDescription>{description}</SheetDescription>
          </SheetHeader>
          <SheetBody className="flex flex-col gap-5">{children}</SheetBody>
          <SheetFooter>{footer}</SheetFooter>
        </SheetContent>
      </Sheet>
    );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !locked) onClose();
      }}
    >
      <DialogContent className={cn('flex flex-col gap-5', className)}>
        <div className="min-w-0 pr-8">
          <DialogTitle className="wrap-anywhere">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </div>
        {children}
        <DialogFooter>{footer}</DialogFooter>
        {/* Last in order, so opening focuses the first field, not Close. */}
        <DialogClose
          disabled={locked}
          render={
            <Button
              variant="ghost"
              size="icon"
              aria-label="Close"
              className="absolute top-4 right-4"
            />
          }
        >
          <XIcon aria-hidden="true" />
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
