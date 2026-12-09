import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';
import { runInNewContext } from 'node:vm';
let directory: string;
let worker: string;
beforeAll(() => {
  directory = mkdtempSync(join(tmpdir(), 'awaywell-sw-test-'));
  mkdirSync(join(directory, 'dist/assets'), { recursive: true });
  writeFileSync(join(directory, 'dist/index.html'), '<h1>Awaywell offline</h1>');
  writeFileSync(join(directory, 'dist/assets/app.js'), '/* cached application */');
  execFileSync(process.execPath, [resolve('scripts/build-sw.mjs')], { cwd: directory });
  worker = readFileSync(join(directory, 'dist/sw.js'), 'utf8');
});
afterAll(() => rmSync(directory, { recursive: true, force: true }));
function harness() {
  const listeners: Record<string, (event: Record<string, unknown>) => void> = {};
  const removed: string[] = [];
  const host = 'https://example.test/awaywell/';
  const cache = new Map([
    [host + 'index.html', '<h1>Awaywell offline</h1>'],
    [host + 'assets/app.js', '/* cached application */'],
  ]);
  runInNewContext(worker, {
    URL,
    self: {
      location: new URL(host + 'sw.js'),
      addEventListener: (name: string, callback: (typeof listeners)[string]) => {
        listeners[name] = callback;
      },
      skipWaiting: async () => {},
      clients: { claim: async () => {} },
    },
    caches: {
      match: async (
        request: { url?: string; mode?: string } | URL,
        options?: { ignoreVary?: boolean },
      ) => {
        const url = request instanceof URL ? request.href : request.url!;
        // Reproduce a host's Vary: Origin response: the install request had no
        // Origin header, while a browser module request uses CORS mode.
        if (!(request instanceof URL) && request.mode === 'cors' && !options?.ignoreVary)
          return undefined;
        return cache.has(url) ? new Response(cache.get(url)) : undefined;
      },
      keys: async () => ['awaywell-static-old', 'another-app-cache'],
      delete: async (key: string) => {
        removed.push(key);
        return true;
      },
      open: async () => ({ addAll: async () => {}, put: async () => {} }),
    },
    fetch: async () => {
      throw new Error('Network unavailable');
    },
  });
  function request(path: string, mode = 'cors') {
    let response: Promise<Response> | undefined;
    listeners.fetch({
      request: { method: 'GET', url: path, mode },
      respondWith: (p: Promise<Response>) => {
        response = p;
      },
    });
    return response;
  }
  return { request, listeners, removed, host };
}
describe('production offline shell', () => {
  it('serves cached module scripts even when the origin Vary header differs', async () => {
    const h = harness();
    expect(await (await h.request(h.host + 'assets/app.js')!).text()).toBe(
      '/* cached application */',
    );
  });
  it('serves the cached entry point when navigation has no network', async () => {
    const h = harness();
    expect(await (await h.request(h.host, 'navigate')!).text()).toContain('Awaywell offline');
  });
  it('never intercepts third-party weather or booking requests', () => {
    const h = harness();
    expect(h.request('https://api.open-meteo.com/v1/forecast')).toBeUndefined();
  });
  it('removes only this app’s obsolete static caches', async () => {
    const h = harness();
    let finished: Promise<void> | undefined;
    h.listeners.activate({
      waitUntil: (p: Promise<void>) => {
        finished = p;
      },
    });
    await finished;
    expect(h.removed).toEqual(['awaywell-static-old']);
  });
});
