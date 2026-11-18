---
status: design-intent
last_verified: 2026-11-18
---

# 專案頁主從兩欄（group O）Implementation Plan

**Goal:** 把「專案清單」與「專案頁」併成 mockup-projects.html 的一頁主從兩欄：上面「要你做的事」與四塊 KPI，左邊專案表（最急的在上面），右邊選中專案的關卡卡與 TODO 卡；TODO 卡「看全部」在右欄開全部 TODO 與 TODO 面板。
**Architecture:** `Projects.tsx` 放純函式（`rowsOf`、`gatesOf`、`byNeed`、`kpisOf`、`stageMedians`）與整頁；它 import `Project.tsx` 的 `ProjectTodos`（右欄的全部 TODO），`Project.tsx` 只 import `TodoPanel.tsx`，不回頭 import `Projects.tsx`，所以沒有環。卡框、KPI 磚、要你做的事與手機分頁用 K 組 `Dash.tsx` 的 `AskBanner`、`KpiTile`、`ToolCard`、`SegTabs`；關卡讀 H2 組的 `projects[].gates`，走勢線讀 H2 組的 `series`。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2、vitest 5.1.0 + jsdom 31.0.0、@testing-library/react 16.3.3、lucide-react 1.72.0、Tailwind 4.3.5 與 shadcn token（`station-ui/package.json`）。
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)（F5；mockup `.fankeel/build/2026-11-18-station-rework/mockup-projects.html`）
**Planned at:** d33c7abd4

## Global Constraints

- `station-ui/package.json` 的 devDependencies 都是釘死的版本；不加任何套件（lucide 圖示、`@/components/ui/button` 已有）。
- 型別檢查是 `npm run check`（`tsc --noEmit`，`station-ui/package.json:9`）；測試在 `station-ui/` 下 `npx vitest run <file>`，只跑自己的測試檔。
- vitest 把 `.css` import 變空字串，CSS 斷言從磁碟讀檔（`station-ui/src/components/Projects.test.tsx:10-11` 的寫法）。
- `station-ui/` 是原始碼，release clone 不帶它（`.fankeel/map.md:88`）；`npm run build` 寫 `assets/station-v2/`，那是 V 組的事，這組不跑 build、不改 `assets/`。
- import 走 `@/` 別名（`station-ui/src/components/Projects.tsx:5-8`）。
- 間距只用 4/8/16/24/32（`station-ui/src/components/Projects.css:1`）；粗指標下每個可點的東西至少 44px，細指標至少 24px（`station-ui/src/components/Projects.test.tsx:91-96`、`Project.test.tsx:90-97`）；`:focus-visible` 是 `2px solid var(--ring)`；過場 `150ms ease-out`。
- 數字帶 `tabular-nums`；使用者寫的字（任務名、TODO 標題、專案名）帶 `dir="auto"`，路徑帶 `dir="ltr"`；顏色只取 `station-ui/src/index.css` 的 token，只用來標狀態（design §1）。
- design §1：每頁開頭一條「要你做的事」，沒事就說「沒有要你處理的」；每張卡最多 5 列，其餘進「看全部」；桌機 1440×900 整頁不捲，資料多只在卡內捲；手機（640px 以下）用 `SegTabs` 分頁切換卡片，一次一張，不疊成長條。
- 名字跨組只照索引的 `## 共用介面`：`Dash.tsx` 的 `AskBanner`、`KpiTile`、`ToolCard`、`SegTabs`（K）、`PageKey` 的 `'projects'` 與 `'now'`（K）、station data `series` 與 `projects[].gates`（H2）。
- 檔頭註解與畫面文字用繁體中文；commit 訊息照 `fix(station-ui): …`／`feat(station-ui): …` 的既有寫法。

## Risks

- K 組的 `hrefOf('projects', pkey, 'todo', id)` 與 `parseRoute` 是否把 `parts` 留成 `[pkey, 'todo', id]` — Task 1、Task 2 — Task 2 第一個測試先斷言 `parseRoute(hrefOf('projects', ...parts))` 的往返；Task 1 開工前讀 `station-ui/src/lib/route.ts`。
- `projects[].gates` 掛在 registry 那一列（`lib/station.js:1166` 每個 registry 一列，不是每個 pkey 一列）— Task 2 — `gatesOf` 用 `session` id 對回 session 的 `pkey`，不靠 registry 的 root；測試帶一個對不到的 session，斷言它被丟掉。
- `App.tsx`、`App.test.tsx` 還 import `Project`，Task 1 拿掉這個 export — Task 1 — 不因此停：索引的 build order 讓 K 的 Task 3 在這組之後拿掉那個 import；這組的測試只跑自己的三個檔，`npm run check` 在 K Task 3 落地前會報 `App.tsx` 找不到 `Project`，那是預期的，不改 `App.tsx`。`station-ui/src/render-main.tsx` 沒有 owner，寫在 notes。
- `SegTabs` 只在 `max-width: 640px` 顯示，但卡的 `hidden` 是這組依 `matchMedia('(max-width: 640px)')` 自己放的 — Task 2 — 測試替換 `window.matchMedia`（`GateDrawer.test.tsx:116-126` 的寫法），不依賴 `SegTabs` 內部的 DOM，只找 `data-block="proj-tabs"`。

## Task 1: TODO 排序與右欄的全部 TODO

**Files:**
- Modify: `station-ui/src/components/TodoPanel.tsx` — 加 `todoOrder`、`ageOf`、`todoTone` 三個純函式；面板本身不動
- Modify: `station-ui/src/components/Project.tsx` — 整檔換成 `ProjectTodos`：右欄的全部 TODO（分頁清單），帶 id 時換成 `TodoPanel`；拿掉 `Project`、`weeksOf`、`stageMedians`、`Rail`
- Read: `station-ui/src/lib/route.ts` — K 組的 `hrefOf('projects', …)`
- Read: `station-ui/src/lib/model.js` — `dayOf`
- Test: `station-ui/src/components/TodoPanel.test.tsx`
- Test: `station-ui/src/components/Project.test.tsx`

**Interfaces:**
- Consumes: `hrefOf(page: PageKey, ...parts: string[]): string`，`PageKey` 含 `'projects'`（K 組，`station-ui/src/lib/route.ts`）
- Produces: `todoOrder(a: TodoEntry, b: TodoEntry): number`；`ageOf(stamp: string | undefined, now: number): number | null`；`todoTone(x: TodoEntry, now: number): { tone: 'stop' | 'wait' | ''; text: string }`（`TodoPanel.tsx`）；`export type TodoSource = { folder: string | null; open: TodoEntry[] }`；`export function ProjectTodos(p: { pkey: string; lists: TodoSource[]; todoId: string | null; go(hash: string): void }): JSX.Element`，根元素 `data-block="proj-todos-all"`（`Project.tsx`）

**Flows:** F5

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. In `station-ui/src/components/TodoPanel.test.tsx`, change line 3 to import the three helpers, and append this block at the end of the file:

```tsx
import { Due, TodoPanel, ageOf, todoOrder, todoTone, type TodoEntry } from './TodoPanel';
```

In `station-ui/src/components/TodoPanel.test.tsx`, after the last `});` of `describe('TodoPanel', …)`, add:

```tsx
describe('todo order and tone', () => {
  const NOW = new Date(2026, 10, 17, 9).getTime();
  const e = (id: string, state: string, more: Partial<TodoEntry> = {}): TodoEntry => ({ id, state, title: id, ...more });
  it('todoOrder puts due first (earliest due on top), then Blocked oldest first, then 待決定, Ready, Watch', () => {
    const list = [e('w', 'watch'), e('r', 'ready'), e('b-new', 'blocked', { stamp: '2026-11-15' }), e('d', 'decision'),
      e('b-old', 'blocked', { stamp: '2026-10-01' }), e('due-2', 'blocked', { due: true, dueAt: new Date(2026, 10, 16).getTime() }),
      e('due-1', 'blocked', { due: true, dueAt: new Date(2026, 10, 1).getTime() })];
    expect([...list].sort(todoOrder).map((x) => x.id)).toEqual(['due-1', 'due-2', 'b-old', 'b-new', 'd', 'r', 'w']);
  });
  it('todoTone says the due day, the Blocked age, and marks 待決定', () => {
    expect(todoTone(e('a', 'blocked', { due: true, dueAt: new Date(2026, 10, 15).getTime() }), NOW)).toEqual({ tone: 'stop', text: '11-15 到期' });
    expect(todoTone(e('b', 'blocked', { stamp: '2026-11-12' }), NOW)).toEqual({ tone: '', text: 'Blocked 5 天' });
    expect(todoTone(e('c', 'blocked', { stamp: '2026-11-17' }), NOW)).toEqual({ tone: '', text: 'Blocked 今天起' });
    expect(todoTone(e('d', 'decision'), NOW)).toEqual({ tone: 'wait', text: '待決定' });
    expect(todoTone(e('r', 'ready'), NOW)).toEqual({ tone: '', text: 'Ready' });
    expect([ageOf(undefined, NOW), ageOf('2026-10-01', NOW)]).toEqual([null, 47]);
  });
});
```

2. Write the failing test for the whole-TODO column. Replace all of `station-ui/src/components/Project.test.tsx` with:

```tsx
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ProjectTodos, type TodoSource } from './Project';
import type { TodoEntry } from './TodoPanel';
import { hrefOf } from '@/lib/route';

const FK = 'F:\\ymlab\\fankeel';
const OPEN: TodoEntry[] = [
  { id: 'station-101', state: 'ready', title: 'station v2｜全套功能還沒移植', body: '來源：survey', gap: { now: 'a', gap: '每頁搬到 v2', cost: 'c' } },
  { id: 'todo-b', state: 'ready', title: '第二條' },
  { id: 'test-19', state: 'blocked', title: '量整套', stamp: '2026-10-01', due: true, dueAt: new Date(2026, 10, 1).getTime() },
];
const LISTS: TodoSource[] = [{ folder: 'F:/ymlab/fankeel/docs/90-agent/todo', open: OPEN }];
function draw(todoId: string | null, lists: TodoSource[] = LISTS) {
  const go = vi.fn();
  return { ...render(<ProjectTodos pkey={FK} lists={lists} todoId={todoId} go={go} />), go };
}
const row = (c: HTMLElement, id: string) => c.querySelector('[data-todo="' + id + '"]');
const sel = (c: HTMLElement) => c.querySelector('[role="tab"][aria-selected="true"]')!;

describe('ProjectTodos', () => {
  it('lists every open entry under its state tab, each a link to the entry, with a way back to the cards', () => {
    const { container } = draw(null);
    expect(container.querySelector('[data-block="proj-todos-all"]')?.getAttribute('data-view')).toBe('list');
    expect(sel(container).getAttribute('data-td-tab')).toBe('ready');
    const link = row(container, 'station-101')!;
    expect([link.getAttribute('data-action'), link.getAttribute('href')]).toEqual(['open-todo', hrefOf('projects', FK, 'todo', 'station-101')]);
    expect(container.querySelector('[data-action="close-todos"]')?.getAttribute('href')).toBe(hrefOf('projects', FK));
    expect(container.querySelector('.pp-lists-head')?.textContent).toContain('3 條開著 · 1 條到期');
    expect(container.querySelector('[data-block="todo-panel"]')).toBeNull();
  });
  it('an id in the route draws the panel in place of the list; next opens the next entry of the same state', () => {
    const { container, go } = draw('station-101');
    expect(container.querySelector('[data-block="todo-panel"] h2')?.textContent).toBe('station v2｜全套功能還沒移植');
    expect(container.querySelector('[role="tablist"]')).toBeNull();
    expect(container.querySelector('.pp-panel-pos')?.textContent).toBe('Ready 第 1 / 2 條');
    expect(container.querySelector('[data-action="close-todo"]')?.getAttribute('href')).toBe(hrefOf('projects', FK, 'todo'));
    fireEvent.click(container.querySelector('[data-action="todo-next"]')!);
    expect(go).toHaveBeenCalledWith(hrefOf('projects', FK, 'todo', 'todo-b'));
  });
  it('previous opens the entry before it in the same state', () => {
    const { container, go } = draw('todo-b');
    expect(container.querySelector('.pp-panel-pos')?.textContent).toBe('Ready 第 2 / 2 條');
    fireEvent.click(container.querySelector('[data-action="todo-prev"]')!);
    expect(go).toHaveBeenCalledWith(hrefOf('projects', FK, 'todo', 'station-101'));
  });
  it('Escape closes the panel back to the list, and does nothing with no panel or while a dialog is up', () => {
    const a = draw('station-101');
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(a.go).toHaveBeenLastCalledWith(hrefOf('projects', FK, 'todo'));
    a.unmount();
    const b = draw(null);
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(b.go).not.toHaveBeenCalled();
    b.unmount();
    const dlg = document.body.appendChild(document.createElement('div'));
    dlg.setAttribute('role', 'dialog');
    const c = draw('station-101');
    fireEvent.keyDown(window, { key: 'Escape' });
    dlg.remove();
    expect(c.go).not.toHaveBeenCalled();
  });
  it('tabs switch on click and on ArrowLeft, ArrowRight, Home and End, moving focus onto the tab', () => {
    const { container } = draw(null);
    fireEvent.click(container.querySelector('[data-td-tab="blocked"]')!);
    expect(row(container, 'test-19')).not.toBeNull();
    for (const [key, want] of [['ArrowRight', 'watch'], ['ArrowRight', 'ready'], ['ArrowLeft', 'watch'], ['Home', 'ready'], ['End', 'watch']]) {
      fireEvent.keyDown(sel(container), { key });
      expect(sel(container).getAttribute('data-td-tab')).toBe(want);
      expect(document.activeElement).toBe(sel(container));
    }
    expect(container.textContent).toContain('這個狀態沒有條目');
  });
  it('no entries say how to add one, and an id the list no longer holds says so', () => {
    expect(draw(null, []).container.textContent).toContain('這個專案沒有 TODO 條目');
    expect(draw('gone-1').container.querySelector('[data-block="todo-panel"] h2')?.textContent).toBe('找不到 gone-1');
  });
});
```

3. Run them and watch them fail.

```
cd station-ui && npx vitest run src/components/TodoPanel.test.tsx src/components/Project.test.tsx
```

Expected: `todoOrder is not a function` and `ProjectTodos` undefined.

4. Write the helpers. In `station-ui/src/components/TodoPanel.tsx`, directly after the `Due` function (line 42), add:

```tsx
/** stamp（YYYY-MM-DD 開頭）到今天幾天，用日曆日算；沒有 stamp 是 null。 */
export function ageOf(stamp: string | undefined, now: number): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(stamp ?? ''));
  if (!m) return null;
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return Math.max(0, Math.round((d.getTime() - new Date(+m[1], +m[2] - 1, +m[3]).getTime()) / 864e5));
}

const RANK: Record<string, number> = { blocked: 1, decision: 2, ready: 3, watch: 4 };
/** 卡裡與清單裡的順序：到期（先到期的在上）→ Blocked（記下最早的在上）→ 待決定 → Ready → Watch。 */
export function todoOrder(a: TodoEntry, b: TodoEntry): number {
  const ra = a.due ? 0 : RANK[a.state] ?? 5, rb = b.due ? 0 : RANK[b.state] ?? 5;
  if (ra !== rb) return ra - rb;
  if (a.due && b.due) return (a.dueAt ?? 0) - (b.dueAt ?? 0);
  return String(a.stamp ?? '9999').localeCompare(String(b.stamp ?? '9999'));
}

/** 一列右端的字與色調：到期是 stop、待決定是 wait，其餘沒有色調。 */
export function todoTone(x: TodoEntry, now: number): { tone: 'stop' | 'wait' | ''; text: string } {
  if (x.due && typeof x.dueAt === 'number') return { tone: 'stop', text: dayOf(x.dueAt).slice(5) + ' 到期' };
  if (x.state === 'blocked') {
    const a = ageOf(x.stamp, now);
    return { tone: '', text: 'Blocked ' + (a ? a + ' 天' : '今天起') };
  }
  return { tone: x.state === 'decision' ? 'wait' : '', text: SNAME[x.state] ?? x.state };
}
```

5. Write the column. Replace all of `station-ui/src/components/Project.tsx` with:

```tsx
// station-ui/src/components/Project.tsx — F5 專案頁右欄的「全部 TODO」（mockup-projects.html proj-todos 的「看全部」）：
// #/projects/<pkey>/todo 分頁列出 Ready、待決定、Blocked、Watch；#/projects/<pkey>/todo/<id> 時 TodoPanel 取代清單。
// 只吃 props，不讀 station 資料，也不 import Projects.tsx——Projects.tsx 引這個檔，反過來會成環。
import { useEffect, useState, type KeyboardEvent } from 'react';
import { ChevronLeft } from 'lucide-react';
import { hrefOf } from '@/lib/route';
import { Due, SNAME, STATES, TodoPanel, plain, todoOrder, type TodoEntry } from './TodoPanel';

/** 一份 TODO 清單：資料夾（面板用來寫檔案路徑）與開著的條目。 */
export type TodoSource = { folder: string | null; open: TodoEntry[] };
type Props = { pkey: string; lists: TodoSource[]; todoId: string | null; go(hash: string): void };

function TodoRow({ x, pkey }: { x: TodoEntry; pkey: string }) {
  const inner = (
    <>
      <span className="pp-todo-title" dir="auto">{plain(x.title)}</span>
      {x.id && <code className="pp-todo-id">{x.id}</code>}
      {x.gap && <span className="pp-todo-gap" dir="auto" title={'缺：' + plain(x.gap.gap)}>缺：{plain(x.gap.gap)}</span>}
      <Due entry={x} />
    </>
  );
  if (!x.id) return <div className="pp-todo">{inner}</div>;
  return <a className="pp-todo" href={hrefOf('projects', pkey, 'todo', x.id)} data-action="open-todo" data-todo={x.id}>{inner}</a>;
}

export function ProjectTodos({ pkey, lists, todoId, go }: Props) {
  const open = lists.flatMap((t) => t.open ?? []);
  const listHref = hrefOf('projects', pkey, 'todo');
  const [tab, setTab] = useState<string | null>(null);
  useEffect(() => {
    if (!todoId) return;
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role="dialog"]')) go(listHref); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [todoId, listHref, go]);

  const by: Record<string, TodoEntry[]> = Object.fromEntries(STATES.map((s) => [s, open.filter((x) => x.state === s).sort(todoOrder)]));
  const cur = todoId ? open.find((x) => x.id === todoId) ?? null : null;
  const shown = tab && by[tab] ? tab : cur && by[cur.state] ? cur.state : STATES.find((s) => by[s].length) ?? 'ready';
  const due = open.filter((x) => x.due).length;
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? STATES.length - 1 : null;
    if (j === null) return;
    e.preventDefault();
    const s = STATES[(j + STATES.length) % STATES.length];
    setTab(s);
    document.getElementById('tdtab-' + s)?.focus();
  };
  const ids = cur && by[cur.state] ? by[cur.state].map((x) => x.id).filter((x): x is string => Boolean(x)) : [];
  const at = cur?.id ? ids.indexOf(cur.id) : -1;
  const step = (dir: -1 | 1) => { const next = ids[at + dir]; if (next) go(hrefOf('projects', pkey, 'todo', next)); };
  const folder = lists.find((t) => cur && t.open.includes(cur))?.folder ?? lists[0]?.folder ?? null;

  return (
    <section data-block="proj-todos-all" className="pp-all" data-view={todoId ? 'todo' : 'list'} aria-labelledby="pp-todo-h">
      <header className="pp-lists-head">
        <a className="pp-link" href={hrefOf('projects', pkey)} data-action="close-todos"><ChevronLeft aria-hidden="true" />回關卡與 TODO</a>
        <h2 id="pp-todo-h" className="text-lg font-semibold">全部 TODO</h2>
        <span className="text-muted-foreground"><span className="tabular-nums">{open.length}</span> 條開著 · <span className="tabular-nums">{due}</span> 條到期</span>
      </header>
      {todoId ? (
        <TodoPanel id={todoId} entry={cur} folder={folder} closeHref={listHref} index={at + 1} count={ids.length} onStep={step} />
      ) : !open.length ? (
        <p className="pj-empty">這個專案沒有 TODO 條目。在專案裡用 node scripts/todo.js new 記第一條，這裡就會分 Ready、待決定、Blocked、Watch 列出。</p>
      ) : (
        <>
          <div role="tablist" aria-label="TODO 狀態" className="pp-tablist">
            {STATES.map((s, i) => {
              const d = by[s].filter((x) => x.due).length;
              return (
                <button key={s} type="button" role="tab" id={'tdtab-' + s} aria-controls="tdpanel" aria-selected={s === shown} tabIndex={s === shown ? 0 : -1}
                  data-td-tab={s} className="pp-tab" onClick={() => setTab(s)} onKeyDown={(e) => onTabKey(e, i)}>
                  {SNAME[s]} <span className="pp-tab-n tabular-nums">{by[s].length}</span>{d ? <span className="pp-tab-due">{d} 到期</span> : null}
                </button>
              );
            })}
          </div>
          <div role="tabpanel" id="tdpanel" aria-labelledby={'tdtab-' + shown} className="pp-scroll">
            {by[shown].length ? (
              <ul className="pp-todos">{by[shown].map((x, i) => <li key={x.id ?? i}><TodoRow x={x} pkey={pkey} /></li>)}</ul>
            ) : <p className="pj-empty">這個狀態沒有條目。其他狀態的條目在上面的分頁。</p>}
          </div>
        </>
      )}
    </section>
  );
}
```

6. Run them and watch them pass.

```
cd station-ui && npx vitest run src/components/TodoPanel.test.tsx src/components/Project.test.tsx
```

7. Commit: `feat(station-ui): TODO order and tone, whole-TODO column for the projects page`.

## Task 2: 專案頁主從兩欄

**Files:**
- Modify: `station-ui/src/components/Projects.tsx` — 整檔換成 F5 的主從頁：純函式（`rowsOf` 改讀 `projects[].gates`、新 `gatesOf`、`byNeed`、`kpisOf`、`mid`、`waitOf`，`stageMedians` 從 `Project.tsx` 搬來）與 `Projects` 頁
- Modify: `station-ui/src/components/Projects.css` — 整檔換成主從兩欄、表、關卡列、TODO 列，留下全部 TODO 與面板用的 `pp-*`
- Read: `station-ui/src/components/Project.tsx` — Task 1 的 `ProjectTodos`、`TodoSource`
- Read: `station-ui/src/components/TodoPanel.tsx` — Task 1 的 `todoOrder`、`ageOf`、`todoTone`，既有的 `plain`、`TodoEntry`
- Read: `station-ui/src/components/Dash.tsx` — K 組的 `AskBanner`、`KpiTile`、`ToolCard`、`SegTabs`
- Read: `station-ui/src/lib/route.ts` — K 組的 `hrefOf`、`parseRoute`、`PageProps`
- Read: `station-ui/src/components/BlockState.tsx` — `BlockState`、`Missing`
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `variant` 與 `size`
- Read: `lib/station.js` — `serialize()` 的 `projects:`（1166 行）每個 registry 一列，H2 在那一列加 `gates`
- Test: `station-ui/src/components/Projects.test.tsx`

**Interfaces:**
- Consumes: `ProjectTodos(p: { pkey: string; lists: TodoSource[]; todoId: string | null; go(hash: string): void })`、`todoOrder(a: TodoEntry, b: TodoEntry): number`、`ageOf(stamp: string | undefined, now: number): number | null`、`todoTone(x: TodoEntry, now: number): { tone: 'stop' | 'wait' | ''; text: string }`（Task 1）；`AskBanner(p: { items: { text: string; href?: string; action?: string }[]; empty?: string })`、`KpiTile(p: { label: string; value: string; sub?: string; tone?: 'ok' | 'warn' | 'bad'; emphasis?: boolean; spark?: number[] })`、`ToolCard(p: { title: string; count?: number; more?: string; block: string; children: ReactNode; scroll?: boolean })`、`SegTabs(p: { tabs: { key: string; label: string; count?: number }[]; active: string; onPick(key: string): void; block: string })`（K 組 `Dash.tsx`）；`PageKey` 的 `'projects'`、`'now'`（K 組）；station data `series: { days: string[], landed: number[], usd: number[], sessions: number[] }` 與 `projects[].gates: { session: string, stage: string, waitMs: number }[]`（H2 組）
- Produces: `export function Projects(p: PageProps): JSX.Element`（K 組 `App.tsx` 把 `projects` 指到它，舊 `project` 鍵由 K 的 `parseRoute` 轉成 `projects`）；`export function rowsOf(data: StationData | null, days: number, now: number): ProjectRow[]`；`export function gatesOf(data: StationData | null): GateItem[]`；`export function kpisOf(rows: ProjectRow[], data: StationData | null): Kpis`；`export const byNeed: (a: ProjectRow, b: ProjectRow) => number`

**Flows:** F5

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. Replace all of `station-ui/src/components/Projects.test.tsx` with:

```tsx
import { fireEvent, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Projects, byNeed, gatesOf, kpisOf, mid, rowsOf } from './Projects';
import { hrefOf, parseRoute } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import { dayOf } from '@/lib/model.js';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// vitest blanks every .css import, so the stylesheet is read from disk.
const css = readFileSync(resolve(__dirname, 'Projects.css'), 'utf8');

const NOW = new Date(2026, 10, 17, 1, 25).getTime();
const DAY = 864e5;
const FK = 'F:\\ymlab\\fankeel', TV = 'F:\\ymlab\\Trovara', DUE = 'F:\\ymlab\\due';
const day = (back: number) => dayOf(new Date(2026, 10, 17 - back, 12).getTime());
const DATA: StationData = {
  sessions: [
    { id: 'aaaa1111-0000', root: 'r', pkey: FK, task: 'TODO 全表盤點', state: 'live', stage: 'design', started: new Date(2026, 10, 16, 10).toISOString(), updated: NOW - 6e4,
      days: [{ day: day(0), usd: 4.21, who: 'main' }, { day: day(10), usd: 2, who: 'agent' }], stages: [{ stage: 'design', from: 0, to: 6e5, waited: 3e5 }] },
    { id: 'bbbb2222-0000', root: 'r', pkey: FK, task: '上一件', state: 'down', stage: 'land', started: new Date(2026, 10, 13, 12).toISOString(), updated: new Date(2026, 10, 15, 12).getTime(),
      days: [{ day: day(2), usd: 1, who: 'main' }] },
    { id: 'dddd4444-0000', root: 'r', pkey: FK, task: '第二個關卡', state: 'live', stage: 'plan', updated: NOW - 6e4, days: [] },
    { id: 'cccc3333-0000', root: 'r', pkey: TV, task: 'Trovara 任務', state: 'down', stage: 'build', updated: NOW - 3 * DAY, days: [{ day: day(40), usd: 9, who: 'main' }] },
  ] as unknown as StationData['sessions'],
  projects: [{ root: 'r',
    gates: [{ session: 'dddd4444-0000', stage: 'plan', waitMs: 9 * 6e4 }, { session: 'aaaa1111-0000', stage: 'design', waitMs: 72 * 6e4 }, { session: 'gone', stage: 'build', waitMs: 1 }],
    todos: [
      { pkey: FK, mode: 'folder', folder: 'F:/ymlab/fankeel/docs/90-agent/todo', open: [
        { id: 'station-101', state: 'ready', title: 'station v2', stamp: '2026-11-16' },
        { id: 'test-19', state: 'blocked', title: '量整套', stamp: '2026-10-01', due: true, dueAt: new Date(2026, 10, 1).getTime() }] },
      { pkey: TV, mode: 'folder', folder: 'F:/ymlab/Trovara/docs/todo', open: [{ id: 'tv-1', state: 'watch', title: '看著' }] },
      { pkey: DUE, mode: 'folder', folder: null, open: [{ id: 'd-1', state: 'blocked', title: '到期了', stamp: '2026-11-10', due: true, dueAt: NOW - DAY }] }] }],
  series: { days: [day(2), day(1), day(0)], landed: [1, 0, 2], usd: [4, 1, 3], sessions: [3, 2, 4] },
};
const OK = { loading: false, hasData: true, error: null, readAt: NOW };
function draw(hash = '#/projects', data: StationData | null = DATA, load: PageProps['load'] = OK) {
  const props: PageProps = { data, load, now: NOW, route: parseRoute(hash), go: vi.fn(), reload: vi.fn(), openGate: vi.fn() };
  return { ...render(<Projects {...props} />), props };
}
const block = (c: HTMLElement, b: string) => c.querySelector('[data-block="' + b + '"]');
const trs = (c: HTMLElement) => [...c.querySelectorAll('tbody tr[data-pkey]')];

describe('Projects', () => {
  it('a project, its TODO list and one entry round-trip through the route', () => {
    for (const parts of [[FK], [FK, 'todo'], [FK, 'todo', 'test-19']]) expect(parseRoute(hrefOf('projects', ...parts))).toMatchObject({ page: 'projects', parts });
  });
  it('rowsOf counts cost in the period, landings, every gate, TODO and the oldest Blocked', () => {
    const fk = rowsOf(DATA, 30, NOW).find((r) => r.pkey === FK)!;
    expect([fk.name, fk.usd, fk.landed, fk.cpl, fk.dtl, fk.runs]).toEqual(['fankeel', 7.21, 1, 7.21, 2, 2]);
    expect([fk.gates.map((g) => g.session), fk.todo, fk.overdue, fk.blockedOldest]).toEqual([['aaaa1111-0000', 'dddd4444-0000'], 2, 1, 47]);
    expect(rowsOf(DATA, 90, NOW).find((r) => r.pkey === TV)!.usd).toBe(9);
    expect(rowsOf(DATA, 7, NOW).find((r) => r.pkey === FK)!.usd).toBe(5.21);
  });
  it('gatesOf keeps the gates whose session it knows, the longest wait first', () => {
    expect(gatesOf(DATA).map((g) => [g.session, g.pkey, g.task])).toEqual([['aaaa1111-0000', FK, 'TODO 全表盤點'], ['dddd4444-0000', FK, '第二個關卡']]);
  });
  it('the most urgent project is on top: gates, then due TODO, then the oldest Blocked, then cost', () => {
    expect(rowsOf(DATA, 30, NOW).sort(byNeed).map((r) => r.pkey)).toEqual([FK, DUE, TV]);
    expect(trs(draw().container).map((t) => t.getAttribute('data-pkey'))).toEqual([FK, DUE, TV]);
  });
  it('the ask banner names each project with a gate or a due TODO, and says so when there is none', () => {
    const ask = block(draw().container, 'proj-ask')!;
    expect(ask.textContent).toContain('fankeel：2 個關卡 · 1 條到期');
    expect(ask.textContent).toContain('due：1 條到期');
    expect(ask.textContent).not.toContain('Trovara');
    expect(block(draw('#/projects', { sessions: [] }).container, 'proj-ask')?.textContent).toContain('沒有要你處理的');
  });
  it('kpisOf sums gates and due TODO over projects, and draws landings and cost per landing from series', () => {
    const k = kpisOf(rowsOf(DATA, 30, NOW), DATA);
    expect([k.gates, k.gateOldest, k.gateProj, k.overdue, k.dueProj, k.landed, k.cpl]).toEqual([2, 72 * 6e4, 1, 2, 2, 1, 7.21]);
    expect([k.sparkLand, k.sparkCpl]).toEqual([[1, 0, 2], [4, 0, 1.5]]);
    expect(block(draw().container, 'proj-kpi')?.textContent).toContain('1 小時 12 分');
  });
  it('with no project in the route the top row is open: its gates longest first, each with an answer button', () => {
    const { container, props } = draw();
    expect(block(container, 'proj-detail')?.getAttribute('aria-label')).toBe('fankeel 的關卡與 TODO');
    expect(trs(container)[0].getAttribute('aria-current')).toBe('true');
    const rows = [...container.querySelectorAll('[data-block="proj-gates"] li')];
    expect(rows.map((li) => li.querySelector('.pj-t')?.textContent)).toEqual(['TODO 全表盤點', '第二個關卡']);
    expect([rows[0].textContent?.includes('這站中位等 5 分'), rows[1].textContent?.includes('這站還沒有中位')]).toEqual([true, true]);
    fireEvent.click(rows[0].querySelector('[data-action="answer"]')!);
    expect(props.openGate).toHaveBeenCalledWith('aaaa1111-0000');
  });
  it('the TODO card lists due entries first, each a link to its entry, and 看全部 opens the whole list', () => {
    const { container } = draw();
    const links = [...container.querySelectorAll('[data-block="proj-todos"] [data-action="open-todo"]')];
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([['量整套', hrefOf('projects', FK, 'todo', 'test-19')], ['station v2', hrefOf('projects', FK, 'todo', 'station-101')]]);
    expect(block(container, 'proj-todos')?.textContent).toContain('11-01 到期');
    expect(container.querySelector('[data-block="proj-todos"] a[href="' + hrefOf('projects', FK, 'todo') + '"]')).not.toBeNull();
  });
  it('every project name links to its own detail, and a picked project with no gate says whether anything runs', () => {
    const { container } = draw(hrefOf('projects', TV));
    const tv = trs(container).find((t) => t.getAttribute('data-pkey') === TV)!;
    expect([tv.getAttribute('aria-current'), tv.querySelector('[data-action="open-project"]')?.getAttribute('href')]).toEqual(['true', hrefOf('projects', TV)]);
    expect(block(container, 'proj-gates')?.textContent).toContain('沒有在等你的關卡。現在沒有 session 在跑。');
    expect(block(container, 'proj-todos')?.querySelector('[data-action="open-todo"]')?.getAttribute('href')).toBe(hrefOf('projects', TV, 'todo', 'tv-1'));
  });
  it('#/projects/<pkey>/todo puts the whole TODO list in the right column, and an unknown project says so', () => {
    const { container } = draw(hrefOf('projects', FK, 'todo'));
    expect([block(container, 'proj-todos-all') !== null, block(container, 'proj-gates')]).toEqual([true, null]);
    const gone = block(draw(hrefOf('projects', 'F:\\nope')).container, 'proj-detail');
    expect([gone?.getAttribute('data-state'), gone?.textContent?.includes('找不到這個專案')]).toEqual(['empty', true]);
  });
  it('the period buttons recompute the rows and say the cost is kept about 30 days', () => {
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-pj-p="7"]')!);
    expect(container.querySelector('[data-pj-p="7"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('.pj-dh')?.textContent).toContain('$5.21');
    expect(container.querySelector('[data-note90]')).toBeNull();
    fireEvent.click(container.querySelector('[data-pj-p="90"]')!);
    expect(container.querySelector('[data-note90]')).not.toBeNull();
  });
  it('a long path is cut in the middle and keeps its tail', () => {
    expect(mid('D:/ymlab/research/v2/ymlab-research-notes-2026-autumn-semester-archive')).toBe('D:/ymlab/res…-semester-archive');
    expect(mid(FK)).toBe(FK);
  });
  it('a failed first read, no data yet and no project draw the error, loading and empty states', () => {
    const err = draw('#/projects', null, { loading: false, hasData: false, error: { why: '連不上 station serve', next: '確認它還在跑' }, readAt: null }).container;
    expect(err.querySelector('[data-block="proj-list"] [data-state="error"]')?.textContent).toContain('連不上 station serve');
    const loading = draw('#/projects', null, { loading: true, hasData: false, error: null, readAt: null }).container;
    expect(loading.querySelector('[data-block="proj-list"] [data-state="loading"]')).not.toBeNull();
    expect(draw('#/projects', { sessions: [] }).container.querySelector('[data-block="proj-list"] [data-state="empty"]')).not.toBeNull();
  });
  it('every value cell carries its column name, and below 520px the table stacks into labelled cards', () => {
    expect([...trs(draw().container)[0].querySelectorAll('td')].map((c) => c.getAttribute('data-label'))).toEqual(['要你處理', '落地', '落地天數', '每件']);
    const narrow = css.split('@media (max-width: 520px)')[1] ?? '';
    expect(narrow).toMatch(/\.pj-table td::before \{[^}]*content: attr\(data-label\)/);
  });
  it('under a coarse pointer every page control is at least 44px', () => {
    const coarse = css.split('@media (pointer: coarse)')[1] ?? '';
    const rule = coarse.slice(0, coarse.indexOf('}'));
    for (const sel of ['.pj-period button', '.pj-open', 'a.pj-t', '.pp-tab', '.pp-link', 'a.pp-todo']) expect(rule).toContain(sel);
    expect(rule).toContain('min-block-size: 44px');
  });
  it('on a wide screen every card is drawn and none carries hidden', () => {
    const { container } = draw(hrefOf('projects', FK));
    expect(block(container, 'proj-tabs')).not.toBeNull();
    expect(container.querySelector('[data-pane][hidden], [data-block="proj-detail"][hidden]')).toBeNull();
  });
});

describe('Projects on a 412px phone', () => {
  const real = window.matchMedia;
  beforeEach(() => {
    window.matchMedia = ((query: string) => ({
      matches: query === '(max-width: 640px)', media: query, onchange: null,
      addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {}, dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  });
  afterEach(() => {
    window.matchMedia = real;
  });
  const shown = (c: HTMLElement) => [...c.querySelectorAll('[data-pane]')].filter((p) => !p.closest('[hidden]')).map((p) => p.getAttribute('data-pane'));
  it('draws proj-tabs and only the project list; the gate and TODO cards carry hidden', () => {
    const { container } = draw();
    expect(block(container, 'proj-tabs')).not.toBeNull();
    expect(shown(container)).toEqual(['list']);
    expect(container.querySelector('[data-pane="gates"]')?.closest('[hidden]')).not.toBeNull();
    expect(container.querySelector('[data-pane="todos"]')?.closest('[hidden]')).not.toBeNull();
  });
  it('a picked project shows its gates, or its TODO when it has no gate, one card at a time', () => {
    expect(shown(draw(hrefOf('projects', FK)).container)).toEqual(['gates']);
    expect(shown(draw(hrefOf('projects', TV)).container)).toEqual(['todos']);
    expect(shown(draw(hrefOf('projects', FK, 'todo')).container)).toEqual(['todos']);
  });
});
```

