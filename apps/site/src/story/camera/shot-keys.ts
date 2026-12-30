import { RUN_LIST_X, RUN_PANEL_X } from '../workflow/workflow.ts';

/** `[x, y, zoom]`: the place on the board the camera looks at. */
type Framing = readonly [x: number, y: number, zoom: number];

function cameraKey(
  time: number,
  [x, y, zoom]: Framing,
  [tilt, turn, roll]: readonly [tilt: number, turn: number, roll: number],
  [phoneX, phoneY, phoneZoom]: Framing,
) {
  return { time, x, y, zoom, tilt, turn, roll, phoneX, phoneY, phoneZoom };
}

// The camera glides through these shots without stopping.
export const CAMERA_KEYS = [
  // the cover
  cameraKey(0, [880, 90, 0.62], [58, -14, -3], [700, 60, 0.42]),
  cameraKey(0.6, [820, 80, 0.72], [50, -12, -2], [640, 60, 0.45]),
  // down with the orb onto the board
  cameraKey(1.05, [640, 60, 0.86], [48, -10, -1.5], [330, 50, 0.6]),
  cameraKey(1.75, [640, 40, 0.94], [30, -14, -1], [220, 40, 0.9]),
  cameraKey(2.5, [360, 40, 1.25], [12, 20, 1], [160, 30, 1.1]),
  // riding along the wires
  cameraKey(3.05, [330, 34, 1.5], [9, 29, 1], [190, 34, 1.12]),
  cameraKey(3.6, [690, 44, 1.45], [8, 31, 0], [640, 44, 1.1]),
  cameraKey(4.05, [1190, 60, 1.3], [8, 27, 0], [1130, 60, 1]),
  cameraKey(4.5, [1590, 56, 1.38], [8, 26, 0], [1460, 60, 1]),
  // the assistant drafts the change
  cameraKey(5.2, [1690, -128, 1.16], [2, 12, 0], [1828, -120, 0.95]),
  cameraKey(6.4, [1720, -122, 1.18], [1, 3, 0], [1832, -112, 0.98]),
  cameraKey(7.15, [1790, -112, 1.2], [2, -8, -0.5], [1840, -104, 0.98]),
  cameraKey(7.75, [1790, -112, 1.26], [2, -6, 0], [1832, -104, 0.99]),
  cameraKey(8.8, [1690, -134, 1.28], [1, 5, 0], [1828, -130, 1]),
  cameraKey(9.12, [1686, -134, 1.28], [1, 4, 0], [1824, -130, 1]),
  cameraKey(9.7, [830, 0, 0.92], [2, 4, 0], [1000, -40, 0.95]),
  // in on the publish button, and out
  cameraKey(10.6, [1010, -120, 1.65], [5, -17, 1], [990, -120, 1.08]),
  cameraKey(11.3, [1025, -124, 1.85], [3, -13, 0.5], [1000, -124, 1.14]),
  cameraKey(12.2, [790, -10, 0.92], [6, 0, 0], [981, -90, 0.97]),
  cameraKey(13, [60, -34, 1.17], [7, -19, -1.5], [62, -26, 0.78]),
  cameraKey(13.75, [84, -30, 1.27], [4, 9, 0], [70, -24, 0.84]),
  // follow the order in
  cameraKey(14.45, [-34, -4, 1.66], [4, 23, 0], [5, -14, 1]),
  cameraKey(15.2, [90, 12, 1.85], [4, 17, 0], [80, 10, 1.1]),
  cameraKey(16, [330, 20, 1.85], [4, 22, 0], [330, 30, 1.12]),
  cameraKey(16.7, [384, 66, 1.55], [1, -7, 0], [388, 62, 1.04]),
  // the retry
  cameraKey(17.2, [356, 30, 2], [2, -12, -1.6], [374, 50, 1.08]),
  cameraKey(17.9, [372, 100, 1.6], [0, -9, 0], [388, 72, 1.02]),
  cameraKey(18.7, [362, 84, 1.7], [1, -2, 0], [386, 68, 1.04]),
  cameraKey(20.3, [402, 112, 1.5], [0, 5, 0], [396, 72, 1.02]),
  // the lights go; find its place again
  cameraKey(21.3, [640, 36, 1.62], [2, 10, 0], [640, 34, 1.12]),
  cameraKey(22, [560, 84, 1.5], [5, 6, 2.5], [540, 80, 1.1]),
  cameraKey(22.85, [430, 96, 1.62], [3, -4, 1], [440, 90, 1.15]),
  cameraKey(23.8, [446, 112, 2.45], [2, 3, -2], [440, 112, 1.6]),
  cameraKey(24.3, [444, 110, 2.5], [2, 2, -1], [440, 112, 1.6]),
  cameraKey(24.95, [190, 20, 1.5], [3, -14, 0], [160, 14, 1.1]),
  cameraKey(25.4, [430, 14, 1.55], [3, -6, 0], [420, 14, 1.1]),
  cameraKey(25.9, [600, 28, 1.9], [4, -16, 0], [612, 24, 1.2]),
  cameraKey(26.3, [650, 14, 1.5], [2, -4, 0], [660, 10, 1.08]),
  // the approval
  cameraKey(27.2, [690, -84, 1.9], [2, 20, 0], [772, -38, 1.04]),
  cameraKey(28.9, [840, -54, 1.6], [2, 9, 0], [772, -38, 1.05]),
  cameraKey(29.8, [930, -104, 1.98], [2, -11, 0], [772, -44, 1.06]),
  cameraKey(30.45, [900, 2, 1.46], [4, 16, 0], [880, 0, 1.04]),
  // one becomes two hundred
  cameraKey(31, [1040, -34, 1.28], [5, -18, -1], [1130, -60, 1]),
  cameraKey(31.75, [1046, -42, 1.32], [2, -8, 0], [1134, -60, 1.02]),
  cameraKey(32.35, [1052, -24, 1.36], [3, 6, 0], [1134, -34, 1.05]),
  cameraKey(33, [1056, -6, 1.18], [10, 20, 2], [1134, 0, 0.96]),
  cameraKey(33.9, [1062, 16, 1.32], [4, -13, -1], [1136, 26, 1.02]),
  cameraKey(34.7, [1190, 64, 1.3], [3, 8, 0], [1210, 34, 1.06]),
  // the agent, and what gets away from it
  cameraKey(35.4, [1510, 54, 1.42], [5, 25, 0], [1480, 40, 1.08]),
  cameraKey(36.4, [1840, 52, 1.5], [7, -13, 0], [1832, 30, 1.02]),
  cameraKey(37.45, [1824, 110, 1.5], [3, 8, 0], [1832, 76, 1]),
  cameraKey(38.2, [1800, 134, 1.54], [1, 3, 0], [1832, 96, 1]),
  cameraKey(39.05, [1838, -14, 1.25], [2, -7, 0], [1812, -14, 0.86]),
  cameraKey(40.3, [1800, -20, 1.25], [1, 3, 0], [1804, -6, 0.86]),
  cameraKey(41.7, [1772, -34, 1.27], [1, 6, 0], [1796, -4, 0.86]),
  cameraKey(43.3, [1806, -34, 1.29], [1, 2, 0], [1804, -10, 0.87]),
  cameraKey(44.6, [2150, 34, 1.55], [5, 23, 0], [2120, 40, 1.06]),
  // the finished run, then every run
  cameraKey(
    45.5,
    [RUN_PANEL_X + 330, -10, 1.16],
    [3, 20, 0],
    [RUN_PANEL_X + 178, 42, 1],
  ),
  cameraKey(
    46.6,
    [RUN_PANEL_X + 400, 22, 1.07],
    [0, 4, 0],
    [RUN_PANEL_X + 178, 42, 1],
  ),
  cameraKey(
    47.7,
    [RUN_PANEL_X + 400, 22, 1.11],
    [0, -5, 0],
    [RUN_PANEL_X + 178, 42, 1],
  ),
  cameraKey(
    48.7,
    [RUN_LIST_X + 430, 14, 1],
    [5, -12, 0],
    [RUN_LIST_X + 190, 25, 0.95],
  ),
  cameraKey(
    49.8,
    [RUN_LIST_X + 440, 2, 1.02],
    [1, -2, 0],
    [RUN_LIST_X + 190, 25, 0.95],
  ),
  cameraKey(
    50.7,
    [RUN_LIST_X + 640, 14, 1.36],
    [2, -15, 0],
    [RUN_LIST_X + 215, -20, 1.08],
  ),
  cameraKey(
    51.8,
    [RUN_LIST_X + 480, 24, 1.09],
    [0, -6, 0],
    [RUN_LIST_X + 190, 43, 0.95],
  ),
  cameraKey(
    52.7,
    [RUN_LIST_X + 470, 22, 1.11],
    [0, -3, 0],
    [RUN_LIST_X + 190, 43, 0.95],
  ),
  // back to the cover
  cameraKey(
    54.4,
    [RUN_LIST_X + 900, -40, 0.7],
    [46, 16, 4],
    [RUN_LIST_X + 500, 0, 0.5],
  ),
  cameraKey(
    55.3,
    [RUN_LIST_X + 900, -40, 0.7],
    [46, 16, 4],
    [RUN_LIST_X + 500, 0, 0.5],
  ),
];
