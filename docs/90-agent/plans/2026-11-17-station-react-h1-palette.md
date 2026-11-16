---
status: design-intent
last_verified: 2026-11-17
---

# Station v2 ⌘K 文件組與寫作風格分頁（H1）Implementation Plan

**Goal:** ⌘K 多一組「文件」，打字時搜文件內文；另寫好文件頁的「寫作風格」分頁元件 `Prose`，讓 H2 放進文件頁。
**Architecture:** 文件搜尋放在 `lib/palette.js`（`docQuery` 去抖後打 `/station/search?q=`，`paletteGroups` 的第三個參數畫出「文件」組，項目連到 `#/docs?path=`）；`Palette` 多一個 `onQuery` 把輸入框的字交給呼叫方。`Prose.tsx` 是只吃 `{ project, nonce }` 的元件，讀 `GET /station/prose`、寫 `POST /prose`；選哪個專案由放它的 H2 文件頁決定。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`strict`）、vite 8.3.8、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、cmdk 1.1.1、radix-ui 1.8.1（shadcn `ui/dialog`、`ui/command`）、lucide-react 1.72.0、tailwindcss 4.3.5、根目錄 `node --test`。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- 版本照 `station-ui/package.json` 原樣：`react` / `react-dom` 19.3.1、`typescript` 7.0.2、`vite` 8.3.8、`vitest` 5.1.0、`cmdk` 1.1.1、`radix-ui` 1.8.1、`lucide-react` 1.72.0、`tailwindcss` 4.3.5。不加任何依賴（CONTRIBUTING.md「Maintenance — … no new dependency」）。
- `station-ui/tsconfig.json`：`"strict": true`、`"allowJs": true`、`"checkJs": false`、`"moduleResolution": "bundler"`、`"paths": { "@/*": ["./src/*"] }`。`.js` 檔的型別只靠 JSDoc `@typedef`（`lib/palette.js` 現在就是這樣，`Palette.tsx` 用 `import type { PaletteItem } from '@/lib/palette.js'`）。
- 這組依 A：A Task 1 把 `station-ui/vite.config.ts` 的 `test.include` 改成 `['src/**/*.test.{ts,tsx}']`，並新增 `station-ui/src/lib/route.ts`（`hrefOf`）與 `station-ui/src/lib/fetch.ts`（`getJson`、`postForm`）；這兩個檔現在還不存在，只照 index `## 共用介面` 的形狀用。
- 每個 task 結束時 `cd station-ui && npm run check`（`tsc --noEmit`）與 `cd station-ui && npm test`（`vitest run`）都綠。自己的測試跑 `cd station-ui && npx vitest run <file>`。
- `station-ui/src/vitest-setup.ts` 已補 `ResizeObserver`、`scrollIntoView`、`matchMedia`，每個測試後 `cleanup()`；測試裡的 `fetch` 用 `vi.stubGlobal('fetch', …)`，`afterEach(() => vi.unstubAllGlobals())`。
- `tests/station-v2-palette.test.js`（`node --test`，這組 owns）用 node 直接 import `station-ui/src/lib/palette.js`：所以 `palette.js` 只能 import `./model.js`，不能 import 任何 `.ts`（`route.ts` 的 `hrefOf('docs')` 在這裡寫成它的值 `'#/docs'`）。它現有的斷言照樣要過：沒有文件時組序是 `['等你', '執行中', '頁面', '動作']`（:15）、執行中的 href 是 `'/#/s/' + encodeURIComponent(id)`（:22、:46）、`theme` 與 `reload` 兩個動作都在、每個 value 唯一（:36-40）。
- 舊頁原始碼（index 共用介面「舊頁原始碼」一列，X 的）只讀來對照：prose 編輯器 `assets/station/settings-detail.js:425-498`（計數三段、規則開關、存檔停用條件、POST 欄位）。
- 端點形狀（`scripts/station.js:656-693,1337-1347`）：`GET /station/search?q=` → `{ q, n, hits: [{ project, pkey, path, title, role, count, before, hit, after }] }`，最多 20 筆（`lib/docsearch.js:125-147`）；`GET /station/prose?project=<dir>` → `{ text, length, suggested, max, rules: [{ id, zh, en, text }] }`（`:684-694`）；`POST /prose`（form：`nonce`、`project`、`text`）成功 200 JSON，失敗 400 / 404 帶原因文字（`:1337-1347`）。`profiles.projects` 的 key 是專案目錄，就是 `/station/prose` 的 `project`（`lib/station.js:1167-1184`），H2 從那裡選一個傳進 `Prose`。
- 介面文字一律繁體中文，照 `mockup-F7.html` 的字（產生器是 `.fankeel/build/task-20261116T163417/scratch/f7/r-docs.js` 與 `gen-f7.js`）。間距只用 4 / 8 / 16（`station-ui/src/components/ui/button.tsx:7-9`）。`Prose` 的 class 用 `dk-` 前綴，樣式由 H2 的 `station-ui/src/components/Docs.css` 給（`Prose` 只畫在文件頁裡）；這組沒有 CSS 檔，不改 `index.css`。
- 不重建 `assets/station-v2/`（只有 W 組重建）；`scripts/station.js`、`lib/docsearch.js` 只讀。
- 只碰這組 owns 的六個檔：`Palette.tsx`、`Palette.test.tsx`、`lib/palette.js`、`Prose.tsx`、`Prose.test.tsx`、`tests/station-v2-palette.test.js`。`route.ts`、`fetch.ts`、`model.js` 是 A 的。

