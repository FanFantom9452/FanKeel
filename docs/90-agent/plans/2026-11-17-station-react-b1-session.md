---
status: design-intent
last_verified: 2026-11-17
---

# B1 session — session 詳情頁（React）Implementation Plan

**Goal:** `#/s/<id>` 在 station v2 畫成 React 的 `Session` 頁：頁首（task、stage、route）、頁內回答的關卡卡片、Pane 側欄與五個分頁，取代舊的 session 頁。
**Architecture:** 一個頁元件 `Session(props: PageProps)`，只讀 A 的 `route.ts`、`fetch.ts` 與 B2 的 `detail.ts`、`SessionTabs.tsx`；關卡送出沿用 `station-ui/src/lib/answer.js` 的 `sendHeld`（先扣 `HOLD_MS` 再 `POST /answer`），卡片本身就是送出後的回饋（「已送出」加復原），不另開抽屜。Task 1 畫頁首與關卡卡片（F1 的完成條件），Task 2 接上五個分頁（經過、花費、派工、對話四頁掛 B2 的元件，經過用 `SessionTimeline`）、對話頁的讀取、任務卡、攔截與 Pane 側欄。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`strict`）、Vite 8.3.8、Vitest 5.1.0 + jsdom 31.0.0、@testing-library/react 16.3.3、lucide-react 1.72.0、shadcn `Button`（`station-ui/src/components/ui/button.tsx`）。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- 這個 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`。不加任何依賴：`station-ui/package.json` 的 devDependencies 全部釘死版本，新依賴算新的維護面，要先開 issue（`CONTRIBUTING.md`「Issue first」的 Maintenance 一條）。
- `station-ui/tsconfig.json`：`"strict": true`、`"allowJs": true`、`"checkJs": false`、`"paths": { "@/*": ["./src/*"] }`；`model.js`、`answer.js`、`poll.js` 的型別只來自 JSDoc，傳給 `sendHeld` 的 deps 照 v2 現有 App 送出時的同一種寫法（每個函式各自包一層，不直接傳 `window.fetch`）。
- `station-ui/vite.config.ts:64`：vitest 只收 `src/**/*.test.tsx`，環境 `jsdom`，setup 是 `src/vitest-setup.ts`（每個測試後 `cleanup()`，補 `matchMedia`、`ResizeObserver`）。
- 跑測試：`cd station-ui && npx vitest run src/components/Session.test.tsx`；收尾時 `npm run check`（`tsc --noEmit`）與 `npm test`（`vitest run`）都要綠。
- 不重建 `assets/station-v2/`（只有 W 組重建）；不改 `station-ui/src/index.css`（A 組），頁面樣式全部放 `station-ui/src/components/Session.css`，由 `Session.tsx` `import './Session.css'`。
- 只用 A 在 `index.css` 定義的 `--sd-warn`、`--sd-muted-ink`、`--sd-ok` 與既有 shadcn token（`--border`、`--card`、`--muted`、`--muted-foreground`、`--primary`、`--accent`、`--ring`、`--destructive`、`--foreground`、`--radius`、`--radius-sm`）。橫向捲動框用 A 的 `.sd-scroll`，本組不再定義它。
- 間距只用 4/8/16/24/32（mockup-review.md 的 operate、universal 兩節）；在 24px padding 卡片裡的選項與 kbd 圓角為 0；選項之間 8px、題與題 32px；點擊目標至少 24px，coarse pointer 下 44px。
- 畫面文字一律繁體中文，照 `mockup.html` 的用字；缺值用 `BlockState.tsx` 的 `Missing`（灰色「—」，aria-label「沒有資料」），不寫 0 或「還沒有」。
- `POST /answer` 的欄位是 `nonce`、`root`、`id`、`answers`（JSON）；成功是 `201`（`station-ui/src/lib/answer.js:26-33,88`，`scripts/station.js:1300`）。`HOLD_MS` 是 5000（`answer.js:6`）。不新增端點。
- 舊頁原始碼（`assets/station/`、`lib/station.js`、`lib/gatepage.js`、`scripts/station.js`）與 `hooks/pane.ts` 只讀不改（index 的「舊頁原始碼」一列）。
- commit 訊息照 git log 的 `<type>: <summary>`；升版不在這組做（land 時做）。

## Risks

- A 的 `route.ts`／`fetch.ts` 還沒合進來或名字不同 — Task 1、Task 2 — 先 `grep -n "export" station-ui/src/lib/route.ts station-ui/src/lib/fetch.ts`，要有 `hrefOf`、`parseRoute`、`PageProps`、`StationData`、`getJson`、`getText`、`Got`；`hrefOf('gate', id)` 必須回 `#/s/<id>/gate`、`hrefOf('session', id, 'cost')` 回 `#/s/<id>/cost`（index 共用介面）。
- 細節檔是兩句（`lib/station.js:1280-1281`），`getScript` 只吃一句、會讀壞 — Task 2 — 用 `getText(detailUrl(id))` 再 B2 的 `detailOf(text, id)`；`detailOf` 回 `null`（檔裡沒有這個 id）當讀取失敗，顯示「細節檔裡沒有這個 session」與重試鈕。動手前 `grep -n "export function detailOf" station-ui/src/lib/detail.ts`。
- B2 的四個元件自己也標 `data-block="session-cost"` 等，與 tabpanel 上的 `data-block` 重複 — Task 2 — 先 `grep -n "data-block" station-ui/src/components/SessionTabs.tsx`；重複時拿掉 tabpanel 上的 `data-block`（測試只看 `id="panel-<tab>"`）。
- `/station/talk/<id>` 的分頁參數 — Task 2 — 本組送 `?from=<已有輪數>`，讀的是 `scripts/station.js:804` 的 `url.searchParams.get('from')`；沒有 transcript 時回 404，`talk` 留 `null`，`SessionTalk` 自己改從 `detail.events` 列（B2 的寫法）。
- fake timers 下 `fetch` 的 promise — Task 1 — 用 `vi.advanceTimersByTimeAsync` 推進（一併清 microtask）；Task 2 的測試讀 Response body，在自己的 `describe` 換回真 timer。
- 任務卡的報告連結 `/station/page/<id>/<rel>` 由 `lib/gatepage.js:21` 的 `ROUTE` 與 `scripts/station.js:877` 服務，X 組 cutover 若改掉它會 404 — Task 2 — 動手前確認那兩行還在。
- 舊頁 經過 分頁的每回合花費圖（turn-cost）與「落地」卡 — Task 2 — index 已記成沒有組認領的缺口（index 的缺口一節），本組不畫。

## Task 1: 頁首與頁內回答的關卡卡片（F1）

**Flows:** F1

**Files:**
- Modify: `station-ui/src/components/Session.tsx` — 新檔：`Session` 頁元件、頁首 `Head`、關卡卡片 `GateCard`、只能在終端答的 `TerminalGate`
- Modify: `station-ui/src/components/Session.css` — 新檔：頁首、route、關卡卡片的樣式
- Test: `station-ui/src/components/Session.test.tsx`
- Read: `station-ui/src/lib/route.ts` — `hrefOf`、`parseRoute`、`PageProps`、`StationData`（A）
- Read: `station-ui/src/lib/answer.js` — `HOLD_MS`、`optionsOf`、`sendHeld`、`refusalOf` 的字句
- Read: `station-ui/src/lib/model.js` — `gateOf`、`isWaiting`、`usd`、型別 `Gate`、`Session`
- Read: `station-ui/src/components/BlockState.tsx` — `BlockState`、`Missing`
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `variant`（`outline`）與 `size`（`sm`）
- Read: `station-ui/src/components/GateDrawer.tsx` — 鍵盤（數字選、Ctrl/⌘+Enter 送）與送出鈕文字的同一套規則
- Read: `.fankeel/build/2026-11-17-station-v2/mockup.html` — `session-head`、`gate-card` 兩塊與 `R.sent`（`:564-570`）
- Read: `.fankeel/build/task-20261116T163417/mockup-review.md` — 第一輪的 a11y、operate、data-extremes、universal 各條

**Interfaces:**
- Consumes: `hrefOf(page: PageKey, ...parts: string[]): string`、`parseRoute(hash: string): Route`、`type PageProps`、`type StationData`（A，`station-ui/src/lib/route.ts`）；`sendHeld({ gate, answers, short, nonce }, { fetchImpl, notify, setTimeout, clearTimeout })`、`optionsOf(question)`、`HOLD_MS`（`station-ui/src/lib/answer.js`）；`gateOf(sessions, id, now): Gate | null`、`isWaiting(s)`（`station-ui/src/lib/model.js`；同檔的金額格式化函式照用）
- Produces: `export function Session(props: PageProps): JSX.Element`（`station-ui/src/components/Session.tsx`），W 組 import；DOM 契約：`[data-block="gate-card"]` 帶 `data-phase` 為 `form` | `held` | `sent` | `terminal`，送出鈕 `data-action="answer"`，扣住期間的復原鈕 `data-action="undo"`；Task 2 用的檔內名字 `StageWin`、`SessionRow`、`stagesOf(s: SessionRow): StageWin[]`、`spanLabel(ms: number): string`、`hm(ms: number): string`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test。在 `station-ui/src/components/Session.test.tsx` 寫下整個檔：

