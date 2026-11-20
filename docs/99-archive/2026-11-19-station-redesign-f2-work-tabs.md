---
status: current
task: task-20261119T031644
---

# station 版面重新設計 — F2 工作頁中央分頁 Implementation Plan

**Goal:** 把現有的 Gate 整頁、派工、經過、對話各自變成工作頁中央的一個 `WorkTab`，用 F1 的 `registerWorkTab` 註冊，並讓派工依花費排、最貴的一列標亮。
**Architecture:** 不另寫新元件：`GatePage.tsx` 抽出 `GateTab`（沿用 `GateScreen` 全部功能，只拿掉頁首麵包屑），`Session.tsx` 加 `TrailTab`／`DispatchTab`／`ChatTab`（沿用既有 `useDetail`、`useTalk`、`needDetail`、`InterceptsBlock`），兩個檔在模組最上層呼叫 `registerWorkTab`；`Session.tsx` 先 `import '@/components/GatePage'`，Gate 一定比派工、經過、對話早註冊。`SessionTabs.tsx` 的 `SessionDispatch` 改成照花費排序。舊的 `Session`、`GatePage` 頁元件照留、照舊讀 `route.parts`（D 保留 `legacy`／`parts`），只把指向工作頁分頁的連結換成 `hrefOf('work', id, <WorkTab key>)`。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`strict`）、vitest 5.1.0 + @testing-library/react 16.3.3 + jsdom 31、lucide-react 1.72.0、sonner 2.0.8；不加依賴。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

index：[2026-11-19-station-redesign-index.md](2026-11-19-station-redesign-index.md)；本組 row F2，依賴 F1（`WorkTab` 註冊）與 D（`hrefOf`、`parseRoute` 的新形狀）。核准的 mockup：`.fankeel/build/2026-11-19-station-concepts/synthesis.html`（`session-dispatch` 依 `usd` 由大到小、第一列 `is-top` 加錢幣圖示；`gate-shells` 的「其餘 N 個在「經過」分頁」）。

## Global Constraints

- 工作目錄 `station-ui/`。型別檢查 `npm run check`（`tsc --noEmit`，`tsconfig.json` 的 `strict: true`、`isolatedModules: true`）；測試只跑自己的檔：`npx vitest run src/components/<檔>.test.tsx`。整包 `suite.js --fast` 由 parent 在 commit 一組前跑。
- `@/` 指 `station-ui/src/`（`tsconfig.json` `paths`）。
- 不加依賴：`station-ui/package.json` 是 G 組的；圖示只用 lucide-react 1.72.0 已有的 `CirclePause`、`Bot`、`History`、`MessagesSquare`、`Coins`（`node_modules/lucide-react/dist/esm/icons/` 下五個檔都在，2026-11-19 看過）。
- 畫面文字用繁體中文；空、載入、失敗三種狀態都說原因與下一步（既有測試的寫法，例 `GatePage.test.tsx:261-271`、`Session.test.tsx:291-308`）。
- 觸控高度：可按的東西帶 `pointer-coarse:min-h-11`（`GatePage.test.tsx:385-391`、`SessionTabs.test.tsx:237-248` 斷言它）。
- vitest 把 `.css` import 清空，樣式測試從磁碟讀 CSS（`Session.test.tsx:17-18`）；本組不改任何 `.css`。
- 缺資料畫 `<Missing />`（`aria-label="沒有資料"`），不畫空白或 0（`SessionTabs.test.tsx:88-94`）。
- 新路由（D 組，`2026-11-19-station-redesign-d-shell.md:214-321`）：`Route = { page, id?, tab?, query, legacy, parts }`；`hrefOf(page: PageKey, id?, tab?)` 寫新網址，`hrefOf(page: LegacyKey, ...parts)` 照舊寫 `#/s/…`；`parseRoute` 把舊 `#/s/<id>/talk`、`/timeline` 轉成 `tab: 'chat'`、`'trail'`，`parts` 仍是舊分頁名（`TO_NEW`／`TO_OLD`，d-shell.md:228-230）。`WorkTab` 的 `key` 只有 `'diff' | 'gate' | 'dispatch' | 'trail' | 'chat'`（index `## 共用介面`）。
- 連結規則：指向工作頁分頁的連結只用 WorkTab 鍵——`hrefOf('now')`、`hrefOf('work')`、`hrefOf('work', id)`、`hrefOf('work', id, 'gate' | 'trail' | 'chat' | 'dispatch')`；舊 session 頁自己的分頁列（`timeline`、`cost`、`dispatch`、`talk`、`card`，其中 `cost`、`card` 不是 WorkTab 鍵）照舊用 `hrefOf('session', id, k)`，不動。
- `dispatch.floor` 是 `sonnet`（`lib/profile.js:34` builtin；`.fankeel/profile.json` 沒覆寫）。
- commit 照 repo 慣例 `feat: …`／`fix: …`／`docs: …`，結尾帶 attribution 行。

## Risks

