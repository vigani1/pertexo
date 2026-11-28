import type { usePublicationReview } from '../../hooks/use-publication-review';
import { Button } from '@/components/ui/button';

function RunVersionNotice({
  expectedVersion,
  loadedName,
  recovering,
}: Readonly<{
  expectedVersion: string | undefined;
  loadedName: string | undefined;
  recovering: boolean;
}>) {
  if (expectedVersion === undefined) return null;
  return (
    <p className="text-sm text-muted-foreground">
      {runVersionDescription({ recovering, loadedName })}
    </p>
  );
}

export function RunPublicationReview({
  expectedVersion,
  loadedName,
  retryAvailable,
  review,
  publicationConflict,
  canReview,
  locked,
}: Readonly<{
  expectedVersion: string | undefined;
  loadedName: string | undefined;
  retryAvailable: boolean;
  review: ReturnType<typeof usePublicationReview>;
  publicationConflict: boolean;
  canReview: boolean;
  locked: boolean;
}>) {
  return (
    <>
      <RunVersionNotice
        expectedVersion={expectedVersion}
        loadedName={loadedName}
        recovering={retryAvailable}
      />
      {review.ready && !retryAvailable ? (
        <p role="status" className="text-sm text-muted-foreground">
          Reviewed current publication ·{' '}
          <span className="break-all font-mono">{review.target}</span>
        </p>
      ) : null}
      {review.waiting ? (
        <p role="status" className="text-sm text-muted-foreground">
          Waiting for the reviewed publication to appear. Case changes and new
          starts stay blocked until the displayed version agrees.
        </p>
      ) : null}
      {(publicationConflict || review.waiting) && canReview ? (
        <Button
          type="button"
          variant="outline"
          disabled={locked}
          onClick={() => void review.review()}
        >
          Read current publication and review copied input
        </Button>
      ) : null}
    </>
  );
}

function runVersionDescription(
  input: Readonly<{
    recovering: boolean;
    loadedName: string | undefined;
  }>,
) {
  const { recovering, loadedName } = input;
  if (recovering)
    return 'Retrying uses the version the first attempt was sent to, never a newer one.';
  return `Runs the version that’s live now${loadedName === undefined ? '' : `, with “${loadedName}”`}. If a newer version is published first, nothing starts.`;
}
