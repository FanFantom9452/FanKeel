---
status: design-intent
last_verified: 2026-11-17
---

# 週報頁（F8）搬到 React Implementation Plan

**Goal:** 在 station-ui 寫出 `Weekly` 頁（`#/weekly`、`#/weekly/<until>`），照 mockup-F8 列出歷次週報、把那份週報放進 iframe、在右欄回覆想請教的問題，並用一顆「儲存 N 則回覆」把改過的回覆一次送出。
**Architecture:** 一個元件檔 `Weekly.tsx`，props 是 A 組的 `PageProps`；清單讀 `GET /station/weekly`（`scripts/station.js:717-724`），週報本體是 iframe 指向 X 組的 `GET /station/weekly/<until>.html`，同一份 HTML 再抓一次文字、用 `DOMParser` 從 `lib/weekly-render.js:437-451` 畫的 `.q[data-q]` 讀出題目與已存回覆；回覆照舊打 `POST /station/weekly/<until>/reply`（`scripts/station.js:741-750`），存好後重載 iframe。iframe 跟系統深淺色走，不接站內的 theme。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`strict`）、vite 8.3.8、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、tailwindcss 4.3.5、lucide-react 1.72.0、shadcn `Button`（`station-ui/src/components/ui/button.tsx`）。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- 本組只寫 `station-ui/src/components/Weekly.tsx`、`station-ui/src/components/Weekly.test.tsx`、`station-ui/src/components/Weekly.css`（索引 I 列的 owns）；其他檔一律只讀。
- 不重建 `assets/station-v2/`（只有 W 組重建）；不改 `station-ui/src/index.css`（A 組的），頁面樣式放 `Weekly.css`，由 `Weekly.tsx` `import`。
- 路由與讀取只走 A 組的共用介面：`PageProps`、`hrefOf`、`parseRoute` 取自 `@/lib/route`（`station-ui/src/lib/route.ts`）；`getJson`、`postForm`、型別 `Got` 取自 `@/lib/fetch`（`station-ui/src/lib/fetch.ts`）。`#/weekly/<until>` 時 `route.parts = [until]`。
- 匯出名字照索引「頁元件」列：`Weekly`，props 是 `PageProps`，在 `station-ui/src/components/Weekly.tsx`。
- 不加相依套件（`station-ui/package.json` 是 `devDependencies` 全釘版本；CONTRIBUTING.md「Maintenance — no new dependency」）。
- `station-ui/tsconfig.json`：`"strict": true`、`"jsx": "react-jsx"`、`"paths": { "@/*": ["./src/*"] }`；`@types/react` 19 沒有全域 `JSX` 命名空間，型別用 `ReactNode`。
- 每個 task 結束時 station-ui 的 `npm run check`（`tsc --noEmit`）與 `npm test`（`vitest run`）都要綠；implementer 只跑自己的 `cd station-ui && npx vitest run src/components/Weekly.test.tsx`，加上 `npm run check`。
- UI 文字一律繁體中文，照 mockup-F8 的字句；間距只用 4/8/16/24/32/48；顏色只用 token（`--sd-ok`、`--sd-muted-ink` 由 A 的 `index.css` 定義）。
- 捲動框加 A 的共用 `.sd-scroll`（`position: relative; min-inline-size: 0`），sr-only 才不會把頁面撐寬（mockup-review.md 共通項）。
- 頁面 CSS 全部打包進同一份 `app.css`：`Weekly.css` 只定義 `sd-wk` 開頭的 class，不定義別頁也會用的名字（`.sd-h1`、`.sd-chip` 之類改用 tailwind class）。
- 版號只用 `scripts/version.js` 移，本組不升版（索引：升版在 land 時做）。
- 每個 Dispatch 行：`implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)`。

## Risks

- A 的 `fetch.ts` 若把 `fetch` 在模組載入時綁死（例如 `const f = fetch` 寫在頂層），測試的 `vi.stubGlobal('fetch', …)` 接不到 — Task 1 — 先讀 `station-ui/src/lib/fetch.ts`，確認預設參數是在呼叫時才取 `fetch`（`fetchImpl = fetch` 寫在參數列就是）；若是頂層綁定，把 `stubFetch` 改在 `vi.hoisted` 裡先 stub，不改 fetch.ts。
- X 的 `/station/weekly/<until>.html` 若仍呼叫 `replies.injectEditor`（現在 `scripts/station.js:738` 會），iframe 裡也會出現 reply.js 的文字框與「儲存」鈕，和右欄重複 — Task 2 — 先讀 `scripts/station.js` 那段；仍有 injectEditor 時照樣寫完本組，並在回報裡告訴 plan session（那是 X 的檔，本組不改）。
- 題目的來源是 `lib/weekly-render.js:442` 的標記（`.q[data-q]`、`.q-who b`、`.q-text`、`.q-reply .ans`、`.ans-meta .mono`）；它變了 `parseQuestions` 就讀不到 — Task 1 — 先對照 `lib/weekly-render.js:437-451`，測試 fixture `QHTML` 照那一行抄。
- `GET /station/weekly` 的每一列沒有題數（`lib/weekly-store.js:44-51`），mockup 清單上的「N 題待回覆」只畫得出正在看的那一份 — Task 1 — 只對 `due.until === r.until` 那列畫，其餘列不畫，不另開端點。
- `route.parts[0]` 若 A 沒照共用介面給 `until` — Task 1 — 測試用 `parseRoute('#/weekly/2026-10-27')`，不手寫 `Route`，A 的形狀不對時這裡會先紅。

## Task 1: 週報頁 — 清單、iframe、複製指令

**Flows:** F8

**Files:**
- Modify: `station-ui/src/components/Weekly.tsx` — 新檔：`Weekly` 頁、`WeeklyCopy`、`WeeklyDoc`、`WeeklyList`，與日期、題目解析的純函式
- Modify: `station-ui/src/components/Weekly.css` — 新檔：mockup-F8 的 `sd-wk-*` 樣式
- Test: `station-ui/src/components/Weekly.test.tsx`
- Read: `station-ui/src/lib/route.ts` — `PageProps`、`hrefOf`、`parseRoute`（A 組，共用介面）
- Read: `station-ui/src/lib/fetch.ts` — `getJson`、`Got`（A 組，共用介面）；預設 `fetch` 是否在呼叫時才取
- Read: `station-ui/src/components/ui/button.tsx` — `Button`、`buttonVariants`
- Read: `station-ui/src/index.css` — `.sd-scroll` 與 `--sd-ok`、`--sd-muted-ink`（A 組）
- Read: `assets/station/weekly-page.js` — 舊頁的複製、區間文字、清單欄位（:47-57、:83-129、:149-163）
- Read: `scripts/station.js` — `GET /station/weekly` 與 `/station/weekly/<until>.html`（:717-740）
- Read: `lib/weekly-store.js` — `list()` 每列的欄位（:38-54）
- Read: `lib/weekly-render.js` — `questionsSection` 的題目標記（:437-451）
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F8.html` — weekly-head、weekly-copy、weekly-doc、weekly-list 與狀態表（:324-392、:455-492、:505-521）

**Interfaces:**
- Consumes: `PageProps`、`hrefOf(page: PageKey, ...parts: string[]): string`、`parseRoute(hash: string): Route`（`@/lib/route`）；`getJson<T>(url: string, fetchImpl?: typeof fetch): Promise<Got<T>>`、`type Got<T> = { ok: true; data: T } | { ok: false; status: number; why: string }`（`@/lib/fetch`）；X 組的 `GET /station/weekly/<until>.html`（200 `text/html`，不含 weekly-nav，沒有那份回 404）
- Produces: `export function Weekly(props: PageProps)`；`export type Report = { until: string; since: string; done: number; ongoing: number; projects: string[]; html: boolean }`；`export type Question = { id: string; repo: string; text: string; reply: string; at: string }`；`export type DocState = { st: 'loading' } | { st: 'error'; status: number; why: string } | { st: 'ok'; questions: Question[] }`；`export type ListState`、`export type Due = { until: string; open: number; total: number }`；`export const H2: string`、`export const CODE: string`；`export function parseQuestions(html: string): Question[]`、`dayAfter(d: string): string`、`spanDays(a: string, b: string): number`、`rangeText(a: string, b: string): string`、`htmlUrl(until: string): string`、`getText(url: string): Promise<Got<string>>`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `station-ui/src/components/Weekly.test.tsx`, write the whole file:

```tsx
// station-ui/src/components/Weekly.test.tsx — F8 週報頁：清單、iframe、複製指令、題目與回覆（mockup-F8.html）。
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hrefOf, parseRoute } from '@/lib/route';
import { Weekly, dayAfter, parseQuestions, rangeText, spanDays } from './Weekly';

