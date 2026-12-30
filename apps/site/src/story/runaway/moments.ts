/**
 * One of the agent's messages would rather not wait for approval. It climbs out
 * from behind its tool, tiptoes, checks that nobody is looking, and bolts. The
 * orb never stops writing.
 */
export const RUNAWAY = {
  peeks: 39.12,
  tiptoes: 39.42,
  looksBack: 39.82,
  revsUp: 40.12,
  bolts: 40.4,
  /** The orb's arm comes out. */
  drawn: 40.62,
  frozen: 41.92,
  stamped: 42.3,
  holstered: 42.56,
  refused: 43.02,
  falls: 43.28,
  gone: 44,
} as const;

export const TOY_FIRED = 41.84;