- 落地的 `station-ui/src/lib/route.ts` 與 D 計畫（d-shell.md:214）不同，`parts` 或 `LegacyKey` 那個 `hrefOf` 多載被拿掉 — Task 2、Task 3 — 先開 `route.ts` 看 `Route` 與 `hrefOf` 簽章；`parts` 不在就把 `GatePage`、`Session` 的 `route.parts[0]` 換成 `route.id`、`route.parts[1]` 換成 `route.tab`，並在 `tabOf` 接受 `chat`→`talk`、`trail`→`timeline`。
- F1 的 `WorkTab.render` 第一個參數的 `Session` 不是 `@/lib/model.js` 的 `Session` — Task 2、Task 3 — 先開 `station-ui/src/lib/worktabs.ts` 看 import；不同就在 `render` 裡轉型（`s as Session`）。
- F1 的 `Work.tsx` 沒有 import `Session.tsx`，四個分頁就永遠不會註冊 — Task 3 — index `## 共用介面` 的 `Work.tsx` 列寫明它含 `import '@/components/Session'`；step 4 grep 它，沒有就在 report 裡說，不在本組改 Work.tsx。
- `agentViews` 已經依「在跑、再新到舊」排過；`Array.prototype.sort` 是穩定的，同價時保住那個順序 — Task 1 — 第 3 個新測試斷言它。
- 舊 session 頁的分頁列用 `hrefOf('session', id, 'cost' | 'card')`，`parseRoute` 轉成 `#/work` 時 `tab` 是 `cost`、`card`，不是 WorkTab 鍵 — Task 3 — 本組不改那個分頁列；工作頁遇到不認得的 `tab` 怎麼退是 F1 的事，本組的新連結全用 WorkTab 鍵。

## Task 1: 派工依花費排、最貴標亮

**Files:**
- Modify: `station-ui/src/components/SessionTabs.tsx` — `SessionDispatch` 改依花費排、最貴一列 `data-top`＋錢幣圖示、摘要列前面加總金額；新增 `byCost`
- Read: `station-ui/src/lib/detail.ts` — `agentViews`、`AgentView`、`dollars(cents)`、`Detail['rows'][number].usd`（數字，美元）
- Test: `station-ui/src/components/SessionTabs.test.tsx`

**Interfaces:**
- Consumes: none
- Produces: `byCost(detail: Detail, now: number) → { agents: AgentView[], top: string | null, total: number }`（`total` 單位是分）；`SessionDispatch({ detail, now })` 簽章不變

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test。在 `station-ui/src/components/SessionTabs.test.tsx` 把第 6 行的 import 換成下面這行，並在 `describe('SessionDispatch', …)` 之後加一個 describe：

`station-ui/src/components/SessionTabs.test.tsx`，第 6 行：

```tsx
import { DispatchRows, SessionCost, SessionDispatch, SessionTalk, SessionTimeline, TalkRecent, TimelineRows, byCost } from './SessionTabs';
```

`station-ui/src/components/SessionTabs.test.tsx`，`describe('SessionDispatch', …)` 結束之後：

```tsx
describe('SessionDispatch by cost (synthesis.html session-dispatch)', () => {
  const priced = (): Detail => ({ ...blankDetail('s1'), rows: [{ ...agent(0), usd: 0.2 }, { ...agent(1), usd: 1.5 }, { ...agent(2), usd: 0.05 }], states: { a2: 'running' } });
  it('rows go by cost, most first, and only the most expensive is marked 花最多', () => {
    const { container } = render(<SessionDispatch detail={priced()} now={T0 + 9 * MIN} />);
    const rows = [...container.querySelectorAll('tbody tr[data-state]')];
    expect(rows.map((r) => r.querySelector('.st-mid')!.getAttribute('title'))).toEqual(['agent 1', 'agent 0', 'agent 2']);
    expect(rows.map((r) => r.hasAttribute('data-top'))).toEqual([true, false, false]);
    expect(rows[0].children[6].querySelector('.sr-only')!.textContent).toBe('花最多');
    expect(rows[1].children[6].querySelector('.sr-only')).toBeNull();
  });
  it('the summary leads with the total of every agent', () => {
    const { container } = render(<SessionDispatch detail={priced()} now={T0 + 9 * MIN} />);
    expect(container.querySelector('[data-block="session-dispatch"] [data-total]')!.textContent).toBe('$1.75');
    expect(container.textContent).toContain('3 個 agent');
  });
  it('one agent, or agents that cost nothing, mark no row', () => {
    const one = render(<SessionDispatch detail={{ ...blankDetail('s1'), rows: [{ ...agent(0), usd: 3 }] }} now={T0} />);
    expect(one.container.querySelector('[data-top]')).toBeNull();
    one.unmount();
    const { container } = render(<SessionDispatch detail={{ ...blankDetail('s1'), rows: [{ ...agent(0), usd: 0 }, { ...agent(1), usd: 0 }] }} now={T0} />);
    expect(container.querySelector('[data-top]')).toBeNull();
  });
  it('byCost keeps the agentViews order among equal costs, the running one first', () => {
    const { agents, top, total } = byCost({ ...blankDetail('s1'), rows: [agent(0), agent(1)], states: { a0: 'running' } }, T0);
    expect(agents.map((a) => a.id)).toEqual(['a0', 'a1']);
    expect(top).toBe('a0');
    expect(total).toBe(20);
  });
});
```

2. Run it and watch it fail（`byCost` 不存在、沒有 `data-top`）：

```sh
cd station-ui && npx vitest run src/components/SessionTabs.test.tsx
```

