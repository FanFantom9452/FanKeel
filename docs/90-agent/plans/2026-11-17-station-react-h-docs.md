---
status: design-intent
last_verified: 2026-11-17
---

# Station v2 文件頁（F7）Implementation Plan

**Goal:** 把舊的文件頁搬進 React，做成 `Docs` 頁：左邊三個分頁（搜尋結果、要處理的文件、寫作風格），右邊是固定的閱讀欄。
**Architecture:** `Docs.tsx` 是一個 `PageProps` 頁元件，自己讀 `/station/search`、`/station/docs-health` 與 `/station/doc` 三個端點；寫作風格分頁畫 H1 的 `Prose`，Docs 只負責選專案（hash `#/docs/prose`）。⌘K 的文件項目（H1）連到 `#/docs?path=<path>`，Docs 從 `route.query` 讀 path，依序試 station-data 每個專案的 pkey 打開那一頁。Task 1 是搜尋、閱讀欄、寫作風格分頁；Task 2 加上「要處理的文件」健康表與專案 map 對話框。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`strict`）、vite 8.3.8、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、radix-ui 1.8.1（shadcn `ui/dialog`）、lucide-react 1.72.0、tailwindcss 4.3.5。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- 版本照 `station-ui/package.json` 原樣：`react` / `react-dom` 19.3.1、`typescript` 7.0.2、`vite` 8.3.8、`vitest` 5.1.0、`radix-ui` 1.8.1、`lucide-react` 1.72.0、`tailwindcss` 4.3.5。不加任何依賴（CONTRIBUTING.md「Maintenance — … no new dependency」）。
- `station-ui/tsconfig.json`：`"strict": true`、`"allowJs": true`、`"checkJs": false`、`"moduleResolution": "bundler"`、`"isolatedModules": true`、`"paths": { "@/*": ["./src/*"] }`，`include` 是 `["src", "vite.config.ts"]`（測試檔也過 `tsc`）；沒有 `noUnusedLocals`。
- 每個 task 結束時 `cd station-ui && npm run check`（`tsc --noEmit`）與 `cd station-ui && npm test`（`vitest run`）都綠。自己的測試跑 `cd station-ui && npx vitest run src/components/Docs.test.tsx`。
- `station-ui/src/vitest-setup.ts` 已補 `ResizeObserver`、`scrollIntoView`、`matchMedia`，每個測試後 `cleanup()`；測試裡的 `fetch` 用 `vi.stubGlobal('fetch', …)`，`afterEach(() => vi.unstubAllGlobals())`。A 的 `getJson` / `getText` 在呼叫時才讀 `globalThis.fetch`（index 共用介面 `fetch.ts` 列），所以這樣換得到。
- 只碰這組 owns 的三個檔：`station-ui/src/components/Docs.tsx`、`Docs.test.tsx`、`Docs.css`。`route.ts`、`fetch.ts` 是 A 的，`Prose.tsx`、`palette.js` 是 H1 的，只照 index 的 `## 共用介面` 用：H2 從 H1 只拿 `Prose(props: { project: string; nonce?: string })` 與 ⌘K 文件項目的 href 形狀 `#/docs?path=` + `encodeURIComponent(path)`；不 import `palette.js`（`searchDocs`、`hitFor` 不在共用介面，搜尋由這頁自己打 `/station/search`）。
- 舊頁原始碼（index 共用介面「舊頁原始碼」一列，X 的）只讀來對照：`assets/station/docs-page.js`（658 行：健康表、清單、閱讀、專案 map、`/` 與 ← → 鍵）與 `assets/station/search.js`（125 行：搜尋框、結果列、片段標記）。
- 不重建 `assets/station-v2/`（只有 W 組重建）；`scripts/station.js`、`scripts/docs-health.js`、`lib/docsearch.js` 只讀。
- 端點形狀（`scripts/station.js:656-693`）：`GET /station/search?q=` → `{ q, n, hits: [{ project, pkey, path, title, role, count, before, hit, after }] }`，最多 20 筆（`lib/docsearch.js:125-147`）；`GET /station/docs-health[?fresh=1]` → `{ at, projects: [{ pkey, name, dir, files, index, noTree, last, cells: { drift, landed, index, diagram, flows, broken, unfiled } }] }`，每格是 `{ n, items }` 或 `null`（`scripts/docs-health.js:17-20,46-61`）；`GET /station/doc?pkey=&path=` → `text/markdown`，找不到 404。
- pkey 是 `r.root + '/' + project`（`lib/docsearch.js:30`），station-data 的 `projects[].docs[].pkey` 是同一個值：健康表的列拿 pkey 找專案的 map 卡，`?path=` 沒有 pkey 時依序試這些 pkey。`profiles.projects` 的 key 是專案目錄，就是 `Prose` 的 `project`（`lib/station.js:1167-1184`）。
- 介面文字一律繁體中文，照 `mockup-F7.html` 的字（產生器是 `.fankeel/build/task-20261116T163417/scratch/f7/r-docs.js` 與 `gen-f7.js`）。間距只用 4 / 8 / 16（`station-ui/src/components/ui/button.tsx:7-9`）。灰字 `--sd-muted-ink`、警告 `--sd-warn`、`--sd-ok`、捲動框 `.sd-scroll` 都由 A 組定在 `station-ui/src/index.css`；這頁的樣式放 `Docs.css`，class 前綴 `dk-`，不改 `index.css`。`Prose` 裡面的樣式是 H1 的事，`Docs.css` 不替它寫規則。

## Risks

- A 的 `parseRoute` 可能沒把 hash 裡 `?` 後面的字放進 `route.query`，或 `#/docs/prose` 的 `parts` 不是 `['prose']` — Task 1（⌘K 帶 `?path=` 打開閱讀欄、寫作風格分頁）— 先讀 `station-ui/src/lib/route.ts`，確認 `parseRoute('#/docs?path=a.md').query.get('path') === 'a.md'`、`parts` 是 `[]`，`parseRoute('#/docs/prose').parts` 是 `['prose']`；不是的話停下來回報，這是 A 的共用介面。
- H1 的 `Prose` 若仍是舊稿的 `{ projects: string[] }`，或它的 class 期待 `Docs.css` 提供 — Task 1 — 先讀 `station-ui/src/components/Prose.tsx` 的匯出簽名與 `className`；簽名不是 `{ project: string; nonce?: string }` 就停下來回報 H1；用到 `dk-` class 也回報，不在這組補規則。
- `vi.mock('@/components/Prose', …)` 要和 `Docs.tsx` 的 import 指到同一個模組 — Task 1 — 兩邊都寫 `'@/components/Prose'`；測試若畫出真的 Prose（打了 `/station/prose`），就是路徑沒對上。
- 健康表的資料第一次要跑幾秒（每個專案一次 docs-check 與 docs-audit）— Task 2 — 載入中狀態有字，測試用 stub 不等。

## Task 1: 文件頁：搜尋、閱讀欄、寫作風格分頁

**Flows:** F7

**Files:**
- Modify: `station-ui/src/components/Docs.tsx` — 新檔：搜尋框、分頁列（搜尋結果、寫作風格）、右側閱讀欄、`md()`、`?path=` 打開、`/` 與 ← → 鍵、寫作風格分頁的專案選單
- Modify: `station-ui/src/components/Docs.css` — 新檔：這頁的樣式（含 Task 2 健康表與 map 用的規則）
- Test: `station-ui/src/components/Docs.test.tsx`
- Read: `station-ui/src/components/Prose.tsx` — H1 的 `Prose`，只確認簽名
- Read: `station-ui/src/lib/route.ts` — `PageProps`、`parseRoute`、`hrefOf`（A）
- Read: `station-ui/src/lib/fetch.ts` — `getJson`、`getText`（A）
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `variant`、`size`
- Read: `assets/station/docs-page.js` — 舊閱讀與鍵盤行為
- Read: `assets/station/search.js` — 舊搜尋列與片段
- Read: `.fankeel/build/task-20261116T163417/scratch/f7/r-docs.js` — mockup 的 `D.md`、`D.results`、`D.reader`
- Read: `.fankeel/build/task-20261116T163417/scratch/f7/docs.css` — mockup 的版面數值