In `station-ui/src/components/Session.test.tsx`:

```tsx
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HOLD_MS } from '@/lib/answer.js';
import { parseRoute, type PageProps, type StationData } from '@/lib/route';
import { Session } from './Session';

const ID = '1f5af144-0c0f-4025-9cec-3eaa2275ed4f', NOW = Date.parse('2026-11-17T01:25:00'), MIN = 60e3;
const Q = 'Design -> Plan | fankeel : TODO 全表盤點，照這份設計進 plan？';
const ROW = {
  id: ID, root: 'F:\\ymlab\\fankeel', project: 'fankeel', task: 'TODO 全表盤點', state: 'live', stage: 'design',
  route: ['survey', 'design', 'plan', 'build', 'verify', 'land'], started: '2026-11-17T00:12:00', model: 'opus 5.5', effort: 'high',
  usd: 3.1, agentUsd: 1.11, agents: 3, running: 1, gateAt: NOW - 4 * MIN, hasDetail: false, updated: NOW,
  stages: [{ stage: 'survey', from: NOW - 73 * MIN, to: NOW - 54 * MIN, usd: 2.94, waited: 0 }, { stage: 'design', from: NOW - 54 * MIN, to: NOW, usd: 1.27, waited: 4 * MIN }],
  pending: { questions: [{ question: Q, header: 'Design -> Plan', options: [
    { label: '再改設計', description: '留在 design' }, { label: 'Go to Plan (Recommended)', description: '照 design.md 拆任務' }, { label: '收工', description: '停在這裡' }] }] },
};
const props = (rows: object[] = [ROW], hash = '#/s/' + ID): PageProps => ({
  data: { sessions: rows, nonce: 'n1' } as unknown as StationData, load: { loading: false, hasData: true, error: null, readAt: NOW },
  now: NOW, route: parseRoute(hash), go: vi.fn(), reload: vi.fn(), openGate: vi.fn(),
});
const card = () => document.querySelector('[data-block="gate-card"]') as HTMLElement;
const answerBtn = () => card().querySelector('[data-action="answer"]') as HTMLButtonElement;
const head = () => document.querySelector('[data-block="session-head"]') as HTMLElement;
let answerStatus = 201, detailBody: string | null = null, paneBody: object | null = null, talkPages: Record<string, object> = {};
const net = vi.fn(async (url: string, _opts?: RequestInit) => {
  if (url === '/answer') return new Response(answerStatus === 201 ? '' : 'not waiting', { status: answerStatus });
  if (url.startsWith('/station/detail/') && detailBody !== null) return new Response(detailBody, { status: 200 });
  if (url.startsWith('/station/pane/') && paneBody) return new Response(JSON.stringify(paneBody), { status: 200 });
  const talk = url.startsWith('/station/talk/') ? talkPages[url.split('from=')[1]] : undefined;
  if (talk) return new Response(JSON.stringify(talk), { status: 200 });
  return new Response('not found', { status: 404 });
});
const posts = () => net.mock.calls.filter(([u]) => u === '/answer');
const sentAnswers = () => JSON.parse((posts()[0][1]!.body as URLSearchParams).get('answers')!);
const hold = () => act(async () => { await vi.advanceTimersByTimeAsync(HOLD_MS); });
beforeEach(() => { answerStatus = 201; detailBody = null; paneBody = null; talkPages = {}; net.mockClear(); vi.stubGlobal('fetch', net); vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('Session head', () => {
  it('names the task, project, id, model and figures, and puts 關卡 right after the current stage', () => {
    render(<Session {...props()} />);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('TODO 全表盤點');
    for (const t of ['fankeel', '1f5af144', 'opus 5.5 · high', '1 時 13 分', '$4.21', '3（1 在跑）', 'design 2/6']) expect(head().textContent).toContain(t);
    expect([...head().querySelectorAll('.sd-step')].map((li) => li.getAttribute('data-at'))).toEqual(['done', 'cur', 'gate', 'todo', 'todo', 'todo', 'todo']);
    expect(head().querySelector('a[href="#/sessions"]')).not.toBeNull();
  });
  it('a missing figure is a dash read as 沒有資料, not a 0', () => {
    render(<Session {...props([{ ...ROW, usd: 0, agentUsd: 0, agents: undefined, stages: [] }])} />);
    expect(head().querySelectorAll('[aria-label="沒有資料"]')).toHaveLength(3);
  });
  it('an id the station does not list says so', () => {
    render(<Session {...props([], '#/s/deadbeef')} />);
    expect(document.querySelector('[data-state="empty"]')!.textContent).toContain('沒有 session deadbeef');
  });
});

describe('Session gate card (F1)', () => {
  it('lists the recommended option first and checked, and the answer button names it', () => {
    render(<Session {...props()} />);
    const radios = card().querySelectorAll<HTMLInputElement>('input[type="radio"]');
    expect([radios.length, radios[0].value, radios[0].checked]).toEqual([3, 'Go to Plan (Recommended)', true]);
    expect(answerBtn().textContent).toBe('送出「Go to Plan」');
    expect(card().querySelector('a[href="#/s/' + ID + '/gate"]')).not.toBeNull();
  });
  it('answer shows 已送出 at once, posts only after the hold, then reloads', async () => {
    const p = props();
    render(<Session {...p} />);
    fireEvent.click(answerBtn());
    expect(card().getAttribute('data-phase')).toBe('held');
    expect(card().textContent).toContain('已送出「Go to Plan」');
    expect(posts()).toHaveLength(0);
    await hold();
    expect(sentAnswers()).toEqual({ [Q]: 'Go to Plan (Recommended)' });
    expect((posts()[0][1]!.body as URLSearchParams).get('nonce')).toBe('n1');
    expect(card().getAttribute('data-phase')).toBe('sent');
    expect(card().textContent).toContain('session 已收到答案');
    expect(p.reload).toHaveBeenCalled();
  });
  it('復原 inside the hold brings the form back with the same pick and posts nothing', async () => {
    render(<Session {...props()} />);
    fireEvent.click(card().querySelectorAll('input[type="radio"]')[2]);
    fireEvent.click(answerBtn());
    fireEvent.click(card().querySelector('[data-action="undo"]')!);
    expect(card().getAttribute('data-phase')).toBe('form');
    expect(answerBtn().textContent).toBe('送出「收工」');
    await hold();
    expect(posts()).toHaveLength(0);
  });
  it('a refusal puts the form back with why and what to do next', async () => {
    answerStatus = 409;
    render(<Session {...props()} />);
    fireEvent.click(answerBtn());
    await hold();
    expect(card().getAttribute('data-phase')).toBe('form');
    expect(screen.getByRole('alert').textContent).toContain('已經不在等了');
    expect(answerBtn().disabled).toBe(false);
  });
  it('a digit picks that option and Ctrl+Enter answers', () => {
    render(<Session {...props()} />);
    fireEvent.keyDown(card(), { key: '2' });
    expect(answerBtn().textContent).toBe('送出「再改設計」');
    fireEvent.keyDown(card(), { key: 'Enter', ctrlKey: true });
    expect(card().textContent).toContain('已送出「再改設計」');
  });
  it('four questions of four options send four answers', async () => {
    const qs = [1, 2, 3, 4].map((n) => ({ question: '第 ' + n + ' 題', header: 'H' + n, options: ['甲', '乙', '丙', '丁'].map((l) => ({ label: l, description: '說明'.repeat(50) })) }));
    render(<Session {...props([{ ...ROW, pending: { questions: qs } }])} />);
    expect(answerBtn().textContent).toBe('送出 4 個答案');
    fireEvent.click(answerBtn());
    await hold();
    expect(Object.keys(sentAnswers())).toHaveLength(4);
  });
  it('a multiSelect question cannot be answered here and says where', () => {
    render(<Session {...props([{ ...ROW, pending: { questions: [{ ...ROW.pending.questions[0], multiSelect: true }] } }])} />);
    expect(answerBtn().disabled).toBe(true);
    expect(answerBtn().textContent).toContain('完整報告頁');
  });
  it('a gate with no questions handed to the station points to the terminal', () => {
    render(<Session {...props([{ ...ROW, pending: null }])} />);
    expect(card().getAttribute('data-phase')).toBe('terminal');
    expect(card().textContent).toContain('到終端回答');
  });
  it('the sent card stays after the station stops listing the gate', async () => {
    const { rerender } = render(<Session {...props()} />);
    fireEvent.click(answerBtn());
    await hold();
    rerender(<Session {...props([{ ...ROW, gateAt: null, pending: null }])} />);
    expect(card().textContent).toContain('已送出「Go to Plan」');
  });
});
```

