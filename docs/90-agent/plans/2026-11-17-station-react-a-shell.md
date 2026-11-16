---
status: design-intent
last_verified: 2026-11-17
---

# Station React — A shell Implementation Plan

**Goal:** 給所有頁組一套共用的 hash 路由、fetch 入口與樣式 token，把 Shell 的側欄改成 mockup.html 的導覽（全部連到 `#/…`），首頁只留「等你回答」。
**Architecture:** `station-ui/src/lib/route.ts` 是純函式（`parseRoute`／`hrefOf` 互為反函式）加上各頁共用的 `PageProps` 型別；`station-ui/src/lib/fetch.ts` 包三種讀寫，永遠回 `Got<T>`、不丟例外。`Shell.tsx` 只多一個 `current?: PageKey`，側欄是一棵固定的 `NAV` 樹，連結全由 `hrefOf` 寫；`Home.tsx` 拿掉在跑與花費兩區。路由接到 App 是 W 組的事，這組不動 `App.tsx`。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`tsc --noEmit`）、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、tailwindcss 4.3.5、lucide-react 1.72.0、shadcn `Button`（`station-ui/src/components/ui/button.tsx`）。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- 依賴版本照 `station-ui/package.json` 原樣（`react` 19.3.1、`typescript` 7.0.2、`vitest` 5.1.0、`lucide-react` 1.72.0、`tailwindcss` 4.3.5）；不加任何依賴——CONTRIBUTING.md「Maintenance — nothing is added that has to be kept working afterward: no new dependency」。
- `station-ui/tsconfig.json`：`strict: true`、`allowJs: true`、`checkJs: false`、`paths: { "@/*": ["./src/*"] }`；`npm run check` 是 `tsc --noEmit`，`npm test` 是 `vitest run`，兩個都要在 `station-ui/` 綠。
- vitest 設定在 `station-ui/vite.config.ts`：`environment: 'jsdom'`、`setupFiles: ['./src/vitest-setup.ts']`；`include` 現在是 `['src/**/*.test.tsx']`（`:64`），Task 1 第一步改成 `['src/**/*.test.{ts,tsx}']`（index 共用介面 `vite.config.ts` 列），`route.test.ts`、`fetch.test.ts` 與之後各組的 `.test.ts` 才會被 `vitest run` 收進來；其餘設定不動。
- root 的 `npm test`（`node --test`）也要綠：`tests/station-v2-model.test.js:119-122` 斷言 `PAGES` 的 href，Task 2 改 `PAGES` 時同一個 commit 跟著改。
- 每個 task 只跑自己的測試：`cd station-ui && npx vitest run <file>`；整套由 parent 跑。
- `station-ui/src/lib/model.js` 是 Node 直接 `import()` 的 ESM（`tests/station-v2-model.test.js:11`，root `package.json` engines `node >=22.13`）：這個檔不能 `import` 任何 `.ts`，型別只寫在 JSDoc 註解裡。
- 不重建 `assets/station-v2/`（只有 W 組重建）；不改 `App.tsx`、`main.tsx`（W 組的）。
- 介面文字寫繁體中文，照 mockup 的字；只用邏輯屬性（`ms-`、`ps-`、`border-e`、`text-start`），使用者的文字加 `dir="auto"`（`Shell.tsx:1-6` 的規矩）。
- 點擊區：列至少 `min-h-9`，coarse pointer 下 `pointer-coarse:min-h-11`；狀態轉換 `duration-150`；呼吸燈 `[animation-iteration-count:3]`（沿用 `Shell.tsx:17,40`）。
- 缺值畫 `Missing`（灰色 `—`，aria-label「沒有資料」，`station-ui/src/components/BlockState.tsx:8`），不寫 0。
- 升版、TODO 關閉在 land 做，不在這組。

## Risks

- （給別組的註記，這組不改）`station-ui/src/lib/palette.js:52` 對 `p.key !== 'now'` 的頁標「舊版」，`PAGES` 改成新 key 之後 ⌘K 每一頁都會標「舊版」；`palette.js` 歸 H1 組（index 共用介面 `palette.js` 列），拿掉這個提示是 H1 的事 — Task 2 — 不改 `palette.js`；`tests/station-v2-palette.test.js` 只斷言分組標題與執行中的 href，不看 hint，所以 H1 之前不會紅；回報裡寫出這一條交給 H1。
- `#/p/<pkey>/…` 之後每一段都留在 `parts`（`#/p/k/x` 是 `['k', 'x']`），G 組的 `Project` 只認 `parts[1] === 'todo'`，其他第二段要當沒有分頁 — Task 1 — `route.test.ts` 釘住 `#/p/fankeel/x` → `['fankeel', 'x']`，讓 G 照形狀寫，不在路由層吞掉。
- 預設 `fetchImpl` 直接寫成 `fetch` 會在瀏覽器以未綁定的 `this` 呼叫而丟 `Illegal invocation` — Task 1 — 預設值是 `(input, init) => globalThis.fetch(input, init)`，測試以 `vi.stubGlobal('fetch', …)` 驗不帶 `fetchImpl` 的呼叫。
- TypeScript 7.0.2 對 JS 檔裡 JSDoc `import('./route').PageKey` 的支援不保證 — Task 2 — `Shell.test.tsx` 裡把 `p.key` 斷言成 `PageKey`（`as PageKey`），不靠 JSDoc 推型別；`npm run check` 綠才算數。
- `Shell.test.tsx` 用 `readFileSync(new URL('../index.css', import.meta.url))` 讀 CSS，依賴 vitest 給 `import.meta.url` 一個 `file://` 網址 — Task 2 — 先跑那一條；不是 `file:` 時改用 `path.resolve(__dirname, '../index.css')`（vitest 預設注入 `__dirname`，`--injectCjsGlobals` 預設 true）。
- App.tsx 在 W 之前仍把 `running`、`stopped`、`spend` 傳給 `Home`，並自己畫 `<h1>現在</h1>` — Task 3 — Home 把三個選填 props 型別設成 `unknown` 照收不讀，自己不畫 h1，`App.test.tsx` 只靠 `data-block="home-waiting"` 與 `data-action="open-gate"`，兩者都保留。

## Task 1: route.ts、fetch.ts，vitest 收 .test.ts

**Files:**
- Modify: `station-ui/src/lib/route.ts` — 新檔：`PageKey`、`Route`、`StationData`、`PageProps`、`parseRoute`、`hrefOf`
- Modify: `station-ui/vite.config.ts` — 只改 `test.include`（`:64`）
- Modify: `station-ui/src/lib/fetch.ts` — 新檔：`Got<T>`、`getJson`、`getText`、`getScript`、`postForm`
- Read: `station-ui/src/lib/poll.js` — `Load` 型別（JSDoc typedef，`:8`）
- Read: `station-ui/src/lib/model.js` — `Session` typedef（`:7-10`）、`parseStation`（`:27`）
- Test: `station-ui/src/lib/route.test.ts`
- Test: `station-ui/src/lib/fetch.test.ts`