## Risks

- A 改過的 `model.js` 若 import 了 `.ts`，根目錄測試用 node 載入 `palette.js` 會失敗 — Task 1 — 先跑 `node --test tests/station-v2-palette.test.js`；原因若在 `model.js`，回報 A，不在這組修。
- A 的 `PAGES` 若還有 key `now` 或少了 `href` — Task 1 — 先讀 `station-ui/src/lib/model.js`，確認是 index 寫的九項 `{ key, label, href }`、href 全是 `#/…`；不是的話回報 A。
- A 的 `getJson` / `postForm` 若在 import 時就抓住 `fetch`，`vi.stubGlobal` 換不到 — Task 2 — 先讀 `station-ui/src/lib/fetch.ts`，預設參數要在呼叫時才讀全域 `fetch`；不是的話回報 A（`Prose` 不收 `fetchImpl`）。
- cmdk 用 value 過濾，伺服端全文搜到、標題卻不含字詞的頁會被濾掉 — Task 1 — 文件項目的 value 帶著 `hit`（伺服端命中的那段字），測試打 `Band` 後文件項目仍在。
- 執行中項目的 `/#/s/<id>` 在 W 之後、X 之前還會開舊 session 頁 — Task 1 — 照根目錄測試留著；X 把 `/` 換成 v2 之後同一個網址就是 React 的 session 頁。

## Task 1: ⌘K 的「文件」組

**Flows:** F7

**Files:**
- Modify: `station-ui/src/lib/palette.js` — `paletteGroups` 加第三個參數 `docs = []` 與「文件」組；新增 `searchDocs`、`docQuery`、`rememberHits`、`hitFor`、`docHref`；頁面組拿掉「舊版」提示，動作組拿掉「開舊版 station」
- Modify: `station-ui/src/components/Palette.tsx` — 多一個選填 `onQuery?(q: string): void`，輸入框的字交出去；提示字加「文件內文」
- Test: `station-ui/src/components/Palette.test.tsx`
- Test: `tests/station-v2-palette.test.js` — 加一個 case：文件組的位置與 href、沒有舊版提示
- Read: `station-ui/src/lib/model.js` — `PAGES`（A 改成 `{ key: PageKey, label, href }[]`）
- Read: `station-ui/src/lib/route.ts` — 測試用 `hrefOf('docs')` 對照 `docHref` 的前綴
- Read: `station-ui/src/components/ui/command.tsx` — `CommandInput` 把其餘 props 交給 cmdk 的 `Command.Input`（`onValueChange`）
- Read: `.fankeel/build/task-20261116T163417/scratch/f7/gen-f7.js` — mockup 的 `D.palette`（文件組最多 5 筆、hint 是「N 處」）