2. Run it and watch it fail：

```sh
cd station-ui && npx vitest run src/components/Session.test.tsx
```

預期：`Failed to resolve import "./Session"`。

3. Write the minimal implementation。在 `station-ui/src/components/Session.tsx` 寫下整個檔：

In `station-ui/src/components/Session.tsx`:

```tsx
// station-ui/src/components/Session.tsx — session 詳情 #/s/<id>（design F1；mockup.html 的 session-head、gate-card）。
// 關卡在頁內回答：送出先扣 HOLD_MS（answer.js sendHeld），卡片馬上改成「已送出」並可復原，時間到才 POST /answer。
import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { ChevronRight, CircleCheck, CirclePause, ExternalLink } from 'lucide-react';
import { BlockState, Missing } from '@/components/BlockState';
import { Button } from '@/components/ui/button';
import { HOLD_MS, optionsOf, sendHeld } from '@/lib/answer.js';
import { gateOf, isWaiting, usd, type Gate, type Session as Row } from '@/lib/model.js';
import { hrefOf, type PageProps } from '@/lib/route';
import './Session.css';

type StageWin = { stage: string; from: number; to: number; usd?: number | null; waited?: number | null };
type SessionRow = Row & {
  route?: string[]; started?: string | null; model?: string | null; effort?: string | null;
  usd?: number; agentUsd?: number; agents?: number; stages?: StageWin[]; hasDetail?: boolean;
};
type Phase = { kind: 'form' } | { kind: 'held'; short: string; cancel(): boolean } | { kind: 'sent'; short: string }
  | { kind: 'refused'; why: string; next: string };
type Answer = { key: string; gate: Gate; phase: Phase };
const FORM: Phase = { kind: 'form' };
const AT_WORD = { done: '走完', cur: '目前', gate: '等你回答', todo: '還沒到' } as const;
const pad = (n: number) => String(n).padStart(2, '0');
const hm = (ms: number) => pad(new Date(ms).getHours()) + ':' + pad(new Date(ms).getMinutes());
function spanLabel(ms: number) {
  const m = Math.round(ms / 60e3);
  const h = Math.floor(m / 60);
  if (m < 60) return m + ' 分';
  if (h < 24) return h + ' 時' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
  return Math.floor(h / 24) + ' 天' + (h % 24 ? ' ' + (h % 24) + ' 時' : '');
}
const stagesOf = (s: SessionRow): StageWin[] =>
  (Array.isArray(s.stages) ? s.stages : []).filter((g) => Number.isFinite(g.from) && Number.isFinite(g.to) && g.to >= g.from);
function stepsOf(route: string[], cur: number, gate: boolean) {
  return route.flatMap((name, i) => {
    const step = { name, at: (cur >= 0 && i < cur ? 'done' : i === cur ? 'cur' : 'todo') as keyof typeof AT_WORD };
    return i === cur && gate ? [step, { name: '關卡', at: 'gate' as const }] : [step];
  });
}
const firstPicks = (qs: Gate['questions']) =>
  Object.fromEntries(qs.flatMap((q) => optionsOf(q).slice(0, 1).map((o) => [q.question, o.label] as [string, string])));

function Head({ s, gate }: { s: SessionRow; gate: boolean }) {
  const route = Array.isArray(s.route) ? s.route : [];
  const cur = s.stage ? route.indexOf(s.stage) : -1;
  const spent = stagesOf(s).reduce((n, g) => n + g.to - g.from, 0);
  const cost = (s.usd ?? 0) + (s.agentUsd ?? 0);
  const started = s.started ? Date.parse(s.started) : NaN;
  const said = 'route：' + (cur >= 0 ? '第 ' + (cur + 1) + ' 站 ' + s.stage : '不在 route 上') + (gate ? '，停在關卡' : '');
  return (
    <section data-block="session-head" className="sd-head" aria-labelledby="sd-title">
      <nav aria-label="位置" className="sd-crumbs">
        <a className="sd-link-quiet" href={hrefOf('sessions')}>Sessions</a>
        <ChevronRight className="size-4 sd-crumb-sep" aria-hidden="true" />
        <a className="sd-link-quiet" href={hrefOf('live')}>進行中</a>
      </nav>
      <div className="sd-head-main">
        <div className="sd-head-title">
          <h1 id="sd-title" className="sd-h1" dir="auto">{s.task || '（未命名）'}</h1>
          <p className="sd-meta">
            {s.project && <span className="sd-chip" dir="auto">{s.project}</span>}
            <code className="sd-code">{s.id.slice(0, 8)}</code>
            {s.model && <span>{s.model + (s.effort ? ' · ' + s.effort : '')}</span>}
            {Number.isFinite(started) && <span>開始於 <span className="tabular-nums">{hm(started)}</span></span>}
          </p>
        </div>
        <dl className="sd-figs">
          <div><dt>時間</dt><dd className="tabular-nums">{spent > 0 ? spanLabel(spent) : <Missing />}</dd></div>
          <div><dt>花費</dt><dd className="tabular-nums">{cost > 0 ? usd(cost) : <Missing />}</dd></div>
          <div><dt>派工</dt><dd className="tabular-nums">{typeof s.agents === 'number' ? s.agents + (s.running ? '（' + s.running + ' 在跑）' : '') : <Missing />}</dd></div>
        </dl>
      </div>
      {route.length > 0 && (
        <div className="sd-route-row">
          <span className="sd-route-label">route <span className="tabular-nums">{cur >= 0 ? s.stage + ' ' + (cur + 1) + '/' + route.length : s.stage ?? ''}</span></span>
          <ol className="sd-route" aria-label={said}>
            {stepsOf(route, cur, gate).map((st, i) => (
              <li key={i} className={st.at === 'gate' ? 'sd-step sd-step-gate' : 'sd-step'} data-at={st.at}>
                <span className={st.at === 'gate' ? 'sd-gate-mark' : 'sd-step-mark'} aria-hidden="true" />
                <span className="sd-step-name">{st.name}</span><span className="sr-only">（{AT_WORD[st.at]}）</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}

type CardProps = { gate: Gate; phase: Phase; onSend(answers: Record<string, string>, short: string): void; onUndo(): void };

function GateCard({ gate, phase, onSend, onUndo }: CardProps) {
  const qs = gate.questions;
  const lists = qs.map(optionsOf);
  const [picked, setPicked] = useState<Record<string, string>>(() => firstPicks(qs));
  const [left, setLeft] = useState(HOLD_MS / 1000);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (phase.kind !== 'held') return;
    setLeft(HOLD_MS / 1000);
    heading.current?.focus();
    const t = window.setInterval(() => setLeft((n) => Math.max(1, n - 1)), 1000);
    return () => window.clearInterval(t);
  }, [phase.kind]);
  const one = qs.length === 1;
  const multi = qs.some((q) => q.multiSelect);
  const complete = qs.length > 0 && !multi && qs.every((q) => Boolean(picked[q.question]));
  const short = one ? (lists[0].find((o) => o.label === picked[qs[0].question])?.short ?? '') : qs.length + ' 個答案';
  const sendText = multi ? '這題可複選，請到完整報告頁回答'
    : !complete ? '每一題選一個答案才能送出' : one ? '送出「' + short + '」' : '送出 ' + qs.length + ' 個答案';
  const send = () => complete && onSend(picked, short);
  const onKey = (e: KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') return void (e.preventDefault(), send());
    if (e.ctrlKey || e.metaKey || e.altKey || !one || !/^[1-9]$/.test(e.key)) return;
    if (e.target instanceof HTMLTextAreaElement || (e.target instanceof HTMLInputElement && e.target.type !== 'radio')) return;
    const o = lists[0][Number(e.key) - 1];
    if (o) {
      e.preventDefault();
      setPicked({ [qs[0].question]: o.label });
    }
  };

  if (phase.kind === 'held' || phase.kind === 'sent') {
    return (
      <section data-block="gate-card" data-phase={phase.kind} className="sd-gate" aria-labelledby="gate-h">
        <header className="sd-gate-head">
          <div className="sd-gate-meta">
            <span className="sd-badge sd-badge-ok"><CircleCheck className="size-4" aria-hidden="true" />已送出</span>
            {gate.route && <span className="sd-gate-route">{gate.route}</span>}
          </div>
          <h2 id="gate-h" ref={heading} tabIndex={-1} className="sd-gate-q" dir="auto">已送出「{phase.short}」</h2>
        </header>
        <div className="sd-sent" role="status">
          <p dir="auto">給 {gate.task ?? '這個 session'}。session 收到後會接著跑，這一頁的經過會多一列。</p>
          {phase.kind === 'held' ? (
            <div className="sd-sent-row">
              <span className="sd-muted tabular-nums">{left} 秒內可以復原</span>
              <Button variant="outline" size="sm" data-action="undo" onClick={onUndo}>復原這個答案</Button>
            </div>
          ) : <p className="sd-muted">session 已收到答案。</p>}
        </div>
      </section>
    );
  }
  return (
    <section data-block="gate-card" data-phase="form" className="sd-gate" aria-labelledby="gate-h" onKeyDown={onKey}>
      <header className="sd-gate-head">
        <div className="sd-gate-meta">
          <span className="sd-badge sd-badge-wait"><CirclePause className="size-4" aria-hidden="true" />等你回答</span>
          {gate.route && <span className="sd-gate-route">{gate.route}</span>}
          {gate.waited && <span className="sd-muted">{gate.waited}</span>}
          <a className="sd-link" href={hrefOf('gate', gate.id)}>看完整報告<ExternalLink className="size-4" aria-hidden="true" /></a>
        </div>
        <h2 id="gate-h" className="sd-gate-q" dir="auto">{one ? qs[0].question : qs.length + ' 個問題，每題選一個答案'}</h2>
      </header>
      {phase.kind === 'refused' && <p role="alert" className="sd-field-err"><b>{phase.why}</b>　{phase.next}</p>}
      <div className="sd-gate-form">
        {qs.map((q, qi) => (
          <fieldset key={q.question} className="sd-q" disabled={multi}>
            <legend className={one ? 'sr-only' : 'sd-q-legend'} dir="auto">
              {one ? '選一個答案' : <><span className="sd-q-head">{q.header}</span>{q.question}</>}
            </legend>
            <div className="sd-opts">
              {lists[qi].map((o) => (
                <label key={o.label} className="sd-opt">
                  <input type="radio" name={'q' + qi} value={o.label} checked={picked[q.question] === o.label}
                    onChange={() => setPicked((p) => ({ ...p, [q.question]: o.label }))} />
                  <span className="sd-opt-body">
                    <span className="sd-opt-label" dir="auto">{o.label}</span>
                    {o.description && <span className="sd-opt-desc" dir="auto">{o.description}</span>}
                  </span>
                  {one && o.n <= 9 && <kbd className="sd-kbd">{o.n}</kbd>}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
      </div>
      <footer className="sd-gate-foot">
        {one && !multi && lists[0].length > 0 && (
          <span className="sd-hint">
            <kbd className="sd-kbd">1</kbd>–<kbd className="sd-kbd">{Math.min(9, lists[0].length)}</kbd> 選擇 · <kbd className="sd-kbd">Ctrl</kbd>/<kbd className="sd-kbd">⌘</kbd>+<kbd className="sd-kbd">Enter</kbd> 送出
          </span>
        )}
        <Button data-action="answer" disabled={!complete} onClick={send} className="sd-send" title={sendText}>{sendText}</Button>
      </footer>
    </section>
  );
}

function TerminalGate({ id }: { id: string }) {
  return (
    <section data-block="gate-card" data-phase="terminal" className="sd-gate" aria-labelledby="gate-h">
      <span className="sd-badge sd-badge-wait"><CirclePause className="size-4" aria-hidden="true" />等你回答</span>
      <h2 id="gate-h" className="sd-gate-q">這個關卡沒有交到 station，到終端回答</h2>
      <a className="sd-link" href={hrefOf('gate', id)}>看完整報告<ExternalLink className="size-4" aria-hidden="true" /></a>
    </section>
  );
}

export function Session({ data, load, now, route, reload }: PageProps) {
  const id = route.parts[0] ?? '';
  const sessions = (data?.sessions ?? []) as SessionRow[];
  const s = sessions.find((x) => x.id === id) ?? null;
  const live = s ? gateOf(sessions, id, now) : null;
  const key = live && s ? s.id + '@' + String(s.gateAt) : null;
  const [answer, setAnswer] = useState<Answer | null>(null);
  // 同一個 session 停到下一個關卡（gateAt 換了）時，上一張的已送出不再擋著它；扣住中的不清。
  useEffect(() => {
    if (key) setAnswer((a) => (a && a.key !== key && a.phase.kind !== 'held' ? null : a));
  }, [key]);
  const pending = answer && (answer.phase.kind === 'held' || answer.phase.kind === 'sent') ? answer : null;
  const gate = pending ? pending.gate : live;
  const terminal = Boolean(s && isWaiting(s) && !live && !pending);
  const send = (answers: Record<string, string>, short: string) => {
    if (!live || !key) return;
    const g = live, k = key;
    const set = (phase: Phase) => setAnswer({ key: k, gate: g, phase });
    sendHeld({ gate: g, answers, short, nonce: data?.nonce }, {
      fetchImpl: (url: string, opts: RequestInit) => fetch(url, opts),
      setTimeout: (f: () => void, ms: number) => window.setTimeout(f, ms),
      clearTimeout: (t: number) => window.clearTimeout(t),
      notify(kind: string, p: { cancel?: () => boolean; why?: string; next?: string }) {
        if (kind === 'held') set({ kind: 'held', short, cancel: p.cancel ?? (() => false) });
        else if (kind === 'sent') (set({ kind: 'sent', short }), reload());
        else set({ kind: 'refused', why: p.why ?? '沒有送出', next: p.next ?? '' });
      },
    });
  };
  const undo = () => {
    if (answer && answer.phase.kind === 'held' && answer.phase.cancel()) setAnswer({ ...answer, phase: FORM });
  };

  if (!s) {
    return (
      <div data-block="session-detail" className="sd-detail">
        <BlockState load={load} empty emptyText={'這個 station 上沒有 session ' + id.slice(0, 8) + '；它可能已經清掉了。'}>{null}</BlockState>
        <a className="sd-link" href={hrefOf('sessions')}>回到 Sessions</a>
      </div>
    );
  }
  return (
    <div data-block="session-detail" className="sd-detail">
      <Head s={s} gate={Boolean(live) || terminal} />
      <div className="sd-grid">
        {gate && (
          <GateCard key={pending ? pending.key : (key ?? gate.id)} gate={gate}
            phase={answer && answer.gate.id === gate.id ? answer.phase : FORM} onSend={send} onUndo={undo} />
        )}
        {terminal && <TerminalGate id={s.id} />}
      </div>
    </div>
  );
}
```

