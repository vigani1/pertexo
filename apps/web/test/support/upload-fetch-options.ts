import { onTestFinished, vi } from 'vitest';

// MSW rebuilds the request at the dispatcher, after fetch applies its options.
export function observeUploadOptions(url: string) {
  const fetch = vi.spyOn(globalThis, 'fetch');
  onTestFinished(() => {
    fetch.mockRestore();
  });
  return () =>
    fetch.mock.calls.flatMap(([input, options]) =>
      input === url && options?.method === 'PUT' ? [options] : [],
    );
}
