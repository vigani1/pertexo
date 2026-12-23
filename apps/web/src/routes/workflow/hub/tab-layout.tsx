import type { ReactNode } from 'react';

/** The workflow tab keeps the same frame while its content loads. */
export function WorkflowHubTabLayout({
  bar,
  notices,
  children,
}: Readonly<{
  bar: ReactNode;
  notices?: ReactNode;
  children: ReactNode;
}>) {
  return (
    <div className="flex h-[calc(100svh-5rem)] flex-col md:h-svh">
      <div className="relative z-30 px-3 pt-3">{bar}</div>
      {/* Each notice brings its own space, so one that floats takes none. */}
      {notices === undefined ? null : (
        <div className="px-3 *:mt-3">{notices}</div>
      )}
      {/* The canvas's own box: moving between Build and the other tabs
          changes what is inside the panel, never where the panel is. The
          page scrolls inside it, so no scrollbar narrows the bar. */}
      <div
        data-workflow-hub-surface
        className="m-3 min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain rounded-2xl border border-border/80 bg-card/35 p-4 sm:p-6"
      >
        <div className="mx-auto w-full max-w-7xl">{children}</div>
      </div>
    </div>
  );
}
