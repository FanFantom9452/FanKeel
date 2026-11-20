---
status: current
task: task-20261119T031644
---

# station 版面重新設計 — D 外框 Implementation Plan

**Goal:** 把 station v2 的外框換成 V4 滿寬頂列（專案切換、四分頁、⌘K、鈴鐺、齒輪），路由換成五個新頁鍵並把舊 8 頁網址轉過去，頁元件改由註冊表掛載，回顧改成 D2 的 `review.js` 外殼。
**Architecture:** `lib/route.ts` 換新 `PageKey`，`Route` 另帶 `legacy`（還沒換掉的舊頁，回顧沒有舊頁時是 `null`）與 `parts`（舊頁讀的分段），舊鍵的 `hrefOf` 照舊寫舊網址、`parseRoute` 再轉，所以 Session、GatePage、Sessions、Projects、Docs、Settings 一行不改也照常運作。`lib/pages.ts` 是註冊表；`App.tsx` 用 `import.meta.glob` 載 `Now.tsx`／`Work.tsx`／`Files.tsx`，沒註冊的頁畫「尚未完成」條＋舊頁，回顧由 App 自己註冊成 `useLazy('review')`（D2）的外殼，舊 `Spend` 不再靜態 import。⌘K 的頁面清單（`lib/model.js` 的 `PAGES`）與四個用舊 `Route` 字面值的測試在換路由的那個 task 一起改。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（strict）、Vite 8.3.8、Vitest 5.1.0 + jsdom 31、Tailwind 4.3.5、lucide-react 1.72.0。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

核准的 mockup：`.fankeel/build/2026-11-19-station-concepts/synthesis.html` 的 `header.s-top`（`data-block="topbar"`：`switch-project`、`nav-now`／`nav-work`／`nav-files`／`nav-review`、`open-gate`「N 個在等你」、`search` ⌘K、`nav-prefs` 齒輪），與 `sidebar.html` 的 V4（`.v4-tab[aria-current="page"]::after` 底線 2px、沒有左側導覽欄）。

## Global Constraints

- 只動本組 owns 的十三個檔：`station-ui/src/components/Shell.tsx`、`Shell.test.tsx`、`station-ui/src/lib/route.ts`、`route.test.ts`、`station-ui/src/App.tsx`、`App.test.tsx`、`station-ui/src/lib/pages.ts`、`station-ui/src/lib/model.js`（只動 `PAGES`）、`station-ui/src/components/List.test.tsx`、`Sessions.test.tsx`、`Weekly.test.tsx`、`Projects.test.tsx`（各只動用到 `Route` 的那一行）、`tests/station-v2-model.test.js`（只動 `PAGES` 那條測試，`:158-161`）。其他元件（`Now.tsx`、`Session.tsx`、`GatePage.tsx`、`Sessions.tsx`、`Projects.tsx`、`Spend.tsx`、`Docs.tsx`、`Settings.tsx`、`lib/palette.js`）一行不改——相容由 `route.ts` 負責。
- `station-ui/src/lib/lazy.ts`、`station-ui/vite.config.ts` 屬 D2（本組依賴它先落地），只讀；`tests/station-v2-bundle.test.js` 與 `assets/station-v2/` 屬 L，本組不改、不重建、不 commit；驗證 build 時用 `--outDir` 寫進 scratch（`F:/ymlab/fankeel/.fankeel/build/task-20261119T031644/scratch/d-bundle`）。
- `Spend.test.tsx` 的 `Route` 字面值（`:37,117,251,291,325,335`）屬 I 組，本組不改；I 組也負責拿掉舊 `Spend` 頁的匯出，所以 `App.tsx` 不再 import `@/components/Spend`。
- 不加套件：`station-ui/package.json` 的 devDependencies 全是釘死版本，且屬 G 組。
- `app.js` 是 classic script：不含 `import.meta`、`import(`、`process.env`（`station-ui/src/App.test.tsx:409-411`）；`main.tsx:2` 寫明不用 `import()`。
- 可點的盒子至少 44×44（`min-h-11 min-w-11`，或在 56px 頂列裡 `self-stretch`），相鄰隔 8px（`gap-2`）；呼吸燈只閃 3 次（`[animation-iteration-count:3]`）；只用邏輯屬性（`ms-`、`inset-x`、`border-e`），使用者文字 `dir="auto"`（`Shell.tsx:2`）。
- 頂列裡帶字的盒子不許 `shrink-0`、字不許換行（要在 `.truncate`／`.whitespace-nowrap`／`.sr-only` 裡）、每個 `.truncate` 在有 `title` 的祖先下（`Shell.test.tsx:154-172`，render.js `--stress`）。
- `localStorage` 只有 `fk-v2-theme`（`App.tsx:60`）；這組不新增持久化——目前專案放在網址 `?project=<pkey>`。
- 回顧子分頁鍵是 `overview`、`dashboard`、`explore`、`spend`、`weekly`、`health`（H 組）；`weekly`、`health` 在 H 落地前由舊 Docs 畫。
- 文字繁體中文；程式註解照現有檔案的寫法（檔頭兩三行說明這檔做什麼）。
- 測試指令：`cd F:/ymlab/fankeel/station-ui && npx vitest run <file>`；型別 `cd F:/ymlab/fankeel/station-ui && npx tsc --noEmit`。實作者只跑自己的測試檔。

## Risks

- `tests/station-v2-model.test.js:160` 斷言 `PAGES` 的 href 是舊的六個（`#/sessions`、`#/projects`、`#/spend`…），`PAGES` 一換它就紅；它是 Node 直接 import `model.js` 的測試，vitest 跑不到——Task 1，本組擁有它，step 1 改成五頁、step 2 與 step 4 用 `node --test` 跑。
- I 組的 `Spend.test.tsx` 用舊頁字面值建 `Route`，`tsc --noEmit` 會報錯——Task 1、Task 3，已告知 I；Task 3 跑 `tsc` 時只確認報錯都落在 `Spend.test.tsx`。
- vitest 的 `vi.mock('@/components/Now')` 可能攔不到 `import.meta.glob` 載的 `./components/Now.tsx`——Task 3，先跑一次現有 App.test 的「hold, undo」組，`h.props.get('now')` 有值就是攔到了。
- `lazy.ts`（D2）的 `import(/* @vite-ignore */ path)` 若沒在 build 被常數折疊拿掉，`app.js` 會含 `import(`；本組的 `App.tsx` 是第一個 import `lazy.ts` 的——Task 3，build 進 scratch 後 `grep -c "import(" app.js` 必須是 0。
- `waitingOf` 的順序若不是等最久的在前，鈴鐺打開的不是最早的 gate——Task 3，先讀 `station-ui/src/lib/model.js` 的 `waitingOf` 排序。
- `Now.tsx:241`、`Sessions.tsx:254` 還寫 `hrefOf('spend')`：`LegacyKey` 保留 `'spend'` 讓它照舊寫 `#/spend`，`parseRoute` 轉到 `{ page: 'review', tab: 'spend', legacy: null }`——Task 1，`route.test.ts` 有一條斷言它。

## Task 1: 新路由、頁註冊表、⌘K 頁面清單

新 `PageKey` 與舊網址的轉址（spec §1 第二點）、`registerPage`／`pageOf`、`PAGES` 換成五頁，以及四個用舊 `Route` 字面值的測試。

**Files:**
- Modify: `station-ui/src/lib/route.ts` — 新 `PageKey`、`LegacyKey`、`Route`（加 `id`、`tab`、`legacy`）、`parseRoute`、`hrefOf` 兩個多載、`withQuery`、`PAGE_KEYS`
- Modify: `station-ui/src/lib/pages.ts` — 新檔：頁註冊表
- Modify: `station-ui/src/lib/model.js` — `PAGES` 換成 現在／工作／檔案／回顧／偏好
- Read: `station-ui/src/lib/poll.js` — `Load` 型別
- Read: `station-ui/src/components/Weekly.tsx` — `weeklyUntil(route: Route)` 讀 `query.until` 與 `parts`
- Test: `station-ui/src/lib/route.test.ts`
- Test: `station-ui/src/components/List.test.tsx`
- Test: `station-ui/src/components/Sessions.test.tsx`
- Test: `station-ui/src/components/Weekly.test.tsx`
- Test: `station-ui/src/components/Projects.test.tsx`
- Test: `tests/station-v2-model.test.js` — `:158-161` 的 `PAGES` 測試改成五頁

**Interfaces:**
- Consumes: none
- Produces: `type PageKey = 'now' | 'work' | 'files' | 'review' | 'prefs'`；`type LegacyKey = 'now' | 'session' | 'gate' | 'sessions' | 'projects' | 'spend' | 'docs' | 'settings'`；`type Route = { page: PageKey; id?: string; tab?: string; query: URLSearchParams; legacy: LegacyKey | null; parts: string[] }`；`PageProps`（形狀不變）；`parseRoute(hash: string): Route`；`hrefOf(page: PageKey, id?: string, tab?: string): string` 與 `hrefOf(page: LegacyKey, ...parts: string[]): string`；`withQuery(hash: string, key: string, value: string | null): string`；`PAGE_KEYS: readonly PageKey[]`；`registerPage(key: PageKey, render: PageRender): void`、`pageOf(key: PageKey): PageRender | null`、`type PageRender = (p: PageProps) => ReactNode`；`PAGES: { key: PageKey; label: string; href: string }[]`

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test.

