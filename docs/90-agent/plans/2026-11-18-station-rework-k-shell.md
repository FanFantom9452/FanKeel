---
status: design-intent
last_verified: 2026-11-18
---

# Station 殼與導覽（K shell）Implementation Plan

**Goal:** 把 station v2 的頁面鍵收成八個（`PageKey`）、殼換回六段蜂巢 LOGO 與五項側欄，並交出各頁共用的 dashboard 元件（`Dash.tsx`）。
**Architecture:** `route.ts` 改成新鍵，舊網址由 `parseRoute` 轉到新頁，`hrefOf` 仍收舊鍵讓還沒改的頁照樣連得到；`Dash.tsx` 是「要你做的事」、KPI 磚、工具卡、走勢線、手機分頁列五個元件，class 放在 `index.css` 的 `@layer components`；`Shell.tsx` 換 LOGO 與 nav，`App.tsx` 把每個新鍵指到一個頁元件，`now` 指到 L 組的 `Now.tsx`，舊的 `Home`、`Live` 頁刪檔；`model.js` 的 `PAGES`（⌘K 頁表）換成五項新頁＋設定，`App.test.tsx` 跟著新鍵與新區塊改。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、Tailwind 4.3.5、lucide-react 1.72.0、vitest 5.1.0 + @testing-library/react 16.3.3 + jsdom 31.0.0（`station-ui/package.json`）。
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`；規則取自 `.fankeel/map.md`（HEAD d33c7abd4 生成）與 `station-ui/` 本身。
- `station-ui/` 是 station v2 的 React + Vite 原始碼，建置產物 commit 在 `assets/station-v2/`，release clone 不帶這個目錄（map.md:88）；本組不跑 `npm run build`，產物是 V 組的事。
- 不加依賴：`station-ui/package.json` 的 devDependencies 是全部；icon 只用 lucide-react 已有的（`Folder`、`LayoutList`、`CircleAlert`、`CircleCheck`、`ChevronRight` 已確認存在）。
- 測試：`cd station-ui && npx vitest run <file>`，只跑自己的測試檔；型別檢查 `npm run check`（`tsc --noEmit`，`tsconfig.json` 的 `checkJs: false`，所以 `lib/model.js` 的 JSDoc 不被檢查）。
- 殼的版面規則（`Shell.tsx:2` 檔頭與 `Shell.test.tsx` 的 `Shell layout`）：每個可點的盒子至少 44×44、相鄰隔 8px（`gap-2`）；頂列 56px（`h-14`）；呼吸燈只閃 3 次；只用邏輯屬性（`ms-`、`ps-`、`inline-size`）；使用者文字 `dir="auto"`；每個 `.truncate` 都在帶 `title` 的祖先底下。
- `index.css` 的 `:root` 與 `.dark` 各有 `--sd-ok`、`--sd-warn`、`--sd-muted-ink`、`--m-warn` 恰好一次（`Shell.test.tsx:269`），`.sd-scroll` 那一行原文不動（`Shell.test.tsx:277`）；新 class 一律 `sd-` 前綴、放在既有 `@layer components` 裡。
- 檔頭註解照既有風格寫繁體中文一到三行，說這檔是什麼；commit 訊息英文、`docs:`/`feat:` 前綴（git log）。
- 介面名照索引 `## 共用介面`：`PageKey` 八個鍵與舊鍵轉換、`hrefOf` 與 `parseRoute` 的形狀（舊 `#/weekly/<until>` → `docs`，`query.tab = 'weekly'`、`query.until = <until>`）、`AskBanner`（自帶 `data-block="ask"`）／`KpiTile`（`role="group"`，不收 children）／`ToolCard`（`more` 是「看全部›」的 href）／`Sparkline`／`SegTabs`（只在 `max-width: 640px` 顯示，`data-block` 為 `block`）的 props，一字不改。
- `data-block="shell-brand"` 與 `data-glyph="hex6"` 是 V 的 bundle 測試釘住的字面（索引 `## 共用介面`），`Shell.tsx` 一字不改地留著。
- 送出扣住的關卡只有一份：L 在 `GateDrawer.tsx` 加的模組層 store（`heldKey`、`holdGate`、`releaseGate`、`useHeld`）；`App.tsx` 不再自己留 `held` state。
- `App.tsx` 不 import `@/components/List`（M 拿掉那個 export）、`@/components/Project`（O 拿掉）、`Home`、`Live`（K 的 Task 3 刪檔：`Home.tsx`、`Home.test.tsx`、`Live.tsx`、`Live.test.tsx`、`Live.css`）、`Weekly`；`App.test.tsx` 也不再 mock 它們。

## Risks

- `App.tsx` 要 import L 組的 `Now.tsx`（`export default function Now(p: PageProps)`），而 `List`（M 拿掉 export）、`Project`（O 拿掉）要等 M、O 落地，`App.tsx` 拿掉這兩個匯入後才編得過：索引的 build order 是 K 的 Task 1–2 先跑，K 的 Task 3 等 L、M、O — Task 3 — 步驟 0 先查 `Now.tsx` 在、`List.tsx` 與 `Project.tsx` 不再匯出那兩個名字；任一不符就停下回報，不要自己造 `Now`，也不改別組的檔。
- `Home.tsx`、`Live.tsx` 刪掉後，未追蹤的截圖 harness `station-ui/src/render-main.tsx` 仍 import 它們（它不在任何組的 owns；V 計畫只容許它的 tsc 錯）— Task 3 — 刪檔前 grep `components/(Home|Live)` 於 `station-ui/src`，只容許 `render-main.tsx` 一處；它不改，見 notes。
- `tests/station-v2-model.test.js:164-167` 斷言舊的 `PAGES` href 表：Task 3 改 `PAGES` 時同一個 commit 把它換成六個新 href — Task 3 — 跑 `node --test tests/station-v2-model.test.js` 全綠。
- `App.test.tsx` 的「每個 flow 進得去」（REACH）畫的是真的頁：`clear-stale`、`compare`（M）、`open-todo`（O）、`reply`（Q）要等那幾組落地；`the committed app.js` 那條要等 V 重建 — Task 3 — 只要求 `-t "App (hold|routes)"` 全綠，REACH 與 app.js 的紅逐條記進回報。
- 其他組還沒改的頁呼叫 `hrefOf('live')`、`hrefOf('list')`、`hrefOf('project', …)`、`hrefOf('weekly', …)`（GatePage、List、Project、Projects、Session、Sessions、Spend、Weekly）— Task 1 — `hrefOf` 的參數型別收 `PageKey | OldKey`（`OldKey` 不匯出），舊鍵寫出新網址，tsc 不紅。
- 扣住 store 是 L 的 `GateDrawer.tsx` 匯出（索引 `## 共用介面` 的 `holdGate` `useHeld` 列），`holdGate` 收的是 `heldKey(s)`（`id@gateAt`），不是裸 id — Task 3 — import `@/components/GateDrawer`，傳 `heldKey(s)`；步驟 0 先 grep `export function holdGate`，不在就停下回報。
- store 是模組層一份，`App.test.tsx` 各測試之間會留著上一條扣住的 key — Task 3 — App 掛上時 `sessions` 是空的，修剪 effect 把不再等你的 key 全放掉；新加的 hold 測試只看 `aaaaaaaa-1@` 開頭的 key。
- `Projects.tsx` 細節與 `Docs.tsx` 週報分頁要等 O、Q 組；Task 3 起 `#/projects/<name>` 與 `#/docs?tab=weekly` 交給 `Projects`、`Docs` — Task 3 — 只確認 `route.page`、`route.parts`、`route.query` 正確交出，不在 App 裡分流。

## Task 1: PageKey 八鍵與舊網址轉換

**Files:**
- Modify: `station-ui/src/lib/route.ts` — `PageKey` 換成八鍵；`parseRoute` 轉舊網址；`hrefOf` 收新鍵與舊鍵
- Test: `station-ui/src/lib/route.test.ts`

**Interfaces:**
- Consumes: none
- Produces: `PageKey = 'now' | 'session' | 'gate' | 'sessions' | 'projects' | 'spend' | 'docs' | 'settings'`；`parseRoute(hash: string): Route`，`Route = { page, parts, query }`（舊 `home`、`live` → `now`；`list` → `sessions`；`#/p/<name>…` → `projects`，`parts` 保留專案名與其後各段；`#/weekly[/<until>]` → `docs`，`parts` 為 `[]`，`query.get('tab') === 'weekly'`、`query.get('until') === <until>`）；`hrefOf(page: PageKey | OldKey, ...parts: string[]): string`（`hrefOf('now') === '#/'`，`'sessions'` → `#/sessions`，`'session', id, tab?` → `#/s/<id>[/<tab>]`，`'spend'` → `#/spend`，`'projects', pkey?` → `#/projects[/<pkey>]`，`'docs'` → `#/docs`，`'settings'` → `#/settings`；舊鍵 `hrefOf('weekly', d) === '#/docs?tab=weekly&until=' + d`）；`StationData`、`PageProps` 形狀不變（含 `openGate`）

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. 把 `station-ui/src/lib/route.test.ts` 整檔換成：