const REPORTS = [
  { until: '2026-10-30', since: '2026-10-24', done: 13, ongoing: 0, projects: ['Trovara', 'ils-bench', 'SBIR文書'], html: true },
  { until: '2026-10-27', since: '2026-10-17', done: 15, ongoing: 2, projects: ['fankeel'], html: true },
  { until: '2026-10-20', since: '2026-10-14', done: 1, ongoing: 0, projects: [], html: false },
];
// 題目標記照 lib/weekly-render.js:442 抄。
const Q = (id: string, repo: string, text: string, reply: string) =>
  `<div class="q" role="listitem" data-q="${id}"><span class="q-who"><span class="proj-chip"><b>${repo}</b></span></span><div class="q-body"><p class="q-text">${text}</p>
<div class="q-reply"><span class="k">回覆</span>${reply ? `<p class="ans">${reply}</p><p class="ans-meta">已存 <span class="mono">10/31 09:12</span></p>` : '<p class="ans none">尚未回覆</p>'}</div></div></div>`;
const QHTML = `<html><body><section class="qs" data-block="questions" aria-labelledby="h-questions">
<div class="panel q-list" role="list">
${Q('q1', 'Trovara', '先補哪一環？', '先做維修卡')}
${Q('q2', 'ils-bench', '規則要停掉嗎？', '')}
</div>
</section></body></html>`;

const res = (status: number, text: string) =>
  ({ ok: status >= 200 && status < 300, status, text: async () => text, json: async () => JSON.parse(text) }) as unknown as Response;
type Call = { url: string; init?: RequestInit };
function stubFetch(over: Record<string, () => Response> = {}) {
  const calls: Call[] = [];
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    if (over[url]) return over[url]();
    if (url === '/station/weekly') return res(200, JSON.stringify({ reports: REPORTS }));
    if (url === '/station/weekly/2026-10-30.html') return res(200, QHTML);
    if (url === '/station/weekly/2026-10-27.html') return res(200, '<html><body><p>這份沒有題目</p></body></html>');
    if (url.endsWith('/reply')) {
      const body = new URLSearchParams(String(init?.body));
      return res(200, JSON.stringify({ ok: true, id: body.get('id'), repliedAt: body.get('reply') ? '2026-11-17T01:02:00.000Z' : null }));
    }
    return res(404, 'not found');
  }));
  return calls;
}
const LOAD = { loading: false, hasData: true, error: null, readAt: 0 };
function draw(hash = '#/weekly') {
  const props = { data: { sessions: [], nonce: 'n0nce' }, load: LOAD, now: 0, route: parseRoute(hash), go: vi.fn(), reload: vi.fn(), openGate: vi.fn() };
  return render(<Weekly {...props} />);
}
const rows = (c: HTMLElement) => [...c.querySelectorAll('[data-block="weekly-list"] .sd-wk-row')];
const frame = (c: HTMLElement) => c.querySelector('iframe[data-wk-frame]') as HTMLIFrameElement | null;

afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(navigator, 'clipboard');
});

describe('Weekly helpers', () => {
  it('ranges, day counts and the next start are calendar days', () => {
    expect(rangeText('2026-10-24', '2026-10-30')).toBe('2026-10-24 至 10-30');
    expect(rangeText('2025-12-29', '2026-01-02')).toBe('2025-12-29 至 2026-01-02');
    expect(spanDays('2026-10-24', '2026-10-30')).toBe(7);
    expect(dayAfter('2026-10-30')).toBe('2026-10-31');
  });
  it('reads the questions and their saved replies out of the report HTML', () => {
    expect(parseQuestions(QHTML)).toEqual([
      { id: 'q1', repo: 'Trovara', text: '先補哪一環？', reply: '先做維修卡', at: '10/31 09:12' },
      { id: 'q2', repo: 'ils-bench', text: '規則要停掉嗎？', reply: '', at: '' },
    ]);
    expect(parseQuestions('<p>沒有</p>')).toEqual([]);
  });
});

