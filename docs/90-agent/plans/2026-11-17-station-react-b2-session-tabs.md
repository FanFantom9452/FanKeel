---
status: design-intent
last_verified: 2026-11-17
---

# Station React B2 — session 詳情的分頁內容 Implementation Plan

**Goal:** 把舊 session 頁的經過、花費、派工、對話四個分頁改寫成只吃 props 的 React 元件，加上 `Detail` 型別與把它算成列的純函式，給 B1 的 `Session.tsx` 放進分頁。
**Architecture:** `station-ui/src/lib/detail.ts` 是 `lib/detail.js` `extract()` 加 `lib/station.js:1279` `serializeDetail` 補欄位後那個物件的型別，以及 `timelineRows`、`costByStage`、`agentViews`、`talkOutline` 四個純函式（數字在這裡四捨五入一次，畫面只相加）。`station-ui/src/components/SessionTabs.tsx` 匯出五個元件，各自一個 `data-block`，表格包在 A 的 `.sd-scroll` 裡，長字從中間截斷。分頁列、讀資料、載入與錯誤狀態都在 B1。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`tsc --noEmit`，strict）、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、Tailwind 4.3.5、既有的 `@/components/ui/button`（shadcn）。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- 不加任何依賴：CONTRIBUTING.md「Issue first」的 Maintenance 條（no new dependency）；`station-ui/package.json` 的 devDependencies 照現在的版本用，`react` `19.3.1`、`typescript` `7.0.2`、`vitest` `5.1.0`、`@testing-library/react` `16.3.3`、`tailwindcss` `4.3.5`、`lucide-react` `1.72.0`。
- `station-ui/tsconfig.json`：`strict: true`、`moduleResolution: bundler`、`jsx: react-jsx`、`paths: { "@/*": ["./src/*"] }`；`npm run check` 是 `tsc --noEmit`，必須綠。
- B2 依賴 A（索引 B2 列的依賴欄）：A 把 `station-ui/vite.config.ts` 的 `test.include` 改成 `['src/**/*.test.{ts,tsx}']`（共用介面 `vite.config.ts` 列），`src/lib/detail.test.ts` 因此會被收；A 也把 `.sd-scroll`、`--sd-ok`、`--sd-warn`、`--sd-muted-ink` 寫進 `index.css`。vitest 其餘設定照舊：`environment: 'jsdom'`、`setupFiles: ['./src/vitest-setup.ts']`。
- 測試指令只跑自己的檔：`cd station-ui && npx vitest run <file>`；整組做完 `npm run check` 與 `npm test`（`vitest run`）在 station-ui 都綠。
- 不重建 `assets/station-v2/`（只有 W 組重建）；不改 `assets/station/`、`lib/station.js`、`lib/detail.js`、`scripts/station.js`。
- 舊頁 `assets/station/` 歸 X（X 在 W 之後才刪），不在共用介面，所以不列進任何 task 的 `Read:`；實作時可以開來對照讀法，但不依賴它還在：Task 1 對照 `list-state.js:13,39`（`window.STATION_DETAIL[id]`）、`dispatch-table.js:63-152`（狀態、步驟、花費）、`session-body.js`（`costModel`、`stageShare`）；Task 2 對照 `session-body.js` 的 `costHtml`、`dispatch-table.js` 的 `replayHtml`（`dropped` 的說法）；Task 3 對照 `session-talk.js`（「已顯示 n / m 輪」「再載入 100 輪」）、`session-dispatch.js`、`dispatch-table.js` 的 `agentRow`、`agentBody`。
- 畫面文字寫繁體中文，照 `mockup.html` 的字（「經過」「花費」「派工」「對話」「這個 session 花了」「做了多久」）；檔頭註解用中文，格式照 `station-ui/src/components/Home.tsx:1`：`// station-ui/src/<path> — 說明`。
- 缺值畫 `Missing`（`station-ui/src/components/BlockState.tsx:8`，灰色破折號、`aria-label="沒有資料"`），不寫「還沒有」也不寫 0（mockup-review operate 8）。
- 次要文字用 `text-muted-foreground`，不用 opacity；連結與可點的列至少 `min-h-6`，`pointer-coarse:min-h-11`，有 `active:` 狀態（`Home.tsx:2-3`、`Home.tsx:130`）；間距只用 4/8/16 表上的值（`gap-1`、`gap-2`、`gap-4`、`gap-8`、`p-4`）。
- 頁面自己的樣式放 `station-ui/src/components/SessionTabs.css`，由 `SessionTabs.tsx` `import`，不改 `index.css`（索引 共用介面 `index.css` 列）。
- 空狀態保留表頭（mockup-review operate 6）；表格一頁不超過 200 列再分頁（operate 7），這裡一頁 100。
- 長字從中間截，全文放 `title`（mockup-review data-extremes 3、4）。

## Risks

- `station/detail/<id>.js` 是兩行：`window.STATION_DETAIL = window.STATION_DETAIL || {};` 再 `window.STATION_DETAIL["<id>"] = <json>;`（`lib/station.js:1280-1281`），A 的 `getScript` 只讀單一句 — Task 1 — 先讀 `lib/station.js:1274-1282` 確認兩行格式還在；B1 照共用介面 `detail.ts` 列用 `getText(detailUrl(id))` 再 `detailOf(text, id)`，格式變了就改 `detailOf` 並在回報寫明。
- 對話的每一輪不在 `Detail` 裡，在 `GET /station/talk/<id>`（`scripts/station.js:751`，形狀是 `lib/conversation.js:236-238` `pageOf` 的回傳），而共用介面的 `SessionTalk` 只有 `{ detail; now }` — Task 3 — 沒有 `talk` 時畫 `detail.events` 裡的提示、stage 與關卡；`talk`、`onMore` 是選填，B1 照共用介面只傳 `{ detail, now }` 也過 `npm run check`。
- `steps[id]` 的欄位（`k`、`f`、`c`、`r`、`w`、`p`、`prompt`、`droppedN`）是從 `assets/station/dispatch-table.js:63-152` 的讀法反推，`lib/replay.js` 的 `stepsOf` 沒逐行核 — Task 3 — 先讀 `lib/replay.js` 的 `stepsOf` 回傳，欄位不同就改 Task 1 的 `Steps` 型別並在回報寫明。
- `readDetail` 在 transcript 不見時回舊 VERSION 的快取（`lib/detail.js:997-1003`），舊快取可能少 `days`、`events`、`rows` — Task 1 — 每個函式讀陣列都 `|| []`，Step 1 有一條測試把三個欄位拿掉。
- `.sd-scroll` 與 `--sd-ok`、`--sd-warn`、`--sd-muted-ink` 是 A 寫進 `index.css` 的，B2 在 A 之後開始 — Task 2、Task 3 — 只當 class 字串與 CSS 變數用，測試不斷言計算後的樣式；開工前 `grep -n "sd-scroll" station-ui/src/index.css` 沒有結果就停下回報，A 沒落地。

## Task 1: `Detail` 型別與四個分頁的列

**Files:**
- Modify: `station-ui/src/lib/detail.ts` — 新檔：`Detail` 與它的子型別、`detailUrl`、`detailOf`、`blankDetail`、格式化函式、`timelineRows`、`costByStage`、`agentViews`、`talkOutline`
- Read: `lib/detail.js` — `extract()`（:892-983）回傳的每個欄位，`statesOf`（:1051）的 `running`/`done`/`lost`
- Read: `lib/station.js` — `serializeDetail`（:1274-1282）補的 `tasks`、`states`、`since`、`gate`、`shells` 與兩行腳本格式
- Read: `lib/usage.js` — 派工（:583-596）與 agent 列（:621-636）的欄位
- Read: `lib/replay.js` — 事件的八種 `kind`（:102-162）
- Test: `station-ui/src/lib/detail.test.ts`