2. Run it and watch it fail.

```
cd station-ui && npx vitest run src/components/Projects.test.tsx
```

Expected: `gatesOf`, `byNeed`, `kpisOf`, `mid` are not exported, and `proj-ask` and `proj-tabs` are missing.

3. Write the page. Replace all of `station-ui/src/components/Projects.tsx` with:

```tsx
// station-ui/src/components/Projects.tsx — F5 的專案頁（mockup-projects.html）：要你做的事（proj-ask）、四塊 KPI（proj-kpi），
// 左邊專案表（proj-list，最急的在上面），右邊選中專案的關卡（proj-gates）與 TODO（proj-todos）；#/projects/<pkey>/todo 時右欄換成
// Project.tsx 的全部 TODO。純函式也放這裡；Project.tsx 不 import 這個檔，免得成環。
import { useEffect, useMemo, useState } from 'react';
import { Clock, Hourglass, Pause } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { AskBanner, KpiTile, SegTabs, ToolCard } from '@/components/Dash';
import { Button } from '@/components/ui/button';
import { dayOf } from '@/lib/model.js';
import { hrefOf } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import { ProjectTodos } from './Project';
import { ageOf, plain, todoOrder, todoTone, type TodoEntry } from './TodoPanel';
import './Projects.css';

export type Run = {
  id: string; pkey: string; task?: string | null; stage?: string | null; state?: string; started?: string | null;
  updated?: string | number | null; gateAt?: number | null; days?: { day: string | null; usd: number | null; who?: string }[] | null;
  stages?: { stage: string; from: number; to: number; waited?: number | null }[] | null;
};
export type TodoList = { pkey: string; mode: string; folder: string | null; open: TodoEntry[] };
/** H2 的 projects[].gates 一筆，對回 session 的專案與任務名。 */
export type GateItem = { session: string; stage: string; waitMs: number; pkey: string; task: string | null };
export type ProjectRow = {
  pkey: string; name: string; usd: number; landed: number; toLand: number[]; cpl: number | null; dtl: number | null;
  blockedOldest: number | null; overdue: number; todo: number; gates: GateItem[]; run: Run | null; runs: number; last: number;
};

const DAY = 864e5;
const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
export const msOf = (t: unknown) => (typeof t === 'number' ? t : typeof t === 'string' ? Date.parse(t) : NaN);
export const r2 = (n: number) => Math.round(n * 100) / 100;
export function median(xs: number[]): number | null {
  const s = [...xs].sort((a, b) => a - b), h = s.length >> 1;
  return !s.length ? null : s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
}
const lastOf = (s: Run) => Math.max(msOf(s.updated) || 0, msOf(s.started) || 0);
const dayStart = (now: number) => { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime(); };
/** now 往回 n 天的本地日期；用日曆日算，跨日光節約也不錯位。 */
export const dayBack = (now: number, n: number) => { const d = new Date(now); return dayOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12).getTime()); };
export const fmtUsd = (v: number) => '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const nameOf = (pkey: string) => { const p = pkey.split('\\').join('/').split('/').filter(Boolean); return p.length > 1 ? p[p.length - 1] : pkey; };
/** 路徑太長時從中間截：頭 12 個字與尾巴都留著，全文放 title。 */
export const mid = (s: string, n = 30) => { const a = Array.from(s); return a.length <= n ? s : a.slice(0, 12).join('') + '…' + a.slice(a.length - (n - 13)).join(''); };
export function sinceLabel(t: number, now: number): string | null {
  if (!t) return null;
  const m = Math.max(0, Math.round((now - t) / 6e4));
  return m < 1 ? '剛剛' : m < 60 ? m + ' 分鐘前' : m < 1440 ? Math.floor(m / 60) + ' 小時前' : m < 10080 ? Math.floor(m / 1440) + ' 天前' : dayOf(t).slice(5);
}
/** 等了多久：分、小時、天。 */
export const waitOf = (t: number) => {
  const n = Math.round(t / 6e4), h = Math.floor(n / 60), m = n % 60;
  return n < 1 ? '剛剛' : n < 60 ? n + ' 分' : h < 24 ? h + ' 小時' + (m ? ' ' + m + ' 分' : '') : Math.floor(h / 24) + ' 天 ' + (h % 24) + ' 小時';
};
export const sessionsOf = (data: StationData | null): Run[] => (data?.sessions ?? []) as unknown as Run[];
/** 每個 registry 的 todos 攤平；同一個 pkey 只取第一份。 */
export function todoListsOf(data: StationData | null): TodoList[] {
  const out: TodoList[] = [], seen = new Set<string>();
  const raw = data?.projects;
  const ps = Array.isArray(raw) ? (raw as { todos?: TodoList[] }[]) : [];
  for (const p of ps) for (const t of p.todos ?? []) if (t && !seen.has(t.pkey)) { seen.add(t.pkey); out.push(t); }
  return out;
}
/** 每個 registry 列的 gates 攤平；session 對不到的丟掉（它已不在清單），等最久的在前。 */
export function gatesOf(data: StationData | null): GateItem[] {
  const by = new Map(sessionsOf(data).map((s) => [s.id, s]));
  const raw = data?.projects;
  const ps = Array.isArray(raw) ? (raw as { gates?: { session: string; stage: string; waitMs: number }[] }[]) : [];
  const out: GateItem[] = [], seen = new Set<string>();
  for (const p of ps) for (const g of p.gates ?? []) {
    const s = by.get(g.session);
    if (!s?.pkey || seen.has(g.session)) continue;
    seen.add(g.session);
    out.push({ session: g.session, stage: g.stage, waitMs: g.waitMs, pkey: s.pkey, task: s.task ?? null });
  }
  return out.sort((a, b) => b.waitMs - a.waitMs);
}

export function rowsOf(data: StationData | null, days: number, now: number): ProjectRow[] {
  const fromDay = dayBack(now, days - 1), from = dayStart(now) - (days - 1) * DAY;
  const by = new Map<string, ProjectRow>();
  const at = (pkey: string) => by.get(pkey) ?? by.set(pkey, { pkey, name: nameOf(pkey), usd: 0, landed: 0, toLand: [], cpl: null, dtl: null,
    blockedOldest: null, overdue: 0, todo: 0, gates: [], run: null, runs: 0, last: 0 }).get(pkey)!;
  for (const s of sessionsOf(data)) {
    if (!s.pkey) continue;
    const r = at(s.pkey);
    for (const x of s.days ?? []) if (x && typeof x.usd === 'number' && x.day && x.day >= fromDay) r.usd += x.usd;
    const up = msOf(s.updated), st = msOf(s.started);
    if (s.stage === 'land' && s.state === 'down' && up >= from && up <= now) { r.landed++; if (Number.isFinite(st) && up >= st) r.toLand.push((up - st) / DAY); }
    if (s.state === 'live') { r.runs++; if (!r.run || lastOf(s) > lastOf(r.run)) r.run = s; }
    r.last = Math.max(r.last, lastOf(s));
  }
  for (const g of gatesOf(data)) at(g.pkey).gates.push(g);
  for (const t of todoListsOf(data)) {
    const r = at(t.pkey);
    for (const x of t.open ?? []) {
      r.todo++;
      if (x.due) r.overdue++;
      const age = x.state === 'blocked' ? ageOf(x.stamp, now) : null;
      if (age !== null && (r.blockedOldest === null || age > r.blockedOldest)) r.blockedOldest = age;
    }
  }
  return [...by.values()].map((r) => ({ ...r, usd: r2(r.usd), cpl: r.landed ? r2(r.usd / r.landed) : null, dtl: median(r.toLand) }));
}

/** 最急的在上面：關卡數 → 到期數 → 最久 Blocked → 花費（mockup-projects.html sorted）。 */
export const byNeed = (a: ProjectRow, b: ProjectRow) =>
  b.gates.length - a.gates.length || b.overdue - a.overdue || (b.blockedOldest ?? -1) - (a.blockedOldest ?? -1) || b.usd - a.usd;

/** 每一站頭尾都有計時的停留：做事與等你各取中位。 */
export function stageMedians(list: Run[]) {
  const by: Record<string, { work: number; wait: number }[]> = {};
  for (const s of list) {
    for (const x of s.stages ?? []) {
      if (!x || typeof x.from !== 'number' || typeof x.to !== 'number' || !(x.to > x.from)) continue;
      const wait = Math.min(Math.max(x.waited ?? 0, 0), x.to - x.from);
      (by[x.stage] ??= []).push({ work: x.to - x.from - wait, wait });
    }
  }
  return ROUTE.filter((g) => by[g]).map((g) => ({ g, n: by[g].length, work: median(by[g].map((x) => x.work)) ?? 0, wait: median(by[g].map((x) => x.wait)) ?? 0 }));
}

export type Kpis = {
  gates: number; gateOldest: number | null; gateProj: number; overdue: number; dueProj: number; blockedOldest: number | null;
  landed: number; usd: number; cpl: number | null; dtl: number | null; sparkLand: number[]; sparkCpl: number[];
};
/** 四塊 KPI：關卡與到期跨專案加總；走勢線讀 H2 的 series（近 14 天），每件花費是當天花費除以當天落地。 */
export function kpisOf(rows: ProjectRow[], data: StationData | null): Kpis {
  const gates = rows.flatMap((r) => r.gates), landed = rows.reduce((n, r) => n + r.landed, 0), usd = r2(rows.reduce((n, r) => n + r.usd, 0));
  const s = (data?.series ?? null) as { landed?: number[]; usd?: number[] } | null;
  const sl = s?.landed ?? [], su = s?.usd ?? [];
  return {
    gates: gates.length, gateOldest: gates.length ? Math.max(...gates.map((g) => g.waitMs)) : null, gateProj: rows.filter((r) => r.gates.length).length,
    overdue: rows.reduce((n, r) => n + r.overdue, 0), dueProj: rows.filter((r) => r.overdue).length,
    blockedOldest: rows.reduce<number | null>((m, r) => (r.blockedOldest === null ? m : Math.max(m ?? 0, r.blockedOldest)), null),
    landed, usd, cpl: landed ? r2(usd / landed) : null, dtl: median(rows.flatMap((r) => r.toLand)),
    sparkLand: sl, sparkCpl: sl.map((n, i) => (n ? r2((su[i] ?? 0) / n) : 0)),
  };
}

const PERIODS = [7, 30, 90];
const PHONE = '(max-width: 640px)';
/** 640px 以下一次只畫一張卡（mockup ?frame=phone 的 proj-tabs）；寬螢幕三張都在，SegTabs 自己藏起來。 */
function usePhone() {
  const [on, setOn] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const m = window.matchMedia(PHONE);
    const f = () => setOn(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return on;
}

function Need({ r }: { r: ProjectRow }) {
  const c = [];
  if (r.gates.length) c.push(<span key="g" className="pj-chip" data-tone="wait">{r.gates.length} 個關卡</span>);
  if (r.overdue) c.push(<span key="d" className="pj-chip" data-tone="stop">{r.overdue} 條到期</span>);
  if (r.blockedOldest !== null) c.push(<span key="b" className="pj-chip">Blocked {r.blockedOldest ? r.blockedOldest + ' 天' : '今天起'}</span>);
  return c.length ? <span className="pj-need">{c}</span> : <span className="pj-zero">沒有</span>;
}

function ListRow({ r, on }: { r: ProjectRow; on: boolean }) {
  const Icon = r.gates.length ? Pause : r.overdue ? Clock : r.blockedOldest !== null ? Hourglass : null;
  const why = r.gates.length ? '有關卡等你：' : r.overdue ? '有 TODO 到期：' : r.blockedOldest !== null ? '有 Blocked 的 TODO：' : '沒有要你處理的：';
  return (
    <tr data-pkey={r.pkey} data-need={r.gates.length ? 'wait' : r.overdue ? 'stop' : undefined} aria-current={on ? 'true' : undefined}>
      <th scope="row" className="pj-c-name">
        <a className="pj-open" href={hrefOf('projects', r.pkey)} data-action="open-project" aria-current={on ? 'true' : undefined}>
          <span className="pj-ic" aria-hidden="true">{Icon && <Icon />}</span><span className="sr-only">{why}</span>
          <span className="pj-name" dir="auto">{r.name}</span>
          <code className="pj-path" dir="ltr" title={r.pkey}>{mid(r.pkey)}</code>
        </a>
      </th>
      <td data-label="要你處理"><Need r={r} /></td>
      <td className="pj-num" data-label="落地">{r.landed ? r.landed : <span className="pj-zero">0</span>}</td>
      <td className="pj-num" data-label="落地天數">{r.dtl === null ? <Missing /> : Math.round(r.dtl * 10) / 10 + ' 天'}</td>
      <td className="pj-num" data-label="每件">{r.cpl === null ? <Missing /> : fmtUsd(r.cpl)}</td>
    </tr>
  );
}

function Detail({ r, data, now, openGate, pane }: { r: ProjectRow; data: StationData | null; now: number; openGate(id: string): void; pane: string | null }) {
  const med = Object.fromEntries(stageMedians(sessionsOf(data).filter((s) => s.pkey === r.pkey)).map((m) => [m.g, m.wait]));
  const todos = todoListsOf(data).filter((t) => t.pkey === r.pkey).flatMap((t) => t.open ?? []).sort(todoOrder);
  return (
    <div data-block="proj-detail" className="pj-detail" aria-live="polite" aria-label={r.name + ' 的關卡與 TODO'} hidden={pane === 'list'}>
      <p className="pj-dh">
        <span className="pj-dn" dir="auto">{r.name}</span><code className="pj-path" dir="ltr">{r.pkey}</code>
        <span>花費 <span className="tabular-nums">{fmtUsd(r.usd)}</span></span><span>最後動靜 {sinceLabel(r.last, now) ?? <Missing />}</span>
      </p>
      <div data-pane="gates" hidden={pane !== null && pane !== 'gates'}><ToolCard title="關卡" block="proj-gates" count={r.gates.length} more={hrefOf('now')} scroll>
        {r.gates.length ? (
          <ul className="pj-rows" aria-label="這個專案等你回答的關卡，等最久的在上面">{r.gates.slice(0, 5).map((g, i) => {
            const task = g.task || '未命名的任務';
            return (
              <li key={g.session} className="pj-row" data-need="wait">
                <Pause className="pj-ic" aria-hidden="true" />
                <span className="pj-main"><span className="pj-t" dir="auto">{task}</span>
                  <span className="pj-meta"><span className="pj-stage">{g.stage}</span><span>{med[g.stage] !== undefined ? '這站中位等 ' + waitOf(med[g.stage]) : '這站還沒有中位'}</span></span></span>
                <span className="pj-v"><span className="sr-only">等了 </span>{waitOf(g.waitMs)}</span>
                <Button size="sm" variant={i === 0 ? 'default' : 'outline'} data-action="answer" onClick={() => openGate(g.session)}>回答<span className="sr-only">「{task}」</span></Button>
              </li>
            );
          })}</ul>
        ) : (
          <p className="pj-empty">沒有在等你的關卡。{r.run ? <a href={hrefOf('session', r.run.id)}>{r.runs} 個 session 在跑</a> : '現在沒有 session 在跑。'}</p>
        )}
      </ToolCard></div>
      <div data-pane="todos" hidden={pane !== null && pane !== 'todos'}><ToolCard title="TODO" block="proj-todos" count={r.todo} more={hrefOf('projects', r.pkey, 'todo')} scroll>
        {todos.length ? (
          <ul className="pj-rows" aria-label="這個專案開著的 TODO：到期的在前，再來是 Blocked、待決定、Ready、Watch">{todos.slice(0, 5).map((x, i) => {
            const t = todoTone(x, now);
            return (
              <li key={x.id ?? i} className="pj-row pj-row-todo" data-need={t.tone || undefined}>
                {x.id ? <a className="pj-t" href={hrefOf('projects', r.pkey, 'todo', x.id)} data-action="open-todo" dir="auto">{plain(x.title)}</a> : <span className="pj-t" dir="auto">{plain(x.title)}</span>}
                {x.id && <code className="pj-id" title={x.id}>{x.id}</code>}
                <span className="pj-v">{t.text}</span>
              </li>
            );
          })}</ul>
        ) : (
          <p className="pj-empty">這個專案沒有開著的 TODO。在專案裡用 node scripts/todo.js new 記一條，就會排在這裡。</p>
        )}
      </ToolCard></div>
    </div>
  );
}

export function Projects({ data, load, now, route, go, openGate }: PageProps) {
  const [days, setDays] = useState(30);
  const rows = useMemo(() => rowsOf(data, days, now).sort(byNeed), [data, days, now]);
  const pick = route.parts[0] ?? null;
  const sel = pick ? rows.find((r) => r.pkey === pick) ?? null : rows[0] ?? null;
  const todoId = route.parts[1] === 'todo' ? route.parts[2] ?? null : null;
  const k = kpisOf(rows, data);
  const ask = rows.filter((r) => r.gates.length || r.overdue);
  const items = ask.slice(0, 3).map((r) => ({
    text: r.name + '：' + [r.gates.length ? r.gates.length + ' 個關卡' : '', r.overdue ? r.overdue + ' 條到期' : ''].filter(Boolean).join(' · '),
    href: hrefOf('projects', r.pkey), action: 'open-project',
  }));
  if (ask.length > 3) items.push({ text: '另 ' + (ask.length - 3) + ' 個專案在表上', href: hrefOf('projects'), action: 'open-project' });
  const dtl = k.dtl === null ? '—' : Math.round(k.dtl * 10) / 10 + ' 天';
  // 手機分頁：沒選專案是專案表；選了專案切到它的關卡，沒有關卡就切到 TODO（mockup 的 openProject）。
  const phone = usePhone();
  const [tab, setTab] = useState<string | null>(null);
  useEffect(() => { setTab(null); }, [pick, route.parts[1]]);
  const auto = !pick ? 'list' : route.parts[1] === 'todo' || !sel?.gates.length ? 'todos' : 'gates';
  const pane = phone ? tab ?? auto : null;
  const off = (key: string) => pane !== null && pane !== key;

  return (
    <div data-block="projects-page" className="pj-page">
      <h1 className="sr-only">專案</h1>
      <div data-block="proj-ask"><AskBanner items={items} empty="沒有要你處理的：沒有關卡在等你，也沒有到期的 TODO。" /></div>
      <div data-block="proj-kpi" className="pj-kpis" aria-label="專案的四個數字：等你的關卡、到期的 TODO、落地件數、每件花費">
        <KpiTile label="等你的關卡" value={k.gates + ' 個'} tone={k.gates ? 'warn' : undefined} emphasis={k.gates > 0}
          sub={k.gates ? '最久 ' + waitOf(k.gateOldest ?? 0) + ' · 在 ' + k.gateProj + ' 個專案' : '沒有關卡在等你'} />
        <KpiTile label="到期的 TODO" value={k.overdue + ' 條'} tone={k.overdue ? 'bad' : undefined}
          sub={(k.overdue ? '在 ' + k.dueProj + ' 個專案' : '沒有到期的 TODO') + (k.blockedOldest !== null ? ' · Blocked 最久 ' + k.blockedOldest + ' 天' : '')} />
        <KpiTile label={'落地 近 ' + days + ' 天'} value={k.landed + ' 件'} sub={'開始到落地中位 ' + dtl + ' · 線：近 14 天'} spark={k.sparkLand} />
        <KpiTile label={'每件花費 近 ' + days + ' 天'} value={k.cpl === null ? '—' : fmtUsd(k.cpl)} sub={'共 ' + fmtUsd(k.usd) + ' · 線：近 14 天'} spark={k.sparkCpl} />
      </div>
      <SegTabs block="proj-tabs" active={pane ?? auto} onPick={setTab}
        tabs={[{ key: 'list', label: '專案', count: rows.length }, { key: 'gates', label: '關卡', count: sel?.gates.length ?? 0 }, { key: 'todos', label: 'TODO', count: sel?.todo ?? 0 }]} />
      <div data-block="proj-body" className="pj-md">
        <div data-pane="list" hidden={off('list')}><ToolCard title="專案" block="proj-list" count={rows.length} scroll>
          <div className="pj-tools">
            <span className="pj-period" role="group" aria-label="區間：落地、每件與花費都用這段天數">
              {PERIODS.map((n) => <button key={n} type="button" data-action="period" data-pj-p={n} aria-pressed={days === n} onClick={() => setDays(n)}>{n} 天</button>)}
            </span>
            <span className="tabular-nums text-muted-foreground">{dayBack(now, days - 1).slice(5)} – {dayOf(now).slice(5)}</span>
          </div>
          {days > 30 && <p className="pj-note" data-note90>花費只記得近 30 天左右：更早的算不到花費，落地照算。</p>}
          <BlockState load={load} empty={rows.length === 0} emptyText="還沒有專案有 session 或 TODO。在任一個專案資料夾開 Claude Code 跑 /fankeel，那個專案就會出現在這裡。">
            <table className="pj-table">
              <caption className="sr-only">每個專案要你處理的事（關卡、到期、Blocked）與近 {days} 天的落地、落地天數（開始到落地的中位）與每件花費；最急的排在最上面，點專案名在右欄看它的關卡與 TODO</caption>
              <thead><tr><th scope="col">專案</th><th scope="col">要你處理</th><th scope="col" className="pj-num">落地</th><th scope="col" className="pj-num">落地天數</th><th scope="col" className="pj-num">每件</th></tr></thead>
              <tbody>{rows.map((r) => <ListRow key={r.pkey} r={r} on={r.pkey === sel?.pkey} />)}</tbody>
            </table>
          </BlockState>
        </ToolCard></div>
        {pick && !sel ? (
          <section data-block="proj-detail" data-state="empty" className="pj-detail" hidden={pane === 'list'}>
            <p className="pj-dn">找不到這個專案</p>
            <p className="pj-empty">沒有 session 也沒有 TODO 清單屬於 <code className="pj-path" dir="ltr">{pick}</code>：資料夾可能搬走或改名了。在左邊的專案表挑一個。</p>
          </section>
        ) : sel && route.parts[1] === 'todo' ? (
          <div data-pane="todos" hidden={off('todos')}><ProjectTodos pkey={sel.pkey} lists={todoListsOf(data).filter((t) => t.pkey === sel.pkey)} todoId={todoId} go={go} /></div>
        ) : sel ? (
          <Detail r={sel} data={data} now={now} openGate={openGate} pane={pane} />
        ) : null}
      </div>
    </div>
  );
}
```