4. 在 `station-ui/src/components/Session.css` 寫下樣式（新檔）：

In `station-ui/src/components/Session.css`:

```css
/* station-ui/src/components/Session.css — session 詳情（mockup.html 的 sd-* 區塊）；token 來自 index.css（A 組）。 */
.sd-detail { display: flex; flex-direction: column; gap: 24px; min-inline-size: 0; }
.sd-crumbs, .sd-meta, .sd-gate-meta, .sd-route-row, .sd-sent-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; font-size: 0.875rem; }
.sd-crumbs { gap: 4px; }
.sd-link, .sd-link-quiet { display: inline-flex; align-items: center; gap: 4px; min-block-size: 24px; color: var(--primary); }
.sd-link-quiet, .sd-meta, .sd-route-label, .sd-muted, .sd-q-head, .sd-hint, .sd-opt-desc, .sd-kbd, .sd-figs dt, .sd-step[data-at='todo'] { color: var(--sd-muted-ink); }
.sd-link:hover, .sd-link-quiet:hover { text-decoration: underline; text-underline-offset: 4px; }
.sd-link:active, .sd-link-quiet:active { opacity: 0.8; }
.sd-link:focus-visible, .sd-link-quiet:focus-visible, .sd-gate-q:focus-visible, .sd-opt:has(input:focus-visible) { outline: 2px solid var(--ring); outline-offset: 2px; }
.sd-crumb-sep { color: var(--muted-foreground); }
.sd-head, .sd-head-title, .sd-sent { display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; }
.sd-head-title { flex: 1 1 24rem; gap: 8px; }
.sd-head-main { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 16px; }
.sd-h1 { font-size: 1.25rem; font-weight: 600; overflow-wrap: anywhere; }
.sd-chip { border-radius: var(--radius-sm); background: var(--muted); padding: 0 8px; }
.sd-code, .sd-kbd { font-family: ui-monospace, monospace; font-size: 0.75rem; }
.sd-figs { display: flex; flex-wrap: wrap; gap: 24px; }
.sd-figs dt { font-size: 0.75rem; }
.sd-figs dd { font-size: 1.125rem; font-weight: 600; }
.sd-route { display: flex; flex-wrap: wrap; gap: 4px 16px; }
.sd-step { display: inline-flex; align-items: center; gap: 8px; }
.sd-step[data-at='cur'] .sd-step-name { font-weight: 600; }
.sd-step-mark, .sd-gate-mark { inline-size: 8px; block-size: 8px; border: 2px solid var(--muted-foreground); border-radius: 999px; }
.sd-step[data-at='done'] .sd-step-mark { background: var(--muted-foreground); }
.sd-step[data-at='cur'] .sd-step-mark { border-color: var(--primary); background: var(--primary); }
.sd-gate-mark { border-color: var(--sd-warn); border-radius: 2px; background: var(--sd-warn); }
.sd-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 24px; }
@media (min-width: 1024px) { .sd-grid { grid-template-columns: minmax(0, 1fr) 20rem; } }
.sd-gate { display: flex; flex-direction: column; gap: 24px; min-inline-size: 0; padding: 24px; border: 1px solid var(--border); border-radius: var(--radius); background: var(--card); scroll-padding-block-end: 96px; }
.sd-badge { display: inline-flex; align-items: center; gap: 4px; font-weight: 500; }
.sd-badge-wait { color: var(--sd-warn); }
.sd-badge-ok { color: var(--sd-ok); }
.sd-gate-q { margin-block-start: 8px; font-size: 1.125rem; font-weight: 600; overflow-wrap: anywhere; }
.sd-gate-form { display: flex; flex-direction: column; gap: 32px; }
.sd-q, .sd-opts, .sd-opt-body { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; }
.sd-q:disabled { opacity: 0.6; }
.sd-q-legend { margin-block-end: 8px; font-weight: 500; }
.sd-q-head { margin-inline-end: 8px; }
.sd-opt { display: flex; align-items: flex-start; gap: 16px; min-block-size: 44px; padding: 16px; border: 1px solid var(--border); border-radius: 0; cursor: pointer; transition: background-color 150ms; }
.sd-opt:hover { background: var(--accent); }
.sd-opt:active { background: color-mix(in oklab, var(--accent) 70%, transparent); }
.sd-opt:has(input:checked) { border-color: var(--primary); }
.sd-opt:has(input:disabled) { cursor: not-allowed; }
.sd-opt input { margin-block-start: 4px; }
.sd-opt-body { flex: 1; gap: 4px; overflow-wrap: anywhere; }
.sd-opt-label { font-weight: 500; }
.sd-opt-desc { font-size: 0.875rem; }
.sd-kbd { padding: 0 4px; border: 1px solid var(--border); border-radius: 0; }
.sd-gate-foot { position: sticky; inset-block-end: 0; display: flex; flex-wrap: wrap; align-items: center; justify-content: flex-end; gap: 8px 16px; padding-block: 16px; border-block-start: 1px solid var(--border); background: var(--card); }
.sd-hint { margin-inline-end: auto; font-size: 0.75rem; }
.sd-send { block-size: auto; min-block-size: 36px; max-inline-size: 100%; white-space: normal; }
.sd-field-err { font-size: 0.875rem; color: var(--destructive); }
```