**Interfaces:**
- Consumes: none
- Produces: `export type Detail`；`export type TalkPage`；`export const detailUrl = (id: string) => '/station/detail/' + encodeURIComponent(id) + '.js'`；`export function detailOf(text: string, id: string): Detail | null`（以上四個是共用介面 `detail.ts`、`SessionTabs.tsx` 兩列給 B1 的；以下只在 B2 內用）；`Tokens`、`DayRow`、`SeqStep`、`GateWait`、`Point`、`Dispatch`、`AgentRow`、`Step`、`Steps`、`GateQA`、`DetailEvent`、`AgentState`、`TalkTurn`、`TimelineKind`、`CostStage`（型別）；`blankDetail(sessionId: string): Detail`；`clockText(ms: number | null): string | null`；`took(ms: number | null): string | null`；`money = (n: number | null | undefined) => string | null`；`dollars = (cents: number) => string`；`modelLabel(id: string | null): string | null`；`stageAt(seq: SeqStep[] | undefined, t: number | null): string | null`；`TimelineRow = { key: string; kind: TimelineKind; time: string | null; stage: string | null; text: string; took: string | null; usd: string | null }`；`timelineRows(d: Detail, now: number): TimelineRow[]`；`Cost = { priced: boolean; total: number; main: number; agent: number; estimated: boolean; compacts: number; unpriced: string[]; stages: CostStage[] }`（金額單位是分）；`costByStage(d: Detail): Cost`；`AgentView = { id: string; label: string; role: string; model: string | null; stage: string | null; state: AgentState; from: number | null; took: string | null; usd: string | null; unpriced: string[]; steps: Step[]; prompt: string | null; more: number }`；`agentViews(d: Detail, now: number): AgentView[]`；`TalkItem = { key: string; kind: 'you' | 'gate' | 'sep'; time: string | null; text: string }`；`talkOutline(d: Detail): TalkItem[]`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `station-ui/src/lib/detail.test.ts`, write:

```ts
// station-ui/src/lib/detail.test.ts — Detail 的讀法與四個分頁的列。
import { describe, expect, it } from 'vitest';
import { agentViews, blankDetail, clockText, costByStage, detailOf, detailUrl, dollars, modelLabel, talkOutline, timelineRows, took } from './detail';
import type { DayRow, Detail, DetailEvent } from './detail';

const T0 = new Date(2026, 10, 17, 0, 12).getTime();
const MIN = 60e3;
const Z = { input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
const day = (stage: string | null, who: DayRow['who'], usd: number | null): DayRow => ({
  day: '2026-11-17', stage, model: 'claude-opus-5-5', who, type: null, tokens: Z, cost: null, usd, estimated: false,
});
const row = (id: string, over: Partial<Detail['rows'][number]>): Detail['rows'][number] => ({
  id, surface: 'agent', disp: null, turn: null, label: id, agentType: 'fankeel:fankeel-reader', alias: null, phase: null, parent: null,
  requests: 1, model: 'claude-sonnet-5-5', tokens: 0, peak: 0, durMs: 0, from: null, to: null, usd: 0, unpriced: [], estimated: [],
  cost: null, c: 0, k: 0, s: 0, ...over,
});
const EVENTS: DetailEvent[] = [
  { t: T0, kind: 'stage', turn: 1, verb: 'start', stage: 'survey', text: '' },
  { t: T0 + 2 * MIN, kind: 'out', disp: 0, turn: 2, surface: 'agent', text: 'survey stage agent', agentType: 'fankeel:fankeel-brain', alias: 'opus' },
  { t: T0 + 19 * MIN, kind: 'gate', turn: 3, askedAt: T0 + 19 * MIN - 169e3, qs: [{ q: 'Survey？', a: 'Go to Design', own: false, labels: ['Go to Design'] }] },
  { t: T0 + 22 * MIN, kind: 'stage', turn: 4, verb: 'stage', stage: 'design', text: '' },
  { t: T0 + 30 * MIN, kind: 'prompt', text: '繼續', cmd: null },
];
const full = (): Detail => ({
  ...blankDetail('s1'),
  route: ['survey', 'design', 'plan'],
  seq: [{ stage: 'survey', at: T0, source: 'cmd' }, { stage: 'design', at: T0 + 22 * MIN, source: 'cmd' }],
  points: [{ n: 1, t: T0, y: 1, model: null }, { n: 2, t: T0 + 73 * MIN, y: 2, model: null }],
  events: EVENTS,
  dispatches: [{ key: 'k0', turn: 2, surface: 'agent', text: 'survey stage agent', agentType: 'fankeel:fankeel-brain', alias: 'opus', out: T0 + 2 * MIN, back: T0 + 20 * MIN, ret: 900, launch: 0, run: null, agentId: 'a0', ids: ['a0'], phases: [] }],
  rows: [row('a0', { disp: 0, usd: 1.84, from: T0 + 2 * MIN, durMs: 18 * MIN })],
  days: [day('survey', 'main', 1.104), day('survey', 'agent', 1.836), day('design', 'main', 0.894), day('design', 'workflow', 0.376), day('plan', 'main', null)],
});

describe('detail script', () => {
  it('reads the two-line station/detail/<id>.js serializeDetail writes, for that id only', () => {
    const text = 'window.STATION_DETAIL = window.STATION_DETAIL || {};\nwindow.STATION_DETAIL["s 1"] = ' + JSON.stringify(blankDetail('s 1')) + ';\n';
    expect(detailUrl('s 1')).toBe('/station/detail/s%201.js');
    expect(detailOf(text, 's 1')?.sessionId).toBe('s 1');
    expect(detailOf(text, 's2')).toBeNull();
    expect(detailOf('window.STATION_DETAIL["s 1"] = {oops;', 's 1')).toBeNull();
  });
});

describe('formats', () => {
  it('durations, clocks, cents and model ids read the way the mockup writes them', () => {
    expect([took(9e3), took(169e3), took(19 * MIN), took(66 * MIN), took(-1), took(null)]).toEqual(['9 秒', '2 分 49 秒', '19 分', '1 小時 6 分', null, null]);
    expect(clockText(T0)).toBe('00:12');
    expect(clockText(null)).toBeNull();
    expect(dollars(421)).toBe('$4.21');
    expect(['claude-opus-5-5', 'claude-haiku-4-5-20251001', 'claude-sonnet-4-20250514', 'claude-haiku-5', 'gpt-x', null].map(modelLabel))
      .toEqual(['opus 5.5', 'haiku 4.5', 'sonnet 4', 'haiku 5', 'gpt-x', null]);
  });
});

describe('timelineRows', () => {
  it('a stage runs to the next stage or the last request, a dispatch to its return, a gate from its question', () => {
    const rows = timelineRows(full(), T0 + 80 * MIN);
    expect(rows.map((r) => r.kind)).toEqual(['start', 'agent', 'gate', 'start', 'prompt']);
    expect(rows[0]).toMatchObject({ time: '00:12', stage: 'survey', text: '開始 survey', took: '22 分', usd: '$2.94' });
    expect(rows[1]).toMatchObject({ stage: 'survey', text: '派出 survey stage agent · fankeel:fankeel-brain · opus', took: '18 分', usd: '$1.84' });
    expect(rows[2]).toMatchObject({ text: '關卡「Survey？」：你選了 Go to Design', took: '等了 2 分 49 秒', usd: null });
    expect(rows[3]).toMatchObject({ stage: 'design', took: '51 分', usd: '$1.27' });
    expect(rows[4]).toMatchObject({ stage: 'design', text: '你：繼續' });
  });
  it('a dispatch not back yet counts from now, and a stage entered twice is paid once', () => {
    const d = full();
    d.dispatches[0].back = null;
    d.events = [...EVENTS, { t: T0 + 40 * MIN, kind: 'stage', turn: 5, verb: 'stage', stage: 'survey', text: '' }];
    const rows = timelineRows(d, T0 + 6 * MIN);
    expect(rows[1].took).toBe('進行中 4 分');
    expect(rows[5].usd).toBeNull();
  });
});

describe('costByStage', () => {
  it('each stage is rounded to the cent once and every total is the sum of those rows, in route order', () => {
    const c = costByStage({ ...full(), compacts: [{ n: 3, t: T0, pre: 1, post: 0, trigger: 'auto' }] });
    expect(c.stages.map((g) => [g.stage, g.main, g.agent, g.total])).toEqual([['survey', 110, 184, 294], ['design', 89, 38, 127]]);
    expect([c.priced, c.main, c.agent, c.total, c.compacts]).toEqual([true, 199, 222, 421, 1]);
  });
  it('nothing priced is not $0.00, and an old cache missing its arrays still reads', () => {
    expect(costByStage({ ...blankDetail('x'), days: [day('plan', 'main', null)], unpriced: ['claude-new-9'] })).toMatchObject({ priced: false, stages: [], unpriced: ['claude-new-9'] });
    const old = { ...blankDetail('x'), days: undefined, events: undefined, rows: undefined } as unknown as Detail;
    expect(costByStage(old).priced).toBe(false);
    expect(timelineRows(old, T0)).toEqual([]);
    expect(agentViews(old, T0)).toEqual([]);
  });
});

describe('agentViews', () => {
  it('running agents first, then the newest; a running one counts from now; its stage is where its first request fell', () => {
    const d: Detail = {
      ...full(),
      rows: [
        row('a2', { from: T0 + 40 * MIN, durMs: 3 * MIN, usd: 0.13 }),
        row('a1', { from: T0 + 60 * MIN, label: 'mockup shell and session', model: 'claude-opus-5-5', usd: 0.25 }),
        row('a3', { from: T0 + 10 * MIN, durMs: 18 * MIN, unpriced: ['claude-new-9'] }),
      ],
      states: { a1: 'running', a2: 'done' },
    };
    const a = agentViews(d, T0 + 64 * MIN);
    expect(a.map((x) => [x.id, x.state, x.took, x.usd, x.stage])).toEqual([
      ['a1', 'running', '4 分', '$0.25', 'design'],
      ['a2', 'done', '3 分', '$0.13', 'design'],
      ['a3', 'done', '18 分', null, 'survey'],
    ]);
    expect(a[0].model).toBe('opus 5.5');
  });
});

describe('talkOutline', () => {
  it('prompts are yours, a stage is a divider, each gate question is one item with its answer', () => {
    expect(talkOutline(full()).map((t) => [t.kind, t.text])).toEqual([
      ['sep', 'survey'], ['gate', 'Survey？ → Go to Design'], ['sep', 'design'], ['you', '繼續'],
    ]);
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/lib/detail.test.ts
```