describe('Weekly page', () => {
  it('#/weekly opens the newest report in the iframe and marks it in the list', async () => {
    stubFetch();
    const { container } = draw();
    await waitFor(() => expect(frame(container)).not.toBeNull());
    expect(frame(container)!.getAttribute('src')).toBe('/station/weekly/2026-10-30.html');
    expect(frame(container)!.title).toBe('週報內容：2026-10-24 至 10-30');
    expect(rows(container)).toHaveLength(2);
    expect(rows(container)[0].getAttribute('aria-current')).toBe('page');
    expect(rows(container)[0].getAttribute('href')).toBe(hrefOf('weekly', '2026-10-30'));
    expect(rows(container)[0].textContent).toContain('最新');
    await waitFor(() => expect(rows(container)[0].textContent).toContain('1 題待回覆'));
    expect(container.querySelector('[data-block="weekly-list"]')!.textContent).toContain('共 2 份');
    expect(container.querySelector('#wk-range')!.textContent).toContain('預設區間從 2026-10-31 起（最新一份迄於 10-30）');
  });
  it('#/weekly/<until> opens that report, with 上一份 and 下一份 by end date', async () => {
    stubFetch();
    const { container } = draw('#/weekly/2026-10-27');
    await waitFor(() => expect(frame(container)).not.toBeNull());
    expect(frame(container)!.getAttribute('src')).toBe('/station/weekly/2026-10-27.html');
    expect(rows(container)[1].getAttribute('aria-current')).toBe('page');
    expect(rows(container)[0].getAttribute('aria-current')).toBeNull();
    const older = screen.getByRole('button', { name: '上一份' }) as HTMLButtonElement;
    expect(older.disabled).toBe(true);
    expect(older.title).toBe('這已是最早的一份');
    expect(screen.getByRole('link', { name: '下一份' }).getAttribute('href')).toBe(hrefOf('weekly', '2026-10-30'));
    expect(screen.getByRole('link', { name: '開新分頁' }).getAttribute('href')).toBe('/station/weekly/2026-10-27.html');
    expect(container.querySelector('[data-block="weekly-doc"]')!.textContent).toContain('完成 15');
  });
  it('an empty archive says how to write the first report in the doc and the list', async () => {
    stubFetch({ '/station/weekly': () => res(200, JSON.stringify({ reports: [] })) });
    const { container } = draw();
    await waitFor(() => expect(container.querySelector('[data-block="weekly-doc"][data-state="empty"]')).not.toBeNull());
    expect(container.querySelector('[data-block="weekly-list"] [data-state="empty"]')!.textContent).toContain('還沒有週報');
    expect(container.querySelector('#wk-range')!.textContent).toContain('還沒有上一份，預設區間是上週五到今天。');
    expect(frame(container)).toBeNull();
  });
  it('an archive that cannot be read says so and reads it again on 重新讀取週報歸檔', async () => {
    let n = 0;
    const calls = stubFetch({ '/station/weekly': () => (++n === 1 ? res(500, 'boom') : res(200, JSON.stringify({ reports: REPORTS }))) });
    const { container } = draw();
    await waitFor(() => expect(container.querySelector('[data-block="weekly-list"] [data-state="error"]')).not.toBeNull());
    expect(container.querySelector('[data-block="weekly-list"]')!.textContent).toContain('讀不到週報歸檔');
    fireEvent.click(screen.getByRole('button', { name: '重新讀取週報歸檔' }));
    await waitFor(() => expect(rows(container)).toHaveLength(2));
    expect(calls.filter((c) => c.url === '/station/weekly')).toHaveLength(2);
  });
  it('a report the server does not have says which file is missing and offers to read again', async () => {
    const calls = stubFetch({ '/station/weekly/2026-10-30.html': () => res(404, 'no weekly report ends on 2026-10-30') });
    const { container } = draw('#/weekly/2026-10-30');
    await waitFor(() => expect(container.querySelector('[data-block="weekly-doc"][data-state="error"]')).not.toBeNull());
    const doc = container.querySelector('[data-block="weekly-doc"]')!;
    expect(doc.textContent).toContain('讀不到 2026-10-30 這份週報');
    expect(doc.textContent).toContain('2026-10-30.html（404）');
    fireEvent.click(screen.getByRole('button', { name: '重新讀取這份週報' }));
    await waitFor(() => expect(calls.filter((c) => c.url === '/station/weekly/2026-10-30.html')).toHaveLength(2));
  });
  it('複製指令 copies /fankeel-weekly, and selects it where there is no clipboard', async () => {
    stubFetch();
    const { container, unmount } = draw();
    fireEvent.click(container.querySelector('[data-action="copy-weekly"]')!);
    await waitFor(() => expect(container.querySelector('.sd-wk-said')!.textContent).toBe('已選取，按 Ctrl+C 複製'));
    expect(window.getSelection()!.toString()).toBe('/fankeel-weekly');
    unmount();
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const again = draw();
    fireEvent.click(again.container.querySelector('[data-action="copy-weekly"]')!);
    await waitFor(() => expect(again.container.querySelector('.sd-wk-said')!.textContent).toBe('已複製，貼到 session 執行'));
    expect(writeText).toHaveBeenCalledWith('/fankeel-weekly');
    expect(again.container.querySelector('[data-action="copy-weekly"]')!.textContent).toBe('已複製');
  });
});
```

2. Run it and watch it fail.

```
cd station-ui && npx vitest run src/components/Weekly.test.tsx
```

Expected: fails with `Failed to resolve import "./Weekly"`.

3. Write the minimal implementation. In `station-ui/src/components/Weekly.css`, write the whole file:

```css
/* station-ui/src/components/Weekly.css — 週報頁（mockup-F8.html :324-392 的 F8 段）。只定義 sd-wk 開頭的 class；
   顏色只取 token，間距 4/8/16/24/32/48。 */