5. Run it and watch it pass：

```sh
cd station-ui && npx vitest run src/components/Session.test.tsx && npm run check
```

預期：`Session head` 3 條、`Session gate card (F1)` 9 條全過；`tsc --noEmit` 沒有輸出。

6. Commit：`git add station-ui/src/components/Session.tsx station-ui/src/components/Session.css station-ui/src/components/Session.test.tsx`，訊息 `feat: station v2 session page head and in-page gate card`。

## Task 2: 分頁、對話頁、任務卡、攔截與 Pane 側欄

**Flows:** F1

**Files:**
- Modify: `station-ui/src/components/Session.tsx` — 加五個分頁（經過、花費、派工、對話、任務卡；前四頁的內容是 B2 的元件，本組只讀資料、掛元件）、讀 detail（`getText` 再 `detailOf`）、讀對話頁、讀 pane 檔、攔截、任務卡、Pane 側欄
- Modify: `station-ui/src/components/Session.css` — 分頁、表格、Pane 側欄、任務卡的樣式
- Test: `station-ui/src/components/Session.test.tsx`
- Read: `station-ui/src/lib/fetch.ts` — `getJson`、`getText`、`Got`（A）
- Read: `station-ui/src/lib/detail.ts` — `Detail`、`TalkPage`、`detailUrl`、`detailOf`（B2）
- Read: `station-ui/src/components/SessionTabs.tsx` — `SessionTimeline`、`SessionCost`、`SessionDispatch`、`SessionTalk`（B2）
- Read: `station-ui/src/lib/route.ts` — `hrefOf`（A）
- Read: `assets/station/session-page.js` — 舊頁的分頁、Pane 卡（`:605-653`）、攔截（`:696-728`）、任務卡（`:744-883`）
- Read: `hooks/pane.ts` — `PaneRecord`（`:227-251`）的形狀
- Read: `lib/gatepage.js` — `taskRecordOf`（`:209-235`）、`parseCardMd`（`:170-190`）、`ROUTE`（`:21`）
- Read: `lib/conversation.js` — `pageOf`（`:236-238`）回的對話頁
- Read: `lib/station.js` — session 列的欄位（`:1191-1233`：`stages`、`taskRecord`、`intercepts`、`hasDetail`、`updated`）與細節檔的兩句（`:1280-1281`）
- Read: `scripts/station.js` — `/station/talk/<id>?from=<n>`（`:751`、`:804`）、`/station/pane/<id>.json`（`:829-833`）與 `/station/page/<id>/<rel>`（`:877`）
- Read: `station-ui/src/components/BlockState.tsx` — `BlockState`、`Missing`
- Read: `station-ui/src/lib/model.js` — `gateOf`、`isWaiting`、`usd`、型別 `Gate`、`Session`
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `variant`（`outline`）與 `size`（`sm`）

**Interfaces:**
- Consumes: `getText(url: string, fetchImpl?: typeof fetch): Promise<Got<string>>`、`getJson<T>(url: string, fetchImpl?: typeof fetch): Promise<Got<T>>`、`type Got<T>`（A，`station-ui/src/lib/fetch.ts`）；`type Detail`、`type TalkPage`、`detailUrl(id: string): string`、`detailOf(text: string, id: string): Detail | null`（B2，`station-ui/src/lib/detail.ts`）；`SessionTimeline(props: { detail: Detail; now: number })`、`SessionTalk(props: { detail: Detail; now: number; talk?: TalkPage | null; onMore?(): void })`、`SessionDispatch(props: { detail: Detail; now: number })`、`SessionCost(props: { detail: Detail })`（B2，`station-ui/src/components/SessionTabs.tsx`）；Task 1 的 `StageWin`、`SessionRow`、`stagesOf`、`spanLabel`、`hm`
- Produces: `Session(props: PageProps)` 不變；`route.parts[1]` 是分頁 key：`timeline` | `cost` | `dispatch` | `talk` | `card`（其餘值當 `timeline`），切分頁呼叫 `go(hrefOf('session', id, key))`；DOM：`[role="tab"]` 五個、`[role="tabpanel"]#panel-<key>`、`[data-block="session-pane"]` 帶 `data-state` 為 `loading` | `none` | `list`、`[data-block="intercepts"]`、`data-action="retry-detail"`
- 對話頁的決定：本組**傳** `talk` 與 `onMore`。第一次開「對話」分頁（且 session 有 transcript）時 `getJson<TalkPage>('/station/talk/<id>?from=0')`；`onMore` 從已有的輪數接著讀（`?from=<turns.length>`）並把 `turns` 接在後面，讀完（`turns.length >= total`）就不再給 `onMore`。讀不到（沒有 transcript 時是 404）就讓 `talk` 留 `null`，`SessionTalk` 照 B2 的寫法改從 `detail.events` 列提示、站與關卡。

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test。在 `station-ui/src/components/Session.test.tsx`：第一行的 import 改成 `import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';`；下面第一段放在 `import { Session } from './Session';` 下一行（`vi.hoisted` 與 `vi.mock` 會被提到最前面，元件回字串所以 factory 裡不用 JSX；`seen` 記下最後一次交給 `SessionTalk` 的 `onMore`）；第二段接在檔尾。

In `station-ui/src/components/Session.test.tsx`, below the imports:

```tsx
const seen = vi.hoisted(() => ({ onMore: null as null | (() => void) }));
vi.mock('@/components/SessionTabs', () => ({
  SessionTimeline: () => '經過分頁', SessionCost: () => '花費分頁', SessionDispatch: () => '派工分頁',
  SessionTalk: (p: { talk?: { total: number; turns: unknown[] } | null; onMore?(): void }) => {
    seen.onMore = p.onMore ?? null;
    return p.talk ? '對話 ' + p.talk.turns.length + '/' + p.talk.total + (p.onMore ? ' 還有' : '') : '對話分頁';
  },
}));
```