```ts
import { describe, expect, it } from 'vitest';
import { hrefOf, parseRoute } from './route';
import type { PageKey } from './route';

// 新網址：hrefOf 寫得出、parseRoute 讀得回。
const CASES: [string, PageKey, string[]][] = [
  ['#/', 'now', []],
  ['#/s/1f5af144', 'session', ['1f5af144']],
  ['#/s/1f5af144/talk', 'session', ['1f5af144', 'talk']],
  ['#/s/1f5af144/report/survey', 'session', ['1f5af144', 'report', 'survey']],
  ['#/s/1f5af144/gate', 'gate', ['1f5af144']],
  ['#/s/1f5af144/gate/x', 'session', ['1f5af144', 'gate', 'x']],
  ['#/sessions', 'sessions', []],
  ['#/spend', 'spend', []],
  ['#/spend/quota7', 'spend', ['quota7']],
  ['#/spend/quota5h', 'spend', ['quota5h']],
  ['#/projects', 'projects', []],
  ['#/projects/fankeel', 'projects', ['fankeel']],
  ['#/projects/fankeel/todo/station-101', 'projects', ['fankeel', 'todo', 'station-101']],
  ['#/docs', 'docs', []],
  ['#/docs/prose', 'docs', ['prose']],
  ['#/settings', 'settings', []],
];

// 舊網址：轉到新頁；週報是 docs 的 query：tab=weekly、until=那一期。
const OLD: [string, PageKey, string[], string | null, string | null][] = [
  ['', 'now', [], null, null],
  ['#', 'now', [], null, null],
  ['#/live', 'now', [], null, null],
  ['#/now', 'now', [], null, null],
  ['#/list', 'sessions', [], null, null],
  ['#/p/fankeel', 'projects', ['fankeel'], null, null],
  ['#/p/fankeel/todo', 'projects', ['fankeel', 'todo'], null, null],
  ['#/p/fankeel/todo/station-101', 'projects', ['fankeel', 'todo', 'station-101'], null, null],
  ['#/weekly', 'docs', [], 'weekly', null],
  ['#/weekly/2026-11-14', 'docs', [], 'weekly', '2026-11-14'],
  ['#/docs?tab=weekly', 'docs', [], 'weekly', null],
  ['#/docs?tab=weekly&until=2026-11-14', 'docs', [], 'weekly', '2026-11-14'],
];

describe('parseRoute', () => {
  it.each(CASES)('%s is %s %j', (hash, page, parts) => {
    const r = parseRoute(hash);
    expect([r.page, r.parts]).toEqual([page, parts]);
  });
  it.each(OLD)('the old %s lands on %s %j with tab %s until %s', (hash, page, parts, tab, until) => {
    const r = parseRoute(hash);
    expect([r.page, r.parts, r.query.get('tab'), r.query.get('until')]).toEqual([page, parts, tab, until]);
  });
  it('anything else is now', () => {
    for (const h of ['#/nope', '#/s', '#/s/', '#/p', '#/days', '#/home', '#home-waiting', 'garbage']) expect(parseRoute(h).page).toBe('now');
  });
  it('a tab it does not know on spend or docs is the plain page', () => {
    expect(parseRoute('#/spend/x').parts).toEqual([]);
    expect(parseRoute('#/docs/x').parts).toEqual([]);
  });
  it('a query after the path is read apart from the parts', () => {
    const r = parseRoute('#/docs?path=docs%2F03-decisions%2Fa.md&q=x');
    expect([r.page, r.parts]).toEqual(['docs', []]);
    expect(r.query.get('path')).toBe('docs/03-decisions/a.md');
    expect(r.query.get('q')).toBe('x');
    expect(parseRoute('#/p/k/todo?id=station-101').parts).toEqual(['k', 'todo']);
    expect(parseRoute('#/list?task=x').query.get('task')).toBe('x');
  });
  it('a broken escape is kept as written', () => {
    expect(parseRoute('#/s/a%zz').parts).toEqual(['a%zz']);
  });
});

describe('hrefOf', () => {
  it('is the inverse of parseRoute for every new page', () => {
    for (const [hash, page, parts] of CASES) expect(hrefOf(page, ...parts)).toBe(hash);
  });
  it('an old key still writes a link, and it is the new address', () => {
    expect(hrefOf('home')).toBe('#/');
    expect(hrefOf('live')).toBe('#/');
    expect(hrefOf('list')).toBe('#/sessions');
    expect(hrefOf('project', 'k', 'todo')).toBe('#/projects/k/todo');
    expect(hrefOf('weekly')).toBe('#/docs?tab=weekly');
    expect(hrefOf('weekly', '2026-11-14')).toBe('#/docs?tab=weekly&until=2026-11-14');
    for (const h of [hrefOf('list'), hrefOf('project', 'k'), hrefOf('weekly', '2026-11-14')]) expect(parseRoute(h).page).not.toBe('now');
    expect(parseRoute(hrefOf('weekly', '2026-11-14')).query.get('until')).toBe('2026-11-14');
  });
  it('encodes each part, so an id with / # or ? comes back whole', () => {
    const h = hrefOf('session', 'eeee/f#1?x');
    expect(h).toBe('#/s/eeee%2Ff%231%3Fx');
    expect(parseRoute(h).parts).toEqual(['eeee/f#1?x']);
    expect(parseRoute(hrefOf('gate', 'a/b')).parts).toEqual(['a/b']);
    expect(parseRoute(hrefOf('projects', 'a/b')).parts).toEqual(['a/b']);
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/lib/route.test.ts
```

Expected: the new-key cases fail (now is not a page yet; a projects hash with a name reads as projects with no parts; an old weekly hash with a date has no until in its query).

3. Write the minimal implementation. 把 `station-ui/src/lib/route.ts` 整檔換成（兩行 `import type` 照原樣）：

```ts
// station-ui/src/lib/route.ts — station v2 的 hash 路由：#/… 對到 8 個頁面鍵；舊網址（home、live、list、p、weekly）由 parseRoute 轉到新頁。
// hrefOf 是 parseRoute 的反函式；它也收舊鍵，寫出的是新網址，讓還沒改的頁照樣連得到。各頁元件的 props 也在這裡（PageProps）。
import type { Session } from '@/lib/model.js';
import type { Load } from '@/lib/poll.js';

export type PageKey = 'now' | 'session' | 'gate' | 'sessions' | 'projects' | 'spend' | 'docs' | 'settings';
type OldKey = 'home' | 'live' | 'list' | 'project' | 'weekly';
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
  if (head === 'projects' || (head === 'p' && rest[0])) return to('projects', rest);
  if (head === 'spend') return to('spend', SPEND_TABS.has(rest[0]) ? [rest[0]] : []);
  if (head === 'weekly') {
    // 舊 #/weekly/<until>：週報是文件的一個分頁，那一期放在 query.until。
    query.set('tab', 'weekly');
    if (rest[0]) query.set('until', rest[0]);
    return to('docs');
  }
  if (head === 'docs') return to('docs', rest[0] === 'prose' ? ['prose'] : []);
  if (head === 'sessions' || head === 'list') return to('sessions');
  if (head === 'settings') return to('settings');
  return to('now');
}

const join = (parts: string[]) => parts.map(encodeURIComponent).join('/');

export function hrefOf(page: PageKey | OldKey, ...parts: string[]): string {
  if (page === 'now' || page === 'home' || page === 'live') return '#/';
  if (page === 'session') return '#/s/' + join(parts);
  if (page === 'gate') return '#/s/' + join(parts.slice(0, 1)) + '/gate';
  if (page === 'list') return '#/sessions';
  if (page === 'project') return '#/' + join(['projects', ...parts]);
  if (page === 'weekly') return '#/docs?tab=weekly' + (parts[0] ? '&until=' + encodeURIComponent(parts[0]) : '');
  return '#/' + join([page, ...parts]);
}
```

4. Run it and watch it pass:

```
cd station-ui && npx vitest run src/lib/route.test.ts
```

5. Commit: `git add station-ui/src/lib/route.ts station-ui/src/lib/route.test.ts && git commit -m "feat: station PageKey is the eight new pages, old hashes land on them"`.

## Task 2: Dash.tsx — 要你做的事、KPI 磚、工具卡、走勢線、手機分頁列

**Files:**
- Modify: `station-ui/src/components/Dash.tsx` — 新檔：`AskBanner`、`KpiTile`、`ToolCard`、`Sparkline`、`SegTabs`
- Modify: `station-ui/src/index.css` — `@layer components` 加 `sd-ask`、`sd-kpis`、`sd-kt`、`sd-cards`、`sd-card`、`sd-spark`、`sd-seg` 一組 class
- Read: `.fankeel/build/2026-11-18-station-rework/mockup.html` — `.kt`、`.card`、`.card-h`、`.spark` 的數值照抄
- Read: `.fankeel/build/2026-11-18-station-rework/mockup-session.html` — `.ask` 的版型（加框是 Review fixes 第一條）
- Test: `station-ui/src/components/Dash.test.tsx`