**Interfaces:**
- Consumes: `PAGES`（`station-ui/src/lib/model.js`，A）；`hrefOf(page: PageKey, ...parts: string[]): string`（`station-ui/src/lib/route.ts`，A，只在測試裡）
- Produces: `paletteGroups(waiting, running, docs = [])`（index 共用介面那一列：多一組 heading `文件`，在 `執行中` 與 `頁面` 之間，項目 `kind: 'href'`、`href: '#/docs?path=' + encodeURIComponent(path)`）；`type DocHit = { project: string; pkey: string; path: string; title: string | null; role: string; count: number; before: string; hit: string; after: string }`；`docQuery(onHits: (hits: DocHit[]) => void, fetchImpl?: typeof fetch, wait = 200): (q: string) => void`（最後一鍵之後等 `wait` 毫秒打 `/station/search?q=`、只交最後一次的結果，空字串立刻交 `[]`）；`Palette` 的 props 多 `onQuery?(q: string): void`。另匯出但不在共用介面：`type DocSearch = { q: string; n: number; hits: DocHit[] }`、`searchDocs(q: string, fetchImpl?: typeof fetch): Promise<DocSearch | null>`、`rememberHits(res: DocSearch): void`、`hitFor(path: string): { hit: DocHit; q: string } | null`、`docHref(path: string): string`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `station-ui/src/components/Palette.test.tsx`, replace the four import lines at the top with:

```tsx
import { fireEvent, render, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Palette } from './Palette';
import { docQuery, hitFor, paletteGroups, searchDocs } from '@/lib/palette.js';
import { hrefOf } from '@/lib/route';
```

Then, in the same file `station-ui/src/components/Palette.test.tsx`, add these cases at the end of the `describe('Palette', …)` block, after the Escape case:

```tsx
  const HIT = { project: 'fankeel', pkey: 'F:/ymlab/fankeel', path: 'docs/03-decisions/2026-10-22-ui-lang.md', title: 'ui.lang 決策', role: 'decision', count: 7, before: '… 看 ', hit: 'Band', after: ' 的設定' };
  const box = () => document.querySelector('[cmdk-input]') as HTMLElement;
  it('a 文件 group sits before 頁面, each hit linking to the docs page by its path; the old-station item is gone', () => {
    const g = paletteGroups(WAIT, [], [HIT]);
    expect(g.map((x) => x.heading)).toEqual(['等你', '文件', '頁面', '動作']);
    expect(g[1].items[0]).toMatchObject({ kind: 'href', href: hrefOf('docs') + '?path=' + encodeURIComponent(HIT.path), label: 'ui.lang 決策', sub: 'fankeel · ' + HIT.path, hint: '7 處' });
    expect(g.flatMap((x) => x.items).some((i) => i.key === 'a:old' || i.hint === '舊版')).toBe(false);
  });
  it('a doc hit survives cmdk filtering on the searched word; picking it hands back its href, and onQuery gets the text', () => {
    const onPick = vi.fn();
    const onQuery = vi.fn();
    render(<Palette open onOpenChange={() => {}} groups={paletteGroups([], [], [HIT])} onPick={onPick} onQuery={onQuery} />);
    fireEvent.change(box(), { target: { value: 'Band' } });
    expect(onQuery).toHaveBeenLastCalledWith('Band');
    const first = document.querySelector('[cmdk-item]') as HTMLElement;
    expect(first.textContent).toContain('ui.lang 決策');
    fireEvent.click(first);
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ kind: 'href', href: '#/docs?path=' + encodeURIComponent(HIT.path) }));
  });
  it('docQuery asks /station/search once for the last text, remembers each hit by path, and answers [] for blank', async () => {
    const fetchImpl = vi.fn(async (_url: string) => new Response(JSON.stringify({ q: 'Band', n: 1, hits: [HIT] })));
    const onHits = vi.fn();
    const ask = docQuery(onHits, fetchImpl as unknown as typeof fetch, 10);
    ask('Ba');
    ask('Band');
    await waitFor(() => expect(onHits).toHaveBeenCalledWith([HIT]));
    expect(fetchImpl.mock.calls.map((c) => c[0])).toEqual(['/station/search?q=Band']);
    expect(hitFor(HIT.path)).toEqual({ hit: HIT, q: 'Band' });
    ask('  ');
    expect(onHits).toHaveBeenLastCalledWith([]);
    expect(await searchDocs('x', (async () => new Response('down', { status: 500 })) as unknown as typeof fetch)).toBeNull();
  });
```

In `tests/station-v2-palette.test.js`, the header comment's first line becomes:

```js
// station-v2 design §5 and F7: ⌘K lists 等你, then 執行中, then 文件, then 頁面, then 動作; a waiting item carries its
```

and, in the same file `tests/station-v2-palette.test.js`, add this case at the end of the file:

