import { useEffect, useState } from 'react';
import { describeCoordinatedEvent } from '@/features/trigger-events/public';
import { ResponseOutcome } from '../components/response-outcome';
import { ThankYouMessage } from '../components/thank-you';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import type {
  FormSchemaResponse,
  FormSubmissionResponse,
} from '@pertexo/contracts';
import { Notice } from '@/components/patterns/notices/inline-notice';
import { Button } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button-variants';
import { Skeleton } from '@/components/ui/skeleton';
import { QueryView } from '@/components/patterns/states/query-view';
import { MissingState } from '@/components/patterns/states/missing';
import { isApiError } from '@/lib/api/error';
import { FormResponse } from '../components/form-response';
import type { FormScope } from '../data/forms.api';
import { newUploadSession } from '../data/upload-session';
import { useFormUploadTarget } from '../data/form-uploads.mutations';
import { formQueryOptions } from '../data/forms.queries';
import { useFormSubmission } from '../data/forms.mutations';
function formUnavailable(error: unknown) {
  if (!isApiError(error) || error.problem?.code !== 'form.unavailable')
    return undefined;
  return (
    <MissingState
      title="This form isn’t available"
      description="Its owner may have turned it off or changed the link."
    />
  );
}

export function FormPage({
  scope,
  paused = false,
}: Readonly<{
  scope: FormScope;
  /** A suspended workspace shows its form to members but takes no responses. */
  paused?: boolean;
}>) {
  const query = useQuery(formQueryOptions(scope));
  // One response session per page: its uploads and its submission share it.
  const [session] = useState(newUploadSession);
  const command = useFormSubmission(scope, session, (cause) => {
    if (!isApiError(cause)) return undefined;
    if (cause.problem?.code === 'form.changed')
      return 'This form changed. Reload the latest form before sending your response.';
    if (cause.problem?.code === 'form.unavailable')
      return 'This form is no longer available. Ask its owner for the current link.';
    if (cause.problem?.code === 'form.invalid')
      return 'Check the highlighted response fields before sending again.';
    return undefined;
  });
  async function reload() {
    const loaded = await query.refetch();
    if (loaded.isSuccess) command.reset();
  }
  if (command.data?.accepted)
    return <SubmissionReceipt scope={scope} receipt={command.data} />;
  if (
    command.data !== undefined &&
    'coordinated' in command.data &&
    command.data.status !== 'refused'
  ) {
    const look = describeCoordinatedEvent(command.data);
    return (
      <ResponseOutcome
        title={look.label}
        message={look.detail}
        actions={
          <Button variant="outline" onClick={command.reset}>
            Send another response
          </Button>
        }
      />
    );
  }
  return (
    <QueryView
      query={query}
      resource="The form"
      loading={<Skeleton className="h-72 w-full" />}
      failure={formUnavailable}
    >
      {(schema) => (
        <PublishedForm
          key={schema.versionId}
          command={command}
          schema={schema}
          scope={scope}
          session={session}
          reload={reload}
          paused={paused}
        />
      )}
    </QueryView>
  );
}
function SubmissionReceipt({
  scope,
  receipt,
}: Readonly<{
  scope: FormScope;
  receipt: Extract<FormSubmissionResponse, { accepted: true }>;
}>) {
  useEffect(() => {
    if (receipt.redirectUrl !== undefined)
      window.location.replace(receipt.redirectUrl);
  }, [receipt.redirectUrl]);
  return (
    <ResponseOutcome
      title="Response sent"
      message={<ThankYouMessage message={receipt.thankYouMessage} />}
      actions={<ReceiptLinks scope={scope} receipt={receipt} />}
    />
  );
}
/** Where to go next: the owner's page, or a member's own run. */
function ReceiptLinks({
  scope,
  receipt,
}: Readonly<{
  scope: FormScope;
  receipt: Extract<FormSubmissionResponse, { accepted: true }>;
}>) {
  return (
    <>
      {receipt.redirectUrl === undefined ? null : (
        <a
          href={receipt.redirectUrl}
          rel="noreferrer"
          referrerPolicy="no-referrer"
          className={buttonVariants({ variant: 'primary' })}
        >
          Continue
        </a>
      )}
      {scope.target.kind === 'member' && receipt.runId !== undefined ? (
        <Link
          to="/w/$workspaceId/runs/$runId"
          params={{
            workspaceId: scope.target.workspaceId,
            runId: receipt.runId,
          }}
          className={buttonVariants({ variant: 'outline' })}
        >
          Open run
        </Link>
      ) : null}
    </>
  );
}
type SubmissionCommand = ReturnType<typeof useFormSubmission>;
function PublishedForm({
  command,
  schema,
  scope,
  session,
  reload,
  paused,
}: Readonly<{
  paused: boolean;
  command: SubmissionCommand;
  schema: FormSchemaResponse;
  scope: FormScope;
  session: string;
  reload: () => Promise<void>;
}>) {
  const changed =
    isApiError(command.cause) && command.cause.problem?.code === 'form.changed';
  const { versionId, form } = schema;
  const uploads = useFormUploadTarget(scope, versionId, session);
  const isPublic = scope.target.kind === 'public';
  const heading = (
    <header className="flex min-w-0 flex-col gap-3">
      <h1
        className={
          isPublic
            ? // A public form's title is the whole page's voice.
              'font-display text-4xl leading-[0.98] text-balance wrap-anywhere lg:text-hero'
            : 'font-display text-4xl leading-tight wrap-anywhere [--display-width:80%] sm:text-display'
        }
      >
        {form.title}
      </h1>
      {form.instructions === '' ? null : (
        <p className="whitespace-pre-wrap wrap-anywhere text-muted-foreground">
          {form.instructions}
        </p>
      )}
    </header>
  );
  return (
    <div
      className={
        isPublic
          ? 'flex min-w-0 flex-col gap-6'
          : 'mx-auto flex w-full max-w-2xl flex-col gap-6'
      }
    >
      {isPublic ? null : heading}
      {paused ? (
        <Notice tone="warning">
          This workspace is suspended, so this form can’t take responses until
          it’s reactivated.
        </Notice>
      ) : null}
      <FormResponse
        intro={isPublic ? heading : undefined}
        fields={form.fields}
        serverError={command.cause}
        pending={command.pending}
        disabled={command.uncertain || changed || paused}
        submitLabel="Send response"
        uploads={uploads}
        onSubmit={(values) => command.send({ versionId, values })}
      />
      {command.data?.accepted === false ? (
        <Notice tone="warning">
          {'coordinated' in command.data
            ? describeCoordinatedEvent(command.data).detail
            : 'This workflow is busy. Try again shortly. Your response has not been sent.'}
        </Notice>
      ) : null}
      {command.error === undefined ? null : (
        <Notice
          tone={command.uncertain ? 'warning' : 'destructive'}
          action={formRecoveryAction({ command, changed, reload })}
        >
          {command.error}
        </Notice>
      )}
    </div>
  );
}

function formRecoveryAction({
  command,
  changed,
  reload,
}: Readonly<{
  command: SubmissionCommand;
  changed: boolean;
  reload: () => Promise<void>;
}>) {
  if (command.uncertain)
    return (
      <Button
        type="button"
        variant="outline"
        disabled={command.pending || command.expired}
        onClick={command.retry}
      >
        Retry same response
      </Button>
    );
  if (changed)
    return (
      <Button type="button" variant="outline" onClick={() => void reload()}>
        Reload form
      </Button>
    );
  return undefined;
}
