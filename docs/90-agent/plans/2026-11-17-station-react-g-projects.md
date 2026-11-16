---
status: design-intent
last_verified: 2026-11-17
---

# G projects — 專案清單、專案頁與 TODO 面板（F6）Implementation Plan

**Goal:** 在 station-ui 寫出 F6 的三個畫面：`#/projects` 專案清單、`#/p/<pkey>` 專案頁、`#/p/<pkey>/todo/<id>` 時取代右欄的 TODO 面板，按 `data-action="open-todo"` 後面板顯示該條全文。
**Architecture:** 三個元件都吃 A 組的 `PageProps`，資料全部從 `data`（`window.STATION`）算：`Projects.tsx` 放專案列的純函式 `rowsOf`（`assets/station/projects-page.js:108` 的同一條）與清單頁；`TodoPanel.tsx` 只吃 props 畫一條 TODO；`Project.tsx` 畫頭、六格 KPI、TODO 分頁清單，右欄是 rail，路由帶 todo id 時換成 `TodoPanel`。三頁的樣式在 `Projects.css`，由 `Projects.tsx` import。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`tsc --noEmit`）、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、lucide-react 1.72.0、tailwindcss 4.3.5（`station-ui/package.json`）。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- 依賴：`station-ui/package.json` 只有 `devDependencies`，這組不加任何套件（CONTRIBUTING.md「Maintenance — no new dependency」）。icon 只用已裝的 `lucide-react` 1.72.0。
- 指令：`station-ui/package.json` 的 `"check": "tsc --noEmit"`、`"test": "vitest run"`；實作者只跑自己的測試檔：`cd station-ui && npx vitest run src/components/<File>.test.tsx`，task 結束前再跑 `cd station-ui && npm run check`。這組結束時 station-ui 的 `npm run check` 與 `npm test` 都要綠。
- vitest：`environment: 'jsdom'`、`setupFiles: ['./src/vitest-setup.ts']`、`include: ['src/**/*.test.tsx']`（`station-ui/vite.config.ts:61-65`）；setup 已補 `scrollIntoView`、`matchMedia`、`ResizeObserver`，並在每個測試後 `cleanup()`（`station-ui/src/vitest-setup.ts`）。
- TypeScript：`strict: true`、`jsx: react-jsx`、`allowJs: true`、`paths: { "@/*": ["./src/*"] }`（`station-ui/tsconfig.json`）。`.js` 檔用 `@/lib/model.js` 這種帶副檔名的寫法 import（`Home.tsx:7`），`.ts` 檔不帶（`@/lib/route`）。
- 不重建 `assets/station-v2/`：只有 W 組 build。這組不改 `App.tsx`、`Shell.tsx`、`model.js`、`index.css`（A 組的檔），也不改 `lib/station.js`（TODO 資料形狀照 `lib/station.js:417-453` `todoOf`，伺服端不動）。
- 舊頁 `assets/station/projects-page.js`、`assets/station/project-page.js` 只讀來對照功能（index 的「舊頁原始碼」列）。
- 頁面樣式放 `station-ui/src/components/Projects.css`，由元件 import，不改 `index.css`（index 的 `index.css` 列）；共用的 `.sd-scroll` 與 token `--sd-muted-ink`、`--sd-ok` 由 A 組定義在 `index.css`。
- 間距只用 4/8/16/24/32（`station-ui/src/components/ui/button.tsx:7-9`、mockup 的 `f6.css:1`）；連結與按鈕至少 24px 高（mockup-review round 2 a11y 6）；缺值是 `Missing`（灰色破折號、`aria-label="沒有資料"`，`BlockState.tsx:8`），不是 0。
- 每個資料區塊的載入、錯誤、空狀態走既有的 `BlockState`（`station-ui/src/components/BlockState.tsx:17`），不另寫一套。
- 畫面文字寫繁體中文，照 mockup-F6 的字；檔頭第一行是 `// station-ui/src/components/<File>.tsx — <它是什麼>`（`Home.tsx:1`）。
- 任務類別 architectural：`dispatchFor`（`lib/profile.js:498`）把底線抬到 `opus`、`high`。
- 只回報真的跑過的檢查（CONTRIBUTING.md `## Pull requests`）。

## Risks

- A 組的 `hrefOf('project', pkey, 'todo')`（沒有 id）在 `parseRoute` 裡不在 hash 對照表上，可能被當成 home — 會打到 Task 2（清單上 TODO 數的連結）與 Task 3（打開清單）— Task 2 的 open-todo 測試斷言 `parseRoute(hrefOf('project', FK, 'todo'))` 回 `{ page: 'project', parts: [FK, 'todo'] }`，實作前先單獨跑這一行；不成立就把連結改成 `hrefOf('project', pkey)`，並在回報裡說要 A 補這一格。
- pkey 是 `F:\ymlab\fankeel` 這種含 `\` 與 `:` 的路徑，`hrefOf` 怎麼編碼由 A 決定 — Task 2、Task 3 — 測試一律用 `hrefOf(...)` 本身與 `parseRoute(hrefOf(...))` 的往返比對，不寫死網址字串。
- 舊專案頁的「分析」分頁（五個角度，`projects-page.js:227-332`）mockup 只留一個連結，index 的路由表沒有 `#/projects/analysis/…`，也沒有哪一組接 — 不打到這組的 task — 這組不畫分析分頁；X 刪舊頁前要有人決定它去哪，plan session 在 gate 前提出。
- mockups.md 說面板的「連結」欄（TODO 檔 front matter 的 `link:`）`todoOf` 沒有；index 定案改成 `folder + '/' + id + '.md'`，不補伺服端 — Task 1 — 面板只畫「檔案」與「記下」兩列，沒有「連結」列。
- 這個 checkout 沒有裝 `station-ui/node_modules`，`Pause`、`Clock`、`CircleAlert`、`ChevronRight`、`ChevronUp`、`ChevronDown`、`X`、`Copy` 這幾個 lucide 名字沒有實際 import 過 — Task 1、2、3 — 各 task 的 `npm run check` 若說某個名字不存在，換成同一個 icon 的 `<Name>Icon` 別名（`ui/command.tsx:16` 用的是 `SearchIcon`）。
- `GateDrawer` 開著時按 Escape，專案頁的 Escape（關面板）也會收到 — Task 3 — 監聽器先看 `document.querySelector('[role="dialog"]')`，有對話框就不關面板。

## Task 1: TodoPanel — 一條 TODO 的全文面板

**Flows:** F6

**Files:**
- Modify: `station-ui/src/components/TodoPanel.tsx` — 新檔：`TodoEntry` 型別、`STATES`、`SNAME`、`plain`、`Due`、`TodoPanel`
- Test: `station-ui/src/components/TodoPanel.test.tsx`
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `variant`、`size`、`asChild`
- Read: `station-ui/src/lib/model.js` — `dayOf(ms)` 本地日期
- Read: `lib/station.js` — `todoOf`（`:417-453`）一條 open entry 的欄位
- Read: `.fankeel/build/task-20261116T163417/scratch/f6/r.js` — mockup 的 `R.panel`、`R.body`、`R.inline`（`:166-195`）
- Read: `.fankeel/build/task-20261116T163417/scratch/f6/f6-page.js` — 複製、上一條／下一條、Escape 的行為（`:74-119`）

**Interfaces:**
- Consumes: `dayOf(ms: number): string`（`@/lib/model.js`）；`Button`（`@/components/ui/button`）
- Produces: `TodoEntry`、`STATES`、`SNAME`、`plain`、`Due`、`TodoPanel` — `export type TodoEntry = { id: string | null; label?: string; title: string; description?: string; state: string; condition?: string; stamp?: string; body?: string; gap?: { now: string; gap: string; cost: string } | null; due?: boolean; dueAt?: number | null }`；`export const STATES: readonly ['ready', 'decision', 'blocked', 'watch']`；`export const SNAME: Record<string, string>`；`export const plain(s?: string | null): string`；`export function Due(props: { entry: TodoEntry; full?: boolean }): JSX.Element | null`；`export function TodoPanel(props: { id: string; entry: TodoEntry | null; folder: string | null; closeHref: string; index: number; count: number; onStep(dir: -1 | 1): void; clipboard?: Pick<Clipboard, 'writeText'> }): JSX.Element`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test.

In `station-ui/src/components/TodoPanel.test.tsx`, write:

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { TodoPanel, type TodoEntry } from './TodoPanel';

const ENTRY: TodoEntry = {
  id: 'station-101', label: 'station', title: 'station v2｜**全套**功能還沒移植', description: '一行說明', state: 'ready',
  condition: '', stamp: '2026-11-16', body: '來源：survey 盤點\n要做：把 `assets/station/` 每頁搬到 React',
  gap: { now: '舊頁還在 /', gap: '每頁搬到 v2', cost: '兩套一起維護' }, due: false, dueAt: null,
};
function draw(over: Partial<Parameters<typeof TodoPanel>[0]> = {}) {
  const props = { id: 'station-101', entry: ENTRY, folder: 'F:/ymlab/fankeel/docs/90-agent/todo', closeHref: '#/p/x', index: 1, count: 3, onStep: vi.fn(), ...over };
  return { ...render(<TodoPanel {...props} />), props };
}