```js
test('a 文件 group sits between 執行中 and 頁面, holds five hits at most, and nothing points at the old station', async () => {
    const P = await load();
    const DOC = { project: 'fankeel', pkey: 'F:/ymlab/fankeel', path: 'docs/a b.md', title: null, role: 'guide', count: 2, before: '', hit: 'Band', after: '' };
    const g = P.paletteGroups(WAIT, RUN, [DOC]);
    assert.deepEqual(g.map((x) => x.heading), ['等你', '執行中', '文件', '頁面', '動作']);
    assert.deepEqual([g[2].items[0].kind, g[2].items[0].href, g[2].items[0].label, g[2].items[0].hint], ['href', '#/docs?path=docs%2Fa%20b.md', 'docs/a b.md', '2 處']);
    const items = g.flatMap((x) => x.items);
    assert.equal(items.some((i) => i.hint === '舊版' || i.key === 'a:old'), false);
    assert.equal(new Set(items.map((i) => i.value)).size, items.length);
    const many = Array.from({ length: 7 }, (_, i) => ({ ...DOC, path: 'd' + i + '.md' }));
    assert.equal(P.paletteGroups([], [], many).find((x) => x.heading === '文件').items.length, 5);
});
```

2. Run it and watch it fail.

```sh
cd station-ui && npx vitest run src/components/Palette.test.tsx
node --test tests/station-v2-palette.test.js
```

The three new vitest cases fail: there is no 文件 group, `docQuery`, `hitFor` and `searchDocs` are not exported, and `Palette` ignores `onQuery`. The new root case fails on the group order; the five old root cases still pass.

3. Write the implementation. In `station-ui/src/lib/palette.js`, replace everything above `/**` of `paletteGroups` (the header comment, the import, the two typedefs and `join`) with:

```js
// station-ui/src/lib/palette.js — ⌘K 的五組：等你 → 執行中 → 文件 → 頁面 → 動作。cmdk 用 value 過濾，所以每個 value
// 都是唯一的；文件那組的 value 帶著伺服端命中的那段字（hit），全文搜到、標題卻不含字詞的頁不會被 cmdk 濾掉。
// tests/station-v2-palette.test.js 用 node 直接 import 這個檔，所以這裡只 import model.js，不 import 任何 .ts。
import { PAGES } from './model.js';

/**
 * @typedef {{ key: string, kind: 'gate'|'href'|'theme'|'reload', label: string, hint: string|null,
 *   value: string, id?: string, href?: string, sub?: string|null }} PaletteItem
 * @typedef {{ heading: string, items: PaletteItem[] }} PaletteGroup
 * @typedef {{ project: string, pkey: string, path: string, title: string|null, role: string, count: number,
 *   before: string, hit: string, after: string }} DocHit
 * @typedef {{ q: string, n: number, hits: DocHit[] }} DocSearch
 */

const join = (...parts) => parts.filter(Boolean).join(' ');

/** hrefOf('docs') + '?path=' + …；route.ts 是 .ts，這裡不能 import，所以寫成它的值 '#/docs'。 */
export const docHref = (path) => '#/docs?path=' + encodeURIComponent(path);

// 最近一次搜尋的命中，依 path 記著：⌘K 只帶 path 到文件頁，文件頁從這裡拿 pkey 與搜的字詞。
let lastQ = '';
const lastByPath = new Map();

/** @param {DocSearch} res */
export function rememberHits(res) {
  lastQ = res.q || '';
  lastByPath.clear();
  for (const h of res.hits || []) if (!lastByPath.has(h.path)) lastByPath.set(h.path, h);
}

/** @returns {{ hit: DocHit, q: string }|null} */
export function hitFor(path) {
  const hit = lastByPath.get(path);
  return hit ? { hit, q: lastQ } : null;
}

/**
 * GET /station/search?q= ；serve 沒回答、回非 2xx 或不是那個形狀都是 null。
 * @param {string} q @param {typeof fetch} [fetchImpl] @returns {Promise<DocSearch|null>}
 */
export async function searchDocs(q, fetchImpl = (url, opts) => fetch(url, opts)) {
  try {
    const r = await fetchImpl('/station/search?q=' + encodeURIComponent(String(q).trim()), { cache: 'no-store' });
    if (!r.ok) return null;
    const res = await r.json();
    if (!res || !Array.isArray(res.hits)) return null;
    rememberHits(res);
    return res;
  } catch {
    return null;
  }
}

/**
 * 打字用的搜尋：最後一個鍵之後 wait 毫秒才問，晚到的舊答案丟掉；空字串立刻交 []。
 * @param {(hits: DocHit[]) => void} onHits @param {typeof fetch} [fetchImpl] @param {number} [wait] @returns {(q: string) => void}
 */
export function docQuery(onHits, fetchImpl, wait = 200) {
  let timer = null;
  let seq = 0;
  return (q) => {
    const text = String(q || '').trim();
    const n = ++seq;
    if (timer) clearTimeout(timer);
    if (!text) return onHits([]);
    timer = setTimeout(async () => {
      const res = await searchDocs(text, fetchImpl);
      if (n === seq) onHits(res ? res.hits : []);
    }, wait);
  };
}
```

