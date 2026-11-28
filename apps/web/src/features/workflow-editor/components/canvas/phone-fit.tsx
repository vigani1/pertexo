import { FlowZoomReadout } from '@/components/patterns/flow-zoom-lens';
import { MaximizeIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function PhoneCanvasFit({ onFit }: Readonly<{ onFit: () => void }>) {
  return (
    <div className="pointer-events-auto ml-auto flex shrink-0 items-center gap-2 sm:hidden">
      <FlowZoomReadout />
      <Button
        type="button"
        variant="ghost"
        size="icon-lg"
        className="lens"
        aria-label="Fit workflow to screen"
        onClick={onFit}
      >
        <MaximizeIcon aria-hidden="true" />
      </Button>
    </div>
  );
}