It fails with `Failed to resolve import "./detail"`.

3. Write the minimal implementation. In `station-ui/src/lib/detail.ts`, write:

```ts
// station-ui/src/lib/detail.ts — 一個 session 的詳情：lib/detail.js extract() 的回傳，加上 lib/station.js serializeDetail
// 補的 tasks、states、since、gate、shells。舊頁把它當 window.STATION_DETAIL[id] 讀（assets/station/list-state.js:13,39）。
// 這裡是型別，與把它算成分頁列的純函式；每個數字在這裡捨入一次，畫面只相加。舊 VERSION 的快取可能少欄位，陣列一律 `|| []`。

export type Tokens = { input: number; output: number; cacheRead: number; cacheWrite5m: number; cacheWrite1h: number };
export type DayRow = { day: string | null; stage: string | null; model: string | null; who: 'main' | 'agent' | 'workflow'; type: string | null; task?: string; tokens: Tokens; cost: Tokens | null; usd: number | null; estimated: boolean };
export type SeqStep = { stage: string; at: number; source: 'cmd' | 'moves' | 'clock' };
export type GateWait = { askedAt: number; answeredAt: number; stage: string | null };
export type Point = { n: number; t: number; y: number; model: string | null; usd?: number };
export type Dispatch = { key: string; turn: number | null; surface: 'agent' | 'agents' | 'workflow'; text: string; agentType: string | null; alias: string | null; out: number | null; back: number | null; ret: number | null; launch: number; run: string | null; agentId: string | null; ids: string[]; phases: string[] };
export type AgentRow = { id: string; surface: 'agent' | 'agents' | 'workflow'; disp: number | null; turn: number | null; label: string; agentType: string | null; alias: string | null; phase: string | null; parent: string | null; requests: number; model: string | null; tokens: number; peak: number; durMs: number; from: number | null; to: number | null; usd: number; unpriced: string[]; estimated: string[]; cost: Tokens | null; c: number; k: number; s: number };
export type Step = { k: 'read' | 'edit' | 'cmd' | 'find' | 'other'; f?: string; c?: string; n?: string; r?: string; w?: boolean; p?: boolean };
export type Steps = { steps: Step[]; open?: boolean; lastAt?: number | null; cur?: { t: number | null } | null; prompt?: string; promptLen?: number; droppedN?: number; dropped?: Record<string, number> };
export type GateQA = { q: string; a: string | null; own: boolean; labels: string[] };
export type DetailEvent =
  | { t: number | null; kind: 'prompt'; text: string; cmd?: string | null }
  | { t: number | null; kind: 'gate'; turn: number | null; askedAt: number | null; qs: GateQA[] }
  | { t: number | null; kind: 'stage'; turn: number | null; verb: string; stage: string | null; text: string }
  | { t: number | null; kind: 'out'; disp: number; turn: number | null; surface: string; text: string; agentType: string | null; alias: string | null }
  | { t: number | null; kind: 'back'; disp: number; ret: number | null; text: string }
  | { t: number | null; kind: 'edit'; turn: number | null; files: { f: string; n: number }[] }
  | { t: number | null; kind: 'commit'; turn: number | null; sha: string; text: string }
  | { t: number | null; kind: 'test'; text: string };
export type AgentState = 'running' | 'done' | 'lost';
export type Detail = {
  v: number; sessionId: string; project: string; day: string | null; class: string; route: string[]; stage: string;
  model: string | null; effort: string | null; requests: number; wakes: number; ownUsd: number; agentUsd: number; usd: number;
  unpriced: string[]; estimated: string[]; days: DayRow[]; spans: { day: string; stage: string | null; who: string; ms: number }[];
  waits: GateWait[]; segments: unknown[]; bins: [number, number][];
  loops: { stage: string | null; turns: number; over: number; overUsd: number; estimated: boolean }[];
  points: Point[]; noTime: number; compacts: { n: number | null; t: number | null; pre: number | null; post: number | null; trigger: string | null }[];
  peak: number; peakN: number | null; rises: unknown[]; marks: unknown[]; seq: SeqStep[]; seqSource: string | null; backs: unknown[]; backtracks: number;
  dispatches: Dispatch[]; rows: AgentRow[]; runs: { agents: number }[]; agentCents: number;
  agentsTotal: { cents: number; tokens: number; wallMs: number; agents: number };
  events: DetailEvent[]; evTotal: number; dropped: number; steps: Record<string, Steps>; key?: string; at?: number;
  tasks: unknown[]; states: Record<string, AgentState>; since: number | null; gate: unknown; shells: unknown[];
};
/** GET /station/talk/<id> 的一頁（lib/conversation.js pageOf）。 */
export type TalkTurn = { kind: 'user' | 'claude' | 'interrupt' | 'compact' | 'summary' | 'act'; at: string | null; text: string; preTokens?: number | null };
export type TalkPage = { total: number; from: number; counts: { user: number; claude: number; compact: number }; skipped: Record<string, number>; turns: TalkTurn[] };

export const detailUrl = (id: string) => '/station/detail/' + encodeURIComponent(id) + '.js';

/** station/detail/<id>.js 的文字（serializeDetail 寫的兩行）→ 這個 id 的詳情；不是那個形狀就 null。 */
export function detailOf(text: string, id: string): Detail | null {
  const head = 'window.STATION_DETAIL[' + JSON.stringify(id) + '] = ';
  const s = String(text || '');
  const at = s.indexOf(head);
  if (at < 0) return null;
  try {
    const v: unknown = JSON.parse(s.slice(at + head.length).trim().replace(/;\s*$/, ''));
    return v && typeof v === 'object' && !Array.isArray(v) ? (v as Detail) : null;
  } catch {
    return null;
  }
}

/** 什麼都沒有的詳情：測試的底，也是 B1 在讀到之前可以放的值。 */
export function blankDetail(sessionId: string): Detail {
  return {
    v: 12, sessionId, project: '', day: null, class: '', route: [], stage: '', model: null, effort: null, requests: 0, wakes: 0,
    ownUsd: 0, agentUsd: 0, usd: 0, unpriced: [], estimated: [], days: [], spans: [], waits: [], segments: [], bins: [], loops: [],
    points: [], noTime: 0, compacts: [], peak: 0, peakN: null, rises: [], marks: [], seq: [], seqSource: null, backs: [], backtracks: 0,
    dispatches: [], rows: [], runs: [], agentCents: 0, agentsTotal: { cents: 0, tokens: 0, wallMs: 0, agents: 0 },
    events: [], evTotal: 0, dropped: 0, steps: {}, tasks: [], states: {}, since: null, gate: null, shells: [],
  };
}

const num = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export function clockText(ms: number | null): string | null {
  if (!num(ms)) return null;
  const d = new Date(ms);
  return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
}

/** 9 秒、2 分 49 秒（十分鐘內帶秒）、19 分、1 小時 6 分。 */
export function took(ms: number | null): string | null {
  if (!num(ms) || ms < 0) return null;
  const s = Math.round(ms / 1000);
  if (s < 60) return s + ' 秒';
  const m = Math.floor(s / 60);
  if (m < 10) return m + ' 分' + (s % 60 ? ' ' + (s % 60) + ' 秒' : '');
  if (m < 60) return m + ' 分';
  return Math.floor(m / 60) + ' 小時' + (m % 60 ? ' ' + (m % 60) + ' 分' : '');
}

export const money = (n: number | null | undefined): string | null => (num(n) ? '$' + n.toFixed(2) : null);
export const dollars = (cents: number) => '$' + (cents / 100).toFixed(2);

/** claude-opus-5-5 → opus 5.5；結尾的日期不算版本。 */
export function modelLabel(id: string | null): string | null {
  if (!id) return null;
  const m = /^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?(?!\d)/.exec(id);
  return m ? m[1] + ' ' + m[2] + (m[3] ? '.' + m[3] : '') : id.replace(/^claude-/, '');
}

/** 某個時刻所在的 stage：seq 裡不晚於它的最後一步（lib/detail.js stageWhen）。 */
export function stageAt(seq: SeqStep[] | undefined, t: number | null): string | null {
  let st: string | null = null;
  if (!num(t)) return st;
  for (const s of seq || []) if (s.at <= t) st = s.stage;
  return st;
}

export type TimelineKind = 'start' | 'agent' | 'back' | 'gate' | 'prompt' | 'commit' | 'edit' | 'test';
export type TimelineRow = { key: string; kind: TimelineKind; time: string | null; stage: string | null; text: string; took: string | null; usd: string | null };
const KIND: Record<DetailEvent['kind'], TimelineKind> = { stage: 'start', out: 'agent', back: 'back', gate: 'gate', prompt: 'prompt', commit: 'commit', edit: 'edit', test: 'test' };

/** 經過分頁：一個事件一列。stage 列跑到下一個 stage 或最後一個 request，花費只記在那個 stage 第一次出現的列。 */
export function timelineRows(d: Detail, now: number): TimelineRow[] {
  const events = d.events || [];
  const lastAt = (d.points || []).reduce<number | null>((m, p) => (num(p.t) && (m === null || p.t > m) ? p.t : m), null);
  const paid = new Set<string>();
  const stageUsd = (st: string | null) => {
    if (paid.has(String(st))) return null;
    paid.add(String(st));
    const cents = (d.days || []).filter((r) => r.stage === st && num(r.usd)).reduce((n, r) => n + Math.round((r.usd as number) * 100), 0);
    return cents ? dollars(cents) : null;
  };
  return events.map((e, i): TimelineRow => {
    const base = { key: e.kind + '-' + i, kind: KIND[e.kind], time: clockText(e.t), stage: e.kind === 'stage' && e.stage ? e.stage : stageAt(d.seq, e.t), took: null, usd: null };
    if (e.kind === 'stage') {
      const next = events.slice(i + 1).find((x) => x.kind === 'stage' && num(x.t));
      const end = next ? next.t : lastAt;
      return { ...base, text: e.stage ? '開始 ' + e.stage : '改 route', took: num(e.t) && num(end) ? took(end - e.t) : null, usd: stageUsd(e.stage) };
    }
    if (e.kind === 'out') {
      const disp = (d.dispatches || [])[e.disp];
      const back = disp && num(disp.back) ? disp.back : null;
      const kids = (d.rows || []).filter((r) => r.disp === e.disp);
      const who = [e.agentType, e.alias].filter(Boolean).join(' · ');
      const span = num(e.t) ? (back !== null ? took(back - e.t) : '進行中 ' + (took(now - e.t) ?? '')) : null;
      return { ...base, text: '派出 ' + e.text + (who ? ' · ' + who : ''), took: span, usd: kids.length ? dollars(kids.reduce((n, r) => n + Math.round((r.usd || 0) * 100), 0)) : null };
    }
    if (e.kind === 'back') return { ...base, text: '回來 ' + e.text + (num(e.ret) ? ' · 回傳 ' + e.ret.toLocaleString('en-US') + ' 字元' : '') };
    if (e.kind === 'gate') {
      const q = e.qs[0];
      const text = '關卡' + (q ? '「' + q.q + '」：你選了 ' + (q.a === null ? '（沒有答案）' : q.a) : '') + (e.qs.length > 1 ? '（共 ' + e.qs.length + ' 題）' : '');
      return { ...base, text, took: num(e.t) && num(e.askedAt) ? '等了 ' + took(e.t - e.askedAt) : null };
    }
    if (e.kind === 'prompt') return { ...base, text: '你：' + e.text };
    if (e.kind === 'commit') return { ...base, text: 'commit ' + e.sha + ' ' + e.text };
    if (e.kind === 'edit') return { ...base, text: '改了 ' + e.files.length + ' 個檔：' + e.files.map((f) => f.f).join('、') };
    return { ...base, text: e.text };
  });
}

/** 一站的花費，單位是分：main 與 agent 各捨入一次，total 是兩者相加。 */
export type CostStage = { stage: string | null; main: number; agent: number; total: number };
export type Cost = { priced: boolean; total: number; main: number; agent: number; estimated: boolean; compacts: number; unpriced: string[]; stages: CostStage[] };

/** 花費分頁：days 依 stage 加總（workflow 算派工），依 route 排，第一步之前在最前；合計是各列相加。 */
export function costByStage(d: Detail): Cost {
  const by = new Map<string | null, { main: number; agent: number }>();
  let estimated = false;
  for (const r of d.days || []) {
    if (!num(r.usd)) continue;
    if (r.estimated && r.usd) estimated = true;
    const g = by.get(r.stage) ?? { main: 0, agent: 0 };
    if (r.who === 'main') g.main += r.usd;
    else g.agent += r.usd;
    by.set(r.stage, g);
  }
  const route = d.route || [];
  const rank = (s: string | null) => (s === null ? -1 : route.indexOf(s) < 0 ? route.length : route.indexOf(s));
  const stages = [...by.entries()].map(([stage, g]) => {
    const main = Math.round(g.main * 100);
    const agent = Math.round(g.agent * 100);
    return { stage, main, agent, total: main + agent };
  }).sort((a, b) => rank(a.stage) - rank(b.stage));
  const sum = (f: (g: CostStage) => number) => stages.reduce((n, g) => n + f(g), 0);
  return { priced: stages.length > 0, total: sum((g) => g.total), main: sum((g) => g.main), agent: sum((g) => g.agent), estimated, compacts: (d.compacts || []).length, unpriced: d.unpriced || [], stages };
}

export type AgentView = { id: string; label: string; role: string; model: string | null; stage: string | null; state: AgentState; from: number | null; took: string | null; usd: string | null; unpriced: string[]; steps: Step[]; prompt: string | null; more: number };
const RANK: Record<AgentState, number> = { running: 0, lost: 1, done: 2 };

/** 派工分頁：一個 agent 一列，在跑的在前，其餘新的在前；狀態是伺服端 statesOf 的讀法，沒有就是 done。 */
export function agentViews(d: Detail, now: number): AgentView[] {
  return (d.rows || []).map((r): AgentView => {
    const state = (d.states && d.states[r.id]) || 'done';
    const st = d.steps ? d.steps[r.id] : undefined;
    const unpriced = r.unpriced || [];
    return {
      id: r.id, label: r.label || r.id.slice(0, 8), role: r.agentType || r.surface, model: modelLabel(r.model || r.alias),
      stage: stageAt(d.seq, r.from), state, from: r.from,
      took: state === 'running' && num(r.from) ? took(now - r.from) : took(r.durMs),
      usd: r.usd || !unpriced.length ? money(r.usd) : null, unpriced,
      steps: st ? st.steps || [] : [], prompt: st && typeof st.prompt === 'string' ? st.prompt : null, more: st ? st.droppedN || 0 : 0,
    };
  }).sort((a, b) => RANK[a.state] - RANK[b.state] || (b.from ?? 0) - (a.from ?? 0));
}

export type TalkItem = { key: string; kind: 'you' | 'gate' | 'sep'; time: string | null; text: string };

/** 對話分頁在沒有 /station/talk 那一頁時畫的：你下的提示、stage 分隔、每一題關卡與你的答案。 */
export function talkOutline(d: Detail): TalkItem[] {
  return (d.events || []).flatMap((e, i): TalkItem[] => {
    const time = clockText(e.t);
    const key = e.kind + '-' + i;
    if (e.kind === 'prompt') return [{ key, kind: 'you', time, text: e.text }];
    if (e.kind === 'stage' && e.stage) return [{ key, kind: 'sep', time, text: e.stage }];
    if (e.kind === 'gate') return e.qs.map((q, j) => ({ key: key + '-' + j, kind: 'gate' as const, time, text: q.q + ' → ' + (q.a === null ? '（沒有答案）' : q.a) }));
    return [];
  });
}
```