**Interfaces:**
- Consumes: none
- Produces: `export function AskBanner(p: { items: { text: string; href?: string; action?: string }[]; empty?: string }): JSX.Element`（自帶 `data-block="ask"`，有框、帶 icon；空時印 `empty ?? '沒有要你處理的'`）；`export function KpiTile(p: { label: string; value: string; sub?: string; tone?: 'ok' | 'warn' | 'bad'; emphasis?: boolean; spark?: number[] }): JSX.Element`（`role="group"`、`aria-label={label}`，不收 children）；`export function ToolCard(p: { title: string; count?: number; more?: string; block: string; children: ReactNode; scroll?: boolean }): JSX.Element`（`more` 是「看全部›」連結的 href，字樣固定；`block` → `data-block`；`scroll` → `data-scroll="1"` 卡內捲）；`export function Sparkline(p: { points: number[] }): JSX.Element`；`export function SegTabs(p: { tabs: { key: string; label: string; count?: number }[]; active: string; onPick(key: string): void; block: string }): JSX.Element`（`role="tablist"`、`data-block={block}`，每項一個 `role="tab"` 按鈕，`aria-selected` 標 `active`、`data-key` 是 key，按下呼叫 `onPick(key)`；只在 `max-width: 640px` 顯示）；CSS class `sd-kpis`（一列四磚，窄時兩欄）與 `sd-cards`（兩欄等大卡，窄時一欄）給各頁排版用

**Flows:** F1, F3, F5, F6, F7, F9

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. 新檔 `station-ui/src/components/Dash.test.tsx`：

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import { AskBanner, KpiTile, SegTabs, Sparkline, ToolCard } from './Dash';

describe('AskBanner', () => {
  it('with items it says 要你做的事 beside a warning icon and lists each item, a link where it has an href', () => {
    const { container } = render(<AskBanner items={[{ text: '2 個關卡等你', href: '#/', action: 'open-gates' }, { text: '4 個停了沒收' }]} />);
    const box = container.querySelector('[data-block="ask"]') as HTMLElement;
    expect(box.textContent).toContain('要你做的事');
    expect(box.querySelector('svg[aria-hidden="true"]')).not.toBeNull();
    const link = screen.getByRole('link', { name: '2 個關卡等你' });
    expect(link.getAttribute('href')).toBe('#/');
    expect(link.getAttribute('data-action')).toBe('open-gates');
    expect(box.textContent).toContain('4 個停了沒收');
    expect(box.hasAttribute('data-none')).toBe(false);
  });
  it('with no items it says 沒有要你處理的, or the page own words', () => {
    const { container, rerender } = render(<AskBanner items={[]} />);
    const box = () => container.querySelector('[data-block="ask"]') as HTMLElement;
    expect(box().textContent).toBe('沒有要你處理的');
    expect(box().getAttribute('data-none')).toBe('1');
    rerender(<AskBanner items={[]} empty="沒有在等你的" />);
    expect(box().textContent).toBe('沒有在等你的');
  });
});

describe('KpiTile', () => {
  it('a group named by its label: value, sub and a sparkline, tone and emphasis as data attributes', () => {
    const { container } = render(<KpiTile label="5h 額度" value="剩 62%" sub="約 17:40 用完" tone="warn" emphasis spark={[1, 3, 2]} />);
    const tile = screen.getByRole('group', { name: '5h 額度' });
    expect(tile).toBe(container.querySelector('.sd-kt'));
    expect(tile.querySelector('.sd-kt-n')!.textContent).toBe('剩 62%');
    expect(tile.querySelector('.sd-kt-m')!.textContent).toBe('約 17:40 用完');
    expect(tile.getAttribute('data-tone')).toBe('warn');
    expect(tile.getAttribute('data-emphasis')).toBe('1');
    expect(tile.querySelector('svg.sd-spark path')).not.toBeNull();
  });
  it('with no sub and no spark it draws neither', () => {
    const { container } = render(<KpiTile label="今日落地" value="3" />);
    expect(container.querySelector('.sd-kt-m')).toBeNull();
    expect(container.querySelector('.sd-spark')).toBeNull();
    expect(container.querySelector('.sd-kt')!.hasAttribute('data-tone')).toBe(false);
  });
});

describe('ToolCard', () => {
  it('one title row: title, count and 看全部 at the more href, named for a screen reader', () => {
    const { container } = render(<ToolCard title="卡在你身上" count={3} more="#/sessions" block="now-card-blocked"><p>row</p></ToolCard>);
    const card = container.querySelector('[data-block="now-card-blocked"]') as HTMLElement;
    expect(card.querySelector('h2')!.textContent).toBe('卡在你身上');
    expect(card.querySelector('.sd-card-n')!.textContent).toBe('3');
    const more = screen.getByRole('link', { name: '看全部：卡在你身上' });
    expect(more.getAttribute('href')).toBe('#/sessions');
    expect(card.querySelector('.sd-card-b')!.textContent).toBe('row');
    expect(card.querySelector('.sd-card-b')!.hasAttribute('data-scroll')).toBe(false);
  });
  it('scroll lets the body scroll inside the card; no count and no more draw nothing', () => {
    const { container } = render(<ToolCard title="任務進度" block="now-card-progress" scroll>x</ToolCard>);
    expect(container.querySelector('.sd-card-b')!.getAttribute('data-scroll')).toBe('1');
    expect(container.querySelector('.sd-card-n')).toBeNull();
    expect(container.querySelector('a')).toBeNull();
  });
});

describe('Sparkline', () => {
  const d = (points: number[]) => render(<Sparkline points={points} />).container.querySelector('path')?.getAttribute('d') ?? null;
  it('runs left to right over 100 units, the highest point at the top', () => {
    expect(d([0, 10])).toBe('M0.0 30.0L100.0 2.0');
  });
  it('a flat series is a flat line and one point draws no path', () => {
    expect(d([5, 5, 5])).toBe('M0.0 30.0L50.0 30.0L100.0 30.0');
    expect(d([5])).toBeNull();
  });
});

describe('SegTabs', () => {
  const TABS = [{ key: 'blocked', label: '卡在你身上', count: 3 }, { key: 'progress', label: '任務進度' }];
  it('a tab list under the block name: one tab per card, the active one selected, a count where it has one', () => {
    const { container } = render(<SegTabs tabs={TABS} active="progress" onPick={() => {}} block="now-tabs" />);
    const bar = container.querySelector('[data-block="now-tabs"]') as HTMLElement;
    expect(bar.getAttribute('role')).toBe('tablist');
    expect(bar.classList.contains('sd-seg')).toBe(true);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['卡在你身上3', '任務進度']);
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['false', 'true']);
    expect(tabs.map((t) => t.getAttribute('data-key'))).toEqual(['blocked', 'progress']);
  });
  it('picking a tab hands its key to onPick', () => {
    const onPick = vi.fn();
    render(<SegTabs tabs={TABS} active="progress" onPick={onPick} block="now-tabs" />);
    fireEvent.click(screen.getByRole('tab', { name: /卡在你身上/ }));
    expect(onPick).toHaveBeenCalledWith('blocked');
  });
});