.sd-wk { display: grid; grid-template-columns: minmax(0, 1fr) 22rem; grid-template-areas: "head head" "doc rail"; gap: 24px 32px; align-items: start; max-inline-size: 88rem; }
@media (max-width: 1100px) { .sd-wk { grid-template-columns: minmax(0, 1fr); grid-template-areas: "head" "doc" "rail"; } }
.sd-wk-head { grid-area: head; display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 16px 48px; min-inline-size: 0; }
.sd-wk-title { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; }
.sd-wk-copy { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; max-inline-size: 32rem; }
.sd-wk-cmd { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.sd-wk-cmd code { font-family: var(--font-mono); font-size: 13px; line-height: 32px; padding-inline: 8px; border-radius: 6px; background: var(--muted); color: var(--foreground); }
.sd-wk-said { font-size: 12px; color: var(--muted-foreground); }
.sd-wk-said[data-ok] { color: var(--sd-ok); }
.sd-wk-hint { margin: 0; font-size: 12px; line-height: 1.7; max-inline-size: 60ch; }

.sd-wk-doc { grid-area: doc; display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; }
.sd-wk-doc-bar { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 8px 24px; }
.sd-wk-doc-title { display: flex; flex-direction: column; gap: 4px; flex: 1; min-inline-size: 0; }
.sd-wk-meta { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; line-height: 1.5; }
.sd-wk-meta > span { min-inline-size: 0; overflow-wrap: anywhere; }
.sd-wk-doc-act { display: flex; gap: 8px; flex-shrink: 0; }
.sd-wk-frame { display: block; inline-size: 100%; block-size: max(32rem, calc(100dvh - var(--sd-head-h, 56px) - 12rem)); border: 1px solid var(--border); border-radius: 10px; background: var(--background); box-sizing: border-box; }
.sd-wk-new { display: inline-block; margin-inline-end: 8px; padding-inline: 4px; border-radius: 4px; background: var(--foreground); color: var(--background); font-size: 12px; line-height: 20px; }

.sd-wk-rail { grid-area: rail; display: flex; flex-direction: column; gap: 48px; min-inline-size: 0; }
.sd-wk-sec { display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; }
.sd-wk-sec-h { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 8px; }
.sd-wk-lead { margin: 0; font-size: 12px; line-height: 1.7; }
.sd-wk-empty { margin: 0; color: var(--muted-foreground); line-height: 1.7; max-inline-size: 65ch; }

.sd-wk-form { display: flex; flex-direction: column; gap: 24px; }
.sd-wk-q { display: flex; flex-direction: column; gap: 8px; padding-block-start: 16px; border-block-start: 1px solid var(--border); min-inline-size: 0; }
.sd-wk-q-who { margin: 0; display: flex; min-inline-size: 0; }
.sd-wk-q-text { margin: 0; font-weight: 500; line-height: 1.7; overflow-wrap: anywhere; }
.sd-wk-label { font-size: 12px; font-weight: 500; color: var(--muted-foreground); line-height: 1.5; }
.sd-wk-area { display: block; inline-size: 100%; box-sizing: border-box; field-sizing: content; min-block-size: 4.5rem; max-block-size: 16rem; resize: vertical; padding: 8px; border: 1px solid var(--input); border-radius: 6px; background: var(--background); color: var(--foreground); font: inherit; font-size: 14px; line-height: 1.7; overflow-wrap: anywhere; transition: border-color 150ms ease-out; }
.sd-wk-area::placeholder { color: var(--muted-foreground); }
.sd-wk-area:hover { border-color: var(--muted-foreground); }
.sd-wk-area[aria-invalid="true"] { border-color: var(--destructive); }
.sd-wk-area:disabled { opacity: 0.55; cursor: not-allowed; }
.sd-wk-area[aria-busy="true"] { cursor: progress; }
.sd-wk-st { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 12px; line-height: 1.5; color: var(--muted-foreground); }
.sd-wk-st[data-st="saved"] { color: var(--sd-ok); }
.sd-wk-st[data-st="dirty"] { color: var(--foreground); font-weight: 500; }
.sd-wk-st[data-st="err"] { color: var(--destructive); align-items: flex-start; flex-wrap: nowrap; }
.sd-wk-st[data-st="err"] svg { margin-block-start: 2px; flex-shrink: 0; }
.sd-wk-st > span { min-inline-size: 0; overflow-wrap: anywhere; }
.sd-wk-count { margin-inline-start: auto; color: var(--muted-foreground); font-weight: 400; }
.sd-wk-count[data-over="true"] { color: var(--destructive); font-weight: 500; }
.sd-wk-qs-foot { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; padding-block-start: 16px; border-block-start: 1px solid var(--border); }

.sd-wk-scroll { max-block-size: 30rem; overflow-y: auto; border-block-start: 1px solid var(--border); }
.sd-wk-rows { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; }
.sd-wk-row { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 4px 8px; padding: 8px; border-block-end: 1px solid var(--border); font-size: 13px; line-height: 1.5; transition: background-color 150ms ease-out; }
.sd-wk-row:hover { background: color-mix(in oklch, var(--muted) 60%, transparent); }
.sd-wk-row:active { background: var(--muted); }
.sd-wk-row:focus-visible { outline-offset: -2px; }
.sd-wk-row[aria-current="page"] { background: var(--muted); }
.sd-wk-rng { font-weight: 500; white-space: nowrap; }
.sd-wk-row[aria-current="page"] .sd-wk-rng { font-weight: 600; }
.sd-wk-days { justify-self: end; white-space: nowrap; font-size: 12px; color: var(--muted-foreground); }
.sd-wk-figs, .sd-wk-proj { grid-column: 1 / -1; font-size: 12px; color: var(--muted-foreground); }
.sd-wk-proj { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sd-wk-due { color: var(--foreground); font-weight: 500; }
.sd-wk-row[aria-current="page"] .sd-wk-days, .sd-wk-row[aria-current="page"] .sd-wk-figs, .sd-wk-row[aria-current="page"] .sd-wk-proj { color: var(--sd-muted-ink); }
.sd-wk-list-foot { margin: 0; padding-block-start: 8px; }

.sd-wk-sk { display: block; border-radius: 6px; background: var(--muted); max-inline-size: 100%; }
.sd-wk-sk-frame { display: block; inline-size: 100%; block-size: 240px; border-radius: 10px; background: var(--muted); }
.sd-wk-err { display: flex; flex-direction: column; gap: 8px; padding: 16px; border: 1px solid color-mix(in oklch, var(--destructive) 40%, transparent); border-radius: 10px; }
.sd-wk-err p { margin: 0; overflow-wrap: anywhere; }
@media (prefers-reduced-motion: reduce) { .sd-wk-row, .sd-wk-area { transition-duration: 0ms; } }
```

4. In `station-ui/src/components/Weekly.tsx`, write the whole file:

```tsx
// station-ui/src/components/Weekly.tsx — 週報頁 #/weekly、#/weekly/<until>（mockup-F8.html：weekly-head、weekly-copy、
// weekly-doc、weekly-rail）。清單讀 GET /station/weekly（scripts/station.js:717）；那份週報放進 iframe，讀 X 組的
// GET /station/weekly/<until>.html（不含 weekly-nav）。iframe 跟系統深淺色走，不跟站內切換，所以不傳 theme 進去。
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Copy, ExternalLink } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { getJson } from '@/lib/fetch';
import type { Got } from '@/lib/fetch';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import './Weekly.css';

export type Report = { until: string; since: string; done: number; ongoing: number; projects: string[]; html: boolean };
export type Question = { id: string; repo: string; text: string; reply: string; at: string };
export type ListState = { st: 'loading' } | { st: 'error'; why: string } | { st: 'ok'; reports: Report[] };
export type DocState = { st: 'loading' } | { st: 'error'; status: number; why: string } | { st: 'ok'; questions: Question[] };
export type Due = { until: string; open: number; total: number };

export const CMD = '/fankeel-weekly';
export const LIST_URL = '/station/weekly';
export const htmlUrl = (until: string) => '/station/weekly/' + encodeURIComponent(until) + '.html';
export const H2 = 'm-0 text-base font-semibold leading-snug';
export const CODE = 'font-mono text-xs [overflow-wrap:anywhere]';
const H1 = 'm-0 text-xl font-semibold leading-snug [overflow-wrap:anywhere]';
const DAY = 86400000;
const utc = (d: string) => Date.parse(d + 'T00:00:00Z');
const num = (n: number) => Number(n || 0).toLocaleString('en-US');

// 日期是日曆日，用 UTC 算，不隨時區移動（同 assets/station/weekly-page.js:54-57）。
export function dayAfter(d: string): string { return new Date(utc(d) + DAY).toISOString().slice(0, 10); }
export function spanDays(a: string, b: string): number { return Math.round((utc(b) - utc(a)) / DAY) + 1; }
export function rangeText(a: string, b: string): string { return a + ' 至 ' + (a.slice(0, 4) === b.slice(0, 4) ? b.slice(5) : b); }

/** 週報 HTML 裡 lib/weekly-render.js questionsSection（:437-451）畫的題目：id、專案、題目、已存的回覆與時間。 */
export function parseQuestions(html: string): Question[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return [...doc.querySelectorAll('[data-block="questions"] .q[data-q]')].map((q) => ({
    id: q.getAttribute('data-q') ?? '',
    repo: q.querySelector('.q-who b')?.textContent ?? '',
    text: q.querySelector('.q-text')?.textContent ?? '',
    reply: q.querySelector('.q-reply .ans:not(.none)')?.textContent ?? '',
    at: q.querySelector('.q-reply .ans-meta .mono')?.textContent ?? '',
  })).filter((q) => q.id);
}

/** 讀一段文字（週報 HTML）；失敗的形狀與 fetch.ts 的 Got 相同：why 是回應第一行，網路錯是 status 0。 */
export async function getText(url: string): Promise<Got<string>> {
  try {
    const r = await fetch(url, { cache: 'no-store' });
    const t = await r.text();
    return r.ok ? { ok: true, data: t } : { ok: false, status: r.status, why: t.split('\n')[0].trim() };
  } catch {
    return { ok: false, status: 0, why: 'network' };
  }
}

export function WeeklyCopy({ latest, read }: { latest: Report | null; read: boolean }) {
  const [said, setSaid] = useState({ text: '', ok: false });
  const code = useRef<HTMLElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  // 按鈕下的說明留 1.8 秒，與舊頁相同（assets/station/weekly-page.js:141-148）。
  function note(text: string, ok: boolean) {
    setSaid({ text, ok });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setSaid({ text: '', ok: false }), 1800);
  }
  function copy() {
    const clip = navigator.clipboard;
    const p = clip?.writeText ? clip.writeText(CMD) : Promise.reject(new Error('no clipboard'));
    return p.then(() => note('已複製，貼到 session 執行', true), () => {
      // 沒有剪貼簿（手機走 http）：改成選取指令。
      note('已選取，按 Ctrl+C 複製', false);
      const sel = window.getSelection();
      if (code.current && sel) {
        const r = document.createRange();
        r.selectNodeContents(code.current);
        sel.removeAllRanges();
        sel.addRange(r);
      }
    });
  }
  return (
    <section data-block="weekly-copy" className="sd-wk-copy" aria-labelledby="wk-copy-h">
      <h2 id="wk-copy-h" className="m-0 text-sm font-semibold leading-snug">產生新一份週報</h2>
      <div className="sd-wk-cmd">
        <code ref={code} id="wk-cmd">{CMD}</code>
        <Button type="button" variant="outline" size="sm" data-action="copy-weekly" aria-describedby="wk-range" onClick={() => void copy()}>
          <Copy aria-hidden="true" />{said.ok ? '已複製' : '複製指令'}
        </Button>
        <span className="sd-wk-said" role="status" aria-live="polite" data-ok={said.ok ? '' : undefined}>{said.text}</span>
      </div>
      <p id="wk-range" className="sd-wk-hint text-muted-foreground">
        貼到任一個 Claude Code session 執行。
        {read && (latest
          ? <>預設區間從 <span className="tabular-nums">{dayAfter(latest.until)}</span> 起（最新一份迄於 <span className="tabular-nums">{latest.until.slice(5)}</span>），到執行當天。</>
          : '還沒有上一份，預設區間是上週五到今天。')}
      </p>
    </section>
  );
}