4. Write the stylesheet. Replace all of `station-ui/src/components/Projects.css` with:

```css
/* station-ui/src/components/Projects.css — F5 專案頁（mockup-projects.html：proj-kpi、proj-body、proj-list、proj-detail、proj-gates、proj-todos）
   與右欄的全部 TODO、TODO 面板；卡框、標題列、KPI 磚是 Dash.tsx 的，這裡只排版與列；間距 4/8/16/24/32。 */
.pj-page { display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; }
.pj-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.pj-md { display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 16px; align-items: start; min-block-size: 0; }
.pj-detail, .pp-all { display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; }
/* 手機分頁藏起來的卡：hidden 要贏過上面的 display: flex。 */
.pj-md [hidden], .pj-md[hidden] { display: none; }
@media (max-width: 1100px) { .pj-md { grid-template-columns: minmax(0, 1fr); } .pj-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
.pj-tools { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; font-size: 13px; }
.pj-period { display: inline-flex; gap: 4px; padding: 4px; border-radius: 8px; background: var(--muted); }
.pj-period button { min-block-size: 32px; padding-inline: 8px; border-radius: 6px; color: var(--muted-foreground); transition: color 150ms ease-out, background-color 150ms ease-out; }
.pj-period button:hover { color: var(--foreground); } .pj-period button[aria-pressed="true"] { background: var(--background); color: var(--foreground); }
.pj-period button:focus-visible, .pj-open:focus-visible, a.pj-t:focus-visible, .pp-tab:focus-visible, .pp-todo:focus-visible { outline: 2px solid var(--ring); outline-offset: -2px; }
.pj-note, .pj-empty { margin: 0; font-size: 13px; color: var(--muted-foreground); }
.pj-table { inline-size: 100%; border-collapse: collapse; font-size: 13px; }
.pj-table th, .pj-table td { padding: 8px; border-block-end: 1px solid var(--border); vertical-align: middle; text-align: start; }
.pj-table thead th { font-size: 12px; font-weight: 500; color: var(--muted-foreground); white-space: nowrap; } .pj-table tbody th { font-weight: 400; }
.pj-table .pj-num { text-align: end; white-space: nowrap; font-variant-numeric: tabular-nums; }
.pj-table tr[aria-current="true"] { background: var(--muted); }
.pj-open { display: grid; grid-template-columns: 16px minmax(0, 1fr); grid-template-areas: "i n" ". p"; gap: 0 8px; min-block-size: 24px; min-inline-size: 0; }
.pj-open:hover .pj-name, a.pj-t:hover { text-decoration: underline; text-underline-offset: 4px; }
.pj-ic { grid-area: i; inline-size: 16px; block-size: 16px; flex-shrink: 0; } .pj-ic svg { inline-size: 16px; block-size: 16px; }
.pj-name { grid-area: n; font-weight: 600; overflow-wrap: anywhere; }
.pj-path, .pj-id, .pj-stage, .pp-todo-id, .pp-code { font-family: var(--font-mono); font-size: 12px; overflow-wrap: anywhere; }
.pj-path { grid-area: p; color: var(--muted-foreground); }
.pj-need { display: flex; flex-wrap: wrap; gap: 4px; }
.pj-chip { display: inline-flex; align-items: center; padding-inline: 8px; border-radius: 999px; border: 1px solid var(--border); font-size: 12px; white-space: nowrap; font-variant-numeric: tabular-nums; }
.pj-chip[data-tone="wait"] { background: var(--primary); color: var(--primary-foreground); border-color: transparent; }
.pj-chip[data-tone="stop"] { border-color: var(--destructive); color: var(--destructive); }
.pj-zero, .pj-meta, .pj-v, .pj-id, .pp-gap dt, .pp-file dt { color: var(--muted-foreground); }
.pj-dh { margin: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 16px; font-size: 13px; color: var(--muted-foreground); }
.pj-dn { margin: 0; font-size: 16px; font-weight: 600; color: var(--foreground); overflow-wrap: anywhere; }
.pj-rows { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.pj-row { display: grid; grid-template-columns: 16px minmax(0, 1fr) auto auto; align-items: center; gap: 8px; padding-block: 8px; border-block-end: 1px solid var(--border); font-size: 13px; }
.pj-row-todo { grid-template-columns: minmax(0, 1fr) auto auto; } .pj-row:last-child { border-block-end: 0; }
.pj-main { display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; }
.pj-t { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 500; } a.pj-t { display: block; min-block-size: 24px; line-height: 24px; }
.pj-meta { display: flex; flex-wrap: wrap; gap: 4px 8px; font-size: 12px; }
.pj-v { white-space: nowrap; font-variant-numeric: tabular-nums; }
.pj-row[data-need="wait"] .pj-v { color: var(--foreground); font-weight: 600; } .pj-row[data-need="stop"] .pj-v { color: var(--destructive); font-weight: 600; }
.pp-lists-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px 16px; font-size: 13px; }
.pp-link { display: inline-flex; align-items: center; gap: 4px; min-block-size: 24px; color: var(--primary); font-weight: 600; text-decoration: underline; text-underline-offset: 4px; }
.pp-link svg, .pp-todo-due svg { inline-size: 14px; block-size: 14px; flex-shrink: 0; }
.pp-tablist { display: flex; flex-wrap: wrap; gap: 4px; border-block-end: 1px solid var(--border); }
.pp-tab { min-block-size: 32px; padding-inline: 8px; font-size: 13px; border-block-end: 2px solid transparent; transition: background-color 150ms ease-out; }
.pp-tab:hover, a.pp-todo:hover { background: color-mix(in oklch, var(--muted) 60%, transparent); } .pp-tab:active, a.pp-todo:active { background: var(--muted); }
.pp-tab[aria-selected="true"] { border-block-end-color: var(--foreground); font-weight: 600; }
.pp-tab-n, .pp-todo-id, .pp-todo-gap, .pp-todo-due { color: var(--sd-muted-ink); } .pp-tab-due { margin-inline-start: 4px; font-size: 12px; font-weight: 600; }
.pp-scroll { max-block-size: calc(100dvh - 24rem); overflow-y: auto; overscroll-behavior: contain; }
.pp-todos { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.pp-todo { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "t i" "g s"; gap: 4px 16px; padding: 8px; border-block-end: 1px solid var(--border); transition: background-color 150ms ease-out; }
.pp-todo-title { grid-area: t; font-weight: 500; overflow-wrap: anywhere; }
.pp-todo-id { grid-area: i; justify-self: end; text-align: end; } .pp-todo-gap { grid-area: g; font-size: 13px; min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pp-todo-due { grid-area: s; justify-self: end; display: inline-flex; align-items: center; gap: 4px; font-size: 12px; white-space: nowrap; } .pp-todo-due.is-due { color: var(--foreground); font-weight: 600; }
.pp-code, .pp-state { background: var(--muted); padding-inline: 4px; } .pp-state, .pp-gap-risk dd { font-weight: 600; }
.pp-panel { max-block-size: calc(100dvh - 20rem); overflow-y: auto; overscroll-behavior: contain; min-inline-size: 0; background: var(--card); color: var(--card-foreground); border: 1px solid var(--border); border-radius: 10px; }
.pp-panel-in { display: flex; flex-direction: column; gap: 24px; padding: 24px 24px 0; } .pp-panel-head, .pp-body { display: flex; flex-direction: column; gap: 8px; }
.pp-panel-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; font-size: 12px; }
.pp-panel-nav { margin-inline-start: auto; display: flex; flex-wrap: wrap; align-items: center; gap: 4px; } .pp-panel-pos { margin-inline-end: 8px; white-space: nowrap; }
.pp-title-row { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 8px 24px; }
.pp-panel-title { flex: 1 1 20rem; min-inline-size: 0; margin: 0; font-size: 18px; font-weight: 600; overflow-wrap: anywhere; max-inline-size: 60ch; }
.pp-panel-title:focus { outline: none; } .pp-panel-title:focus-visible { outline: 2px solid var(--ring); outline-offset: 4px; }
.pp-copy { display: flex; flex-direction: column; align-items: flex-end; gap: 4px; }
.pp-copy-said { font-size: 12px; max-inline-size: 20rem; text-align: end; overflow-wrap: anywhere; } .pp-copy-said:empty { display: none; }
.pp-cond { margin: 0; display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 13px; }
.pp-gap { margin: 0; border-block: 1px solid var(--border); } .pp-gap > div + div { border-block-start: 1px solid var(--border); }
.pp-gap > div { display: grid; grid-template-columns: 6rem minmax(0, 1fr); gap: 16px; padding-block: 8px; } .pp-gap dt { font-size: 12px; }
.pp-gap dd, .pp-desc, .pp-body-text p { margin: 0; line-height: 1.7; max-inline-size: 65ch; overflow-wrap: anywhere; }
.pp-body-text { display: flex; flex-direction: column; gap: 16px; } .pp-panel-foot { padding-block: 16px 24px; border-block-start: 1px solid var(--border); }
.pp-file { margin: 0; display: flex; flex-direction: column; gap: 4px; font-size: 12px; } .pp-file > div { display: flex; gap: 8px; min-inline-size: 0; }
.pp-file dt { inline-size: 2.5rem; flex-shrink: 0; } .pp-file dd { margin: 0; min-inline-size: 0; }
/* The page controls are plain elements, not buttonVariants (which carries pointer-coarse:h-11), so their 44px is set here. */
@media (pointer: coarse) { .pj-period button, .pj-open, a.pj-t, .pp-tab, .pp-link, a.pp-todo { min-block-size: 44px; align-items: center; } }
/* 412px: the 5-column table does not fit, so each project becomes a card — name first, then labelled values. */
@media (max-width: 520px) {
  .pj-table, .pj-table tbody, .pj-table tr, .pj-table th, .pj-table td { display: block; }
  .pj-table thead { position: absolute; inline-size: 1px; block-size: 1px; overflow: hidden; clip-path: inset(50%); }
  .pj-table tr { padding-block: 8px; border-block-end: 1px solid var(--border); }
  .pj-table th, .pj-table td { border-block-end: 0; padding: 4px 8px; }
  .pj-table td { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .pj-table td::before { content: attr(data-label); color: var(--muted-foreground); font-size: 12px; white-space: nowrap; }
}
```

