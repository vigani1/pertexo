import type { ReactNode } from 'react';
import { Wordmark } from '../wordmark';

/**
 * A screen outside the shell with one thing to say: starting, a dead end or
 * the end of a link. The wordmark stands where the sign-in stage keeps it, so
 * the person still sees where they are; `brand={false}` when the content
 * already names Pertexo.
 */
export function FullScreen({
  brand = true,
  children,
}: Readonly<{ brand?: boolean; children: ReactNode }>) {
  return (
    <main
      id="main"
      tabIndex={-1}
      className="relative grid min-h-svh place-items-center overflow-hidden bg-background px-5 text-foreground outline-none"
    >
      <div className="ambient" aria-hidden="true" />
      {brand ? (
        <div className="absolute top-6 left-6 z-10 min-[900px]:top-9 min-[900px]:left-11">
          <Wordmark />
        </div>
      ) : null}
      <div className="relative z-10 w-full">{children}</div>
    </main>
  );
}
