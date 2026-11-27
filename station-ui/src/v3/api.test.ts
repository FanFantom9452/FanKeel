// station-ui/src/v3/api.test.ts — v3 取資料層與路由（design §3）：ETag、共用輪詢、postForm 的 nonce、postAnswer 的 root、hash 路由、頁註冊。
import { act, render, screen, waitFor } from '@testing-library/react';
import { createRoot } from 'react-dom/client';
import fs from 'node:fs';
import path from 'node:path';
import { createElement, Fragment, useEffect, useLayoutEffect } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getJson, postAnswer, postForm, resetApi, usePoll } from './api';
import { clearPages, pageOf, registerPage } from './pages';
import { goV3, hrefV3, parseV3, useV3Route } from './route';
import type { GateSummary } from './types';

type Reply = { status?: number; body?: unknown; etag?: string };
// 依網址回覆的假 fetch；mock.calls 留著每次的 url 與 init。
function fakeFetch(route: (url: string) => Reply) {
  const f = vi.fn(async (input: RequestInfo | URL, _init?: RequestInit) => {
    const r = route(String(input));
    const status = r.status ?? 200;
    const body = status === 304 || r.body === undefined ? null : JSON.stringify(r.body);
    return new Response(body, { status, headers: r.etag ? { ETag: r.etag } : {} });
  });
  vi.stubGlobal('fetch', f);
  return f;
}
const sentHeaders = (f: ReturnType<typeof fakeFetch>, i: number) => new Headers(f.mock.calls[i][1]?.headers);
const sentForm = (f: ReturnType<typeof fakeFetch>, i: number) => Object.fromEntries(new URLSearchParams(String(f.mock.calls[i][1]?.body)));

function withNonce(value: string) {
  const meta = document.createElement('meta');
  meta.name = 'fk-nonce';
  meta.content = value;
  document.head.append(meta);
  return () => meta.remove();
}

const gate = (id: string, root: string): GateSummary => ({
  id,
  sid8: id.slice(0, 8),
  root,
  task: '改首頁',
  stage: 'design',
  next: 'plan',
  header: 'Design→Plan',
  question: '要走哪條？',
  options: [{ label: 'Go (Recommended)', description: '照設計走', recommended: true }],
  plain: null,
  askedAt: 1,
  basis: [],
  lastAnswer: null,
});

beforeEach(() => resetApi());
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('api.ts', () => {
  it('keeps the ETag per path and returns the kept body on 304', async () => {
    let n = 0;
    const f = fakeFetch(() => (n++ === 0 ? { body: { at: 1 }, etag: 'W/"a"' } : { status: 304 }));
    const first = await getJson<{ at: number }>('/station/v3/now.json');
    const again = await getJson<{ at: number }>('/station/v3/now.json');
    expect(again).toBe(first);
    expect(sentHeaders(f, 0).get('If-None-Match')).toBeNull();
    expect(sentHeaders(f, 1).get('If-None-Match')).toBe('W/"a"');
  });

  it('throws the error line of a 404, with its status', async () => {
    fakeFetch(() => ({ status: 404, body: { error: 'no such session' } }));
    await expect(getJson('/station/v3/s/x/card')).rejects.toThrow('no such session');
    await expect(getJson('/station/v3/s/x/card')).rejects.toMatchObject({ status: 404 });
  });

  it('two components polling one path share one request', async () => {
    const f = fakeFetch(() => ({ body: { at: 2 }, etag: 'W/"b"' }));
    function Probe() {
      const { data } = usePoll<{ at: number }>('/station/v3/now.json');
      return createElement('span', null, data ? 'at ' + data.at : 'wait');
    }
    render(createElement(Fragment, null, createElement(Probe), createElement(Probe)));
    await waitFor(() => expect(screen.getAllByText('at 2')).toHaveLength(2));
    expect(f).toHaveBeenCalledTimes(1);
  });

  it('a component whose first fetch lands between its render and its effect still ends loaded', async () => {
    // 決定性：B 用 createRoot 在 act 外以預設優先權畫出，passive effect 是下一個排程任務；
    // 中間的 microtask 會跑完，所以在 B 的 layout effect 裡 resolve 抓取，tick 就在 B 的 effect 之前完成。
    let release: () => void = () => {};
    const gateP = new Promise<void>((r) => (release = r));
    let parsed = false;
    vi.stubGlobal('fetch', vi.fn(async () => {
      await gateP;
      return { status: 200, ok: true, statusText: 'OK', headers: new Headers(), json: async () => ((parsed = true), { at: 7 }) };
    }));
    const Probe = ({ id }: { id: string }) => {
      const { data } = usePoll<{ at: number }>('/station/v3/now.json');
      return createElement('span', { id }, data ? 'at ' + data.at : 'wait');
    };
    render(createElement(Probe, { id: 'a' }));
    let parsedAtEffect = false;
    const B = () => {
      useLayoutEffect(() => release(), []);
      useEffect(() => {
        parsedAtEffect = parsed;
      }, []);
      return createElement(Probe, { id: 'b' });
    };
    const host = document.body.appendChild(document.createElement('div'));
    const env = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    const was = env.IS_REACT_ACT_ENVIRONMENT;
    env.IS_REACT_ACT_ENVIRONMENT = false;
    const root = createRoot(host);
    try {
      root.render(createElement(B));
      await waitFor(() => expect(host.textContent).toBe('at 7'), { timeout: 1000 });
      expect(parsedAtEffect).toBe(true);
    } finally {
      await act(async () => root.unmount());
      env.IS_REACT_ACT_ENVIRONMENT = was;
      host.remove();
    }
  });

  it('postForm adds the page nonce, asks for JSON and keeps the status', async () => {
    const done = withNonce('n0');
    const f = fakeFetch(() => ({ status: 200, body: { cleared: 2, refused: [] } }));
    const r = await postForm('/clear-stale', { root: 'F:\\ws' });
    done();
    expect(r).toMatchObject({ ok: true, status: 200 });
    expect(String(f.mock.calls[0][0])).toBe('/clear-stale');
    expect(f.mock.calls[0][1]?.method).toBe('POST');
    expect(sentHeaders(f, 0).get('Accept')).toBe('application/json');
    expect(sentForm(f, 0)).toEqual({ nonce: 'n0', root: 'F:\\ws' });
  });

  it('postAnswer posts the gate id, the gate root and the answers as JSON', async () => {
    const done = withNonce('n1');
    const f = fakeFetch(() => ({ status: 201, body: 'ok' }));
    const r = await postAnswer(gate('s1', 'F:\\ws'), { '要走哪條？': 'Go (Recommended)' });
    done();
    expect(r).toMatchObject({ ok: true, status: 201 });
    expect(String(f.mock.calls[0][0])).toBe('/answer');
    expect(sentForm(f, 0)).toEqual({ nonce: 'n1', root: 'F:\\ws', id: 's1', answers: JSON.stringify({ '要走哪條？': 'Go (Recommended)' }) });
  });

  it('a refused answer is not ok and keeps the status', async () => {
    fakeFetch(() => ({ status: 409, body: 'no gate is waiting' }));
    expect(await postAnswer(gate('s9', 'F:/ws'), { q: 'a' })).toMatchObject({ ok: false, status: 409 });
  });

  it('a network failure is status 0, not a throw', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }));
    expect(await postForm('/clear-stale', { root: 'F:/ws' })).toEqual({ ok: false, status: 0, text: 'Failed to fetch' });
  });
});