4. Run it and watch it pass:

```
cd station-ui && npx vitest run src/lib/detail.test.ts && npm run check
```

Expected: 8 tests pass, `tsc --noEmit` prints nothing.

5. Commit:

```
git add station-ui/src/lib/detail.ts station-ui/src/lib/detail.test.ts
git commit -m "feat(station-ui): Detail type and the rows of the session tabs"
```

## Task 2: 經過與花費分頁

**Files:**
- Modify: `station-ui/src/components/SessionTabs.tsx` — 新檔：`Mid`、`Stage` 兩個內部元件，匯出 `SessionTimeline` 與 `SessionCost`
- Modify: `station-ui/src/components/SessionTabs.css` — 新檔：從中間截斷的三個 class
- Read: `station-ui/src/components/BlockState.tsx` — `Missing`
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `variant="outline"`、`size="sm"`（`h-8 px-2 pointer-coarse:h-11`）
- Read: `station-ui/src/lib/detail.ts` — Task 1 寫的 `blankDetail`、`costByStage`、`dollars`、`timelineRows`
- Read: `station-ui/src/index.css` — A 加的 `.sd-scroll`（共用介面 `index.css` 列）
- Read: `.fankeel/build/2026-11-17-station-v2/mockup.html` — `:435` session-timeline、`:436` session-cost 的欄位與字
- Read: `.fankeel/build/task-20261116T163417/mockup-review.md` — operate 6、7，data-extremes 3、4
- Test: `station-ui/src/components/SessionTabs.test.tsx`