In `station-ui/src/lib/route.test.ts`, replace the whole file with:

```ts
import { describe, expect, it } from 'vitest';
import { pageOf, registerPage } from './pages';
import { hrefOf, parseRoute, withQuery } from './route';
import type { LegacyKey, PageKey } from './route';

type Want = [hash: string, page: PageKey, legacy: LegacyKey | null, parts: string[], id?: string, tab?: string];
// 新網址：hrefOf 寫得出、parseRoute 讀得回；legacy 與 parts 是還沒換掉的舊頁要讀的（回顧沒有舊頁時 legacy 是 null）。
const NEW: Want[] = [
  ['#/', 'now', 'now', []],
  ['#/work', 'work', 'sessions', []],
  ['#/work/1f5af144', 'work', 'session', ['1f5af144'], '1f5af144'],
  ['#/work/1f5af144/chat', 'work', 'session', ['1f5af144', 'talk'], '1f5af144', 'chat'],
  ['#/work/1f5af144/trail', 'work', 'session', ['1f5af144', 'timeline'], '1f5af144', 'trail'],
  ['#/work/1f5af144/dispatch', 'work', 'session', ['1f5af144', 'dispatch'], '1f5af144', 'dispatch'],
  ['#/work/1f5af144/diff', 'work', 'session', ['1f5af144'], '1f5af144', 'diff'],
  ['#/work/1f5af144/gate', 'work', 'gate', ['1f5af144'], '1f5af144', 'gate'],
  ['#/files', 'files', 'docs', []],
  ['#/files/prose', 'files', 'docs', ['prose'], undefined, 'prose'],
  ['#/review', 'review', null, []],
  ['#/review/explore', 'review', null, [], undefined, 'explore'],
  ['#/review/spend', 'review', null, [], undefined, 'spend'],
  ['#/review/weekly', 'review', 'docs', [], undefined, 'weekly'],
  ['#/review/health', 'review', 'docs', [], undefined, 'health'],
  ['#/prefs', 'prefs', 'settings', []],
  ['#/prefs/about', 'prefs', 'settings', [], undefined, 'about'],
];
// 舊網址（spec §1 舊 8 頁的去處）：轉到新頁，舊頁的分段照舊在 parts。
const OLD: Want[] = [
  ['', 'now', 'now', []],
  ['#/live', 'now', 'now', []],
  ['#/s/1f5af144', 'work', 'session', ['1f5af144'], '1f5af144'],
  ['#/s/1f5af144/talk', 'work', 'session', ['1f5af144', 'talk'], '1f5af144', 'chat'],
  ['#/s/1f5af144/timeline', 'work', 'session', ['1f5af144', 'timeline'], '1f5af144', 'trail'],
  ['#/s/1f5af144/report/survey', 'work', 'session', ['1f5af144', 'report', 'survey'], '1f5af144', 'report'],
  ['#/s/1f5af144/gate', 'work', 'gate', ['1f5af144'], '1f5af144', 'gate'],
  ['#/s/1f5af144/gate/x', 'work', 'session', ['1f5af144', 'gate', 'x'], '1f5af144', 'gate'],
  ['#/sessions', 'work', 'sessions', []],
  ['#/list', 'work', 'sessions', []],
  ['#/projects', 'work', 'projects', []],
  ['#/projects/fankeel', 'work', 'projects', ['fankeel']],
  ['#/p/fankeel/todo', 'work', 'projects', ['fankeel', 'todo']],
  ['#/projects/fankeel/todo/station-101', 'work', 'projects', ['fankeel', 'todo', 'station-101']],
  ['#/spend', 'review', null, [], undefined, 'spend'],
  ['#/spend/quota7', 'review', null, ['quota7'], undefined, 'spend'],
  ['#/docs', 'files', 'docs', []],
  ['#/docs/prose', 'files', 'docs', ['prose'], undefined, 'prose'],
  ['#/docs?health=1', 'review', 'docs', [], undefined, 'health'],
  ['#/docs?tab=weekly', 'review', 'docs', [], undefined, 'weekly'],
  ['#/weekly/2026-11-14', 'review', 'docs', [], undefined, 'weekly'],
  ['#/settings', 'prefs', 'settings', []],
];
const shape = (h: string) => { const r = parseRoute(h); return [r.page, r.legacy, r.parts, r.id, r.tab]; };

describe('parseRoute', () => {
  it.each([...NEW, ...OLD])('%s is %s, drawn by the old %s %j until that page registers', (hash, page, legacy, parts, id, tab) => {
    expect(shape(hash)).toEqual([page, legacy, parts, id, tab]);
  });
  it('the old weekly keeps its issue in the query, and an old project lands on the TODO side of 工作', () => {
    for (const h of ['#/weekly/2026-11-14', '#/docs?tab=weekly&until=2026-11-14']) {
      const w = parseRoute(h).query;
      expect([w.get('tab'), w.get('until'), w.get('mode')]).toEqual(['weekly', '2026-11-14', null]);
    }
    const p = parseRoute('#/projects/fankeel/todo/station-101').query;
    expect([p.get('left'), p.get('project'), p.get('todo')]).toEqual(['todo', 'fankeel', 'station-101']);
    expect(shape('#/work?left=todo&project=fankeel&todo=station-101')).toEqual(['work', 'projects', ['fankeel', 'todo', 'station-101'], undefined, undefined]);
  });
  it('the 檔案 hash carries project, path and mode in its query, and the old #/docs opens the rendered doc view', () => {
    const r = parseRoute('#/files?project=F%3A%2Ffk&path=lib%2Fa.js&mode=diff');
    expect([r.page, r.query.get('project'), r.query.get('path'), r.query.get('mode')]).toEqual(['files', 'F:/fk', 'lib/a.js', 'diff']);
    expect(parseRoute('#/docs').query.get('mode')).toBe('doc');
    expect(parseRoute('#/docs?path=docs%2Fa.md').query.toString()).toBe('path=docs%2Fa.md&mode=doc');
  });
  it('anything else is now, and a broken escape is kept as written', () => {
    for (const h of ['#/nope', '#/s', '#/s/', '#/p', '#/home', 'garbage']) expect(parseRoute(h).page).toBe('now');
    expect(parseRoute('#/s/a%zz').id).toBe('a%zz');
  });
});

describe('hrefOf', () => {
  it('is the inverse of parseRoute for every new address', () => {
    for (const [hash, page, , , id, tab] of NEW) expect(hrefOf(page, id, tab)).toBe(hash);
  });
  it('an old key still writes its old address, which parseRoute turns to the new page', () => {
    expect(hrefOf('session', 'a', 'talk')).toBe('#/s/a/talk');
    expect(hrefOf('gate', 'a')).toBe('#/s/a/gate');
    expect(hrefOf('projects', 'fk', 'todo', 'x')).toBe('#/projects/fk/todo/x');
    for (const k of ['session', 'gate', 'sessions', 'projects', 'docs', 'settings'] as const) expect(parseRoute(hrefOf(k, 'a')).legacy).toBe(k);
    expect(parseRoute(hrefOf('spend', 'quota7'))).toMatchObject({ page: 'review', tab: 'spend', legacy: null, parts: ['quota7'] });
  });
  it('encodes each part, so an id with / # or ? comes back whole', () => {
    const h = hrefOf('work', 'eeee/f#1?x', 'chat');
    expect(h).toBe('#/work/eeee%2Ff%231%3Fx/chat');
    expect(parseRoute(h).id).toBe('eeee/f#1?x');
    expect(parseRoute(hrefOf('session', 'a/b')).id).toBe('a/b');
  });
});

describe('withQuery', () => {
  it('sets, replaces and drops one key, keeping the path and the other keys', () => {
    expect(withQuery('#/work/a?x=1', 'project', 'F:/fk')).toBe('#/work/a?x=1&project=F%3A%2Ffk');
    expect(withQuery('#/?project=a', 'project', 'b')).toBe('#/?project=b');
    expect(withQuery('#/files?project=a', 'project', null)).toBe('#/files');
    expect(withQuery('', 'project', 'a')).toBe('#/?project=a');
  });
});

describe('pages', () => {
  it('a page nobody registered is null, and the last registration wins', () => {
    expect(pageOf('files')).toBeNull();
    const a = () => 'a', b = () => 'b';
    registerPage('files', a);
    registerPage('files', b);
    expect(pageOf('files')).toBe(b);
  });
});
```

In `station-ui/src/components/Projects.test.tsx`, replace line 47 (the old project round-trip lands on 工作, still drawn by the old Projects) with:

```tsx
    for (const parts of [[FK], [FK, 'todo'], [FK, 'todo', 'test-19']]) expect(parseRoute(hrefOf('projects', ...parts))).toMatchObject({ page: 'work', legacy: 'projects', parts });
```

In `tests/station-v2-model.test.js`, replace lines 158-161 (the `PAGES` test: ⌘K now lists the four top-bar tabs and 偏好) with:

```js
test('PAGES sends every page to a #/ hash inside v2: the four top-bar tabs and 偏好', async () => {
    const M = await load();
    assert.deepEqual(M.PAGES.map((p) => p.href), ['#/', '#/work', '#/files', '#/review', '#/prefs']);
});
```

2. Run it and watch it fail.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/route.test.ts src/components/Projects.test.tsx; cd F:/ymlab/fankeel && node --test tests/station-v2-model.test.js
```

失敗在 `station-ui/src/lib/pages.ts` 還不存在，`Projects.test.tsx` 那條拿到的是 `page: 'projects'`，`station-v2-model.test.js` 的 `PAGES` 測試拿到舊的六個 href。

3. Write the implementation.

In `station-ui/src/lib/route.ts`, replace the whole file with:

```ts
// station-ui/src/lib/route.ts — station 的 hash 路由（spec §1）：四分頁 now、work、files、review 加偏好 prefs；舊 8 頁的網址由 parseRoute 轉到新頁。
// legacy 與 parts 是過渡用：還沒換成新頁的舊元件（Session、GatePage、Sessions、Projects、Spend、Docs、Settings）照舊讀 parts，App 照 legacy 挑它；回顧（週報、文件健康以外）沒有舊頁，legacy 是 null。
// hrefOf 收新鍵寫新網址；收舊鍵照舊寫舊網址（舊元件與它們的測試不必動），parseRoute 再轉。各頁元件的 props 也在這裡（PageProps）。
import type { Session } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';

export type PageKey = 'now' | 'work' | 'files' | 'review' | 'prefs';
export type LegacyKey = 'now' | 'session' | 'gate' | 'sessions' | 'projects' | 'spend' | 'docs' | 'settings';
export type Route = { page: PageKey; id?: string; tab?: string; query: URLSearchParams; legacy: LegacyKey | null; parts: string[] };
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

export const PAGE_KEYS: readonly PageKey[] = ['now', 'work', 'files', 'review', 'prefs'];
const SPEND_TABS = new Set(['quota7', 'quota5h']);
// 舊 session 分頁名 ↔ 工作分頁鍵（WorkTab.key：diff、gate、dispatch、trail、chat）。
const TO_NEW: Record<string, string> = { talk: 'chat', timeline: 'trail' };
const TO_OLD: Record<string, string> = { chat: 'talk', trail: 'timeline' };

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
  const to = (page: PageKey, legacy: LegacyKey | null, parts: string[] = [], id?: string, tab?: string): Route =>
    ({ page, legacy, parts, query, ...(id ? { id } : {}), ...(tab ? { tab } : {}) });
  const work = (id: string, tab: string | undefined, more: string[]) => {
    if (tab === 'gate' && more.length === 0) return to('work', 'gate', [id], id, tab);
    return to('work', 'session', [id, ...(tab && tab !== 'diff' ? [TO_OLD[tab] ?? tab] : []), ...more], id, tab);
  };
  // TODO 在工作左欄：?left=todo&project=<pkey>&todo=<id>；舊 Projects 讀 [pkey, 'todo', id]。
  const todo = () => {
    query.set('left', 'todo');
    const pk = query.get('project');
    const t = query.get('todo');
    return to('work', 'projects', pk ? [pk, ...(t === null ? [] : ['todo', ...(t ? [t] : [])])] : []);
  };
  const files = (tab: string | undefined) => {
    if (query.get('tab') === 'weekly') return to('review', 'docs', [], undefined, 'weekly');
    if (query.get('health') === '1') return to('review', 'docs', [], undefined, 'health');
    return to('files', 'docs', tab === 'prose' ? ['prose'] : [], undefined, tab);
  };
  // 回顧子分頁：overview、dashboard、explore、spend、weekly、health；weekly、health 還由舊 Docs 畫，其餘沒有舊頁。
  const review = (tab: string | undefined, more: string[]) => {
    if (tab === 'weekly') query.set('tab', 'weekly');
    if (tab === 'health') query.set('health', '1');
    if (tab === 'weekly' || tab === 'health') return to('review', 'docs', [], undefined, tab);
    return to('review', null, tab === 'spend' && SPEND_TABS.has(more[0]) ? [more[0]] : [], undefined, tab);
  };
  switch (head) {
    case 's':
      return rest[0] ? work(rest[0], TO_NEW[rest[1]] ?? rest[1], rest.slice(2)) : to('now', 'now');
    case 'work':
      if (rest[0]) return work(rest[0], rest[1], rest.slice(2));
      return query.get('left') === 'todo' ? todo() : to('work', 'sessions');
    case 'sessions':
    case 'list':
      return to('work', 'sessions');
    case 'p':
    case 'projects':
      if (head === 'p' && !rest[0]) return to('now', 'now');
      if (rest[0]) query.set('project', rest[0]);
      if (rest[1] === 'todo') query.set('todo', rest[2] ?? '');
      return todo();
    case 'files':
      return files(rest[0]);
    case 'docs': {
      // 舊 #/docs 是文件的已算繪檢視：檔案頁 mode=doc（轉到回顧的週報、文件健康不帶 mode）。
      const r = files(rest[0] === 'prose' ? 'prose' : undefined);
      if (r.page === 'files' && !query.has('mode')) query.set('mode', 'doc');
      return r;
    }
    case 'weekly':
      // 舊 #/weekly/<until>：週報在回顧，那一期放在 query.until。
      query.set('tab', 'weekly');
      if (rest[0]) query.set('until', rest[0]);
      return to('review', 'docs', [], undefined, 'weekly');
    case 'review':
      return review(rest[0], rest.slice(1));
    case 'spend':
      return review('spend', rest);
    case 'settings':
      return to('prefs', 'settings');
    case 'prefs':
      return to('prefs', 'settings', [], undefined, rest[0]);
    default:
      return to('now', 'now');
  }
}

const join = (parts: string[]) => parts.map(encodeURIComponent).join('/');

// 新鍵：work 是 [id, tab]；files、review、prefs 沒有 id，tab 放第三個參數（第二個傳 undefined）。
export function hrefOf(page: PageKey, id?: string, tab?: string): string;
export function hrefOf(page: LegacyKey, ...parts: string[]): string;
export function hrefOf(page: PageKey | LegacyKey, ...args: (string | undefined)[]): string {
  const parts = args.filter((x): x is string => Boolean(x));
  if (page === 'now') return '#/';
  if (page === 'session') return '#/s/' + join(parts);
  if (page === 'gate') return '#/s/' + join(parts.slice(0, 1)) + '/gate';
  return '#/' + join([page, ...parts]);
}