4. In `station-ui/src/lib/palette.js`, change the end of the JSDoc and the signature of `paletteGroups` to take the docs:

```js
 * @param {DocHit[]|null|undefined} [docs] 文件搜尋的結果（docQuery 交出來的），畫前 5 筆
 * @returns {PaletteGroup[]} 空的組不列。
 */
export function paletteGroups(waiting, running, docs = []) {
```

Then, in the same `station-ui/src/lib/palette.js`, insert this group between the `執行中` group and the `頁面` group:

```js
    {
      heading: '文件',
      items: (docs || []).slice(0, 5).map((d) => ({
        key: 'd:' + d.pkey + ':' + d.path,
        kind: 'href',
        href: docHref(d.path),
        label: d.title || d.path,
        sub: d.project + ' · ' + d.path,
        hint: d.count + ' 處',
        value: join('文件', d.title, d.project, d.pkey, d.path, d.hit),
      })),
    },
```

In the `頁面` group of `station-ui/src/lib/palette.js`, every page is now a v2 page, so the hint line becomes:

```js
        hint: null,
```

and in the `動作` group of the same file delete the third item, key `a:old`, label 開舊版 station (after X there is no old station at `/`).

5. In `station-ui/src/components/Palette.tsx`, the header comment's last line, the `Props` type, the function line and the input become:

```tsx
// 有 active 樣式。打的字經 onQuery 交出去：呼叫的地方用 docQuery（lib/palette.js）搜文件內文，結果當 paletteGroups 的第三個參數。
type Props = { open: boolean; onOpenChange(open: boolean): void; groups: PaletteGroup[]; onPick(item: PaletteItem): void; onQuery?(q: string): void };
export function Palette({ open, onOpenChange, groups, onPick, onQuery }: Props) {
        <CommandInput placeholder="搜尋 session、任務、頁面、動作或文件內文" onValueChange={onQuery} />
```

and in the same `station-ui/src/components/Palette.tsx` the dialog line and the empty line read:

```tsx
    <CommandDialog open={open} onOpenChange={onOpenChange} title="搜尋" description="找 session、任務、頁面、動作或文件內文；Enter 開啟，Esc 關閉">
          <CommandEmpty>找不到符合的項目。試試任務名、專案名、session id 的前 8 碼，或文件裡的一個字詞。</CommandEmpty>
```

6. Run it and watch it pass; then the root test that imports the same file, and the type check.

```sh
cd station-ui && npx vitest run src/components/Palette.test.tsx
node --test tests/station-v2-palette.test.js
cd station-ui && npm run check
```

7. Commit: `station-ui: ⌘K 文件組 (paletteGroups docs, docQuery, hitFor)`.

## Task 2: 寫作風格分頁（prose 編輯器）

**Flows:** F7

**Files:**
- Modify: `station-ui/src/components/Prose.tsx` — 新檔：規則 chips、文字框、計數、存檔；專案由 props 給
- Test: `station-ui/src/components/Prose.test.tsx`
- Read: `station-ui/src/lib/fetch.ts` — `getJson`、`postForm`（A）
- Read: `station-ui/src/lib/route.ts` — `hrefOf('settings')`（A）
- Read: `station-ui/src/components/ui/button.tsx` — `Button`
- Read: `scripts/station.js` — `GET /station/prose`（`:684-694`）與 `POST /prose`（`:1337-1347`）
- Read: `assets/station/settings-detail.js` — 舊 prose 編輯器（`:425-498`）
- Read: `.fankeel/build/task-20261116T163417/scratch/f7/r-docs.js` — mockup 的 `D.prose`（`:245-265`，字與版面）

