import { useRef, useState, type ComponentProps } from 'react';
import { createPortal } from 'react-dom';
import { WorkflowTestButton } from '@/features/workflow-testing/workflow-testing-views.public';
import type { EditorChrome } from '../components/editor-workspace';

export function useWorkspaceChrome({
  tests,
  onFix,
}: Readonly<{
  tests: ComponentProps<typeof WorkflowTestButton>['tests'];
  onFix: EditorChrome['onFix'];
}>) {
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [issues, setIssues] = useState<Readonly<{ nodeId?: string }>>();
  const issueOpener = useRef<HTMLButtonElement | null>(null);
  const [feedbackTarget, setFeedbackTarget] = useState<HTMLDivElement | null>(
    null,
  );
  const overflowRef = useRef<HTMLButtonElement>(null);
  const chrome: Omit<EditorChrome, 'openProposal'> = {
    overflowRef,
    issueNodeId: issues?.nodeId,
    returnFromIssues: () => {
      const opener = issueOpener.current;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      else overflowRef.current?.focus({ preventScroll: true });
    },
    renderFeedback: (feedback) =>
      feedbackTarget === null ? null : createPortal(feedback, feedbackTarget),
    renderTestAction: (runItems, runPending) => (
      <WorkflowTestButton
        tests={tests}
        runItems={runItems}
        runPending={runPending}
      />
    ),
    shortcutsOpen,
    onShortcutsOpenChange: setShortcutsOpen,
    issuesOpen: issues !== undefined,
    onIssuesOpenChange: (open, opener) => {
      if (open) issueOpener.current = opener ?? null;
      setIssues(open ? {} : undefined);
    },
    onFix: onFix,
  };
  function viewNodeIssues(nodeId: string, opener: HTMLButtonElement) {
    issueOpener.current = opener;
    setIssues({ nodeId });
    requestAnimationFrame(() => {
      document
        .querySelector<HTMLButtonElement>(
          '#editor-issues-lens button[aria-label="Close issues"]',
        )
        ?.focus({ preventScroll: true });
    });
  }
  return { chrome, viewNodeIssues, setFeedbackTarget };
}