// 換掉 hash 裡一個 query 鍵（null 或空字串就拿掉），路徑與其他鍵不動；頂列專案切換用它帶 ?project=。
export function withQuery(hash: string, key: string, value: string | null): string {
  const raw = hash.replace(/^#/, '') || '/';
  const q = raw.indexOf('?');
  const query = new URLSearchParams(q < 0 ? '' : raw.slice(q + 1));
  if (value) query.set(key, value);
  else query.delete(key);
  const s = query.toString();
  return '#' + (q < 0 ? raw : raw.slice(0, q)) + (s ? '?' + s : '');
}
```

In `station-ui/src/lib/pages.ts`, write the new file:

```ts
// station-ui/src/lib/pages.ts — 頁元件註冊表：Now.tsx、Work.tsx、Files.tsx 在模組頂層 registerPage，App.tsx 用 pageOf 找；回顧由 App 自己註冊（review.js 的外殼）。
// 沒註冊的頁由 App 畫「尚未完成」條，底下照舊畫 route.legacy 的舊頁。render 當元件畫（<Render {...props} />），所以裡面可以用 hook。
import type { ReactNode } from 'react';
import type { PageKey, PageProps } from '@/lib/route';

export type PageRender = (p: PageProps) => ReactNode;
const PAGES = new Map<PageKey, PageRender>();

export function registerPage(key: PageKey, render: PageRender): void {
  PAGES.set(key, render);
}

export function pageOf(key: PageKey): PageRender | null {
  return PAGES.get(key) ?? null;
}
```

In `station-ui/src/lib/model.js`, replace lines 199-210 (the `PAGES` comment and table) with:

```js
/** ⌘K 的頁面：頂列四分頁加偏好（2026-11-19 spec §1）；session 與關卡從工作進，週報、文件健康在回顧裡，不另列。
 * href 是 route.ts hrefOf(key) 寫的 hash（Shell.test.tsx 的 "PAGES" describe 核對 parseRoute(href) 落在五頁之一）。
 * 這個檔由 Node 直接 import（tests/station-v2-model.test.js），所以 PageKey 只在 JSDoc 裡引用。
 * @type {{ key: import('./route').PageKey, label: string, href: string }[]} */
export const PAGES = [
  { key: 'now', label: '現在', href: '#/' },
  { key: 'work', label: '工作', href: '#/work' },
  { key: 'files', label: '檔案', href: '#/files' },
  { key: 'review', label: '回顧', href: '#/review' },
  { key: 'prefs', label: '偏好', href: '#/prefs' },
];
```

In `station-ui/src/components/List.test.tsx`, replace line 50 (the Sessions page now sits under 工作, drawn by the old Sessions) with:

```tsx
const ROUTE = { page: 'work' as const, legacy: 'sessions' as const, parts: [], query: new URLSearchParams() };
```

In `station-ui/src/components/Sessions.test.tsx`, replace line 28 with:

```tsx
    route: { page: 'work', legacy: 'sessions', parts: [], query: new URLSearchParams(query) },
```

In `station-ui/src/components/Weekly.test.tsx`, replace line 94 (週報 is a 回顧 sub-tab, drawn by the old Docs) with:

```tsx
    expect(weeklyUntil({ page: 'review', tab: 'weekly', legacy: 'docs', parts: ['2026-10-20'], query: new URLSearchParams('tab=weekly') })).toBe('2026-10-20');
```

4. Run it and watch it pass.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/lib/route.test.ts src/components/Projects.test.tsx src/components/List.test.tsx src/components/Sessions.test.tsx src/components/Weekly.test.tsx && cd F:/ymlab/fankeel && node --test tests/station-v2-model.test.js
```

5. Commit: `git add station-ui/src/lib/route.ts station-ui/src/lib/route.test.ts station-ui/src/lib/pages.ts station-ui/src/lib/model.js station-ui/src/components/List.test.tsx station-ui/src/components/Sessions.test.tsx station-ui/src/components/Weekly.test.tsx station-ui/src/components/Projects.test.tsx tests/station-v2-model.test.js`，訊息 `feat(station-ui): five page keys, old hashes redirected, page registry, ⌘K lists the five pages`。

## Task 2: V4 頂列外框、偏好 › 關於

頂列滿寬（spec §1 第一點）；舊頁腳搬進 `About`（missing-features.md 第 18 列）；`PrefsNav` 是偏好頁頂的 設定／關於 切換與外觀鈕。

**Files:**
- Modify: `station-ui/src/components/Shell.tsx` — 換掉側欄與手機分頁列，改 V4 頂列；新 `About`、`PrefsNav`、`TABS`、`ProjectOpt`
- Read: `station-ui/src/lib/route.ts` — `hrefOf`、`withQuery`、`PageKey`
- Read: `station-ui/src/lib/model.js` — `footerOf`、`Footer`、`WaitingCard`、`PAGES`
- Read: `station-ui/src/components/BlockState.tsx` — `Missing`
- Read: `.fankeel/build/2026-11-19-station-concepts/synthesis.html` — `header.s-top` 的順序與 data-action
- Test: `station-ui/src/components/Shell.test.tsx`

**Interfaces:**
- Consumes: `hrefOf(page: PageKey, id?: string, tab?: string): string`、`withQuery(hash: string, key: string, value: string | null): string`、`PAGE_KEYS: readonly PageKey[]`、`parseRoute(hash: string): Route`（Task 1）
- Produces: `Shell(p: { waiting: WaitingCard[]; load: Load; current?: PageKey; projects: ProjectOpt[]; project: string | null; onProject(pkey: string | null): void; onWaiting(): void; onPalette(): void; children: ReactNode })`；`type ProjectOpt = { pkey: string; label: string }`；`About(p: { load: Load; host: string; footer?: Footer })`；`PrefsNav(p: { tab?: string; theme: 'dark' | 'light'; onTheme(): void })`；`TABS`

**Flows:** F9

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test. `station-ui/src/components/Shell.test.tsx` 第 1-153 行與 173-286 行整段換掉（173 是舊 `Shell layout` 的收尾 `});`，新的收尾在第二段 fence 開頭）；第 154-172 行（三個 `--stress` 測試）與 288-303 行（`describe('index.css')`）原樣留著，前者搬進新的 `describe('Shell layout')` 尾端。

In `station-ui/src/components/Shell.test.tsx`, the new head of the file (replacing lines 1-153, keeping lines 154-172 inside the `describe('Shell layout')` below, before its closing `});`):

```tsx
import { fireEvent, render, screen, within } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { PAGES } from '@/lib/model.js';
import { PAGE_KEYS, parseRoute } from '@/lib/route';
import { About, PrefsNav, Shell } from './Shell';

const OK = { loading: false, hasData: true, error: null, readAt: new Date(2026, 10, 12, 9, 5, 7).getTime() };
const WAIT = [
  { id: 'aaaaaaaa-1', root: 'r', project: 'fankeel', task: '等最久', route: null, question: 'q？', answerable: true, waitedMs: 1, waited: '等了 14 分', stage: null, step: null, steps: null, questions: [], stages: [], cur: -1, cost: null, account: null },
  { id: 'bbbbbbbb-2', root: 'r', project: null, task: null, route: null, question: null, answerable: false, waitedMs: 0, waited: '等了不到 1 分', stage: null, step: null, steps: null, questions: [], stages: [], cur: -1, cost: null, account: null },
];
const PROJ = [{ pkey: 'F:/ymlab/fankeel', label: 'fankeel' }, { pkey: 'F:/ymlab/trovara', label: 'trovara' }];
function draw(over: Partial<Parameters<typeof Shell>[0]> = {}) {
  const props = { waiting: WAIT, load: OK, projects: PROJ, project: null, onProject: vi.fn(), onWaiting: vi.fn(), onPalette: vi.fn(), ...over };
  render(<Shell {...props}><h1>現在</h1></Shell>);
  return props;
}
const header = () => document.querySelector('[data-block="shell-header"]') as HTMLElement;
const tabs = () => screen.getByRole('navigation', { name: '主導覽' });
const has = (el: Element | null, cls: string) => el !== null && el.classList.contains(cls);

describe('Shell V4 top bar', () => {
  it('is one full-width top bar: no side nav, no phone tab bar, no footer', () => {
    draw();
    expect(document.querySelector('[data-v2-ready="1"] [data-block="shell-header"]')).not.toBeNull();
    expect(document.querySelector('[data-block="side-nav"]')).toBeNull();
    expect(screen.queryByRole('navigation', { name: '分頁' })).toBeNull();
    expect(document.querySelector('[data-block="shell-footer"]')).toBeNull();
  });
  it('the four tabs are 現在, 工作, 檔案, 回顧, each a hash parseRoute reads back to its page', () => {
    draw({ waiting: [] });
    const a = [...tabs().querySelectorAll('a')];
    expect(a.map((x) => x.getAttribute('title'))).toEqual(['現在', '工作', '檔案', '回顧']);
    expect(a.map((x) => x.getAttribute('href'))).toEqual(['#/', '#/work', '#/files', '#/review']);
    expect(a.map((x) => parseRoute(x.getAttribute('href')!).page)).toEqual(['now', 'work', 'files', 'review']);
  });
  it('the current tab is marked and carries the 2px underline', () => {
    draw({ current: 'work' });
    const on = [...tabs().querySelectorAll('[aria-current="page"]')];
    expect(on.map((x) => x.getAttribute('title'))).toEqual(['工作']);
    expect(has(on[0], 'after:h-0.5')).toBe(true);
    expect(has(on[0], 'aria-[current=page]:after:opacity-100')).toBe(true);
  });
  it('the gear goes to 偏好 and is the one marked there', () => {
    draw({ current: 'prefs' });
    const gear = within(header()).getByRole('link', { name: '偏好' });
    expect(gear.getAttribute('href')).toBe('#/prefs');
    expect(gear.getAttribute('aria-current')).toBe('page');
    expect(tabs().querySelectorAll('[aria-current]')).toHaveLength(0);
  });
  it('a chosen project rides on every tab link, and the switch hands back the pkey, or null for all', () => {
    const p = draw({ project: 'F:/ymlab/fankeel' });
    expect(tabs().querySelector('a')!.getAttribute('href')).toBe('#/?project=F%3A%2Fymlab%2Ffankeel');
    const sel = header().querySelector('[data-action="switch-project"]') as HTMLSelectElement;
    expect([...sel.options].map((o) => o.textContent)).toEqual(['全部專案', 'fankeel', 'trovara']);
    fireEvent.change(sel, { target: { value: 'F:/ymlab/trovara' } });
    fireEvent.change(sel, { target: { value: '' } });
    expect(p.onProject.mock.calls).toEqual([['F:/ymlab/trovara'], [null]]);
  });
  it('the bell says N 個在等你 and opens the longest-waiting gate; ⌘K opens the palette', () => {
    const p = draw();
    fireEvent.click(within(header()).getByRole('button', { name: '2 個在等你' }));
    expect(p.onWaiting).toHaveBeenCalled();
    fireEvent.click(header().querySelector('[data-action="open-palette"]')!);
    expect(p.onPalette).toHaveBeenCalled();
  });
  it('under 640px only the four tabs and the gear stay, and 現在 carries the gate count', () => {
    draw();
    for (const sel of ['[data-block="project-switch"]', '[data-action="open-gate"]', '[data-action="open-palette"]']) {
      expect(has(header().querySelector(sel), 'hidden'), sel).toBe(true);
      expect(has(header().querySelector(sel), 'sm:inline-flex'), sel).toBe(true);
    }
    const chip = tabs().querySelector('[data-count="now-gates"]');
    expect(chip?.textContent).toBe('2');
    expect(has(chip, 'sm:hidden')).toBe(true);
  });
  it('a lost station says why, what to do and when it last read, inside the sticky header', () => {
    draw({ load: { ...OK, error: { why: '連不上 station serve', next: '確認 station serve 還在跑' } } });
    const alert = screen.getByRole('alert');
    expect(alert.textContent).toBe('連不上 station serve。確認 station serve 還在跑。最後讀到 09:05:07。');
    expect(has(header(), 'sticky')).toBe(true);
    expect(header().contains(alert)).toBe(true);
    expect(screen.getByRole('status').textContent).toBe('連線中斷');
  });
});

describe('Shell layout', () => {
  it('the bar is 56px, and every control in it is a 44px target with 8px between', () => {
    draw();
    const row = header().firstElementChild;
    expect(has(row, 'h-14') && has(row, 'gap-2') && has(tabs(), 'gap-2')).toBe(true);
    const all = [...tabs().querySelectorAll('a'), header().querySelector('[data-action="open-gate"]'), header().querySelector('[data-action="open-palette"]'), within(header()).getByRole('link', { name: '偏好' })];
    for (const t of all) expect(has(t, 'min-w-11') && (has(t, 'min-h-11') || has(t, 'self-stretch')), t!.outerHTML.slice(0, 80)).toBe(true);
  });
  it('from md up the page is one 100dvh frame and only the page column scrolls', () => {
    draw({ current: 'work' });
    const root = document.querySelector('[data-v2-ready="1"]');
    expect(has(root, 'md:h-dvh') && has(root, 'md:overflow-hidden')).toBe(true);
    const main = document.querySelector('main')!;
    expect(main.getAttribute('data-page')).toBe('work');
    expect(has(main.parentElement, 'md:overflow-y-auto') && has(main.parentElement, 'relative')).toBe(true);
  });
```

In `station-ui/src/components/Shell.test.tsx`, replacing lines 173-286 (the old `});` of `Shell layout`, `describe('Shell nav')`, `describe('Shell footer')` and `describe('PAGES')`):

```tsx
});

describe('偏好 › 關於 holds the old footer facts', () => {
  const facts = () => [...document.querySelectorAll('[data-block="about-facts"] > *')].map((c) => c.textContent);
  const F = { version: '0.234.0', scanned: '2026-11-17 01:22', prices: '2026-11-04', registries: 32, sessions: 900, configDir: '.claude' };
  it('says each fact it is handed, the last read, the host and the language', () => {
    render(<About load={OK} host="127.0.0.1:28888" footer={F} />);
    expect(facts()).toEqual(['fankeel 0.234.0', '掃描於 2026-11-17 01:22', '價目表 2026-11-04', '每 3 秒重讀一次，最後一次 09:05:07', '32 個 registry', '900 sessions', 'config dir .claude', '主機 127.0.0.1:28888', '介面語言 繁中']);
    expect(document.querySelectorAll('[data-block="about"] svg[data-glyph="hex6"] path[data-seg]')).toHaveLength(6);
  });
  it('with no facts and no window.STATION each one is a dash rather than a made-up figure', () => {
    render(<About load={{ loading: true, hasData: false, error: null, readAt: null }} host="h" />);
    expect(facts().slice(0, 4)).toEqual(['fankeel —', '掃描於 —', '價目表 —', '每 3 秒重讀一次，最後一次 還沒讀到過']);
    expect(document.querySelectorAll('[data-block="about-facts"] [aria-label="沒有資料"]')).toHaveLength(6);
  });
  it('with no footer handed in it reads the facts off window.STATION', () => {
    const w = window as unknown as { STATION?: unknown };
    w.STATION = { fankeel: '0.235.0', generatedAt: new Date(2026, 10, 17, 1, 22).getTime(), pricesVerified: '2026-11-04', projects: [{}], sessions: [{}, {}], configDir: 'C:/Users/u/.claude' };
    try {
      render(<About load={OK} host="h" />);
      expect(facts().slice(0, 3)).toEqual(['fankeel 0.235.0', '掃描於 2026-11-17 01:22', '價目表 2026-11-04']);
      expect(facts()[6]).toBe('config dir .claude');
    } finally {
      delete w.STATION;
    }
  });
  it('the prefs strip switches 設定 and 關於 and says in words what the theme button switches to', () => {
    const onTheme = vi.fn();
    render(<PrefsNav tab="about" theme="dark" onTheme={onTheme} />);
    const nav = screen.getByRole('navigation', { name: '偏好' });
    expect([...nav.querySelectorAll('a')].map((a) => [a.textContent, a.getAttribute('href'), a.getAttribute('aria-current')])).toEqual([['設定', '#/prefs', null], ['關於', '#/prefs/about', 'page']]);
    fireEvent.click(screen.getByRole('button', { name: '外觀：切到淺色' }));
    expect(onTheme).toHaveBeenCalled();
  });
});

describe('PAGES', () => {
  it('every palette page is a hash parseRoute lands on one of the five pages', () => {
    for (const p of PAGES) expect(PAGE_KEYS).toContain(parseRoute(p.href).page);
  });
});
```

2. Run it and watch it fail.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Shell.test.tsx
```

失敗在 `About`、`PrefsNav` 不是 Shell.tsx 的匯出。

3. Write the implementation. `Shell.tsx` 第 36-54 行（`SEGS`、`Glyph`）與 68-80 行（`LiveDot`）原樣留著；第 1-35 行、56-67 行、82-207 行換掉。

In `station-ui/src/components/Shell.tsx`, replace lines 1-35 (head, imports, nav table) with:

```tsx
// station-ui/src/components/Shell.tsx — V4 外框（spec §1；sidebar.html V4、synthesis.html 的 header.s-top）：滿寬頂列＝專案切換、四分頁 現在／工作／檔案／回顧（目前那頁底線 2px）、即時燈、鈴鐺「N 個在等你」、⌘K、偏好齒輪；沒有左側導覽欄。
// 舊頁腳（版本、掃描、價目、registry、config dir）搬到 偏好 › 關於（About）；PrefsNav 是偏好頁頂的 設定／關於 切換與外觀鈕。
// 每個可點的盒子至少 44x44、相鄰隔 8px；640px 以下只剩四分頁與齒輪，等你的數字掛在「現在」分頁上。只用邏輯屬性。
import type { ReactNode } from 'react';
import { Bell, Clock3, FolderCode, FolderGit2, HistoryIcon, Moon, Search, Settings, SquareTerminal, Sun } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Missing } from '@/components/BlockState';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { footerOf } from '@/lib/model.js';
import type { Footer, WaitingCard } from '@/lib/model.js';
import { readAtLabel } from '@/lib/poll.js';
import type { Load } from '@/lib/poll.js';
import { hrefOf, withQuery } from '@/lib/route';
import type { PageKey } from '@/lib/route';

