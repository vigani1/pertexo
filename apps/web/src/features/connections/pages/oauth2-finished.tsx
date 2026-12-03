import { oauth2CallbackLandingSchema } from '@pertexo/contracts';
import { Link } from '@tanstack/react-router';
import { useEffect, useMemo } from 'react';
import { buttonVariants } from '@/components/ui/button-variants';
import {
  SystemState,
  SystemStateActions,
  SystemStateDescription,
  SystemStateTitle,
} from '@/components/patterns/states/system';
import {
  landingMessage,
  landingTitle,
  CONSENT_RESULT_CHANNEL,
} from '../model/oauth2-copy';

/**
 * Where a consent ends, in the tab it opened. It reads no data and needs no
 * session: it tells the tab that started consent, tries to close itself, and
 * says how it went if the browser keeps it open.
 */
export function OAuth2FinishedPage({ search }: Readonly<{ search: unknown }>) {
  const landing = useMemo(() => {
    const parsed = oauth2CallbackLandingSchema.safeParse(search);
    return parsed.success ? parsed.data : ({ result: 'invalid' } as const);
  }, [search]);

  useEffect(() => {
    const channel = new BroadcastChannel(CONSENT_RESULT_CHANNEL);
    channel.postMessage(landing);
    channel.close();
    window.close();
  }, [landing]);

  return (
    <main
      id="main"
      className="relative grid min-h-svh place-items-center bg-background px-5"
    >
      <div className="ambient" aria-hidden="true" />
      <SystemState className="relative z-10 items-center text-center">
        <SystemStateTitle>{landingTitle[landing.result]}</SystemStateTitle>
        <SystemStateDescription>
          {landingMessage(landing)}
        </SystemStateDescription>
        {!('connectionId' in landing) ? null : (
          <SystemStateActions className="justify-center">
            <Link
              to="/w/$workspaceId/connections"
              params={{ workspaceId: landing.workspaceId }}
              search={{ connection: landing.connectionId }}
              className={buttonVariants({ variant: 'primary', size: 'lg' })}
            >
              Open this connection
            </Link>
          </SystemStateActions>
        )}
      </SystemState>
    </main>
  );
}
