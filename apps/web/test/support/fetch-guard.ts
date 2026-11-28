export const nativeFetch = globalThis.fetch;

const LOOPBACK_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

export function isLoopbackUrl(url: string) {
  return LOOPBACK_HOSTS.has(new URL(url).hostname);
}

export const guardedFetch: typeof fetch = (input, init) => {
  const url = input instanceof Request ? input.url : input.toString();
  if (isLoopbackUrl(url)) return nativeFetch(input, init);
  return Promise.reject(
    new Error(
      `Unmocked network request to ${url}: import test/support/mock-server or stub fetch in this test.`,
    ),
  );
};