3. Write the minimal implementation。

`station-ui/src/components/SessionTabs.tsx`，第 3–8 行的 import 換成：

```tsx
import { Fragment, useState } from 'react';
import { Coins } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Missing } from '@/components/BlockState';
import { agentViews, clockText, costByStage, dollars, talkOutline, timelineRows } from '@/lib/detail';
import { tok } from '@/lib/sessions';
import type { AgentState, AgentView, Detail, TalkItem, TalkPage, TalkTurn } from '@/lib/detail';
```

`station-ui/src/components/SessionTabs.tsx`，`STEP_LABEL` 那行之後、`export function SessionDispatch` 之前加：

```tsx
/** 派工分頁的排法（synthesis.html session-dispatch）：花最多的在上；同價照 agentViews 的序（在跑的先、再新到舊）。
 *  top 是要標亮的那一列：至少兩個 agent、最貴的那個真的花了錢才標。total 單位是分。 */
export function byCost(detail: Detail, now: number): { agents: AgentView[]; top: string | null; total: number } {
  const cents = new Map((detail.rows || []).map((r) => [r.id, Math.round((r.usd || 0) * 100)]));
  const agents = agentViews(detail, now).sort((a, b) => (cents.get(b.id) ?? 0) - (cents.get(a.id) ?? 0));
  const total = [...cents.values()].reduce((n, c) => n + c, 0);
  const top = agents.length > 1 && (cents.get(agents[0].id) ?? 0) > 0 ? agents[0].id : null;
  return { agents, top, total };
}
```

`station-ui/src/components/SessionTabs.tsx`，`SessionDispatch` 開頭到摘要 `<p>` 結束（現在的 159–168 行）換成：

```tsx
export function SessionDispatch({ detail, now }: { detail: Detail; now: number }) {
  const { agents, top, total } = byCost(detail, now);
  const [open, setOpen] = useState<string | null>(null);
  const run = agents.filter((a) => a.state === 'running').length;
  return (
    <div data-block="session-dispatch" className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        <b data-total className="font-medium text-foreground tabular-nums">{dollars(total)}</b>
        {' · '}<span className="tabular-nums">{agents.length}</span> 個 agent · <span className="tabular-nums">{(detail.dispatches || []).length}</span> 次派工
        {run > 0 && <> · <span className="tabular-nums">{run}</span> 個在跑</>}
      </p>
```

`station-ui/src/components/SessionTabs.tsx`，同一個函式裡每一列的 `<tr data-state={a.state} className="border-t">`（現在的 193 行）換成：

```tsx
                    <tr data-state={a.state} data-top={a.id === top ? '' : undefined} className={'border-t' + (a.id === top ? ' bg-accent/40' : '')}>
```

`station-ui/src/components/SessionTabs.tsx`，同一列最後一格花費（現在的 212 行）換成：

```tsx
                      <td className="py-2 ps-4 text-right tabular-nums" title={a.unpriced.length ? '價目表不認得：' + a.unpriced.join('、') : undefined}>
                        {a.id === top && <><Coins aria-hidden="true" className="me-1 inline size-3.5 align-[-2px]" /><span className="sr-only">花最多</span></>}
                        {a.usd ?? <Missing />}
                      </td>
```

4. Run it and watch it pass（舊的 38 列測試照過：38 個同價，在跑的那個仍在第一列）：

```sh
cd station-ui && npx vitest run src/components/SessionTabs.test.tsx && npm run check
```

5. Commit：`feat: station 派工依花費排、最貴標亮`。

## Task 2: Gate 分頁

**Files:**
- Modify: `station-ui/src/components/GatePage.tsx` — 抽出 `GateTab`、註冊 `gate` 分頁、`GateScreen` 加 `head` 參數、指向工作頁的連結換成 `hrefOf('work', id, <WorkTab key>)`；`GatePage` 照舊讀 `route.parts[0]`
- Read: `station-ui/src/lib/worktabs.ts` — `registerWorkTab(t: WorkTab)`、`WorkTab` 型別（F1）
- Read: `station-ui/src/lib/route.ts` — `hrefOf(page, id?, tab?)`、`parseRoute`、`PageProps`、`Route` 的形狀（D）
- Read: `station-ui/src/components/Board.tsx` — `Board({ src, readOnly, onChange })`，原樣掛進分頁，不改
- Test: `station-ui/src/components/GatePage.test.tsx`

**Interfaces:**
- Consumes: `registerWorkTab(t: WorkTab)`，`WorkTab = { key, icon: LucideIcon, label: string, render(s: Session, p: PageProps): ReactNode }`（F1，index `## 共用介面`）；`hrefOf(page, id?, tab?) → string`、`parseRoute(hash) → Route`、`PageProps`（D）
- Produces: `GateTab({ s: Session, p: PageProps, head?: boolean })`；模組載入時註冊 `{ key: 'gate', icon: CirclePause, label: 'Gate' }`；`GatePage(p: PageProps)` 照舊匯出

**Flows:** F9

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test。在 `station-ui/src/components/GatePage.test.tsx`：

`station-ui/src/components/GatePage.test.tsx`，第 7 行 `import { hrefOf, parseRoute } from '@/lib/route';` 之後加：

```tsx
import type { PageProps } from '@/lib/route';
```

