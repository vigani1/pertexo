import { appendBoardElement } from '../board/board-elements.js';

const appendRunawayElement = (className, html) => {
  const e = appendBoardElement(
    'gag ' + className,
    `<svg width="1" height="1">${html}</svg>`,
  );
  return e;
};
const SHARDS = [
  [-1, 0.2, 9],
  [-0.7, -0.8, 7],
  [0.1, -1, 10],
  [0.8, -0.6, 7],
  [1, 0.3, 8],
  [0.4, 0.9, 6],
  [-0.5, 0.9, 8],
];
function createRunawayArtwork() {
  const LEGS = [0, 1].map(
    (i) =>
      `<g class="leg">${[0, 0.12, 0.12].map(() => `<g><path fill="none" stroke="#e8f7fa" stroke-width="4.6" stroke-linecap="round" stroke-linejoin="round"/><path class="shoe" fill="${i ? '#7fd3e3' : '#c3f5ff'}" stroke="#111316" stroke-width="1"/></g>`).join('')}</g>`,
  );
  const runner = appendRunawayElement(
    'runner',
    `<g class="all"><g class="legs far">${LEGS[0]}</g><g class="body"><rect x="-76" y="-27" width="152" height="54" rx="13" fill="#22262b" stroke="#ffffff52" stroke-width="1.2"/><rect x="-66" y="-16" width="32" height="32" rx="8" fill="#00e5ff24"/><g fill="none" stroke="#c3f5ff" stroke-width="1.8" stroke-linecap="round"><path d="M-57-3h14M-57 4h14M-52-8l-2 17M-46-8l-2 17"/></g><text x="-25" y="-2" font-size="13" font-weight="600" fill="#e2e2e6">Slack message</text><text x="-25" y="14" font-size="11.5" fill="#b2bcbf">“On its way!”</text></g><g class="eyes">${[0, 1].map(() => `<g><ellipse rx="8.5" ry="10.5" fill="#fff" stroke="#111316" stroke-width="1.6"/><circle r="3.8" fill="#111316"/></g>`).join('')}</g><g class="legs near">${LEGS[1]}</g><g class="sweat" fill="#c3f5ff">${[0, 1, 2].map(() => '<path d="M0-6Q5 1 0 4Q-5 1 0-6Z"/>').join('')}</g>
<g class="ice"><path d="M-88-34-62-52 12-56 74-47 95-22 90 34 66 62-30 66-78 54-97 12Z" fill="url(#frost)" stroke="#dffaff" stroke-width="1.8" stroke-linejoin="round"/><path d="M-62-52-46-22-97 12M-46-22 30-30 12-56M30-30 95-22M30-30 58 26 90 34M58 26-30 66M-46-22-56 30-78 54M-56 30 58 26" fill="none" stroke="#e9fdff" stroke-opacity=".34" stroke-width="1.1"/><path d="M-80-30-58-46-18-49-64-20ZM40-46 72-40 84-24 62-28ZM-88 14-80 44-66 48-74 16Z" fill="#fff" fill-opacity=".3"/><path d="M-62 57-55 88-46 62ZM-26 66-20 83-13 65ZM22 64 30 96 39 63ZM62 62 67 78 74 54Z" fill="#c3f5ff" fill-opacity=".62"/></g></g>
<g class="stamp"><rect x="-68" y="-15" width="136" height="30" rx="8" fill="#cfbfff" stroke="#111316" stroke-width="1.5"/><text text-anchor="middle" y="5" font-size="14" font-weight="700" fill="#1c1430"></text></g>
<defs><linearGradient id="frost" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#dffaff" stop-opacity=".5"/><stop offset=".5" stop-color="#7fd3e3" stop-opacity=".26"/><stop offset="1" stop-color="#c3f5ff" stop-opacity=".46"/></linearGradient></defs>`,
  );
  // a big rubber arm, a big glove, and a toy ray gun to match. It points left.
  const arm = appendRunawayElement(
    'arm',
    `<g fill="none" stroke-linecap="round"><path stroke="#0b0d0f" stroke-width="21"/><path stroke="#17606c" stroke-width="16.5"/><path stroke="#00e5ff" stroke-opacity=".5" stroke-width="7"/><path stroke="#c3f5ff" stroke-opacity=".85" stroke-width="2.2"/></g>`,
  );
  const INK = 'stroke="#111316" stroke-width="1.9" stroke-linejoin="round"',
    finger = (d, c = '') =>
      `<g class="${c}" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="#111316" stroke-width="17.5"/><path d="${d}" stroke="#e9f8fb" stroke-width="13.7"/></g>`;
  const gun = appendRunawayElement(
    'gun',
    `<g class="turn">${finger('M34-4Q34-26 20-36')}<g class="toy"><path d="M-6-22 18-24 31 40Q32 47 25 47L9 47Q3 47 2 41Z" fill="#7a5fd6" ${INK}/><path d="M-6-16Q-34-14-30 2-26 12-2 8" fill="none" stroke="#111316" stroke-width="7"/><path d="M-6-16Q-34-14-30 2-26 12-2 8" fill="none" stroke="#e2e2e6" stroke-width="3.4"/><path class="trigger" d="M-12-16Q-18-6-13 2" fill="none" stroke="#7fd3e3" stroke-width="4" stroke-linecap="round"/><path d="M2-50 36-76 34-44Z" fill="#7fd3e3" ${INK}/><path d="M-50-41Q-22-60 14-54 42-48 42-33 42-19 12-15-24-11-50-25Z" fill="#b9a2ff" ${INK}/><path d="M-40-43Q-16-54 14-49" fill="none" stroke="#efe9ff" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="-34" r="10" fill="#0b0d0f" ${INK}/><circle cx="12" cy="-34" r="6.6" fill="#00e5ff"/><path d="M-98-38.5H-50V-27.5H-98Z" fill="#e2e2e6" ${INK}/>${[
      [-58, 17],
      [-70, 14.5],
      [-82, 12],
    ]
      .map(
        ([x, r]) =>
          `<ellipse cx="${x}" cy="-33" rx="4" ry="${r}" fill="#7fd3e3" ${INK}/>`,
      )
      .join(
        '',
      )}<circle cx="-102" cy="-33" r="8" fill="#c3f5ff" ${INK}/></g>${finger('M24 32 2 34')}${finger('M24 20-3 21')}${finger('M24 6-5 7')}<g class="pull">${finger('M26-7-12-7')}</g><path d="M14-15Q30-22 42-8 52 6 51 26 47 41 33 41 19 42 17 30 13 8 14-15Z" fill="#e9f8fb"/><path d="M20-15.5Q33-19 42-8 52 6 51 26 47 41 33 41 25 41.6 21 39" fill="none" ${INK} stroke-linecap="round"/><path d="M22 0h9M23 13h8M24 26h7" stroke="#8fb4bb" stroke-width="2" stroke-linecap="round"/><path d="M33 44 55 24Q61 24 63 30L43 51Q35 51 33 44Z" fill="#00e5ff" ${INK}/><path class="flash" d="M-172-33-138-45-154-73-126-54-116-86-107-53-86-68-96-33-86 2-107-13-116 20-126-12-154 7-138-21Z" fill="#dffaff"/></g>`,
  );
  const shot = appendRunawayElement(
    'shot',
    `<g class="ray" stroke-linecap="round" fill="none"><path stroke="#00e5ff" stroke-opacity=".35" stroke-width="15"/><path stroke="#c3f5ff" stroke-width="6"/><path stroke="#fff" stroke-width="2.4"/></g><g class="bits">${SHARDS.map(([, , s]) => `<path d="M0-${s} ${s * 0.6} 0 0 ${s} -${s * 0.5} 0Z" fill="#dffaff"/>`).join('')}</g>`,
  );
  const all = (e, q) => [...e.querySelectorAll(q)],
    artwork = {
      all: runner.querySelector('.all'),
      legs: all(runner, '.leg').map((l) =>
        [...l.children].map((g) => [...g.children]),
      ),
      body: runner.querySelector('.body'),
      eyes: all(runner, '.eyes>g'),
      sweat: all(runner, '.sweat path'),
      ice: runner.querySelector('.ice'),
      stamp: runner.querySelector('.stamp'),
      word: runner.querySelector('.stamp text'),
      turn: gun.querySelector('.turn'),
      toy: gun.querySelector('.toy'),
      pull: gun.querySelector('.pull'),
      arm: all(arm, 'path'),
      flash: gun.querySelector('.flash'),
      ray: all(shot, '.ray path'),
      bits: all(shot, '.bits path'),
    };
  return { runner, arm, gun, shot, artwork };
}

export { SHARDS, createRunawayArtwork };