**Interfaces:**
- Consumes: `timelineRows(d: Detail, now: number): TimelineRow[]`、`costByStage(d: Detail): Cost`、`dollars(cents: number): string`、`blankDetail(sessionId: string): Detail`、`type Detail`、`type DetailEvent`、`type DayRow`
- Produces: `export function SessionTimeline(props: { detail: Detail; now: number }): JSX.Element`（經過分頁；`data-block="session-timeline"`，翻頁鈕 `data-action="page-prev"`、`data-action="page-next"`）；`export function SessionCost(props: { detail: Detail }): JSX.Element`（`data-block="session-cost"`，總額在 `[data-total]`）；都只吃 props，不自己讀資料

**Flows:** F1

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `station-ui/src/components/SessionTabs.test.tsx`, write:

```tsx
// station-ui/src/components/SessionTabs.test.tsx — session 詳情的分頁內容。
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SessionCost, SessionTimeline } from './SessionTabs';
import { blankDetail } from '@/lib/detail';
import type { DayRow, Detail, DetailEvent } from '@/lib/detail';

const T0 = new Date(2026, 10, 17, 0, 12).getTime();
const MIN = 60e3;
const stageEv = (i: number): DetailEvent => ({ t: T0 + i * MIN, kind: 'stage', turn: i, verb: 'stage', stage: i % 2 ? 'design' : 'survey', text: '' });
const withEvents = (events: DetailEvent[]): Detail => ({ ...blankDetail('s1'), events });
const Z = { input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 };
const day = (stage: string, who: DayRow['who'], usd: number | null): DayRow => ({ day: '2026-11-17', stage, model: 'claude-opus-5-5', who, type: null, tokens: Z, cost: null, usd, estimated: false });

describe('SessionTimeline', () => {
  it('300 events draw 100 rows a page, and the page buttons walk through them', () => {
    const { container } = render(<SessionTimeline detail={withEvents(Array.from({ length: 300 }, (_, i) => stageEv(i)))} now={T0} />);
    const rows = () => container.querySelectorAll('[data-block="session-timeline"] tbody tr');
    expect(rows()).toHaveLength(100);
    expect(screen.getByText('第 1–100 列，共 300 列')).toBeTruthy();
    expect((container.querySelector('[data-action="page-prev"]') as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(container.querySelector('[data-action="page-next"]')!);
    expect(screen.getByText('第 101–200 列，共 300 列')).toBeTruthy();
    expect(rows()).toHaveLength(100);
  });
  it('one event is one row with no pager; none keeps the five headings and says what will appear', () => {
    const one = render(<SessionTimeline detail={withEvents([stageEv(0)])} now={T0} />);
    expect(one.container.querySelectorAll('tbody tr[data-kind="start"]')).toHaveLength(1);
    expect(one.container.querySelector('[data-action="page-next"]')).toBeNull();
    one.unmount();
    const { container } = render(<SessionTimeline detail={withEvents([])} now={T0} />);
    expect(container.querySelectorAll('thead th')).toHaveLength(5);
    expect(container.querySelector('tbody tr[data-state="empty"]')?.textContent).toContain('還沒有事件');
  });
  it('a long event is cut in the middle, its last ten characters always shown and the whole text in the title', () => {
    const text = 'verify reviewer — 對照 design.md 逐條檢查 session 詳情與舊頁並存期間的連結';
    const { container } = render(<SessionTimeline detail={withEvents([{ t: T0, kind: 'test', text }])} now={T0} />);
    const mid = container.querySelector('.st-mid')!;
    expect(mid.getAttribute('title')).toBe(text);
    expect(mid.querySelector('.st-mid-t')?.textContent).toBe(text.slice(-10));
  });
  it('dropped events are said, not hidden', () => {
    const { container } = render(<SessionTimeline detail={{ ...withEvents([stageEv(0)]), dropped: 12 }} now={T0} />);
    expect(container.textContent).toContain('丟掉了 12 列');
  });
});

describe('SessionCost', () => {
  const priced = (): Detail => ({ ...blankDetail('s1'), route: ['survey', 'design'], compacts: [], days: [day('design', 'main', 0.894), day('survey', 'main', 1.104), day('survey', 'agent', 1.836), day('design', 'workflow', 0.376)] });
  it('the figure, the split and the table footer are one sum of the rows', () => {
    const { container } = render(<SessionCost detail={priced()} />);
    expect(container.querySelector('[data-total]')?.textContent).toBe('$4.21');
    const body = [...container.querySelectorAll('tbody tr')].map((r) => [...r.children].map((c) => c.textContent));
    expect(body).toEqual([['survey', '$1.10', '$1.84', '$2.94'], ['design', '$0.89', '$0.38', '$1.27']]);
    expect([...container.querySelectorAll('tfoot td')].map((c) => c.textContent)).toEqual(['$1.99', '$2.22', '$4.21']);
    expect(container.textContent).toContain('0 次');
  });
  it('with nothing priced the table keeps its headings, the figure is a dash and the unknown models are named', () => {
    const { container } = render(<SessionCost detail={{ ...blankDetail('s1'), days: [day('plan', 'main', null)], unpriced: ['claude-new-9'] }} />);
    expect(container.querySelectorAll('thead th')).toHaveLength(4);
    expect(container.querySelector('[data-total] [aria-label="沒有資料"]')).not.toBeNull();
    expect(container.querySelector('tbody tr[data-state="empty"]')).not.toBeNull();
    expect(container.querySelector('tfoot')).toBeNull();
    expect(container.textContent).toContain('價目表不認得：claude-new-9');
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/SessionTabs.test.tsx
```

