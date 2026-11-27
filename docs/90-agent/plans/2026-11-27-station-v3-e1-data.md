---
status: design-intent
task: task-20261127T011637
---

# Station v3 data layer Implementation Plan — group E1

**Goal:** give `/v3` the payload types, the one fetch layer (`getJson`, `usePoll`, `postForm`, `postAnswer`), the hash routes and the page registry that E2's shell and the page groups F, G and H build on.
**Architecture:** `station-ui/src/v3/` is a second app beside v2. `api.ts` is the only place that fetches or posts. It keeps the last ETag and body per path, and one shared timer per path, so the home and the shell reading `now.json` make one request every 3 s. `postForm` adds the nonce from `<meta name="fk-nonce">`, and `postAnswer` posts a gate's `id` and `root` through it. Page groups register their pages through `pages.ts`, which E2's `main.tsx` reads.
**Tech Stack:** React 19.3.1, vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3, TypeScript 7.0.2 `strict`.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md) §3
**Planned at:** cb1e47a67

## Global Constraints

- No new dependency. Every devDependency in `station-ui/package.json` is pinned exact, and this group uses only `react` and, in tests, `@testing-library/react` and `vitest`.
- TypeScript is `strict` with `isolatedModules`, `moduleResolution: bundler`, `jsx: react-jsx`, and the alias `@/*` → `./src/*` (`station-ui/tsconfig.json`). `npm --prefix station-ui run check` (`tsc --noEmit`) must stay clean.
- vitest runs `src/**/*.test.{ts,tsx}` under jsdom with `./src/vitest-setup.ts` (`station-ui/vite.config.ts:106-110`), which runs `cleanup()` after each test. The test file here is `.ts`, so it builds elements with `createElement` rather than JSX.
- v3 never fetches `/station/station-data.js`, and nothing under `src/v3/` imports `@/lib/poll` (it polls that file, `lib/poll.js:33`) or `@/lib/spend` (`factsOf` reads `data.sessions`, :89). Task 1's source scan asserts this over every non-test file in `src/v3/`, so a comment there must not spell the file name either.
- Each file opens with a line-1 comment `// station-ui/src/v3/<file> — <what it is>`, the convention throughout `station-ui/src`.
- `POST /answer` reads the form fields `nonce`, `root`, `id` and `answers` (JSON). It answers 201 on success and 409 when no gate waits (`scripts/station.js:705`, `:716`, `:1547-1557`, `src/lib/answer.js:26-33`). `POST /clear-stale` reads `nonce`, `root` and `force`, and answers JSON when the request's `Accept` names `application/json` (`scripts/station.js:615`, `:1503-1519`). Pages never post directly, only through `api.ts`.
- `types.ts` is the index's `## 共用介面` written as TypeScript, word for word, including `GateSummary.root`.
- An implementer runs only `npm --prefix station-ui exec vitest run src/v3/api.test.ts` and `npm --prefix station-ui run check`, never the full suite.

## Risks

- jsdom might not expose `Response` and `Headers`. This hits Task 1's fake fetch. Task 1 runs its first test before writing `api.ts`, and vitest under Node 22.13+ keeps Node's `Response` global.
- The nonce meta is empty until D's `GET /v3` fills it, and `gate.root` is empty if A or C leave it out. Either one makes `/answer` refuse. This hits Task 1. Its test sets the meta and the root itself, and the posted form is asserted field by field.

## Task 1: types, fetch layer and hash routes

**Files:**
- Modify: `station-ui/src/v3/types.ts` — the TypeScript of every v3 payload, exactly as the index's `## 共用介面` writes it
- Modify: `station-ui/src/v3/api.ts` — `getJson`, `usePoll`, `postForm`, `postAnswer`, `ApiError`, `resetApi`
- Modify: `station-ui/src/v3/route.ts` — `parseV3`, `hrefV3`, `goV3`, `useV3Route`
- Read: `station-ui/src/lib/route.ts` — the v2 hash parser this one mirrors (decode, query after `?`)
- Read: `station-ui/src/lib/answer.js` — `answerBody` (:26), the form `POST /answer` takes
- Read: `scripts/station.js` — `formOf` (:697-708), `/answer` (:1547-1557) and `/clear-stale` (:1503), what the form must carry
- Test: `station-ui/src/v3/api.test.ts`