**Interfaces:**
- Consumes: `Session`（JSDoc typedef，`station-ui/src/lib/model.js:7-10`）；`Load`（`station-ui/src/lib/poll.js:8`）
- Produces: `export type PageKey = 'home' | 'live' | 'session' | 'gate' | 'sessions' | 'list' | 'spend' | 'projects' | 'project' | 'docs' | 'weekly' | 'settings'`；`export type Route = { page: PageKey; parts: string[]; query: URLSearchParams }`；`export function parseRoute(hash: string): Route`；`export function hrefOf(page: PageKey, ...parts: string[]): string`；`export type StationData = { sessions: Session[]; nonce?: string; [key: string]: unknown }`；`export type PageProps = { data: StationData | null; load: Load; now: number; route: Route; go(hash: string): void; reload(): void; openGate(id: string): void }`；`export type Got<T> = { ok: true; data: T } | { ok: false; status: number; why: string }`；`export function getJson<T>(url: string, fetchImpl?: typeof fetch): Promise<Got<T>>`；`export function getText(url: string, fetchImpl?: typeof fetch): Promise<Got<string>>`；`export function getScript<T>(url: string, global: string, fetchImpl?: typeof fetch): Promise<Got<T>>`；`export function postForm(url: string, fields: Record<string, string>, fetchImpl?: typeof fetch): Promise<Got<string>>`。`why` 是回應文字第一行，空的時候是 `'HTTP <status>'`。#/s/<id>/<tab>… 的 parts 是 [id, …其後每一段]，所以 #/s/<id>/report/survey 是 [id, 'report', 'survey']；只有剛好 #/s/<id>/gate 是 gate 頁。#/p/<pkey>/… 也保留其後每一段（#/p/k/todo 是 ['k', 'todo']）；hash 裡 ? 之後的部分進 query（#/docs?path=a.md 的 query.get('path') 是 'a.md'）。getScript 只讀單一句 window.<global> = <json>;（station-data.js 的寫法），兩句的 session detail 回 not <global>，B1 改用 getText；三個 GET 都 cache: 'no-store'；預設 fetchImpl 在呼叫時才讀 globalThis.fetch。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. In `station-ui/vite.config.ts`, inside `test: { … }`, replace the line `    include: ['src/**/*.test.tsx'],` with:

```ts
    include: ['src/**/*.test.{ts,tsx}'],
```

2. Write the failing test. In `station-ui/src/lib/route.test.ts`, write:

```ts
import { describe, expect, it } from 'vitest';
import { hrefOf, parseRoute } from './route';
import type { PageKey } from './route';

const CASES: [string, PageKey, string[]][] = [
  ['', 'home', []],
  ['#', 'home', []],
  ['#/', 'home', []],
  ['#/live', 'live', []],
  ['#/s/1f5af144', 'session', ['1f5af144']],
  ['#/s/1f5af144/talk', 'session', ['1f5af144', 'talk']],
  ['#/s/1f5af144/report/survey', 'session', ['1f5af144', 'report', 'survey']],
  ['#/s/1f5af144/gate', 'gate', ['1f5af144']],
  ['#/sessions', 'sessions', []],
  ['#/list', 'list', []],
  ['#/spend', 'spend', []],
  ['#/spend/quota7', 'spend', ['quota7']],
  ['#/spend/quota5h', 'spend', ['quota5h']],
  ['#/projects', 'projects', []],
  ['#/p/fankeel', 'project', ['fankeel']],
  ['#/p/fankeel/todo', 'project', ['fankeel', 'todo']],
  ['#/p/fankeel/todo/station-101', 'project', ['fankeel', 'todo', 'station-101']],
  ['#/docs', 'docs', []],
  ['#/docs/prose', 'docs', ['prose']],
  ['#/weekly', 'weekly', []],
  ['#/weekly/2026-11-14', 'weekly', ['2026-11-14']],
  ['#/settings', 'settings', []],
];

describe('parseRoute', () => {
  it.each(CASES)('%s is %s %j', (hash, page, parts) => {
    const r = parseRoute(hash);
    expect([r.page, r.parts]).toEqual([page, parts]);
  });
  it('anything else is home', () => {
    for (const h of ['#/nope', '#/s', '#/s/', '#/p', '#/days', '#home-waiting', 'garbage']) expect(parseRoute(h).page).toBe('home');
  });
  it('a tab it does not know on spend or docs is the plain page; a project keeps every later segment', () => {
    expect(parseRoute('#/spend/x').parts).toEqual([]);
    expect(parseRoute('#/docs/x').parts).toEqual([]);
    expect(parseRoute('#/p/fankeel/x').parts).toEqual(['fankeel', 'x']);
    expect(parseRoute('#/p/k/todo').parts).toEqual(['k', 'todo']);
  });
  it('a query after the path is read apart from the parts', () => {
    const r = parseRoute('#/docs?path=docs%2F03-decisions%2Fa.md&q=x');
    expect([r.page, r.parts]).toEqual(['docs', []]);
    expect(r.query.get('path')).toBe('docs/03-decisions/a.md');
    expect(r.query.get('q')).toBe('x');
    const d = parseRoute('#/docs?path=a.md');
    expect([d.page, d.parts, d.query.get('path')]).toEqual(['docs', [], 'a.md']);
    expect(parseRoute('#/p/k/todo?id=station-101').parts).toEqual(['k', 'todo']);
    expect(parseRoute('#/live').query.toString()).toBe('');
  });
  it('a broken escape is kept as written', () => {
    expect(parseRoute('#/s/a%zz').parts).toEqual(['a%zz']);
  });
});

describe('hrefOf', () => {
  it('is the inverse of parseRoute for every page', () => {
    for (const [hash, page, parts] of CASES) {
      if (hash === '' || hash === '#') continue;
      expect(hrefOf(page, ...parts)).toBe(hash);
    }
  });
  it('encodes each part, so an id with / # or ? comes back whole', () => {
    const h = hrefOf('session', 'eeee/f#1?x');
    expect(h).toBe('#/s/eeee%2Ff%231%3Fx');
    expect(parseRoute(h).parts).toEqual(['eeee/f#1?x']);
    expect(parseRoute(hrefOf('gate', 'a/b')).parts).toEqual(['a/b']);
  });
});
```

3. In `station-ui/src/lib/fetch.test.ts`, write:

```ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getJson, getScript, getText, postForm } from './fetch';

const reply = (body: string, status = 200) => vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => new Response(body, { status }));
const down = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit): Promise<Response> => {
  throw new TypeError('Failed to fetch');
});
const as = (f: unknown) => f as typeof fetch;

afterEach(() => vi.unstubAllGlobals());

describe('getJson', () => {
  it('reads JSON and asks the browser not to cache', async () => {
    const f = reply('{"a":1}');
    expect(await getJson<{ a: number }>('/x.json', as(f))).toEqual({ ok: true, data: { a: 1 } });
    expect(f.mock.calls[0][0]).toBe('/x.json');
    expect(f.mock.calls[0][1]?.cache).toBe('no-store');
  });
  it('a refusal carries its status and the first line of the body', async () => {
    expect(await getJson('/x', as(reply('not waiting\n  at stack', 409)))).toEqual({ ok: false, status: 409, why: 'not waiting' });
    expect(await getJson('/x', as(reply('', 500)))).toEqual({ ok: false, status: 500, why: 'HTTP 500' });
  });
  it('a network failure is status 0, why network', async () => {
    expect(await getJson('/x', as(down))).toEqual({ ok: false, status: 0, why: 'network' });
  });
  it('a 200 that is not JSON says so', async () => {
    expect(await getJson('/x', as(reply('<html>')))).toEqual({ ok: false, status: 200, why: 'not json' });
  });
});

describe('getText', () => {
  it('hands back the body as it came, no-store; a refusal and a network failure the way getJson tells them', async () => {
    const f = reply('a = 1;\nb = 2;\n');
    expect(await getText('/station/detail/a.js', as(f))).toEqual({ ok: true, data: 'a = 1;\nb = 2;\n' });
    expect(f.mock.calls[0][1]?.cache).toBe('no-store');
    expect(await getText('/x', as(reply('gone', 404)))).toEqual({ ok: false, status: 404, why: 'gone' });
    expect(await getText('/x', as(down))).toEqual({ ok: false, status: 0, why: 'network' });
  });
  it('with no fetchImpl it reads the global fetch at call time', async () => {
    vi.stubGlobal('fetch', reply('hi'));
    expect(await getText('/z')).toEqual({ ok: true, data: 'hi' });
  });
});

describe('getScript', () => {
  it('reads the single statement window.<global> = {…}; the way parseStation does', async () => {
    const f = reply('window.STATION = {"sessions":[],"n":2};\n');
    expect(await getScript<{ n: number }>('/station-data.js', 'STATION', as(f))).toEqual({ ok: true, data: { sessions: [], n: 2 } });
    expect(f.mock.calls[0][1]?.cache).toBe('no-store');
  });
  it('another global, two statements, an array, a number or broken JSON is not <global>, at status 200', async () => {
    const two = 'window.STATION_DETAIL = window.STATION_DETAIL || {};\nwindow.STATION_DETAIL["a"] = {"id":"a"};\n';
    for (const body of ['window.STATION = {"id":"a"};', two, 'window.STATION_DETAIL = [1];', 'window.STATION_DETAIL = 3;', 'window.STATION_DETAIL = {', 'nothing here']) {
      expect(await getScript('/d.js', 'STATION_DETAIL', as(reply(body)))).toEqual({ ok: false, status: 200, why: 'not STATION_DETAIL' });
    }
  });
  it('a 404 and a network failure are told the way getJson tells them', async () => {
    expect(await getScript('/d.js', 'STATION_DETAIL', as(reply('no such session', 404)))).toEqual({ ok: false, status: 404, why: 'no such session' });
    expect(await getScript('/d.js', 'STATION_DETAIL', as(down))).toEqual({ ok: false, status: 0, why: 'network' });
  });
});

describe('postForm', () => {
  it('posts the fields form-encoded, asking for JSON, and hands back the text', async () => {
    const f = reply('{"ok":true}');
    expect(await postForm('/clear', { id: 'a b', nonce: 'n' }, as(f))).toEqual({ ok: true, data: '{"ok":true}' });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe('/clear');
    expect(init?.method).toBe('POST');
    const h = new Headers(init?.headers);
    expect(h.get('Content-Type')).toBe('application/x-www-form-urlencoded');
    expect(h.get('Accept')).toBe('application/json');
    expect(String(init?.body)).toBe('id=a+b&nonce=n');
  });
  it('a refusal carries its status and first line; a network failure is status 0', async () => {
    expect(await postForm('/clear', {}, as(reply('{"ok":false,"why":"live"}', 409)))).toEqual({ ok: false, status: 409, why: '{"ok":false,"why":"live"}' });
    expect(await postForm('/clear', {}, as(down))).toEqual({ ok: false, status: 0, why: 'network' });
  });
});
```

4. Run them and watch them fail (module not found):

```sh
cd station-ui && npx vitest run src/lib/route.test.ts src/lib/fetch.test.ts
```

Step 1 is what lets vitest collect these two `.test.ts` files; `No test files found` means step 1 did not land.

5. Write the implementation. In `station-ui/src/lib/route.ts`, write:

```ts
// station-ui/src/lib/route.ts — station v2 的 hash 路由：#/… 對到 12 個頁面鍵；hrefOf 是 parseRoute 的反函式。
// 各頁元件的 props 也在這裡（PageProps），App（W 組）照它把資料與動作交給每一頁。
import type { Session } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';

export type PageKey = 'home' | 'live' | 'session' | 'gate' | 'sessions' | 'list' | 'spend' | 'projects' | 'project' | 'docs' | 'weekly' | 'settings';
export type Route = { page: PageKey; parts: string[]; query: URLSearchParams };
export type StationData = { sessions: Session[]; nonce?: string; [key: string]: unknown };
export type PageProps = {
  data: StationData | null;
  load: Load;
  now: number;
  route: Route;
  go(hash: string): void;
  reload(): void;
  openGate(id: string): void;
};

// 沒有子路徑的頁：#/<key>，後面多的段不看。
const PLAIN = new Set<string>(['live', 'sessions', 'list', 'projects', 'settings']);
const SPEND_TABS = new Set(['quota7', 'quota5h']);

function decode(seg: string): string {
  try {
    return decodeURIComponent(seg);
  } catch {
    return seg;
  }
}

export function parseRoute(hash: string): Route {
  const raw = hash.replace(/^#/, '');
  const q = raw.indexOf('?');
  const query = new URLSearchParams(q < 0 ? '' : raw.slice(q + 1));
  const [head, ...rest] = (q < 0 ? raw : raw.slice(0, q)).split('/').filter(Boolean).map(decode);
  const to = (page: PageKey, parts: string[] = []): Route => ({ page, parts, query });
  if (head === 's' && rest[0]) return rest.length === 2 && rest[1] === 'gate' ? to('gate', [rest[0]]) : to('session', rest);
  if (head === 'p' && rest[0]) return to('project', rest);
  if (head === 'spend') return to('spend', SPEND_TABS.has(rest[0]) ? [rest[0]] : []);
  if (head === 'docs') return to('docs', rest[0] === 'prose' ? ['prose'] : []);
  if (head === 'weekly') return to('weekly', rest[0] ? [rest[0]] : []);
  if (head !== undefined && PLAIN.has(head)) return to(head as PageKey);
  return to('home');
}

const join = (parts: string[]) => parts.map(encodeURIComponent).join('/');

export function hrefOf(page: PageKey, ...parts: string[]): string {
  if (page === 'home') return '#/';
  if (page === 'session') return '#/s/' + join(parts);
  if (page === 'gate') return '#/s/' + join(parts.slice(0, 1)) + '/gate';
  if (page === 'project') return '#/p/' + join(parts);
  return '#/' + join([page, ...parts]);
}
```

