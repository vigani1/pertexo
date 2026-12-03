import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { SheetFooter } from '@/components/ui/sheet';

export function ReceiptFooter({
  acknowledgment,
  onDone,
  surface = 'dialog',
}: Readonly<{
  acknowledgment: string;
  onDone: () => void;
  surface?: 'dialog' | 'drawer';
}>) {
  const [stored, setStored] = useState(false);

  const actions = (
    <>
      <label className="flex cursor-pointer items-center gap-2.5 text-sm">
        <Checkbox checked={stored} onCheckedChange={setStored} />
        {acknowledgment}
      </label>
      <Button
        type="button"
        variant="primary"
        disabled={!stored}
        onClick={onDone}
      >
        Done
      </Button>
    </>
  );
  return surface === 'drawer' ? (
    <SheetFooter className="justify-between">{actions}</SheetFooter>
  ) : (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
      {actions}
    </div>
  );
}