function Step({ to, label, older, why }: { to: Report | undefined; label: string; older: boolean; why: string }) {
  const inner = older ? <><ChevronLeft aria-hidden="true" />{label}</> : <>{label}<ChevronRight aria-hidden="true" /></>;
  if (!to) return <Button type="button" variant="outline" size="sm" disabled title={why}>{inner}</Button>;
  return <a href={hrefOf('weekly', to.until)} className={buttonVariants({ variant: 'outline', size: 'sm' })}>{inner}</a>;
}

function docWhy(until: string, d: { status: number; why: string }): string {
  if (d.status === 404) return 'config dir 的 fankeel/weekly/ 裡沒有 ' + until + '.html（404）：可能被移走或改名。重新讀取會一併更新歷次週報。';
  if (d.status === 0) return '連不上 station serve：確認它還在跑，再重新讀取。';
  return 'station 回了 ' + d.status + '：' + d.why + '。重新讀取會一併更新歷次週報。';
}

type DocProps = { list: ListState; until: string | null; reports: Report[]; doc: DocState; frameKey: number; onRetry(): void };

export function WeeklyDoc({ list, until, reports, doc, frameKey, onRetry }: DocProps) {
  if (list.st === 'loading') {
    return (
      <article data-block="weekly-doc" data-state="loading" aria-busy="true" className="sd-wk-doc">
        <span className="sd-wk-sk" style={{ inlineSize: 200, blockSize: 20 }} />
        <span className="sd-wk-sk" style={{ inlineSize: 320, blockSize: 12 }} />
        <span className="sd-wk-sk-frame" />
        <span className="sr-only">讀取週報</span>
      </article>
    );
  }
  if (list.st === 'error' || !until) {
    return (
      <article data-block="weekly-doc" data-state={list.st === 'error' ? 'error' : 'empty'} className="sd-wk-doc" aria-labelledby="wk-doc-h">
        <h2 id="wk-doc-h" className={H2}>週報內容</h2>
        {list.st === 'error'
          ? <p className="sd-wk-empty">讀不到週報歸檔；右邊的「歷次週報」寫了原因，可以從那裡重新讀取。</p>
          : <p className="sd-wk-empty">還沒有週報。用上面的「複製指令」把 <code className={CODE}>/fankeel-weekly</code> 貼到 Claude Code 執行，寫好的那份會在這裡打開。</p>}
      </article>
    );
  }
  const i = reports.findIndex((r) => r.until === until);
  const cur = i >= 0 ? reports[i] : null;
  const failed = !cur ? { status: 404, why: '' } : doc.st === 'error' ? doc : null;
  if (!cur || failed) {
    return (
      <article data-block="weekly-doc" data-state="error" className="sd-wk-doc" aria-labelledby="wk-doc-h">
        <div className="sd-wk-err" role="alert">
          <p id="wk-doc-h" className="font-semibold">讀不到 {until} 這份週報</p>
          <p className="text-muted-foreground">{docWhy(until, failed ?? { status: 404, why: '' })}</p>
          <div><Button type="button" variant="outline" size="sm" onClick={onRetry}>重新讀取這份週報</Button></div>
        </div>
      </article>
    );
  }
  const since = cur.since || cur.until;
  const title = rangeText(since, cur.until);
  const proj = cur.projects.join('、');
  return (
    <article data-block="weekly-doc" className="sd-wk-doc" aria-labelledby="wk-doc-h">
      <div className="sd-wk-doc-bar">
        <div className="sd-wk-doc-title">
          <h2 id="wk-doc-h" className={H2}><span className="tabular-nums">{title}</span></h2>
          <p className="sd-wk-meta text-xs text-muted-foreground">
            <span><span className="tabular-nums">{spanDays(since, cur.until)}</span> 天</span>
            <span>完成 <span className="tabular-nums">{num(cur.done)}</span></span>
            <span>進行中 <span className="tabular-nums">{num(cur.ongoing)}</span></span>
            {proj && <span dir="auto">{proj}</span>}
          </p>
        </div>
        <div className="sd-wk-doc-act">
          <Step to={reports[i + 1]} label="上一份" older why="這已是最早的一份" />
          <Step to={i > 0 ? reports[i - 1] : undefined} label="下一份" older={false} why="這已是最新一份" />
          <a href={htmlUrl(cur.until)} target="_blank" rel="noopener" className={buttonVariants({ variant: 'outline', size: 'sm' })}>
            開新分頁<ExternalLink aria-hidden="true" />
          </a>
        </div>
      </div>
      <iframe key={frameKey} data-wk-frame className="sd-wk-frame" src={htmlUrl(cur.until)} title={'週報內容：' + title} />
    </article>
  );
}

function Row({ r, first, current, due }: { r: Report; first: boolean; current: boolean; due?: Due }) {
  const since = r.since || r.until;
  const proj = r.projects.join('、');
  return (
    <li>
      <a className="sd-wk-row" href={hrefOf('weekly', r.until)} aria-current={current ? 'page' : undefined}>
        <span className="sd-wk-rng tabular-nums">{rangeText(since, r.until)}</span>
        <span className="sd-wk-days">{first && <span className="sd-wk-new">最新</span>}<span className="tabular-nums">{spanDays(since, r.until)}</span> 天</span>
        <span className="sd-wk-figs">
          完成 <span className="tabular-nums">{num(r.done)}</span> · 進行中 <span className="tabular-nums">{num(r.ongoing)}</span>
          {due && due.total > 0 && (due.open
            ? <> · <span className="sd-wk-due"><span className="tabular-nums">{due.open}</span> 題待回覆</span></>
            : ' · 問題已回覆')}
        </span>
        {proj && <span className="sd-wk-proj" dir="auto" title={proj}>{proj}</span>}
      </a>
    </li>
  );
}

export function WeeklyList({ list, until, due, onRetry }: { list: ListState; until: string | null; due?: Due; onRetry(): void }) {
  let body: ReactNode;
  if (list.st === 'loading') {
    body = (
      <div data-state="loading" aria-busy="true" className="flex flex-col gap-4">
        {[0, 1, 2].map((k) => (
          <div key={k} className="flex flex-col gap-2">
            <span className="sd-wk-sk" style={{ inlineSize: 160, blockSize: 16 }} />
            <span className="sd-wk-sk" style={{ inlineSize: 200, blockSize: 12 }} />
          </div>
        ))}
        <span className="sr-only">讀取週報歸檔</span>
      </div>
    );
  } else if (list.st === 'error') {
    body = (
      <div data-state="error" className="sd-wk-err" role="alert">
        <p className="font-semibold">讀不到週報歸檔</p>
        <p className="text-muted-foreground">{list.why}：<code className={CODE}>GET /station/weekly</code> 沒有讀到，檔案沒有受影響。確認 station 還在跑，再重新讀取。</p>
        <div><Button type="button" variant="outline" size="sm" onClick={onRetry}>重新讀取週報歸檔</Button></div>
      </div>
    );
  } else if (!list.reports.length) {
    body = <p data-state="empty" className="sd-wk-empty">還沒有週報。用上面的「複製指令」把 <code className={CODE}>/fankeel-weekly</code> 貼到 Claude Code 執行，寫好的那份會列在這裡。</p>;
  } else {
    body = (
      <div className="sd-wk-scroll sd-scroll" tabIndex={0} role="region" aria-labelledby="wk-list-h">
        <ol className="sd-wk-rows">
          {list.reports.map((r, i) => (
            <Row key={r.until} r={r} first={i === 0} current={r.until === until} due={due && due.until === r.until ? due : undefined} />
          ))}
        </ol>
        <p className="sd-wk-list-foot text-xs text-muted-foreground">共 <span className="tabular-nums">{list.reports.length}</span> 份</p>
      </div>
    );
  }
  return (
    <section data-block="weekly-list" className="sd-wk-sec" aria-labelledby="wk-list-h">
      <div className="sd-wk-sec-h">
        <h2 id="wk-list-h" className={H2}>歷次週報</h2>
        <span className="text-xs text-muted-foreground">依迄日，新的在前</span>
      </div>
      {body}
    </section>
  );
}

