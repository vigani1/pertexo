import { viewport } from '../camera/viewport.js';
import { RUN_LIST_X, RUN_PANEL_X } from './workflow.js';

const AGENT_ORB_POSITION = [1832, -23],
  PUBLISH_BUTTON = [1020, -163, 134, 34],
  APPROVAL_PANEL = [660, -196, 372, 128],
  DESKTOP_RUN_LIST_ORB = [RUN_LIST_X + 742, 40];
const assistantPromptPosition = () =>
    viewport.portrait ? [1662, -24] : [1752, -150],
  approvalOrbPosition = () => (viewport.portrait ? [656, -232] : [606, -132]);
const runPanelOrbPosition = () =>
    viewport.portrait ? [RUN_PANEL_X + 36, -160] : [RUN_PANEL_X + 62, -126],
  runListOrbPosition = () =>
    viewport.portrait ? [RUN_LIST_X + 322, -168] : DESKTOP_RUN_LIST_ORB,
  orderOrbPosition = () => (viewport.portrait ? [-69, -202] : [-150, -62]);

export {
  AGENT_ORB_POSITION,
  APPROVAL_PANEL,
  PUBLISH_BUTTON,
  approvalOrbPosition,
  assistantPromptPosition,
  orderOrbPosition,
  runListOrbPosition,
  runPanelOrbPosition,
};