It fails with `Failed to resolve import "./SessionTabs"`.

3. Write the minimal implementation. In `station-ui/src/components/SessionTabs.css`, write:

```css
/* station-ui/src/components/SessionTabs.css — Tailwind 寫不出的一件事：從中間截斷（mockup-review data-extremes 3、4）。 */
.st-mid { display: flex; min-inline-size: 0; max-inline-size: 100%; white-space: nowrap; }
.st-mid-h { min-inline-size: 0; overflow: hidden; text-overflow: ellipsis; }
.st-mid-t { flex-shrink: 0; }
```

Then in `station-ui/src/components/SessionTabs.tsx`, write:

```tsx
// station-ui/src/components/SessionTabs.tsx — session 詳情的分頁內容（mockup.html session-timeline、session-cost、
// session-dispatch、session-talk）。只吃 props；分頁列、讀資料、載入與錯誤狀態在 Session.tsx（B1）。
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Missing } from '@/components/BlockState';
import { costByStage, dollars, timelineRows } from '@/lib/detail';
import type { Detail } from '@/lib/detail';
import './SessionTabs.css';

/** 從中間截：頭可以省略，尾 10 個字一定看得到；全文在 title。 */
function Mid({ text }: { text: string }) {
  const cut = Math.max(0, text.length - 10);
  return (
    <span className="st-mid" dir="auto" title={text}>
      <span className="st-mid-h">{text.slice(0, cut)}</span>
      <span className="st-mid-t">{text.slice(cut)}</span>
    </span>
  );
}

function Stage({ name }: { name: string | null }) {
  return name ? <span className="whitespace-nowrap rounded-sm bg-muted px-2 text-xs">{name}</span> : <Missing />;
}

const TH = 'py-2 font-normal';
const PAGE = 100;

export function SessionTimeline({ detail, now }: { detail: Detail; now: number }) {
  const rows = timelineRows(detail, now);
  const [page, setPage] = useState(0);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const at = Math.min(page, pages - 1);
  const shown = rows.slice(at * PAGE, at * PAGE + PAGE);
  return (
    <div data-block="session-timeline" className="flex flex-col gap-4">
      <div className="sd-scroll">
        <table className="w-full text-sm">
          <caption className="sr-only">經過：每一站、派工與關卡，依時間排</caption>
          <thead className="text-left text-muted-foreground">
            <tr>
              <th scope="col" className={TH + ' w-16'}>時間</th>
              <th scope="col" className={TH + ' w-24'}>stage</th>
              <th scope="col" className={TH}>事件</th>
              <th scope="col" className={TH + ' text-right'}>耗時</th>
              <th scope="col" className={TH + ' text-right'}>花費</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 ? (
              <tr data-state="empty" className="border-t">
                <td colSpan={5} className="py-4 text-muted-foreground">這個 session 還沒有事件。進入第一站、派工或回答關卡後，會依時間列在這裡。</td>
              </tr>
            ) : (
              shown.map((r) => (
                <tr key={r.key} data-kind={r.kind} className="border-t">
                  <td className="py-2 tabular-nums text-muted-foreground">{r.time ?? <Missing />}</td>
                  <td className="py-2"><Stage name={r.stage} /></td>
                  <td className="w-full max-w-0 py-2"><Mid text={r.text} /></td>
                  <td className="whitespace-nowrap py-2 ps-4 text-right tabular-nums">{r.took ?? <Missing />}</td>
                  <td className="py-2 ps-4 text-right tabular-nums">{r.usd ?? ''}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="tabular-nums">{`第 ${at * PAGE + 1}–${at * PAGE + shown.length} 列，共 ${rows.length} 列`}</span>
          <Button variant="outline" size="sm" className="ms-auto" data-action="page-prev" disabled={at === 0} onClick={() => setPage(at - 1)}>上一頁</Button>
          <Button variant="outline" size="sm" data-action="page-next" disabled={at === pages - 1} onClick={() => setPage(at + 1)}>下一頁</Button>
        </div>
      )}
      {(detail.dropped || 0) > 0 && <p className="text-xs text-muted-foreground">超過 300 列，只留關卡、階段、commit 與派工，丟掉了 {detail.dropped} 列。</p>}
    </div>
  );
}

export function SessionCost({ detail }: { detail: Detail }) {
  const c = costByStage(detail);
  const est = c.estimated ? ' 估' : '';
  const fig = (cents: number) => (c.priced ? dollars(cents) + est : <Missing />);
  return (
    <div data-block="session-cost" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-8">
        <div className="flex flex-col gap-1">
          <span className="text-sm text-muted-foreground">這個 session 花了</span>
          <span data-total className="text-3xl font-semibold tabular-nums">{fig(c.total)}</span>
        </div>
        <dl className="flex flex-wrap gap-8 text-sm">
          <div><dt className="text-muted-foreground">主 session</dt><dd className="tabular-nums">{fig(c.main)}</dd></div>
          <div><dt className="text-muted-foreground">派工</dt><dd className="tabular-nums">{fig(c.agent)}</dd></div>
          <div><dt className="text-muted-foreground">壓縮 context</dt><dd className="tabular-nums">{c.compacts} 次</dd></div>
        </dl>
      </div>
      <div className="sd-scroll">
        <table className="w-full text-sm">
          <caption className="sr-only">每一站的花費</caption>
          <thead className="text-left text-muted-foreground">
            <tr>
              <th scope="col" className={TH}>stage</th>
              <th scope="col" className={TH + ' text-right'}>主 session</th>
              <th scope="col" className={TH + ' text-right'}>派工</th>
              <th scope="col" className={TH + ' text-right'}>合計</th>
            </tr>
          </thead>
          <tbody>
            {c.stages.length === 0 ? (
              <tr data-state="empty" className="border-t">
                <td colSpan={4} className="py-4 text-muted-foreground">這個 session 沒有算得出價錢的用量。</td>
              </tr>
            ) : (
              c.stages.map((g) => (
                <tr key={String(g.stage)} className="border-t">
                  <td className="py-2">{g.stage ?? '第一步之前'}</td>
                  <td className="py-2 text-right tabular-nums">{dollars(g.main)}</td>
                  <td className="py-2 text-right tabular-nums">{dollars(g.agent)}</td>
                  <td className="py-2 text-right tabular-nums">{dollars(g.total)}</td>
                </tr>
              ))
            )}
          </tbody>
          {c.priced && (
            <tfoot className="border-t font-medium">
              <tr>
                <th scope="row" className="py-2 text-left font-medium">合計</th>
                <td className="py-2 text-right tabular-nums">{dollars(c.main)}</td>
                <td className="py-2 text-right tabular-nums">{dollars(c.agent)}</td>
                <td className="py-2 text-right tabular-nums">{dollars(c.total)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </div>
      {c.unpriced.length > 0 && <p className="text-xs text-muted-foreground">價目表不認得：{c.unpriced.join('、')}；這些 model 的用量不算在上面的金額裡。</p>}
    </div>
  );
}
```

4. Run it and watch it pass:

```
cd station-ui && npx vitest run src/components/SessionTabs.test.tsx && npm run check
```

Expected: 6 tests pass, `tsc --noEmit` prints nothing.

5. Commit:

```
git add station-ui/src/components/SessionTabs.tsx station-ui/src/components/SessionTabs.css station-ui/src/components/SessionTabs.test.tsx
git commit -m "feat(station-ui): session timeline and cost tabs"
```

## Task 3: 派工與對話分頁

