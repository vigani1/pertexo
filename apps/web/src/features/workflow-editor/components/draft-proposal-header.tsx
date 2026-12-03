import { SparklesIcon, XIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function AssistantHeader({
  titleId,
  pending,
  onClose,
  onShowStep,
}: Readonly<{
  titleId: string;
  pending: boolean;
  onClose: () => void;
  onShowStep: (() => void) | undefined;
}>) {
  return (
    <header className="flex items-start gap-3 px-4.5 pt-4.5 pb-3">
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-md bg-action-soft text-glint [&_svg]:size-4"
      >
        <SparklesIcon />
      </span>
      <div className="min-w-0 flex-1">
        <h2 id={titleId} className="font-heading text-section font-semibold">
          Assistant
        </h2>
        <p className="mt-0.5 text-meta text-muted-foreground">
          It proposes changes to your draft. Nothing changes until you apply
          them.
        </p>
        {onShowStep === undefined ? null : (
          <Button
            type="button"
            size="xs"
            variant="outline"
            onClick={onShowStep}
            className="mt-2"
          >
            View selected step
          </Button>
        )}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Close the assistant"
        disabled={pending}
        onClick={onClose}
      >
        <XIcon aria-hidden="true" />
      </Button>
    </header>
  );
}