**Interfaces:**
- Consumes: `Prose(props: { project: string; nonce?: string }): JSX.Element`（`station-ui/src/components/Prose.tsx`，H1）；`paletteGroups` 文件項目的 href `'#/docs?path=' + encodeURIComponent(path)`（H1，只用這個形狀）；`type PageProps`、`parseRoute(hash: string): Route`、`hrefOf(page: PageKey, ...parts: string[]): string`（`station-ui/src/lib/route.ts`，A）；`getJson<T>(url: string, fetchImpl?: typeof fetch): Promise<Got<T>>`、`getText(url: string, fetchImpl?: typeof fetch): Promise<Got<string>>`（`station-ui/src/lib/fetch.ts`，A）
- Produces: `Docs(props: PageProps): JSX.Element`（W 在 page `docs` 畫它，`parts` 是 `[]` 或 `['prose']`）；`md(text: string, q?: string, line?: number): { html: string; meta: Record<string, string>; title: string }`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `station-ui/src/components/Docs.test.tsx`, write the whole file (the `HEALTH` fixture and its branch in `serve` are what Task 2's cases read):

```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Docs, md } from './Docs';
import { hrefOf, parseRoute } from '@/lib/route';

vi.mock('@/components/Prose', () => ({
  Prose: ({ project, nonce }: { project: string; nonce?: string }) => <div data-testid="prose">{project + '|' + (nonce ?? '')}</div>,
}));

const PK = 'F:/ymlab/fankeel';
const OTHER = 'F:/ymlab/other';
const HEALTH = { at: '2026-11-17T01:49:00.000Z', projects: [{ pkey: PK, name: 'fankeel', dir: 'F:\\ymlab\\fankeel', files: 420, index: 'docs/README.md', noTree: false, last: '2026-11-17T01:20:00.000Z',
  cells: { drift: null, landed: null, index: null, diagram: null, flows: { n: 1, items: [{ path: 'docs/01-guide/design.md:12', name: 'route' }] },
    broken: { n: 2, items: [{ path: 'docs/a.md:3', tag: 'moved', note: 'names lib/x.js' }, { path: 'docs/b.md:5', tag: 'gone', note: 'links to c.md' }] }, unfiled: null } }] };
const hit = (path: string, title: string) => ({ project: 'fankeel', pkey: PK, path, title, role: 'decision', count: 3, before: '… ', hit: 'Band', after: ' 第一列' });
const SEARCH = { q: 'Band', n: 2, hits: [hit('docs/a.md', 'A 頁'), hit('docs/b.md', 'B 頁')] };
const DOCS: Record<string, string> = { 'docs/a.md': '---\nstatus: current\n---\n\n# A 頁\n\n第一段講 Band。\n\n第二段。\n', 'docs/b.md': '# B 頁\n\n- 一\n- 二\n- 三 Band\n' };
const json = (x: unknown) => new Response(JSON.stringify(x));
function serve() {
  const f = vi.fn(async (url: string, _opts?: RequestInit) => {
    const u = new URL(url, 'http://station');
    if (u.pathname === '/station/docs-health') return json(HEALTH);
    if (u.pathname === '/station/search') return json(SEARCH);
    const body = DOCS[u.searchParams.get('path') ?? ''];
    return u.searchParams.get('pkey') === PK && body ? new Response(body) : new Response('no such document on this page', { status: 404 });
  });
  vi.stubGlobal('fetch', f);
  return f;
}
afterEach(() => vi.unstubAllGlobals());
function draw(hash = '#/docs') {
  const go = vi.fn();
  const data = { sessions: [], nonce: 'n1', projects: [{ root: 'F:/ymlab', docs: [{ pkey: OTHER }, { pkey: PK, buckets: [{ label: 'current', count: 3 }], plannedNotBuilt: [], filing: null }] }],
    profiles: { projects: { 'F:\\ymlab\\fankeel': {}, 'F:\\ymlab\\other': {} } } };
  render(<Docs data={data} load={{ loading: false, hasData: true, error: null, readAt: 1 }} now={1} route={parseRoute(hash)} go={go} reload={() => {}} openGate={() => {}} />);
  return go;
}
const reader = () => document.querySelector('[data-block="docs-reader"]') as HTMLElement;
const body = () => reader().querySelector('.dk-rd-body')?.textContent ?? '';
async function searchAndOpen() {
  fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Band' } });
  await waitFor(() => expect(document.querySelectorAll('[data-block="docs-results"] [data-action="open-doc"]')).toHaveLength(2));
  fireEvent.click(document.querySelector('[data-block="docs-results"] [data-action="open-doc"]') as HTMLElement);
  await waitFor(() => expect(body()).toContain('第一段講'));
}

describe('Docs', () => {
  it('md keeps the first heading as the title, reads front matter, escapes, and marks the word and the cited line', () => {
    const r = md(DOCS['docs/b.md'], 'Band', 5);
    expect(r.title).toBe('B 頁');
    expect(r.html).toContain('<li data-l="5" class="hl" id="dk-line">三 <mark class="dk-mark">Band</mark></li>');
    expect(md(DOCS['docs/a.md']).meta.status).toBe('current');
    expect(md('<script>x</script>').html).toContain('&lt;script&gt;');
  });
  it('typing searches; open-doc shows the page in the reader column with the word marked (F7 done when)', async () => {
    const f = serve();
    draw();
    await searchAndOpen();
    expect(f.mock.calls.map((c) => c[0])).toContain('/station/search?q=Band');
    expect(reader().querySelector('#rd-t')?.textContent).toBe('A 頁');
    expect(reader().querySelector('.dk-rd-body mark.dk-mark')?.textContent).toBe('Band');
    expect(reader().textContent).toContain('1 / 2');
    fireEvent.keyDown(window, { key: 'ArrowRight' });
    await waitFor(() => expect(reader().querySelector('#rd-t')?.textContent).toBe('B 頁'));
    expect(reader().textContent).toContain('2 / 2');
  });
  it('the prose hash opens the 寫作風格 tab with the first project; the picker hands Prose another; 搜尋結果 goes back to the docs hash', () => {
    serve();
    const go = draw('#/docs/prose');
    expect(screen.getByRole('tab', { name: '寫作風格' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByTestId('prose').textContent).toBe('F:\\ymlab\\fankeel|n1');
    fireEvent.change(screen.getByLabelText('專案'), { target: { value: 'F:\\ymlab\\other' } });
    expect(screen.getByTestId('prose').textContent).toBe('F:\\ymlab\\other|n1');
    fireEvent.click(screen.getByRole('tab', { name: /搜尋結果/ }));
    expect(go).toHaveBeenCalledWith(hrefOf('docs'));
  });
  it('?path= from ⌘K opens that page, trying each project pkey until one has it', async () => {
    const f = serve();
    draw('#/docs?path=' + encodeURIComponent('docs/a.md'));
    await waitFor(() => expect(body()).toContain('第一段講'));
    const asked = f.mock.calls.map((c) => c[0]).filter((u) => u.startsWith('/station/doc?'));
    expect(asked).toEqual([OTHER, PK].map((k) => '/station/doc?pkey=' + encodeURIComponent(k) + '&path=' + encodeURIComponent('docs/a.md')));
  });
  it('a page serve cannot read is the reader error state', async () => {
    serve();
    draw('#/docs?path=docs%2Fgone.md');
    await waitFor(() => expect(reader().getAttribute('data-state')).toBe('error'));
    expect(reader().textContent).toContain('讀不到 docs/gone.md');
  });
});
```

2. Run it and watch it fail.

```sh
cd station-ui && npx vitest run src/components/Docs.test.tsx
```

It fails: the Docs module does not exist yet.

3. Write the implementation. In `station-ui/src/components/Docs.tsx`, write the whole file:

```tsx
// station-ui/src/components/Docs.tsx — 文件頁 #/docs、#/docs/prose（mockup-F7 data-block docs-page）。左邊分頁：搜尋結果、要處理的文件
// （健康表加清單，多「舊流程圖」一欄）、寫作風格（H1 的 Prose，這頁只選專案）；閱讀是右邊固定的一欄（舊頁 assets/station/docs-page.js 是
// dialog）。資料：GET /station/search、/station/docs-health（?fresh=1 重跑）、/station/doc；專案 map 卡取 station-data 的 projects[].docs。
// #/docs?path= 是 ⌘K 的文件項目：只帶 path，所以依序試每個專案的 pkey。
import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Copy, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Prose } from '@/components/Prose';
import { getJson, getText } from '@/lib/fetch';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import './Docs.css';

type Hit = { project: string; pkey: string; path: string; title: string | null; role: string; count: number; before: string; hit: string; after: string };
type Found = { q: string; n: number; hits: Hit[] };
type MapCard = { pkey: string; generatedAt?: string; buckets?: { label: string; count: number }[]; plannedNotBuilt?: string[]; filing?: { index: string; rows: { bucket: string; role: string }[] } | null };
type Entry = { pkey: string | null; proj: string; path: string; line: number; q: string; why: string; role?: string };
type Reader = { from: 'hits' | 'items'; at: number; list: Entry[] };
type Read = 'loading' | 'error' | { body: string } | null;
type Side = 'results' | 'health';

const num = (n: number | null | undefined) => Number(n || 0).toLocaleString('en-US');
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
const mark = (html: string, q: string) =>
  !q ? html : html.replace(/(<[^>]+>)|([^<]+)/g, (_m, tag?: string, txt?: string) => tag ?? (txt ?? '').replace(new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), '<mark class="dk-mark">$&</mark>'));
const inline = (s: string, q: string) =>
  mark(esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<span class="dk-a" title="$2">$1</span>'), q);

/** markdown → HTML 字串（先全部 esc）；每塊記得第一行，含 line 的那塊標 .hl；第一個 # 標題當 title，不畫進內文。 */
export function md(text: string, q = '', line = 0) {
  const L = text.split(/\r?\n/);
  const out: string[] = [];
  const meta: Record<string, string> = {};
  const LIST = /^\s*([-*]|\d+\.)\s+/;
  let i = 0;
  let title = '';
  if (L[0] === '---') {
    for (i = 1; i < L.length && L[i] !== '---'; i++) {
      const m = /^(\w+):\s*(.*)$/.exec(L[i]);
      if (m) meta[m[1]] = m[2];
    }
    i++;
  }
  const blk = (tag: string, from: number, to: number, html: string, cls = '') => {
    const hit = line > 0 && line >= from && line <= to;
    const c = [cls, hit ? 'hl' : ''].filter(Boolean).join(' ');
    out.push(`<${tag} data-l="${from}"${c ? ` class="${c}"` : ''}${hit ? ' id="dk-line"' : ''}>${html}</${tag}>`);
  };
  const tr = (r: string, td: string) => '<tr>' + r.trim().replace(/^\||\|$/g, '').split('|').map((c) => `<${td}>${inline(c.trim(), q)}</${td}>`).join('') + '</tr>';
  while (i < L.length) {
    const l = L[i];
    const a = i + 1;
    const h = /^(#{1,6})\s+(.*)$/.exec(l);
    if (!l.trim()) i++;
    else if (/^\s*(-{3,}|\*{3,})\s*$/.test(l)) (out.push('<hr>'), i++);
    else if (/^\s*```/.test(l)) {
      let e = i + 1;
      while (e < L.length && !/^\s*```/.test(L[e])) e++;
      blk('pre', a, e + 1, '<code>' + mark(esc(L.slice(i + 1, e).join('\n')), q) + '</code>');
      i = e + 1;
    } else if (h) {
      if (h[1].length === 1 && !title) title = h[2];
      else blk('h' + Math.min(h[1].length + 1, 5), a, a, inline(h[2], q));
      i++;
    } else if (/^\s*\|/.test(l)) {
      const rows: string[] = [];
      while (i < L.length && /^\s*\|/.test(L[i])) rows.push(L[i++]);
      const b = rows.filter((r) => !/^\s*\|[\s:|-]+\|\s*$/.test(r));
      blk('div', a, i, '<table><thead>' + tr(b[0] ?? '', 'th') + '</thead><tbody>' + b.slice(1).map((r) => tr(r, 'td')).join('') + '</tbody></table>', 'dk-tw');
    } else if (LIST.test(l)) {
      const tag = /^\s*\d+\./.test(l) ? 'ol' : 'ul';
      const items: { a: number; t: string }[] = [];
      for (; i < L.length && L[i].trim() && (LIST.test(L[i]) || /^\s{2,}\S/.test(L[i])); i++) {
        if (LIST.test(L[i])) items.push({ a: i + 1, t: L[i].replace(LIST, '') });
        else items[items.length - 1].t += ' ' + L[i].trim();
      }
      out.push(`<${tag}>` + items.map((it) => `<li data-l="${it.a}"${line === it.a ? ' class="hl" id="dk-line"' : ''}>${inline(it.t, q)}</li>`).join('') + `</${tag}>`);
    } else if (/^>/.test(l)) {
      const qq: string[] = [];
      while (i < L.length && /^>/.test(L[i])) qq.push(L[i++].replace(/^>\s?/, ''));
      blk('blockquote', a, i, inline(qq.join(' '), q));
    } else {
      const p: string[] = [];
      do p.push(L[i++]);
      while (i < L.length && L[i].trim() && !/^\s*(```|#{1,6}\s|\||([-*]|\d+\.)\s|>)/.test(L[i]));
      blk('p', a, i, inline(p.join(' '), q));
    }
  }
  return { html: out.join(''), meta, title };
}