**Files:**
- Modify: `station-ui/src/components/SessionTabs.tsx` — 加 `SessionDispatch`、`SessionTalk` 與內部的 `TalkTurns`，改檔頭的 import
- Read: `station-ui/src/components/BlockState.tsx` — `Missing`
- Read: `station-ui/src/components/ui/button.tsx` — `Button`
- Read: `station-ui/src/lib/detail.ts` — Task 1 寫的 `agentViews`、`clockText`、`talkOutline`、`blankDetail`、`DetailEvent`
- Read: `station-ui/src/components/SessionTabs.css` — Task 2 寫的 `.st-mid` class，`Mid` 沿用
- Read: `lib/replay.js` — `stepsOf` 回傳的欄位（第三個 risk）
- Read: `lib/conversation.js` — `pageOf`（:236-238）的形狀
- Read: `.fankeel/build/2026-11-17-station-v2/mockup.html` — `:437` session-dispatch、`:438-447` session-talk
- Read: `.fankeel/build/task-20261116T163417/mockup-review.md` — a11y 4（你的那一輪的時間戳對比）、operate 6
- Test: `station-ui/src/components/SessionTabs.test.tsx`

**Interfaces:**
- Consumes: `agentViews(d: Detail, now: number): AgentView[]`、`talkOutline(d: Detail): TalkItem[]`、`clockText(ms: number | null): string | null`、`blankDetail(sessionId: string): Detail`、`type AgentState`、`type TalkPage`、`type Detail`；Task 2 的 `Mid`、`Stage`、`TH`（同檔內部）
- Produces: `export function SessionTalk(props: { detail: Detail; now: number; talk?: TalkPage | null; onMore?(): void }): JSX.Element`（`TalkPage` 是 `GET /station/talk/<id>` 回的物件，`lib/conversation.js` `pageOf`，型別從 `detail.ts` 匯出；沒有 `talk` 時從 `detail.events` 列出提示、站與 gate；`data-block="session-talk"`，`data-action="talk-more"`）；`export function SessionDispatch(props: { detail: Detail; now: number }): JSX.Element`（`data-block="session-dispatch"`，每列的名字是 `data-action="agent-steps"` 的開合鈕）；都只吃 props，不自己讀資料

**Flows:** F1

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. Write the failing test. In `station-ui/src/components/SessionTabs.test.tsx`, replace the line `import { SessionCost, SessionTimeline } from './SessionTabs';` with `import { SessionCost, SessionDispatch, SessionTalk, SessionTimeline } from './SessionTabs';`, add `vi` to the `vitest` import so it reads `import { describe, expect, it, vi } from 'vitest';`, and append:

```tsx
const agent = (i: number): Detail['rows'][number] => ({
  id: 'a' + i, surface: 'agent', disp: null, turn: null, label: 'agent ' + i, agentType: 'fankeel:fankeel-reader', alias: null, phase: null,
  parent: null, requests: 1, model: 'claude-sonnet-5-5', tokens: 0, peak: 0, durMs: 60e3, from: T0 + i * MIN, to: null, usd: 0.1,
  unpriced: [], estimated: [], cost: null, c: 10, k: 0, s: 60,
});

describe('SessionDispatch', () => {
  const many = (): Detail => ({
    ...blankDetail('s1'), rows: Array.from({ length: 38 }, (_, i) => agent(i)), states: { a5: 'running' },
    steps: { a5: { steps: [{ k: 'read', f: 'lib/detail.js' }, { k: 'cmd', c: 'npm test', p: true }], prompt: '讀 lib/detail.js', droppedN: 3 } },
  });
  it('38 agents are 38 rows, the running one first and said in words', () => {
    const { container } = render(<SessionDispatch detail={many()} now={T0 + 9 * MIN} />);
    const rows = container.querySelectorAll('tbody tr[data-state]');
    expect(rows).toHaveLength(38);
    expect(rows[0].getAttribute('data-state')).toBe('running');
    expect(rows[0].textContent).toContain('在跑');
    expect(rows[0].textContent).toContain('sonnet 5.5');
    expect(container.textContent).toContain('1 個在跑');
  });
  it('a row opens to its prompt and steps and shuts again', () => {
    const { container } = render(<SessionDispatch detail={many()} now={T0 + 9 * MIN} />);
    const btn = container.querySelector('tbody tr[data-state="running"] [data-action="agent-steps"]')!;
    fireEvent.click(btn);
    expect(btn.getAttribute('aria-expanded')).toBe('true');
    const open = container.querySelector('tr[data-steps="a5"]')!;
    expect(open.textContent).toContain('讀 lib/detail.js');
    expect(open.querySelectorAll('li')).toHaveLength(2);
    expect(open.textContent).toContain('另有 3 步沒列出');
    fireEvent.click(btn);
    expect(container.querySelector('tr[data-steps]')).toBeNull();
  });
  it('none keeps the seven headings and says what will appear', () => {
    const { container } = render(<SessionDispatch detail={blankDetail('s1')} now={T0} />);
    expect(container.querySelectorAll('thead th')).toHaveLength(7);
    expect(container.querySelector('tbody tr[data-state="empty"]')?.textContent).toContain('還沒派出 agent');
  });
});

describe('SessionTalk', () => {
  const events: DetailEvent[] = [
    stageEv(0),
    { t: T0 + MIN, kind: 'prompt', text: 'TODO 全表盤點' },
    { t: T0 + 2 * MIN, kind: 'gate', turn: 2, askedAt: T0, qs: [{ q: 'Survey？', a: 'Go to Design', own: false, labels: [] }] },
  ];
  it('with no talk page it lists your prompts, the stages and the gates from the detail', () => {
    const { container } = render(<SessionTalk detail={withEvents(events)} now={T0} />);
    expect([...container.querySelectorAll('[data-block="session-talk"] li')].map((li) => li.getAttribute('data-kind'))).toEqual(['sep', 'you', 'gate']);
    expect(screen.getByText('TODO 全表盤點')).toBeTruthy();
  });
  it('none says so', () => {
    const { container } = render(<SessionTalk detail={blankDetail('s1')} now={T0} />);
    expect(container.querySelector('[data-state="empty"]')).not.toBeNull();
  });
  it('a talk page draws its turns and asks for more only while some are left', () => {
    const onMore = vi.fn();
    const talk = { total: 120, from: 0, counts: { user: 1, claude: 1, compact: 0 }, skipped: {}, turns: [{ kind: 'user' as const, at: '2026-11-17T00:12:00Z', text: '開始' }, { kind: 'claude' as const, at: null, text: '好' }] };
    const { container, rerender } = render(<SessionTalk detail={blankDetail('s1')} now={T0} talk={talk} onMore={onMore} />);
    expect(screen.getByText('已顯示 2 / 120 輪')).toBeTruthy();
    fireEvent.click(container.querySelector('[data-action="talk-more"]')!);
    expect(onMore).toHaveBeenCalledTimes(1);
    rerender(<SessionTalk detail={blankDetail('s1')} now={T0} talk={{ ...talk, total: 2 }} onMore={onMore} />);
    expect(container.querySelector('[data-action="talk-more"]')).toBeNull();
  });
});
```

2. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/SessionTabs.test.tsx
```

It fails with `does not provide an export named 'SessionDispatch'`.

3. Write the minimal implementation. In `station-ui/src/components/SessionTabs.tsx`, replace the two lines `import { useState } from 'react';` and `import { costByStage, dollars, timelineRows } from '@/lib/detail';` and the line `import type { Detail } from '@/lib/detail';` with:

```tsx
import { Fragment, useState } from 'react';
import { agentViews, clockText, costByStage, dollars, talkOutline, timelineRows } from '@/lib/detail';
import type { AgentState, Detail, TalkPage } from '@/lib/detail';
```

Then append to the end of `station-ui/src/components/SessionTabs.tsx`:

```tsx
const STATE_LABEL: Record<AgentState, string> = { running: '在跑', done: '完成', lost: '中斷' };
const STATE_DOT: Record<AgentState, string> = { running: 'bg-[var(--sd-ok)]', done: 'bg-muted-foreground', lost: 'bg-[var(--sd-warn)]' };
const STEP_LABEL: Record<string, string> = { read: '讀', edit: '改', cmd: '指令', find: '搜', other: '其他' };

