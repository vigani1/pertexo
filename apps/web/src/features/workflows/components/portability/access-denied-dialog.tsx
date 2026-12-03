import { SheetFooter } from '@/components/ui/sheet';
import type { ComponentProps } from 'react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetBody,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

/** Permission changes unmount the owner of private files and reviewed graphs. */
export function PortabilityAccessDeniedDialog({
  operation,
  open = true,
  onClose,
  finalFocus,
}: Readonly<{
  operation: 'import' | 'export';
  open?: boolean;
  onClose: () => void;
  finalFocus?: ComponentProps<typeof SheetContent>['finalFocus'];
}>) {
  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) onClose();
      }}
    >
      <SheetContent closeLabel="Dismiss drawer" finalFocus={finalFocus}>
        <SheetHeader>
          <SheetTitle>
            {operation === 'import' ? 'Import workflow' : 'Export workflow'}
          </SheetTitle>
        </SheetHeader>
        <SheetBody>
          <SheetDescription>
            {operation === 'import'
              ? 'Access changed. The file, preview and retained command have been cleared.'
              : 'Access changed. The reviewed source has been cleared.'}
          </SheetDescription>
        </SheetBody>
        <SheetFooter>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
