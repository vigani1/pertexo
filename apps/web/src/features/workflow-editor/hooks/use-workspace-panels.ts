import { useRef, type RefObject } from 'react';
import type { NodeTestHandle } from '@/features/workflow-testing/workflow-testing-views.public';
import type { EditorChrome } from '../components/editor-workspace';
import { useEditorSession } from '../model/state/context';
import { useAssistantOpening } from './use-assistant-opening';
import type { MobilePanel } from './use-inspector-navigation';
import { useCanvasEditing } from './use-workspace-canvas';

/** Coordinates the editor's nonmodal panels and returns focus when they fold. */
export function useWorkspacePanels({
  testRef,
  chrome,
}: Readonly<{
  testRef: RefObject<NodeTestHandle | null>;
  chrome: Omit<EditorChrome, 'openProposal'>;
}>) {
  const { catalog, editing } = useEditorSession();
  const { actions, canUpdate, paused, flushSave } = editing;
  const { navigation } = actions;
  const canvas = useCanvasEditing({
    definitions: catalog.definitions,
    codeSettings: catalog.codeSettings,
    canUpdate,
    paused,
    actions,
    testRef,
    flushSave,
    onShortcuts: () => {
      chrome.onShortcutsOpenChange(true);
    },
  });
  const { canvasRef, addStep, adding, selection } = canvas;
  const inspectorRef = useRef<HTMLElement>(null);
  const assistant = useAssistantOpening({
    onOpen: () => {
      adding.quickAdd.close();
      navigation.setMobilePanel('none');
    },
    canvasRef,
  });

  function openStepPanel() {
    assistant.showStep();
    navigation.setMobilePanel('inspector');
    requestAnimationFrame(() => {
      inspectorRef.current?.focus({ preventScroll: true });
    });
  }

  function closeStepPanel() {
    navigation.setMobilePanel('none');
    selection.selectNodes([]);
    canvasRef.current?.focus({ preventScroll: true });
  }

  function dismissPanel(target: Element) {
    if (assistant.active) return false;
    if (chrome.issuesOpen) {
      chrome.onIssuesOpenChange(false);
      chrome.returnFromIssues();
      return true;
    }
    const inAddStep = target.closest('#editor-panel-add') !== null;
    if (
      (!addStep.collapsed && inAddStep) ||
      (navigation.mobilePanel === 'add' &&
        inspectorRef.current?.contains(target) !== true)
    ) {
      if (!addStep.collapsed) addStep.toggle();
      navigation.setMobilePanel('none');
      canvasRef.current?.focus({ preventScroll: true });
      return true;
    }
    const inspector = inspectorRef.current;
    if (
      inspector !== null &&
      inspector.getClientRects().length > 0 &&
      getComputedStyle(inspector).visibility === 'visible'
    ) {
      closeStepPanel();
      return true;
    }
    return false;
  }

  return {
    canvas,
    assistant,
    inspectorRef,
    openStepPanel,
    closeStepPanel,
    dismissPanel,
    changeMobilePanel: (panel: MobilePanel) => {
      if (panel === 'inspector') assistant.showStep();
      navigation.setMobilePanel(panel);
    },
    chrome: {
      ...chrome,
      ...assistant.chrome,
      onFix: (target: Parameters<EditorChrome['onFix']>[0]) => {
        assistant.showStep();
        chrome.onFix(target);
      },
    },
  } as const;
}