export type ProjectOpt = { pkey: string; label: string };
type Tab = { key: Exclude<PageKey, 'prefs'>; label: string; icon: LucideIcon };
export const TABS: Tab[] = [
  { key: 'now', label: '現在', icon: Clock3 },
  { key: 'work', label: '工作', icon: SquareTerminal },
  { key: 'files', label: '檔案', icon: FolderCode },
  { key: 'review', label: '回顧', icon: HistoryIcon },
];

// self-stretch：分頁撐滿 56px 頂列，底線貼在頂列下緣（.v4-tab[aria-current]::after）。
const TAB = 'relative inline-flex min-w-11 self-stretch items-center justify-center gap-2 px-3 text-sm text-muted-foreground transition-colors duration-150 hover:bg-accent hover:text-foreground aria-[current=page]:font-semibold aria-[current=page]:text-foreground after:absolute after:inset-x-2 after:bottom-0 after:h-0.5 after:rounded-full after:bg-foreground after:opacity-0 aria-[current=page]:after:opacity-100';
// shrink 蓋掉 Button 的 shrink-0：字被拉長（render.js --stress）時讓字縮成刪節號，不撐出頂列。
const TOOL = 'min-h-11 min-w-11 shrink';
const mark = (on: boolean) => (on ? ('page' as const) : undefined);
```

In `station-ui/src/components/Shell.tsx`, replace lines 56-67 (the old `Props`) with:

```tsx
type Props = {
  waiting: WaitingCard[];
  load: Load;
  current?: PageKey;
  projects: ProjectOpt[];
  project: string | null;
  onProject(pkey: string | null): void;
  onWaiting(): void;
  onPalette(): void;
  children: ReactNode;
};
```

In `station-ui/src/components/Shell.tsx`, replace lines 82-207 (`ShellFooter` and `Shell`) with:

```tsx
// 偏好 › 關於：舊外框頁腳的事實（missing-features.md 第 18 列）。App 沒交 footer 就讀 window.STATION，兩邊都沒有的寫缺值，不編數字。
export function About({ load, host, footer }: { load: Load; host: string; footer?: Footer }) {
  const station = typeof window === 'undefined' ? undefined : (window as { STATION?: unknown }).STATION;
  const f = footer ?? (station === undefined ? null : footerOf(station));
  const v = (x: string | number | null | undefined) => (x === null || x === undefined ? <Missing /> : <span className="tabular-nums">{x}</span>);
  return (
    <section data-block="about" aria-labelledby="about-h" className="flex max-w-2xl flex-col gap-4">
      <h2 id="about-h" className="flex items-center gap-2 text-base font-semibold"><Glyph />Fankeel</h2>
      <div data-block="about-facts" className="flex flex-col gap-2 text-sm text-muted-foreground">
        <span>fankeel {v(f?.version)}</span>
        <span>掃描於 {v(f?.scanned)}</span>
        <span>價目表 {v(f?.prices)}</span>
        <span>每 3 秒重讀一次，最後一次 <span className="tabular-nums">{readAtLabel(load.readAt)}</span></span>
        <span>{v(f?.registries)} 個 registry</span>
        <span>{v(f?.sessions)} sessions</span>
        <span>config dir {f?.configDir ? <code className="font-mono">{f.configDir}</code> : <Missing />}</span>
        <span>主機 <code className="font-mono">{host}</code></span>
        <span>介面語言 繁中</span>
      </div>
    </section>
  );
}