`station-ui/src/components/GatePage.test.tsx`，`vi.mock('@/components/Board', …)` 之前加：

```tsx
const reg = vi.hoisted(() => [] as { key: string; label: string; icon: unknown; render(s: Session, p: PageProps): unknown }[]);
vi.mock('@/lib/worktabs', () => ({ registerWorkTab: (t: (typeof reg)[number]) => { reg.push(t); } }));
```

`station-ui/src/components/GatePage.test.tsx`，`const LOAD = …` 之後加（檔裡兩處 `route={parseRoute('#/s/' + ID + '/gate')}` 照留，舊整頁照舊從 `parts` 讀 id）：

```tsx
const ROUTE = parseRoute('#/work/' + ID + '/gate');
```

`station-ui/src/components/GatePage.test.tsx`，「復原 on the toast inside the hold…」測試裡的 `expect(go).toHaveBeenLastCalledWith(hrefOf('gate', ID));` 換成：

```tsx
    expect(go).toHaveBeenLastCalledWith(hrefOf('work', ID, 'gate'));
```

`station-ui/src/components/GatePage.test.tsx`，「the crumb starts at 現在…」裡 `.toEqual([...])` 那行換成：

```tsx
      .toEqual(['現在 ' + hrefOf('now'), 'TODO 全表盤點 ' + hrefOf('work', ID)]);
```

`station-ui/src/components/GatePage.test.tsx`，「shows the first five shells…」最後兩行換成：

```tsx
    expect(more.textContent).toBe('其餘 2 個在「經過」分頁');
    expect(more.getAttribute('href')).toBe(hrefOf('work', ID, 'trail'));
```

`station-ui/src/components/GatePage.test.tsx`，檔尾加：

```tsx
describe('Gate 分頁（工作 › Gate，spec §3）', () => {
  const props = (go: (h: string) => void = vi.fn()): PageProps =>
    ({ data: { sessions: [SESSION], nonce: 'n1' }, load: LOAD, now: NOW, route: ROUTE, go, reload: () => {}, openGate: () => {} });
  const gateTab = () => reg.find((t) => t.key === 'gate')!;
  it('registers one tab: key gate, labelled Gate, with an icon', () => {
    expect(reg.map((t) => [t.key, t.label])).toEqual([['gate', 'Gate']]);
    expect(gateTab().icon).toBeTruthy();
  });
  it('the tab draws the answer card, the board, the report and the shells, but no page crumb', () => {
    render(gateTab().render(SESSION, props()) as ReactElement);
    expect(card()).not.toBeNull();
    expect(board().getAttribute('data-readonly')).toBe('false');
    expect(document.querySelector('[data-block="gate-report"]')).not.toBeNull();
    expect(document.querySelector('[data-block="gate-shells"]')).not.toBeNull();
    expect(document.querySelector('[data-block="gate-head"]')).toBeNull();
  });
  it('a digit picks and Ctrl+Enter sends from inside the tab', () => {
    render(gateTab().render(SESSION, props()) as ReactElement);
    const root = document.querySelector('[data-block="gate-page"]')!;
    fireEvent.keyDown(root, { key: '3' });
    expect(sendBtn()!.textContent).toBe('送出「收工」');
    fireEvent.keyDown(root, { key: 'Enter', ctrlKey: true });
    expect(render(toastOf()(1)).container.textContent).toContain('已送出「收工」');
  });
  it('送出 from the tab goes to 現在 and holds; 復原 sends nothing and comes back to the Gate tab', async () => {
    const go = vi.fn();
    render(gateTab().render(SESSION, props(go)) as ReactElement);
    fireEvent.click(sendBtn()!);
    expect(go).toHaveBeenCalledWith(hrefOf('now'));
    fireEvent.click(render(toastOf()(1)).container.querySelector('[data-action="undo"]')!);
    await hold();
    expect(answerCalls()).toHaveLength(0);
    expect(go).toHaveBeenLastCalledWith(hrefOf('work', ID, 'gate'));
  });
  it('not at a gate, the tab points to 經過 instead of the old session page', () => {
    render(gateTab().render({ ...SESSION, gateAt: null, pending: null }, props()) as ReactElement);
    expect(card().querySelector('a')!.getAttribute('href')).toBe(hrefOf('work', ID, 'trail'));
  });
});
```

2. Run it and watch it fail：

```sh
cd station-ui && npx vitest run src/components/GatePage.test.tsx
```

3. Write the minimal implementation。

`station-ui/src/components/GatePage.tsx`，第 16 行 `import type { PageProps } from '@/lib/route';` 之後加：

```tsx
import { registerWorkTab } from '@/lib/worktabs';
```

`station-ui/src/components/GatePage.tsx`，`GateShells` 裡「其餘」連結（現在的 201–205 行）換成：

```tsx
      {list.length > SHOWN && (
        <a href={hrefOf('work', id, 'trail')} className="inline-flex min-h-6 items-center self-start text-sm text-primary underline-offset-4 hover:underline pointer-coarse:min-h-11">
          其餘 {list.length - SHOWN} 個在「經過」分頁
        </a>
      )}
```

`station-ui/src/components/GatePage.tsx`，整個 `export function GatePage(…)`（現在的 255–286 行）換成（id 照舊從 `route.parts[0]` 讀，D 保留 `parts`）：