In `station-ui/src/components/Session.test.tsx`, at the end of the file:

```tsx
const DETAIL = { events: [{ t: NOW - 70 * MIN, kind: 'out', text: 'station parity inventory' }] };
// 細節檔照 lib/station.js:1280-1281 寫兩句：先保證全域物件在，再放這個 id 那一筆。
const script = (id: string, d: object) =>
  'window.STATION_DETAIL = window.STATION_DETAIL || {};\nwindow.STATION_DETAIL[' + JSON.stringify(id) + '] = ' + JSON.stringify(d) + ';';
const withDetail = { ...ROW, hasDetail: true };
const panel = () => document.querySelector('[role="tabpanel"]') as HTMLElement;
const aside = () => document.querySelector('[data-block="session-pane"]') as HTMLElement;
const talkCalls = () => net.mock.calls.map(([u]) => u).filter((u) => u.startsWith('/station/talk/'));
const TALK = (from: number, n: number) => ({ total: 3, from, counts: { user: 2, claude: 1, compact: 0 }, skipped: {}, turns: Array.from({ length: n }, () => ({ kind: 'user', text: '開始' })) });

describe('Session tabs', () => {
  beforeEach(() => { vi.useRealTimers(); seen.onMore = null; });
  it('shows five tabs with 經過 selected, a click or ArrowRight goes to that tab, and no Pane file yet is said', async () => {
    const p = props();
    render(<Session {...p} />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => t.textContent)).toEqual(['經過', '花費', '派工', '對話', '任務卡']);
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    fireEvent.click(tabs[3]);
    expect(p.go).toHaveBeenCalledWith('#/s/' + ID + '/talk');
    fireEvent.keyDown(tabs[0], { key: 'ArrowRight' });
    expect(p.go).toHaveBeenLastCalledWith('#/s/' + ID + '/cost');
    await waitFor(() => expect(aside().getAttribute('data-state')).toBe('none'));
    expect(aside().textContent).toContain('還沒有 Pane 檔');
  });
  it('經過 reads the two-statement detail script, mounts SessionTimeline, and keeps 攔截 under it', async () => {
    detailBody = script(ID, DETAIL);
    render(<Session {...props([withDetail])} />);
    await waitFor(() => expect(panel().textContent).toContain('經過分頁'));
    expect(net.mock.calls.some(([u]) => u === '/station/detail/' + ID + '.js')).toBe(true);
    expect(panel().querySelector('[data-block="intercepts"]')).not.toBeNull();
  });
  it('a detail script that does not carry this id is a failed read with a retry', async () => {
    detailBody = script('someone-else', DETAIL);
    render(<Session {...props([withDetail], '#/s/' + ID + '/cost')} />);
    await screen.findByRole('button', { name: '重新讀取細節' });
    expect(panel().textContent).toContain('細節檔裡沒有這個 session');
  });
  it('no transcript: 花費 says why it is empty', () => {
    render(<Session {...props([ROW], '#/s/' + ID + '/cost')} />);
    expect(panel().id).toBe('panel-cost');
    expect(panel().textContent).toContain('沒有這個 session 的 transcript');
  });
  it('a detail that cannot be read says why, and 重新讀取細節 hands the new read to the B2 component', async () => {
    render(<Session {...props([withDetail], '#/s/' + ID + '/dispatch')} />);
    const again = await screen.findByRole('button', { name: '重新讀取細節' });
    detailBody = script(ID, DETAIL);
    fireEvent.click(again);
    await waitFor(() => expect(panel().textContent).toBe('派工分頁'));
  });
  it('對話 reads the first page of turns, hands it to SessionTalk, and onMore asks from the turns held', async () => {
    detailBody = script(ID, DETAIL);
    talkPages = { 0: TALK(0, 2), 2: TALK(2, 1) };
    render(<Session {...props([withDetail], '#/s/' + ID + '/talk')} />);
    await waitFor(() => expect(panel().textContent).toBe('對話 2/3 還有'));
    act(() => seen.onMore!());
    await waitFor(() => expect(panel().textContent).toBe('對話 3/3'));
    expect(talkCalls()).toEqual(['/station/talk/' + ID + '?from=0', '/station/talk/' + ID + '?from=2']);
  });
  it('no talk page (404) still draws 對話 from the detail', async () => {
    detailBody = script(ID, DETAIL);
    render(<Session {...props([withDetail], '#/s/' + ID + '/talk')} />);
    await waitFor(() => expect(panel().textContent).toBe('對話分頁'));
    expect(talkCalls()).toHaveLength(1);
  });
  it('the Pane aside shows the rows hooks/pane.ts wrote', async () => {
    paneBody = { at: NOW, rows: [{ block: 'stage', text: 'design 2/6 · 等你 4:00' }], away: null };
    render(<Session {...props()} />);
    await waitFor(() => expect(aside().getAttribute('data-state')).toBe('list'));
    expect(aside().textContent).toContain('design 2/6 · 等你 4:00');
  });
  it('任務卡 lists each stage with its gate answer and report, and a dash for a decision not made', () => {
    const rec = { dir: '.fankeel/build/task-20261117T001200', files: ['survey.md', 'survey-answer.md'], error: null, card: null,
      answers: { survey: { head: 'Survey -> Design', answer: 'Go to Design (Recommended)', more: 0 } } };
    render(<Session {...props([{ ...ROW, taskRecord: rec }], '#/s/' + ID + '/card')} />);
    const rows = panel().querySelectorAll('tbody tr');
    expect(rows[0].textContent).toContain('Go to Design (Recommended)');
    expect(rows[0].querySelector('a')!.getAttribute('href')).toBe('/station/page/' + ID + '/.fankeel/build/task-20261117T001200/survey.md');
    expect(rows[1].textContent).toContain('進行中');
    expect(panel().querySelector('dd [aria-label="沒有資料"]')).not.toBeNull();
  });
  it('攔截 tells an unreadable log from an empty one', () => {
    const { rerender } = render(<Session {...props([{ ...ROW, intercepts: { error: 'EACCES' } }])} />);
    expect(document.querySelector('[data-block="intercepts"] [role="alert"]')!.textContent).toContain('EACCES');
    rerender(<Session {...props([{ ...ROW, intercepts: { total: 0 } }])} />);
    expect(document.querySelector('[data-block="intercepts"]')!.textContent).toContain('沒有攔截');
  });
});
```

2. Run it and watch it fail：

```sh
cd station-ui && npx vitest run src/components/Session.test.tsx
```

預期：`Session tabs` 的 10 條失敗（`getAllByRole('tab')` 找不到、`[role="tabpanel"]` 是 null），Task 1 的 12 條照樣過。

3. Write the minimal implementation。在 `station-ui/src/components/Session.tsx`：

In `station-ui/src/components/Session.tsx`, replace `import type { KeyboardEvent } from 'react';` with the first line below, and add the other three right under `import { Button } from '@/components/ui/button';`:

```tsx
import type { KeyboardEvent, ReactNode } from 'react';
import { SessionCost, SessionDispatch, SessionTalk, SessionTimeline } from '@/components/SessionTabs';
import { detailOf, detailUrl, type Detail, type TalkPage } from '@/lib/detail';
import { getJson, getText, type Got } from '@/lib/fetch';
```

In `station-ui/src/components/Session.tsx`, replace the whole `type SessionRow = Row & { … };` declaration (four lines) with:

```tsx
type TaskRecord = { dir: string; files: string[]; error: string | null; answers: Record<string, { head: string; answer: string; more: number }>;
  card: { ask: string; decide: string; stops: { stage: string; mins: number | null; usd: number | null; report: string | null }[]; commits: { sha: string; subject: string }[]; files: string[] } | null };
type Intercepts = { total?: number; error?: string; byRule?: { hook: string; rule: string; n: number }[]; recent?: { at: string; hook: string; rule: string; digest: string; decision: string }[] };
type SessionRow = Row & {
  route?: string[]; started?: string | null; model?: string | null; effort?: string | null;
  usd?: number; agentUsd?: number; agents?: number; stages?: StageWin[]; hasDetail?: boolean;
  taskRecord?: TaskRecord | null; intercepts?: Intercepts | null;
};
```

In `station-ui/src/components/Session.tsx`, insert this block right above `export function Session(`:

```tsx
type PaneRecord = { at: number; rows: { block: string; text: string }[]; away: { since: number; passed: string[]; stopped: { kind: string; command: string }[] } | null };
const TABS = [['timeline', '經過'], ['cost', '花費'], ['dispatch', '派工'], ['talk', '對話'], ['card', '任務卡']] as const;
type TabKey = (typeof TABS)[number][0];
const tabOf = (p: string | undefined): TabKey => TABS.find(([k]) => k === p)?.[0] ?? 'timeline';
// station-data.js 每 3 秒重讀一次、now 跟著變；2.5 秒的門檻讓 Pane 檔每輪最多讀一次。
const PANE_MS = 2500;
const NO_ROW = '細節檔裡沒有這個 session';
const when = (at: string) => (Number.isFinite(Date.parse(at)) ? hm(Date.parse(at)) : '—');

// 細節檔是兩句（lib/station.js:1280-1281），不能用 getScript：先拿文字，再由 B2 的 detailOf 取出這個 id 那一筆。
function useDetail(id: string, has: boolean, updated: unknown) {
  const [got, setGot] = useState<{ id: string; got: Got<Detail> } | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    let alive = has;
    if (has) {
      void getText(detailUrl(id)).then((r) => {
        const d = r.ok ? detailOf(r.data, id) : null;
        const g: Got<Detail> = !r.ok ? r : d ? { ok: true, data: d } : { ok: false, status: 200, why: NO_ROW };
        if (alive) setGot({ id, got: g });
      });
    }
    return () => { alive = false; };
  }, [id, has, String(updated), round]);
  return [has && got && got.id === id ? got.got : null, () => setRound((n) => n + 1)] as const;
}
// 對話的每一輪不在細節檔裡：第一次開對話分頁時讀 /station/talk/<id>?from=0（scripts/station.js:751,804），
// onMore 從已有的輪數接著讀、接在後面。讀不到就留 null，SessionTalk 改從 detail.events 列。
function useTalk(id: string, on: boolean) {
  const [held, setHeld] = useState<{ id: string; page: TalkPage } | null>(null);
  const busy = useRef(false);
  const page = held && held.id === id ? held.page : null;
  const load = (from: number) => {
    if (busy.current) return;
    busy.current = true;
    void getJson<TalkPage>('/station/talk/' + encodeURIComponent(id) + '?from=' + from).then((r) => {
      busy.current = false;
      if (!r.ok) return;
      const next = r.data;
      setHeld((h) => ({ id, page: h && h.id === id && from > 0 ? { ...next, turns: h.page.turns.concat(next.turns) } : next }));
    });
  };
  useEffect(() => {
    if (on && !page) load(0);
  }, [id, on]);
  return [page, page && page.turns.length < page.total ? () => load(page.turns.length) : undefined] as const;
}
function usePane(id: string, now: number) {
  const [got, setGot] = useState<{ id: string; got: Got<PaneRecord> } | null>(null);
  const last = useRef({ id: '', at: -Infinity });
  useEffect(() => {
    if (!id || (last.current.id === id && now - last.current.at < PANE_MS)) return;
    last.current = { id, at: now };
    void getJson<PaneRecord>('/station/pane/' + encodeURIComponent(id) + '.json').then((r) => setGot({ id, got: r }));
  }, [id, now]);
  return got && got.id === id ? got.got : null;
}

function InterceptsBlock({ m }: { m: Intercepts | null | undefined }) {
  return (
    <section data-block="intercepts" className="sd-sec" aria-labelledby="ic-h">
      <h3 id="ic-h" className="sd-h3">攔截 <span className="sd-muted tabular-nums">{m && !m.error ? String(m.total ?? 0) : '—'}</span></h3>
      {!m ? <p className="sd-muted">這份資料還沒帶攔截紀錄。</p>
        : m.error ? <p role="alert">攔截日誌讀不到（<code className="sd-code">{m.error}</code>）；這段時間的攔截沒有算進來，其他內容照常。</p>
        : !m.total ? <p className="sd-muted">沒有攔截：hook 每攔下一次 tool call 就記一行，這個 session 到現在一行也沒有。</p>
        : (
          <>
            <div className="sd-scroll">
              <table className="sd-table">
                <caption className="sr-only">依 hook 與 rule 的攔截次數</caption>
                <thead><tr><th scope="col">hook</th><th scope="col">rule</th><th scope="col" className="sd-num">次數</th></tr></thead>
                <tbody>{(m.byRule ?? []).map((r) => <tr key={r.hook + r.rule}><td>{r.hook}</td><td><code className="sd-code">{r.rule}</code></td><td className="sd-num tabular-nums">{r.n}</td></tr>)}</tbody>
              </table>
            </div>
            <ol className="sd-list" aria-label="最近 10 條，新的在上">
              {(m.recent ?? []).slice(0, 10).map((r, i) => <li key={i} title={r.digest}><span className="tabular-nums">{when(r.at)}</span> {r.hook} · {r.rule} <code className="sd-code">{r.digest}</code> {r.decision}</li>)}
            </ol>
          </>
        )}
    </section>
  );
}

function CardTab({ s }: { s: SessionRow }) {
  const rec = s.taskRecord ?? null;
  if (rec && rec.error) return <p role="alert" className="sd-empty">讀不到這個任務的紀錄（<code className="sd-code">{rec.dir}</code>：{rec.error}）。頁面 3 秒後會自己再讀。</p>;
  const c = rec ? rec.card : null;
  const stops = c && c.stops.length ? c.stops.map((x) => ({ ...x, run: false })) : stagesOf(s).map((g) => {
    const run = s.state === 'live' && g.stage === s.stage;
    return { stage: g.stage, mins: run ? null : Math.round((g.to - g.from) / 60e3), usd: typeof g.usd === 'number' ? g.usd : null,
      report: rec && rec.files.includes(g.stage + '.md') ? g.stage + '.md' : null, run };
  });
  const href = (f: string | null) => (rec && f ? '/station/page/' + encodeURIComponent(s.id) + '/' + rec.dir + '/' + encodeURIComponent(f) : null);
  return (
    <div className="sd-card-tab">
      <dl className="sd-kv-col">
        <div><dt>要求</dt><dd dir="auto">{(c && c.ask) || s.task || '（未命名）'}</dd></div>
        <div><dt>決定</dt><dd>{c && c.decide ? <span dir="auto">{c.decide}</span> : <><Missing /> <span className="sd-muted">design 關卡回答後寫在這裡</span></>}</dd></div>
      </dl>
      <div className="sd-scroll">
        <table className="sd-table">
          <caption className="sr-only">每一站</caption>
          <thead><tr><th scope="col">stage</th><th scope="col" className="sd-num">耗時</th><th scope="col">關卡回答</th><th scope="col" className="sd-num">花費</th><th scope="col">報告</th></tr></thead>
          <tbody>
            {stops.map((x) => {
              const a = rec ? rec.answers[x.stage] : undefined;
              const h = href(x.report);
              return (
                <tr key={x.stage}>
                  <td><span className="sd-stage">{x.stage}</span></td>
                  <td className="sd-num tabular-nums">{x.run ? '進行中' : x.mins === null ? <Missing /> : spanLabel(x.mins * 60e3)}</td>
                  <td dir="auto">{a ? a.answer : x.run && isWaiting(s) ? <span className="sd-muted">等你回答</span> : <Missing />}</td>
                  <td className="sd-num tabular-nums">{x.usd === null ? <Missing /> : usd(x.usd)}</td>
                  <td>{h ? <a className="sd-link" href={h}>{x.report}</a> : <Missing />}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="sd-muted">commit {c ? c.commits.length : 0} · 改了的檔 {c ? c.files.length : 0}{c && c.commits.length ? '' : '：build 開始提交後，這裡由新到舊列出。'}</p>
      {c && c.commits.length > 0 && <ol className="sd-list">{c.commits.map((x) => <li key={x.sha}><code className="sd-code">{x.sha.slice(0, 7)}</code> <span dir="auto">{x.subject}</span></li>)}</ol>}
    </div>
  );
}

function PaneAside({ got }: { got: Got<PaneRecord> | null }) {
  const a = got && got.ok ? got.data.away : null;
  const list = (xs: ReactNode[]) => <ul className="sd-list">{xs.length ? xs.map((x, i) => <li key={i} dir="auto">{x}</li>) : <li><Missing /></li>}</ul>;
  return (
    <aside data-block="session-pane" className="sd-pane" aria-labelledby="pane-h" data-state={!got ? 'loading' : got.ok ? 'list' : 'none'}>
      <div className="sd-pane-top">
        <h2 id="pane-h" className="sd-h2">Pane</h2>
        {got && got.ok && <span className="sd-muted">更新於 <span className="tabular-nums">{hm(got.data.at)}</span></span>}
      </div>
      {!got ? <p className="sd-muted" role="status">讀取 Pane…</p>
        : !got.ok ? <p className="sd-muted"><b>還沒有 Pane 檔</b>　這個 session 有任務時，Pane 每次重畫就寫一次。<code className="sd-code">{got.why}</code></p>
        : (
          <>
            {a && (
              <div className="sd-sec" data-block="pane-away">
                <h3 className="sd-h3">離開中 · 自 {hm(a.since)}</h3>
                <p className="sd-muted">代答過的關卡</p>{list(a.passed)}
                <p className="sd-muted">停下等你的指令</p>{list(a.stopped.map((x) => <><b>{x.kind}</b> <code className="sd-code">{x.command}</code></>))}
              </div>
            )}
            <pre className="sd-pane-rows">{got.data.rows.map((r, i) => <span key={i} data-pane-block={r.block}>{r.text + '\n'}</span>)}</pre>
          </>
        )}
    </aside>
  );
}

type BodyProps = { s: SessionRow; tab: TabKey; detail: Got<Detail> | null; retry(): void; talk: TalkPage | null; onMore?(): void; now: number; go(hash: string): void };

function SessionBody({ s, tab, detail, retry, talk, onMore, now, go }: BodyProps) {
  const tabs = useRef<(HTMLAnchorElement | null)[]>([]);
  const open = (i: number) => (go(hrefOf('session', s.id, TABS[i][0])), tabs.current[i]?.focus());
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = TABS.length;
    const j = e.key === 'ArrowRight' ? (i + 1) % n : e.key === 'ArrowLeft' ? (i + n - 1) % n : e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : -1;
    if (j >= 0) (e.preventDefault(), open(j));
  };
  const need = (draw: (d: Detail) => ReactNode): ReactNode =>
    !s.hasDetail ? <p className="sd-empty">這台機器上沒有這個 session 的 transcript，經過、派工、花費與對話讀不到。</p>
      : !detail ? <p className="sd-empty" role="status" aria-busy="true">讀取細節…</p>
      : !detail.ok ? (
        <div role="alert" className="sd-empty">
          <p>細節讀不到（{detail.why}）。</p>
          <Button variant="outline" size="sm" data-action="retry-detail" onClick={retry}>重新讀取細節</Button>
        </div>
      ) : draw(detail.data);
  const panel = tab === 'cost' ? need((d) => <SessionCost detail={d} />)
    : tab === 'dispatch' ? need((d) => <SessionDispatch detail={d} now={now} />)
    : tab === 'talk' ? need((d) => <SessionTalk detail={d} now={now} talk={talk} onMore={onMore} />)
    : tab === 'card' ? <CardTab s={s} />
    : <>{need((d) => <SessionTimeline detail={d} now={now} />)}<InterceptsBlock m={s.intercepts} /></>;
  return (
    <section data-block="session-tabs" className="sd-tabs" aria-label="session 的紀錄">
      <div role="tablist" aria-label="session 的分頁" className="sd-tablist">
        {TABS.map(([k, label], i) => (
          <a key={k} ref={(el) => { tabs.current[i] = el; }} role="tab" id={'tab-' + k} aria-controls={'panel-' + k}
            aria-selected={k === tab} tabIndex={k === tab ? 0 : -1} href={hrefOf('session', s.id, k)} className="sd-tab"
            onClick={(e) => (e.preventDefault(), open(i))} onKeyDown={(e) => onKey(e, i)}>{label}</a>
        ))}
      </div>
      <div role="tabpanel" id={'panel-' + tab} aria-labelledby={'tab-' + tab} data-block={'session-' + tab} className="sd-panel">{panel}</div>
    </section>
  );
}
```