6. In `station-ui/src/lib/fetch.ts`, write:

```ts
// station-ui/src/lib/fetch.ts — 各頁讀寫 station 的四個入口。都不丟例外：回 Got<T>，壞在哪寫在 why
// （非 2xx 是回應文字第一行，網路錯是 status 0、why 'network'）。nonce 由呼叫方放進 postForm 的 fields。
export type Got<T> = { ok: true; data: T } | { ok: false; status: number; why: string };

type Sent = { ok: true; status: number; text: string } | { ok: false; status: number; why: string };

// window.fetch 以未綁定的 this 呼叫會丟 Illegal invocation，所以預設值包一層，不是 fetch 本身。
const live: typeof fetch = (input, init) => globalThis.fetch(input, init);

async function send(url: string, init: RequestInit, fetchImpl: typeof fetch = live): Promise<Sent> {
  let r: Response;
  try {
    r = await fetchImpl(url, init);
  } catch {
    return { ok: false, status: 0, why: 'network' };
  }
  const text = await r.text().catch(() => '');
  if (r.ok) return { ok: true, status: r.status, text };
  return { ok: false, status: r.status, why: text.split(/\r?\n/, 1)[0].trim() || 'HTTP ' + r.status };
}

export async function getJson<T>(url: string, fetchImpl?: typeof fetch): Promise<Got<T>> {
  const s = await send(url, { cache: 'no-store' }, fetchImpl);
  if (!s.ok) return s;
  try {
    return { ok: true, data: JSON.parse(s.text) as T };
  } catch {
    return { ok: false, status: s.status, why: 'not json' };
  }
}

export async function getText(url: string, fetchImpl?: typeof fetch): Promise<Got<string>> {
  const s = await send(url, { cache: 'no-store' }, fetchImpl);
  return s.ok ? { ok: true, data: s.text } : s;
}

// 只讀單一句 window.<global> = <json>;（station-data.js）——第一個 = 之後、去掉結尾的 ;，與 parseStation（model.js:27）同一條。
// session detail 是兩句（lib/station.js:1280-1281），JSON.parse 不過、回 not <global>；那個用 getText 加 detailOf（detail.ts）。
export async function getScript<T>(url: string, global: string, fetchImpl?: typeof fetch): Promise<Got<T>> {
  const s = await send(url, { cache: 'no-store' }, fetchImpl);
  if (!s.ok) return s;
  const not: Got<T> = { ok: false, status: s.status, why: 'not ' + global };
  const text = s.text.trim();
  const at = text.indexOf('=');
  if (at < 0 || text.slice(0, at).trim() !== 'window.' + global) return not;
  try {
    const v: unknown = JSON.parse(text.slice(at + 1).replace(/;\s*$/, ''));
    return v !== null && typeof v === 'object' && !Array.isArray(v) ? { ok: true, data: v as T } : not;
  } catch {
    return not;
  }
}

export async function postForm(url: string, fields: Record<string, string>, fetchImpl?: typeof fetch): Promise<Got<string>> {
  const s = await send(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body: new URLSearchParams(fields),
    },
    fetchImpl,
  );
  return s.ok ? { ok: true, data: s.text } : s;
}
```

7. Run them and watch them pass, then the type check:

```sh
cd station-ui && npx vitest run src/lib/route.test.ts src/lib/fetch.test.ts && npm run check
```

8. Commit: `git add station-ui/vite.config.ts station-ui/src/lib/route.ts station-ui/src/lib/route.test.ts station-ui/src/lib/fetch.ts station-ui/src/lib/fetch.test.ts` and `git commit -m "feat(station-ui): hash route and fetch helpers; vitest collects .test.ts"`.

## Task 2: Shell 側欄照 mockup.html，帶 current，PAGES 改 #/

**Flows:** F2, F3, F4, F5, F6, F7, F8, F9

**Files:**
- Modify: `station-ui/src/components/Shell.tsx` — `NAV` 樹、`current?: PageKey`、連結全用 `hrefOf`、設定移到頂列、主題鈕文字「切到淺色／切到深色」
- Modify: `station-ui/src/index.css` — `--sd-ok`、`--sd-warn`、`--sd-muted-ink`、`--m-warn` 淺深各一次，`@theme` 的 `--color-sd-*`，共用 `.sd-scroll`
- Modify: `station-ui/src/lib/model.js` — 只換 `PAGES`（`:174-182`）；新的 Shell 不再 import 它，⌘K（`palette.js`）照舊讀
- Read: `station-ui/src/lib/route.ts` — `hrefOf`、`PageKey`（Task 1）
- Read: `station-ui/src/lib/palette.js` — `PAGES` 的使用者（`:47-54`），只讀不改
- Read: `station-ui/src/lib/poll.js` — `Load`、`readAtLabel`
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `variant`、`size`、`asChild`
- Read: `.fankeel/build/2026-11-17-station-v2/mockup.html` — `:331-380` 頂列與側欄、`:10-14` token
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F10.html` — `:13,17` `--m-warn` 的值
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-home.html` — `:478-479` 的 `--sd-*` token 值
- Test: `station-ui/src/components/Shell.test.tsx`
- Test: `tests/station-v2-model.test.js` — 只改 `PAGES` 那一條（`:119-122`）

**Interfaces:**
- Consumes: `hrefOf(page: PageKey, ...parts: string[]): string`、`PageKey`、`parseRoute(hash: string): Route`（Task 1）
- Produces: `Shell` 的 props 是現有的 `waiting, running, load, theme, host, onTheme, onPalette, onOpenGate, children` 加 `current?: PageKey`；有子項的列（Sessions、花費）把 `aria-current="page"` 給子項、自己帶 `data-in-section="1"`；`session`、`gate` 算在 Sessions 區，`project` 算在花費區。`model.js` 的 `PAGES: { key: PageKey; label: string; href: string }[]` 是九項（home、live、sessions、list、spend、projects、docs、weekly、settings），`href === hrefOf(key)`，全以 #/ 開頭。`index.css` 的 `.sd-scroll { position: relative; min-inline-size: 0; overflow-x: auto; }`，Tailwind 色名 `text-sd-ok`、`text-sd-warn`、`text-sd-muted-ink`。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `station-ui/src/components/Shell.test.tsx`: change the import line to add `within`, and add below it:

```tsx
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { hrefOf, parseRoute } from '@/lib/route';
import type { PageKey } from '@/lib/route';
import { PAGES } from '@/lib/model.js';
```

2. In `station-ui/src/components/Shell.test.tsx`, in the test `the bell names how many gates wait…`, change the expected running href to the hash:

```tsx
    expect(screen.getByRole('link', { name: /在跑/ }).getAttribute('href')).toBe('#/s/dddddddd-4');
```

