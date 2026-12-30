import { camera } from '../camera/view.ts';
import { stage } from '../elements.ts';
import { renderRunaway } from '../runaway/runaway.ts';
import { isPrepainting } from '../timeline/clock.ts';
import { positionWorkflow } from '../workflow/workflow.ts';
import { renderAgent } from './agent.ts';
import { renderApproval, renderPassingDays } from './approval.ts';
import { renderAssistant } from './assistant.ts';
import { board } from './board-part.ts';
import { renderIteration } from './iteration.ts';
import { layoutBoard } from './layout.ts';
import { renderOrderUpdates } from './order-updates.ts';
import { renderOutage, renderSavedLabels } from './outage.ts';
import { renderPublishing } from './publishing.ts';
import { renderRetry } from './retry.ts';
import { renderRunList, renderRunPanel } from './runs.ts';
import { renderStepPicker } from './step-picker.ts';
import { renderSteps } from './steps.ts';

/** Puts every part of the board as it is at this moment. */
export function renderBoard() {
  stage.classList.toggle('early', isPrepainting());
  positionWorkflow();
  layoutBoard();
  board.style.transform = camera.matrix.toString();
  renderSteps();
  renderAssistant();
  renderAgent();
  renderPublishing();
  renderOrderUpdates();
  renderStepPicker();
  renderIteration();
  renderPassingDays();
  renderRetry();
  renderApproval();
  renderRunPanel();
  renderRunList();
  renderOutage();
  renderRunaway();
  renderSavedLabels();
}