5. Run it and watch it pass.

```
cd station-ui && npx vitest run src/components/Projects.test.tsx src/components/Project.test.tsx src/components/TodoPanel.test.tsx
```

6. Commit: `feat(station-ui): projects page is one master-detail page — urgent first, gates and TODO on the right`.

## Coverage

| promise | task |
|---|---|
| F5 guest 找最急的專案：專案 → 列 → 專案細節 (2)；largest block 專案表；done when 右欄顯示該專案 TODO 與關卡 | Task 2 |
| removed screens: projects 與 project 併成主從的「專案」 | Task 2（頁）、Task 1（`Project.tsx` 只剩右欄的全部 TODO） |
| 專案頁要知道：哪個專案最急（關卡、Blocked、到期 TODO）、各專案落地速度與每件花費 | Task 2（`byNeed`、表的「要你處理／落地／落地天數／每件」） |
| When 想知道哪個專案卡住，guest wants to 看各專案的關卡、Blocked、到期 TODO，so that 先處理最急的。 | Task 2 |
| mockup proj-ask：一條「要你做的事」，關卡與到期依專案，最多三個，其餘說個數；沒有就「沒有要你處理的」 | Task 2 |
| mockup proj-kpi：等你的關卡、到期的 TODO、落地、每件花費四塊，後兩塊帶走勢線 | Task 2（`kpisOf`，走勢線讀 H2 `series`） |
| mockup proj-list：區間 7／30／90 天，最急的在上面，長路徑從中間截 | Task 2（`mid`） |
| mockup proj-gates：等最久的在上面，第一個「回答」實心，最多 5 列，「看全部」到「現在」 | Task 2 |
| mockup proj-todos：到期 → Blocked → 待決定 → Ready → Watch，最多 5 條，「看全部」開這個專案的全部 TODO | Task 1（`todoOrder`、`todoTone`、`ProjectTodos`）、Task 2（卡） |
| Data per screen 專案：typical 6，extreme 路徑 70 字、TODO 43，1 / 12 | Task 2（`mid`、卡內捲 `scroll`、`ToolCard` 最多 5 列） |
| Review fixes: 要你做的事 one look on every page … sessions, spend, projects follow it | Task 2（用 K 的 `AskBanner`） |
| mockup 手機 proj-tabs（design §1 手機用分頁切換區塊）：KPI 兩欄兩列，`SegTabs` 切「專案｜關卡｜TODO」，一次一張；點專案切到它的關卡，沒有關卡切到 TODO | Task 2（`usePhone`、`data-pane` 的 `hidden`、K 的 `SegTabs`；表在 520px 以下疊成卡） |
