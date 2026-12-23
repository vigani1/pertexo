import { useId, type ReactNode } from 'react';
import { CoreOrb } from '@/components/patterns/core/orb';
import { StatusMark } from '@/components/patterns/status/status-mark';
import { cn } from '@/lib/class-names';
import { Wordmark } from '@/components/patterns/wordmark';
import { WAIT_MAXIMUM_SECONDS } from '@pertexo/workflow-model';
import { formatTimeSpan } from '@/lib/format/time';

type StageLayout = 'docked' | 'centered';

// Below 900px the Core is a band above the lens, at most 180px and smaller
// on a short phone so the lens fits without scrolling. Above it,
// `docked` sets the Core in the stage beside the lens: its
// size is capped by the height so it ends above the product facts, and by
// the width left of the lens so the two never collide. `centered` keeps the
// Core as a band above the lens at every size, so the glass never sits on
// its face. The stage stops growing at 120rem, so a very wide screen keeps
// the lens near the Core instead of a screen's width away.
const DOCKED_CORE_POSITION = 'min-[900px]:top-[40%] min-[900px]:left-[34%]';

const CORE_SLOT: Record<StageLayout, string> = {
  docked: cn(
    DOCKED_CORE_POSITION,
    'min-[900px]:absolute min-[900px]:mx-0 min-[900px]:size-[min(18rem,calc(110dvh-26rem),calc(132vw-57.5rem))] min-[900px]:-translate-x-1/2 min-[900px]:-translate-y-1/2',
  ),
  centered: 'min-[900px]:mt-[max(3rem,calc(28dvh-7rem))] min-[900px]:size-52',
};

// The lens's top edge is pinned, so a message appearing or clearing grows
// it downward instead of moving it.
const MAIN_LAYOUT: Record<StageLayout, string> = {
  docked:
    'min-[900px]:min-h-dvh min-[900px]:justify-end min-[900px]:pt-[max(4rem,17dvh)] min-[900px]:pr-14 xl:pr-20',
  centered: 'min-[900px]:pt-2',
};

const FACTS = [
  {
    tone: 'success',
    text: 'Runs pick up where they stopped after crashes and deploys',
  },
  {
    tone: 'success',
    text: 'Every publish is an immutable version you can go back to',
  },
  {
    tone: 'success',
    text: `Waits of up to ${formatTimeSpan(WAIT_MAXIMUM_SECONDS)}, and retries that don’t repeat side effects`,
  },
] as const;

function ProductFacts() {
  // The facts stand beside the lens on a wide screen. Anywhere narrower, or
  // short, they would sit under the form and make sign-in scroll, so they
  // step aside: the page's one job is the lens.
  return (
    <aside
      aria-label="About Pertexo"
      className="relative z-10 mx-auto hidden w-full max-w-[27.25rem] px-4 pt-4 pb-12 min-[900px]:absolute min-[900px]:block min-[900px]:bottom-16 min-[900px]:left-11 min-[900px]:mx-0 min-[900px]:w-auto min-[900px]:max-w-[min(35rem,calc(100vw-34.5rem))] min-[900px]:p-0 min-[900px]:[@media(max-height:40.625rem)]:hidden"
    >
      <p className="font-display text-display md:text-hero leading-[0.92] text-balance [--display-optical-size:96] [--display-width:78%]">
        Workflows that <span className="text-action">finish</span> what they
        start.
      </p>
      <ul className="mt-5 grid gap-2.5 font-mono text-label leading-snug text-muted-foreground">
        {FACTS.map((fact) => (
          <li key={fact.text} className="flex items-start gap-2.5 text-pretty">
            <StatusMark display="mark" tone={fact.tone} className="mt-px" />
            {fact.text}
          </li>
        ))}
      </ul>
    </aside>
  );
}

const INCOMING_THREADS = [
  'M0 40C197 40 255 276 397 357.9',
  'M0 120C197 120 244 296 393.4 364.9',
  'M0 205C197 205 234 323 389.9 373.9',
  'M0 290C197 290 226 355 387.2 384.6',
  'M0 370C197 370 222 387 385.9 395.7',
  'M0 455C197 455 223 423 386.1 407.8',
  'M0 540C197 540 228 457 388 419.3',
  'M0 620C197 620 237 485 390.9 428.9',
] as const;

function IncomingThreads() {
  const fade = useId();
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 470 800"
      preserveAspectRatio="none"
      className={cn(
        DOCKED_CORE_POSITION,
        'pointer-events-none absolute hidden h-[min(78dvh,50rem)] w-[40%] -translate-x-[85%] -translate-y-1/2 text-action min-[900px]:block',
      )}
    >
      <defs>
        <linearGradient id={fade}>
          <stop stopColor="currentColor" stopOpacity="0.12" />
          <stop offset="0.48" stopColor="currentColor" stopOpacity="0.42" />
          <stop offset="0.82" stopColor="currentColor" stopOpacity="0.3" />
          <stop offset="1" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g
        fill="none"
        stroke={`url(#${fade})`}
        strokeWidth="1.3"
        strokeLinecap="round"
      >
        {INCOMING_THREADS.map((path) => (
          <path key={path} d={path} vectorEffect="non-scaling-stroke" />
        ))}
      </g>
    </svg>
  );
}

/**
 * The full-bleed stage shared by sign in, sign up, recovery, migration and
 * invitations: the Core, the wordmark and a
 * glass lens holding the page's one job. `docked` puts the lens on the right
 * with the product facts; `centered` floats it over the Core.
 */
export function AuthStage({
  layout = 'docked',
  children,
}: Readonly<{ layout?: StageLayout; children: ReactNode }>) {
  return (
    // flow-root keeps the centred Core's top margin inside the stage, so it
    // doesn't carry the stage (and the wordmark pinned to it) down with it.
    <div className="relative isolate mx-auto flow-root min-h-dvh max-w-[120rem] overflow-x-clip bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
      >
        <div className="ambient" />
      </div>
      {layout === 'docked' ? <IncomingThreads /> : null}
      <header className="relative z-10 px-6 pt-6 min-[900px]:absolute min-[900px]:top-9 min-[900px]:left-11 min-[900px]:p-0">
        <Wordmark />
      </header>
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none relative mx-auto size-[clamp(4.5rem,calc(100dvh-34rem),11.25rem)]',
          CORE_SLOT[layout],
        )}
      >
        <CoreOrb state="idle" className="size-full" />
      </div>
      <main
        id="main"
        className={cn(
          'relative z-10 flex items-start justify-center px-4 pb-6 min-[900px]:pb-16',
          MAIN_LAYOUT[layout],
        )}
      >
        {children}
      </main>
      {layout === 'docked' ? <ProductFacts /> : null}
    </div>
  );
}