3. In `station-ui/src/components/Shell.test.tsx`, in the test `the header row is 40px…`, change the brand selector line to:

```tsx
    const brand = header.querySelector('a[href="#/"]');
```

4. In `station-ui/src/components/Shell.test.tsx`, at the end of the file, add:

```tsx
describe('Shell nav', () => {
  const side = () => document.querySelector('[data-block="side-nav"]') as HTMLElement;
  it('the side nav follows mockup.html: 現在, Sessions with 進行中 最近 全部清單, 花費 with 近 30 天 依專案, 文件, 週報', () => {
    draw({ waiting: [] });
    const rows = [...side().querySelectorAll('nav a')].filter((a) => !a.closest('details')).map((a) => a.textContent);
    expect(rows).toEqual(['現在', 'Sessions', '進行中', '最近', '全部清單', '花費', '近 30 天', '依專案', '文件', '週報']);
  });
  it('every link in the shell is a #/ hash that parseRoute reads back, none to the old /#/ pages or /v2', () => {
    draw();
    const hrefs = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href') ?? '');
    expect(hrefs.length).toBeGreaterThan(10);
    for (const h of hrefs) {
      expect(h.startsWith('#/')).toBe(true);
      expect(h === '#/' || parseRoute(h).page !== 'home').toBe(true);
    }
  });
  it('the 現在 row counts the waiting gates', () => {
    draw();
    expect(within(side()).getByRole('link', { name: /^現在/ }).textContent).toBe('現在2 等你');
  });
  it('current marks its own row; a row with sub rows marks the sub row and holds the section', () => {
    draw({ current: 'live' });
    const marked = side().querySelectorAll('[aria-current="page"]');
    expect([...marked].map((a) => a.textContent)).toEqual(['進行中']);
    const sessions = within(side()).getByRole('link', { name: 'Sessions' });
    expect(sessions.getAttribute('data-in-section')).toBe('1');
    expect(sessions.hasAttribute('aria-current')).toBe(false);
  });
  it('a session page holds the Sessions section and a project page the 花費 section, marking no row', () => {
    draw({ current: 'session' });
    expect(within(side()).getByRole('link', { name: 'Sessions' }).getAttribute('data-in-section')).toBe('1');
    expect(side().querySelectorAll('[aria-current="page"]')).toHaveLength(0);
    cleanup();
    draw({ current: 'project' });
    expect(within(side()).getByRole('link', { name: '花費' }).getAttribute('data-in-section')).toBe('1');
  });
  it('settings sits in the header and is marked when current', () => {
    draw({ current: 'settings' });
    const header = document.querySelector('[data-block="shell-header"]') as HTMLElement;
    expect(within(header).getByRole('link', { name: '設定' }).getAttribute('aria-current')).toBe('page');
  });
  it('with no current nothing is marked', () => {
    draw();
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(0);
  });
  it('open sessions sit under Sessions with a 等你 or 在跑 chip, and the theme button names its action in words', () => {
    draw();
    const open = side().querySelector('details') as HTMLElement;
    expect(open.closest('li')?.parentElement?.closest('li')?.querySelector('a')?.textContent).toBe('Sessions');
    expect(within(open).getByRole('button', { name: '等你等最久' })).toBeTruthy();
    expect(within(open).getByRole('link', { name: '在跑在跑' })).toBeTruthy();
    const theme = screen.getByRole('button', { name: '外觀：切到淺色' });
    expect(theme.textContent).toBe('切到淺色');
  });
});

describe('PAGES', () => {
  it('lists the pages the nav and the palette open, each href the hash hrefOf writes for its key', () => {
    expect(PAGES.map((p) => p.key)).toEqual(['home', 'live', 'sessions', 'list', 'spend', 'projects', 'docs', 'weekly', 'settings']);
    for (const p of PAGES) expect(p.href).toBe(hrefOf(p.key as PageKey));
  });
});

describe('index.css', () => {
  const CSS = readFileSync(fileURLToPath(new URL('../index.css', import.meta.url)), 'utf8');
  const block = (sel: string) => CSS.match(new RegExp('(?:^|\\n)' + sel.replace('.', '\\.') + '\\s*\\{([^}]*)\\}'))?.[1] ?? '';
  it('defines each mockup token once in light and once in dark', () => {
    for (const sel of [':root', '.dark']) {
      for (const t of ['--sd-ok', '--sd-warn', '--sd-muted-ink', '--m-warn']) {
        expect(block(sel).match(new RegExp('(^|[\\s;])' + t + ':', 'g')), sel + ' ' + t).toHaveLength(1);
      }
    }
  });
  it('the shared scroll box positions itself, so an sr-only label inside it cannot widen the page', () => {
    expect(CSS).toContain('.sd-scroll { position: relative; min-inline-size: 0; overflow-x: auto; }');
  });
});
```

and add `cleanup` to the `@testing-library/react` import (`import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';`).

5. Run it and watch the new tests fail:

```sh
cd station-ui && npx vitest run src/components/Shell.test.tsx
```

6. Write the implementation. `Shell.tsx` keeps its header row as it is except the four spots below. In `station-ui/src/components/Shell.tsx`, replace `:1-19` (the header comment through `const TAB = …;`) with:

```tsx
// station-ui/src/components/Shell.tsx — 外殼：頂列（shell-header）、側邊導覽（side-nav，照 mockup.html）、手機底部分頁列。
// 列高 40px、coarse 下 44px（min-h，免得壓掉 md:h-14）；呼吸燈只閃 3 次；只用邏輯屬性，使用者文字 dir="auto"。
// 每個連結都是 hrefOf(key) 寫的 #/… hash；current 是現在這頁，有子項的列把 aria-current 交給子項、自己標 data-in-section。
import type { ReactNode } from 'react';
import { Activity, Bell, Calendar, ChevronRight, DollarSign, FileText, Hexagon, List, Moon, Radio, Search, Settings, Sun } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { RunningRow, WaitingCard } from '@/lib/model.js';
import { readAtLabel } from '@/lib/poll.js';
import type { Load } from '@/lib/poll.js';
import { hrefOf } from '@/lib/route';
import type { PageKey } from '@/lib/route';

const ROW = 'flex min-h-9 items-center gap-2 rounded-md px-2 text-sm transition-colors duration-150 hover:bg-accent active:bg-accent/70 pointer-coarse:min-h-11';
const TAB = 'flex min-h-14 flex-col items-center justify-center gap-1 text-xs transition-colors duration-150 active:bg-accent/70 aria-[current=page]:font-medium';
const CHIP = 'shrink-0 rounded-sm px-1 text-xs';

type Item = { key: PageKey; label: string; icon: LucideIcon; subs?: { key: PageKey; label: string }[]; also?: PageKey[] };

// also：沒有自己一列、但算在這一區的頁——session 詳情與關卡整頁在 Sessions 下，專案頁在花費下。
const NAV: Item[] = [
  { key: 'home', label: '現在', icon: Radio },
  { key: 'sessions', label: 'Sessions', icon: List, subs: [{ key: 'live', label: '進行中' }, { key: 'sessions', label: '最近' }, { key: 'list', label: '全部清單' }], also: ['session', 'gate'] },
  { key: 'spend', label: '花費', icon: DollarSign, subs: [{ key: 'spend', label: '近 30 天' }, { key: 'projects', label: '依專案' }], also: ['project'] },
  { key: 'docs', label: '文件', icon: FileText },
  { key: 'weekly', label: '週報', icon: Calendar },
];

const TABS: { key: PageKey; label: string; icon: LucideIcon }[] = [
  { key: 'home', label: '現在', icon: Radio },
  { key: 'live', label: '進行中', icon: Activity },
  { key: 'sessions', label: 'Sessions', icon: List },
];

const mark = (on: boolean) => (on ? ('page' as const) : undefined);
const inSection = (item: Item, current?: PageKey) =>
  current !== undefined && (item.key === current || Boolean(item.subs?.some((s) => s.key === current)) || Boolean(item.also?.includes(current)));
```