```tsx
/** 工作 › Gate 分頁（spec §3）：站報告、選項 1–9、自由輸入＋麥克風、Ctrl+Enter、送出可復原、背景工作、白板。
 *  head 只給舊的整頁 GatePage 用：分頁上面已經有 F1 的任務卡，不再畫麵包屑與標題。 */
export function GateTab({ s, p, head = false }: { s: Session; p: PageProps; head?: boolean }) {
  const g = s as GateSession;
  // hook 收下答案後 gateAt 會清掉；key 留在最後一個 gateAt 上，扣住中的送出與復原後的回答卡才不會被換掉重來。
  const last = useRef({ id: '', at: '' });
  if (g.gateAt) last.current = { id: g.id, at: String(g.gateAt) };
  return <GateScreen key={g.id + '@' + (last.current.id === g.id ? last.current.at : '')} s={g} now={p.now} nonce={p.data?.nonce} reload={p.reload} go={p.go} head={head} />;
}

export function GatePage(p: PageProps) {
  const { data, load, route } = p;
  const id = route.parts[0] ?? '';
  const s = data?.sessions.find((x) => x.id === id);
  if (s) return <GateTab s={s} p={p} head />;
  if (!data && load.loading) {
    return (
      <div data-block="gate-page" data-state="loading" aria-busy="true" className="gp-page">
        <div className="h-40 rounded-lg bg-muted motion-safe:animate-pulse" />
        <span className="sr-only">讀取中</span>
      </div>
    );
  }
  if (!data && load.error) {
    return (
      <div data-block="gate-page" data-state="error" role="alert" className="gp-page">
        <p className="font-medium">{load.error.why}</p>
        <p className="text-sm text-muted-foreground">{load.error.next}</p>
      </div>
    );
  }
  return (
    <div data-block="gate-page" data-state="empty" className="gp-page">
      <h1 className="text-xl font-semibold">找不到這個 session</h1>
      <p className="text-sm text-muted-foreground">
        registry 裡沒有 {id.slice(0, 8)}；可能已經清掉了。回 <a className="text-primary underline-offset-4 hover:underline" href={hrefOf('work')}>工作</a> 的 Sessions 找最近的。
      </p>
    </div>
  );
}
```

`station-ui/src/components/GatePage.tsx`，`function GateScreen(…)` 的簽章（現在的 288 行）換成：

```tsx
function GateScreen({ s, now, nonce, reload, go, head }: { s: GateSession; now: number; nonce?: string; reload(): void; go(hash: string): void; head: boolean }) {
```

`station-ui/src/components/GatePage.tsx`，`onUndo` 裡的 `go(hrefOf('gate', s.id));`（現在的 322 行）換成：

```tsx
                  go(hrefOf('work', s.id, 'gate'));
```

`station-ui/src/components/GatePage.tsx`，`<div className="gp-work">` 下的 `<GateHead s={s} waiting={waiting} />`（現在的 428 行）換成：

```tsx
          {head && <GateHead s={s} waiting={waiting} />}
```

`station-ui/src/components/GatePage.tsx`，`GateHead` 裡的 task 麵包屑（現在的 458 行）換成：

```tsx
        <a href={hrefOf('work', s.id)} dir="auto" className={crumb}>{task}</a><span aria-hidden="true">›</span>
```

`station-ui/src/components/GatePage.tsx`，`GateHead` 的兩個按鈕（現在的 471–472 行）換成：

```tsx
          <Button asChild variant="outline"><a href={hrefOf('work', s.id)}><ArrowLeft aria-hidden="true" />回工作</a></Button>
          <Button asChild variant="ghost"><a href={hrefOf('work', s.id, 'chat')}>看對話</a></Button>
```

`station-ui/src/components/GatePage.tsx`，`NoAnswer` 的不在關卡那段說明（現在的 492 行）換成：

```tsx
      <p className="gp-help">白板是唯讀的。看 <a className="text-primary underline-offset-4 hover:underline" href={hrefOf('work', id, 'trail')}>經過</a> 它在做什麼。</p>
```

`station-ui/src/components/GatePage.tsx`，檔尾加：

```tsx
registerWorkTab({ key: 'gate', icon: CirclePause, label: 'Gate', render: (s, p) => <GateTab s={s} p={p} /> });
```

4. Run it and watch it pass：

```sh
cd station-ui && npx vitest run src/components/GatePage.test.tsx && npm run check
```

5. Commit：`feat: station 工作頁 Gate 分頁`。

## Task 3: 經過、派工、對話分頁

**Files:**
- Modify: `station-ui/src/components/Session.tsx` — 加 `TrailTab`、`DispatchTab`、`ChatTab`、`TalkPanel`，註冊三個分頁，先 import GatePage 讓 Gate 先註冊；指向工作頁分頁的連結換成 `hrefOf('work', id, <WorkTab key>)`；`Session` 頁照舊讀 `route.parts`、自己的分頁列照舊用 `hrefOf('session', …)`
- Read: `station-ui/src/lib/worktabs.ts` — `registerWorkTab`、`WorkTab`（F1）
- Read: `station-ui/src/lib/route.ts` — `hrefOf(page, id?, tab?)`、`parseRoute`、`PageProps`（D）
- Read: `station-ui/src/components/Work.tsx` — 確認它 import `@/components/Session`、依註冊順序排分頁（F1），不改
- Test: `station-ui/src/components/Session.test.tsx`

