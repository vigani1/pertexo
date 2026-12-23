import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { useState, type ComponentProps, type ReactNode } from 'react';

/**
 * A window for one action: title and close at the top, the form in the
 * middle, its buttons at the bottom. While the action is in flight it can't be
 * dismissed, so its outcome has one place to appear.
 */
export function ActionDialog({
  title,
  description,
  locked,
  onClose,
  footer,
  width,
  children,
}: Readonly<{
  title: string;
  description: ReactNode;
  locked: boolean;
  onClose: () => void;
  footer: ReactNode;
  width?: ComponentProps<typeof SheetContent>['width'];
  children: ReactNode;
}>) {
  const [open, setOpen] = useState(true);
  return (
    <Sheet
      open={open}
      onOpenChange={(next) => {
        if (!next && !locked) setOpen(false);
      }}
      onOpenChangeComplete={(next) => {
        if (!next && !open) onClose();
      }}
    >
      <SheetContent width={width} closeDisabled={locked}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </SheetHeader>
        <SheetBody className="flex flex-col gap-5">{children}</SheetBody>
        <SheetFooter>{footer}</SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