const cards = (data: PageProps['data']) => (Array.isArray(data?.projects) ? (data.projects as { docs?: MapCard[] }[]) : []).flatMap((p) => p.docs ?? []);
const proseDirs = (data: PageProps['data']) => Object.keys((data?.profiles as { projects?: Record<string, unknown> } | undefined)?.projects ?? {});
const base = (dir: string) => dir.split(/[\\/]/).filter(Boolean).pop() ?? dir;

/** 依序試每個 pkey；網路斷了（status 0）就停。 */
async function readDoc(pkeys: string[], path: string): Promise<string | null> {
  for (const pkey of pkeys) {
    const got = await getText('/station/doc?pkey=' + encodeURIComponent(pkey) + '&path=' + encodeURIComponent(path));
    if (got.ok) return got.data;
    if (got.status === 0) return null;
  }
  return null;
}

/** 中間截：開頭讓位，檔名留著；title 帶全文（mockup-review F7：dk-proj 從中間截）。 */
function Mid({ text }: { text: string }) {
  const cut = Math.max(text.lastIndexOf('/'), text.lastIndexOf('\\'));
  const at = cut > 0 ? cut : Math.max(0, text.length - 10);
  return <span className="dk-mid" dir="auto" title={text}><span className="dk-mid-h">{text.slice(0, at)}</span><span className="dk-mid-t">{text.slice(at)}</span></span>;
}

