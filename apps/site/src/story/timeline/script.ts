import type { GuideSlug } from '../../content/navigation.ts';
import { STORY_END } from './moments.ts';

/** One thing the orb says, and how long it stays on screen. */
export interface Line {
  readonly from: number;
  readonly to: number;
  /** The recording in public/voice/. */
  readonly voice: number;
  readonly text: string;
  /** The moment shown for this line when the visitor prefers no motion. */
  readonly still: number;
  /** The claim in plain words, and the guide that backs it up. */
  readonly written?: { readonly detail: string; readonly guide: GuideSlug };
}

export const LINES: readonly Line[] = [
  {
    from: 1,
    to: 4.75,
    voice: 1,
    text: "Show me once. I'll do it every time.",
    still: 4.4,
    written: {
      detail:
        'Add steps and join them up: HTTP, email, Slack, PostgreSQL, JavaScript, Python, AI.',
      guide: 'getting-started',
    },
  },
  {
    from: 4.95,
    to: 9.35,
    voice: 10,
    text: "Or just say it. I'll draft it, you decide.",
    still: 8.4,
    written: {
      detail:
        'The assistant proposes the change to your draft. Nothing changes until you apply it.',
      guide: 'authoring-assistant',
    },
  },
  {
    from: 9.5,
    to: 13,
    voice: 2,
    text: "Publish it, and that version's locked. Even from you.",
    still: 11.9,
    written: {
      detail:
        'Every run stays on the version it started with. Keep editing the draft; nothing live moves.',
      guide: 'how-pertexo-works',
    },
  },
  {
    from: 13.925,
    to: 17,
    voice: 3,
    text: 'An order. Changed. Changed again. Finished? Good.',
    still: 15.6,
    written: {
      detail:
        'An order can change in a burst. Turn on Debounce, and only the latest version starts a run.',
      guide: 'event-coordination',
    },
  },
  {
    from: 17.29,
    to: 20.15,
    voice: 4,
    text: "No answer? Rude. I'll try again.",
    still: 18.8,
    written: {
      detail:
        'Up to three tries by default, waiting a little longer each time.',
      guide: 'step-retries',
    },
  },
  {
    from: 21.5,
    to: 22.66,
    voice: 13,
    text: 'Owww.',
    still: 21.75,
  },
  {
    from: 22.68,
    to: 24.75,
    voice: 14,
    text: "Server's down. It happens.",
    still: 22.9,
  },
  {
    from: 24.84,
    to: 26.95,
    voice: 5,
    text: 'Where was I? Ah. Right here.',
    still: 26,
    written: {
      detail:
        'Even if the server crashes mid-run, finished steps are saved. The run carries on from the next one.',
      guide: 'how-pertexo-works',
    },
  },
  {
    from: 27.08,
    to: 29.9,
    voice: 6,
    text: 'This one needs a person. Wake me when they decide.',
    still: 29.7,
    written: {
      detail:
        'Up to 30 days, for a person or for another service to call back, without holding a running slot.',
      guide: 'approvals',
    },
  },
  {
    from: 29.96,
    to: 30.66,
    voice: 16,
    text: 'Oh. Approved. Okay.',
    still: 30.12,
  },
  {
    from: 30.7,
    to: 35.4,
    voice: 12,
    text: "Two hundred items? Fine. I'll be two hundred.",
    still: 33.2,
    written: {
      detail:
        'For each repeats its steps for up to 4,998 items, many at once. Parallel splits a run into up to 16 branches; Merge joins them.',
      guide: 'for-each',
    },
  },
  {
    from: 35.9,
    to: 41.05,
    voice: 11,
    text: 'Here I get to think. With your tools, and your rules.',
    still: 40.05,
    written: {
      detail:
        'An Agent step uses your own model, and only the tools you give it.',
      guide: 'ai-agents',
    },
  },
  {
    from: 41.365,
    to: 44.8,
    voice: 15,
    text: 'Nope. Ask first.',
    still: 42.5,
    written: {
      detail:
        'For every tool that sends or changes something, you choose whether a person must approve it first.',
      guide: 'ai-agents',
    },
  },
  {
    from: 45,
    to: 47.9,
    voice: 7,
    text: 'Done. And I kept the receipts.',
    still: 47.6,
    written: {
      detail:
        'Every step, its data and every attempt. When a run fails, the assistant can explain why.',
      guide: 'runs',
    },
  },
  {
    from: 48.25,
    to: 52.68,
    voice: 8,
    text: "If I'm not sure it went through, I don't guess. I ask.",
    still: 52,
    written: {
      detail:
        'A call that may already have reached the other service is never blindly repeated.',
      guide: 'step-retries',
    },
  },
  {
    from: 52.88,
    to: STORY_END + 1,
    voice: 9,
    text: 'You can run me on your own server. I can start today.',
    still: STORY_END,
  },
];

/** The recording for the greeting on the cover. */
export const GREETING_VOICE = 0;

export interface Chapter {
  readonly label: string;
  readonly from: number;
  /** Where choosing it lands: a moment with something to see. */
  readonly opensAt: number;
}

/** The dots beside the story. Each covers the time up to the next one. */
export const CHAPTERS: readonly Chapter[] = [
  { label: 'Build', from: 0, opensAt: 2.9 },
  { label: 'Draft', from: 4.8, opensAt: 8.3 },
  { label: 'Publish', from: 9.7, opensAt: 11.6 },
  { label: 'Start', from: 12.9, opensAt: 15.5 },
  { label: 'Retry', from: 17, opensAt: 18.7 },
  { label: 'Recover', from: 21.2, opensAt: 25.7 },
  { label: 'Approve', from: 26.9, opensAt: 29.7 },
  { label: 'For each', from: 30.4, opensAt: 33.2 },
  { label: 'Agent', from: 35.8, opensAt: 43.1 },
  { label: 'Inspect', from: 44.9, opensAt: 47.6 },
  { label: 'Uncertain calls', from: 48.2, opensAt: 51.8 },
];
export const CHAPTERS_END = 52.9;