**Interfaces:**
- Consumes: `getJson<T>(url: string, fetchImpl?: typeof fetch): Promise<Got<T>>`、`postForm(url: string, fields: Record<string, string>, fetchImpl?: typeof fetch): Promise<Got<string>>`（`station-ui/src/lib/fetch.ts`，A）；`hrefOf(page: PageKey, ...parts: string[]): string`（`station-ui/src/lib/route.ts`，A）
- Produces: `Prose(props: { project: string; nonce?: string }): JSX.Element`（index 共用介面那一列；根元素 `data-block="docs-prose"`，`data-state` 是 `empty`（`project` 為空字串）、`loading`、`error` 或不帶；`project` 換了就重讀）；另匯出但不在共用介面：`plen(t: string): number`、`countOf(text: string, sug: number, max: number): { n: number; tone: 'ok' | 'warn' | 'over'; say: string }`、`toggleRule(text: string, rule: string): string`、`type ProseRule = { id: string; zh: string; en: string; text: string }`、`type ProseDoc = { text: string; length: number; suggested: number; max: number; rules: ProseRule[] }`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `station-ui/src/components/Prose.test.tsx`, write the whole file:

```tsx
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Prose, countOf, toggleRule } from './Prose';

const RULES = [
  { id: 'conclusion', zh: '先講結論', en: 'Conclusion first', text: 'Conclusion first, then why.' },
  { id: 'one', zh: '一句一件事', en: 'One thing a sentence', text: 'One sentence says one thing: two things are two sentences.' },
];
const DIR = 'F:\\ymlab\\fankeel';
function serve(o: { get?: number; post?: number } = {}) {
  const calls: { url: string; body: string }[] = [];
  vi.stubGlobal('fetch', vi.fn(async (url: string, opts?: RequestInit) => {
    calls.push({ url, body: String(opts?.body ?? '') });
    if (url.startsWith('/station/prose')) return new Response(JSON.stringify({ text: RULES[0].text, length: 27, suggested: 550, max: 1200, rules: RULES }), { status: o.get ?? 200 });
    return new Response((o.post ?? 200) === 200 ? '{"ok":true}' : 'nonce is stale', { status: o.post ?? 200 });
  }));
  return calls;
}
afterEach(() => vi.unstubAllGlobals());
const saveBtn = () => screen.getByRole('button', { name: '存成 prose.md' }) as HTMLButtonElement;

describe('Prose', () => {
  it('counts graphemes against the limits, and a rule toggles in and out', () => {
    expect(countOf('ab😀', 550, 1200)).toEqual({ n: 3, tone: 'ok', say: '3 字元，建議 550 以內' });
    expect(countOf('x'.repeat(600), 550, 1200).tone).toBe('warn');
    expect(countOf('x'.repeat(1201), 550, 1200).say).toBe('1201 字元，超過上限 1200：存不進去，刪掉 1 字元才能存');
    expect(toggleRule(toggleRule('Mine.', RULES[1].text), RULES[1].text)).toBe('Mine.');
  });
  it('reads the project prose, marks the rules in it, and saves only after a change', async () => {
    const calls = serve();
    render(<Prose project={DIR} nonce="n1" />);
    const box = (await screen.findByLabelText(/你的風格/)) as HTMLTextAreaElement;
    expect(calls[0].url).toBe('/station/prose?project=' + encodeURIComponent(DIR));
    expect(screen.getByRole('button', { name: /先講結論/ }).getAttribute('aria-pressed')).toBe('true');
    expect(saveBtn().disabled).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /一句一件事/ }));
    expect(box.value).toBe(RULES[0].text + '\n' + RULES[1].text);
    fireEvent.click(saveBtn());
    await screen.findByText(/已存進/);
    const form = new URLSearchParams(calls[1].body);
    expect([calls[1].url, form.get('nonce'), form.get('project'), form.get('text')]).toEqual(['/prose', 'n1', DIR, box.value]);
  });
  it('over the limit the save button stays off; a refused save says why and keeps the text', async () => {
    serve({ post: 403 });
    render(<Prose project={DIR} />);
    const box = (await screen.findByLabelText(/你的風格/)) as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: 'x'.repeat(1201) } });
    expect(saveBtn().disabled).toBe(true);
    fireEvent.change(box, { target: { value: 'Mine.' } });
    fireEvent.click(saveBtn());
    expect((await screen.findByRole('alert')).textContent).toContain('nonce is stale');
    expect(box.value).toBe('Mine.');
  });
  it('a new project prop reads that project', async () => {
    const calls = serve();
    const { rerender } = render(<Prose project={DIR} />);
    await screen.findByLabelText(/你的風格/);
    rerender(<Prose project="F:\ymlab\other" />);
    await waitFor(() => expect(calls.map((c) => c.url)).toContain('/station/prose?project=' + encodeURIComponent('F:\\ymlab\\other')));
  });
  it('an unreadable prose.md is the error state; no project is the empty state', async () => {
    serve({ get: 404 });
    const { container, unmount } = render(<Prose project={DIR} />);
    await waitFor(() => expect(container.querySelector('[data-block="docs-prose"][data-state="error"]')).not.toBeNull());
    unmount();
    expect(render(<Prose project="" />).container.querySelector('[data-state="empty"]')).not.toBeNull();
  });
});
```