export function SessionDispatch({ detail, now }: { detail: Detail; now: number }) {
  const agents = agentViews(detail, now);
  const [open, setOpen] = useState<string | null>(null);
  const run = agents.filter((a) => a.state === 'running').length;
  return (
    <div data-block="session-dispatch" className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        <span className="tabular-nums">{agents.length}</span> 個 agent · <span className="tabular-nums">{(detail.dispatches || []).length}</span> 次派工
        {run > 0 && <> · <span className="tabular-nums">{run}</span> 個在跑</>}
      </p>
      <div className="sd-scroll">
        <table className="w-full text-sm">
          <caption className="sr-only">派工：這個 session 派了誰、花在哪</caption>
          <thead className="text-left text-muted-foreground">
            <tr>
              <th scope="col" className={TH}>派工</th>
              <th scope="col" className={TH}>角色</th>
              <th scope="col" className={TH}>model</th>
              <th scope="col" className={TH}>stage</th>
              <th scope="col" className={TH}>狀態</th>
              <th scope="col" className={TH + ' text-right'}>做了多久</th>
              <th scope="col" className={TH + ' text-right'}>花費</th>
            </tr>
          </thead>
          <tbody>
            {agents.length === 0 ? (
              <tr data-state="empty" className="border-t">
                <td colSpan={7} className="py-4 text-muted-foreground">這個 session 還沒派出 agent。派出第一個後，誰在跑、跑了多久會列在這裡。</td>
              </tr>
            ) : (
              agents.map((a) => {
                const on = open === a.id;
                return (
                  <Fragment key={a.id}>
                    <tr data-state={a.state} className="border-t">
                      <td className="w-full max-w-0 py-2">
                        <button
                          type="button"
                          data-action="agent-steps"
                          aria-expanded={on}
                          onClick={() => setOpen(on ? null : a.id)}
                          className="flex min-h-6 w-full items-center rounded-sm text-left outline-none transition-colors duration-150 hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 active:bg-accent/70 pointer-coarse:min-h-11"
                        >
                          <Mid text={a.label} />
                        </button>
                      </td>
                      <td className="max-w-40 py-2 ps-4"><code className="font-mono text-xs"><Mid text={a.role} /></code></td>
                      <td className="whitespace-nowrap py-2 ps-4">{a.model ?? <Missing />}</td>
                      <td className="py-2 ps-4"><Stage name={a.stage} /></td>
                      <td className="whitespace-nowrap py-2 ps-4">
                        <span className="inline-flex items-center gap-2"><span aria-hidden="true" className={'size-2 rounded-full ' + STATE_DOT[a.state]} />{STATE_LABEL[a.state]}</span>
                      </td>
                      <td className="whitespace-nowrap py-2 ps-4 text-right tabular-nums">{a.took ?? <Missing />}</td>
                      <td className="py-2 ps-4 text-right tabular-nums" title={a.unpriced.length ? '價目表不認得：' + a.unpriced.join('、') : undefined}>{a.usd ?? <Missing />}</td>
                    </tr>
                    {on && (
                      <tr data-steps={a.id}>
                        <td colSpan={7} className="pb-4">
                          <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-4 text-xs">
                            {a.prompt !== null ? <pre className="max-h-24 overflow-auto whitespace-pre-wrap">{a.prompt}</pre> : <p className="text-muted-foreground">transcript 裡沒有它的 prompt。</p>}
                            {a.steps.length === 0 ? (
                              <p className="text-muted-foreground">還沒有步驟。</p>
                            ) : (
                              <ol className="flex flex-col gap-1">
                                {a.steps.map((s, i) => (
                                  <li key={i} className="flex gap-2">
                                    <span className="w-8 shrink-0 text-muted-foreground">{STEP_LABEL[s.k] ?? s.k}</span>
                                    <span className="min-w-0 break-all font-mono">{s.f ?? s.c ?? ''}</span>
                                    {s.p && <span className="shrink-0">進行中</span>}
                                  </li>
                                ))}
                              </ol>
                            )}
                            {a.more > 0 && <p className="text-muted-foreground">上限 40 步，另有 {a.more} 步沒列出。</p>}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const BUBBLE = 'flex max-w-prose flex-col gap-1 rounded-lg p-4 text-sm';
const PREFIX: Record<TalkPage['turns'][number]['kind'], string> = { user: '', claude: '', interrupt: '中斷：', compact: 'compact ', summary: '摘要：', act: '' };

function TalkTurns({ talk, onMore }: { talk: TalkPage; onMore?(): void }) {
  const shown = talk.from + talk.turns.length;
  return (
    <div data-block="session-talk" className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">使用者 {talk.counts.user} 輪 · Claude {talk.counts.claude} 輪 · compact {talk.counts.compact} 次</p>
      <ol className="flex flex-col gap-2">
        {talk.turns.map((t, i) => (
          <li key={talk.from + i} data-kind={t.kind} className={BUBBLE + (t.kind === 'user' ? ' self-end bg-muted' : ' border')}>
            <p dir="auto" className="whitespace-pre-wrap break-words">{PREFIX[t.kind]}{t.text}</p>
            <span className="text-xs tabular-nums text-[var(--sd-muted-ink)]">{(t.at ? clockText(Date.parse(t.at)) : null) ?? <Missing />}</span>
          </li>
        ))}
      </ol>
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <span className="tabular-nums">{`已顯示 ${shown} / ${talk.total} 輪`}</span>
        {shown < talk.total && onMore && <Button variant="outline" size="sm" data-action="talk-more" onClick={onMore}>再載入 100 輪</Button>}
      </div>
    </div>
  );
}

export function SessionTalk({ detail, talk = null, onMore }: { detail: Detail; now: number; talk?: TalkPage | null; onMore?(): void }) {
  if (talk) return <TalkTurns talk={talk} onMore={onMore} />;
  const items = talkOutline(detail);
  return (
    <div data-block="session-talk" className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">這裡列的是 session 自己記下的提示、stage 與關卡；每一輪的全文在 transcript 裡。</p>
      {items.length === 0 ? (
        <p data-state="empty" className="text-sm text-muted-foreground">這個 session 還沒有提示或關卡。</p>
      ) : (
        <ol className="flex flex-col gap-2">
          {items.map((t) =>
            t.kind === 'sep' ? (
              <li key={t.key} data-kind="sep" className="flex items-center gap-2 text-xs text-muted-foreground">
                <Stage name={t.text} /><span className="tabular-nums">{t.time}</span>
              </li>
            ) : (
              <li key={t.key} data-kind={t.kind} className={BUBBLE + (t.kind === 'you' ? ' self-end bg-muted' : ' border')}>
                <p dir="auto" className="whitespace-pre-wrap break-words">{t.kind === 'gate' ? '關卡：' : ''}{t.text}</p>
                <span className="text-xs tabular-nums text-[var(--sd-muted-ink)]">{t.time ?? <Missing />}</span>
              </li>
            ),
          )}
        </ol>
      )}
    </div>
  );
}
```

4. Run it and watch it pass:

```
cd station-ui && npx vitest run src/components/SessionTabs.test.tsx && npm run check && npm test
```

Expected: 12 tests pass in the file, `tsc --noEmit` prints nothing, and the whole station-ui suite passes.

5. Commit:

```
git add station-ui/src/components/SessionTabs.tsx station-ui/src/components/SessionTabs.test.tsx
git commit -m "feat(station-ui): session dispatch and talk tabs"
```

## Coverage

| promise | task |
|---|---|
| F1 guest 回答 gate：session 詳情 (new React)；舊 `#/s/<id>` (removed)；done when 卡片顯示「已送出」，`data-action="answer"` | Task 2、Task 3 畫詳情的分頁內容；關卡卡片與 `data-action="answer"` 是 B1 |
| timeline — 6 個 stage 事件 / 300 個事件 / 0 / 1 / 300 | Task 1（`timelineRows`）、Task 2（`SessionTimeline`，一頁 100 列，0、1、300 列的測試） |
| cost — $4.21 / $312.80 | Task 1（`costByStage`，分為單位、合計是各列相加）、Task 2（`SessionCost`） |
| agents — 3 / 38 / 0 / 1 / 38 | Task 1（`agentViews`）、Task 3（`SessionDispatch`，0 與 38 列的測試） |
| task、stage / route、gate question 三列 | struck — 索引分給 B1（Data 表的 task、stage、gate question 三列） |
