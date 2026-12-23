import { CoreOrb, type CoreOrbState } from '@/components/patterns/core/orb';
import { XIcon } from 'lucide-react';
import { cn } from '@/lib/class-names';
import type { TestPhase } from '../../model/connection-health';
import type { ProviderKey } from '../../model/connection-providers';
import { ProviderTile } from '../provider-tile';

const ORB_STATE: Readonly<Record<TestPhase, CoreOrbState>> = {
  idle: 'idle',
  running: 'live',
  ok: 'succeeded',
  failed: 'failed',
  unsure: 'waiting',
};

// One gentle curve from the Core (left) to the provider tile (right).
const FRAYED = 'M0 22 C70 22 90 16 130 16';
const THREAD = `${FRAYED} S200 22 260 22`;

function ThreadStroke({ phase }: Readonly<{ phase: TestPhase }>) {
  switch (phase) {
    case 'idle':
      return (
        <path
          d={THREAD}
          pathLength={100}
          strokeDasharray="1.5 3"
          className="stroke-subtle-foreground/50"
        />
      );
    case 'running':
      return (
        <>
          <path d={THREAD} className="stroke-primary/25" />
          <path
            d={THREAD}
            pathLength={100}
            strokeDasharray="8 24"
            className="stroke-accent-foreground drop-shadow-live motion-safe:animate-[thread-drift_1.1s_linear_infinite]"
          />
        </>
      );
    case 'ok':
      return <path d={THREAD} className="stroke-success" />;
    case 'failed':
      return <path d={FRAYED} className="stroke-destructive" />;
    case 'unsure':
      return (
        <>
          <path d={FRAYED} className="stroke-muted-foreground" />
          <path
            d="M135 16 C180 16 220 22 260 22"
            pathLength={100}
            strokeDasharray="1 6"
            className="stroke-warning motion-safe:animate-blink"
          />
        </>
      );
  }
}

/**
 * The connection test drawn as a thread from Pertexo's Core to the provider:
 * light travels while the test runs, then it ties a knot or frays.
 */
export function TestThread({
  provider,
  phase,
  className,
}: Readonly<{
  provider: ProviderKey;
  phase: TestPhase;
  className?: string;
}>) {
  return (
    <div
      aria-hidden="true"
      data-slot="test-thread"
      data-phase={phase}
      className={cn(
        'relative grid h-28 grid-cols-[3.5rem_minmax(0,1fr)_2.5rem] items-center gap-1 rounded-lg border border-border bg-select/80 px-4 shadow-sm',
        phase === 'running' && 'live-edge',
        className,
      )}
    >
      <CoreOrb state={ORB_STATE[phase]} energy={0.6} className="size-14" />
      <div className="relative min-w-0">
        <svg
          viewBox="0 0 260 44"
          preserveAspectRatio="none"
          className="block h-11 w-full overflow-visible [&_path]:[vector-effect:non-scaling-stroke]"
          fill="none"
          strokeWidth={2}
          strokeLinecap="round"
        >
          <ThreadStroke phase={phase} />
        </svg>
        {phase === 'ok' ? (
          <span className="absolute top-1/2 right-0 size-2 translate-x-1/2 -translate-y-1/2 rounded-full bg-success" />
        ) : null}
        {phase === 'failed' ? (
          <XIcon className="absolute top-4 left-1/2 size-4 -translate-x-1/2 -translate-y-1/2 text-destructive" />
        ) : null}
      </div>
      <ProviderTile provider={provider} size="lg" />
    </div>
  );
}
