import { SPLIT } from '../orb/orb-layout.js';
import { PUBLISH_BUTTON } from './workflow-layout.js';
import { CARD_WIDTH, PLACE_DRAFT, workflowCards } from './workflow.js';

// waves of light over the board: when, from where, how long, how far, how strong. The first one brings the steps up.
const LIGHT_WAVES = [
    [1.05, 112, 30, 1.35, 2100, 1],
    [PLACE_DRAFT, 1832, 30, 1.2, 1100, 0.8],
    [11.08, PUBLISH_BUTTON[0] + 67, 40, 1.3, 1900, 0.6],
    [25.84, 640, 30, 1.3, 1700, 0.9],
    [SPLIT, 1134, -20, 1.1, 1000, 0.8],
  ],
  cardRevealTime = (n) =>
    n === workflowCards[6]
      ? PLACE_DRAFT
      : 1.05 + (Math.hypot(n.x + CARD_WIDTH / 2 - 112, n.y - 0) / 2100) * 1.35;
// how far each connection is lit, and how strongly; and the plain line under it

export { LIGHT_WAVES, cardRevealTime };