describe('index.css dashboard classes', () => {
  const CSS = readFileSync(fileURLToPath(new URL('../index.css', import.meta.url)), 'utf8');
  it('the ask banner has a border and every dashboard class is defined', () => {
    expect(CSS).toMatch(/\.sd-ask \{[^}]*border: 1px solid var\(--border\)/);
    for (const c of ['.sd-ask-s', '.sd-kpis', '.sd-cards', '.sd-kt', '.sd-kt-n', '.sd-card-h', '.sd-card-more', '.sd-card-b[data-scroll="1"]', '.sd-spark', '.sd-seg', '.sd-seg-t', '.sd-seg-n']) expect(CSS, c).toContain(c + ' {');
  });
  it('the segment tabs show only on a phone', () => {
    expect(CSS).toMatch(/\.sd-seg \{ display: none; \}/);
    expect(CSS).toMatch(/@media \(max-width: 640px\) \{ \.sd-seg \{ display: flex/);
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/Dash.test.tsx
```

Expected: `Failed to resolve import "./Dash"`.

3. Write the minimal implementation. 新檔 `station-ui/src/components/Dash.tsx`：

```tsx
// station-ui/src/components/Dash.tsx — dashboard 一套元件（design §1）：每頁開頭的「要你做的事」、上方等寬 KPI 磚、下方等大工具卡、磚裡的走勢線。
// 顏色只標狀態（tone），旁邊一定有字；class 在 index.css 的 sd-ask、sd-kt、sd-card、sd-spark，各頁不另畫一套。
import type { ReactNode } from 'react';
import { ChevronRight, CircleAlert, CircleCheck } from 'lucide-react';

export function AskBanner({ items, empty }: { items: { text: string; href?: string; action?: string }[]; empty?: string }) {
  if (items.length === 0) {
    return (
      <div data-block="ask" data-none="1" className="sd-ask">
        <span className="sd-ask-s"><CircleCheck aria-hidden="true" /></span>
        <p className="sd-ask-t"><b className="sd-ask-l">{empty ?? '沒有要你處理的'}</b></p>
      </div>
    );
  }
  return (
    <div data-block="ask" className="sd-ask">
      <span className="sd-ask-s"><CircleAlert aria-hidden="true" /></span>
      <b className="sd-ask-l">要你做的事</b>
      <ul className="sd-ask-t">
        {items.map((it, i) => (
          <li key={i} dir="auto">
            {it.href ? <a href={it.href} data-action={it.action}>{it.text}</a> : <span data-action={it.action}>{it.text}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Sparkline({ points }: { points: number[] }) {
  const W = 100;
  const H = 32;
  const max = Math.max(...points);
  const min = Math.min(...points);
  const span = max - min || 1;
  const d = points
    .map((v, i) => (i ? 'L' : 'M') + ((i * W) / (points.length - 1)).toFixed(1) + ' ' + (H - 2 - ((v - min) / span) * (H - 4)).toFixed(1))
    .join('');
  return (
    <svg className="sd-spark" viewBox={'0 0 ' + W + ' ' + H} preserveAspectRatio="none" aria-hidden="true">
      {points.length > 1 && <path d={d} fill="none" stroke="currentColor" strokeWidth={1.5} vectorEffect="non-scaling-stroke" />}
    </svg>
  );
}

export function KpiTile({ label, value, sub, tone, emphasis, spark }: { label: string; value: string; sub?: string; tone?: 'ok' | 'warn' | 'bad'; emphasis?: boolean; spark?: number[] }) {
  return (
    <div role="group" aria-label={label} className="sd-kt" data-tone={tone} data-emphasis={emphasis ? '1' : undefined}>
      <p className="sd-kt-l">{label}</p>
      <p className="sd-kt-n" title={value}>{value}</p>
      {sub && <p className="sd-kt-m">{sub}</p>}
      {spark && spark.length > 0 && <Sparkline points={spark} />}
    </div>
  );
}

export function ToolCard({ title, count, more, block, children, scroll }: { title: string; count?: number; more?: string; block: string; children: ReactNode; scroll?: boolean }) {
  return (
    <section data-block={block} className="sd-card" aria-label={title}>
      <div className="sd-card-h">
        <h2>{title}</h2>
        {count !== undefined && <span className="sd-card-n">{count}</span>}
        {more && (
          <a className="sd-card-more" href={more}>
            看全部<span className="sr-only">：{title}</span>
            <ChevronRight aria-hidden="true" />
          </a>
        )}
      </div>
      <div className="sd-card-b" data-scroll={scroll ? '1' : undefined}>{children}</div>
    </section>
  );
}

// 手機分頁列：640px 以下一次只顯示一張卡，頁自己用 active 決定畫哪張；桌機不畫（卡片並排）。
export function SegTabs({ tabs, active, onPick, block }: { tabs: { key: string; label: string; count?: number }[]; active: string; onPick(key: string): void; block: string }) {
  return (
    <div role="tablist" data-block={block} className="sd-seg">
      {tabs.map((t) => (
        <button key={t.key} type="button" role="tab" data-key={t.key} aria-selected={t.key === active} className="sd-seg-t" onClick={() => onPick(t.key)}>
          {t.label}
          {t.count !== undefined && <span className="sd-seg-n">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}
```

   In `station-ui/src/index.css`, inside `@layer components`, after the `.sd-step[data-at="cur"] .sd-step-mark` line and before the closing `}`, add:

```css
  /* dashboard 一套元件（components/Dash.tsx，mockup.html .kt/.card/.spark）：字級只有四種——KPI 數字 32、卡標題 16、列文字 14、說明 12。 */
  /* 要你做的事：每頁同一個有框、帶 icon 的長相（design Review fixes 第一條）；篩選與按鈕放旁邊，不取代它。 */
  .sd-ask { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; min-block-size: 48px; padding: 4px 8px 4px 16px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: color-mix(in oklch, var(--muted) 60%, transparent); font-size: 14px; line-height: 1.7; }
  .sd-ask-s { display: inline-flex; flex-shrink: 0; color: var(--sd-warn); }
  .sd-ask-s svg { inline-size: 16px; block-size: 16px; }
  .sd-ask[data-none="1"] .sd-ask-s { color: var(--sd-ok); }
  .sd-ask-l { font-weight: 600; }
  .sd-ask-t { display: flex; flex: 1; flex-wrap: wrap; align-items: center; gap: 0 16px; min-inline-size: 0; margin: 0; padding: 0; list-style: none; }
  .sd-ask-t a { display: inline-flex; align-items: center; min-block-size: 44px; text-decoration: underline; text-underline-offset: 3px; }
  .sd-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 24px; margin: 0; padding: 0; list-style: none; }
  .sd-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 24px; min-inline-size: 0; }
  @media (width < 64rem) { .sd-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; } }
  @media (width < 48rem) { .sd-cards { grid-template-columns: minmax(0, 1fr); gap: 16px; } }
  .sd-kt { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; padding: 16px; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--card); color: var(--card-foreground); }
  .sd-kt-l { margin: 0; font-size: 14px; font-weight: 500; line-height: 1.4; }
  .sd-kt-n { margin: 0; font-size: 32px; font-weight: 600; line-height: 1.2; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sd-kt-m { margin: 0; font-size: 12px; line-height: 1.7; color: var(--muted-foreground); }
  .sd-kt[data-emphasis="1"] { border-color: var(--foreground); }
  .sd-kt[data-tone="ok"] .sd-kt-n { color: var(--sd-ok); }
  .sd-kt[data-tone="warn"] .sd-kt-n { color: var(--sd-warn); }
  .sd-kt[data-tone="bad"] .sd-kt-n { color: var(--destructive); }
  .sd-spark { display: block; inline-size: 100%; block-size: 32px; color: var(--muted-foreground); overflow: visible; }
  .sd-card { display: flex; flex-direction: column; min-inline-size: 0; min-block-size: 0; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--card); color: var(--card-foreground); }
  .sd-card-h { display: flex; align-items: center; gap: 8px; min-block-size: 48px; padding-inline: 16px 8px; border-block-end: 1px solid var(--border); }
  .sd-card-h h2 { margin: 0; font-size: 16px; font-weight: 600; line-height: 1.4; }
  .sd-card-n { font-size: 14px; line-height: 1.4; color: var(--muted-foreground); font-variant-numeric: tabular-nums; }
  .sd-card-more { display: inline-flex; flex-shrink: 0; align-items: center; gap: 4px; min-block-size: 44px; min-inline-size: 44px; margin-inline-start: auto; padding-inline: 8px; border-radius: var(--radius-md); font-size: 14px; color: var(--muted-foreground); transition: background-color 150ms; }
  .sd-card-more:hover { background: var(--accent); color: var(--foreground); }
  .sd-card-more svg { inline-size: 16px; block-size: 16px; }
  .sd-card-b { min-block-size: 0; padding: 8px 16px; font-size: 14px; }
  .sd-card-b[data-scroll="1"] { position: relative; flex: 1; overflow-y: auto; }
  /* 手機分頁列（SegTabs）：桌機不畫；640px 以下一列分頁切換卡片，不把卡片疊成長條（design §1）。 */
  .sd-seg { display: none; }
  @media (max-width: 640px) { .sd-seg { display: flex; gap: 8px; overflow-x: auto; padding-block-end: 8px; } }
  .sd-seg-t { display: inline-flex; flex-shrink: 0; align-items: center; gap: 4px; min-block-size: 44px; min-inline-size: 44px; padding-inline: 12px; border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--card); font-size: 14px; }
  .sd-seg-t[aria-selected="true"] { border-color: var(--foreground); font-weight: 600; }
  .sd-seg-n { font-size: 12px; color: var(--muted-foreground); font-variant-numeric: tabular-nums; }
```

4. Run it and watch it pass, then the index.css guard beside it:

```
cd station-ui && npx vitest run src/components/Dash.test.tsx src/components/Shell.test.tsx
```

5. Commit: `git add station-ui/src/components/Dash.tsx station-ui/src/components/Dash.test.tsx station-ui/src/index.css && git commit -m "feat: station dashboard parts - ask banner, KPI tile, tool card, sparkline, segment tabs"`.

## Task 3: 殼換蜂巢 LOGO、五項側欄，App 指到八個頁，⌘K 頁表換新，刪舊首頁與進行中頁

**Files:**
- Modify: `station-ui/src/components/Shell.tsx` — LOGO 換六段蜂巢 SVG＋「測站」；側欄與手機分頁列五項；拿掉側欄的「開著的 session」與 `running`、`onOpenGate` 兩個 prop
- Modify: `station-ui/src/App.tsx` — `ROUTED` 換八鍵，`now` → `Now`；拿掉 `Home`、`Live`、`List`、`Project`、`Weekly` 的匯入；不再傳 `running`、`onOpenGate` 給 Shell
- Modify: `station-ui/src/lib/model.js` — 只改 `PAGES`：五項新頁＋設定
- Delete: `station-ui/src/components/Home.tsx` — 舊首頁，「現在」是 L 的 `Now`
- Delete: `station-ui/src/components/Home.test.tsx`
- Delete: `station-ui/src/components/Live.tsx` — 舊進行中頁，併進「現在」
- Delete: `station-ui/src/components/Live.test.tsx`
- Delete: `station-ui/src/components/Live.css`
- Read: `station-ui/src/render-main.tsx` — 未追蹤的截圖 harness，仍 import `Home`、`Live`；不改
- Read: `station-ui/src/lib/route.ts` — Task 1 的 `PageKey`、`hrefOf`、`parseRoute`
- Read: `station-ui/src/components/Now.tsx` — L 組的 `export default function Now(p: PageProps)`
- Read: `station-ui/src/lib/palette.js` — `paletteGroups` 用 `PAGES` 的 `key`、`label`、`href`
- Read: `.fankeel/build/2026-11-18-station-rework/mockup.html` — `shell-brand`、`shell-nav` 兩塊
- Test: `station-ui/src/components/Shell.test.tsx`
- Test: `station-ui/src/App.test.tsx`
- Test: `tests/station-v2-model.test.js` — 第 164–167 行的 `PAGES` href 表換成新六項

**Interfaces:**
- Consumes: `PageKey`、`hrefOf(page: PageKey | OldKey, ...parts: string[]): string`、`parseRoute(hash: string): Route`（Task 1）；`export default function Now(p: PageProps): JSX.Element`（L 組 `station-ui/src/components/Now.tsx`）；`holdGate(key: string): void`、`releaseGate(key: string): void`、`useHeld(): ReadonlySet<string>`、`heldKey(s: { id: string; gateAt?: unknown }): string`（L 組的 GateDrawer.tsx 匯出；索引 `## 共用介面` 的 `holdGate` `useHeld` 列）
- Produces: `Shell` props 變成 `{ waiting: WaitingCard[]; load: Load; theme: 'dark' | 'light'; host: string; onTheme(): void; onPalette(): void; current?: PageKey; footer?: Footer; children: ReactNode }`；`data-block="shell-brand"` 的品牌連結；`PAGES` 的鍵 `['now', 'sessions', 'projects', 'spend', 'docs', 'settings']`，其他 `model.js` 匯出不變

**Flows:** F1, F2, F3, F4, F5, F6, F7, F8, F9, F10

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

0. 這個任務排在 L、M、O 之後（索引 build order）：`App.tsx` 要 import L 的 `Now` 與扣住 store，`List`、`Project` 的 export 由 M、O 拿掉，`App.tsx` 拿掉這兩個匯入後才編得過。開工先跑：

```
cd station-ui && ls src/components/Now.tsx && grep -n "export function holdGate" src/components/GateDrawer.tsx
cd station-ui && grep -nE "export function (List|Project)\b" src/components/List.tsx src/components/Project.tsx; echo checked
```

   第一行任一不在，或第二行印出任何 `export function` 行，就停下，回報「Task 3 等 L／M／O」，不做下面各步。

1. Write the failing tests.

   (a) In `station-ui/src/components/Shell.test.tsx`, `draw` 與第一個 `it` 不再傳 `running`、`onOpenGate`。把第 15–21 行（`const RUN …` 到 `draw` 結尾）換成：

```tsx
function draw(over: Partial<Parameters<typeof Shell>[0]> = {}) {
  const props = { waiting: WAIT, load: OK, theme: 'dark' as const, host: '127.0.0.1:28888', onTheme: vi.fn(), onPalette: vi.fn(), ...over };
  render(<Shell {...props}><h1>現在</h1></Shell>);
  return props;
}
```

   (b) 第 25 行的 `render(<Shell … onOpenGate={() => {}}>x</Shell>)` 換成：

   File: `station-ui/src/components/Shell.test.tsx`

```tsx
    const { container } = render(<Shell waiting={WAIT} load={OK} theme="dark" host="h" onTheme={() => {}} onPalette={() => {}}>x</Shell>);
```

   (c) 第 40–46 行的 `it('the bell names how many gates wait, …')` 整段換成：

   File: `station-ui/src/components/Shell.test.tsx`

```tsx
  it('the bell names how many gates wait and goes to 現在', () => {
    draw();
    const bell = screen.getByRole('link', { name: '等你：2 個關卡' });
    expect(bell.getAttribute('href')).toBe('#/');
  });
  it('the brand is the six-segment hexagon ring and 測站, not the lucide hexagon', () => {
    draw();
    const brand = document.querySelector('[data-block="shell-brand"]') as HTMLElement;
    expect(brand.getAttribute('href')).toBe('#/');
    expect(brand.querySelectorAll('svg[data-glyph="hex6"] path[data-seg]')).toHaveLength(6);
    expect(brand.querySelectorAll('svg[data-glyph="hex6"] path')).toHaveLength(8);
    expect(brand.textContent).toContain('測站');
    expect(document.querySelector('.lucide-hexagon')).toBeNull();
  });
```

   (d) `Shell layout` 裡 `every side nav row …` 的 `expect(rows.length).toBeGreaterThan(10);` 換成：

   File: `station-ui/src/components/Shell.test.tsx`

```tsx
    expect(rows.length).toBe(5);
```

   (e) `describe('Shell nav', …)` 整段（第 167–221 行）換成：

   File: `station-ui/src/components/Shell.test.tsx`

```tsx
describe('Shell nav', () => {
  const side = () => document.querySelector('[data-block="side-nav"]') as HTMLElement;
  const KEYS: PageKey[] = ['now', 'session', 'gate', 'sessions', 'projects', 'spend', 'docs', 'settings'];
  it('the side nav is five rows: 現在, Sessions, 專案, 花費, 文件 — 週報 lives in 文件, 設定 in the header', () => {
    draw({ waiting: [] });
    expect([...side().querySelectorAll('nav a')].map((a) => a.textContent)).toEqual(['現在', 'Sessions', '專案', '花費', '文件']);
    expect([...side().querySelectorAll('nav a')].map((a) => a.getAttribute('href'))).toEqual(['#/', '#/sessions', '#/projects', '#/spend', '#/docs']);
    expect(side().querySelector('details')).toBeNull();
  });
  it('the phone tab bar is the same five pages, 現在 carrying 等你 N', () => {
    draw();
    const tabs = screen.getByRole('navigation', { name: '分頁' });
    expect([...tabs.querySelectorAll('a')].map((a) => a.textContent)).toEqual(['等你 2', 'Sessions', '專案', '花費', '文件']);
    expect(tabs.querySelector('ul')!.classList.contains('grid-cols-5')).toBe(true);
  });
  it('every link in the shell is a #/ hash that parseRoute reads to one of the eight pages', () => {
    draw();
    const hrefs = [...document.querySelectorAll('a')].map((a) => a.getAttribute('href') ?? '');
    expect(hrefs.length).toBeGreaterThan(8);
    for (const h of hrefs) {
      expect(h.startsWith('#/')).toBe(true);
      expect(KEYS).toContain(parseRoute(h).page);
    }
  });
  it('the 現在 row counts the waiting gates', () => {
    draw();
    expect(within(side()).getByRole('link', { name: /^現在/ }).textContent).toBe('現在2 等你');
  });
  it('current marks its own row in the side nav and in the tab bar', () => {
    draw({ current: 'projects' });
    expect([...side().querySelectorAll('[aria-current="page"]')].map((a) => a.textContent)).toEqual(['專案']);
    const tabs = screen.getByRole('navigation', { name: '分頁' });
    expect([...tabs.querySelectorAll('[aria-current="page"]')].map((a) => a.textContent)).toEqual(['專案']);
  });
  it('a session or gate page holds the Sessions section, marking no row', () => {
    for (const current of ['session', 'gate'] as const) {
      draw({ current });
      expect(within(side()).getByRole('link', { name: 'Sessions' }).getAttribute('data-in-section')).toBe('1');
      expect(side().querySelectorAll('[aria-current="page"]')).toHaveLength(0);
      cleanup();
    }
  });
  it('settings sits in the header and is marked when current', () => {
    draw({ current: 'settings' });
    const header = document.querySelector('[data-block="shell-header"]') as HTMLElement;
    expect(within(header).getByRole('link', { name: '設定' }).getAttribute('aria-current')).toBe('page');
  });
  it('with no current nothing is marked, and the theme button names its action in words', () => {
    draw();
    expect(document.querySelectorAll('[aria-current="page"]')).toHaveLength(0);
    expect(screen.getByRole('button', { name: '外觀：切到淺色' }).textContent).toBe('切到淺色');
  });
});
```

   (f) `describe('PAGES', …)` 整段（第 257–262 行）換成：

   File: `station-ui/src/components/Shell.test.tsx`

```tsx
describe('PAGES', () => {
  it('the palette pages are the five nav pages and 設定, each href the hash hrefOf writes for its key', () => {
    expect(PAGES.map((p) => p.key)).toEqual(['now', 'sessions', 'projects', 'spend', 'docs', 'settings']);
    expect(PAGES.map((p) => p.label)).toEqual(['現在', 'Sessions', '專案', '花費', '文件', '設定']);
    for (const p of PAGES) expect(p.href).toBe(hrefOf(p.key as PageKey));
  });
});
```

   (g) In `station-ui/src/App.test.tsx`, the page mocks (第 25–38 行) 換成——`Home`、`Live`、`List`、`Project`、`Weekly` 不再被 App 匯入；`Now` 是 default export：

   File: `station-ui/src/App.test.tsx`

```tsx
vi.mock('@/components/Shell', (orig) => h.wrap('Shell', 'shell', orig, true));
vi.mock('@/components/Palette', (orig) => h.wrap('Palette', 'palette', orig, true));
vi.mock('@/components/Now', (orig) => h.wrap('default', 'now', orig));
vi.mock('@/components/Session', (orig) => h.wrap('Session', 'session', orig));
vi.mock('@/components/GatePage', (orig) => h.wrap('GatePage', 'gate', orig));
vi.mock('@/components/Sessions', (orig) => h.wrap('Sessions', 'sessions', orig));
vi.mock('@/components/Spend', (orig) => h.wrap('Spend', 'spend', orig));
vi.mock('@/components/Projects', (orig) => h.wrap('Projects', 'projects', orig));
vi.mock('@/components/Docs', (orig) => h.wrap('Docs', 'docs', orig));
vi.mock('@/components/Settings', (orig) => h.wrap('Settings', 'settings', orig));
vi.mock('@/components/Mobile', (orig) => h.wrap('Mobile', 'mobile', orig));
```

   (h) `App hold, undo and refusal` 的 helper（第 72–84 行，`const pass` 到 `ready` 結尾）換成——等你的卡片不再是首頁的 `home-waiting`，改讀 App 交給 Shell 的 `waiting`；抽屜由「現在」頁拿到的 `openGate` 打開：

   File: `station-ui/src/App.test.tsx`

```tsx
  const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  type Card = { task: string | null; question: string | null };
  const cards = () => ((h.props.get('shell')?.waiting ?? []) as Card[]).map((c) => c.task + '：' + c.question).join('\n');
  const drawer = () => document.querySelector('[data-block="gate-drawer"]')?.textContent ?? null;
  const ID: Record<string, string> = { 任務甲: 'aaaaaaaa-1', 任務乙: 'bbbbbbbb-2' };
  const open = (task: string) => act(() => (h.props.get('now') as unknown as { openGate(id: string): void }).openGate(ID[task]));
  const send = () => fireEvent.click(document.querySelector('[data-block="gate-drawer"] [data-action="send"]')!);
  async function ready() {
    h.props.clear();
    render(<App />);
    await pass(0);
    expect(cards()).toContain('任務甲');
  }
```

   (i) 第 191–251 行（`const ROUTES` 到 `Home head counts …` 那條測試結尾）換成：

   File: `station-ui/src/App.test.tsx`

```tsx
  const ROUTES: [string, PageKey][] = [
    ['', 'now'],
    ['#/', 'now'],
    ['#/live', 'now'],
    ['#/nope', 'now'],
    ['#/s/aaaaaaaa-1', 'session'],
    ['#/s/aaaaaaaa-1/talk', 'session'],
    ['#/s/aaaaaaaa-1/gate', 'gate'],
    ['#/sessions', 'sessions'],
    ['#/list', 'sessions'],
    ['#/spend', 'spend'],
    ['#/spend/quota7', 'spend'],
    ['#/projects', 'projects'],
    ['#/projects/fankeel', 'projects'],
    ['#/p/fankeel/todo/station-101', 'projects'],
    ['#/docs', 'docs'],
    ['#/docs/prose', 'docs'],
    ['#/docs?path=docs%2Fa.md', 'docs'],
    ['#/docs?tab=weekly&until=2026-11-14', 'docs'],
    ['#/weekly/2026-11-14', 'docs'],
    ['#/settings', 'settings'],
  ];
  const KEYS = ['now', 'session', 'gate', 'sessions', 'spend', 'projects', 'docs', 'settings', 'mobile'];

  it.each(ROUTES)('%j draws %s with PageProps, the Shell current on it and no old Home', async (hash, key) => {
    await at('/' + hash);
    const p = page(key);
    expect(p).toBeDefined();
    expect(p!.route.page).toBe(key);
    expect(p!.route.parts).toEqual(parseRoute(hash).parts);
    expect(p!.route.query.toString()).toBe(parseRoute(hash).query.toString());
    expect(p!.data?.sessions).toHaveLength(2);
    expect(typeof p!.now).toBe('number');
    for (const f of ['go', 'reload', 'openGate'] as const) expect(typeof p![f]).toBe('function');
    expect(h.props.get('shell')?.current).toBe(key);
    expect(document.querySelector('[data-v2-ready="1"]')).not.toBeNull();
    expect(document.querySelector('[data-block="home"]')).toBeNull();
    for (const other of KEYS.filter((k) => k !== key)) expect(h.props.has(other)).toBe(false);
  });

  it('the old #/weekly/<until> hands Docs the weekly tab and that issue in the query', async () => {
    await at('/#/weekly/2026-11-14');
    const q = page('docs')!.route.query;
    expect([q.get('tab'), q.get('until')]).toEqual(['weekly', '2026-11-14']);
  });
```

   (j) 第 253–278 行（`a hashchange moves …` 到 `reload from a page …` 結尾）換成：

   File: `station-ui/src/App.test.tsx`

```tsx
  it('a hashchange moves to the next page, and go() is what a page uses to get there', async () => {
    await at('/' + hrefOf('now'));
    expect(page('now')).toBeDefined();
    hop('#/sessions');
    await pass(0);
    expect(page('sessions')).toBeDefined();
    act(() => page('sessions')!.go('#/spend'));
    window.dispatchEvent(new HashChangeEvent('hashchange'));
    await pass(0);
    expect(location.hash).toBe('#/spend');
    expect(page('spend')?.route.page).toBe('spend');
  });

  it('openGate from a page opens the gate drawer on that session', async () => {
    await at('/#/');
    act(() => page('now')!.openGate('aaaaaaaa-1'));
    await pass(0);
    expect(document.querySelector('[data-block="gate-drawer"]')!.textContent).toContain('甲要進 design 嗎？');
  });

  it('reload from a page reads station-data.js again at once', async () => {
    await at('/#/');
    const before = reads;
    act(() => page('now')!.reload());
    await pass(0);
    expect(reads).toBe(before + 1);
  });
```

   (k) 第 300 行 Mobile 那條的 `for (const k of ['shell', 'palette', 'live'])` 換成：

   File: `station-ui/src/App.test.tsx`

```tsx
    for (const k of ['shell', 'palette', 'now']) expect(h.props.has(k)).toBe(false);
```

   (l) 第 362–374 行（`// page: …` 註解與 `const REACH` 整個陣列）換成——flow 編號照 design F1–F10：

   File: `station-ui/src/App.test.tsx`

```tsx
// page: the h.props key that must be the one drawing it.
type Reach = { flow: string; url: string; page: string; action: string; before?: () => Promise<void> };
const REACH: Reach[] = [
  { flow: 'F1', url: '/' + hrefOf('now'), page: 'now', action: 'answer' },
  { flow: 'F2', url: '/' + hrefOf('session', 'aaaaaaaa-1'), page: 'session', action: 'answer' },
  { flow: 'F3', url: '/' + hrefOf('sessions'), page: 'sessions', action: 'clear-stale' },
  { flow: 'F4', url: '/' + hrefOf('sessions'), page: 'sessions', action: 'compare' },
  { flow: 'F5', url: '/' + hrefOf('projects'), page: 'projects', action: 'open-todo' },
  // H2：結果清單要先搜尋才有 open-doc。
  { flow: 'F7', url: '/' + hrefOf('docs'), page: 'docs', action: 'open-doc', before: async () => { fireEvent.change(await screen.findByRole('searchbox'), { target: { value: 'Band' } }); } },
  { flow: 'F8', url: '/' + hrefOf('docs') + '?tab=weekly', page: 'docs', action: 'reply' },
  { flow: 'F9', url: '/' + hrefOf('settings'), page: 'settings', action: 'pair' },
  { flow: 'F10', url: '/m', page: 'mobile', action: 'open-gate' },
];
```

   (m) `App.test.tsx` 第 5 行 `import App from './App';` 底下加一行：

   File: `station-ui/src/App.test.tsx`

```tsx
import { useHeld } from '@/components/GateDrawer';
```

   (n) `App hold, undo and refusal` 最後一條（`a new gate on the same session …`）結尾之後、describe 收尾的 `});` 之前加：

   File: `station-ui/src/App.test.tsx`

```tsx
  it('a gate sent from the drawer is held in the GateDrawer store that 現在 reads, and undo lets it go', async () => {
    let seen: ReadonlySet<string> = new Set();
    function Probe() {
      seen = useHeld();
      return null;
    }
    render(<Probe />);
    await ready();
    open('任務甲');
    send();
    await pass(1000);
    expect([...seen].filter((k) => k.startsWith('aaaaaaaa-1@'))).toHaveLength(1);
    fireEvent.click(document.querySelector('[data-block="toast"] [data-action="undo"]')!);
    await pass(0);
    expect([...seen].some((k) => k.startsWith('aaaaaaaa-1@'))).toBe(false);
  });
```

   (o) `tests/station-v2-model.test.js` 第 164–167 行（`PAGES sends every page …` 整條）換成：

   File: `tests/station-v2-model.test.js`

```js
test('PAGES sends every page to a #/ hash inside v2: the five nav pages and 設定', async () => {
    const M = await load();
    assert.deepEqual(M.PAGES.map((p) => p.href), ['#/', '#/sessions', '#/projects', '#/spend', '#/docs', '#/settings']);
});
```

2. Run them and watch them fail:

```
cd station-ui && npx vitest run src/components/Shell.test.tsx src/App.test.tsx
node --test tests/station-v2-model.test.js
```

Expected: Shell — the brand, five-row nav, tab bar, `KEYS` and `PAGES` cases fail; App — the Now module is mocked but App does not import it, so every `now` row and the hold tests fail, the store test among them; model — `PAGES sends every page …` fails on the old hrefs.

3. Write the minimal implementation in `station-ui/src/components/Shell.tsx`.

   (a) 第 1–5 行（檔頭三行與 lucide import）換成：

```tsx
// station-ui/src/components/Shell.tsx — 外殼：頂列（shell-header，品牌是舊版六段蜂巢環＋「測站」）、側邊導覽五項（side-nav，照 mockup.html shell-nav）、手機底部分頁列同五項。
// 每個可點的盒子至少 44x44、相鄰的隔 8px（render.js --a11y 量實際盒子，不分 pointer）；呼吸燈只閃 3 次；只用邏輯屬性，使用者文字 dir="auto"。
// 每個連結都是 hrefOf(key) 寫的 #/… hash；current 是現在這頁，session 與關卡整頁算在 Sessions 一區（data-in-section），週報在文件裡、設定在頂列。
import type { ReactNode } from 'react';
import { Bell, DollarSign, FileText, Folder, LayoutList, Moon, Radio, Settings, Sun, Search } from 'lucide-react';
```

   (b) 第 11 行的 model import 換成（`RunningRow` 不再用）：

   File: `station-ui/src/components/Shell.tsx`

```tsx
import type { Footer, WaitingCard } from '@/lib/model.js';
```

   (c) 第 23–42 行（`type Item` 到 `inSection`）換成：

   File: `station-ui/src/components/Shell.tsx`

```tsx
type Item = { key: PageKey; label: string; icon: LucideIcon; also?: PageKey[] };

// also：沒有自己一列、但算在這一區的頁——session 詳情與關卡整頁在 Sessions 下。
const NAV: Item[] = [
  { key: 'now', label: '現在', icon: Radio },
  { key: 'sessions', label: 'Sessions', icon: LayoutList, also: ['session', 'gate'] },
  { key: 'projects', label: '專案', icon: Folder },
  { key: 'spend', label: '花費', icon: DollarSign },
  { key: 'docs', label: '文件', icon: FileText },
];

const mark = (on: boolean) => (on ? ('page' as const) : undefined);
const inSection = (item: Item, current?: PageKey) => current !== undefined && (item.key === current || Boolean(item.also?.includes(current)));

// 舊版 assets/station/index.html:23（a76361f4f 之前）的六段蜂巢環：六段外環、一圈外框、中心實心六角。
const SEGS = [
  'M56.50 107.98L20.20 87.02L36.65 77.52L56.50 88.98Z',
  'M16.70 80.96L16.70 39.04L33.15 48.54L33.15 71.46Z',
  'M20.20 32.98L56.50 12.02L56.50 31.02L36.65 42.48Z',
  'M63.50 12.02L99.80 32.98L83.35 42.48L63.50 31.02Z',
  'M103.30 39.04L103.30 80.96L86.85 71.46L86.85 48.54Z',
  'M99.80 87.02L63.50 107.98L63.50 88.98L83.35 77.52Z',
];

function Glyph() {
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true" data-glyph="hex6" className="size-6 shrink-0">
      {SEGS.map((d) => <path key={d} d={d} data-seg="" className="fill-muted-foreground" />)}
      <path d="M60.00 10.00L103.30 35.00L103.30 85.00L60.00 110.00L16.70 85.00L16.70 35.00Z" strokeWidth={8} strokeLinejoin="round" className="fill-none stroke-foreground" />
      <path d="M60.00 39.00L78.19 49.50L78.19 70.50L60.00 81.00L41.81 70.50L41.81 49.50Z" className="fill-foreground" />
    </svg>
  );
}
```

   (d) `type Props` 裡刪掉 `running: RunningRow[];` 與 `onOpenGate(id: string): void;` 兩行；刪掉整個 `function OpenSessions(…)`（第 72–102 行）。

   (e) `export function Shell(...)` 的參數列換成：

   File: `station-ui/src/components/Shell.tsx`

```tsx
export function Shell({ waiting, load, theme, host, onTheme, onPalette, current, footer, children }: Props) {
```

   (f) 品牌連結（第 129–133 行，品牌那個 a 元素整個）換成：

   File: `station-ui/src/components/Shell.tsx`

```tsx
          <a data-block="shell-brand" href={hrefOf('now')} title="fankeel 測站：回到「現在」" className="inline-flex min-w-11 self-stretch items-center justify-center gap-2 font-semibold sm:justify-start">
            <Glyph />
            <span className="hidden truncate sm:inline">測站</span>
            <span className="sr-only sm:hidden">fankeel 測站 首頁</span>
          </a>
```

   (g) 第 160 行鈴鐺連結的 `href={hrefOf('home')}` 換成：

   File: `station-ui/src/components/Shell.tsx`

```tsx
              <a href={hrefOf('now')} aria-label={'等你：' + n + ' 個關卡'} title={'等你：' + n + ' 個關卡'}>
```

   (h) 側欄 `<ul className="flex flex-col gap-2">` 裡的 `{NAV.map(…)}`（第 179–213 行）換成：

   File: `station-ui/src/components/Shell.tsx`

```tsx
              {NAV.map((item) => {
                const Icon = item.icon;
                const on = inSection(item, current);
                return (
                  <li key={item.key}>
                    <a
                      href={hrefOf(item.key)}
                      title={item.label}
                      aria-current={mark(item.key === current)}
                      data-in-section={on ? '1' : undefined}
                      className={cn(ROW, on && 'bg-accent font-medium')}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                      {item.label}
                      {item.key === 'now' && n > 0 && <span className="ms-auto text-xs tabular-nums text-primary">{n} 等你</span>}
                    </a>
                  </li>
                );
              })}
```

   (i) 底部 `<nav aria-label="分頁" …>`（第 223–240 行）換成；搜尋留在頂列的 `open-palette`，不再佔一格（`Search` 仍給頂列的搜尋鈕用，import 保留）：

   File: `station-ui/src/components/Shell.tsx`

```tsx
      <nav aria-label="分頁" className="sticky bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-5 gap-2">
          {NAV.map(({ key, label, icon: Icon }) => (
            <li key={key}>
              <a href={hrefOf(key)} title={label} aria-current={mark(key === current)} className={TAB}>
                <Icon className="size-5" aria-hidden="true" />
                {key === 'now' && n > 0 ? '等你 ' + n : label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
```

4. Write `station-ui/src/App.tsx`.

   (a) 檔頭三行與元件 import（第 1–22 行）換成——不再匯入 `Home`、`List`、`Live`、`Project`、`Weekly`：

```tsx
// station-ui/src/App.tsx — v2 的整頁：每 3 秒讀 station-data.js；location.hash 經 parseRoute 選八頁之一，每頁都吃 PageProps；
// 「現在」是 Now（合併了舊 home 與 live）；/m 畫 Mobile，不包 Shell。⌘K 打字經 docQuery 找文件。
// 頁裡的 openGate 與 ⌘K 都開同一個閘門抽屜；送出先扣 5 秒（toast 上有復原），時間到才 POST /answer；扣住的關卡記在 GateDrawer 的 store，「現在」讀同一份。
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
import { Shell } from '@/components/Shell';
import { Spend } from '@/components/Spend';
```

   (b) model import（第 24 行）換成（`stoppedOf` 不再用）：

   File: `station-ui/src/App.tsx`

```tsx
import { gateOf, isWaiting, runningOf, waitingOf } from '@/lib/model.js';
```

   (c) `ROUTED`（第 32–45 行）換成：

   File: `station-ui/src/App.tsx`

```tsx
// 一個 PageKey 一個頁元件；專案細節（#/projects/<name>）與週報分頁（#/docs?tab=weekly&until=…）由 Projects、Docs 自己看 route 分。
const ROUTED: Record<PageKey, ComponentType<PageProps>> = {
  now: Now,
  session: SessionPage,
  gate: GatePage,
  sessions: Sessions,
  projects: Projects,
  spend: Spend,
  docs: Docs,
  settings: Settings,
};
```

   (d) 刪掉第 110 行 `const stopped = useMemo(() => stoppedOf(sessions, now), [sessions, now]);`；刪掉第 47–48 行（`// A session that answers …` 註解與本地的 `const heldKey`，改用 GateDrawer 匯出的同一條）。

   (d2) 第 102–103 行（`held` 的 useState 與它上面的註解）換成：

   File: `station-ui/src/App.tsx`

```tsx
  // 送出後到 station 不再列它為止，這張卡不畫；扣住清單是 GateDrawer 的模組層 store，「現在」的「卡在你身上」讀同一份。
  const held = useHeld();
```

   (d3) 第 108 行的 `waiting` 換成——store 是同一個 Set 原地改，`useMemo` 的依賴看不到它變，所以每次重畫都算：

   File: `station-ui/src/App.tsx`

```tsx
  const waiting = waitingOf(sessions.filter((s) => !held.has(heldKey(s))), now);
```

   (d4) 第 114–119 行（修剪 `held` 的 effect）換成：

   File: `station-ui/src/App.tsx`

```tsx
  // station 不再以同一個 gateAt 列它（答案收到了、或到了下一關），就放掉；關卡整頁扣住的也一起修。
  useEffect(() => {
    for (const k of [...held]) if (!sessions.some((s) => isWaiting(s) && heldKey(s) === k)) releaseGate(k);
  }, [sessions, held]);
```

   (d5) `submit` 裡第 136–144 行（`const key = heldKey(s);` 到 `release` 的定義結尾）換成：

   File: `station-ui/src/App.tsx`

```tsx
    const key = heldKey(s);
    setGateId(null);
    holdGate(key);
    const release = () => releaseGate(key);
```

   (e) 從 `const Page = route.page === 'home' ? …` 到 Shell 元素結尾（第 196–222 行）換成：

   File: `station-ui/src/App.tsx`

```tsx
  const Page = ROUTED[route.page];
  const props: PageProps = { data, load, now, route, go, reload, openGate: setGateId };

  return (
    <Shell
      waiting={waiting}
      load={load}
      theme={theme}
      host={location.host || 'file://'}
      current={route.page}
      onTheme={toggleTheme}
      onPalette={() => setPalette(true)}
    >
      <Page {...props} />
      <GateDrawer gate={gate} open={gate !== null} onOpenChange={(open) => { if (!open) setGateId(null); }} onSubmit={submit} />
      <Palette open={palette} onOpenChange={setPalette} onQuery={ask} groups={paletteGroups(waiting, running, docHits)} onPick={pick} />
      <GateToaster />
    </Shell>
  );
```

5. In `station-ui/src/lib/model.js`, replace the `PAGES` doc comment and array (第 223–236 行) with:

```js
/** ⌘K 的頁面：側欄五項加設定；週報在文件裡、session 與關卡整頁從列表進，不另列。
 * href 是 route.ts hrefOf(key) 寫的 hash（Shell.test.tsx 的 "PAGES" describe 核對 href === hrefOf(key)）。
 * 這個檔由 Node 直接 import（tests/station-v2-model.test.js），所以 PageKey 只在 JSDoc 裡引用。
 * @type {{ key: import('./route').PageKey, label: string, href: string }[]} */
export const PAGES = [
  { key: 'now', label: '現在', href: '#/' },
  { key: 'sessions', label: 'Sessions', href: '#/sessions' },
  { key: 'projects', label: '專案', href: '#/projects' },
  { key: 'spend', label: '花費', href: '#/spend' },
  { key: 'docs', label: '文件', href: '#/docs' },
  { key: 'settings', label: '設定', href: '#/settings' },
];
```

6. 刪舊首頁與進行中頁。先確認除了未追蹤的 harness 沒有檔還 import 它們，再刪：

```
cd station-ui && grep -rnE "components/(Home|Live)'|from '\./(Home|Live)'" src
git rm station-ui/src/components/Home.tsx station-ui/src/components/Home.test.tsx station-ui/src/components/Live.tsx station-ui/src/components/Live.test.tsx station-ui/src/components/Live.css
```

   第一行只容許 `src/render-main.tsx` 的兩行（不在任何組的 owns，不改）；有其他檔就停下回報，不刪。`Board.css:73` 註解裡的「同 Live.css」只是文字，不動。

7. Run them and watch them pass, then the types:

```
cd station-ui && npx vitest run src/components/Shell.test.tsx src/lib/route.test.ts src/components/Dash.test.tsx
cd station-ui && npx vitest run src/App.test.tsx -t "App (hold|routes)"
cd station-ui && npx vitest run src/App.test.tsx
cd station-ui && npm run check
node --test tests/station-v2-model.test.js
```

   前兩行全綠。第三行的 `every flow action is reachable through App` 與 `the committed app.js …` 只容許「那一頁的組還沒落地」（M 的 `clear-stale`、`compare`，O 的 `open-todo`，Q 的 `reply`）或「V 還沒重建 `assets/station-v2/app.js`」的紅，逐條記進回報。`npm run check` 只容許其他組檔案裡的錯（舊頁元件尚未改）與 `src/render-main.tsx` 的錯；`App.tsx`、`App.test.tsx`、`Shell.tsx`、`route.ts`、`Dash.tsx` 自己零錯。`node --test tests/station-v2-model.test.js` 全綠（`PAGES sends every page …` 是步驟 1 (o) 改的那條）。

8. Commit（步驟 6 的 `git rm` 已把刪檔放進 index）: `git add station-ui/src/components/Shell.tsx station-ui/src/components/Shell.test.tsx station-ui/src/App.tsx station-ui/src/App.test.tsx station-ui/src/lib/model.js tests/station-v2-model.test.js && git commit -m "feat: station shell - hexagon ring brand, five nav rows, App routes the eight pages, Home and Live removed"`.

## Coverage

| promise | task |
|---|---|
| 每頁開頭一條「要你做的事」：這頁有待處理的事就列出（關卡、可清的 session、到期 TODO、超額帳號），沒有就說「沒有要你處理的」。 | Task 2（`AskBanner`，空時「沒有要你處理的」）；各頁放進自己頁首是 L–R 組 |
| 一頁一個最大區塊；其餘收成次要欄或摺疊。 | Task 2（`ToolCard`、`sd-cards` 版型）；每頁取哪塊為最大是各頁組 |
| 同一份資料只在一頁畫完整版，其他頁只放計數與連結（目前 session 列在 home、live、sessions、list 四頁都畫）。 | Task 3（側欄拿掉「開著的 session」清單，只留 現在 的等你計數；App 不再畫 Home、Live、List，`Home.tsx`、`Live.tsx` 刪檔）；頁內是 L、M 組 |
| 一套元件：卡片、表格、篩選 chip、KPI 列共用同一組 class，與 shadcn token（`station-ui/src/index.css:53`）一致。 | Task 2（`sd-kt`、`sd-card`、`sd-ask` 用 `index.css:53` 的 token） |
| Dashboard 版型（使用者選「KPI 磚＋小工具格」，kind: dashboard）：每頁上方一列等寬 KPI 磚（數字＋走勢線），下方等大工具卡格；每張卡同一個框、同一條標題列（標題・計數・看全部›），最多 5 列內容，超過的進「看全部」。卡片之間不混用不同樣式；顏色只用來標狀態。 | Task 2（`KpiTile`、`Sparkline`、`ToolCard` 標題・計數・看全部›、`sd-kpis` 四欄、`sd-cards` 兩欄） |
| 少捲動（使用者要求）：桌機 1440×900、typical 資料下整頁不捲動（document 高 ≤ 視窗高）；用並排欄位取代上下堆疊，次要區塊摺成一列計數；資料多時只在區塊內部捲，區塊底放「看全部」。手機用分頁切換區塊，不把所有區塊疊成一長條。 | Task 2（`ToolCard scroll` 卡內捲、`看全部`；`SegTabs` 手機分頁列，各頁用它切卡片）；殼的 `md:h-dvh` 不變（Task 3）；整頁量測在 verify |
| LOGO 換回舊版六段蜂巢環 SVG ＋「測站」（舊版 `assets/station/index.html:23`，a76361f4f 之前），取代 `Shell.tsx:130` 的 `Hexagon`。 | Task 3 |
| 側欄五項：現在 · Sessions · 專案 · 花費 · 文件；週報是文件裡的一個分頁（gate 上決定，operate 規則最多 5 項）；設定留在頂列。 | Task 3（側欄、分頁列、⌘K `PAGES`）；週報進文件的路由（`query.tab`、`query.until`）在 Task 1 |
| 舊網址轉新頁（§2）：`#/live`、`#/list`、`#/p/<name>`、`#/weekly/<until>` 打開的是新頁。 | Task 1（`parseRoute`）；Task 3（`App.test.tsx` 每條舊網址落在哪個頁元件） |
| 要你做的事 one look on every page: the bordered banner with icon (as session/docs/settings draw it); sessions, spend, projects follow it. Filters and extra buttons sit beside it, not instead of it. | Task 2（`.sd-ask` 有框、`CircleAlert`/`CircleCheck` icon） |
