import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { SheetFooter } from '@/components/ui/sheet';

export function ReceiptFooter({
  acknowledgment,
  onDone,
}: Readonly<{
  acknowledgment: string;
  onDone: () => void;
}>) {
  const [stored, setStored] = useState(false);

  return (
    <SheetFooter className="justify-between">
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
    </SheetFooter>
  );
}