describe('route.ts', () => {
  it.each([
    ['', 'home', null],
    ['#/', 'home', null],
    ['#/task/abc', 'task', 'abc'],
    ['#/list', 'list', null],
    ['#/tasks', 'list', null],
    ['#/gate/abc', 'gate', 'abc'],
    ['#/review', 'review', null],
    ['#/review/spend', 'spend', null],
    ['#/task', 'home', null],
    ['#/nope', 'home', null],
  ])('%s is %s', (hash, page, id) => {
    const r = parseV3(hash);
    expect([r.page, r.id]).toEqual([page, id]);
  });

  it('hrefV3 writes what parseV3 reads, query included', () => {
    const h = hrefV3('task', 'a b', { project: 'F:/ws' });
    expect(h).toBe('#/task/a%20b?project=F%3A%2Fws');
    const r = parseV3(h);
    expect([r.page, r.id, r.query.get('project')]).toEqual(['task', 'a b', 'F:/ws']);
    expect(hrefV3('spend')).toBe('#/review/spend');
    expect(hrefV3('home')).toBe('#/');
  });
});

describe('route hook', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    location.hash = '';
  });

  it('useV3Route re-renders with the new route on hashchange', async () => {
    location.hash = '#/list';
    const Probe = () => createElement('span', null, useV3Route().page);
    render(createElement(Probe));
    expect(screen.getByText('list')).toBeTruthy();
    await act(async () => {
      location.hash = '#/review';
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    });
    expect(screen.getByText('review')).toBeTruthy();
  });

  it('goV3 sets the hash hrefV3 writes and leaves an equal hash alone', () => {
    location.hash = '';
    goV3('task', 'a b', { project: 'F:/ws' });
    expect(location.hash).toBe(hrefV3('task', 'a b', { project: 'F:/ws' }));
    const writes: string[] = [];
    let hash = hrefV3('home');
    vi.stubGlobal('location', {
      get hash() {
        return hash;
      },
      set hash(v: string) {
        writes.push(v);
        hash = v;
      },
    });
    goV3('home');
    expect(writes).toEqual([]);
    goV3('list');
    expect(writes).toEqual(['#/list']);
  });
});

describe('v3 sources', () => {
  it('never name the station data script, lib/poll or lib/spend', () => {
    const dir = __dirname;
    const files = (fs.readdirSync(dir, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
    const bad = files.filter((f) => /station-data|@\/lib\/poll|@\/lib\/spend/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
    expect(files.length).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  });
});

describe('pages.ts', () => {
  it('keeps what a page group registers and nothing else', () => {
    clearPages();
    const Home = () => createElement('p', null, 'home');
    registerPage('home', Home);
    expect(pageOf('home')).toBe(Home);
    expect(pageOf('spend')).toBeNull();
  });

  it('a later registration of the same page wins, and clearPages empties it', () => {
    clearPages();
    const A = () => createElement('p', null, 'a');
    const B = () => createElement('p', null, 'b');
    registerPage('list', A);
    registerPage('list', B);
    expect(pageOf('list')).toBe(B);
    clearPages();
    expect(pageOf('list')).toBeNull();
  });
});