**Interfaces:**
- Consumes: `registerWorkTab(t: WorkTab)`（F1）；`hrefOf`、`parseRoute`、`PageProps`（D）；Task 2 的 `GatePage.tsx` 在模組載入時註冊 `gate`（本檔只做 side-effect import，不用任何名字）；Task 1 的 `SessionDispatch({ detail, now })`，簽章不變
- Produces: `TrailTab`、`DispatchTab`、`ChatTab`，皆 `({ s: Session, p: PageProps }) → JSX.Element`；模組載入時依序註冊 `dispatch`（派工）、`trail`（經過）、`chat`（對話）；`work-trail`、`work-dispatch`、`work-chat` 三個 data-block（L 的 render.json 用前兩個）；`Session`、`stageMedians`、`stepViews` 照舊匯出

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test。在 `station-ui/src/components/Session.test.tsx`：

`station-ui/src/components/Session.test.tsx`，第 1–5 行換成（`props` 照舊用 `parseRoute`，舊頁的測試全部不動）：

```tsx
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactElement } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { hrefOf, parseRoute, type PageProps, type StationData } from '@/lib/route';
import { Session, stageMedians, stepViews } from './Session';
const seen = vi.hoisted(() => ({ onMore: null as null | (() => void) }));
const reg = vi.hoisted(() => [] as { key: string; label: string; icon: unknown; render(s: never, p: PageProps): unknown }[]);
vi.mock('@/lib/worktabs', () => ({ registerWorkTab: (t: (typeof reg)[number]) => { reg.push(t); } }));
vi.mock('@/components/GatePage', () => ({}));
```

`station-ui/src/components/Session.test.tsx`，「an id the station does not list…」裡 `hrefOf('sessions')` 那行換成：

```tsx
    expect(head().querySelector('a[href="' + hrefOf('work') + '"]')).not.toBeNull();
```

`station-ui/src/components/Session.test.tsx`，「a waiting gate is the one thing asked…」裡 `hrefOf('gate', ID)` 那行換成：

```tsx
    expect(ask().querySelector('a[href="' + hrefOf('work', ID, 'gate') + '"]')).not.toBeNull();
```

`station-ui/src/components/Session.test.tsx`，檔尾加：

```tsx
describe('工作頁的中央分頁（spec §3）', () => {
  beforeEach(() => { vi.useRealTimers(); seen.onMore = null; });
  const tab = (key: string) => reg.find((t) => t.key === key)!;
  const draw = (key: string, row: object) => render(tab(key).render(row as never, props([row])) as ReactElement);
  const block = (b: string) => document.querySelector('[data-block="' + b + '"]') as HTMLElement;
  it('registers 派工, 經過 and 對話 in that order, each with an icon', () => {
    expect(reg.map((t) => [t.key, t.label])).toEqual([['dispatch', '派工'], ['trail', '經過'], ['chat', '對話']]);
    for (const t of reg) expect(t.icon).toBeTruthy();
  });
  it('the cards on the old page link to the work tabs by WorkTab key', () => {
    render(<Session {...props([ROW], '#/s/' + ID)} />);
    for (const k of ['trail', 'chat', 'dispatch']) expect(document.querySelector('a[href="' + hrefOf('work', ID, k) + '"]')).not.toBeNull();
  });
  it('經過 reads the detail, draws the timeline, and keeps 攔截 under it', async () => {
    detailBody = script(ID, DETAIL);
    draw('trail', { ...withDetail, intercepts: { total: 0 } });
    await waitFor(() => expect(block('work-trail').textContent).toContain('經過分頁'));
    expect(net.mock.calls.some(([u]) => u === '/station/detail/' + ID + '.js')).toBe(true);
    expect(block('work-trail').querySelector('[data-block="intercepts"]')!.textContent).toContain('沒有攔截');
  });
  it('派工 mounts SessionDispatch once the detail is read, and says why with no transcript', async () => {
    detailBody = script(ID, DETAIL);
    const { unmount } = draw('dispatch', withDetail);
    await waitFor(() => expect(block('work-dispatch').textContent).toBe('派工分頁'));
    unmount();
    draw('dispatch', ROW);
    expect(block('work-dispatch').textContent).toContain('沒有這個 session 的 transcript');
  });
  it('a detail that cannot be read is an alert with 重新讀取細節 in the tab', async () => {
    draw('dispatch', withDetail);
    const again = await screen.findByRole('button', { name: '重新讀取細節' });
    detailBody = script(ID, DETAIL);
    fireEvent.click(again);
    await waitFor(() => expect(block('work-dispatch').textContent).toBe('派工分頁'));
  });
  it('對話 reads the first page of turns as the tab opens, and onMore asks from the turns held', async () => {
    detailBody = script(ID, DETAIL);
    talkPages = { 0: TALK(0, 2), 2: TALK(2, 1) };
    draw('chat', withDetail);
    await waitFor(() => expect(block('work-chat').textContent).toBe('對話 2/3 還有'));
    act(() => seen.onMore!());
    await waitFor(() => expect(block('work-chat').textContent).toBe('對話 3/3'));
    expect(talkCalls()).toEqual(['/station/talk/' + ID + '?from=0', '/station/talk/' + ID + '?from=2']);
  });
  it('對話 that fails for another reason than 404 keeps the outline and offers 重新讀取對話', async () => {
    detailBody = script(ID, DETAIL);
    talkFail = { 0: 500 };
    draw('chat', withDetail);
    const again = await screen.findByRole('button', { name: '重新讀取對話' });
    expect(block('work-chat').textContent).toContain('對話分頁');
    talkFail = {};
    talkPages = { 0: TALK(0, 3) };
    fireEvent.click(again);
    await waitFor(() => expect(block('work-chat').textContent).toBe('對話 3/3'));
  });
  it('對話 never reads /station/talk for a session with no transcript', () => {
    draw('chat', ROW);
    expect(talkCalls()).toHaveLength(0);
    expect(block('work-chat').textContent).toContain('沒有這個 session 的 transcript');
  });
});
```

