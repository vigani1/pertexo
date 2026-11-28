import { subscribeSessionChanges } from '@/features/auth/model/session/sync';
import '@testing-library/jest-dom/vitest';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach } from 'vitest';
import { guardedFetch } from './support/fetch-guard';

// Page tests render the whole app; on a busy machine the first paint can
// take longer than testing-library's 1 s default. One budget for every file.
configure({ asyncUtilTimeout: 3_000 });

// Files without MSW may use loopback for their own local test servers.
globalThis.fetch = guardedFetch;

let stopSession: (() => void) | undefined;
beforeEach(() => {
  if (typeof window !== 'undefined')
    stopSession = subscribeSessionChanges(() => undefined);
});
afterEach(() => {
  stopSession?.();
});
beforeAll(() => {
  if (typeof window !== 'undefined') {
    window.scrollTo = () => undefined;
    globalThis.ResizeObserver = class ResizeObserverMock {
      public disconnect() {
        return undefined;
      }
      public observe() {
        return undefined;
      }
      public unobserve() {
        return undefined;
      }
    };
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: () => null,
    });
  }
});
afterEach(() => {
  cleanup();
});
