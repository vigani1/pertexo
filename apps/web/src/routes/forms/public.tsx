import { useRouteContext } from '@tanstack/react-router';
import { FormPage } from '@/features/forms/pages/published-form';
import { UnavailablePage } from '@/components/patterns/states/unavailable-page';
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
        <p className="font-heading text-lg font-semibold text-muted-foreground">
          Pertexo
        </p>
        {publicForm === null ? (
          <UnavailablePage
            heading="Form"
            title="This form link is incomplete or invalid."
            description="Ask its owner for a current link."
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
