import { useState } from 'react';

/** The size of the tested step’s inline output, shown on that step. */
export function useCanvasEffects() {
  const [testOutputBytes, setTestOutputBytes] = useState<
    ReadonlyMap<string, number>
  >(() => new Map());
  return {
    testOutputBytes,
    recordTestOutput: (nodeId: string, outputBytes: number | undefined) => {
      setTestOutputBytes((current) => {
        const next = new Map(current);
        if (outputBytes === undefined) next.delete(nodeId);
        else next.set(nodeId, outputBytes);
        return next;
      });
    },
  } as const;
}