// 偏好頁頂：設定（照舊的 Settings 頁）／關於，加外觀切換（頂列不再放它）。
export function PrefsNav({ tab, theme, onTheme }: { tab?: string; theme: 'dark' | 'light'; onTheme(): void }) {
  const next = theme === 'dark' ? '切到淺色' : '切到深色';
  const items: { tab?: string; label: string }[] = [{ label: '設定' }, { tab: 'about', label: '關於' }];
  return (
    <nav aria-label="偏好" data-block="prefs-nav" className="mb-4 flex flex-wrap items-center gap-2 border-b pb-2">
      {items.map((it) => (
        <a key={it.label} href={hrefOf('prefs', undefined, it.tab)} aria-current={mark(tab === it.tab)} className="inline-flex min-h-11 min-w-11 items-center px-3 text-sm hover:bg-accent aria-[current=page]:font-semibold">
          {it.label}
        </a>
      ))}
      <Button variant="ghost" size="sm" className={cn(TOOL, 'ms-auto')} data-action="theme" onClick={onTheme} aria-label={'外觀：' + next} title={'外觀：' + next}>
        {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
        <span className="truncate">{next}</span>
      </Button>
    </nav>
  );
}

export function Shell({ waiting, load, current, projects, project, onProject, onWaiting, onPalette, children }: Props) {
  const n = waiting.length;
  const wait = n + ' 個在等你';
  const here = projects.find((p) => p.pkey === project)?.label ?? '全部專案';
  const search = '⌘K 搜尋 session、檔案、文件';
  return (
    <div data-v2-ready="1" className="flex min-h-dvh flex-col bg-background text-foreground md:h-dvh md:overflow-hidden">
      <header data-block="shell-header" className="sticky top-0 z-30 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur">
        <div className="flex h-14 items-center gap-2 px-2 md:px-4">
          <label data-block="project-switch" title={'切換專案：' + here} className="hidden h-11 min-w-0 shrink items-center gap-2 rounded-md px-2 text-sm hover:bg-accent sm:inline-flex">
            <FolderGit2 className="size-4 shrink-0" aria-hidden="true" />
            <select data-action="switch-project" aria-label="切換專案" value={project ?? ''} onChange={(e) => onProject(e.target.value || null)} className="h-11 min-w-0 max-w-40 truncate bg-transparent">
              <option value="">全部專案</option>
              {projects.map((p) => <option key={p.pkey} value={p.pkey}>{p.label}</option>)}
            </select>
          </label>
          <nav aria-label="主導覽" data-block="top-tabs" className="flex self-stretch gap-2">
            {TABS.map(({ key, label, icon: Icon }) => (
              <a key={key} href={withQuery(hrefOf(key), 'project', project)} data-action={'nav-' + key} title={label} aria-current={mark(key === current)} className={TAB}>
                <Icon className="size-4 shrink-0" aria-hidden="true" />
                <span className="hidden truncate sm:inline">{label}</span>
                <span className="sr-only sm:hidden">{label}</span>
                {key === 'now' && n > 0 && <span data-count="now-gates" data-tone="wait" className="whitespace-nowrap rounded-sm bg-primary px-1 text-xs tabular-nums text-primary-foreground sm:hidden">{n}</span>}
              </a>
            ))}
          </nav>
          <div className="ms-auto flex min-w-0 items-center gap-2">
            <LiveDot load={load} />
            <Button variant="ghost" size="sm" data-action="open-gate" onClick={onWaiting} aria-label={wait} title={wait} className={cn(TOOL, 'hidden sm:inline-flex')}>
              <Bell aria-hidden="true" />
              <span className="truncate tabular-nums">{n}<span className="hidden md:inline"> 個在等你</span></span>
            </Button>
            <Button variant="ghost" size="sm" data-action="open-palette" onClick={onPalette} aria-label={search} title={search} className={cn(TOOL, 'hidden sm:inline-flex')}>
              <Search aria-hidden="true" />
              <kbd className="hidden truncate font-mono text-xs md:inline">⌘K</kbd>
            </Button>
            <Button variant="outline" size="sm" className={TOOL} asChild>
              <a href={hrefOf('prefs')} data-action="nav-prefs" aria-label="偏好" title="偏好" aria-current={mark(current === 'prefs')}>
                <Settings aria-hidden="true" />
              </a>
            </Button>
          </div>
        </div>
        {load.error && (
          <div role="alert" className="border-t bg-destructive/10 px-4 py-2 text-sm">
            {load.error.why}。{load.error.next}。{load.readAt !== null && <>最後讀到 {readAtLabel(load.readAt)}。</>}
          </div>
        )}
      </header>
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col md:overflow-y-auto">
        <main data-page={current} className="flex min-h-0 flex-1 flex-col">{children}</main>
      </div>
    </div>
  );
}
```

4. Run it and watch it pass.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/components/Shell.test.tsx
```

5. Commit: `git add station-ui/src/components/Shell.tsx station-ui/src/components/Shell.test.tsx`，訊息 `feat(station-ui): V4 top bar shell, footer facts move to 偏好 › 關於`。

## Task 3: App 依註冊表掛頁、回顧外殼

App 掛頁（index 的 `Shell` 外框、`pages.ts` 兩列），回顧掛 D2 的 `useLazy('review')`，舊頁照舊可達（spec §1 第二點）。

**Files:**
- Modify: `station-ui/src/App.tsx` — glob 載頁、`LEGACY` 對照（拿掉 `Spend`）、`Fallback`「尚未完成」條、`ReviewPage` 外殼、`projectsOf`、新 Shell props、偏好頁
- Read: `station-ui/src/lib/model.js` — `waitingOf` 的排序（Risks）
- Read: `station-ui/src/components/Settings.tsx` — `Settings(p: PageProps)`
- Read: `station-ui/src/lib/route.ts` — Task 1 的 `parseRoute`、`hrefOf`、`withQuery`、`LegacyKey`
- Read: `station-ui/src/lib/pages.ts` — `registerPage`、`pageOf`
- Read: `station-ui/src/lib/lazy.ts` — D2 的 `useLazy`
- Read: `station-ui/src/components/Shell.tsx` — Task 2 的 `Shell`、`About`、`PrefsNav`、`ProjectOpt`
- Test: `station-ui/src/App.test.tsx`

**Interfaces:**
- Consumes: `parseRoute(hash: string): Route`、`hrefOf(page: PageKey, id?: string, tab?: string): string`、`withQuery(hash: string, key: string, value: string | null): string`、`registerPage(key: PageKey, render: PageRender): void`、`pageOf(key: PageKey): PageRender | null`（Task 1）；`useLazy(name: LazyName): { mod: LazyModule | null; error: Error | null }`（D2，`station-ui/src/lib/lazy.ts`）；`Shell(p: { waiting: WaitingCard[]; load: Load; current?: PageKey; projects: ProjectOpt[]; project: string | null; onProject(pkey: string | null): void; onWaiting(): void; onPalette(): void; children: ReactNode })`、`About(p: { load: Load; host: string; footer?: Footer })`、`PrefsNav(p: { tab?: string; theme: 'dark' | 'light'; onTheme(): void })`（Task 2）
- Produces: `registerPage('review', ReviewPage)`（App 自己註冊回顧外殼；`ReviewPage` 畫 `review.js` 的 `Review(p: PageProps)`）

**Flows:** F9

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing tests.

In `station-ui/src/App.test.tsx`, replace lines 1-37 (imports, the hoisted wrapper and the mocks) with:

```tsx
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { useHeld } from '@/components/GateDrawer';
import { hrefOf, parseRoute } from '@/lib/route';
import type { LegacyKey, PageKey, Route } from '@/lib/route';

// Every page module App imports is wrapped: the wrapper records the props App passed under the
// page's key and draws nothing, unless h.real is on (the reachability describe) or it is always drawn.
// pages and lazy are stubbed so the test does not depend on which groups have landed their page.
const h = vi.hoisted(() => {
  const state = {
    props: new Map<string, Record<string, unknown>>(),
    real: false,
    pages: new Map<string, unknown>(),
    registered: new Map<string, unknown>(),
    lazy: { mod: null, error: null } as { mod: Record<string, unknown> | null; error: Error | null },
  };
  const wrap = async (name: string, key: string, load: () => Promise<Record<string, unknown>>, always = false) => {
    const m = await load();
    const { createElement } = await import('react');
    const Real = m[name];
    const Wrapped = (p: Record<string, unknown>) => {
      state.props.set(key, p);
      return always || state.real ? createElement(Real as never, p as never) : null;
    };
    return { ...m, [name]: Wrapped };
  };
  return Object.assign(state, { wrap });
});
vi.mock('@/lib/pages', () => ({ registerPage: (k: string, r: unknown) => { h.registered.set(k, r); }, pageOf: (k: string) => h.pages.get(k) ?? null }));
vi.mock('@/lib/lazy', () => ({ useLazy: () => h.lazy }));
vi.mock('@/components/Shell', (orig) => h.wrap('Shell', 'shell', orig, true));
vi.mock('@/components/Palette', (orig) => h.wrap('Palette', 'palette', orig, true));
vi.mock('@/components/Now', (orig) => h.wrap('default', 'now', orig));
vi.mock('@/components/Session', (orig) => h.wrap('Session', 'session', orig));
vi.mock('@/components/GatePage', (orig) => h.wrap('GatePage', 'gate', orig));
vi.mock('@/components/Sessions', (orig) => h.wrap('Sessions', 'sessions', orig));
vi.mock('@/components/Projects', (orig) => h.wrap('Projects', 'projects', orig));
vi.mock('@/components/Docs', (orig) => h.wrap('Docs', 'docs', orig));
vi.mock('@/components/Settings', (orig) => h.wrap('Settings', 'settings', orig));
vi.mock('@/components/Mobile', (orig) => h.wrap('Mobile', 'mobile', orig));
```

In `station-ui/src/App.test.tsx`, replace lines 206-244 (the `ROUTES` table, `KEYS` and its `it.each`) with:

```tsx
  // [hash, the page the Shell marks, the old page that draws it under a 尚未完成 strip until that page registers]
  const ROUTES: [string, PageKey, LegacyKey][] = [
    ['', 'now', 'now'], ['#/', 'now', 'now'], ['#/live', 'now', 'now'], ['#/nope', 'now', 'now'],
    ['#/s/aaaaaaaa-1', 'work', 'session'], ['#/work/aaaaaaaa-1/chat', 'work', 'session'],
    ['#/s/aaaaaaaa-1/gate', 'work', 'gate'], ['#/work/aaaaaaaa-1/gate', 'work', 'gate'],
    ['#/sessions', 'work', 'sessions'], ['#/work', 'work', 'sessions'],
    ['#/projects/fankeel', 'work', 'projects'], ['#/work?left=todo', 'work', 'projects'],
    ['#/docs', 'files', 'docs'], ['#/files?path=docs%2Fa.md', 'files', 'docs'],
    ['#/weekly/2026-11-14', 'review', 'docs'], ['#/review/weekly', 'review', 'docs'],
  ];
  const KEYS = ['now', 'session', 'gate', 'sessions', 'projects', 'docs', 'settings', 'mobile'];

  it.each(ROUTES)('%j is %s in the Shell, drawn by the old %s under a 尚未完成 strip while nothing registers it', async (hash, page, legacy) => {
    await at('/' + hash);
    const p = h.props.get(legacy) as unknown as Seen | undefined;
    expect(p).toBeDefined();
    const want = parseRoute(hash);
    expect([p!.route.page, p!.route.legacy, p!.route.parts, p!.route.query.toString()]).toEqual([page, legacy, want.parts, want.query.toString()]);
    expect(p!.data?.sessions).toHaveLength(2);
    for (const f of ['go', 'reload', 'openGate'] as const) expect(typeof p![f]).toBe('function');
    expect(h.props.get('shell')?.current).toBe(page);
    expect(document.querySelector('[data-block="page-pending"]')).not.toBeNull();
    for (const other of KEYS.filter((k) => k !== legacy)) expect(h.props.has(other)).toBe(false);
  });

  it('a registered page draws instead of the old page, with no 尚未完成 strip', async () => {
    h.pages.set('work', (p: Record<string, unknown>) => { h.props.set('work', p); return null; });
    try {
      await at('/#/work/aaaaaaaa-1/gate');
      expect((h.props.get('work') as unknown as Seen).route.id).toBe('aaaaaaaa-1');
      expect(h.props.has('gate')).toBe(false);
      expect(document.querySelector('[data-block="page-pending"]')).toBeNull();
    } finally {
      h.pages.clear();
    }
  });

  it.each(['#/spend/quota7', '#/review', '#/review/explore'])('%j is 回顧 with only the 尚未完成 strip while review.js has not registered', async (hash) => {
    await at('/' + hash);
    expect(h.props.get('shell')?.current).toBe('review');
    expect(document.querySelector('[data-block="page-pending"]')).not.toBeNull();
    for (const k of KEYS) expect(h.props.has(k)).toBe(false);
  });

  const REVIEW: [string, typeof h.lazy, string][] = [
    ['still loading', { mod: null, error: null }, 'lazy-loading'],
    ['unable to load', { mod: null, error: new Error('讀不到 /station-v2/review.js') }, 'page-pending'],
    ['loaded', { mod: { Review: () => createElement('div', { 'data-block': 'review-page' }) }, error: null }, 'review-page'],
  ];
  it.each(REVIEW)('回顧 is the shell App registers over review.js: %s draws %s', async (_, lazy, block) => {
    h.pages.set('review', h.registered.get('review'));
    h.lazy = lazy;
    try {
      await at('/#/review');
      expect(document.querySelector('[data-block="' + block + '"]')).not.toBeNull();
    } finally {
      h.pages.clear();
      h.lazy = { mod: null, error: null };
    }
  });

  it('偏好 is Settings with no strip, and 偏好 › 關於 is the old footer', async () => {
    await at('/#/settings');
    expect(h.props.has('settings')).toBe(true);
    expect(document.querySelector('[data-block="page-pending"]')).toBeNull();
    expect(document.querySelector('[data-block="prefs-nav"]')).not.toBeNull();
    hop('#/prefs/about');
    await pass(0);
    expect(document.querySelector('[data-block="about"]')?.textContent).toContain('每 3 秒重讀一次');
  });

  it('the project switch puts ?project on the hash, and the bell opens the longest-waiting gate', async () => {
    await at('/#/work');
    const shell = h.props.get('shell') as unknown as { onProject(p: string | null): void; onWaiting(): void };
    act(() => shell.onProject('F:/fk'));
    expect(location.hash).toBe('#/work?project=F%3A%2Ffk');
    act(() => shell.onWaiting());
    await pass(0);
    expect(document.querySelector('[data-block="gate-drawer"]')!.textContent).toContain('甲要進 design 嗎？');
  });
```

In `station-ui/src/App.test.tsx`, in the test `a hashchange moves to the next page` (old lines 261-262), the #/spend hop is now 回顧, which no old page draws:

```tsx
    expect(location.hash).toBe('#/spend');
    expect(h.props.get('shell')?.current).toBe('review');
```

2. Run them and watch them fail.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/App.test.tsx
```

失敗在 Shell 拿到的 props 沒有 `projects`、`page-pending` 不存在、`h.registered.get('review')` 是 undefined。

3. Write the implementation.

In `station-ui/src/App.tsx`, replace lines 1-38 (head, imports and `ROUTED`) with:

```tsx
// station-ui/src/App.tsx — v2 的整頁：每 3 秒讀 station-data.js；location.hash 經 parseRoute 選四分頁加偏好（spec §1），全包在 V4 外框 Shell 裡。
// 頁元件由各組在 Now.tsx、Work.tsx、Files.tsx 頂層 registerPage（lib/pages.ts）；下面的 glob 把這三個檔載進來，檔還不在就回空。回顧由這裡註冊成 review.js 的外殼。
// 沒註冊的頁畫「尚未完成」條，底下照舊畫 route.legacy 指的舊頁；偏好一律是 Settings（這輪照舊頁），偏好 › 關於 是舊頁腳。/m 畫 Mobile，不包 Shell。
// 頁裡的 openGate、鈴鐺與 ⌘K 都開同一個閘門抽屜；送出先扣 5 秒（toast 上有復原），時間到才 POST /answer；扣住的關卡記在 GateDrawer 的 store，「現在」讀同一份。
import { useEffect, useMemo, useState } from 'react';
import type { ComponentType } from 'react';
import { toast } from 'sonner';
import { Docs } from '@/components/Docs';
import { GateDrawer, GateToaster, HeldToast, heldKey, holdGate, releaseGate, useHeld } from '@/components/GateDrawer';
import { GatePage } from '@/components/GatePage';
import { Mobile } from '@/components/Mobile';
import Now from '@/components/Now';
import { Palette } from '@/components/Palette';
import { Projects } from '@/components/Projects';
import { Session as SessionPage } from '@/components/Session';
import { Sessions } from '@/components/Sessions';
import { Settings } from '@/components/Settings';
import { About, PrefsNav, Shell } from '@/components/Shell';
import type { ProjectOpt } from '@/components/Shell';
import { HOLD_MS, sendHeld } from '@/lib/answer.js';
import { useLazy } from '@/lib/lazy';
import { gateOf, isWaiting, runningOf, waitingOf } from '@/lib/model.js';
import type { Session } from '@/lib/model.js';
import { pageOf, registerPage } from '@/lib/pages';
import { docQuery, paletteGroups } from '@/lib/palette.js';
import type { DocHit, PaletteItem } from '@/lib/palette.js';
import { POLL_MS, START, loadOf, readOnce, step } from '@/lib/poll.js';
import { hrefOf, parseRoute, withQuery } from '@/lib/route';
import type { LegacyKey, PageKey, PageProps, StationData } from '@/lib/route';

// eager：build 時變成靜態 import（app.js 不含 import(）；各檔頂層的 registerPage 在 App 第一次畫之前跑完。
import.meta.glob(['./components/Now.tsx', './components/Work.tsx', './components/Files.tsx'], { eager: true });

// 還沒換成新頁時，route.legacy 指的舊頁（舊 Spend 由 I 拿掉，#/spend 是回顧外殼，legacy 為 null）；專案細節、週報分頁由 Projects、Docs 自己看 route.parts 與 query 分。
const LEGACY: Partial<Record<LegacyKey, ComponentType<PageProps>>> = {
  now: Now,
  session: SessionPage,
  gate: GatePage,
  sessions: Sessions,
  projects: Projects,
  docs: Docs,
  settings: Settings,
};
const LABEL: Record<PageKey, string> = { now: '現在', work: '工作', files: '檔案', review: '回顧', prefs: '偏好' };

function Fallback({ note, ...p }: PageProps & { note?: string }) {
  const Legacy = p.route.legacy ? LEGACY[p.route.legacy] : undefined;
  return (
    <div className="p-4 md:p-8">
      <p data-block="page-pending" className="mb-4 rounded-md border border-dashed px-4 py-2 text-sm text-muted-foreground">
        「{LABEL[p.route.page]}」新版尚未完成{Legacy ? '，先用舊頁。' : '。'}{note}
      </p>
      {Legacy && <Legacy {...p} />}
    </div>
  );
}

// 回顧的圖表在 review.js（H 的 src/lazy/review.tsx，匯出 Review(p: PageProps)）；載入中一行字，載不到就跟沒註冊的頁一樣退回舊頁。
function ReviewPage(p: PageProps) {
  const { mod, error } = useLazy('review');
  const Review = mod?.Review as ComponentType<PageProps> | undefined;
  if (Review) return <Review {...p} />;
  if (error) return <Fallback {...p} note={error.message} />;
  return <p data-block="lazy-loading" className="p-4 text-sm text-muted-foreground md:p-8">載入回顧…</p>;
}
registerPage('review', ReviewPage);

// 頂列專案切換的清單：session 與 TODO 的 pkey；名字取 session 的 project，沒有就取路徑最後一段。
function projectsOf(data: StationData | null): ProjectOpt[] {
  const seen = new Map<string, string>();
  for (const s of (data?.sessions ?? []) as { pkey?: string; project?: string | null }[]) if (s.pkey && !seen.has(s.pkey)) seen.set(s.pkey, s.project || '');
  for (const p of (data?.projects ?? []) as { todos?: { pkey?: string }[] }[]) for (const t of p.todos ?? []) if (t.pkey && !seen.has(t.pkey)) seen.set(t.pkey, '');
  return [...seen]
    .map(([pkey, name]) => ({ pkey, label: name || pkey.split(/[\\/]/).filter(Boolean).pop() || pkey }))
    .sort((a, b) => a.label.localeCompare(b.label));
}
```

In `station-ui/src/App.tsx`, replace lines 176-198 (from the `/m` comment to the closing `}` of `App`) with:

```tsx
  // /m is the phone page: its own layout, no Shell, no drawer (Mobile answers gates itself).
  if (location.pathname === '/m') return <Mobile data={data} load={load} now={now} reload={reload} />;

  const props: PageProps = { data, load, now, route, go, reload, openGate: setGateId };
  const host = location.host || 'file://';
  const Page = route.page === 'prefs' ? null : pageOf(route.page);
  const body =
    route.page === 'prefs' ? (
      <div className="p-4 md:p-8">
        <PrefsNav tab={route.tab} theme={theme} onTheme={toggleTheme} />
        {route.tab === 'about' ? <About load={load} host={host} /> : <Settings {...props} />}
      </div>
    ) : Page ? (
      <Page {...props} />
    ) : (
      <Fallback {...props} />
    );

  return (
    <Shell
      waiting={waiting}
      load={load}
      current={route.page}
      projects={projectsOf(data)}
      project={route.query.get('project')}
      onProject={(pkey) => go(withQuery(location.hash, 'project', pkey))}
      onWaiting={() => (waiting[0] ? setGateId(waiting[0].id) : go(hrefOf('now')))}
      onPalette={() => setPalette(true)}
    >
      {body}
      <GateDrawer gate={gate} open={gate !== null} onOpenChange={(open) => { if (!open) setGateId(null); }} onSubmit={submit} />
      <Palette open={palette} onOpenChange={setPalette} onQuery={ask} groups={paletteGroups(waiting, running, docHits)} onPick={pick} />
      <GateToaster />
    </Shell>
  );
}
```

4. Run them and watch them pass, then check the build without touching `assets/station-v2/`.

```
cd F:/ymlab/fankeel/station-ui && npx vitest run src/App.test.tsx
cd F:/ymlab/fankeel/station-ui && npx vite build --outDir F:/ymlab/fankeel/.fankeel/build/task-20261119T031644/scratch/d-bundle
grep -c "import(" F:/ymlab/fankeel/.fankeel/build/task-20261119T031644/scratch/d-bundle/app.js
grep -c "__fkShared" F:/ymlab/fankeel/.fankeel/build/task-20261119T031644/scratch/d-bundle/app.js
cd F:/ymlab/fankeel/station-ui && npx tsc --noEmit
cd F:/ymlab/fankeel && git status --short assets/station-v2
```

第一個 `grep -c` 印 `0`，第二個至少 `1`（`App.tsx` 經 `useLazy` 把 `lazy.ts` 帶進 app.js）。`tsc` 的報錯只許落在 I 組的 `Spend.test.tsx`（Risks 第二點）。最後一行不印任何東西。

5. Commit: `git add station-ui/src/App.tsx station-ui/src/App.test.tsx`，訊息 `feat(station-ui): pages mount from the registry, 回顧 over review.js`。

## Coverage

| promise | task |
|---|---|
| 頂列滿寬：專案切換、四個分頁 現在／工作／檔案／回顧（目前那頁底線 2px）、右側 ⌘K、鈴鐺「N 個在等你」、偏好齒輪。沒有左側導覽欄。 | Task 2（外框）、Task 3（App 交 projects、onProject、onWaiting）、Task 1（⌘K 的頁面清單換成五頁） |
| 舊 8 頁的去處：now、gate → 現在＋工作 › Gate 分頁；sessions、session → 工作；projects → 頂列專案切換＋工作左欄 TODO；spend → 回顧 › 花費；docs → 檔案（文件＝已算繪檢視）＋回顧（文件健康、週報）；settings → 偏好（這輪照舊頁搬進外框）。 | Task 1（轉址；`#/docs` 帶 `mode=doc`、`#/spend` 到回顧 › 花費）、Task 3（舊頁在「尚未完成」條下照舊畫，回顧掛 `review.js` 外殼，偏好掛 Settings） |
