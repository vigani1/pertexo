import { PlusIcon, WorkflowIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyActions,
  EmptyDescription,
  EmptyMedia,
  EmptyTitle,
} from '@/components/patterns/states/empty';
import { ExampleCards } from '../templates/example-cards';

/**
 * An empty workspace: an invitation to weave the first
 * workflow, blank or from one of the ready-made examples.
 */
export function WorkflowListEmpty({
  canCreate,
  onStartBlank,
  onChooseExample,
  startingExample,
}: Readonly<{
  canCreate: boolean;
  onStartBlank: () => void;
  onChooseExample: (templateId: string) => void;
  startingExample: string | undefined;
}>) {
  if (!canCreate)
    return (
      <Empty>
        <EmptyMedia>
          <WorkflowIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle>No workflows yet</EmptyTitle>
        <EmptyDescription>
          Workflows appear here once someone who can build creates one. Ask a
          builder or an admin to set up the first.
        </EmptyDescription>
      </Empty>
    );
  return (
    <section aria-labelledby="workflows-empty-title" className="flex flex-col">
      <Empty>
        <EmptyMedia>
          <WorkflowIcon aria-hidden="true" />
        </EmptyMedia>
        <EmptyTitle id="workflows-empty-title">
          Weave your first workflow
        </EmptyTitle>
        <EmptyDescription>
          A workflow starts from a trigger, such as a webhook, a schedule or a
          click, and runs its steps in order. Start blank, or from an example.
        </EmptyDescription>
        <EmptyActions>
          <Button type="button" variant="primary" onClick={onStartBlank}>
            <PlusIcon aria-hidden="true" data-icon="inline-start" />
            New workflow
          </Button>
        </EmptyActions>
      </Empty>
      <ExampleCards
        layout="cards"
        starting={startingExample}
        onChoose={onChooseExample}
      />
    </section>
  );
}
