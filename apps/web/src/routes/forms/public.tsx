import { useRouteContext } from '@tanstack/react-router';
import { Wordmark } from '@/components/patterns/wordmark';
import { FormPage } from '@/features/forms/pages/published-form';
import { MissingState } from '@/components/patterns/states/missing';
export function PublicFormRoute() {
  const { publicForm } = useRouteContext({ from: '/forms/$publicId' });
  return (
    // The root layout's "Skip to content" link lands here.
    <main
      id="main"
      tabIndex={-1}
      className="min-h-dvh bg-background px-5 py-10 text-foreground sm:px-10 lg:px-14"
    >
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 md:gap-18">
        <Wordmark size="header" />
        {publicForm === null ? (
          <MissingState
            title="This form link doesn’t work"
            description="Part of it may be missing. Ask whoever sent it for a new one."
          />
        ) : (
          <FormPage
            key={
              publicForm.target.kind === 'public'
                ? `${publicForm.target.publicId}:${publicForm.target.authority}`
                : `${publicForm.target.userId}:${publicForm.target.workspaceId}:${publicForm.target.workflowId}`
            }
            scope={publicForm}
          />
        )}
      </div>
    </main>
  );
}
