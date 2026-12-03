import * as webStreams from 'node:stream/web';
import { BroadcastChannel } from 'node:worker_threads';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { BLOCKED_FETCH_MESSAGE, BLOCKED_XHR_MESSAGE, blockNetwork } from './network-stub';
import { restoreMockedProps } from './prop-mock';

type Server = ReturnType<typeof import('msw/node').setupServer>;

function request(url: string): Promise<string> {
  const xhr = new XMLHttpRequest();

  return new Promise<string>((resolve) => {
    xhr.addEventListener('load', () => resolve(`load ${xhr.status} ${xhr.responseText}`));
    xhr.addEventListener('error', () => resolve(`error ${xhr.status} ${xhr.statusText}`));
    xhr.open('GET', url);
    xhr.send();
  });
}

// MSW 3 answers happy-dom's own fetch and XHR with a network error even without blockNetwork, so
// there only the hand-off is checked; the responses are checked under jsdom.
const servesResponses = !navigator.userAgent.includes('HappyDOM');

let server: Server;

// MSW reads the web-stream globals (missing under jsdom) and `BroadcastChannel` (missing under
// happy-dom) while it is imported, so they go in before a dynamic import.
beforeAll(async () => {
  const globals: Record<string, unknown> = { ...webStreams, BroadcastChannel };

  for (const name of Object.keys(globals).filter((key) => !(key in globalThis))) {
    vi.stubGlobal(name, globals[name]);
  }

  const [{ HttpResponse, http }, { setupServer }] = await Promise.all([import('msw'), import('msw/node')]);

  server = setupServer(
    // jsdom's XHR enforces CORS against its own `localhost` origin.
    http.get('https://api.example.test/user', () => HttpResponse.json({ id: 1 }, { headers: { 'access-control-allow-origin': '*' } })),
    http.all('*', () => HttpResponse.error()),
  );
});

afterAll(() => {
  vi.unstubAllGlobals();
});

beforeEach(() => {
  blockNetwork();
});

afterEach(() => {
  restoreMockedProps();
});

describe('blockNetwork next to MSW setupServer', () => {
  let interceptedFetch: typeof fetch;
  let interceptedXhr: typeof XMLHttpRequest;
  const { open, send } = XMLHttpRequest.prototype;

  beforeAll(() => {
    server.listen({ onUnhandledFrame: 'error' });
    interceptedFetch = globalThis.fetch;
    interceptedXhr = globalThis.XMLHttpRequest;
  });

  afterEach(() => {
    server.resetHandlers();
  });

  afterAll(() => {
    server.close();
  });

  it('leaves fetch and XMLHttpRequest to the interceptor', () => {
    expect(globalThis.fetch).toBe(interceptedFetch);
    expect(globalThis.XMLHttpRequest).toBe(interceptedXhr);
    expect(XMLHttpRequest.prototype.open).toBe(open);
    expect(XMLHttpRequest.prototype.send).toBe(send);
  });

  it.runIf(servesResponses)('lets a handled fetch reach its handler', async () => {
    const response = await fetch('https://api.example.test/user');

    await expect(response.json()).resolves.toEqual({ id: 1 });
  });

  it.runIf(servesResponses)('lets a handled XMLHttpRequest reach its handler', async () => {
    await expect(request('https://api.example.test/user')).resolves.toBe('load 200 {"id":1}');
  });

  it.runIf(servesResponses)('leaves a request the handlers miss to the catch-all, offline', async () => {
    await expect(fetch('https://cdn.example.test/sprite.svg')).rejects.toThrow('fetch failed');
    await expect(request('https://cdn.example.test/sprite.svg')).resolves.toBe('error 0 ');
  });
});

describe('blockNetwork after server.close()', () => {
  it('blocks fetch and XMLHttpRequest again, naming the URL', async () => {
    await expect(fetch('https://api.example.test/user')).rejects.toThrow(`${BLOCKED_FETCH_MESSAGE} — GET https://api.example.test/user.`);
    await expect(request('https://api.example.test/user')).resolves.toBe(
      `error 0 ${BLOCKED_XHR_MESSAGE} — GET https://api.example.test/user blocked. Stub it in this test, or blockNetwork({ xhr: 'empty' }) if nothing reads the reply.`,
    );
  });
});