2. Run it and watch it fail：

```sh
cd station-ui && npx vitest run src/components/Session.test.tsx
```

3. Write the minimal implementation。

`station-ui/src/components/Session.tsx`，第 3–16 行的 import 換成（`GatePage` 放在 `worktabs` 之前，Gate 分頁比本檔三個先註冊）：

```tsx
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Bot, ChevronRight, CircleAlert, CircleCheck, History, MessagesSquare, RefreshCw, Square, TriangleAlert, X } from 'lucide-react';
import { Missing } from '@/components/BlockState';
import { Button } from '@/components/ui/button';
import { AskBanner, KpiTile, SegTabs, ToolCard } from '@/components/Dash';
import { DispatchRows, SessionCost, SessionDispatch, SessionTalk, SessionTimeline, TalkRecent, TimelineRows } from '@/components/SessionTabs';
import '@/components/GatePage';
import { registerWorkTab } from '@/lib/worktabs';
import { costByStage, detailOf, detailUrl, dollars, talkOutline, type Detail, type TalkPage } from '@/lib/detail';
import { getJson, getText, type Got } from '@/lib/fetch';
import { isWaiting, usd, waitedLabel, type Session as Row } from '@/lib/model.js';
import { dur, median } from '@/lib/format';
import { hrefOf, type PageProps } from '@/lib/route';
import { stopWhy } from '@/components/Mobile';
import './Session.css';
```

`station-ui/src/components/Session.tsx`，`askOf` 等關卡那行（現在的 89 行）換成：

```tsx
    return { items: [{ text: (s.stage ?? '') + ' 關卡等你回答' + (w ? '，' + w : ''), href: hrefOf('work', s.id, 'gate'), action: 'answer' }] };
```

`station-ui/src/components/Session.tsx`，`askOf` 超過中位那行（現在的 92 行）換成：

```tsx
    return { items: [{ text: step.name + ' 已 ' + dur(step.took) + '（中位 ' + dur(step.med) + '）：看經過，決定要不要停它', href: hrefOf('work', s.id, 'trail'), action: 'see-why' }] };
```

`station-ui/src/components/Session.tsx`，`Cards` 的經過卡（現在的 213 行）換成：

```tsx
        <ToolCard title="經過" block="session-timeline" count={d ? (d.events || []).length : undefined} more={hrefOf('work', s.id, 'trail')} scroll>
```

`station-ui/src/components/Session.tsx`，`Cards` 的對話卡（現在的 218 行）換成：

```tsx
        <ToolCard title="對話" block="session-talk" count={d ? talkOutline(d).length : undefined} more={hrefOf('work', s.id, 'chat')} scroll>
```

`station-ui/src/components/Session.tsx`，`Cards` 的派工卡（現在的 223 行）換成：

```tsx
        <ToolCard title="派工" block="session-dispatch" count={d ? (d.rows || []).length : undefined} more={hrefOf('work', s.id, 'dispatch')}>
```

`station-ui/src/components/Session.tsx`，`NotFound` 的說明與連結（現在的 235–236 行）換成：

```tsx
      <p className="sd-muted sd-p">registry 裡沒有 <code className="sd-code">{id.slice(0, 8)}</code>：可能在 30 天前就結束、紀錄已清掉。到工作頁的 Sessions 用任務名稱找。</p>
      <a className="sd-link" href={hrefOf('work')}>到工作頁找</a>
```

`station-ui/src/components/Session.tsx`，`InterceptsBlock` 之前（`function InterceptsBlock` 那行上面）加 `TalkPanel`：

```tsx
/** 對話的全文與讀取失敗的警示：舊頁的對話分頁與工作頁的對話分頁共用。 */
function TalkPanel({ s, d, now, talk, onMore, talkFail, reTalk }: { s: SessionRow; d: Detail; now: number; talk: TalkPage | null; onMore?(): void; talkFail: TalkFail | null; reTalk?(): void }) {
  return (
    <>
      {talkFail && reTalk && (
        <Err title="對話讀不到：" why={'/station/talk/' + s.id.slice(0, 8) + '?from=' + talkFail.from + ' ' + (talkFail.status ? '回 ' + talkFail.status : '沒有回應') + '（' + talkFail.why + '）。'}
          next={talkFail.from > 0 ? '已讀到的輪數照留著，可以現在重讀。' : '先列細節檔裡的提示與關卡，可以現在重讀。'} retry="重新讀取對話" onRetry={reTalk} />
      )}
      <SessionTalk detail={d} now={now} talk={talk} onMore={onMore} />
    </>
  );
}
```