export function Weekly({ route }: PageProps) {
  const [list, setList] = useState<ListState>({ st: 'loading' });
  const [listTick, setListTick] = useState(0);
  const [doc, setDoc] = useState<DocState>({ st: 'loading' });
  const [docTick, setDocTick] = useState(0);
  const [frameKey, setFrameKey] = useState(0);
  useEffect(() => {
    let live = true;
    setList({ st: 'loading' });
    getJson<{ reports?: Report[] }>(LIST_URL).then((g) => {
      if (!live) return;
      if (g.ok) setList({ st: 'ok', reports: (g.data.reports ?? []).filter((r) => r && r.html && r.until) });
      else setList({ st: 'error', why: g.status ? 'station 回了 ' + g.status : '連不上 station serve' });
    });
    return () => { live = false; };
  }, [listTick]);
  const reports = list.st === 'ok' ? list.reports : [];
  const until = route.parts[0] ?? reports[0]?.until ?? null;
  useEffect(() => {
    if (!until) return;
    let live = true;
    setDoc({ st: 'loading' });
    getText(htmlUrl(until)).then((g) => {
      if (live) setDoc(g.ok ? { st: 'ok', questions: parseQuestions(g.data) } : { st: 'error', status: g.status, why: g.why });
    });
    return () => { live = false; };
  }, [until, docTick]);
  const retry = () => { setListTick((n) => n + 1); setDocTick((n) => n + 1); setFrameKey((n) => n + 1); };
  const due = until && doc.st === 'ok' ? { until, open: doc.questions.filter((q) => !q.reply).length, total: doc.questions.length } : undefined;
  return (
    <div data-block="weekly-page" className="sd-wk">
      <header data-block="weekly-head" className="sd-wk-head">
        <div className="sd-wk-title">
          <h1 className={H1}>週報</h1>
          <p className="sd-wk-hint text-muted-foreground">給教授的工作週報；檔案在 config dir 的 <code className={CODE}>fankeel/weekly/</code>，不進任何 repo</p>
        </div>
        <WeeklyCopy latest={reports[0] ?? null} read={list.st === 'ok'} />
      </header>
      <WeeklyDoc list={list} until={until} reports={reports} doc={doc} frameKey={frameKey} onRetry={retry} />
      <div data-block="weekly-rail" className="sd-wk-rail">
        <WeeklyList list={list} until={until} due={due} onRetry={retry} />
      </div>
    </div>
  );
}
```

5. Run it and watch it pass.

```
cd station-ui && npx vitest run src/components/Weekly.test.tsx && npm run check
```

Expected: `Weekly helpers` 2 passed、`Weekly page` 6 passed；`tsc --noEmit` 沒有輸出。

6. Commit.

```
git add station-ui/src/components/Weekly.tsx station-ui/src/components/Weekly.css station-ui/src/components/Weekly.test.tsx
git commit -m "feat(station-ui): weekly page list, report iframe and copy command"
```

## Task 2: 想請教的問題 — 一顆「儲存 N 則回覆」

**Flows:** F8

**Files:**
- Modify: `station-ui/src/components/Weekly.tsx` — 加 `WeeklyQuestions`、`stamp`、`sendLabel`、`replyUrl`，`Weekly` 讀 `data.nonce` 並把題目區放進右欄
- Test: `station-ui/src/components/Weekly.test.tsx`
- Read: `station-ui/src/lib/fetch.ts` — `postForm`（A 組，共用介面）
- Read: `scripts/station.js` — `POST /station/weekly/<until>/reply` 的表單欄位與回應（:741-750）；`:738` 是否仍 `injectEditor`
- Read: `lib/weekly-reply.js` — `REPLY_MAX` 2000、`setReply` 的 trim 與清空規則（:15、:38-46）
- Read: `assets/weekly/reply.js` — 舊編輯器的狀態字句與 `stamp`（:10-14、:45-63）
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F8.html` — weekly-questions 的標記、狀態與送出行為（:480-483、:524-538、:556-581、:666-701）

**Interfaces:**
- Consumes: Task 1 的 `Weekly`、`Question`、`DocState`、`H2`、`CODE`；`postForm(url: string, fields: Record<string, string>, fetchImpl?: typeof fetch): Promise<Got<string>>`（`@/lib/fetch`）；`PageProps['data']` 的 `nonce?: string`
- Produces: `export function WeeklyQuestions(props: { until: string | null; doc: DocState; nonce: string; onSaved(questions: Question[]): void })`；`export const MAX = 2000`；`export function stamp(iso: string): string`；`export const sendLabel: (n: number) => string`；`export const replyUrl: (until: string) => string`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `station-ui/src/components/Weekly.test.tsx`, append after the `describe('Weekly page', …)` block:

```tsx
describe('Weekly questions', () => {
  const area = (c: HTMLElement, id: string) => c.querySelector('#wk-' + id) as HTMLTextAreaElement;
  const st = (c: HTMLElement, id: string) => c.querySelector('#wk-' + id + '-st')!.textContent;
  const send = (c: HTMLElement) => c.querySelector('[data-block="weekly-questions"] [data-action="reply"]') as HTMLButtonElement;
  const posts = (calls: { url: string; init?: RequestInit }[]) =>
    calls.filter((c) => c.url === '/station/weekly/2026-10-30/reply').map((c) => Object.fromEntries(new URLSearchParams(String(c.init?.body))));
  async function ready(hash = '#/weekly') {
    const out = draw(hash);
    await waitFor(() => expect(out.container.querySelectorAll('[data-block="weekly-questions"] textarea')).toHaveLength(2));
    return out.container;
  }

  it('draws each question with its saved reply, the count and a disabled save', async () => {
    stubFetch();
    const c = await ready();
    expect(area(c, 'q1').value).toBe('先做維修卡');
    expect(area(c, 'q2').value).toBe('');
    expect(c.querySelector('[data-wk-qn]')!.textContent).toBe('2 題 · 1 已回覆');
    expect(st(c, 'q1')).toBe('已存 10/31 09:12');
    expect(st(c, 'q2')).toBe('尚未回覆');
    expect(send(c).disabled).toBe(true);
    expect(send(c).textContent).toBe('沒有要儲存的修改');
  });
  it('one 儲存 sends the changed reply with the nonce, says it saved and reloads the report', async () => {
    const calls = stubFetch();
    const c = await ready();
    fireEvent.change(area(c, 'q2'), { target: { value: '  先停掉  ' } });
    expect(st(c, 'q2')).toBe('有未儲存的修改');
    expect(send(c).textContent).toBe('儲存 1 則回覆');
    const before = frame(c);
    fireEvent.click(send(c));
    await waitFor(() => expect(st(c, 'q2')).toMatch(/^已存 \d+\/\d+ \d\d:\d\d · 左邊的週報已更新$/));
    const sent = calls.find((x) => x.url === '/station/weekly/2026-10-30/reply')!;
    expect(sent.init?.method).toBe('POST');
    expect(posts(calls)).toEqual([{ nonce: 'n0nce', id: 'q2', reply: '先停掉' }]);
    expect(area(c, 'q2').value).toBe('先停掉');
    expect(c.querySelector('[data-wk-qn]')!.textContent).toBe('2 題 · 2 已回覆');
    expect(send(c).textContent).toBe('沒有要儲存的修改');
    expect(frame(c)).not.toBe(before);
    expect(rows(c)[0].textContent).toContain('問題已回覆');
  });
  it('two changed replies go out under one button, in order', async () => {
    const calls = stubFetch();
    const c = await ready();
    fireEvent.change(area(c, 'q1'), { target: { value: '改成先做構型識別' } });
    fireEvent.change(area(c, 'q2'), { target: { value: '先停掉' } });
    expect(send(c).textContent).toBe('儲存 2 則回覆');
    fireEvent.click(send(c));
    await waitFor(() => expect(send(c).textContent).toBe('沒有要儲存的修改'));
    expect(posts(calls).map((p) => p.id)).toEqual(['q1', 'q2']);
  });
  it('Ctrl+Enter in a reply saves like the button', async () => {
    const calls = stubFetch();
    const c = await ready();
    fireEvent.change(area(c, 'q2'), { target: { value: '先停掉' } });
    fireEvent.keyDown(area(c, 'q2'), { key: 'Enter', ctrlKey: true });
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
  });
  it('a refused save says why, keeps the text and leaves the button on', async () => {
    stubFetch({ '/station/weekly/2026-10-30/reply': () => res(403, 'bad nonce\n') });
    const c = await ready();
    fireEvent.change(area(c, 'q2'), { target: { value: '先停掉' } });
    const before = frame(c);
    fireEvent.click(send(c));
    await waitFor(() => expect(st(c, 'q2')).toBe('沒存成：bad nonce。文字還留在框裡，再按一次儲存。'));
    expect(area(c, 'q2').value).toBe('先停掉');
    expect(send(c).disabled).toBe(false);
    expect(send(c).textContent).toBe('儲存 1 則回覆');
    expect(frame(c)).toBe(before);
  });
  it('a reply over 2,000 characters is marked and cannot be saved', async () => {
    stubFetch();
    const c = await ready();
    fireEvent.change(area(c, 'q2'), { target: { value: '字'.repeat(2001) } });
    expect(area(c, 'q2').getAttribute('aria-invalid')).toBe('true');
    expect(c.querySelector('#wk-q2-st .sd-wk-count')!.textContent).toBe('2,001 / 2,000 字');
    expect(send(c).disabled).toBe(true);
    expect(send(c).textContent).toBe('回覆超過 2,000 字，刪短才能儲存');
  });
  it('emptying a saved reply clears it', async () => {
    const calls = stubFetch();
    const c = await ready();
    fireEvent.change(area(c, 'q1'), { target: { value: '' } });
    fireEvent.click(send(c));
    await waitFor(() => expect(st(c, 'q1')).toBe('已清除回覆'));
    expect(posts(calls)).toEqual([{ nonce: 'n0nce', id: 'q1', reply: '' }]);
    expect(c.querySelector('[data-wk-qn]')!.textContent).toBe('2 題 · 0 已回覆');
  });
  it('a report with no questions says how to get some', async () => {
    stubFetch();
    const { container } = draw('#/weekly/2026-10-27');
    await waitFor(() => expect(container.querySelector('[data-block="weekly-questions"] [data-state="empty"]')).not.toBeNull());
    expect(container.querySelector('[data-wk-qn]')!.textContent).toBe('0 題');
    expect(container.querySelector('[data-block="weekly-questions"]')!.textContent).toContain('這份週報沒有想請教的問題');
  });
});
```

2. Run it and watch it fail.

```
cd station-ui && npx vitest run src/components/Weekly.test.tsx
```

Expected: the 8 `Weekly questions` tests fail (`expected 0 to have length 2` — no textarea yet); the 8 tests from Task 1 still pass.

3. Write the minimal implementation. In `station-ui/src/components/Weekly.tsx`, replace the lucide-react import line and the two fetch import lines with:

```tsx
import { Check, ChevronLeft, ChevronRight, CircleAlert, Copy, ExternalLink, Pencil } from 'lucide-react';
import { getJson, postForm } from '@/lib/fetch';
import type { Got } from '@/lib/fetch';
```

4. In `station-ui/src/components/Weekly.tsx`, insert directly above `export function Weekly(`:

```tsx
export const MAX = 2000; // lib/weekly-reply.js:15 REPLY_MAX
export const replyUrl = (until: string) => '/station/weekly/' + encodeURIComponent(until) + '/reply';
export const sendLabel = (n: number) => (n ? '儲存 ' + n + ' 則回覆' : '沒有要儲存的修改');
const chars = (s: string) => Array.from(s).length;
const KBD = 'inline-block min-w-4 rounded-sm border px-1 text-center text-xs leading-5 text-muted-foreground';

/** 伺服器回的 repliedAt（ISO）寫成 M/D HH:MM，與 assets/weekly/reply.js:10-14 相同。 */
export function stamp(iso: string): string {
  const d = new Date(iso);
  const p = (x: number) => String(x).padStart(2, '0');
  return d.getMonth() + 1 + '/' + d.getDate() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
}

type Note = { st: 'err'; why: string } | { st: 'saved' } | { st: 'cleared' };

function Status({ q, val, note, id }: { q: Question; val: string; note?: Note; id: string }) {
  const n = chars(val);
  const count = n >= 1800
    ? <span className="sd-wk-count" data-over={String(n > MAX)}><span className="tabular-nums">{n.toLocaleString('en-US')} / {MAX.toLocaleString('en-US')}</span> 字</span>
    : null;
  let st = 'none';
  let body: ReactNode = <span>尚未回覆</span>;
  if (note?.st === 'err' && val !== q.reply) { st = 'err'; body = <><CircleAlert aria-hidden="true" className="size-3.5" /><span>沒存成：{note.why}。文字還留在框裡，再按一次儲存。</span></>; }
  else if (val !== q.reply) { st = 'dirty'; body = <><Pencil aria-hidden="true" className="size-3.5" /><span>有未儲存的修改</span></>; }
  else if (note?.st === 'cleared') body = <span>已清除回覆</span>;
  else if (q.reply) { st = 'saved'; body = <><Check aria-hidden="true" className="size-3.5" /><span>已存 <span className="tabular-nums">{q.at}</span>{note?.st === 'saved' ? ' · 左邊的週報已更新' : ''}</span></>; }
  return <p className="sd-wk-st" id={id} data-st={st} aria-live="polite">{body}{count}</p>;
}

type QuestionsProps = { until: string | null; doc: DocState; nonce: string; onSaved(questions: Question[]): void };

export function WeeklyQuestions({ until, doc, nonce, onSaved }: QuestionsProps) {
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState<Record<string, Note>>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => { setDrafts({}); setNotes({}); }, [until]);
  const qs = doc.st === 'ok' ? doc.questions : [];
  const value = (q: Question) => drafts[q.id] ?? q.reply;
  const changed = qs.filter((q) => value(q) !== q.reply);
  const over = qs.some((q) => chars(value(q)) > MAX);
  const done = qs.filter((q) => q.reply).length;

  // 一顆鈕送出每一則改過的回覆，一則一個 POST，照順序；存成的那幾則換成伺服器記下的內容，iframe 重載。
  async function save() {
    if (!until || saving || !changed.length || over) return;
    setSaving(true);
    const next = qs.map((q) => ({ ...q }));
    const out: Record<string, Note> = {};
    for (const q of changed) {
      const text = value(q).replace(/\r\n?/g, '\n').trim();
      const g = await postForm(replyUrl(until), { nonce, id: q.id, reply: text });
      if (!g.ok) { out[q.id] = { st: 'err', why: g.status ? g.why || 'station 回了 ' + g.status : '站台沒有回應' }; continue; }
      let at: string | null = null;
      try { at = (JSON.parse(g.data) as { repliedAt?: string | null }).repliedAt ?? null; } catch { at = null; }
      const row = next.find((x) => x.id === q.id)!;
      row.reply = text;
      row.at = at ? stamp(at) : '';
      out[q.id] = text ? { st: 'saved' } : { st: 'cleared' };
    }
    setDrafts((d) => { const k = { ...d }; for (const id of Object.keys(out)) if (out[id].st !== 'err') delete k[id]; return k; });
    setNotes(out);
    setSaving(false);
    if (Object.values(out).some((n) => n.st !== 'err')) onSaved(next);
  }
  function edit(id: string, v: string) {
    setDrafts((d) => ({ ...d, [id]: v }));
    setNotes((n) => { const k = { ...n }; delete k[id]; return k; });
  }

  let body: ReactNode;
  if (doc.st === 'loading') {
    body = (
      <div data-state="loading" aria-busy="true" className="flex flex-col gap-2">
        <span className="sd-wk-sk" style={{ inlineSize: 64, blockSize: 20 }} />
        <span className="sd-wk-sk" style={{ inlineSize: '100%', blockSize: 16 }} />
        <span className="sd-wk-sk" style={{ inlineSize: '100%', blockSize: 72 }} />
        <span className="sr-only">讀取題目</span>
      </div>
    );
  } else if (doc.st === 'error') {
    body = <p data-state="error" className="sd-wk-empty">這份週報讀不到，題目也讀不到；左邊寫了原因，可以從那裡重新讀取。</p>;
  } else if (!qs.length) {
    body = <p data-state="empty" className="sd-wk-empty">這份週報沒有想請教的問題。下次跑 <code className={CODE}>/fankeel-weekly</code> 時把要問老師的事說出來，它會列在這裡，可以直接回覆。</p>;
  } else {
    body = (
      <form
        className="sd-wk-form"
        noValidate
        onSubmit={(e) => { e.preventDefault(); void save(); }}
        onKeyDown={(e) => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); void save(); } }}
      >
        {qs.map((q) => {
          const id = 'wk-' + q.id;
          const val = value(q);
          const busy = saving && val !== q.reply;
          return (
            <div key={q.id} className="sd-wk-q" data-q={q.id}>
              <p className="sd-wk-q-who"><span dir="auto" className="rounded-sm bg-muted px-2 text-xs leading-5 [overflow-wrap:anywhere]">{q.repo}</span></p>
              <p className="sd-wk-q-text" id={id + '-t'} dir="auto">{q.text}</p>
              <label className="sd-wk-label" htmlFor={id}>回覆</label>
              <textarea
                className="sd-wk-area" id={id} name={q.id} rows={3} dir="auto" value={val}
                readOnly={busy} aria-busy={busy || undefined} aria-invalid={chars(val) > MAX}
                aria-describedby={id + '-t ' + id + '-st'} placeholder="例如：先做維修卡，構型識別下週再排"
                onChange={(e) => edit(q.id, e.target.value)}
              />
              <Status q={q} val={val} note={notes[q.id]} id={id + '-st'} />
            </div>
          );
        })}
        <footer className="sd-wk-qs-foot">
          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><kbd className={KBD}>Ctrl</kbd>+<kbd className={KBD}>Enter</kbd> 儲存</span>
          <Button type="submit" data-action="reply" className="ms-auto" disabled={saving || !changed.length || over} aria-busy={saving || undefined}>
            {saving ? '儲存中…' : over ? '回覆超過 2,000 字，刪短才能儲存' : sendLabel(changed.length)}
          </Button>
        </footer>
      </form>
    );
  }
  return (
    <section data-block="weekly-questions" className="sd-wk-sec" aria-labelledby="wk-qs-h">
      <div className="sd-wk-sec-h">
        <h2 id="wk-qs-h" className={H2}>想請教的問題</h2>
        {doc.st === 'ok' && <span data-wk-qn className="text-xs tabular-nums text-muted-foreground">{qs.length ? qs.length + ' 題 · ' + done + ' 已回覆' : '0 題'}</span>}
      </div>
      <p className="sd-wk-lead text-muted-foreground">回覆寫進這份週報檔，左邊的內容跟著更新；寄給老師的就是這份。</p>
      {body}
    </section>
  );
}
```

5. In `station-ui/src/components/Weekly.tsx`, replace the opening of `Weekly` — from `export function Weekly({ route }: PageProps) {` through the `const [frameKey, setFrameKey] = useState(0);` line — with:

```tsx
export function Weekly({ data, route }: PageProps) {
  const [list, setList] = useState<ListState>({ st: 'loading' });
  const [listTick, setListTick] = useState(0);
  const [doc, setDoc] = useState<DocState>({ st: 'loading' });
  const [docTick, setDocTick] = useState(0);
  const [frameKey, setFrameKey] = useState(0);
  const nonce = typeof data?.nonce === 'string' ? data.nonce : '';
  // 存好的回覆換進題目，iframe 換 key 重載，左邊的週報跟著更新（mockup-F8.html:697）。
  const saved = (questions: Question[]) => { setDoc({ st: 'ok', questions }); setFrameKey((n) => n + 1); };
```

Then, in the same file `station-ui/src/components/Weekly.tsx`, replace the `weekly-rail` div at the end of `Weekly` with:

```tsx
      <div data-block="weekly-rail" className="sd-wk-rail">
        {(until || list.st === 'loading') && <WeeklyQuestions until={until} doc={doc} nonce={nonce} onSaved={saved} />}
        <WeeklyList list={list} until={until} due={due} onRetry={retry} />
      </div>
```

6. Run it and watch it pass.

```
cd station-ui && npx vitest run src/components/Weekly.test.tsx && npm run check && npm test
```

Expected: 16 passed in `Weekly.test.tsx`；`tsc --noEmit` 沒有輸出；`vitest run` 全綠。

7. Commit.

```
git add station-ui/src/components/Weekly.tsx station-ui/src/components/Weekly.test.tsx
git commit -m "feat(station-ui): weekly questions with one save for every changed reply"
```

## Coverage

| promise | task |
|---|---|
| F8 \| guest \| 回週報 \| 2 \| nav → weekly \| weekly (new) \| 週報內容 \| 回覆送出，`data-action="reply"` | Task 1（weekly 頁、週報內容 iframe）、Task 2（`data-action="reply"` 送出後「已存 … · 左邊的週報已更新」） |
| 每頁 vitest 斷言 flow 表的 `data-action`（answer、compare、clear、open-todo、open-doc、reply、pair、open-gate）存在且按下後狀態變成 done when 那一格 — reply 這一格 | Task 2（`one 儲存 sends the changed reply…`） |
| mockups.md：一顆「儲存 N 則回覆」 | Task 2（`sendLabel`、`two changed replies go out under one button`） |
| mockups.md：iframe 跟系統深淺色走，不跟站內切換 | Task 1（iframe 不接 theme；`Weekly.tsx` 檔頭註明） |
| mockups.md：plan 要一個不帶 weekly-nav 的 `/station/weekly/<until>.html` 給 iframe | struck — X 組產出（索引「JSON 端點與 `/`、`/m`」列），本組只讀 |