2. Run it and watch it fail.

```sh
cd station-ui && npx vitest run src/components/Prose.test.tsx
```

It fails: the Prose module does not exist yet.

3. Write the implementation. In `station-ui/src/components/Prose.tsx`, write the whole file:

```tsx
// station-ui/src/components/Prose.tsx — 文件頁「寫作風格」分頁（mockup-F7 data-block docs-prose；design 的 gate 決定：prose 編輯器
// 放這裡，設定頁不放）。GET /station/prose?project= 讀、POST /prose 寫 .fankeel/prose.md；計數、規則開關與存檔條件照舊站
// assets/station/settings-detail.js:425-498。選哪個專案由放它的文件頁（H2 Docs.tsx）決定；樣式在 Docs.css。
import { useEffect, useState } from 'react';
import { AlertCircle, Check, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getJson, postForm } from '@/lib/fetch';
import { hrefOf } from '@/lib/route';

export type ProseRule = { id: string; zh: string; en: string; text: string };
export type ProseDoc = { text: string; length: number; suggested: number; max: number; rules: ProseRule[] };
type Save = { s: 'idle' } | { s: 'busy' } | { s: 'ok'; n: number } | { s: 'error'; why: string };

/** 字元數：一個 emoji 算一個，和舊站 plen 同一條。 */
export const plen = (t: string) => Array.from(t).length;

export function countOf(text: string, sug: number, max: number): { n: number; tone: 'ok' | 'warn' | 'over'; say: string } {
  const n = plen(text);
  if (n > max) return { n, tone: 'over', say: `${n} 字元，超過上限 ${max}：存不進去，刪掉 ${n - max} 字元才能存` };
  if (n > sug) return { n, tone: 'warn', say: `${n} 字元，超過建議的 ${sug}：存得進去，每次派工多帶一點` };
  return { n, tone: 'ok', say: `${n} 字元，建議 ${sug} 以內` };
}

/** 規則已在文字裡就拿掉（連同留下的空行），不在就接成最後一行。 */
export function toggleRule(text: string, rule: string) {
  if (text.includes(rule)) return text.split(rule).join('').replace(/[ \t]+\n/g, '\n').replace(/\n{2,}/g, '\n').trim();
  return text.trim() ? text.replace(/\s+$/, '') + '\n' + rule : rule;
}

const base = (dir: string) => dir.split(/[\\/]/).filter(Boolean).pop() ?? dir;

export function Prose({ project, nonce }: { project: string; nonce?: string }) {
  const [doc, setDoc] = useState<ProseDoc | 'loading' | 'failed'>('loading');
  const [text, setText] = useState('');
  const [saved, setSaved] = useState('');
  const [save, setSave] = useState<Save>({ s: 'idle' });

  useEffect(() => {
    if (!project) return;
    let alive = true;
    setDoc('loading');
    setSave({ s: 'idle' });
    void getJson<ProseDoc>('/station/prose?project=' + encodeURIComponent(project)).then((got) => {
      if (!alive) return;
      if (!got.ok) return setDoc('failed');
      setDoc(got.data);
      setText(got.data.text || '');
      setSaved(got.data.text || '');
    });
    return () => void (alive = false);
  }, [project]);

  if (!project) return <div data-block="docs-prose" data-state="empty" className="dk-prose"><p className="dk-muted">這一頁沒有列出任何專案的設定，所以沒有 .fankeel/prose.md 可以改；在專案裡跑過一次 fankeel，它就會出現在這裡。</p></div>;
  if (doc === 'loading') return <div data-block="docs-prose" data-state="loading" aria-busy="true" className="dk-prose"><p role="status" className="dk-muted">正在讀 {base(project)} 的 .fankeel/prose.md……</p></div>;
  if (doc === 'failed') {
    return <div data-block="docs-prose" data-state="error" className="dk-prose"><p role="alert" className="dk-warn">讀不到 {base(project)} 的 .fankeel/prose.md：GET /station/prose 沒有回答。確認 station serve 在跑，再選一次專案。</p></div>;
  }
  const c = countOf(text, doc.suggested, doc.max);
  const off = save.s === 'busy' || c.n > doc.max || text.trim() === saved.trim();
  const edit = (next: string) => (setText(next), save.s !== 'busy' && setSave({ s: 'idle' }));
  const onSave = async () => {
    if (off) return;
    setSave({ s: 'busy' });
    const got = await postForm('/prose', { nonce: nonce ?? '', project, text });
    if (got.ok) (setSaved(text), setSave({ s: 'ok', n: plen(text) }));
    else setSave({ s: 'error', why: got.why || 'station 回了 ' + got.status });
  };
  return (
    <div data-block="docs-prose" className="dk-prose">
      <p className="dk-muted">派工與 writer 寫給人看的文字照這份風格寫；<code>prose.style</code> 選 custom 時才用它。</p>
      <div className="dk-field">
        <span className="text-sm font-medium" id="dk-rules-l">建議規則：點一下加進去，再點一下拿掉</span>
        <div className="dk-chips" role="group" aria-labelledby="dk-rules-l">
          {doc.rules.map((r) => {
            const on = text.includes(r.text);
            return (
              <button key={r.id} type="button" className="dk-chip" aria-pressed={on} title={r.text} onClick={() => edit(toggleRule(text, r.text))}>
                {on && <Check className="size-4" aria-hidden />}{r.zh}
              </button>
            );
          })}
        </div>
      </div>
      <div className="dk-field">
        <label htmlFor="dk-prose-t" className="text-sm font-medium">你的風格，存在 <code>.fankeel/prose.md</code></label>
        <textarea id="dk-prose-t" className="dk-ta" rows={9} spellCheck={false} aria-describedby="dk-prose-n" value={text} onChange={(e) => edit(e.target.value)} />
        <p id="dk-prose-n" className={'dk-prose-n is-' + c.tone} role="status">
          {c.tone === 'over' ? <AlertCircle className="size-4" aria-hidden /> : c.tone === 'warn' ? <Info className="size-4" aria-hidden /> : null}<span>{c.say}</span>
        </p>
      </div>
      <div className="dk-prose-foot">
        <Button type="button" disabled={off} aria-busy={save.s === 'busy' || undefined} onClick={() => void onSave()}>{save.s === 'busy' ? '存檔中…' : '存成 prose.md'}</Button>
        {save.s === 'ok' ? (
          <span className="dk-ok"><Check className="size-4" aria-hidden />已存進 <code>.fankeel/prose.md</code>（{save.n} 字元）。</span>
        ) : save.s === 'error' ? (
          <span role="alert" className="dk-warn">沒存進去：{save.why}。剛打的字還在格子裡；nonce 過期時重新整理頁面再存。</span>
        ) : (
          <span className="dk-muted">存檔只寫 <code>.fankeel/prose.md</code>；要讓派工用它，到<a className="underline" href={hrefOf('settings')}>設定</a>把 prose.style 選 custom。</span>
        )}
      </div>
    </div>
  );
}
```

4. Run it and watch it pass.

```sh
cd station-ui && npx vitest run src/components/Prose.test.tsx
cd station-ui && npm run check
```

5. Commit: `station-ui: 文件頁寫作風格分頁 (Prose)`.

## Coverage

| promise | task |
|---|---|
| F7 guest 搜尋文件 2 nav → docs 或 ⌘K — docs (new；⌘K merged)：結果清單；done when 文件內容顯示，`data-action="open-doc"` | Task 1（⌘K merged 那一半：「文件」組，項目連到 `#/docs?path=`）；文件頁、結果清單與 `open-doc` 由 H2 負責 |
| prose 編輯器放 F7 文件頁的 prose 分頁；設定頁不放。 | Task 2（`Prose` 元件）；放進文件頁的 prose 分頁由 H2、設定頁不放由 J1 負責 |
| mockups.md：⌘K 多「文件」一組 | Task 1 |