export function Docs({ data, route, go }: PageProps) {
  const onProse = route.parts[0] === 'prose';
  const [side, setSide] = useState<Side>('results');
  const shown = onProse ? 'prose' : side;
  const [q, setQ] = useState('');
  const [round, setRound] = useState(0);
  const [res, setRes] = useState<Found | null>(null);
  const [searching, setSearching] = useState<'idle' | 'loading' | 'error'>('idle');
  const [reader, setReader] = useState<Reader | null>(null);
  const [read, setRead] = useState<Read>(null);
  const [copied, setCopied] = useState(false);
  const [proseAt, setProseAt] = useState<string | null>(null);
  const box = useRef<HTMLInputElement>(null);
  const entry = reader ? reader.list[reader.at] ?? null : null;
  const path = route.query.get('path');
  const dirs = proseDirs(data);
  const proseDir = proseAt && dirs.includes(proseAt) ? proseAt : dirs[0] ?? '';

  useEffect(() => {
    const text = q.trim();
    setSearching(text ? 'loading' : 'idle');
    if (!text) return setRes(null);
    let alive = true;
    const t = setTimeout(async () => {
      const got = await getJson<Found>('/station/search?q=' + encodeURIComponent(text));
      if (!alive) return;
      if (got.ok && Array.isArray(got.data?.hits)) (setRes(got.data), setSearching('idle'));
      else setSearching('error');
    }, 200);
    return () => (clearTimeout(t), void (alive = false));
  }, [q, round]);

  useEffect(() => {
    if (!path) return;
    setSide('results');
    setReader({ from: 'hits', at: 0, list: [{ pkey: null, proj: '', path, line: 0, q: '', why: '從 ⌘K 打開；這一頁依序在每個專案裡找這個路徑' }] });
  }, [path]);

  useEffect(() => {
    if (!entry) return;
    let alive = true;
    setRead('loading');
    void readDoc(entry.pkey ? [entry.pkey] : cards(data).map((c) => c.pkey), entry.path).then((b) => alive && setRead(b === null ? 'error' : { body: b }));
    return () => void (alive = false);
  }, [entry?.pkey, entry?.path, entry?.line]);

  const doc = useMemo(() => (read && typeof read === 'object' ? md(read.body, entry?.q ?? '', entry?.line ?? 0) : null), [read, entry?.q, entry?.line]);
  useEffect(() => document.getElementById('dk-line')?.scrollIntoView({ block: 'center' }), [doc]);

  const step = (by: number) => setReader((r) => (r && r.at + by >= 0 && r.at + by < r.list.length ? { ...r, at: r.at + by } : r));
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]') || (e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable],[role="tab"]'))) return;
      if (e.key === '/') (e.preventDefault(), box.current?.focus(), box.current?.select());
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') (e.preventDefault(), step(e.key === 'ArrowLeft' ? -1 : 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const openHit = (s: Found, i: number) =>
    setReader({ from: 'hits', at: i, list: s.hits.map((x) => ({ pkey: x.pkey, proj: x.project, path: x.path, line: 0, q: s.q, role: x.role, why: `含「${s.q}」${num(x.count)} 處，已標出` })) });
  const choose = (id: Side | 'prose') => {
    if (id === 'prose') return go(hrefOf('docs', 'prose'));
    setSide(id);
    if (onProse) go(hrefOf('docs'));
  };
  const copy = () => {
    if (entry) void navigator.clipboard?.writeText(entry.path).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const TABS: { id: Side | 'prose'; label: string; n: string | null }[] = [{ id: 'results', label: '搜尋結果', n: res ? String(res.hits.length) : null }, { id: 'prose', label: '寫作風格', n: null }];
  const pressed = (from: Reader['from'], i: number) => reader?.from === from && reader.at === i;

  const results = !q.trim() ? (
    <><p className="font-semibold">搜全部專案的文件內文</p><p className="dk-muted">在上面的格子打字，例如 <code>compact.at</code>：含這個字詞的 reference、guide、decision 頁會列在這裡，次數多的在上，點一頁就在右邊讀。</p></>
  ) : searching === 'error' ? (
    <div role="alert" className="dk-warn"><p><b>搜尋沒有回答</b></p><p>GET /station/search 沒有回應：搜尋要 node scripts/station.js serve 開著。確認 serve 在跑之後再試一次。</p>
      <Button variant="outline" size="sm" onClick={() => setRound((n) => n + 1)}>重試搜尋</Button></div>
  ) : !res || (searching === 'loading' && res.q !== q.trim()) ? (
    <p role="status" aria-busy="true" className="dk-muted">搜尋中…</p>
  ) : !res.hits.length ? (
    <><p className="dk-count" role="status"><span><b>0</b> 頁含「<span dir="auto">{res.q}</span>」</span></p>
      <p className="dk-muted">檢查拼字，或換一個字詞。archive、plan、report 不在搜尋範圍；要找計畫，到 Sessions 找那個任務。</p>
      <Button variant="outline" size="sm" onClick={() => setQ('')}>清空搜尋</Button></>
  ) : (
    <>
      <p className="dk-count" role="status"><span><b>{num(res.n)}</b> 頁含「<span dir="auto">{res.q}</span>」{res.n > res.hits.length ? `，列出次數最多的 ${res.hits.length} 頁` : ''}</span><span className="dk-muted">次數多的在上</span></p>
      <ol className="dk-list" aria-label="符合的文件">
        {res.hits.map((x, i) => (
          <li key={x.pkey + '\0' + x.path}><button type="button" className="dk-row" data-action="open-doc" aria-controls="dk-reader" aria-pressed={pressed('hits', i)} onClick={() => openHit(res, i)}>
            <span className="dk-row-top"><span className="dk-hit-t" dir="auto" dangerouslySetInnerHTML={{ __html: mark(esc(x.title || x.path), res.q) }} /><span className="dk-muted">{num(x.count)} 處</span></span>
            <span className="dk-snip" dir="auto">{x.before}<mark className="dk-mark">{x.hit}</mark>{x.after}</span>
            <span className="dk-row-top"><Mid text={x.project} /><Mid text={x.path} /><span className="dk-role">{x.role}</span></span>
          </button></li>
        ))}
      </ol>
      {res.n > res.hits.length && <p className="dk-muted">其餘 {num(res.n - res.hits.length)} 頁次數較少；加一個字詞把範圍縮小。</p>}
    </>
  );

  const prose = !dirs.length ? (
    <div data-block="docs-prose" data-state="empty"><p className="dk-muted">這一頁沒有列出任何專案的設定，所以沒有 .fankeel/prose.md 可以改；在專案裡跑過一次 fankeel，它就會出現在這裡。</p></div>
  ) : (
    <>
      <div className="dk-field">
        <label htmlFor="dk-pp" className="text-sm font-medium">專案</label>
        <select id="dk-pp" className="dk-select" value={proseDir} onChange={(e) => setProseAt(e.target.value)}>
          {dirs.map((p) => <option key={p} value={p} title={p}>{base(p)}</option>)}
        </select>
      </div>
      <Prose key={proseDir} project={proseDir} nonce={data?.nonce} />
    </>
  );

  return (
    <div data-block="docs-page" className="dk">
      <header data-block="docs-head" className="dk-head">
        <div><h1 className="text-xl font-semibold">文件</h1><p className="dk-muted">搜 {num(cards(data).length)} 個專案的 reference、guide、decision 內文；archive、plan、report 不搜。</p></div>
        <form role="search" aria-label="搜尋文件" className="dk-find" onSubmit={(e) => e.preventDefault()}>
          <label htmlFor="dk-q" className="text-sm font-medium">搜尋文件內文</label>
          <div className="dk-box"><Search className="size-4" aria-hidden />
            <input ref={box} id="dk-q" type="search" autoComplete="off" spellCheck={false} value={q} placeholder="例如 remote、ui.lang、compact.at" aria-controls="panel-results" aria-describedby="dk-q-hint" onChange={(e) => (setQ(e.target.value), choose('results'))} />
            <kbd className="dk-kbd">/</kbd></div>
          <p id="dk-q-hint" className="dk-muted text-xs">打字就搜，不用按 Enter。<kbd>/</kbd> 從這頁任何地方跳回這格；在別頁按 <kbd>Ctrl</kbd>+<kbd>K</kbd> 也搜得到文件。</p>
        </form>
      </header>
      <div className="dk-split">
        <section data-block="docs-tabs" className="dk-left" aria-label="結果與檢查">
          <div role="tablist" aria-label="文件頁" className="dk-tabs">
            {TABS.map((t, i) => (
              <button key={t.id} type="button" role="tab" id={'tab-' + t.id} aria-controls={'panel-' + t.id} aria-selected={shown === t.id} tabIndex={shown === t.id ? 0 : -1} className="dk-tab" onClick={() => choose(t.id)}
                onKeyDown={(e) => {
                  const next = e.key === 'ArrowRight' ? TABS[(i + 1) % TABS.length] : e.key === 'ArrowLeft' ? TABS[(i + TABS.length - 1) % TABS.length] : null;
                  if (next) (e.preventDefault(), choose(next.id), document.getElementById('tab-' + next.id)?.focus());
                }}>
                {t.label}{t.n && <span className="dk-tab-n">{t.n}</span>}
              </button>
            ))}
          </div>
          {shown === 'results' && <div role="tabpanel" id="panel-results" aria-labelledby="tab-results" data-block="docs-results" className="dk-panel">{results}</div>}
          {shown === 'prose' && <div role="tabpanel" id="panel-prose" aria-labelledby="tab-prose" className="dk-panel">{prose}</div>}
        </section>
        <article data-block="docs-reader" id="dk-reader" className="dk-reader" aria-labelledby="rd-t" data-state={!entry ? 'empty' : read === 'loading' || read === 'error' ? read : undefined}>
          {!entry || !reader ? (
            <><h2 id="rd-t" className="font-semibold">還沒打開文件</h2><p className="dk-muted">從左邊的搜尋結果或「要處理的文件」清單點一份，內容就顯示在這裡，搜的字詞會標出來；← → 換上一份、下一份。</p></>
          ) : (
            <>
              <header className="dk-rd-head">
                <div className="dk-rd-top"><Mid text={entry.proj || '—'} />{entry.role && <span className="dk-role">{entry.role}</span>}
                  <div className="dk-rd-nav" role="group" aria-label="換一份">
                    <Button variant="ghost" size="sm" aria-label="上一份" title="上一份（←）" disabled={reader.at === 0} onClick={() => step(-1)}><ChevronLeft /></Button>
                    <span className="dk-pos" aria-live="polite">{reader.at + 1} / {reader.list.length}</span>
                    <Button variant="ghost" size="sm" aria-label="下一份" title="下一份（→）" disabled={reader.at >= reader.list.length - 1} onClick={() => step(1)}><ChevronRight /></Button>
                  </div></div>
                <h2 id="rd-t" className="dk-rd-title" dir="auto">{doc?.title || entry.path.split('/').pop()}</h2>
                <p className="dk-muted">{entry.why}</p>
                {doc && (doc.meta.status || doc.meta.last_verified) && <dl className="dk-fm">{['status', 'last_verified'].filter((k) => doc.meta[k]).map((k) => <div key={k}><dt>{k}</dt><dd className="font-mono">{doc.meta[k]}</dd></div>)}</dl>}
              </header>
              {read === 'loading' ? <p className="dk-rd-body dk-muted" role="status" aria-busy="true">讀取中…</p>
                : read === 'error' ? <div className="dk-rd-body dk-warn" role="alert"><p><b>讀不到 {entry.path}</b></p><p>GET /station/doc 沒有給這份：檔案可能在搜尋之後被移走或改名，已經不在 git 追蹤裡。重新搜尋會拿到現在的路徑。</p></div>
                : <div className="dk-rd-body" tabIndex={0} aria-label="文件內容" dangerouslySetInnerHTML={{ __html: doc?.html || '<p class="dk-muted">這份文件是空的：只有標題，沒有內文。</p>' }} />}
              <footer className="dk-rd-foot"><Mid text={entry.path + (entry.line ? ':' + entry.line : '')} />
                <Button variant="outline" size="sm" onClick={copy}>{copied ? <Check /> : <Copy />}{copied ? '已複製' : '複製路徑'}</Button></footer>
            </>
          )}
        </article>
      </div>
    </div>
  );
}
```

4. In `station-ui/src/components/Docs.css`, write the whole file (the `.dk-mx`, `.dk-n`, `.dk-p`, `.dk-split-bar` and `.dk-sb` rules are for Task 2's table and map):

```css
/* station-ui/src/components/Docs.css — 文件頁（mockup-F7）；間距只用 4/8/16，灰字 --sd-muted-ink，警告 --sd-warn。Prose 裡面的樣式歸 H1。 */
.dk, .dk-left, .dk-panel, .dk-findings, .dk-field, .dk-find { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; }
.dk { gap: 16px; }
.dk-head, .dk-h-top, .dk-count { display: flex; flex-wrap: wrap; gap: 8px 16px; align-items: center; justify-content: space-between; }
.dk-find { gap: 4px; min-inline-size: min(100%, 24rem); }
.dk-box { display: flex; align-items: center; gap: 8px; min-block-size: 36px; padding-inline: 8px; border: 1px solid var(--border); border-radius: 6px; }
.dk-box input { flex: 1; min-inline-size: 0; background: transparent; outline: none; }
.dk-box:focus-within, .dk-tab:focus-visible, .dk-row:focus-visible, .dk-n:focus-visible, .dk-p:focus-visible, .dk-select:focus-visible { outline: 3px solid color-mix(in oklab, var(--ring) 50%, transparent); }
.dk-muted, .dk-ctx, .dk-n-ctx, .dk-tab-n, .dk-fm dt { color: var(--sd-muted-ink); }
.dk-warn { color: var(--sd-warn); display: flex; flex-direction: column; gap: 8px; }
.dk-ok { display: inline-flex; gap: 4px; align-items: center; }
.dk-split { display: grid; gap: 16px; grid-template-columns: minmax(0, 1fr); }
@media (min-width: 1024px) {
  .dk-split { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); align-items: start; }
  .dk-reader { position: sticky; top: 16px; max-block-size: calc(100dvh - 32px); }
}
.dk-tabs { display: flex; gap: 4px; border-block-end: 1px solid var(--border); }
.dk-tab { display: inline-flex; gap: 8px; align-items: center; min-block-size: 36px; padding-inline: 8px; border-block-end: 2px solid transparent; }
.dk-tab[aria-selected='true'] { border-block-end-color: var(--foreground); font-weight: 600; }
.dk-list { display: flex; flex-direction: column; gap: 4px; }
.dk-row { display: flex; flex-direction: column; gap: 4px; inline-size: 100%; padding: 8px; text-align: start; border-radius: 6px; }
.dk-row:hover, .dk-row[aria-pressed='true'], .dk-mx tr.is-on { background: var(--accent); }
.dk-row:active { background: color-mix(in oklab, var(--accent) 70%, transparent); }
.dk-row[aria-pressed='true'] { box-shadow: inset 4px 0 0 var(--foreground); }
.dk-row-top { display: flex; gap: 8px; align-items: baseline; min-inline-size: 0; }
.dk-hit-t, .dk-mid-h { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dk-hit-t { flex: 1; font-weight: 600; }
.dk-snip { font-size: 13px; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
.dk-role { flex: none; font-size: 12px; padding-inline: 4px; border: 1px solid var(--border); border-radius: 4px; }
.dk-mid { display: inline-flex; min-inline-size: 0; max-inline-size: 100%; }
.dk-mid-t { flex: none; white-space: nowrap; }
mark.dk-mark { background: color-mix(in oklab, var(--sd-warn) 35%, transparent); color: inherit; padding: 0; }
.dk-caps { display: flex; gap: 16px; }
.dk-mx { border-collapse: collapse; font-size: 13px; }
.dk-mx th, .dk-mx td { padding: 4px 8px; border-block-end: 1px solid var(--border); text-align: center; }
.dk-mx th[scope='row'] { text-align: start; display: flex; flex-direction: column; gap: 4px; max-inline-size: 16rem; }
.dk-n, .dk-p { min-block-size: 24px; min-inline-size: 24px; padding-inline: 4px; border-radius: 4px; font-variant-numeric: tabular-nums; }
.dk-n { background: color-mix(in oklab, var(--sd-warn) 18%, transparent); }
.dk-n[aria-pressed='true'] { box-shadow: inset 0 0 0 2px var(--sd-warn); }
.dk-reader { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; padding: 16px; border: 1px solid var(--border); border-radius: 10px; }
.dk-rd-top, .dk-rd-foot { display: flex; gap: 8px; align-items: center; justify-content: space-between; min-inline-size: 0; }
.dk-rd-nav { margin-inline-start: auto; display: flex; gap: 4px; align-items: center; flex: none; font-variant-numeric: tabular-nums; }
.dk-rd-title { font-size: 18px; font-weight: 600; overflow-wrap: anywhere; }
.dk-fm { display: flex; flex-wrap: wrap; gap: 8px 16px; font-size: 12px; }
.dk-rd-body { flex: 1; min-block-size: 0; overflow: auto; font-size: 14px; line-height: 1.6; overflow-wrap: anywhere; }
.dk-rd-body > * + * { margin-block-start: 8px; }
.dk-rd-body :is(h2, h3, h4, h5) { font-weight: 600; margin-block-start: 16px; }
.dk-rd-body :is(ul, ol) { list-style: disc; padding-inline-start: 24px; }
.dk-rd-body ol { list-style: decimal; }
.dk-rd-body :is(pre, .dk-tw) { overflow-x: auto; }
.dk-rd-body pre { padding: 8px; background: var(--muted); }
.dk-rd-body :is(td, th) { padding: 4px 8px; border: 1px solid var(--border); }
.dk-rd-body .hl { background: color-mix(in oklab, var(--sd-warn) 18%, transparent); box-shadow: inset 4px 0 0 var(--sd-warn); }
.dk-split-bar { display: flex; gap: 4px; block-size: 8px; }
.dk-sb { background: var(--sd-muted-ink); }
.dk-sb-current { background: var(--sd-ok); }
.dk-sb-planned { background: var(--sd-warn); }
.dk-select { align-self: start; min-block-size: 36px; border: 1px solid var(--border); border-radius: 6px; padding-inline: 8px; background: var(--background); }
@media (pointer: coarse) { .dk-row, .dk-n, .dk-p, .dk-tab, .dk-select { min-block-size: 44px; } }
```

5. Run it and watch it pass, then the type check.

```sh
cd station-ui && npx vitest run src/components/Docs.test.tsx
cd station-ui && npm run check
```

6. Commit: `station-ui: 文件頁 Docs (search, reader column, prose tab)`.

## Task 2: 文件頁：要處理的文件與專案 map

**Flows:** F7

**Files:**
- Modify: `station-ui/src/components/Docs.tsx` — 加「要處理的文件」分頁：健康表（含「舊流程圖」欄）、每格的清單、重新檢查、專案 map 對話框
- Test: `station-ui/src/components/Docs.test.tsx`
- Read: `station-ui/src/components/ui/dialog.tsx` — `Dialog`、`DialogContent`、`DialogTitle`、`DialogDescription`
- Read: `station-ui/src/lib/fetch.ts` — `getJson`（A）
- Read: `scripts/docs-health.js` — `cells` 七格的 item 形狀（`:46-61`）
- Read: `assets/station/docs-page.js` — 舊健康表、清單與專案 map
- Read: `.fankeel/build/task-20261116T163417/scratch/f7/r-docs.js` — mockup 的 `D.KINDS`、`D.health`、`D.findings`、`D.project`

**Interfaces:**
- Consumes: `Docs`、`Mid`、`num`、`cards`、`type MapCard`、`type Reader`、`openHit` 旁的 `setReader`、`TABS`（Task 1，同一個檔）；`getJson<T>(url: string, fetchImpl?: typeof fetch): Promise<Got<T>>`（`station-ui/src/lib/fetch.ts`，A）
- Produces: `Docs(props: PageProps): JSX.Element` 多一個 `health` 分頁（`data-block="docs-health"`、`docs-findings`、`docs-project`）；簽名不變

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `station-ui/src/components/Docs.test.tsx`, add these cases at the end of the `describe('Docs', …)` block, after the reader error case:

```tsx
  it('the health tab has the 舊流程圖 column; a cell lists its findings and one opens at its line', async () => {
    serve();
    draw();
    fireEvent.click(screen.getByRole('tab', { name: /要處理的文件/ }));
    await screen.findByRole('columnheader', { name: '舊流程圖' });
    expect(document.querySelector('[data-block="docs-findings"]')?.textContent).toContain('流程圖 route 和程式碼畫的不一樣');
    fireEvent.click(screen.getByRole('button', { name: 'fankeel：壞掉的連結 2 條，看清單' }));
    const rows = document.querySelectorAll('[data-block="docs-findings"] [data-action="open-doc"]');
    expect(rows).toHaveLength(2);
    fireEvent.click(rows[1] as HTMLElement);
    await waitFor(() => expect(reader().querySelector('.dk-rd-body .hl')?.textContent).toBe('三 Band'));
  });
  it('the project name opens its map card; 重新檢查 asks for a fresh run', async () => {
    const f = serve();
    draw();
    fireEvent.click(screen.getByRole('tab', { name: /要處理的文件/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'fankeel' }));
    const dlg = await screen.findByRole('dialog');
    expect(dlg.getAttribute('data-block')).toBe('docs-project');
    expect(dlg.textContent).toContain('planned, not built · 0');
    fireEvent.keyDown(dlg, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    fireEvent.click(screen.getByRole('button', { name: /重新檢查/ }));
    await waitFor(() => expect(f.mock.calls.map((c) => c[0])).toContain('/station/docs-health?fresh=1'));
  });
```

2. Run it and watch it fail.

```sh
cd station-ui && npx vitest run src/components/Docs.test.tsx
```

The two new cases fail: there is no 要處理的文件 tab.

3. Write the implementation. In `station-ui/src/components/Docs.tsx`, replace the lucide import line with these two lines:

```tsx
import { Check, ChevronLeft, ChevronRight, Copy, RefreshCw, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
```

4. In `station-ui/src/components/Docs.tsx`, insert this block immediately above `export function Docs({ data, route, go }: PageProps) {`:

```tsx
type Item = { path: string; target?: string; docAge?: number; declared?: boolean; sub?: string | null; age?: number; named?: number; dir?: string; total?: number; missing?: string; name?: string; tag?: string; note?: string };
type Cell = { n: number; items?: Item[] };
type Row = { pkey: string; name: string; dir: string; files: number; noTree: boolean; last: string | null; cells: Record<string, Cell | null> };
type Health = { at: string; projects: Row[] };

const KINDS = [
  { k: 'drift', src: 'docs-audit', ctx: false, s: '要重讀', l: '要重讀的頁', tip: '頁面上次確認之後，它描述的程式碼又改了，內容可能已經不對。', fix: '重讀頁面：內容還對就更新 last_verified，不對就改內容。' },
  { k: 'landed', src: 'docs-audit', ctx: false, s: '可歸檔', l: '可歸檔的計畫', tip: '計畫點名的檔案都已建好或刪掉，而且 3 天以上沒動。', fix: '確認做完，就把計畫移進 archive。' },
  { k: 'index', src: 'docs-audit', ctx: false, s: '索引要改', l: 'README 要改的列', tip: '索引列了不存在的頁，或漏了現有的頁。', fix: '漏的補一列，指空的刪掉。' },
  { k: 'diagram', src: 'docs-audit', ctx: false, s: '圖缺檔', l: '要補檔的圖', tip: '一張 mermaid 圖列出某個目錄的檔案，目錄後來多了檔。', fix: '把缺的檔名補進圖。' },
  { k: 'flows', src: 'docs-audit', ctx: false, s: '舊流程圖', l: '要重貼的流程圖', tip: '頁裡由 scripts/flows.js 貼上的流程圖，和程式碼現在畫出來的不一樣。', fix: '跑 node scripts/flows.js gen 重貼。' },
  { k: 'broken', src: 'docs-check', ctx: false, s: '壞連結', l: '壞掉的連結', tip: '連結或 path:line 引用已經對不上。', fix: '改成現在的路徑或行號；引用附上引文，行號移位時就會被抓到。' },
  { k: 'unfiled', src: 'docs-audit', ctx: true, s: '沒人查', l: '沒人檢查的檔', tip: '不在 .fankeel/docs.json 任何分類裡，左邊六項都沒檢查到它們；只供參考，不算缺陷。', fix: '是文件，就在 docs.json 給它們一個分類。' },
];
const kindOf = (k: string) => KINDS.find((K) => K.k === k) ?? KINDS[0];
const TAG: Record<string, string> = { gone: '指向的東西不在了', moved: '行號移位', 'past-end': '超過檔尾', orphan: '找不到宣告', 'open-fence': 'code fence 沒關', 'long-sentence': '句子太長', 'into-archive': '指進 archive', binding: 'binding 超過七條', 'bare-code': '沒標語言的 code' };
const pad = (n: number) => String(n).padStart(2, '0');
const when = (iso?: string | null, d = new Date(iso ?? '')) => (iso && Number.isFinite(d.getTime()) ? `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}` : '—');
const split = (p: string, m = /^(.*?)(?::(\d+))?$/.exec(p) as RegExpExecArray) => ({ file: m[1], line: m[2] ? Number(m[2]) : 0 });

function noteOf(k: string, it: Item) {
  if (k === 'drift') return `${it.docAge} 天前${it.declared ? '確認過' : '最後修改'}；之後 ${it.target} 又改了`;
  if (k === 'landed') return `點名的 ${it.named} 個檔都在；${it.age} 天沒動`;
  if (k === 'index') return it.target ? `索引列了 ${it.target}，它不在了` : '索引沒列這份';
  if (k === 'diagram') return `${it.dir} 有 ${it.total} 個檔，圖只列 ${it.named} 個；缺 ${it.missing}`;
  if (k === 'flows') return `流程圖 ${it.name} 和程式碼畫的不一樣`;
  const m = k === 'broken' ? /^(names|links to) (.*)$/.exec(it.note ?? '') : null;
  return m ? (m[1] === 'names' ? '點名 ' : '連到 ') + m[2] : k === 'broken' ? it.note ?? '' : '';
}
const defects = (p: Row) => KINDS.reduce((a, K) => a + (K.ctx ? 0 : p.cells[K.k]?.n ?? 0), 0);
function pickOf(rows: Row[], want: { pkey: string; k: string } | null) {
  const row = want && rows.find((p) => p.pkey === want.pkey);
  if (row && want && row.cells[want.k]?.n) return { row, k: want.k };
  for (const p of rows) for (const K of KINDS) if (!K.ctx && p.cells[K.k]?.n) return { row: p, k: K.k };
  return null;
}

function ProjectMap({ row, card }: { row: Row; card: MapCard | null }) {
  const b = card?.buckets ?? [];
  const tot = b.reduce((a, x) => a + x.count, 0);
  const planned = card?.plannedNotBuilt ?? [];
  return (
    <>
      <DialogTitle dir="auto">{row.name}</DialogTitle>
      <DialogDescription className="font-mono" dir="auto">{row.dir}</DialogDescription>
      {!card ? <p className="text-sm">這個專案沒有 <code>.fankeel/map.md</code>。在它的根目錄跑 <code>node scripts/map.js</code> 寫一份，這裡就會列出狀態、還沒建的計畫和歸檔位置。</p> : (
        <>
          <h3 className="text-sm font-semibold">狀態 <span className="dk-muted">map 數到 {num(tot)} 份</span></h3>
          {tot ? <div className="dk-split-bar" role="img" aria-label={b.map((x) => x.label + ' ' + x.count).join('、')}>{b.map((x) => <i key={x.label} className={'dk-sb dk-sb-' + x.label} style={{ flex: `${x.count} 1 0` }} />)}</div>
            : <p className="dk-muted">這份 map 是舊格式，沒有狀態統計；重跑 node scripts/map.js 會補上。</p>}
          <h3 className="text-sm font-semibold">還沒建 <span className="dk-muted">planned, not built · {planned.length}</span></h3>
          {planned.length ? <ul>{planned.map((x) => <li key={x}><Mid text={x} /></li>)}</ul> : <p className="dk-muted">沒有。</p>}
          <h3 className="text-sm font-semibold">歸檔位置 <span className="dk-muted">{card.filing ? 'index · ' + card.filing.index : '沒宣告文件樹'}</span></h3>
          {card.filing?.rows.length ? <table className="dk-mx"><caption className="sr-only">每個目錄當哪一種文件檢查</caption><thead><tr><th scope="col">目錄</th><th scope="col">當作</th></tr></thead>
            <tbody>{card.filing.rows.map((r) => <tr key={r.bucket}><td><Mid text={r.bucket} /></td><td><span className="dk-role">{r.role}</span></td></tr>)}</tbody></table>
            : <p className="dk-muted">每份 markdown 都當 reference 檢查。</p>}
          <p className="dk-muted text-xs"><code>.fankeel/map.md</code> 生成於 {when(card.generatedAt)}</p>
        </>
      )}
    </>
  );
}

```

5. In `station-ui/src/components/Docs.tsx`, inside `Docs`, replace the line that begins `const TABS: { id: Side | 'prose'; label: string; n: string | null }[] =` with this block (the health state, its loader, the list opener, the table and the three-tab list):

```tsx
  const [health, setHealth] = useState<Health | null>(null);
  const [healthErr, setHealthErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [want, setWant] = useState<{ pkey: string; k: string } | null>(null);
  const [mapOf, setMapOf] = useState<Row | null>(null);
  const loadHealth = async (fresh: boolean) => {
    setBusy(true);
    const got = await getJson<Health>('/station/docs-health' + (fresh ? '?fresh=1' : ''));
    setBusy(false);
    return got.ok ? (setHealth(got.data), setHealthErr(null)) : setHealthErr(got.why || 'station 回了 ' + got.status);
  };
  useEffect(() => void loadHealth(false), []);
  const openItem = (row: Row, k: string, i: number) => {
    const K = kindOf(k);
    const list = (row.cells[k]?.items ?? []).map((it) => {
      const p = split(it.path);
      return { pkey: row.pkey, proj: row.name, path: p.file, line: p.line, q: '', why: [K.l, it.tag ? TAG[it.tag] ?? it.tag : '', noteOf(k, it), p.line ? `停在第 ${p.line} 行` : ''].filter(Boolean).join(' · ') };
    });
    setReader({ from: 'items', at: i, list });
  };
  const rows = (health?.projects ?? []).slice().sort((a, b) => String(b.last).localeCompare(String(a.last)));
  const bad = rows.filter((p) => defects(p) > 0).length;
  const sel = pickOf(rows, want);
  const TABS: { id: Side | 'prose'; label: string; n: string | null }[] = [{ id: 'results', label: '搜尋結果', n: res ? String(res.hits.length) : null },
    { id: 'health', label: '要處理的文件', n: health ? bad + ' 個專案' : null }, { id: 'prose', label: '寫作風格', n: null }];
```

6. In `station-ui/src/components/Docs.tsx`, insert this block immediately above the line `const prose = !dirs.length ? (`:

```tsx
  const findings = (row: Row, k: string, K = kindOf(k), c = row.cells[k] as Cell, items = c.items ?? []) => (
    <section data-block="docs-findings" className="dk-findings" aria-labelledby="dk-f-h">
      <h3 id="dk-f-h" className="text-sm font-semibold"><Mid text={row.name} /> · {K.l} <span className="dk-muted">{num(c.n)} 條 · <span className="font-mono">{K.src}</span></span></h3>
      <p className="text-sm">{K.tip} {K.fix}</p>
      {items.length ? (
        <ol className="dk-list" aria-labelledby="dk-f-h">
          {items.map((it, i) => {
            const p = split(it.path);
            const n = noteOf(k, it);
            return (
              <li key={it.path + i}><button type="button" className="dk-row" data-action="open-doc" aria-controls="dk-reader" aria-pressed={pressed('items', i)} onClick={() => openItem(row, k, i)}>
                <span className="dk-row-top"><Mid text={p.file} />{p.line > 0 && <span className="dk-muted">:{p.line}</span>}{it.tag && <span className="dk-role">{TAG[it.tag] ?? it.tag}</span>}</span>
                {n && <span className="dk-muted">{n}</span>}
                {it.sub && !/no commit subject/.test(it.sub) && <span className="dk-muted" dir="auto">之後的提交：{it.sub}</span>}
              </button></li>
            );
          })}
        </ol>
      ) : <p className="dk-muted">{K.src} 只給這一項的數字（{num(c.n)} 份），不列檔名。完整清單要在終端跑下面那一行。</p>}
      <p className="dk-muted text-xs">{items.length < c.n ? `列出前 ${num(items.length)} 條，共 ${num(c.n)} 條` : `共 ${num(c.n)} 條`}；完整清單：<code>node scripts/{k === 'unfiled' ? 'docs-check' : K.src}.js --root {row.dir}</code></p>
    </section>
  );

  const rerun = <Button variant="outline" size="sm" disabled={busy} aria-busy={busy || undefined} onClick={() => void loadHealth(true)}><RefreshCw />{busy ? '檢查中…' : '重新檢查'}</Button>;
  const healthBody = !health ? (
    healthErr ? <div role="alert" className="dk-warn"><p>讀不到文件檢查：{healthErr}。確認 station serve 在跑，再按重新檢查。</p>{rerun}</div>
      : <p role="status" aria-busy="true" className="dk-muted">每個專案跑一次 docs-check 與 docs-audit，第一次要幾秒…</p>
  ) : (
    <>
      <div className="dk-h-top">
        <p className="dk-caps"><span><b>{num(rows.length)}</b> 個專案</span><span><b>{num(rows.reduce((a, p) => a + (p.files || 0), 0))}</b> 份 markdown</span><span><b>{num(bad)}</b> 個有缺陷</span></p>
        {rerun}<span className="dk-muted">上次 {when(health.at)}，結果留 10 分鐘</span>
      </div>
      {healthErr && <p role="alert" className="dk-warn">這次沒有讀到：{healthErr}；表上是上次的結果。</p>}
      <div className="sd-scroll"><table className="dk-mx">
        <caption className="sr-only">每個專案在每一項檢查的條數；專案依最近的修改排序</caption>
        <thead><tr><th scope="col">專案</th>{KINDS.map((K) => <th key={K.k} scope="col" title={K.l} className={K.ctx ? 'dk-ctx' : undefined}>{K.s}</th>)}</tr></thead>
        <tbody>{rows.map((p) => (
          <tr key={p.pkey} className={sel?.row.pkey === p.pkey ? 'is-on' : undefined}>
            <th scope="row"><button type="button" className="dk-p" aria-haspopup="dialog" title={p.dir + '：看它的 map'} onClick={() => setMapOf(p)}><Mid text={p.name} /></button><span className="dk-muted text-xs">{num(p.files)} 份 · {when(p.last)}</span></th>
            {KINDS.map((K) => {
              const c = p.cells[K.k];
              const na = K.k === 'unfiled' && p.noTree;
              if (!c?.n) return <td key={K.k} className="dk-ok">{na ? <span title={p.name + ' 沒宣告文件樹，不分歸檔'}>—</span> : <Check className="size-4" aria-hidden />}<span className="sr-only">{na ? '沒宣告文件樹' : '沒有'}</span></td>;
              return <td key={K.k}><button type="button" className={'dk-n' + (K.ctx ? ' dk-n-ctx' : '')} aria-pressed={sel?.row.pkey === p.pkey && sel.k === K.k} aria-label={`${p.name}：${K.l} ${num(c.n)} 條，看清單`} onClick={() => setWant({ pkey: p.pkey, k: K.k })}>{num(c.n)}</button></td>;
            })}
          </tr>
        ))}</tbody>
      </table></div>
      <details className="dk-key"><summary>每一欄在查什麼</summary><dl>{KINDS.map((K) => <div key={K.k}><dt>{K.l} <span className="dk-muted font-mono">{K.src}</span></dt><dd>{K.tip}</dd></div>)}</dl></details>
      {sel ? findings(sel.row, sel.k) : <p className="dk-muted">每個專案每一項都沒問題。下次有頁面該重讀、連結壞掉，這張表會標出條數。</p>}
    </>
  );

```

7. In `station-ui/src/components/Docs.tsx`, insert this line immediately below the line that begins `{shown === 'results' && <div role="tabpanel" id="panel-results"`:

```tsx
          {shown === 'health' && <div role="tabpanel" id="panel-health" aria-labelledby="tab-health" data-block="docs-health" data-state={health ? undefined : healthErr ? 'error' : 'loading'} className="dk-panel">{healthBody}</div>}
```

8. In `station-ui/src/components/Docs.tsx`, the page's closing lines — from the article close tag that ends the reader column to the end of the component — become (the map dialog goes in before the page's last closing div):

```tsx
        </article>
      </div>
      <Dialog open={mapOf !== null} onOpenChange={(o) => !o && setMapOf(null)}>
        <DialogContent data-block="docs-project">{mapOf && <ProjectMap row={mapOf} card={cards(data).find((c) => c.pkey === mapOf.pkey) ?? null} />}</DialogContent>
      </Dialog>
    </div>
  );
}
```

9. Run it and watch it pass, then the whole station-ui suite and the type check.

```sh
cd station-ui && npx vitest run src/components/Docs.test.tsx
cd station-ui && npm run check
cd station-ui && npm test
```

10. Commit: `station-ui: 文件頁健康表 (舊流程圖, findings, project map)`.

## Coverage

| promise | task |
|---|---|
| F7 guest 搜尋文件 2 nav → docs 或 ⌘K — docs (new；⌘K merged)：結果清單；done when 文件內容顯示，`data-action="open-doc"` | Task 1（文件頁、結果清單、閱讀欄、`open-doc` 測試、`#/docs?path=` 從 ⌘K 打開）；⌘K 的「文件」組本身是 H1 |
| prose 編輯器放 F7 文件頁的 prose 分頁；設定頁不放。 | Task 1（hash `docs/prose` 打開「寫作風格」分頁、選專案、畫 H1 的 `Prose`）；`Prose` 本身是 H1，設定頁不放由 J1 負責 |
| mockups.md：閱讀改成右側固定欄（舊頁是 dialog） | Task 1（`.dk-reader` 在 `.dk-split` 的右欄，1024px 以上 sticky） |
| mockups.md：健康表多「舊流程圖」欄 | Task 2（`KINDS` 的 `flows` 欄，測試斷言 columnheader「舊流程圖」） |
| mockups.md：⌘K 多「文件」一組 | struck — H1 的 Palette，不在這組 |
| mockup-review.md F7：dk-proj 從中間截並帶 title；灰字改 `--sd-muted-ink`；dk-p 至少 24px；split-bar gap 4px；dk-mark padding 0 | Task 1（`Mid`、`Docs.css`）、Task 2（`dk-p` 專案按鈕、split-bar） |
