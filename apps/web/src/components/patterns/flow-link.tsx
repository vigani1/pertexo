import { usePrefersReducedMotion } from '@/lib/hooks/use-prefers-reduced-motion';

/** The steady line still shows the route when motion is reduced. */
export function FlowLinkPulse({ path }: Readonly<{ path: string }>) {
  if (usePrefersReducedMotion()) return null;
  return (
    <circle
      r="2.5"
      className="workflow-transfer-marker pointer-events-none fill-glint drop-shadow-live"
      aria-hidden="true"
    >
      <animate
        attributeName="opacity"
        dur="1.2s"
        values="0;1;1;0"
        repeatCount="indefinite"
      />
      <animateMotion dur="1.2s" path={path} repeatCount="indefinite" />
    </circle>
  );
}