In `station-ui/src/components/Session.tsx`, in `Session`: change the signature to `export function Session({ data, load, now, route, go, reload }: PageProps) {` and insert the first three lines below right above `if (!s) {` (hooks run before the early return); then in the last return, put the fourth line right under the TerminalGate line and the fifth right under the closing div of sd-grid:

```tsx
  const [detail, retry] = useDetail(id, Boolean(s && s.hasDetail), s ? s.updated : null);
  const [talk, more] = useTalk(id, Boolean(s && s.hasDetail) && tabOf(route.parts[1]) === 'talk');
  const pane = usePane(s ? id : '', now);
        <PaneAside got={pane} />
      <SessionBody s={s} tab={tabOf(route.parts[1])} detail={detail} retry={retry} talk={talk} onMore={more} now={now} go={go} />
```

4. 在 `station-ui/src/components/Session.css` 檔尾加：

In `station-ui/src/components/Session.css`, at the end:

```css
.sd-pane { display: flex; flex-direction: column; gap: 16px; align-self: start; min-inline-size: 0; padding: 16px; border: 1px solid var(--border); border-radius: var(--radius); }
.sd-pane-top { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 8px 16px; font-size: 0.875rem; }
.sd-h2 { font-size: 1rem; font-weight: 600; }
.sd-h3 { display: flex; gap: 8px; font-size: 0.875rem; font-weight: 600; }
.sd-sec, .sd-list, .sd-card-tab { display: flex; flex-direction: column; gap: 8px; }
.sd-list { gap: 4px; font-size: 0.875rem; }
.sd-pane-rows { margin: 0; font-family: ui-monospace, monospace; font-size: 0.75rem; white-space: pre-wrap; overflow-wrap: anywhere; }
.sd-tabs, .sd-panel { display: flex; flex-direction: column; gap: 24px; min-inline-size: 0; }
.sd-tablist { display: flex; flex-wrap: wrap; gap: 4px; border-block-end: 1px solid var(--border); }
.sd-tab { display: inline-flex; align-items: center; min-block-size: 36px; padding: 0 16px; border-block-end: 2px solid transparent; color: var(--sd-muted-ink); transition: color 150ms, border-color 150ms; }
.sd-tab:hover, .sd-tab[aria-selected='true'] { color: var(--foreground); }
.sd-tab:active { background: var(--accent); }
.sd-tab:focus-visible { outline: 2px solid var(--ring); outline-offset: -2px; }
.sd-tab[aria-selected='true'] { border-block-end-color: var(--primary); font-weight: 500; }
@media (pointer: coarse) { .sd-tab { min-block-size: 44px; } }
.sd-table { inline-size: 100%; border-collapse: collapse; font-size: 0.875rem; }
.sd-table th, .sd-table td { padding: 8px; border-block-end: 1px solid var(--border); text-align: start; vertical-align: top; }
.sd-table th, .sd-kv-col dt, .sd-empty { color: var(--sd-muted-ink); }
.sd-table th { font-weight: 500; }
.sd-table .sd-num { text-align: end; white-space: nowrap; }
.sd-stage { white-space: nowrap; }
.sd-empty { display: flex; flex-direction: column; align-items: flex-start; justify-content: center; gap: 8px; min-block-size: 5rem; font-size: 0.875rem; }
.sd-kv-col { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 8px 16px; }
.sd-kv-col > div { display: contents; }
```

5. Run it and watch it pass，再把整個 station-ui 跑一次：

```sh
cd station-ui && npx vitest run src/components/Session.test.tsx && npm run check && npm test
```

預期：`Session.test.tsx` 22 條全過；`tsc --noEmit` 沒有輸出；`vitest run` 全綠。

6. Commit：`git add station-ui/src/components/Session.tsx station-ui/src/components/Session.css station-ui/src/components/Session.test.tsx`，訊息 `feat: station v2 session page tabs, talk page, task card and Pane aside`。

## Coverage

| promise | task |
|---|---|
| F1 guest 回答 gate，3 步，entry home；session 詳情 (new React)；舊 `#/s/<id>` (removed)；largest block 關卡卡片；done when 卡片顯示「已送出」，`data-action="answer"` | Task 1（卡片、`data-action="answer"`、「已送出」）；舊頁 removed 由 X 組做，進入點 home 由 A／W 組接 |
| task — typical「TODO 全表盤點」，extreme「120 字的任務列」 | Task 1（`sd-h1` 換行不截，`overflow-wrap: anywhere`） |
| stage / route — typical「design 2/6」，extreme「7 站全開」 | Task 1（`stepsOf`、`sd-route` 換行；關卡插在目前那站後面） |
| gate question — typical「Survey -> Design \| fankeel : …？」，extreme「4 題、每題 4 選項、描述 100 字」，0 / 1 / 4 列 | Task 1（0 題：`TerminalGate`；1 題：數字鍵與 kbd；4 題：「送出 4 個答案」測試） |
| 每頁 vitest 斷言 flow 表的 `data-action`（answer …）存在且按下後狀態變成 done when 那一格 | Task 1（`answer shows 已送出 at once…` 測試） |
| timeline — 6 個 stage 事件／300 個事件（B2 的資料列） | Task 2 在「經過」分頁掛 B2 的 `SessionTimeline`（列與分頁在 B2）；本組測兩句細節檔的讀法、不帶這個 id 時的重試 |