In `station-ui/src/components/Shell.tsx`, in `Props` (`:20-30`), add this line just above `children: ReactNode;`:

```tsx
  current?: PageKey;
```

In `station-ui/src/components/Shell.tsx`, in `LiveDot` (`:40`), change `bg-emerald-500` to `bg-sd-ok`. After `LiveDot`'s closing `}` (`:44`), add:

```tsx
function OpenSessions({ waiting, running, onOpenGate }: Pick<Props, 'waiting' | 'running' | 'onOpenGate'>) {
  const shown = waiting.slice(0, 8);
  const others = running.slice(0, 8 - shown.length);
  return (
    <details open className="group">
      <summary className={cn(ROW, 'cursor-pointer list-none text-muted-foreground [&::-webkit-details-marker]:hidden')}>
        <ChevronRight className="size-4 transition-transform duration-150 group-open:rotate-90" aria-hidden="true" />
        <span>開著的 session</span>
        <span className="ms-auto tabular-nums">{waiting.length + running.length}</span>
      </summary>
      <ul className="flex flex-col gap-1 ps-2">
        {shown.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => onOpenGate(c.id)} className={cn(ROW, 'w-full text-start')} title={c.task ?? c.id}>
              <span className={cn(CHIP, 'bg-primary text-primary-foreground')}>等你</span>
              <span dir="auto" className="truncate">{c.task ?? c.id.slice(0, 8)}</span>
            </button>
          </li>
        ))}
        {others.map((r) => (
          <li key={r.id}>
            <a href={hrefOf('session', r.id)} className={ROW} title={r.task ?? r.id}>
              <span className={cn(CHIP, 'text-sd-ok ring-1 ring-inset ring-current')}>在跑</span>
              <span dir="auto" className="truncate">{r.task ?? r.id.slice(0, 8)}</span>
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}
```

In `station-ui/src/components/Shell.tsx`, replace `:46-50` (the `Shell` signature through `const others = …;`) with:

```tsx
export function Shell({ waiting, running, load, theme, host, onTheme, onPalette, onOpenGate, current, children }: Props) {
  const n = waiting.length;
  const next = theme === 'dark' ? '切到淺色' : '切到深色';
```