**Interfaces:**
- Consumes: none
- Produces: `types.ts` exports `Kind`, `By`, `Counts`, `Row`, `GateSummary`, `NowPayload`, `SessionsPage`, `SpendPayload`, `Card`, `TabPayload`
- Produces: `getJson<T>(path: string): Promise<T>`, `usePoll<T>(path: string | null, ms = 3000): { data: T | null, error: string | null, loading: boolean }`, `postForm(path: string, fields: Record<string, string>): Promise<{ ok: boolean, status: number, text: string }>`, `postAnswer(gate: GateSummary, answers: Record<string, string>): Promise<{ ok: boolean, status: number, text: string }>`, `resetApi(): void`, `POLL_MS = 3000`, `class ApiError extends Error { status: number }` in `station-ui/src/v3/api.ts`
- Produces: `type V3Page = 'home' | 'task' | 'list' | 'gate' | 'review' | 'spend'`, `type V3Route = { page: V3Page, id: string | null, query: URLSearchParams }`, `parseV3(hash: string): V3Route`, `hrefV3(page: V3Page, id?: string | null, query?: URLSearchParams | Record<string, string> | null): string`, `goV3(page, id?, query?): void`, `useV3Route(): V3Route` in `station-ui/src/v3/route.ts`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `station-ui/src/v3/api.test.ts` with:

```ts
// station-ui/src/v3/api.test.ts — v3 取資料層與路由（design §3）：ETag、共用輪詢、postForm 的 nonce、postAnswer 的 root、hash 路由、頁註冊。
import { render, screen, waitFor } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';
import { createElement, Fragment } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getJson, postAnswer, postForm, resetApi, usePoll } from './api';
import { hrefV3, parseV3 } from './route';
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

describe('v3 sources', () => {
  it('never name the station data script, lib/poll or lib/spend', () => {
    const dir = __dirname;
    const files = (fs.readdirSync(dir, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
    const bad = files.filter((f) => /station-data|@\/lib\/poll|@\/lib\/spend/.test(fs.readFileSync(path.join(dir, f), 'utf8')));
    expect(files.length).toBeGreaterThan(0);
    expect(bad).toEqual([]);
  });
});
```

2. Run it and watch it fail, on the missing `./api` and `./route`:

```
npm --prefix station-ui exec vitest run src/v3/api.test.ts
```

3. Write `station-ui/src/v3/types.ts`:

```ts
// station-ui/src/v3/types.ts — v3 端點回的形狀，照 2026-11-27-station-v3-index.md 的 ## 共用介面，一字不改。
export type Kind = 'input' | 'output' | 'cacheRead' | 'cacheWrite5m' | 'cacheWrite1h';
export type By = 'task' | 'kind' | 'model' | 'session' | 'stage' | 'agent';
export type Counts = { all: number; live: number; stale: number; down: number };

export type Row = {
  id: string;
  sid8: string;
  root: string;
  project: string;
  task: string;
  state: 'live' | 'stale' | 'down';
  stage: string | null;
  route: string[];
  usd: number | null;
  waitedMs: number | null;
  endedAt: number | null;
  updatedAt: number;
  flags: { stuck: boolean; clash: boolean; gate: boolean; ask: boolean };
  lastAnswer: string | null;
};

export type GateSummary = {
  id: string;
  sid8: string;
  root: string;
  task: string;
  stage: string;
  next: string | null;
  header: string;
  question: string;
  options: { label: string; description: string; recommended: boolean }[];
  plain: { done: string; result: string; decide: string; risk: string } | null;
  askedAt: number;
  basis: { label: string; path: string }[];
  lastAnswer: { text: string; at: number } | null;
};

export type NowPayload = {
  at: number;
  waiting: GateSummary[];
  running: Row[];
  recent: Row[];
  counts: Counts;
  quota: {
    key: string;
    name: string;
    w5: { pct: number | null; resetAt: number | null; lastReadAt: number | null };
    w7: { pct: number | null; resetAt: number | null; runOutAt: number | null };
  }[];
  spend: { today: number; week: number; total30: number; days: { day: string; usd: number; kinds: Record<Kind, number>; models: Record<string, number> }[] };
  landedToday: { n: number; usdPer: number | null };
  stopped: { n: number; oldestId: string | null; oldestMs: number | null };
};

export type SessionsPage = { rows: Row[]; next: string | null; total: number; counts: Counts };

export type SpendPayload = {
  days: 7 | 30 | 90;
  by: By;
  account: string | null;
  total: number;
  avgPerDay: number;
  rows: {
    key: string;
    label: string;
    usd: number;
    pct: number;
    main: number;
    agent: number;
    spark: number[];
    prices: { input: number; output: number; cacheRead: number; cacheWrite5m: number; cacheWrite1h: number } | null;
  }[];
  other: { n: number; usd: number };
  selected: string | null;
  detail: {
    label: string;
    daily: { day: string; usd: number }[];
    kinds: Record<Kind, number>;
    models: Record<string, number>;
    agents: Record<string, number>;
    heat: { stages: string[]; days: string[]; cells: number[][] };
  };
};

export type Card = {
  row: Row;
  stages: { name: string; state: 'done' | 'now' | 'todo'; ms: number | null; usd: number | null; outputs: string[]; decision: string | null }[];
  gate: GateSummary | null;
  notes: string[];
  counts: { files: number; diffLines: number; chat: number; dispatch: number };
};

export type TabPayload =
  | { tab: 'files'; items: { path: string; adds: number; dels: number }[] }
  | { tab: 'diff'; text: string; truncated: boolean }
  | { tab: 'chat'; items: { who: 'user' | 'assistant'; at: number; text: string }[]; truncated: boolean }
  | { tab: 'dispatch'; items: { agent: string; model: string | null; at: number; usd: number | null; desc: string }[] }
  | { tab: 'spend'; spend: SpendPayload };
```

4. Write `station-ui/src/v3/api.ts`:

```ts
// station-ui/src/v3/api.ts — v3 唯一打 fetch、送表單的地方（design §3）：每條路徑記住最後的 ETag 與 body，304 回記住的那份；
// usePoll 同一路徑共用一個計時器，首頁與外框都讀 now.json 也只打一次。不 import lib/poll.js 與 lib/spend.ts。
// postForm 加上 /v3 頁 <meta name="fk-nonce"> 的 nonce（scripts/station.js:705）；postAnswer 用關卡自己的 id 與 root 送 POST /answer（:1547）。
import { useEffect, useReducer } from 'react';
import type { GateSummary } from './types';

export const POLL_MS = 3000;

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const kept = new Map<string, { etag: string; body: unknown }>();

export async function getJson<T>(path: string): Promise<T> {
  const k = kept.get(path);
  const res = await fetch(path, { cache: 'no-store', headers: k ? { 'If-None-Match': k.etag } : {} });
  if (res.status === 304 && k) return k.body as T;
  if (!res.ok) {
    let why = res.statusText || 'HTTP ' + res.status;
    try {
      const j = (await res.json()) as { error?: string };
      if (j && j.error) why = j.error;
    } catch {
      // 不是 JSON：留狀態字
    }
    throw new ApiError(res.status, why);
  }
  const body = (await res.json()) as T;
  const etag = res.headers.get('ETag');
  if (etag) kept.set(path, { etag, body });
  else kept.delete(path);
  return body;
}

type Poller = { data: unknown; error: string | null; loading: boolean; subs: Set<() => void>; timer: ReturnType<typeof setInterval> | null; busy: boolean };
const pollers = new Map<string, Poller>();

async function tick(path: string, p: Poller) {
  // 前一次還沒回來就跳過這一拍，慢的時候請求不疊起來。
  if (p.busy) return;
  p.busy = true;
  try {
    const data = await getJson(path);
    const changed = data !== p.data || p.error !== null || p.loading;
    p.data = data;
    p.error = null;
    p.loading = false;
    if (changed) p.subs.forEach((f) => f());
  } catch (e) {
    // 讀不到時留著上一份 data，外框靠 error 亮「連線中斷」。
    p.error = e instanceof Error ? e.message : String(e);
    p.loading = false;
    p.subs.forEach((f) => f());
  } finally {
    p.busy = false;
  }
}

export function usePoll<T>(path: string | null, ms = POLL_MS): { data: T | null; error: string | null; loading: boolean } {
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    if (!path) return;
    let p = pollers.get(path);
    if (!p) {
      p = { data: null, error: null, loading: true, subs: new Set(), timer: null, busy: false };
      pollers.set(path, p);
    }
    const me = p;
    const sub = () => redraw();
    me.subs.add(sub);
    if (me.timer === null) {
      void tick(path, me);
      me.timer = setInterval(() => void tick(path, me), ms);
    }
    return () => {
      me.subs.delete(sub);
      if (me.subs.size === 0 && me.timer !== null) {
        clearInterval(me.timer);
        me.timer = null;
      }
    };
  }, [path, ms]);
  const p = path ? pollers.get(path) : undefined;
  return p ? { data: p.data as T | null, error: p.error, loading: p.loading } : { data: null, error: null, loading: path !== null };
}

function nonceOf(): string {
  return document.querySelector<HTMLMetaElement>('meta[name="fk-nonce"]')?.content ?? '';
}

// 頁面送的每張表單都走這裡：nonce 在最前面，Accept 要 JSON（/clear-stale 才回 JSON 而不是轉址，scripts/station.js:615）。
export async function postForm(path: string, fields: Record<string, string>): Promise<{ ok: boolean; status: number; text: string }> {
  const form = new URLSearchParams();
  form.set('nonce', nonceOf());
  for (const [k, v] of Object.entries(fields)) form.set(k, v);
  try {
    const res = await fetch(path, { method: 'POST', headers: { Accept: 'application/json' }, body: form });
    return { ok: res.ok, status: res.status, text: await res.text() };
  } catch (e) {
    return { ok: false, status: 0, text: e instanceof Error ? e.message : String(e) };
  }
}

export function postAnswer(gate: GateSummary, answers: Record<string, string>): Promise<{ ok: boolean; status: number; text: string }> {
  return postForm('/answer', { id: gate.id, root: gate.root, answers: JSON.stringify(answers) });
}

// 測試之間清掉記住的 ETag 與計時器。
export function resetApi(): void {
  for (const p of pollers.values()) if (p.timer !== null) clearInterval(p.timer);
  pollers.clear();
  kept.clear();
}
```

5. Write `station-ui/src/v3/route.ts`:

```ts
// station-ui/src/v3/route.ts — v3 的 hash 路由：#/、#/task/<id>、#/list（mockup 的 #/tasks 也算）、#/gate/<id>、#/review、#/review/spend。
// 沒 id 的 task、gate 與認不得的網址都回首頁；? 之後是 query（例如 project）。
import { useEffect, useMemo, useState } from 'react';

export type V3Page = 'home' | 'task' | 'list' | 'gate' | 'review' | 'spend';
export type V3Route = { page: V3Page; id: string | null; query: URLSearchParams };
type Query = URLSearchParams | Record<string, string> | null;

function decode(seg: string): string {
  try {
    return decodeURIComponent(seg);
  } catch {
    return seg;
  }
}

export function parseV3(hash: string): V3Route {
  const raw = hash.replace(/^#/, '');
  const q = raw.indexOf('?');
  const query = new URLSearchParams(q < 0 ? '' : raw.slice(q + 1));
  const [head, a] = (q < 0 ? raw : raw.slice(0, q)).split('/').filter(Boolean).map(decode);
  if ((head === 'task' || head === 'gate') && a) return { page: head, id: a, query };
  if (head === 'list' || head === 'tasks') return { page: 'list', id: null, query };
  if (head === 'review') return { page: a === 'spend' ? 'spend' : 'review', id: null, query };
  return { page: 'home', id: null, query };
}

const PATH: Record<V3Page, string> = { home: '/', list: '/list', review: '/review', spend: '/review/spend', task: '/task/', gate: '/gate/' };

export function hrefV3(page: V3Page, id?: string | null, query?: Query): string {
  const base = page === 'task' || page === 'gate' ? PATH[page] + encodeURIComponent(id ?? '') : PATH[page];
  const s = query ? new URLSearchParams(query).toString() : '';
  return '#' + base + (s ? '?' + s : '');
}

export function goV3(page: V3Page, id?: string | null, query?: Query): void {
  const h = hrefV3(page, id, query);
  if (location.hash !== h) location.hash = h;
}

export function useV3Route(): V3Route {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return useMemo(() => parseV3(hash), [hash]);
}
```