`station-ui/src/components/Session.tsx`，`SessionBody` 裡 `tab === 'talk'` 那一段（現在的 419–427 行）換成：

```tsx
    : tab === 'talk' ? need((d) => <TalkPanel s={s} d={d} now={now} talk={talk} onMore={onMore} talkFail={talkFail} reTalk={reTalk} />)
```

`SessionBody` 的 `open`（408 行）、分頁連結（435 行）與 `export function Session` 讀 `route.parts[0]`／`route.parts[1]`（449、452 行）都不動：舊頁的分頁列有 `cost`、`card` 兩個不是 WorkTab 鍵的分頁，照舊寫 `hrefOf('session', s.id, k)`；D 的 `parseRoute` 把舊 session 網址轉到工作頁時 `parts` 仍是舊分頁名。

`station-ui/src/components/Session.tsx`，檔尾加：

```tsx
type TabArgs = { s: Row; p: PageProps };

/** 工作 › 經過（spec §3）：時間軸，下面是攔截。 */
export function TrailTab({ s, p }: TabArgs) {
  const r = s as SessionRow;
  const [detail, retry] = useDetail(r.id, Boolean(r.hasDetail), r.updated);
  return (
    <div data-block="work-trail" className="sd-panel">
      {needDetail(r, detail, retry, (d) => <SessionTimeline detail={d} now={p.now} />)}
      <InterceptsBlock m={r.intercepts} />
    </div>
  );
}

/** 工作 › 派工：依花費排、最貴標亮，點一列看 prompt 與步驟（SessionDispatch）。 */
export function DispatchTab({ s, p }: TabArgs) {
  const r = s as SessionRow;
  const [detail, retry] = useDetail(r.id, Boolean(r.hasDetail), r.updated);
  return <div data-block="work-dispatch" className="sd-panel">{needDetail(r, detail, retry, (d) => <SessionDispatch detail={d} now={p.now} />)}</div>;
}

/** 工作 › 對話：分頁開了才讀 /station/talk/<id>；404（沒有 transcript 的全文）就從細節檔列提示與關卡。 */
export function ChatTab({ s, p }: TabArgs) {
  const r = s as SessionRow;
  const has = Boolean(r.hasDetail);
  const [detail, retry] = useDetail(r.id, has, r.updated);
  const [talk, more, talkFail, reTalk] = useTalk(r.id, has);
  return (
    <div data-block="work-chat" className="sd-panel">
      {needDetail(r, detail, retry, (d) => <TalkPanel s={r} d={d} now={p.now} talk={talk} onMore={more} talkFail={talkFail} reTalk={reTalk} />)}
    </div>
  );
}

// 工作頁中央分頁照註冊的順序排（spec §3：diff、Gate、派工、經過、對話）；Gate 由上面的 GatePage import 先註冊。
registerWorkTab({ key: 'dispatch', icon: Bot, label: '派工', render: (s, p) => <DispatchTab s={s} p={p} /> });
registerWorkTab({ key: 'trail', icon: History, label: '經過', render: (s, p) => <TrailTab s={s} p={p} /> });
registerWorkTab({ key: 'chat', icon: MessagesSquare, label: '對話', render: (s, p) => <ChatTab s={s} p={p} /> });
```

4. Run it and watch it pass，再確認 Work.tsx 真的載入本檔：

```sh
cd station-ui && npx vitest run src/components/Session.test.tsx && npm run check
```

```sh
cd station-ui && grep -n "components/Session'" src/components/Work.tsx
```

grep 沒有輸出時，分頁不會出現在工作頁：不改 Work.tsx（F1 的檔），在 report 裡說，parent 交給 F1 補一行 `import '@/components/Session';`。

5. Commit：`feat: station 工作頁 經過／派工／對話 分頁`。

## Coverage

本組只負責 spec §3 的「中央分頁」那一點，其餘 §3 的點在 F1 組（[2026-11-19-station-redesign-f1-work-shell.md](2026-11-19-station-redesign-f1-work-shell.md)）。

| promise | task |
|---|---|
| 中央分頁：diff、Gate（站報告、選項 1–9、自由輸入＋麥克風、Ctrl+Enter、送出可復原、背景工作、白板）、派工（依 $ 排、最貴標亮、展開看 prompt 與步驟）、經過（時間軸＋攔截）、對話。 | Task 2（Gate）、Task 1 + Task 3（派工）、Task 3（經過、對話）；diff 分頁是 F1 組 |
| 左欄 Sessions／TODO 切換；中央任務卡（任務、站別點、卡在哪、開始、耗時、$ 與占今日／本週、改的檔數、各站 gate 紀錄、「在 Desktop 開對話」）。 | F1 組 |
| 右側改的檔抽屜：檔、+/−、點檔開 diff 分頁、「到檔案頁」。 | F1 組 |
| 面板選單：移到左／右／下、隱藏、放回預設位置；分隔線可拖；位置自動記住（寫 profile 機器層 `ui.*`，寬度只記 localStorage）。 | F1 組 |