In `station-ui/src/components/Shell.tsx`, on the brand link (`:55`), change its href from the old /v2 to `href={hrefOf('home')}`; then replace `:72-78` (the language span through the bell's opening anchor tag) with:

```tsx
            <span data-block="language" className="px-2 text-sm text-muted-foreground" title="介面語言：這一段只有繁體中文">繁中</span>
            <Button variant="ghost" size="sm" data-action="theme" onClick={onTheme} aria-label={'外觀：' + next}>
              {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
              <span className="hidden sm:inline">{next}</span>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <a href={hrefOf('settings')} aria-label="設定" aria-current={mark(current === 'settings')}>
                <Settings aria-hidden="true" />
                <span className="hidden sm:inline">設定</span>
              </a>
            </Button>
            <Button variant="ghost" size="sm" asChild>
              <a href={hrefOf('home')} aria-label={'等你：' + n + ' 個關卡'}>
```

In `station-ui/src/components/Shell.tsx`, replace `:93-156` (from the side-nav aside through the closing tag of the 分頁 nav bar) with:

```tsx
        <aside data-block="side-nav" aria-label="主要導覽" className="hidden w-60 shrink-0 flex-col gap-8 overflow-y-auto border-e p-4 md:flex">
          <nav aria-label="頁面">
            <ul className="flex flex-col gap-1">
              {NAV.map((item) => {
                const Icon = item.icon;
                const on = inSection(item, current);
                return (
                  <li key={item.key} className="flex flex-col gap-1">
                    <a
                      href={hrefOf(item.key)}
                      title={item.label}
                      aria-current={mark(!item.subs && item.key === current)}
                      data-in-section={on ? '1' : undefined}
                      className={cn(ROW, on && 'bg-accent font-medium')}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {item.label}
                      {item.key === 'home' && n > 0 && <span className="ms-auto text-xs tabular-nums text-primary">{n} 等你</span>}
                    </a>
                    {item.subs && (
                      <ul className="flex flex-col gap-1 ps-6">
                        {item.subs.map((s) => (
                          <li key={s.key}>
                            <a href={hrefOf(s.key)} aria-current={mark(s.key === current)} className={cn(ROW, 'text-muted-foreground aria-[current=page]:bg-accent aria-[current=page]:text-foreground')}>
                              {s.label}
                            </a>
                          </li>
                        ))}
                        {item.key === 'sessions' && (
                          <li>
                            <OpenSessions waiting={waiting} running={running} onOpenGate={onOpenGate} />
                          </li>
                        )}
                      </ul>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>
          <span className="mt-auto px-2 font-mono text-xs text-muted-foreground">{host}</span>
        </aside>
        <main className="min-w-0 flex-1 p-4 md:overflow-y-auto md:p-8">{children}</main>
      </div>
      <nav aria-label="分頁" className="sticky bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-4">
          {TABS.map(({ key, label, icon: Icon }) => (
            <li key={key}>
              <a href={hrefOf(key)} aria-current={mark(key === current)} className={TAB}>
                <Icon className="size-5" aria-hidden="true" />
                {key === 'home' && n > 0 ? '等你 ' + n : label}
              </a>
            </li>
          ))}
          <li>
            <button type="button" onClick={onPalette} className={cn(TAB, 'w-full')}>
              <Search className="size-5" aria-hidden="true" />
              搜尋
            </button>
          </li>
        </ul>
      </nav>
```

7. In `station-ui/src/index.css`, inside `@theme inline { … }`, after `--color-background: var(--background);`, add:

```css
    --color-sd-ok: var(--sd-ok);
    --color-sd-warn: var(--sd-warn);
    --color-sd-muted-ink: var(--sd-muted-ink);
```

8. In `station-ui/src/index.css`, inside `:root { … }`, after `--sidebar-ring: oklch(0.708 0 0);`, add (values from `mockup.html:10`, `mockup-home.html:478`, `mockup-F10.html:13`):

```css
    --sd-ok: oklch(0.5 0.13 155);
    --sd-warn: oklch(0.52 0.12 70);
    --sd-muted-ink: oklch(0.46 0 0);
    --m-warn: oklch(0.52 0.12 70);
```

9. In `station-ui/src/index.css`, inside `.dark { … }`, after `--sidebar-ring: oklch(0.556 0 0);`, add (values from `mockup.html:14`, `mockup-home.html:479`, `mockup-F10.html:17`):

```css
    --sd-ok: oklch(0.74 0.09 155);
    --sd-warn: oklch(0.8 0.1 80);
    --sd-muted-ink: var(--muted-foreground);
    --m-warn: oklch(0.8 0.11 80);
```

10. In `station-ui/src/index.css`, at the end of the file, add:

```css
/* 共用捲動框：沒有 position 時 absolute 的 sr-only 跑到框外把頁面撐寬（mockup-review.md 共通項）；頁面樣式放 components/<Page>.css。 */
@layer components {
  .sd-scroll { position: relative; min-inline-size: 0; overflow-x: auto; }
}
```

11. In `station-ui/src/lib/model.js`, replace the `PAGES` block (`:174-182`, from `/** v2 第一段只有「現在」` to the closing `];`) with:

```js
/** 側欄與 ⌘K 的頁面；href 是 route.ts hrefOf(key) 寫的 hash（route.test.ts 核對），不再連到舊 /#/。
 * 這個檔由 Node 直接 import（tests/station-v2-model.test.js），所以 PageKey 只在 JSDoc 裡引用。
 * @type {{ key: import('./route').PageKey, label: string, href: string }[]} */
export const PAGES = [
  { key: 'home', label: '現在', href: '#/' },
  { key: 'live', label: '進行中', href: '#/live' },
  { key: 'sessions', label: '最近的 session', href: '#/sessions' },
  { key: 'list', label: '全部清單', href: '#/list' },
  { key: 'spend', label: '花費', href: '#/spend' },
  { key: 'projects', label: '專案', href: '#/projects' },
  { key: 'docs', label: '文件', href: '#/docs' },
  { key: 'weekly', label: '週報', href: '#/weekly' },
  { key: 'settings', label: '設定', href: '#/settings' },
];
```

12. In `tests/station-v2-model.test.js`, replace the last test (`:119-122`, `PAGES keeps v2 on /v2 …`) with:

```js
test('PAGES sends every page to a #/ hash inside v2, none to the old station', async () => {
    const M = await load();
    assert.deepEqual(M.PAGES.map((p) => p.href), ['#/', '#/live', '#/sessions', '#/list', '#/spend', '#/projects', '#/docs', '#/weekly', '#/settings']);
});
```

13. Run it and watch it pass, then the type check and the root test that reads `PAGES`:

```sh
cd station-ui && npx vitest run src/components/Shell.test.tsx && npm run check && cd .. && node --test tests/station-v2-model.test.js
```

14. Commit: `git add station-ui/src/components/Shell.tsx station-ui/src/components/Shell.test.tsx station-ui/src/index.css station-ui/src/lib/model.js tests/station-v2-model.test.js` and `git commit -m "feat(station-ui): side nav from mockup.html on #/ routes, PAGES on #/, shared tokens and .sd-scroll"`. In the report, name `palette.js:52`（「舊版」hint）as left for H1.

## Task 3: 首頁只放等你回答

**Flows:** F1

**Files:**
- Modify: `station-ui/src/components/Home.tsx` — 拿掉 `HomeRunning`、`HomeSpend`；`Home` 只畫 `home-waiting`；三個選填 props 不讀
- Read: `station-ui/src/lib/route.ts` — `hrefOf`（Task 1）
- Read: `station-ui/src/components/BlockState.tsx` — `BlockState`、`Missing`
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `variant`、`asChild`
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-home.html` — `:657-695` 等你回答的卡
- Test: `station-ui/src/components/Home.test.tsx`

**Interfaces:**
- Consumes: `hrefOf(page: PageKey, ...parts: string[]): string`（Task 1）
- Produces: `export function Home(props: { waiting: WaitingCard[]; load: Load; onOpen(id: string): void; running?: unknown; stopped?: unknown; spend?: unknown }): JSX.Element`；畫 `<section data-block="home-waiting" id="home-waiting">`，每張能回答的卡有 `data-action="open-gate"`（第一張能回答的是實心），不能回答的卡連到 `hrefOf('session', id)`。`HomeWaiting`、`HomeRunning`、`HomeSpend` 不再匯出。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `station-ui/src/components/Home.test.tsx`: delete the `vi.mock('@number-flow/react', …)` line and the `NONE` constant; keep `draw()` as it is (it still passes `running`, `stopped`, `spend`, which Home must ignore). Keep these tests unchanged: `one card per waiting gate…`, `the option count stands alone…`, `a card draws one dot per step…`, `a card with no stage or place on the route…`, `a gate the station holds no question for draws no stage dots…`, `a lost station with data keeps the rows…`, `loading, error and empty share one height…`. Delete the other six (`a gate the station holds no question for says to answer…`, `before the first read every block…`, `a lost station with no data…`, `spend with nothing priced…`, `stopped sessions are linked…`, `the spend-page link…`, `before the first read the counts…`) and add, inside `describe('Home', …)`:

```tsx
  it('home draws only 等你回答: no running list and no spend, even while App still hands them in', () => {
    const { container } = draw();
    expect(container.querySelector('[data-block="home-waiting"]')).not.toBeNull();
    expect(container.querySelector('[data-block="home-running"]')).toBeNull();
    expect(container.querySelector('[data-block="home-spend"]')).toBeNull();
    expect(container.textContent).not.toContain('在跑');
    expect(container.textContent).not.toContain('今天花費');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('等你回答');
  });
  it('the solid button goes to the first card that can be answered, not merely the first card', () => {
    const { container } = draw({ waiting: [card(0, false), card(1), card(2)] });
    const open = container.querySelectorAll('[data-action="open-gate"]');
    expect(open).toHaveLength(2);
    expect(open[0].textContent).toBe('回答這個關卡');
    expect(open[0].className).toContain('bg-primary');
    expect(open[1].className).not.toContain('bg-primary');
  });
  it('a gate the station holds no question for says to answer in its terminal and links to the session', () => {
    const { container } = draw({ waiting: [card(0, false)] });
    expect(container.querySelector('[data-action="open-gate"]')).toBeNull();
    expect(screen.getByText(/到它的終端回答/)).toBeTruthy();
    expect(screen.getByRole('link', { name: '打開 session 看它停在哪' }).getAttribute('href')).toBe('#/s/aaaaaaa0-0000');
  });
  it('before the first read the block draws its loading state, and the count is a dash, not 0', () => {
    const { container } = draw({ waiting: [], load: { loading: true, hasData: false, error: null, readAt: null } });
    expect(container.querySelectorAll('[data-state="loading"]')).toHaveLength(1);
    const head = container.querySelector('#hw-h')!.parentElement!;
    expect(head.querySelector('[aria-label="沒有資料"]')).not.toBeNull();
    expect(head.textContent).not.toMatch(/\d/);
  });
  it('a lost station with no data says why and what to do', () => {
    const { container } = draw({ load: { loading: false, hasData: false, error: { why: '連不上 station serve', next: '確認它還在跑' }, readAt: null } });
    expect(container.querySelectorAll('[data-state="error"]')).toHaveLength(1);
    expect(container.textContent).toContain('確認它還在跑');
  });
  it('with nothing waiting it says where gates will appear', () => {
    const { container } = draw({ waiting: [] });
    expect(container.querySelector('[data-state="empty"]')?.textContent).toContain('session 停在 gate 時會排在這裡');
  });
```

2. Run it and watch the new tests fail:

```sh
cd station-ui && npx vitest run src/components/Home.test.tsx
```

3. Write the implementation. In `station-ui/src/components/Home.tsx`, keep `DOT` and `Progress` (`:13-30`) as they are. Replace `:1-11` (the header comment through `const TIMING = …;`) with:

```tsx
// station-ui/src/components/Home.tsx — 首頁（mockup-home.html 的 home-waiting）：只放「等你回答」（design Gate 決定第二條）。
// 「在跑」只在進行中頁（F2）、花費在 F5。running、stopped、spend 選填 props 只讓 App.tsx 在 W 之前過 tsc，這裡不讀。
// 第一張能回答的卡是實心主按鈕；次要文字用 text-muted-foreground 不用 opacity。
import { Button } from '@/components/ui/button';
import { BlockState, Missing } from '@/components/BlockState';
import type { WaitingCard } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';
import { hrefOf } from '@/lib/route';
```

In `station-ui/src/components/Home.tsx`, replace `:32-173` (from `export function HomeWaiting` to the end of the file) with:

```tsx
function Card({ c, lead, onOpen }: { c: WaitingCard; lead: boolean; onOpen(id: string): void }) {
  return (
    <article aria-label={c.task ?? '未命名的 session'} className="flex flex-col gap-2 rounded-lg border bg-card p-4 transition-colors duration-150 hover:bg-accent/40">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="rounded-sm bg-primary px-2 text-xs text-primary-foreground">等你回答</span>
        {c.route && <span className="font-medium">{c.route}</span>}
        {c.project && <span dir="auto" className="rounded-sm bg-muted px-2 text-xs">{c.project}</span>}
        <span className="font-mono text-xs text-muted-foreground">{c.id.slice(0, 8)}</span>
        <span className="ms-auto text-muted-foreground">{c.waited ?? <Missing />}</span>
      </div>
      <h3 dir="auto" className="text-sm text-muted-foreground">{c.task ?? '未命名的任務'}</h3>
      {c.answerable ? (
        <>
          <p dir="auto" className="font-medium">{c.question}</p>
          <div className="flex flex-wrap items-center gap-2">
            <Progress c={c} />
            {c.optionCount > 0 && (
              <span data-rec dir="auto" className="text-sm text-muted-foreground">
                {c.optionCount} 個選項{c.recommended && <> · 建議 <b className="font-semibold text-foreground">{c.recommended}</b></>}
              </span>
            )}
            <Button className="ms-auto" variant={lead ? 'default' : 'outline'} data-action="open-gate" onClick={() => onOpen(c.id)}>
              回答這個關卡
            </Button>
          </div>
        </>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm text-muted-foreground">這個關卡的問題沒有交到 station，這裡沒有選項可看。到它的終端回答；答完這張卡就會離開這一欄。</p>
          <Button className="ms-auto" variant="outline" asChild>
            <a href={hrefOf('session', c.id)}>打開 session 看它停在哪</a>
          </Button>
        </div>
      )}
    </article>
  );
}

type Props = { waiting: WaitingCard[]; load: Load; onOpen(id: string): void; running?: unknown; stopped?: unknown; spend?: unknown };

export function Home({ waiting, load, onOpen }: Props) {
  const lead = waiting.findIndex((c) => c.answerable);
  return (
    <section data-block="home-waiting" id="home-waiting" aria-labelledby="hw-h" className="flex flex-col gap-4">
      <div className="flex items-baseline gap-2">
        <h2 id="hw-h" className="text-base font-semibold">等你回答</h2>
        {load.hasData ? <span className="rounded-sm bg-primary px-2 text-xs tabular-nums text-primary-foreground">{waiting.length}</span> : <Missing />}
        {waiting[0]?.waited && <span className="ms-auto text-sm text-muted-foreground">最久的{waiting[0].waited}</span>}
      </div>
      <BlockState load={load} empty={waiting.length === 0} emptyText="沒有關卡在等你。session 停在 gate 時會排在這裡，等最久的在最上面。">
        <ul className="flex flex-col gap-2">
          {waiting.map((c, i) => (
            <li key={c.id}>
              <Card c={c} lead={i === lead} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      </BlockState>
    </section>
  );
}
```

4. Run it and watch it pass, then the type check and the App test that drives the cards:

```sh
cd station-ui && npx vitest run src/components/Home.test.tsx src/App.test.tsx && npm run check
```

5. Commit: `git add station-ui/src/components/Home.tsx station-ui/src/components/Home.test.tsx` and `git commit -m "feat(station-ui): home shows only 等你回答"`.

## Coverage

| promise | task |
|---|---|
| `station-ui/src/App.tsx`、`Shell.tsx` — hash 路由接上 11 頁；side-nav 照 mockup.html（Shell 半：側欄、`current`、`hrefOf` 連結） | Task 2 |
| `station-ui/src/App.tsx`、`Shell.tsx` — hash 路由接上 11 頁（路由本身：`parseRoute`、`hrefOf`、`PageProps`） | Task 1 |
| `station-ui/src/App.tsx` 的路由接線半 | struck — W 組（index 的 W 列），這組不改 `App.tsx` |
| 首頁只放「等你」；「在跑」只在進行中頁（F2）。 | Task 3（首頁半）；「在跑」那半是 C 組 |
| 共用介面 `fetch.ts`（`getJson`、`getText`、`getScript`、`postForm`） | Task 1 |
| 共用介面 `vite.config.ts`（`test.include` 收 `src/**/*.test.{ts,tsx}`） | Task 1 |
| root `npm test` 的 `tests/station-v2-model.test.js` 跟著新的 `PAGES` | Task 2 |
| 共用介面 `index.css`（`.sd-scroll`、`--sd-warn`、`--sd-muted-ink`、`--sd-ok`、`--m-warn`） | Task 2 |
| 共用介面 `model.js` 的 `PAGES` 改成 `{ key: PageKey, label, href }[]`，href 全是 `#/…` | Task 2 |