6. Run the test and the type check, and watch both pass:

```
npm --prefix station-ui exec vitest run src/v3/api.test.ts
npm --prefix station-ui run check
```

7. Commit:

```
git add station-ui/src/v3/types.ts station-ui/src/v3/api.ts station-ui/src/v3/route.ts station-ui/src/v3/api.test.ts
git commit -m "feat(station-ui): v3 types, ETag fetch layer, nonce'd forms and hash routes"
```

## Task 2: page registry

**Files:**
- Modify: `station-ui/src/v3/pages.ts` — `registerPage`, `pageOf`, `clearPages`
- Test: `station-ui/src/v3/api.test.ts`

**Interfaces:**
- Consumes: none
- Produces: `type PageView = (props: { id: string | null, query: URLSearchParams }) => JSX.Element`, `registerPage(page: string, component: PageView): void`, `pageOf(page: string): PageView | null`, `clearPages(): void` in `station-ui/src/v3/pages.ts`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Append to `station-ui/src/v3/api.test.ts`:

```ts
import { clearPages, pageOf, registerPage } from './pages';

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
```

2. Run it and watch it fail, on the missing `./pages`:

```
npm --prefix station-ui exec vitest run src/v3/api.test.ts
```

3. Write `station-ui/src/v3/pages.ts`:

```ts
// station-ui/src/v3/pages.ts — v3 的頁註冊：各頁組（home、task、review）在自己的 index.ts 頂層 registerPage，main.tsx 照路由的 page 取。
import type { JSX } from 'react';

export type PageView = (props: { id: string | null; query: URLSearchParams }) => JSX.Element;

const pages = new Map<string, PageView>();

export function registerPage(page: string, component: PageView): void {
  pages.set(page, component);
}

export function pageOf(page: string): PageView | null {
  return pages.get(page) ?? null;
}

// 測試用：清掉已註冊的頁。
export function clearPages(): void {
  pages.clear();
}
```

4. Run the test and the type check, and watch both pass:

```
npm --prefix station-ui exec vitest run src/v3/api.test.ts
npm --prefix station-ui run check
```

5. Commit:

```
git add station-ui/src/v3/pages.ts station-ui/src/v3/api.test.ts
git commit -m "feat(station-ui): v3 page registry"
```

## Coverage

| promise | task |
|---|---|
| `station-ui/vite.config.ts` gains a second lib-mode build into `assets/station-v3/`, with its own outDir, so v2's `emptyOutDir` leaves it alone. The bundle is committed. | group E2 Task 2 (build target and test); the committed bundle is group M's `assets/station-v3/` |
| `station-ui/src/v3/` has its own entry and its own fetch layer, `api.ts`, which keeps an ETag per path and polls every 3 s. It imports neither `lib/poll.js`, which polls station-data.js (:33), nor `lib/spend.ts`'s `factsOf`, which reads data.sessions (:89). | Task 1 (`api.ts`, source scan); the entry `main.tsx` is group E2 Task 2 |
| The shell has three top tabs, 首頁｜任務｜回顧. The bell shows the waiting count and opens a gate drawer. ⌘K searches tasks and files, and it replaces the old Files page. It uses the current `app.css` and `review.css` tokens. | group E2 (Task 2 tabs, bell, tokens; Task 1 gate drawer, ⌘K); Task 1 here gives it `NowPayload`, `usePoll` and the routes |