describe('TodoPanel', () => {
  it('shows the whole entry — the title without **, the gap rows, every body paragraph, the file — and focuses the title', () => {
    const { container } = draw();
    expect(container.querySelector('h2')?.textContent).toBe('station v2｜全套功能還沒移植');
    expect([...container.querySelectorAll('[data-block="todo-gap"] dt')].map((d) => d.textContent)).toEqual(['現在', '缺什麼', '不補會怎樣']);
    const paras = container.querySelectorAll('.pp-body-text p');
    expect(paras).toHaveLength(2);
    expect(paras[0].querySelector('b')?.textContent).toBe('來源：');
    expect(paras[1].querySelector('code')?.textContent).toBe('assets/station/');
    expect(screen.getByText('F:/ymlab/fankeel/docs/90-agent/todo/station-101.md')).toBeTruthy();
    expect(screen.getByText('2026-11-16')).toBeTruthy();
    expect(document.activeElement).toBe(container.querySelector('h2'));
  });
  it('prev is disabled on the first entry, next steps forward, and close links back', () => {
    const { container, props } = draw();
    expect((container.querySelector('[data-action="todo-prev"]') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(container.querySelector('[data-action="todo-next"]')!);
    expect(props.onStep).toHaveBeenCalledWith(1);
    expect(container.querySelector('[data-action="close-todo"]')?.getAttribute('href')).toBe('#/p/x');
    expect(container.querySelector('.pp-panel-pos')?.textContent).toBe('Ready 第 1 / 3 條');
  });
  it('copy writes the title and id and says so', async () => {
    const clipboard = { writeText: vi.fn(() => Promise.resolve()) };
    const { container } = draw({ clipboard });
    fireEvent.click(container.querySelector('[data-action="copy-todo"]')!);
    expect(clipboard.writeText).toHaveBeenCalledWith('station v2｜全套功能還沒移植（station-101）');
    expect(await screen.findByText('已複製：station v2｜全套功能還沒移植（station-101）')).toBeTruthy();
  });
  it('a refused clipboard says how to copy by hand', async () => {
    const { container } = draw({ clipboard: { writeText: vi.fn(() => Promise.reject(new Error('no'))) } });
    fireEvent.click(container.querySelector('[data-action="copy-todo"]')!);
    expect(await screen.findByText('瀏覽器擋下剪貼簿：選取上面的 id 自己複製。')).toBeTruthy();
  });
  it('an entry with no gap draws its description, one with no body says why', () => {
    const { container } = draw({ entry: { ...ENTRY, gap: null, body: '' } });
    expect(container.querySelector('[data-block="todo-gap"]')).toBeNull();
    expect(container.querySelector('.pp-desc')?.textContent).toBe('一行說明');
    expect(screen.getByText(/沒有 body/)).toBeTruthy();
  });
  it('an id the list no longer holds says so and links back', () => {
    const { container } = draw({ entry: null, id: 'gone-1' });
    expect(container.querySelector('[data-block="todo-panel"]')?.getAttribute('data-state')).toBe('empty');
    expect(container.querySelector('h2')?.textContent).toBe('找不到 gone-1');
    expect(container.querySelector('a[href="#/p/x"]')?.textContent).toBe('回 TODO 清單');
  });
});
```

2. Run it and watch it fail:

```sh
cd station-ui && npx vitest run src/components/TodoPanel.test.tsx
```

Expected: fails, `Failed to resolve import "./TodoPanel"`.

3. Write the implementation.

In `station-ui/src/components/TodoPanel.tsx`, write:

```tsx
// station-ui/src/components/TodoPanel.tsx — F6 的 TODO 面板（mockup-F6.html ?view=todo，data-block todo-panel）：專案頁開一條 TODO 時
// 取代右欄，畫該條全文、上一條／下一條、關閉與「複製標題與 id」。只吃 props，不自己讀資料；檔案路徑是 folder + '/' + id + '.md'。
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Copy, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { dayOf } from '@/lib/model.js';

/** lib/station.js todoOf 的一條 open entry。 */
export type TodoEntry = {
  id: string | null; label?: string; title: string; description?: string; state: string; condition?: string;
  stamp?: string; body?: string; gap?: { now: string; gap: string; cost: string } | null; due?: boolean; dueAt?: number | null;
};

export const STATES = ['ready', 'decision', 'blocked', 'watch'] as const;
export const SNAME: Record<string, string> = { ready: 'Ready', decision: '待決定', blocked: 'Blocked', watch: 'Watch' };
export const plain = (s?: string | null) => String(s ?? '').split('**').join('');

/** `code` 與 [字](網址) 畫成 code，其餘照字面。 */
function Inline({ text }: { text?: string | null }) {
  const parts = plain(text).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '`$1`').split(/`([^`]+)`/);
  return <>{parts.map((p, i) => (i % 2 ? <code key={i} className="pp-code">{p}</code> : p))}</>;
}

/** 一行一段；「標籤：」開頭的段落，標籤加粗。 */
function Body({ text }: { text: string }) {
  const paras = text.split('\n').map((p) => p.trim()).filter(Boolean);
  return (
    <div className="pp-body-text" dir="auto">
      {paras.map((p, i) => {
        const m = /^([^：:\s]{1,8})[：:](.*)$/.exec(p);
        return <p key={i}>{m ? <><b>{m[1]}：</b><Inline text={m[2]} /></> : <Inline text={p} />}</p>;
      })}
    </div>
  );
}

/** Blocked 條目到期的日子；到了就加粗並帶時鐘。 */
export function Due({ entry, full = false }: { entry: TodoEntry; full?: boolean }) {
  if (typeof entry.dueAt !== 'number') return null;
  const d = dayOf(entry.dueAt);
  return <span className={'pp-todo-due' + (entry.due ? ' is-due' : '')}>{entry.due && <Clock aria-hidden="true" />}<span className="tabular-nums">{full ? d : d.slice(5)}</span> 到期</span>;
}

type Props = { id: string; entry: TodoEntry | null; folder: string | null; closeHref: string; index: number; count: number; onStep(dir: -1 | 1): void; clipboard?: Pick<Clipboard, 'writeText'> };

export function TodoPanel({ id, entry, folder, closeHref, index, count, onStep, clipboard }: Props) {
  const title = useRef<HTMLHeadingElement>(null);
  const [said, setSaid] = useState('');
  useEffect(() => { setSaid(''); title.current?.focus({ preventScroll: true }); }, [id]);
  if (!entry) {
    return (
      <section data-block="todo-panel" data-state="empty" className="pp-panel" aria-labelledby="tp-title">
        <div className="pp-panel-in">
          <h2 id="tp-title" ref={title} tabIndex={-1} className="pp-panel-title">找不到 <code className="pp-code">{id}</code></h2>
          <p className="text-sm text-muted-foreground">這一條可能已經做完（<code className="pp-code">todo.js done</code> 把它移到完成紀錄），或改了 id。回 TODO 清單挑另一條。</p>
          <a className="pp-link" href={closeHref} data-action="close-todo">回 TODO 清單</a>
        </div>
      </section>
    );
  }
  const name = SNAME[entry.state] ?? entry.state;
  const ref = plain(entry.title) + '（' + (entry.id ?? '') + '）';
  const file = folder && entry.id ? folder + '/' + entry.id + '.md' : null;
  const body = entry.body ?? '';
  const g = entry.gap;
  const copy = () => {
    const c = clipboard ?? (typeof navigator !== 'undefined' ? navigator.clipboard : undefined);
    const bad = () => setSaid('瀏覽器擋下剪貼簿：選取上面的 id 自己複製。');
    if (!c || typeof c.writeText !== 'function') return bad();
    c.writeText(ref).then(() => setSaid('已複製：' + ref), bad);
  };
  return (
    <section data-block="todo-panel" className="pp-panel" aria-labelledby="tp-title">
      <div className="pp-panel-in">
        <header className="pp-panel-head">
          <div className="pp-panel-bar">
            <span className="pp-state">{name}</span>
            {entry.id && <code className="pp-code">{entry.id}</code>}
            {entry.label && <span className="text-muted-foreground">label <code className="pp-code">{entry.label}</code></span>}
            <span className="pp-panel-nav">
              <span className="pp-panel-pos text-muted-foreground">{name} 第 <span className="tabular-nums">{index}</span> / <span className="tabular-nums">{count}</span> 條</span>
              <Button variant="ghost" size="sm" data-action="todo-prev" disabled={index <= 1} onClick={() => onStep(-1)}><ChevronUp aria-hidden="true" />上一條</Button>
              <Button variant="ghost" size="sm" data-action="todo-next" disabled={index >= count} onClick={() => onStep(1)}><ChevronDown aria-hidden="true" />下一條</Button>
              <Button variant="ghost" size="sm" asChild><a href={closeHref} data-action="close-todo"><X aria-hidden="true" />關閉面板</a></Button>
            </span>
          </div>
          <div className="pp-title-row">
            <h2 id="tp-title" ref={title} tabIndex={-1} dir="auto" className="pp-panel-title">{plain(entry.title)}</h2>
            <div className="pp-copy">
              <Button data-action="copy-todo" disabled={!entry.id} onClick={copy}><Copy aria-hidden="true" />複製標題與 id</Button>
              <span role="status" aria-live="polite" className="pp-copy-said text-muted-foreground">{said}</span>
            </div>
          </div>
          {(entry.condition || typeof entry.dueAt === 'number') && (
            <p className="pp-cond">
              {entry.condition && <span><span className="text-muted-foreground">等的條件 </span><span dir="auto"><Inline text={entry.condition} /></span></span>}
              <Due entry={entry} full />
            </p>
          )}
        </header>
        {g ? (
          <dl data-block="todo-gap" className="pp-gap">
            <div><dt>現在</dt><dd dir="auto"><Inline text={g.now} /></dd></div>
            <div><dt>缺什麼</dt><dd dir="auto"><Inline text={g.gap} /></dd></div>
            <div className="pp-gap-risk"><dt>不補會怎樣</dt><dd dir="auto"><Inline text={g.cost} /></dd></div>
          </dl>
        ) : (
          <p className="pp-desc" dir="auto"><Inline text={entry.description} /></p>
        )}
        <div className="pp-body">
          <h3 className="text-sm font-semibold">全文 <span className="tabular-nums text-muted-foreground">{Array.from(body).length} 字</span></h3>
          {body ? <Body text={body} /> : <p className="text-sm text-muted-foreground">這一條只有一行說明，沒有 body：它是 TODO.md 的條目，不是 todo 資料夾的檔案。</p>}
        </div>
        <footer className="pp-panel-foot">
          <dl className="pp-file">
            {file && <div><dt>檔案</dt><dd><code className="pp-code" dir="auto" title={file}>{file}</code></dd></div>}
            {entry.stamp && <div><dt>記下</dt><dd className="tabular-nums">{entry.stamp}</dd></div>}
          </dl>
        </footer>
      </div>
    </section>
  );
}
```

4. Run it and watch it pass, then type-check:

```sh
cd station-ui && npx vitest run src/components/TodoPanel.test.tsx && npm run check
```

Expected: 7 passed; `tsc --noEmit` prints nothing.

5. Commit:

```sh
git add station-ui/src/components/TodoPanel.tsx station-ui/src/components/TodoPanel.test.tsx
git commit -m "feat(station-ui): TodoPanel — one TODO entry in full (F6)"
```

## Task 2: Projects — 專案清單與共用的專案列

**Flows:** F6

**Files:**
- Modify: `station-ui/src/components/Projects.tsx` — 新檔：`rowsOf` 與它用的小函式、`Bar`、`Projects` 頁
- Modify: `station-ui/src/components/Projects.css` — 新檔：三個畫面（清單、專案頁、面板）的樣式
- Test: `station-ui/src/components/Projects.test.tsx`
- Read: `station-ui/src/lib/route.ts` — A 組的 `PageProps`、`StationData`、`hrefOf`、`parseRoute`
- Read: `station-ui/src/components/TodoPanel.tsx` — Task 1 寫的 `TodoEntry` 型別與面板用的 class 名
- Read: `station-ui/src/components/BlockState.tsx` — `BlockState`、`Missing`
- Read: `station-ui/src/lib/model.js` — `dayOf`
- Read: `station-ui/src/index.css` — A 組的 `.sd-scroll` 與 `--sd-muted-ink`、`--sd-ok`
- Read: `assets/station/projects-page.js` — 舊 `rowsOf`（`:108-158`）與表格欄位（`:193-225`）
- Read: `lib/station.js` — `serialize` 的 `projects[].todos[]`（`:1167-1172`）與 session 列的 `pkey`、`started`、`updated`、`days`、`stages`（`:1194-1247`）
- Read: `.fankeel/build/task-20261116T163417/scratch/f6/r.js` — `R.ptRow`、`R.projects`（`:56-100`）
- Read: `.fankeel/build/task-20261116T163417/scratch/f6/f6.css` — mockup 的樣式

**Interfaces:**
- Consumes: `TodoEntry`（Task 1 寫的 `./TodoPanel`；`Projects.css` 也要涵蓋 Task 1 用的 class：`pp-panel*`、`pp-gap`、`pp-body*`、`pp-file`、`pp-code`、`pp-link`、`pp-todo-due`、`pp-state`、`pp-copy*`、`pp-cond`、`pp-desc`）；`PageProps`、`StationData`、`hrefOf(page, ...parts)`、`parseRoute(hash)`（A，`@/lib/route`）；`BlockState`、`Missing`（`@/components/BlockState`）；`dayOf`（`@/lib/model.js`）
- Produces: `Run`、`TodoList`、`ProjectRow`、`msOf`、`r2`、`median`、`dayBack`、`fmtUsd`、`nameOf`、`sinceLabel`、`sessionsOf`、`todoListsOf`、`rowsOf`、`Bar`、`Projects` — `export type Run = { id: string; pkey: string; task?: string | null; stage?: string | null; state?: string; started?: string | null; updated?: string | number | null; gateAt?: number | null; days?: { day: string | null; usd: number | null; who?: string }[] | null; stages?: { stage: string; from: number; to: number; waited?: number | null }[] | null }`；`export type TodoList = { pkey: string; mode: string; folder: string | null; open: TodoEntry[] }`；`export type ProjectRow = { pkey: string; name: string; usd: number; main: number; agent: number; landed: number; toLand: number[]; cpl: number | null; dtl: number | null; blockedOldest: number | null; overdue: number; todo: number; gate: Run | null; run: Run | null; last: number; attention: boolean }`；`export const msOf(t: unknown): number`；`export const r2(n: number): number`；`export function median(xs: number[]): number | null`；`export const dayBack(now: number, n: number): string`（`now` 往回 n 天的本地日期）；`export const fmtUsd(v: number): string`；`export const nameOf(pkey: string): string`；`export function sinceLabel(t: number, now: number): string | null`；`export const sessionsOf(data: StationData | null): Run[]`；`export function todoListsOf(data: StationData | null): TodoList[]`；`export function rowsOf(data: StationData | null, days: number, now: number): ProjectRow[]`；`export function Bar(props: { a: number; b: number; max: number; className?: string }): JSX.Element`；`export function Projects(props: PageProps): JSX.Element`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test.

In `station-ui/src/components/Projects.test.tsx`, write:

```tsx
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Projects, rowsOf } from './Projects';
import { hrefOf, parseRoute } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import { dayOf } from '@/lib/model.js';

const NOW = new Date(2026, 10, 17, 1, 25).getTime();
const DAY = 864e5;
const FK = 'F:\\ymlab\\fankeel', TV = 'F:\\ymlab\\Trovara';
const day = (back: number) => dayOf(new Date(2026, 10, 17 - back, 12).getTime());
const DATA: StationData = {
  sessions: [
    { id: 'aaaa1111-0000', root: 'r', pkey: FK, task: 'TODO 全表盤點', state: 'live', stage: 'design', gateAt: NOW - 6e4, started: new Date(2026, 10, 16, 10).toISOString(), updated: NOW - 6e4,
      days: [{ day: day(0), usd: 4.21, who: 'main' }, { day: day(10), usd: 2, who: 'agent' }] },
    { id: 'bbbb2222-0000', root: 'r', pkey: FK, task: '上一件', state: 'down', stage: 'land', started: new Date(2026, 10, 13, 12).toISOString(), updated: new Date(2026, 10, 15, 12).getTime(),
      days: [{ day: day(2), usd: 1, who: 'main' }] },
    { id: 'cccc3333-0000', root: 'r', pkey: TV, task: 'Trovara 任務', state: 'down', stage: 'build', updated: NOW - 3 * DAY, days: [{ day: day(40), usd: 9, who: 'main' }] },
  ] as unknown as StationData['sessions'],
  projects: [{ root: 'r', todos: [
    { pkey: FK, mode: 'folder', folder: 'F:/ymlab/fankeel/docs/90-agent/todo', open: [
      { id: 'station-101', state: 'ready', title: 'station v2', stamp: '2026-11-16' },
      { id: 'test-19', state: 'blocked', title: '量整套', stamp: '2026-10-01', due: true, dueAt: new Date(2026, 10, 1).getTime() }] },
    { pkey: TV, mode: 'folder', folder: 'F:/ymlab/Trovara/docs/todo', open: [{ id: 'tv-1', state: 'watch', title: '看著' }] }] }],
};
const OK = { loading: false, hasData: true, error: null, readAt: NOW };
function draw(data: StationData | null = DATA, load: PageProps['load'] = OK) {
  const props: PageProps = { data, load, now: NOW, route: parseRoute('#/projects'), go: vi.fn(), reload: vi.fn(), openGate: vi.fn() };
  return render(<Projects {...props} />);
}
const rowEl = (c: HTMLElement, pkey: string) => [...c.querySelectorAll('tr[data-pkey]')].find((tr) => tr.getAttribute('data-pkey') === pkey)!;

describe('Projects', () => {
  it('rowsOf is one row a project: cost in the period, landings, the gate, TODO counts and the oldest Blocked', () => {
    const fk = rowsOf(DATA, 30, NOW).find((r) => r.pkey === FK)!;
    expect([fk.name, fk.usd, fk.main, fk.agent, fk.landed, fk.cpl, fk.dtl]).toEqual(['fankeel', 7.21, 5.21, 2, 1, 7.21, 2]);
    expect([fk.gate?.id, fk.run?.id, fk.attention, fk.todo, fk.overdue, fk.blockedOldest]).toEqual(['aaaa1111-0000', 'aaaa1111-0000', true, 2, 1, 47]);
    const tv = rowsOf(DATA, 30, NOW).find((r) => r.pkey === TV)!;
    expect([tv.usd, tv.todo, tv.attention, tv.cpl]).toEqual([0, 1, false, null]);
    expect(rowsOf(DATA, 90, NOW).find((r) => r.pkey === TV)!.usd).toBe(9);
    expect(rowsOf(DATA, 7, NOW).find((r) => r.pkey === FK)!.usd).toBe(5.21);
  });
  it('rows needing attention come first, the others after, and the total is the sum of the rows', () => {
    const { container } = draw();
    const groups = [...container.querySelectorAll('tbody')].map((b) => [b.querySelector('.pj-grp-t')?.textContent, [...b.querySelectorAll('tr[data-pkey]')].map((t) => t.getAttribute('data-pkey'))]);
    expect(groups).toEqual([['需要注意 1', [FK]], ['其他 1', [TV]]]);
    expect(container.querySelector('tfoot')?.textContent).toContain('$7.21');
    expect(container.querySelector('[data-total-landed]')?.textContent).toBe('1');
  });
  it('every TODO count opens that project\'s TODO list, and a gate links to its session', () => {
    const { container } = draw();
    const links = [...container.querySelectorAll('[data-action="open-todo"]')];
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([['2', hrefOf('project', FK, 'todo')], ['1', hrefOf('project', TV, 'todo')]]);
    expect(parseRoute(links[0].getAttribute('href')!)).toMatchObject({ page: 'project', parts: [FK, 'todo'] });
    const gate = rowEl(container, FK).querySelector('a[href="' + hrefOf('session', 'aaaa1111-0000') + '"]');
    expect(gate?.textContent).toContain('等你回答');
  });
  it('the period buttons recompute every row and say the cost is kept about 30 days', () => {
    const { container } = draw();
    fireEvent.click(container.querySelector('[data-pj-p="7"]')!);
    expect(container.querySelector('[data-pj-p="7"]')?.getAttribute('aria-pressed')).toBe('true');
    expect(rowEl(container, FK).querySelector('.pj-usd')?.textContent).toContain('$5.21');
    expect(container.querySelector('[data-note90]')).toBeNull();
    fireEvent.click(container.querySelector('[data-pj-p="90"]')!);
    expect(rowEl(container, TV).querySelector('.pj-usd')?.textContent).toContain('$9.00');
    expect(container.querySelector('[data-note90]')).not.toBeNull();
  });
  it('no project, and no data yet, draw the empty and the loading state', () => {
    const empty = draw({ sessions: [] }).container;
    expect(empty.querySelector('[data-block="projects-table"] [data-state="empty"]')).not.toBeNull();
    const loading = draw(null, { loading: true, hasData: false, error: null, readAt: null }).container;
    expect(loading.querySelector('[data-block="projects-table"] [data-state="loading"]')).not.toBeNull();
  });
});
```

2. Run it and watch it fail:

```sh
cd station-ui && npx vitest run src/components/Projects.test.tsx
```

Expected: fails, `Failed to resolve import "./Projects"`.

3. Write the styles.

In `station-ui/src/components/Projects.css`, write:

```css
/* station-ui/src/components/Projects.css — F6 三個畫面（專案清單、專案頁、TODO 面板）的樣式，照 mockup-F6 的 f6.css；間距 4/8/16/24/32。 */
.pj-page, .pp-page { display: flex; flex-direction: column; gap: 32px; max-inline-size: 88rem; min-inline-size: 0; }
.pj-head { display: flex; flex-direction: column; gap: 8px; } .pp-head { display: flex; flex-direction: column; gap: 16px; }
.pj-head-row { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 24px; }
.pj-period { margin-inline-start: auto; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-size: 13px; }
.pj-seg { display: inline-flex; gap: 4px; padding: 4px; border-radius: 8px; background: var(--muted); }
.pj-seg button { min-block-size: 32px; padding-inline: 8px; border-radius: 6px; color: var(--muted-foreground); transition: color 150ms ease-out, background-color 150ms ease-out; }
.pj-seg button:hover { color: var(--foreground); } .pj-seg button:active, .pj-seg button[aria-pressed="true"] { background: var(--background); color: var(--foreground); }
.pj-seg button:focus-visible, .pp-tab:focus-visible, .pp-todo:focus-visible { outline: 2px solid var(--ring); outline-offset: -2px; }
.pj-lede, .pj-note { margin: 0; font-size: 13px; } .pj-note { display: flex; align-items: center; gap: 8px; }
.pj-note svg, .pj-badge svg, .pj-due svg, .pp-todo-due svg, .pp-crumbs svg { inline-size: 14px; block-size: 14px; flex-shrink: 0; }
.pj-table { inline-size: 100%; border-collapse: collapse; font-size: 13px; }
.pj-table th, .pj-table td { padding: 8px; border-block-end: 1px solid var(--border); vertical-align: top; text-align: start; }
.pj-table thead th { font-size: 12px; font-weight: 500; color: var(--muted-foreground); white-space: nowrap; } .pj-table tbody th { font-weight: 400; }
.pj-table .pj-num { text-align: end; white-space: nowrap; font-variant-numeric: tabular-nums; } .pj-c-name { min-inline-size: 16rem; }
.pj-name-col { display: flex; flex-direction: column; gap: 4px; min-inline-size: 0; max-inline-size: 32rem; }
.pj-name { align-self: flex-start; display: inline-flex; align-items: center; min-block-size: 24px; font-size: 14px; font-weight: 600; overflow-wrap: anywhere; }
.pj-path, .pj-stage, .pp-todo-id, .pp-code { font-family: var(--font-mono); font-size: 12px; overflow-wrap: anywhere; }
.pj-path, .pj-zero, .pj-last, .pj-grp-why, .pp-now-l, .pp-gap dt, .pp-figs dt, .pp-file dt, .pp-sg-v { color: var(--muted-foreground); }
.pj-l2 { display: flex; align-items: center; gap: 8px; min-inline-size: 0; min-block-size: 24px; font-size: 12px; }
.pj-l2-t, .pp-todo-gap { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.pj-name:hover, .pj-l2:hover .pj-l2-t, .pp-now:hover, .pp-land:hover { text-decoration: underline; text-underline-offset: 4px; }
.pj-badge { display: inline-flex; align-items: center; gap: 4px; padding-inline: 4px; background: var(--primary); color: var(--primary-foreground); font-weight: 600; white-space: nowrap; }
.pj-run { color: var(--sd-ok); font-weight: 600; } .pj-due, .pj-due-n, .pj-grp-t, .pp-state, .pp-gap-risk dd { font-weight: 600; }
.pj-grp th { padding-block-start: 24px; } .pj-grp-t { margin-inline-end: 16px; }
.pj-usd { display: flex; align-items: center; justify-content: flex-end; gap: 8px; white-space: nowrap; } .pj-usd > .tabular-nums { min-inline-size: 5.5rem; text-align: end; }
.pj-key { display: inline-flex; align-items: center; gap: 4px; margin: 0 0 8px; font-size: 12px; color: var(--muted-foreground); }
.pj-key i { display: inline-block; inline-size: 8px; block-size: 8px; border-radius: 2px; margin-inline-start: 8px; } .pj-key i:first-child { margin-inline-start: 0; }
.pj-key-a, .pj-seg-a { background: var(--foreground); } .pj-key-b, .pj-seg-b { background: var(--muted-foreground); }
.pj-bar { position: relative; display: block; inline-size: 6rem; block-size: 8px; border-radius: 2px; background: var(--muted); overflow: hidden; flex-shrink: 0; }
.pj-bar i { position: absolute; inset-block: 0; inset-inline-start: 0; inline-size: 100%; transform-origin: 0 50%; transform: translateX(calc(var(--x, 0) * 100%)) scaleX(var(--w, 0)); }
.pj-todo-link, .pp-link { display: inline-flex; align-items: center; justify-content: flex-end; min-block-size: 24px; min-inline-size: 24px; color: var(--primary); font-weight: 600; text-decoration: underline; text-underline-offset: 4px; }
.pp-crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; font-size: 13px; color: var(--muted-foreground); } .pp-crumbs > span { overflow-wrap: anywhere; color: var(--foreground); }
.pp-meta, .pp-now-row { margin: 0; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; font-size: 13px; }
.pp-now { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 8px; min-block-size: 24px; min-inline-size: 0; overflow-wrap: anywhere; }
.pp-code, .pp-state { background: var(--muted); padding-inline: 4px; }
.pp-figs { margin: 0; display: grid; grid-template-columns: repeat(auto-fit, minmax(8rem, 1fr)); gap: 16px; } .pp-figs dd { margin: 0; font-size: 18px; font-weight: 600; }
.pp-grid { display: grid; grid-template-columns: minmax(0, 1fr) 20rem; gap: 32px; align-items: start; }
.pp-page[data-view="todo"] .pp-grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); }
@media (max-width: 1100px) { .pp-grid, .pp-page[data-view="todo"] .pp-grid { grid-template-columns: minmax(0, 1fr); } }
.pp-lists, .pp-rail { display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; } .pp-rail { position: sticky; inset-block-start: 16px; gap: 24px; }
.pp-lists-head { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px 16px; font-size: 13px; }
.pp-tablist { display: flex; flex-wrap: wrap; gap: 4px; border-block-end: 1px solid var(--border); }
.pp-tab { min-block-size: 32px; padding-inline: 8px; font-size: 13px; border-block-end: 2px solid transparent; transition: background-color 150ms ease-out; }
.pp-tab:hover, a.pp-todo:hover { background: color-mix(in oklch, var(--muted) 60%, transparent); } .pp-tab:active, a.pp-todo:active, .pp-todo[aria-current="true"] { background: var(--muted); }
.pp-tab[aria-selected="true"] { border-block-end-color: var(--foreground); font-weight: 600; }
.pp-tab-n, .pp-todo-id, .pp-todo-gap, .pp-todo-due { color: var(--sd-muted-ink); } .pp-tab-due { margin-inline-start: 4px; font-size: 12px; font-weight: 600; }
.pp-todos, .pp-weeks, .pp-stages, .pp-landed { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
.pp-todo { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "t i" "g s"; gap: 4px 16px; padding: 8px; border-block-end: 1px solid var(--border); transition: background-color 150ms ease-out; }
.pp-todo-title { grid-area: t; font-weight: 500; overflow-wrap: anywhere; } .pp-todo[aria-current="true"] .pp-todo-title { font-weight: 600; }
.pp-todo-id { grid-area: i; justify-self: end; text-align: end; } .pp-todo-gap { grid-area: g; font-size: 13px; }
.pp-todo-due { grid-area: s; justify-self: end; display: inline-flex; align-items: center; gap: 4px; font-size: 12px; white-space: nowrap; } .pp-todo-due.is-due { color: var(--foreground); font-weight: 600; }
.pp-h3 { margin: 0 0 8px; font-size: 14px; font-weight: 600; }
.pp-wk, .pp-sg, .pp-land { padding-block: 8px; border-block-end: 1px solid var(--border); font-size: 13px; }
.pp-wk { display: grid; grid-template-columns: 3.5rem minmax(0, 1fr) auto 4rem; align-items: center; gap: 8px; } .pp-wk .pj-bar, .pp-sg .pj-bar { inline-size: 100%; }
.pp-sg { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "g n" "b b" "v v"; gap: 4px 8px; } .pp-sg .pj-bar { grid-area: b; } .pp-sg-v { grid-area: v; font-size: 12px; }
.pp-land { display: flex; flex-direction: column; gap: 4px; overflow-wrap: anywhere; }
.pp-panel { position: sticky; inset-block-start: 16px; max-block-size: calc(100dvh - 32px); overflow-y: auto; overscroll-behavior: contain; min-inline-size: 0; background: var(--card); color: var(--card-foreground); border: 1px solid var(--border); border-radius: 10px; }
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
```

4. Write the implementation.

In `station-ui/src/components/Projects.tsx`, write:

```tsx
// station-ui/src/components/Projects.tsx — F6 的專案清單（mockup-F6.html ?view=projects：projects-tabs、period、projects-table），
// 以及專案頁也用的純函式：rowsOf 是 assets/station/projects-page.js rowsOf 的同一條，一個專案一列，區間 7／30／90 天。
import { useMemo, useState, type CSSProperties } from 'react';
import { CircleAlert, Clock, Pause } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { dayOf } from '@/lib/model.js';
import { hrefOf } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import type { TodoEntry } from './TodoPanel';
import './Projects.css';

export type Run = {
  id: string; pkey: string; task?: string | null; stage?: string | null; state?: string; started?: string | null;
  updated?: string | number | null; gateAt?: number | null; days?: { day: string | null; usd: number | null; who?: string }[] | null;
  stages?: { stage: string; from: number; to: number; waited?: number | null }[] | null;
};
export type TodoList = { pkey: string; mode: string; folder: string | null; open: TodoEntry[] };
export type ProjectRow = {
  pkey: string; name: string; usd: number; main: number; agent: number; landed: number; toLand: number[];
  cpl: number | null; dtl: number | null; blockedOldest: number | null; overdue: number; todo: number;
  gate: Run | null; run: Run | null; last: number; attention: boolean;
};

const DAY = 864e5;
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
export function sinceLabel(t: number, now: number): string | null {
  if (!t) return null;
  const m = Math.max(0, Math.round((now - t) / 6e4));
  return m < 1 ? '剛剛' : m < 60 ? m + ' 分鐘前' : m < 1440 ? Math.floor(m / 60) + ' 小時前' : m < 10080 ? Math.floor(m / 1440) + ' 天前' : dayOf(t).slice(5);
}
export const sessionsOf = (data: StationData | null): Run[] => (data?.sessions ?? []) as unknown as Run[];
/** 每個 registry 的 todos 攤平；同一個 pkey 只取第一份，兩頁算的數一樣。 */
export function todoListsOf(data: StationData | null): TodoList[] {
  const out: TodoList[] = [], seen = new Set<string>();
  const raw = data?.projects;
  const ps = Array.isArray(raw) ? (raw as { todos?: TodoList[] }[]) : [];
  for (const p of ps) for (const t of p.todos ?? []) if (t && !seen.has(t.pkey)) { seen.add(t.pkey); out.push(t); }
  return out;
}

export function rowsOf(data: StationData | null, days: number, now: number): ProjectRow[] {
  const fromDay = dayBack(now, days - 1), from = dayStart(now) - (days - 1) * DAY;
  const by = new Map<string, ProjectRow>();
  const at = (pkey: string) => by.get(pkey) ?? by.set(pkey, { pkey, name: nameOf(pkey), usd: 0, main: 0, agent: 0, landed: 0, toLand: [], cpl: null, dtl: null,
    blockedOldest: null, overdue: 0, todo: 0, gate: null, run: null, last: 0, attention: false }).get(pkey)!;
  for (const s of sessionsOf(data)) {
    if (!s.pkey) continue;
    const r = at(s.pkey);
    for (const x of s.days ?? []) {
      if (!x || typeof x.usd !== 'number' || !x.day || x.day < fromDay) continue;
      r.usd += x.usd;
      if (x.who === 'main') r.main += x.usd; else r.agent += x.usd;
    }
    const up = msOf(s.updated), st = msOf(s.started);
    if (s.stage === 'land' && s.state === 'down' && up >= from && up <= now) { r.landed++; if (Number.isFinite(st) && up >= st) r.toLand.push((up - st) / DAY); }
    if (s.gateAt && s.state !== 'down' && !r.gate) r.gate = s;
    if (s.state === 'live' && (!r.run || lastOf(s) > lastOf(r.run))) r.run = s;
    r.last = Math.max(r.last, lastOf(s));
  }
  for (const t of todoListsOf(data)) {
    const r = at(t.pkey);
    for (const x of t.open ?? []) {
      r.todo++;
      if (x.due) r.overdue++;
      const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(x.stamp ?? ''));
      if (x.state !== 'blocked' || !m) continue;
      const age = Math.round((dayStart(now) - new Date(+m[1], +m[2] - 1, +m[3]).getTime()) / DAY);
      if (r.blockedOldest === null || age > r.blockedOldest) r.blockedOldest = age;
    }
  }
  return [...by.values()].map((r) => ({
    ...r, usd: r2(r.usd), main: r2(r.main), agent: r2(r.agent), cpl: r.landed ? r2(r.usd / r.landed) : null,
    dtl: median(r.toLand), attention: Boolean(r.gate || r.run || r.overdue > 0),
  }));
}

/** 兩段長條（主 session／派工、做事／等你），同一欄共用 max 這個刻度。 */
export function Bar({ a, b, max, className = '' }: { a: number; b: number; max: number; className?: string }) {
  const pa = max > 0 ? a / max : 0, pb = max > 0 ? b / max : 0;
  return (
    <span className={'pj-bar ' + className} aria-hidden="true">
      <i className="pj-seg-a" style={{ '--w': pa.toFixed(4) } as CSSProperties} />
      <i className="pj-seg-b" style={{ '--w': pb.toFixed(4), '--x': pa.toFixed(4) } as CSSProperties} />
    </span>
  );
}

const PERIODS = [7, 30, 90];
const byUsd = (a: ProjectRow, b: ProjectRow) => b.usd - a.usd || b.last - a.last;
const n0 = (v: number) => <span className={v ? '' : 'pj-zero'}>{v.toLocaleString('en-US')}</span>;

function Status({ r }: { r: ProjectRow }) {
  if (r.gate) return <a className="pj-l2" href={hrefOf('session', r.gate.id)}><span className="pj-badge"><Pause aria-hidden="true" />等你回答</span><span className="pj-l2-t" dir="auto" title={r.gate.task ?? ''}>{r.gate.task}</span></a>;
  if (r.run) return <a className="pj-l2" href={hrefOf('session', r.run.id)}><span className="pj-run">在跑</span><span className="pj-stage">{r.run.stage}</span><span className="pj-l2-t" dir="auto" title={r.run.task ?? ''}>{r.run.task}</span></a>;
  if (r.overdue) return <a className="pj-l2 pj-due" href={hrefOf('project', r.pkey, 'todo')}><Clock aria-hidden="true" /><span>{r.overdue} 條 Blocked 到期</span></a>;
  return null;
}

function Row({ r, max, now }: { r: ProjectRow; max: number; now: number }) {
  return (
    <tr data-pkey={r.pkey}>
      <th scope="row" className="pj-c-name">
        <span className="pj-name-col">
          <a className="pj-name" href={hrefOf('project', r.pkey)} dir="auto">{r.name}</a>
          <span className="pj-path" dir="auto" title={r.pkey}>{r.pkey}</span>
          <Status r={r} />
        </span>
      </th>
      <td><span className="pj-usd" title={`主 session ${fmtUsd(r.main)} · 派工 ${fmtUsd(r.agent)}`}><Bar a={r.main} b={r.agent} max={max} /><span className={'tabular-nums' + (r.usd ? '' : ' pj-zero')}>{fmtUsd(r.usd)}</span></span></td>
      <td className="pj-num">{n0(r.landed)}</td>
      <td className="pj-num">{r.cpl === null ? <Missing /> : fmtUsd(r.cpl)}</td>
      <td className="pj-num">{r.dtl === null ? <Missing /> : Math.round(r.dtl * 10) / 10 + ' 天'}</td>
      <td className="pj-num">{r.blockedOldest === null ? <Missing /> : r.blockedOldest + ' 天'}</td>
      <td className="pj-num">{r.overdue ? <b className="pj-due-n">{r.overdue}</b> : n0(0)}</td>
      <td className="pj-num">
        {r.todo ? <a className="pj-todo-link" href={hrefOf('project', r.pkey, 'todo')} data-action="open-todo" aria-label={`開 ${r.name} 的 ${r.todo} 條 TODO`}>{r.todo.toLocaleString('en-US')}</a> : n0(0)}
      </td>
      <td className="pj-num pj-last">{sinceLabel(r.last, now) ?? <Missing />}</td>
    </tr>
  );
}

const HEADS = ['落地', '每筆落地', '落地天數', '最久 Blocked', '到期', '開著的 TODO', '最後動靜'];

export function Projects({ data, load, now }: PageProps) {
  const [days, setDays] = useState(30);
  const rows = useMemo(() => rowsOf(data, days, now), [data, days, now]);
  const att = rows.filter((r) => r.attention).sort(byUsd), other = rows.filter((r) => !r.attention).sort(byUsd);
  const max = Math.max(0.01, ...rows.map((r) => r.usd));
  const usd = r2(rows.reduce((n, r) => n + r.usd, 0)), landed = rows.reduce((n, r) => n + r.landed, 0);
  const group = (label: string, why: string, list: ProjectRow[]) => list.length ? (
    <tbody>
      <tr className="pj-grp"><th scope="rowgroup" colSpan={9}><span className="pj-grp-t">{label} <span className="tabular-nums">{list.length}</span></span><span className="pj-grp-why">{why}</span></th></tr>
      {list.map((r) => <Row key={r.pkey} r={r} max={max} now={now} />)}
    </tbody>
  ) : null;
  return (
    <div data-block="projects-page" className="pj-page">
      <section data-block="projects-tabs" className="pj-head" aria-labelledby="pj-h">
        <div className="pj-head-row">
          <h1 id="pj-h" className="text-2xl font-semibold">專案</h1>
          <div data-block="period" className="pj-period" role="group" aria-label="區間：花費、落地與各站都用這段天數">
            <span className="text-muted-foreground">區間</span>
            <span className="pj-seg">{PERIODS.map((n) => <button key={n} type="button" data-pj-p={n} aria-pressed={days === n} onClick={() => setDays(n)}>{n} 天</button>)}</span>
            <span className="tabular-nums text-muted-foreground">{dayBack(now, days - 1).slice(5)} – {dayOf(now).slice(5)}</span>
          </div>
        </div>
        {load.hasData && <p className="pj-lede text-muted-foreground"><span className="tabular-nums">{rows.length}</span> 個專案，<span className="tabular-nums">{att.length}</span> 個需要注意。點專案名看它的頁面，點 TODO 數直接開它的 TODO 清單。</p>}
        {days > 30 && <p className="pj-note" data-note90><CircleAlert aria-hidden="true" /><span>花費只記得近 30 天左右：90 天裡更早的 60 天算不到花費，落地與各站照算。</span></p>}
      </section>
      <section data-block="projects-table" aria-labelledby="pj-h">
        <BlockState load={load} empty={rows.length === 0} emptyText="還沒有專案有 session 或 TODO。在任一個專案資料夾開 Claude Code 跑 /fankeel，那個專案就會出現在這裡。">
          <div className="sd-scroll">
            <table className="pj-table">
              <caption className="sr-only">專案：近 {days} 天的花費、落地與開著的 TODO，需要注意的排在前面</caption>
              <thead><tr><th scope="col">專案</th><th scope="col"><span className="pj-key"><i className="pj-key-a" />主 session<i className="pj-key-b" />派工</span>花費</th>{HEADS.map((h) => <th key={h} scope="col" className="pj-num">{h}</th>)}</tr></thead>
              {group('需要注意', '有 session 在等你或在跑，或有 Blocked 到期', att)}
              {group('其他', '依花費排', other)}
              <tfoot><tr><th scope="row">合計 <span className="tabular-nums text-muted-foreground">{rows.length} 個專案</span></th>
                <td><span className="pj-usd"><span className="tabular-nums">{fmtUsd(usd)}</span></span></td><td className="pj-num" data-total-landed>{landed}</td><td colSpan={6} /></tr></tfoot>
            </table>
          </div>
        </BlockState>
      </section>
    </div>
  );
}
```

5. Run it and watch it pass, then type-check:

```sh
cd station-ui && npx vitest run src/components/Projects.test.tsx && npm run check
```

Expected: 6 passed; `tsc --noEmit` prints nothing.

6. Commit:

```sh
git add station-ui/src/components/Projects.tsx station-ui/src/components/Projects.test.tsx station-ui/src/components/Projects.css
git commit -m "feat(station-ui): Projects page and project rows (F6)"
```

## Task 3: Project — 專案頁，TODO 清單與換掉右欄的面板

**Flows:** F6

**Files:**
- Modify: `station-ui/src/components/Project.tsx` — 新檔：`weeksOf`、`stageMedians`、`Project` 頁
- Test: `station-ui/src/components/Project.test.tsx`
- Read: `station-ui/src/lib/route.ts` — `PageProps`、`hrefOf`、`parseRoute`
- Read: `station-ui/src/components/Projects.tsx` — Task 2 寫的 `rowsOf`、`sessionsOf`、`todoListsOf`、`Bar`、`sinceLabel`、`dayBack`、`fmtUsd`、`median`、`msOf`、`r2`、`nameOf`、`Run`
- Read: `station-ui/src/components/Projects.css` — Task 2 寫的樣式，由 `./Projects` import 帶進來
- Read: `station-ui/src/components/TodoPanel.tsx` — Task 1 寫的 `TodoPanel`、`Due`、`STATES`、`SNAME`、`plain`、`TodoEntry`
- Read: `station-ui/src/components/BlockState.tsx` — `BlockState`、`Missing`
- Read: `station-ui/src/lib/model.js` — `dayOf`
- Read: `assets/station/project-page.js` — 舊專案頁的頭、KPI、每週、各站、TODO 分頁、最近落地（`:81-231`）
- Read: `.fankeel/build/task-20261116T163417/scratch/f6/r.js` — `R.head`、`R.lists`、`R.trend`、`R.stages`、`R.landed`（`:102-165`）
- Read: `.fankeel/build/task-20261116T163417/scratch/f6/f6-page.js` — 分頁鍵盤、Escape 關面板、上一條／下一條（`:84-129`）

**Interfaces:**
- Consumes: `rowsOf`、`sessionsOf`、`todoListsOf`、`Bar`、`sinceLabel`、`dayBack`、`fmtUsd`、`median`、`msOf`、`r2`、`nameOf`、`Run`（Task 2 寫的 `./Projects`，import 它也帶進 `Projects.css`）；`TodoPanel`、`Due`、`STATES`、`SNAME`、`plain`、`TodoEntry`（Task 1，`./TodoPanel`）；`PageProps`、`hrefOf`、`parseRoute`（A，`@/lib/route`）
- Produces: `weeksOf`、`stageMedians`、`Project` — `export function weeksOf(list: Run[], now: number): { from: string; to: string; main: number; agent: number; land: number }[]`（四週，最舊的在前）；`export function stageMedians(list: Run[]): { g: string; n: number; work: number; wait: number }[]`（ms，照 route 順序）；`export function Project(props: PageProps): JSX.Element`（`route.parts = [pkey]` 畫 rail；`[pkey, 'todo']` 捲到 TODO 清單；`[pkey, 'todo', id]` 用 `TodoPanel` 取代右欄）

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test.

In `station-ui/src/components/Project.test.tsx`, write:

```tsx
import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Project, stageMedians, weeksOf } from './Project';
import type { Run } from './Projects';
import { hrefOf, parseRoute } from '@/lib/route';
import type { PageProps, StationData } from '@/lib/route';
import { dayOf } from '@/lib/model.js';

const NOW = new Date(2026, 10, 17, 1, 25).getTime();
const FK = 'F:\\ymlab\\fankeel';
const day = (back: number) => dayOf(new Date(2026, 10, 17 - back, 12).getTime());
const SESSIONS = [
  { id: 'aaaa1111-0000', root: 'r', pkey: FK, task: 'TODO 全表盤點', state: 'live', stage: 'design', gateAt: NOW - 6e4, updated: NOW - 6e4,
    days: [{ day: day(0), usd: 4.21, who: 'main' }], stages: [{ stage: 'survey', from: 0, to: 6e5, waited: 2e5 }] },
  { id: 'bbbb2222-0000', root: 'r', pkey: FK, task: '上一件', state: 'down', stage: 'land', started: new Date(2026, 10, 13, 12).toISOString(), updated: new Date(2026, 10, 15, 12).getTime(),
    days: [{ day: day(2), usd: 1, who: 'agent' }], stages: [{ stage: 'survey', from: 0, to: 2e5 }, { stage: 'plan', from: 5, to: 1 }] },
];
const OPEN = [
  { id: 'station-101', state: 'ready', title: 'station v2｜全套功能還沒移植', body: '來源：survey', gap: { now: 'a', gap: '每頁搬到 v2', cost: 'c' } },
  { id: 'todo-b', state: 'ready', title: '第二條' },
  { id: 'test-19', state: 'blocked', title: '量整套', stamp: '2026-10-01', due: true, dueAt: new Date(2026, 10, 1).getTime() },
];
const DATA: StationData = {
  sessions: SESSIONS as unknown as StationData['sessions'],
  projects: [{ root: 'r', todos: [{ pkey: FK, mode: 'folder', folder: 'F:/ymlab/fankeel/docs/90-agent/todo', open: OPEN }] }],
};
const OK = { loading: false, hasData: true, error: null, readAt: NOW };
function draw(hash: string) {
  const props: PageProps = { data: DATA, load: OK, now: NOW, route: parseRoute(hash), go: vi.fn(), reload: vi.fn(), openGate: vi.fn() };
  return { ...render(<Project {...props} />), props };
}
const row = (c: HTMLElement, id: string) => c.querySelector('[data-todo="' + id + '"]');

describe('Project', () => {
  it('the head names the project and its gate, then six KPI tiles for the last 30 days', () => {
    const { container } = draw(hrefOf('project', FK));
    expect(container.querySelector('h1')?.textContent).toBe('fankeel');
    expect(container.querySelector('.pp-now-row a')?.getAttribute('href')).toBe(hrefOf('session', 'aaaa1111-0000'));
    const kp = [...container.querySelectorAll('[data-block="project-kpis"] [data-kp]')].map((d) => [d.getAttribute('data-kp'), d.querySelector('dd')?.textContent]);
    expect(kp).toEqual([['usd', '$5.21'], ['landed', '1'], ['cpl', '$5.21'], ['dtl', '2 天'], ['todo', '3'], ['overdue', '1']]);
  });
  it('every TODO row is an open-todo link, and opening one draws the panel in place of the rail', () => {
    const { container, props, rerender } = draw(hrefOf('project', FK));
    expect(container.querySelector('[data-block="project-rail"]')).not.toBeNull();
    expect(container.querySelector('[data-block="todo-panel"]')).toBeNull();
    const link = row(container, 'station-101')!;
    expect(link.getAttribute('data-action')).toBe('open-todo');
    expect(link.getAttribute('href')).toBe(hrefOf('project', FK, 'todo', 'station-101'));
    expect(parseRoute(link.getAttribute('href')!).parts).toEqual([FK, 'todo', 'station-101']);
    rerender(<Project {...props} route={parseRoute(link.getAttribute('href')!)} />);
    expect(container.querySelector('[data-block="todo-panel"] h2')?.textContent).toBe('station v2｜全套功能還沒移植');
    expect(container.querySelector('[data-block="project-rail"]')).toBeNull();
    expect(row(container, 'station-101')?.getAttribute('aria-current')).toBe('true');
  });
  it('next opens the next entry of the same state, and Escape closes the panel', () => {
    const { container, props } = draw(hrefOf('project', FK, 'todo', 'station-101'));
    expect(container.querySelector('.pp-panel-pos')?.textContent).toBe('Ready 第 1 / 2 條');
    fireEvent.click(container.querySelector('[data-action="todo-next"]')!);
    expect(props.go).toHaveBeenCalledWith(hrefOf('project', FK, 'todo', 'todo-b'));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(props.go).toHaveBeenLastCalledWith(hrefOf('project', FK));
  });
  it('the tabs open on the entry\'s state, switch on click and on arrow keys', () => {
    const { container } = draw(hrefOf('project', FK, 'todo', 'test-19'));
    const sel = () => container.querySelector('[role="tab"][aria-selected="true"]')!;
    expect(sel().getAttribute('data-td-tab')).toBe('blocked');
    fireEvent.click(container.querySelector('[data-td-tab="ready"]')!);
    expect(row(container, 'todo-b')).not.toBeNull();
    fireEvent.keyDown(sel(), { key: 'ArrowLeft' });
    expect(sel().getAttribute('data-td-tab')).toBe('watch');
    expect(container.textContent).toContain('這個狀態沒有條目');
  });
  it('a project with neither sessions nor TODO says so and links back to the list', () => {
    const { container } = draw(hrefOf('project', 'F:\\nope'));
    expect(container.querySelector('[data-block="project-head"]')?.getAttribute('data-state')).toBe('empty');
    expect(container.querySelector('a[href="' + hrefOf('projects') + '"]')?.textContent).toBe('回專案清單');
  });
  it('weeksOf puts cost and landings in four calendar weeks, stageMedians takes medians of the timed stays', () => {
    const w = weeksOf(SESSIONS as Run[], NOW);
    expect(w.map((x) => x.from)).toEqual([day(27), day(20), day(13), day(6)]);
    expect([w[3].main, w[3].agent, w[3].land]).toEqual([4.21, 1, 1]);
    expect(stageMedians(SESSIONS as Run[])).toEqual([{ g: 'survey', n: 2, work: 3e5, wait: 1e5 }]);
  });
});
```

2. Run it and watch it fail:

```sh
cd station-ui && npx vitest run src/components/Project.test.tsx
```

Expected: fails, `Failed to resolve import "./Project"`.

3. Write the implementation.

In `station-ui/src/components/Project.tsx`, write:

```tsx
// station-ui/src/components/Project.tsx — F6 的專案頁（mockup-F6.html ?view=project|todo：project-head、project-kpis、project-lists、
// project-rail）。`#/p/<pkey>/todo/<id>` 時 TodoPanel 取代右欄；資料與 assets/station/project-page.js 同一份（近 30 天、四週、各站中位）。
import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { ChevronRight, Pause } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { dayOf } from '@/lib/model.js';
import { hrefOf } from '@/lib/route';
import type { PageProps } from '@/lib/route';
import { Bar, dayBack, fmtUsd, median, msOf, nameOf, r2, rowsOf, sessionsOf, sinceLabel, todoListsOf, type Run } from './Projects';
import { Due, SNAME, STATES, TodoPanel, plain, type TodoEntry } from './TodoPanel';

const ROUTE = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const mins = (t: number) => {
  const n = Math.round(t / 6e4), h = Math.floor(n / 60), m = n % 60;
  return n < 60 ? n + ' 分' : h < 24 ? h + ' 小時' + (m ? ' ' + m + ' 分' : '') : Math.floor(h / 24) + ' 天 ' + (h % 24) + ' 小時';
};
const cost = (s: Run) => (s.days ?? []).reduce((n, x) => n + (x && typeof x.usd === 'number' ? x.usd : 0), 0);

/** 到今天為止的四週，用日曆日切；花費照 days 分主／派工，落地照 updated。 */
export function weeksOf(list: Run[], now: number) {
  const W = [0, 1, 2, 3].map((i) => ({ from: dayBack(now, 27 - i * 7), to: dayBack(now, 21 - i * 7), main: 0, agent: 0, land: 0 }));
  const wk = (d: string) => W.find((w) => d >= w.from && d <= w.to);
  for (const s of list) {
    for (const x of s.days ?? []) {
      const u = x && typeof x.usd === 'number' ? x.usd : null, w = u !== null && x.day ? wk(x.day) : undefined;
      if (w && u !== null) { if (x.who === 'main') w.main += u; else w.agent += u; }
    }
    const up = msOf(s.updated);
    const w = s.stage === 'land' && s.state === 'down' && Number.isFinite(up) ? wk(dayOf(up)) : undefined;
    if (w) w.land++;
  }
  return W.map((w) => ({ ...w, main: r2(w.main), agent: r2(w.agent) }));
}

/** 每一站頭尾都有計時的停留：做事與等你各取中位（兩者相加不是停留的中位）。 */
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

function TodoRow({ x, pkey, cur }: { x: TodoEntry; pkey: string; cur: boolean }) {
  const inner = (
    <>
      <span className="pp-todo-title" dir="auto">{plain(x.title)}</span>
      {x.id && <code className="pp-todo-id">{x.id}</code>}
      {x.gap && <span className="pp-todo-gap" dir="auto" title={'缺：' + plain(x.gap.gap)}>缺：{plain(x.gap.gap)}</span>}
      <Due entry={x} />
    </>
  );
  if (!x.id) return <div className="pp-todo">{inner}</div>;
  return <a className="pp-todo" href={hrefOf('project', pkey, 'todo', x.id)} data-action="open-todo" data-todo={x.id} aria-current={cur ? 'true' : undefined}>{inner}</a>;
}

function Rail({ list, now }: { list: Run[]; now: number }) {
  const weeks = weeksOf(list, now), stages = stageMedians(list);
  const landed = list.filter((s) => s.stage === 'land' && s.state === 'down').sort((a, b) => msOf(b.updated) - msOf(a.updated)).slice(0, 8);
  const maxW = Math.max(0.01, ...weeks.map((w) => w.main + w.agent)), maxS = Math.max(1, ...stages.map((m) => m.work + m.wait));
  return (
    <aside data-block="project-rail" className="pp-rail" aria-label="這個專案的花費、各站與落地">
      <section data-block="project-trend" aria-labelledby="pp-trend-h">
        <h3 id="pp-trend-h" className="pp-h3">每週花費與落地</h3>
        <p className="pj-key"><i className="pj-key-a" />主 session<i className="pj-key-b" />派工</p>
        <ul className="pp-weeks">{weeks.map((w) => (
          <li key={w.from} className="pp-wk" title={`主 session ${fmtUsd(w.main)} · 派工 ${fmtUsd(w.agent)}`}>
            <span className="tabular-nums text-muted-foreground">{w.from.slice(5)} 起</span><Bar a={w.main} b={w.agent} max={maxW} />
            <span className="tabular-nums">{fmtUsd(r2(w.main + w.agent))}</span><span className={'tabular-nums' + (w.land ? '' : ' pj-zero')}>落地 {w.land}</span>
          </li>
        ))}</ul>
      </section>
      <section data-block="project-stages" aria-labelledby="pp-stages-h">
        <h3 id="pp-stages-h" className="pp-h3">各站 <span className="text-muted-foreground">做事與等你的中位</span></h3>
        {stages.length ? (
          <ul className="pp-stages">{stages.map((m) => (
            <li key={m.g} className="pp-sg">
              <span className="pj-stage">{m.g}</span><span className="text-muted-foreground"><span className="tabular-nums">{m.n}</span> 筆經過</span>
              <Bar a={m.work} b={m.wait} max={maxS} /><span className="pp-sg-v tabular-nums">{mins(m.work)} · 等 {mins(m.wait)}</span>
            </li>
          ))}</ul>
        ) : <p className="text-sm text-muted-foreground">這個專案還沒有哪一站頭尾都有計時。</p>}
      </section>
      <section data-block="project-landed" aria-labelledby="pp-landed-h">
        <h3 id="pp-landed-h" className="pp-h3">最近落地</h3>
        {landed.length ? (
          <ul className="pp-landed">{landed.map((s) => (
            <li key={s.id}><a className="pp-land" href={hrefOf('session', s.id)}><span dir="auto">{s.task || s.id}</span>
              <span className="tabular-nums text-muted-foreground">{dayOf(msOf(s.updated)).slice(5)} · {fmtUsd(r2(cost(s)))}</span></a></li>
          ))}</ul>
        ) : <p className="text-sm text-muted-foreground">還沒有任務走到 land。</p>}
      </section>
    </aside>
  );
}

export function Project({ data, load, now, route, go }: PageProps) {
  const pkey = route.parts[0] ?? '';
  const todoId = route.parts[1] === 'todo' ? route.parts[2] ?? null : null;
  const list = useMemo(() => sessionsOf(data).filter((s) => s.pkey === pkey), [data, pkey]);
  const lists = useMemo(() => todoListsOf(data).filter((t) => t.pkey === pkey), [data, pkey]);
  const open = useMemo(() => lists.flatMap((t) => t.open ?? []), [lists]);
  const row = useMemo(() => rowsOf(data, 30, now).find((r) => r.pkey === pkey), [data, now, pkey]);
  const [pick, setPick] = useState<{ tab: string; at: string | null } | null>(null);
  const closeHref = hrefOf('project', pkey);
  useEffect(() => {
    if (!todoId) return;
    const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role="dialog"]')) go(closeHref); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [todoId, closeHref, go]);
  const toList = route.parts[1] === 'todo' && !todoId;
  useEffect(() => { if (toList) document.getElementById('pp-todo-h')?.scrollIntoView({ block: 'start' }); }, [toList]);

  if (!load.hasData) return <div data-block="project-page" className="pp-page"><BlockState load={load} empty={false} emptyText="">{null}</BlockState></div>;
  if (!list.length && !lists.length) {
    return (
      <div data-block="project-page" className="pp-page">
        <section data-block="project-head" data-state="empty" className="pp-head">
          <p className="text-2xl font-semibold">找不到這個專案</p>
          <p className="text-sm text-muted-foreground">沒有 session 也沒有 TODO 清單屬於 <code className="pp-code">{pkey}</code>：資料夾可能搬走或改名了。回專案清單用名稱找。</p>
          <a className="pp-link" href={hrefOf('projects')}>回專案清單</a>
        </section>
      </div>
    );
  }

  const by: Record<string, TodoEntry[]> = Object.fromEntries(STATES.map((s) => [s, open.filter((x) => x.state === s)]));
  const cur = todoId ? open.find((x) => x.id === todoId) ?? null : null;
  const shown = pick && pick.at === todoId && by[pick.tab] ? pick.tab : cur && by[cur.state] ? cur.state : STATES.find((s) => by[s].length) ?? 'ready';
  const pickTab = (s: string) => setPick({ tab: s, at: todoId });
  const onTabKey = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? STATES.length - 1 : null;
    if (j === null) return;
    e.preventDefault();
    const s = STATES[(j + STATES.length) % STATES.length];
    pickTab(s);
    document.getElementById('tdtab-' + s)?.focus();
  };
  const ids = cur && by[cur.state] ? by[cur.state].map((x) => x.id).filter((x): x is string => Boolean(x)) : [];
  const at = cur?.id ? ids.indexOf(cur.id) : -1;
  const step = (dir: -1 | 1) => { const next = ids[at + dir]; if (next) go(hrefOf('project', pkey, 'todo', next)); };
  const folder = lists.find((t) => cur && t.open.includes(cur))?.folder ?? lists[0]?.folder ?? null;
  const name = nameOf(pkey), gate = row?.gate ?? null, run = row?.run ?? null;
  const fig = (k: string, label: string, v: ReactNode) => <div data-kp={k}><dt>{label}</dt><dd className="tabular-nums">{v}</dd></div>;
  const now1 = gate ?? run;

  return (
    <div data-block="project-page" className="pp-page" data-view={todoId ? 'todo' : 'project'}>
      <section data-block="project-head" className="pp-head" aria-labelledby="pp-h">
        <nav aria-label="位置" className="pp-crumbs"><a href={hrefOf('projects')}>專案</a><ChevronRight aria-hidden="true" /><span aria-current="page" dir="auto">{name}</span></nav>
        <h1 id="pp-h" className="text-2xl font-semibold" dir="auto">{name}</h1>
        <p className="pp-meta"><code className="pp-code" dir="auto">{pkey}</code><span><span className="tabular-nums">{list.length}</span> 個 session</span><span>最後動靜 {sinceLabel(row?.last ?? 0, now) ?? <Missing />}</span></p>
        <p className="pp-now-row">
          <span className="pp-now-l">現在</span>
          {now1 ? <a className="pp-now" href={hrefOf('session', now1.id)}>{gate ? <span className="pj-badge"><Pause aria-hidden="true" />等你回答</span> : <span className="pj-run">在跑</span>}
            <span className="pj-stage">{now1.stage}</span><span dir="auto">{now1.task}</span></a> : <span className="text-muted-foreground">現在沒有 session 在跑</span>}
        </p>
        <dl data-block="project-kpis" className="pp-figs" aria-label="近 30 天">
          {fig('usd', '近 30 天花費', fmtUsd(row?.usd ?? 0))}
          {fig('landed', '落地', row?.landed ?? 0)}
          {fig('cpl', '每筆落地', row && row.cpl !== null ? fmtUsd(row.cpl) : <Missing />)}
          {fig('dtl', '落地天數（中位）', row && row.dtl !== null ? Math.round(row.dtl * 10) / 10 + ' 天' : <Missing />)}
          {fig('todo', '開著的 TODO', open.length)}
          {fig('overdue', '到期', open.filter((x) => x.due).length)}
        </dl>
      </section>
      <div data-block="project-body" className="pp-grid">
        <section data-block="project-lists" className="pp-lists" aria-labelledby="pp-todo-h">
          <header className="pp-lists-head">
            <h2 id="pp-todo-h" className="text-lg font-semibold">TODO</h2>
            <span className="text-muted-foreground"><span className="tabular-nums">{open.length}</span> 條開著 · <span className="tabular-nums">{open.filter((x) => x.due).length}</span> 條到期</span>
          </header>
          <BlockState load={load} empty={open.length === 0} emptyText="這個專案沒有 TODO 條目。在專案裡用 node scripts/todo.js new 記第一條，這裡就會分 Ready、待決定、Blocked、Watch 列出。">
            <div role="tablist" aria-label="TODO 狀態" className="pp-tablist">
              {STATES.map((s, i) => {
                const d = by[s].filter((x) => x.due).length;
                return (
                  <button key={s} type="button" role="tab" id={'tdtab-' + s} aria-controls="tdpanel" aria-selected={s === shown} tabIndex={s === shown ? 0 : -1}
                    data-td-tab={s} className="pp-tab" onClick={() => pickTab(s)} onKeyDown={(e) => onTabKey(e, i)}>
                    {SNAME[s]} <span className="pp-tab-n tabular-nums">{by[s].length}</span>{d ? <span className="pp-tab-due">{d} 到期</span> : null}
                  </button>
                );
              })}
            </div>
            <div role="tabpanel" id="tdpanel" aria-labelledby={'tdtab-' + shown}>
              {by[shown].length ? (
                <ul className="pp-todos">{by[shown].map((x, i) => <li key={x.id ?? i}><TodoRow x={x} pkey={pkey} cur={Boolean(x.id) && x.id === todoId} /></li>)}</ul>
              ) : <p className="text-sm text-muted-foreground">這個狀態沒有條目。其他狀態的條目在上面的分頁。</p>}
            </div>
          </BlockState>
        </section>
        {todoId
          ? <TodoPanel id={todoId} entry={cur} folder={folder} closeHref={closeHref} index={at + 1} count={ids.length} onStep={step} />
          : <Rail list={list} now={now} />}
      </div>
    </div>
  );
}
```

4. Run it and watch it pass, then type-check and run the whole station-ui suite:

```sh
cd station-ui && npx vitest run src/components/Project.test.tsx && npm run check && npm test
```

Expected: 7 passed in `Project.test.tsx`; `tsc --noEmit` prints nothing; `vitest run` reports every file passed, `TodoPanel.test.tsx` and `Projects.test.tsx` among them.

5. Commit:

```sh
git add station-ui/src/components/Project.tsx station-ui/src/components/Project.test.tsx
git commit -m "feat(station-ui): Project page, TODO tabs and the panel in place of the rail (F6)"
```

## Coverage

| promise | task |
|---|---|
| F6 guest 開一條 TODO：nav → projects；projects、project 頁、TODO 面板 (new)；面板顯示該條全文，`data-action="open-todo"` | Task 2（清單、TODO 數的 `open-todo`）、Task 3（專案頁、每列 `open-todo`、面板取代右欄）、Task 1（面板全文） |
| 每頁 vitest 斷言 flow 表的 `data-action`（answer、compare、clear、open-todo、open-doc、reply、pair、open-gate）存在且按下後狀態變成 done when 那一格 | Task 3（`open-todo` 這一格：按下的 href 換成路由後 `todo-panel` 畫出該條全文）；其餘 data-action 歸各自的頁組 |
| `station-ui/src/components/<Page>.tsx` ×11（…Projects＋Project＋TodoPanel…）照各自 mockup 新寫一頁，各帶 vitest | Task 1（TodoPanel）、Task 2（Projects）、Task 3（Project） |
| mockups.md F6：專案放在「花費 > 依專案」下 | struck — 側欄是 A 組的 `Shell.tsx`，這組只畫頁面 |
| mockups.md F6：KPI 6 格拆開 | Task 3 |
| mockups.md F6：面板開時取代右欄 | Task 3 |
| mockups.md F6：新增上一條/下一條與「複製標題與 id」 | Task 1（按鈕與複製）、Task 3（換到同一狀態的下一條） |
| mockups.md F6：「分析」分頁只放連結 | struck — index 路由表沒有分析頁，見 Risks |
| mockups.md F6：面板的 link 欄 station-data 的 todoOf 沒有，要補資料 | struck — index 定案用 `folder + '/' + id + '.md'`，伺服端不改；Task 1 畫「檔案」列 |
| mockup-review round 2：F6 projects-table TODO 數連結沒有 data-action="open-todo" | Task 2 |
| mockup-review round 2 a11y：F6 `a.pj-name` 至少 24px；`.sd-tab-n` 用 `--sd-muted-ink` | Task 2（`Projects.css` 的 `.pj-name`、`.pp-tab-n`） |
| mockup-review round 2 data-extremes：F6 extreme pj-l2-t、pp-todo-gap 截斷要有 title | Task 2（`pj-l2-t`）、Task 3（`pp-todo-gap`） |
