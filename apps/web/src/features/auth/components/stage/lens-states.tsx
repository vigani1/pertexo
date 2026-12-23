import { QueryView } from '@/components/patterns/states/query-view';
import type { AuthenticationCapabilitiesResponse } from '@pertexo/contracts';
import { useQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { AuthLens, AuthLensFooter, AuthLensTitle } from './auth-lens';
import { Notice } from '@/components/patterns/notices/inline-notice';
import type { ApiClient } from '@/lib/api/client';
import { authenticationCapabilitiesQueryOptions } from '../../data/auth.queries';

/**
 * The lens while Pertexo checks which sign-in methods are available. The
 * page's title is already real; only what depends on the answer shimmers.
 */
export function LensLoading({
  label,
  title,
}: Readonly<{ label: string; title: string }>) {
  return (
    <AuthLens pending aria-labelledby="lens-loading-title">
      <AuthLensTitle id="lens-loading-title">{title}</AuthLensTitle>
      {/* The form's own shape: a subtitle, two labelled fields, the
          command and the footer line, so the card keeps its height when
          the form arrives. */}
      <div role="status" className="mt-2 flex flex-col">
        <span className="sr-only">{label}</span>
        <Skeleton className="h-3 w-56" />
        <div className="mt-6 flex flex-col gap-4">
          {[0, 1].map((field) => (
            <div key={field} className="flex flex-col gap-2">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton
                shape="control"
                className="h-8.5 w-full pointer-coarse:h-10"
              />
            </div>
          ))}
          <Skeleton
            shape="control"
            className="mt-1 h-8.5 w-full pointer-coarse:h-10"
          />
        </div>
        <Skeleton className="mx-auto mt-6 h-2.5 w-48" />
      </div>
    </AuthLens>
  );
}

/** A dead end with one honest sentence and, when it may help, a retry. */
export function LensUnavailable({
  id,
  title,
  children,
  onRetry,
  retrying = false,
  footer,
}: Readonly<{
  id: string;
  title: string;
  children: ReactNode;
  onRetry?: (() => void) | undefined;
  retrying?: boolean;
  footer?: ReactNode;
}>) {
  return (
    <AuthLens pending={retrying} aria-labelledby={id}>
      <AuthLensTitle id={id}>{title}</AuthLensTitle>
      <Notice tone="warning" className="mt-5">
        {children}
      </Notice>
      {onRetry === undefined ? null : (
        <Button
          type="button"
          variant="default"
          className="mt-5 w-full"
          disabled={retrying}
          onClick={onRetry}
        >
          Try again
        </Button>
      )}
      {footer}
    </AuthLens>
  );
}

/**
 * Password sign-up, recovery and reset: the loading lens while Pertexo reads
 * which sign-in methods it offers, a dead end with the way back to sign in
 * (and a retry when the read failed) when passwords can't be used here, and
 * otherwise `children` with the capabilities.
 */
export function PasswordCapabilityGate({
  apiClient,
  id,
  title,
  loadingLabel,
  unavailable,
  children,
}: Readonly<{
  apiClient: ApiClient;
  id: string;
  title: string;
  loadingLabel: string;
  /** Why the page can't be used, e.g. "Password reset is not available right now." */
  unavailable: string;
  children: (capabilities: AuthenticationCapabilitiesResponse) => ReactNode;
}>) {
  const capabilities = useQuery(
    authenticationCapabilitiesQueryOptions(apiClient),
  );
  const unavailableLens = (
    retry?: Readonly<{ retrying: boolean; retry: () => void }>,
  ) => (
    <LensUnavailable
      id={id}
      title={title}
      retrying={retry?.retrying ?? false}
      {...(retry === undefined ? {} : { onRetry: retry.retry })}
      footer={
        <AuthLensFooter>
          <Link to="/login">Back to sign in</Link>
        </AuthLensFooter>
      }
    >
      {unavailable}
    </LensUnavailable>
  );
  return (
    <QueryView
      query={capabilities}
      resource="Sign-in options"
      loading={<LensLoading title={title} label={loadingLabel} />}
      error={(failed) => unavailableLens(failed)}
    >
      {(options) =>
        options.password.enabled ? children(options) : unavailableLens()
      }
    </QueryView>
  );
}
