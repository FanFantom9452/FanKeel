---
status: design-intent
last_verified: 2026-11-17
---

# station v2 — L2 board：gate 整頁的白板元件 Implementation Plan

**Goal:** 在 station-ui 寫出 `Board`：React 版的 gate 整頁白板，照 mockup-F11 的 board-pane 畫圖、編輯並回報改動列，取代 `assets/station/board-edit.js`。
**Architecture:** `station-ui/src/lib/board.ts` 放型別、純函式（改動列換成 `BoardChange`、batch、縮放與視圖路徑）以及 board 端點的讀寫；`station-ui/src/components/Board.tsx` 讀 `src`（`/station/board/<id>/<name>.json`），把伺服端畫好的 SVG 放進畫布，用 viewBox 平移縮放，工具列與選單照 mockup，每次寫入後重畫並呼叫 `onChange`。伺服端不改：GET 與 POST 的形狀照 `scripts/station.js:921-973`。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（strict）、vite 8.3.8、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、lucide-react 1.72.0、tailwindcss 4.3.5（全部是 `station-ui/package.json` 已有的 devDependencies）。
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- Node `>=22.13`（`package.json:7-9` `engines.node`）。
- 不加任何依賴（`CONTRIBUTING.md:41`：「no new dependency」）；只用 `station-ui/package.json:11-36` 已列的套件，版本照那裡的精確值。
- `station-ui/node_modules` 在 e9a7cd3e7 不存在：第一次跑測試前在 `station-ui/` 跑 `npm ci`（`package-lock.json` 已 commit）。
- `npm run check` 是 `tsc --noEmit`，`npm test` 是 `vitest run`（`station-ui/package.json:7-9`）；每個 task 結束時兩個都要綠。
- tsconfig：`strict: true`、`allowJs: true`、`checkJs: false`、`paths: { "@/*": ["./src/*"] }`、`lib: ES2022 + DOM + DOM.Iterable`（`station-ui/tsconfig.json:3-16`）。
- vitest：`environment: 'jsdom'`、`setupFiles: ['./src/vitest-setup.ts']`、`include: ['src/**/*.test.tsx']`（`station-ui/vite.config.ts:61-65`）。`*.test.ts` 不會被收進來，見 Risks 第一條。
- `src/vitest-setup.ts` 沒有載入 jest-dom，只補了 `ResizeObserver`、`scrollIntoView`、pointer capture 與 `matchMedia`（`vitest-setup.ts:8-27`）：斷言用 `toBe`、`toEqual` 這類原生 matcher，不用 `toBeInTheDocument`。
- 程式風格照 `station-ui/src/components/GateDrawer.tsx`：兩格縮排、單引號、分號；檔頭第一行註解寫路徑與用途，註解用中文。
- 畫面上的字寫繁體中文，照 mockup-F11 的用字（「白板」「選取」「標記給 AI」「復原」「更多工具」「排版方向」「符合畫面」）。
- 本組只改 `station-ui/src/components/Board.tsx`、`Board.test.tsx`、`Board.css`、`station-ui/src/lib/board.ts`、`board.test.ts`。`assets/station/`、`lib/`、`scripts/station.js` 只讀（index 共用介面「舊頁原始碼」列）；不 import A 組的 route 與 fetch 模組（本組 depends on none）；不重建 `assets/station-v2/`（只有 W 組重建）。
- 寫入 board 要帶 nonce 或配對裝置的 cookie（`scripts/station.js:581-588`）；nonce 在 `/station/station-data.js` 的 `window.STATION = {…, "nonce": …}`（`scripts/station.js:654`）。
- board 端點：`GET <src>` 回 `{ svg, check, changes, editable, root, dir, categories, views, viewsError }`（`scripts/station.js:943`）；`POST <src 去掉 .json>` 收 `op=edit`（`batch`、`text`）、`op=mark`（`target`、`note`）、`op=drop`（`at`），成功回同一個 state，422 回 `{ errors }`，409 是 session 不在 gate（`scripts/station.js:947-972`）。
- 改動列的 `kind` 只有兩種：`'edit'` 與 `'mark'`（`lib/board-edit.js:87,92`）；已送出（`sent`）或已撤回（`dropped`）的列不算現在的改動（`lib/board-edit.js:118-121`）。
- Commit 訊息照 repo 的 `feat: …` 前綴；結尾帶 `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`。

## Risks

- vitest 的 `include` 只收 `src/**/*.test.tsx`（`vite.config.ts:64`），本組 owns 的 `src/lib/board.test.ts` 單獨跑會是「No test files found」，`vite.config.ts` 又不在任何一組的 owns 裡 — Task 1、Task 2 — Task 1 先寫只有一行 import 的 `Board.test.tsx`，讓 lib 的測試在 `.tsx` 檔裡被收集；Task 2 重寫 `Board.test.tsx` 時第一行保留這個 import。之後若有人把 `*.test.ts` 加進 include，同一組測試會跑兩次，不會錯。
- lucide-react 1.72.0 的圖示名稱（`MousePointer2`、`MessageSquareDot`、`Undo2`、`Ellipsis`、`SquarePlus`、`Spline`、`Trash2`、`Workflow`、`Check`、`ChevronRight`、`CircleCheck`、`TriangleAlert`、`ZoomIn`、`ZoomOut`、`Scan`、`Pencil`、`Lock`）沒有在機器上確認，因為 node_modules 不在 — Task 2 — 第 1 步先 grep 型別檔；少哪個就換成同義的現有圖示，`npm run check` 會指出來。
- jsdom 沒有 `getBBox`、`getScreenCTM` — Task 2 — `boxOf` 在沒有 `getBBox` 時回 `null`（不拖）；拖曳測試自己在 `SVGElement.prototype` 上定義 `getBBox`；jsdom 的框是 0×0，`fitView` 這時退回 `s = 1`，座標斷言照這個算。
- `Board` 的 props 沒有 nonce — Task 1、Task 2 — `stationNonce()` 讀一次 `/station/station-data.js` 並快取成功的值；讀不到時送空字串，tailnet 上配對裝置的 cookie 仍然過（`scripts/station.js:587`），否則伺服端回 403，畫面顯示「沒有寫進去：wrong nonce…」。
- mockup 的「更多工具」用 popover 加 anchor positioning，review 註明沒在瀏覽器裡打開過（`mockup-review.md:153`）— Task 2 — 改用自己畫的 `role="menu"` 絕對定位選單（點外面、Esc 關），不依賴 popover API。
- 舊版的兩指捏合縮放（`board-edit.js:584-595`）不搬：觸控板的捏合在瀏覽器裡就是 Ctrl+滾輪，Task 2 有接；F11 是桌面頁，手機 /m 不畫 board — Task 2 — 無需另查。
- 縮放下限改成 67%（`mockup-review.md:153`：「縮小最多到 67%」），但「符合畫面」仍是整張圖，可能小於 67% — Task 1 — `zoomAt` 的下限取 `min(MIN, 目前比例)`，已經小於 67% 時縮小鍵不再動，不會反而放大。› 的 40 單位點擊圓在 `lib/board-look.js`（伺服端），不在本組。
- 伺服端畫的 SVG 以 `dangerouslySetInnerHTML` 放進畫布，與舊版 `innerHTML` 相同（`assets/station/board-edit.js:346`）；標籤由 Chartroom 跳脫 — Task 2 — 只吃 `src` 回的 `svg` 與 `views[].svg`，不從別處拿 SVG。

## Task 1: lib/board.ts — 改動列、batch、縮放與 board 端點

**Flows:** none

**Files:**
- Modify: `station-ui/src/lib/board.ts` — 新檔：型別、純函式與讀寫端點
- Test: `station-ui/src/lib/board.test.ts`
- Test: `station-ui/src/components/Board.test.tsx` — 只有一行 import，讓上面的測試被 vitest 收集
- Read: `scripts/station.js:921-973` — GET 與 POST 的形狀、錯誤碼
- Read: `lib/board-edit.js` — 改動列的欄位（`kind`、`target`、`inverse`、`sent`、`dropped`）
- Read: `assets/station/board-edit.js` — 舊版 `opFor`（:364-376）、`zoomAt`（:108-112）、`startView`（:118-122）、`headShift`（:160）、`newId`（:443-447）、`why`（:406-410）
- Read: `station-ui/vite.config.ts` — `test.include`
- Read: `station-ui/tsconfig.json` — 別名與 strict

**Interfaces:**
- Consumes: none
- Produces: `export type BoardChange = { node: string; kind: string; text: string }`（`kind` 是 `'edit'` 或 `'mark'`）；`export type Tool = 'select' | 'add-node' | 'add-edge' | 'mark'`；`export type RawChange`、`Problem`、`LegendRow`、`View`、`BoardState`、`Op`、`Res<T>`、`VB = { x: number; y: number; w: number; h: number; s: number }`、`Edit`；`export const DIRS: string[]`、`DIR_NAME: Record<string, string>`、`KEY_TOOL: Record<string, Tool>`、`MIN = 0.67`、`MAX = 3`、`READ = 0.8`、`STEPS`；`toChanges(list: RawChange[]): BoardChange[]`；`lastLive(list: RawChange[]): number`；`opFor(e: Edit): { ops: Op[] }`；`textFor(e: Edit, was?: string): string`；`newId(prefix: string, st: BoardState): string`；`cleanPath(path: string[], st: BoardState | null): string[]`；`merge(prev: BoardState | null, next: BoardState): BoardState`；`zoomAt(vb: VB, s: number, px: number, py: number): VB`；`stepZoom(vb: VB, dir: 1 | -1, w: number, h: number): VB`；`fitView(b: number[], r: { width: number; height: number }): VB`；`startView(b: number[], r: { width: number; height: number }): VB | null`；`panBy(vb: VB, dx: number, dy: number): VB`；`pctOf(vb: VB | null | undefined): string`；`boxOfSvg(svg: string): number[]`；`headShift(stick: string, at: number, max: number, vb: VB | null): number`；`postUrl(src: string): string`；`fileOf(src: string): string`；`readBoard(src: string, fetchImpl?: typeof fetch): Promise<Res<BoardState>>`；`postBoard(src: string, fields: Record<string, string>, nonce: string, fetchImpl?: typeof fetch): Promise<Res<BoardState>>`；`nonceOf(text: string): string`；`stationNonce(fetchImpl?: typeof fetch): Promise<string>`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 在 `station-ui/` 跑 `npm ci`（node_modules 不在時）。

2. Write the failing test. In `station-ui/src/components/Board.test.tsx`, write the bridge (Task 2 rewrites this file and keeps these lines first):

```tsx
// station-ui/src/components/Board.test.tsx — Board 的 vitest。vite.config.ts 的 test.include 只收 *.test.tsx，
// 所以 lib/board.test.ts 由下面這行 import 進來，在這個檔裡一起跑。
import '@/lib/board.test';
```

3. In `station-ui/src/lib/board.test.ts`, write:

```ts
// station-ui/src/lib/board.test.ts — lib/board.ts 的純函式與端點讀寫；由 components/Board.test.tsx import 進來跑。
import { describe, expect, it, vi } from 'vitest';
import {
  boxOfSvg, cleanPath, fileOf, lastLive, merge, newId, nonceOf, opFor, panBy, pctOf, postBoard, readBoard, startView,
  stepZoom, textFor, toChanges, zoomAt,
} from '@/lib/board';
import type { BoardState, RawChange } from '@/lib/board';

const ch = (o: Partial<RawChange>): RawChange => ({ at: 1, kind: 'edit', text: 't', target: null, inverse: null, sent: false, dropped: false, ...o });
const res = (ok: boolean, status: number, text: string) => vi.fn(async () => ({ ok, status, text: async () => text }) as unknown as Response);

describe('lib/board changes', () => {
  it('keeps only live rows and names the node each one touched', () => {
    const list = [
      ch({ kind: 'mark', target: 'n3', text: '標記 n3：看這裡' }),
      ch({ inverse: { ops: [{ op: 'del', id: 'e2' }] } }),
      ch({ inverse: { ops: [{ op: 'add', rec: { node: 'n9' } }] } }),
      ch({ sent: true }),
      ch({ dropped: true }),
    ];
    expect(toChanges(list)).toEqual([
      { node: 'n3', kind: 'mark', text: '標記 n3：看這裡' }, { node: 'e2', kind: 'edit', text: 't' }, { node: 'n9', kind: 'edit', text: 't' },
    ]);
    expect(lastLive(list)).toBe(2);
    expect(lastLive([ch({ dropped: true })])).toBe(-1);
  });
});

describe('lib/board edits', () => {
  it('writes the batch and the change text the station records', () => {
    expect(opFor({ t: 'dir', id: 'v', dir: 'BT' })).toEqual({ ops: [{ op: 'set', id: 'v', f: { dir: 'TB', flip: true } }] });
    expect(opFor({ t: 'add-edge', id: 'e1', view: 'v', from: 'a', to: 'b', loop: true }).ops[0].rec)
      .toEqual({ edge: 'e1', in: 'v', from: 'a', to: 'b', arrow: 'end', dash: true });
    expect(opFor({ t: 'delete', id: 'a' })).toEqual({ ops: [{ op: 'del', id: 'a' }] });
    expect(opFor({ t: 'move', id: 'a', x: 1, y: 2, w: 3, h: 4 })).toEqual({ ops: [{ op: 'set', id: 'a', f: { x: 1, y: 2, w: 3, h: 4 } }] });
    expect(textFor({ t: 'rename', id: 'a', label: '乙' }, '甲')).toBe('改名 a：甲 → 乙');
    expect(textFor({ t: 'rename', id: 'e1', label: '是', edge: true }, '否')).toBe('改連線 e1 文字：否 → 是');
    expect(textFor({ t: 'add-edge', id: 'e1', view: 'v', from: 'a', to: 'b', loop: false })).toBe('新增連線 a → b');
    expect(textFor({ t: 'dir', id: 'v', dir: 'TB' })).toBe('排版改成由上往下');
  });
  it('picks an id no view of the board uses yet', () => {
    const st = { svg: null, views: [{ svg: '<g data-id="n1"></g><g data-id="n2"></g>' }] } as unknown as BoardState;
    expect(newId('n', st)).toBe('n3');
    expect(newId('e', st)).toBe('e1');
  });
});

describe('lib/board view', () => {
  it('zooms about a point and stops at 67 percent', () => {
    const vb = { x: 0, y: 0, w: 400, h: 200, s: 1 };
    expect(zoomAt(vb, 2, 100, 50)).toEqual({ x: 50, y: 25, w: 200, h: 100, s: 2 });
    expect(stepZoom(vb, 1, 400, 200).s).toBe(1.25);
    expect(stepZoom(vb, -1, 400, 200).s).toBe(0.8);
    expect(stepZoom({ ...vb, s: 0.67 }, -1, 400, 200).s).toBe(0.67);
    expect(zoomAt({ ...vb, s: 0.4 }, 0.1, 0, 0).s).toBe(0.4);
  });
  it('starts readable, pans in board units and names the zoom', () => {
    expect(startView([0, 0, 400, 200], { width: 800, height: 400 })).toBeNull();
    expect(startView([0, 0, 4000, 200], { width: 800, height: 400 })).toEqual({ x: 0, y: -150, w: 1000, h: 500, s: 0.8 });
    expect(panBy({ x: 0, y: 0, w: 10, h: 10, s: 2 }, 20, -10)).toEqual({ x: -10, y: 5, w: 10, h: 10, s: 2 });
    expect([pctOf(null), pctOf({ x: 0, y: 0, w: 1, h: 1, s: 1.25 })]).toEqual(['依寬度', '125%']);
    expect(boxOfSvg('<svg viewBox="-40 -24 1050 520">')).toEqual([-40, -24, 1050, 520]);
  });
  it('keeps only the views the board has', () => {
    const st = { root: 'main', views: [{ id: 'main' }, { id: 'd1' }] } as unknown as BoardState;
    expect(cleanPath(['main', 'gone'], st)).toEqual(['main']);
    expect(cleanPath(['main', 'd1'], st)).toEqual(['main', 'd1']);
    expect(cleanPath([], st)).toEqual(['main']);
  });
});

describe('lib/board station', () => {
  it('posts to the board without .json and says why a write was refused', async () => {
    const f = res(false, 422, '{"errors":[{"code":"bad-ref","message":"no node x"}]}');
    expect(await postBoard('/station/board/s1/p.json', { op: 'drop', at: '0' }, 'n0', f)).toEqual({ ok: false, status: 422, why: 'no node x' });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect([url, init.method, String(init.body)]).toEqual(['/station/board/s1/p', 'POST', 'nonce=n0&op=drop&at=0']);
  });
  it('reads, keeps the last drawing and finds the nonce', async () => {
    const down = vi.fn(async () => { throw new Error('down'); });
    expect(await readBoard('/x.json', down as unknown as typeof fetch)).toEqual({ ok: false, status: 0, why: '連不到 station' });
    expect(await readBoard('/x.json', res(false, 409, 'not at a gate\nmore'))).toEqual({ ok: false, status: 409, why: 'not at a gate' });
    const prev = { svg: '<svg></svg>', views: [] } as unknown as BoardState;
    expect(merge(prev, { svg: null, views: null } as unknown as BoardState)).toMatchObject({ svg: '<svg></svg>', views: [] });
    expect([nonceOf('window.STATION = {"nonce":"abc","sessions":[]};'), nonceOf('not a script')]).toEqual(['abc', '']);
    expect(fileOf('/station/board/s1/plan%20v2.json')).toBe('plan v2.board');
  });
});
```

4. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/Board.test.tsx
```

Expected: the import of lib/board does not resolve.

5. Write the minimal implementation. In `station-ui/src/lib/board.ts`, write:

```ts
// station-ui/src/lib/board.ts — gate 整頁白板的資料與純函式（L2 組）。
// 讀：GET <src>（/station/board/<id>/<name>.json，scripts/station.js:921-946）回 BoardState；
// 寫：POST 同一網址去掉 .json，op=edit|mark|drop，帶 nonce（scripts/station.js:587）。
// 改動列的 kind 是 lib/board-edit.js:87、92 寫的 'edit' 或 'mark'；batch 照 assets/station/board-edit.js:364 opFor。
export type BoardChange = { node: string; kind: string; text: string };
export type Tool = 'select' | 'add-node' | 'add-edge' | 'mark';
export type Op = { op: string; id?: string; f?: Record<string, unknown>; rec?: Record<string, unknown> };
export type RawChange = { at: number; kind: string; text: string; target: string | null; inverse: { ops?: Op[] } | null; sent: boolean; dropped: boolean };
export type Problem = { code: string; id: string | null; line: number | null; message: string; fix: string; level: string };
export type LegendRow = { id: string; name: string; def: string; color: string; tint: string; glyph?: string; n: number };
export type View = { id: string; title: string; dir: string; nodes: number; lanes: number; forks: number; details: number; legend: { rows: LegendRow[] } | null; svg: string };
export type BoardState = {
  svg: string | null; check: { ok: boolean; problems: Problem[] } | null; changes: RawChange[]; editable: boolean;
  root: string | null; dir: string; categories: { id: string; name: string }[]; views: View[] | null;
};
export type Res<T> = { ok: true; data: T } | { ok: false; status: number; why: string };
export type VB = { x: number; y: number; w: number; h: number; s: number };
export type Edit =
  | { t: 'rename'; id: string; label: string; edge?: boolean } | { t: 'move'; id: string; x: number; y: number; w: number; h: number }
  | { t: 'delete'; id: string } | { t: 'dir'; id: string; dir: string } | { t: 'add-node'; id: string; view: string; cat: string; x: number; y: number }
  | { t: 'add-edge'; id: string; view: string; from: string; to: string; loop: boolean };

// Chartroom 排 LR 與 TB，另外兩個是它們的鏡像（lib/diagram/flip.js）。
export const DIRS = ['LR', 'RL', 'TB', 'BT'];
export const DIR_NAME: Record<string, string> = { LR: '由左往右', RL: '由右往左', TB: '由上往下', BT: '由下往上' };
export const KEY_TOOL: Record<string, Tool> = { v: 'select', n: 'add-node', e: 'add-edge', m: 'mark' };

// 已送出（上一個 gate 就給了 agent）或已撤回的列是歷史，不是這個 gate 的改動。
const isLive = (c: RawChange) => !c.dropped && !c.sent;
// 標記有 target；改動的節點從反向 batch 讀：set/del 的 id，或 add 的 rec.node / rec.edge。
function nodeOf(c: RawChange): string {
  if (c.target) return c.target;
  const op = c.inverse?.ops?.[0], rec = op?.rec ?? {};
  return String(op?.id ?? rec.node ?? rec.edge ?? '');
}
export const toChanges = (list: RawChange[]): BoardChange[] => list.filter(isLive).map((c) => ({ node: nodeOf(c), kind: c.kind, text: c.text }));
export function lastLive(list: RawChange[]): number {
  for (let i = list.length - 1; i >= 0; i--) if (isLive(list[i])) return i;
  return -1;
}

export function opFor(e: Edit): { ops: Op[] } {
  switch (e.t) {
    case 'rename': return { ops: [{ op: 'set', id: e.id, f: { label: e.label } }] };
    case 'move': return { ops: [{ op: 'set', id: e.id, f: { x: e.x, y: e.y, w: e.w, h: e.h } }] };
    case 'delete': return { ops: [{ op: 'del', id: e.id }] };
    case 'dir': return { ops: [{ op: 'set', id: e.id, f: { dir: e.dir === 'TB' || e.dir === 'BT' ? 'TB' : 'LR', flip: e.dir === 'RL' || e.dir === 'BT' } }] };
    case 'add-node': return { ops: [{ op: 'add', rec: { node: e.id, in: e.view, label: '新節點', icon: 'fk:' + e.cat, x: e.x, y: e.y, w: 160, h: 64 } }] };
    case 'add-edge': return { ops: [{ op: 'add', rec: { edge: e.id, in: e.view, from: e.from, to: e.to, arrow: 'end', ...(e.loop ? { dash: true } : {}) } }] };
  }
}
export function textFor(e: Edit, was = ''): string {
  switch (e.t) {
    case 'rename': return (e.edge ? '改連線 ' + e.id + ' 文字：' : '改名 ' + e.id + '：') + was + ' → ' + e.label;
    case 'move': return '移動 ' + e.id;
    case 'delete': return '刪除 ' + e.id;
    case 'dir': return '排版改成' + (DIR_NAME[e.dir] ?? e.dir);
    case 'add-node': return '新增節點 ' + e.id;
    case 'add-edge': return (e.loop ? '新增回圈 ' : '新增連線 ') + e.from + ' → ' + e.to;
  }
}
// id 是整張 board 共用的：看每個視圖的圖，不只畫面上這一個。
export function newId(prefix: string, st: BoardState): string {
  const all = (st.views ?? []).map((v) => v.svg).join('') + (st.svg ?? '');
  for (let n = 1; ; n++) if (!all.includes('data-id="' + prefix + n + '"')) return prefix + n;
}
// 從根到畫面上這個視圖的路徑；board 已經沒有的視圖丟掉，空的回到根。
export function cleanPath(path: string[], st: BoardState | null): string[] {
  const ids = new Set((st?.views ?? []).map((v) => v.id)), p = path.filter((id) => ids.has(id));
  return p.length ? p : [st?.root ?? ''];
}
// 檢查有錯時 svg 是 null：留著上一張圖（board-edit.js:421-423）。
export const merge = (prev: BoardState | null, next: BoardState): BoardState =>
  ({ ...next, svg: next.svg ?? prev?.svg ?? null, views: next.views ?? prev?.views ?? null });

// 縮放：s 是每個 board 單位幾個螢幕 px。下限 67%（mockup-review.md:153），已經比它小時不再縮。
export const MIN = 0.67, MAX = 3, READ = 0.8;
export const STEPS = [0.67, 0.8, 1, 1.25, 1.5, 2, 3];
export function zoomAt(vb: VB, s: number, px: number, py: number): VB {
  s = Math.max(Math.min(MIN, vb.s), Math.min(MAX, s));
  const bx = vb.x + px / vb.s, by = vb.y + py / vb.s;
  return { x: bx - px / s, y: by - py / s, w: (vb.w * vb.s) / s, h: (vb.h * vb.s) / s, s };
}
export function stepZoom(vb: VB, dir: 1 | -1, w: number, h: number): VB {
  if (dir < 0 && vb.s <= MIN) return vb;
  const s = dir > 0 ? STEPS.find((x) => x > vb.s + 0.001) ?? MAX : [...STEPS].reverse().find((x) => x < vb.s - 0.001) ?? MIN;
  return zoomAt(vb, s, w / 2, h / 2);
}
// 整張圖放進框裡、置中（SVG 預設的 xMidYMid meet）；框沒有大小時當 1:1。
export function fitView(b: number[], r: { width: number; height: number }): VB {
  if (!(r.width > 0 && r.height > 0 && b[2] > 0 && b[3] > 0)) return { x: b[0] || 0, y: b[1] || 0, w: b[2] || 0, h: b[3] || 0, s: 1 };
  const s = Math.min(r.width / b[2], r.height / b[3]);
  return { x: b[0] - (r.width / s - b[2]) / 2, y: b[1] - (r.height / s - b[3]) / 2, w: r.width / s, h: r.height / s, s };
}
// 第一眼：整張圖的字還讀得到就整張（null），否則從左邊以 READ 比例開始（board-edit.js:113-122）。
export function startView(b: number[], r: { width: number; height: number }): VB | null {
  if (!(r.width > 0 && r.height > 0 && b[2] > 0 && b[3] > 0) || Math.min(r.width / b[2], r.height / b[3]) >= READ) return null;
  const w = r.width / READ, h = r.height / READ;
  return { x: w > b[2] ? b[0] - (w - b[2]) / 2 : b[0], y: h > b[3] ? b[1] - (h - b[3]) / 2 : b[1], w, h, s: READ };
}
export const panBy = (vb: VB, dx: number, dy: number): VB => ({ ...vb, x: vb.x - dx / vb.s, y: vb.y - dy / vb.s });
export const pctOf = (vb: VB | null | undefined) => (vb ? Math.round(vb.s * 100) + '%' : '依寬度');
export function boxOfSvg(svg: string): number[] {
  const m = /viewBox="([^"]*)"/.exec(svg);
  return m ? m[1].trim().split(/[\s,]+/).map(Number) : [0, 0, 0, 0];
}
// 泳道標題跟著平移貼在畫布邊上，不超過自己那條帶（board-edit.js:158-160）。
export const headShift = (stick: string, at: number, max: number, vb: VB | null) => (vb ? Math.min(max, Math.max(0, (stick === 'x' ? vb.x : vb.y) - at)) : 0);

export const postUrl = (src: string) => src.replace(/\.json$/, '');
export const fileOf = (src: string) => decodeURIComponent(postUrl(src).split('/').pop() ?? '') + '.board';
function whyOf(status: number, j: unknown, t: string): string {
  const o = j as { errors?: { message?: string; code?: string }[]; error?: string } | null;
  if (o && Array.isArray(o.errors)) return o.errors.map((e) => e.message || e.code).join('; ');
  if (o && o.error) return String(o.error);
  return String(t || status).trim().split('\n')[0].slice(0, 300);
}
async function call(url: string, init: RequestInit, fetchImpl: typeof fetch): Promise<Res<BoardState>> {
  let r: Response;
  try { r = await fetchImpl(url, init); } catch { return { ok: false, status: 0, why: '連不到 station' }; }
  const t = await r.text();
  let j: unknown = null;
  try { j = JSON.parse(t); } catch { j = null; }
  if (!r.ok || !j || typeof j !== 'object') return { ok: false, status: r.status, why: whyOf(r.status, j, t) };
  return { ok: true, data: j as BoardState };
}
export const readBoard = (src: string, fetchImpl: typeof fetch = fetch) => call(src, { cache: 'no-store' }, fetchImpl);
export const postBoard = (src: string, fields: Record<string, string>, nonce: string, fetchImpl: typeof fetch = fetch) =>
  call(postUrl(src), { method: 'POST', body: new URLSearchParams({ nonce, ...fields }) }, fetchImpl);

// station-data.js 是 `window.STATION = {…};`：取第一個 = 之後、去掉結尾 ; 再 JSON.parse。
export function nonceOf(text: string): string {
  try {
    const o = JSON.parse(text.slice(text.indexOf('=') + 1).trim().replace(/;\s*$/, ''));
    return o && typeof o.nonce === 'string' ? o.nonce : '';
  } catch { return ''; }
}
let NONCE: string | null = null;
export async function stationNonce(fetchImpl: typeof fetch = fetch): Promise<string> {
  if (NONCE !== null) return NONCE;
  try {
    const r = await fetchImpl('/station/station-data.js', { cache: 'no-store' }), n = r.ok ? nonceOf(await r.text()) : '';
    if (n) NONCE = n;
    return n;
  } catch { return ''; }
}
```

6. Run it and watch it pass:

```
cd station-ui && npx vitest run src/components/Board.test.tsx
```

Expected: 9 tests pass. Then `npm run check` and `npm test` in `station-ui/`, both green.

7. Commit: `git add station-ui/src/lib/board.ts station-ui/src/lib/board.test.ts station-ui/src/components/Board.test.tsx`，訊息 `feat: station-ui board data and edits (L2 task 1)`。

## Task 2: Board.tsx — 白板窗格、工具列、選單與編輯

**Flows:** F11

**Files:**
- Modify: `station-ui/src/components/Board.tsx` — 新檔：`Board` 與 `BoardChange` 的再匯出
- Modify: `station-ui/src/components/Board.css` — 新檔：窗格樣式與深色下的 16px 內縮框
- Test: `station-ui/src/components/Board.test.tsx` — 重寫：保留開頭的 lib 測試 import，加上元件測試
- Read: `station-ui/src/components/ui/button.tsx` — `Button` 的 `variant`、`size`
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F11.html` — board-pane 的結構（:571-608）、樣式（:339-418、:465-467）、`R.board` 的字（:803-870）
- Read: `.fankeel/build/task-20261116T163417/mockup-review.md` — F11 的修正（:95、:101、:112、:123、:153）
- Read: `assets/station/board-edit.js` — 舊版的點擊、雙擊、拖曳、平移、鍵盤（:508-751）、`boxOf`（:450-460）、`frameOf`（:463-470）
- Read: `assets/station/gate-frame.js` — 舊頁 board 怎麼接進 gate 頁（:279、:489）
- Read: `station-ui/src/vitest-setup.ts` — jsdom 補了哪些 API
- Read: `station-ui/src/lib/board.ts` — Task 1 的匯出（步驟 4 從 `@/lib/board` import）
- Read: `station-ui/src/lib/board.test.ts` — Task 1 的 lib 測試（步驟 2 import `@/lib/board.test`）
- Read: `station-ui/node_modules/lucide-react/dist/lucide-react.d.ts` — 確認圖示名存在（station-ui 在 e9a7cd3e7 沒有 node_modules，先 `npm ci`）

**Interfaces:**
- Consumes: Task 1 的 `BoardChange`、`BoardState`、`Edit`、`Tool`、`VB`、`DIRS`、`DIR_NAME`、`KEY_TOOL`、`boxOfSvg`、`cleanPath`、`fileOf`、`fitView`、`headShift`、`lastLive`、`merge`、`newId`、`opFor`、`panBy`、`pctOf`、`postBoard`、`readBoard`、`startView`、`stationNonce`、`stepZoom`、`textFor`、`toChanges`、`zoomAt`（都在 Task 1 的 `station-ui/src/lib/board.ts`，簽名見 Task 1 的 Produces）
- Produces: `export type { BoardChange }`（`{ node: string; kind: string; text: string }`，`kind` 是 `'edit'` 或 `'mark'`）；`export function Board(props: { src: string; readOnly: boolean; onChange(changes: BoardChange[]): void }): JSX.Element` — `src` 是 `/station/board/<id>/<name>.json`（舊版 `assets/station/board-edit.js:393` 讀的同一個網址）；每次讀到或寫入後呼叫 `onChange`，參數是還沒送出、沒撤回的改動列，依檔案順序；`readOnly` 為 true 或伺服端 `editable` 為 false 時所有編輯工具 disabled，只能平移、縮放、進細節圖；`readOnly` 變了會重讀一次 `src`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 確認圖示名稱，每個名字都要數到至少 1：

```
cd station-ui && for n in MousePointer2 MessageSquareDot Undo2 Ellipsis SquarePlus Spline Trash2 Workflow CircleCheck TriangleAlert ZoomIn ZoomOut Scan; do grep -c "$n" node_modules/lucide-react/dist/lucide-react.d.ts; done
```

2. Write the failing test. In `station-ui/src/components/Board.test.tsx`, replace the file with:

```tsx
// station-ui/src/components/Board.test.tsx — Board 的 vitest。vite.config.ts 的 test.include 只收 *.test.tsx，
// 所以 lib/board.test.ts 由下面這行 import 進來，在這個檔裡一起跑。
import '@/lib/board.test';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Board } from '@/components/Board';
import type { BoardState, RawChange } from '@/lib/board';

const SRC = '/station/board/s1/plan.json';
const MAIN = '<svg viewBox="0 0 400 200"><g data-id="a" data-type="node"><rect class="cr-shape"></rect><text class="cr-label">甲</text></g>'
  + '<g data-id="b" data-type="node"><rect class="cr-shape"></rect></g><g data-badge="a" data-view="d1"><circle r="8"></circle></g></svg>';
const DETAIL = '<svg viewBox="0 0 200 100"><g data-id="c" data-type="node"><rect class="cr-shape"></rect></g></svg>';
const change = (kind: string, text: string, o: Partial<RawChange> = {}): RawChange => ({ at: 1, kind, text, target: null, inverse: null, sent: false, dropped: false, ...o });
const RENAMED = change('edit', '改名 a：甲 → 乙', { inverse: { ops: [{ op: 'set', id: 'a' }] } });
const MOVED = change('edit', '移動 b', { dropped: true });
const state = (o: Partial<BoardState> = {}): BoardState => ({
  svg: MAIN, check: { ok: true, problems: [] }, editable: true, root: 'main', dir: 'LR', categories: [{ id: 'service', name: '服務' }], changes: [RENAMED, MOVED],
  views: [
    { id: 'main', title: '總覽圖', dir: 'LR', nodes: 2, lanes: 0, forks: 0, details: 1, legend: { rows: [] }, svg: MAIN },
    { id: 'd1', title: '細節', dir: 'LR', nodes: 1, lanes: 0, forks: 0, details: 0, legend: null, svg: DETAIL },
  ],
  ...o,
});

let calls: { url: string; body: URLSearchParams | null }[];
let next: BoardState;
beforeEach(() => {
  calls = [];
  next = state();
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    calls.push({ url, body: (init?.body as URLSearchParams | undefined) ?? null });
    const text = url === '/station/station-data.js' ? 'window.STATION = {"nonce":"n0","sessions":[]};' : JSON.stringify(next);
    return { ok: true, status: 200, text: async () => text } as unknown as Response;
  }));
});
afterEach(() => vi.unstubAllGlobals());
const posts = () => calls.filter((c) => c.body);
const sent = (i: number) => Object.fromEntries(posts()[i].body as URLSearchParams);
const batch = (i: number) => JSON.parse(sent(i).batch ?? 'null');
const view = () => document.querySelector('[data-block="board"]') as HTMLElement;
const btn = (name: string) => screen.getByRole('button', { name }) as HTMLButtonElement;
async function mount(readOnly = false) {
  const onChange = vi.fn();
  render(<Board src={SRC} readOnly={readOnly} onChange={onChange} />);
  await screen.findByText('總覽圖');
  return onChange;
}

describe('Board', () => {
  it('draws the pane with three tools and a menu, and reports only the live changes', async () => {
    const onChange = await mount();
    expect(document.querySelector('[data-block="board-pane"] [data-block="board-toolbar"]')).not.toBeNull();
    expect(btn('選取').getAttribute('aria-pressed')).toBe('true');
    expect([btn('標記給 AI'), btn('復原，還有 1 個改動'), btn('更多工具')]).toHaveLength(3);
    expect([screen.getByText('plan.board'), screen.getByText('session 停在關卡，可以改圖')]).toHaveLength(2);
    expect(onChange).toHaveBeenLastCalledWith([{ node: 'a', kind: 'edit', text: '改名 a：甲 → 乙' }]);
  });

  it('changes the layout from the submenu, and the board and its change rows update', async () => {
    const onChange = await mount();
    fireEvent.click(btn('更多工具'));
    expect(screen.getAllByRole('menuitem')).toHaveLength(4);
    fireEvent.click(screen.getByRole('menuitem', { name: /排版方向/ }));
    expect(screen.getAllByRole('menuitemradio')).toHaveLength(4);
    next = state({ dir: 'TB', changes: [RENAMED, MOVED, change('edit', '排版改成由上往下', { inverse: { ops: [{ op: 'set', id: 'main' }] } })] });
    fireEvent.click(screen.getByRole('menuitemradio', { name: /由上往下/ }));
    await waitFor(() => expect(onChange).toHaveBeenLastCalledWith([
      { node: 'a', kind: 'edit', text: '改名 a：甲 → 乙' }, { node: 'main', kind: 'edit', text: '排版改成由上往下' },
    ]));
    expect(posts()[0].url).toBe('/station/board/s1/plan');
    expect(sent(0)).toMatchObject({ nonce: 'n0', op: 'edit', text: '排版改成由上往下' });
    expect(batch(0)).toEqual({ ops: [{ op: 'set', id: 'main', f: { dir: 'TB', flip: false } }] });
    expect(btn('復原，還有 2 個改動')).toBeTruthy();
  });

  it('marks a node for the AI', async () => {
    await mount();
    fireEvent.click(btn('標記給 AI'));
    fireEvent.click(document.querySelector('[data-id="a"] rect') as Element);
    const box = screen.getByLabelText('標記 a 給 AI');
    fireEvent.change(box, { target: { value: '這裡要拆開' } }); fireEvent.submit(box.closest('form') as HTMLFormElement);
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(sent(0)).toMatchObject({ op: 'mark', target: 'a', note: '這裡要拆開' });
  });

  it('undoes the last live change and adds a node from the menu', async () => {
    await mount();
    fireEvent.click(btn('復原，還有 1 個改動'));
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(sent(0)).toMatchObject({ op: 'drop', at: '0' });
    fireEvent.click(btn('更多工具'));
    fireEvent.click(screen.getByRole('menuitem', { name: '新增節點' }));
    expect(btn('更多：新增節點')).toBeTruthy();
    fireEvent.click(document.querySelector('.bd-canvas svg') as Element, { clientX: 10, clientY: 20 });
    await waitFor(() => expect(posts()).toHaveLength(2));
    expect(batch(1).ops[0].rec).toMatchObject({ node: 'n1', in: 'main', icon: 'fk:service', x: 10, y: 20 });
  });

  it('drags a node to move it', async () => {
    Object.defineProperty(SVGElement.prototype, 'getBBox', { configurable: true, value: () => ({ x: 0, y: 0, width: 100, height: 40 }) });
    await mount();
    const rect = document.querySelector('[data-id="b"] rect') as Element;
    fireEvent.pointerDown(rect, { pointerId: 1, button: 0, clientX: 0, clientY: 0 });
    fireEvent.pointerMove(rect, { pointerId: 1, clientX: 30, clientY: 10 });
    fireEvent.pointerUp(rect, { pointerId: 1, clientX: 30, clientY: 10 });
    await waitFor(() => expect(posts()).toHaveLength(1));
    expect(batch(0)).toEqual({ ops: [{ op: 'set', id: 'b', f: { x: 30, y: 10, w: 100, h: 40 } }] });
    expect(sent(0).text).toBe('移動 b');
    delete (SVGElement.prototype as unknown as { getBBox?: unknown }).getBBox;
  });

  it('opens a detail view from its badge, goes back on Esc, zooms and takes tool keys', async () => {
    await mount();
    fireEvent.click(document.querySelector('[data-badge] circle') as Element);
    expect(screen.getByText('細節', { selector: '.bd-here' })).toBeTruthy();
    fireEvent.keyDown(view(), { key: 'Escape' });
    expect(screen.getByText('總覽', { selector: '.bd-here' })).toBeTruthy();
    expect(btn('目前依寬度縮放，回到 100%').textContent).toBe('依寬度');
    fireEvent.click(btn('放大（+）'));
    expect(document.querySelector('.bd-canvas svg')?.getAttribute('viewBox')).toBe('0 0 320 160');
    expect(btn('目前 125%，回到 100%')).toBeTruthy();
    fireEvent.keyDown(view(), { key: 'm' });
    expect(btn('標記給 AI').getAttribute('aria-pressed')).toBe('true');
  });

  it('is read-only when told so: no tool is enabled and a click writes nothing', async () => {
    await mount(true);
    expect(btn('選取').disabled).toBe(true);
    expect([screen.getByText('唯讀：session 不在關卡'), screen.getByText('關卡停下時才能改圖；現在可以平移、縮放、進細節圖')]).toHaveLength(2);
    fireEvent.click(document.querySelector('[data-id="a"] rect') as Element);
    expect(posts()).toHaveLength(0);
  });
});
```

3. Run it and watch it fail:

```
cd station-ui && npx vitest run src/components/Board.test.tsx
```

Expected: the import of components/Board does not resolve; the lib tests from Task 1 still pass.

4. Write the minimal implementation. In `station-ui/src/components/Board.tsx`, write:

```tsx
// station-ui/src/components/Board.tsx — gate 整頁的白板（mockup-F11 board-pane；舊版 assets/station/board-edit.js）。
// 工具列只放 選取、標記給 AI、復原 與「更多工具」選單（新增節點、新增連線、刪除、排版方向；排版方向再開 4 項）。
// 每次寫入都寫進 .board、在改動清單多一列；onChange 收到的是還沒送出、沒撤回的列。
// 深色下 Chartroom 的節點顏色寫死，所以畫布放進內縮 16px、底色約 #e1e1e1 的框（Board.css）。
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import { Check, ChevronRight, CircleCheck, Ellipsis, Lock, MessageSquareDot, MousePointer2, Pencil, Scan, Spline, SquarePlus } from 'lucide-react';
import { Trash2, TriangleAlert, Undo2, Workflow, ZoomIn, ZoomOut } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DIRS, DIR_NAME, KEY_TOOL, boxOfSvg, cleanPath, fileOf, fitView, headShift, lastLive, merge, newId, opFor, panBy, pctOf } from '@/lib/board';
import { postBoard, readBoard, startView, stationNonce, stepZoom, textFor, toChanges, zoomAt } from '@/lib/board';
import type { BoardChange, BoardState, Edit, Tool, VB } from '@/lib/board';
import './Board.css';

export type { BoardChange } from '@/lib/board';

const NAME: Record<Tool, string> = { select: '選取', 'add-node': '新增節點', 'add-edge': '新增連線', mark: '標記給 AI' };
const KEY: Record<Tool, string> = { select: 'V', 'add-node': 'N', 'add-edge': 'E', mark: 'M' };
const HINT: Record<Tool, string> = { select: '拖節點移動，雙擊改名；拖空白處平移，Ctrl+滾輪縮放', 'add-node': '點空白處放一個節點；拖空白處仍是平移',
  'add-edge': '先點起點的節點，再點終點的節點', mark: '點一個節點，寫下要 AI 看什麼；標記會寫進答案' };
// 圖例的線與記號：[名字, 意思, 32×24 的圖]
const MARKS = [
  ['實線', '往下一步', '<path d="M2 12h28" stroke="currentColor" stroke-width="1.5"/>'],
  ['虛線', '繞回前面重做，或跳過一段的路', '<path d="M2 12h28" stroke="currentColor" stroke-width="1.5" stroke-dasharray="6 4"/>'],
  ['› 記號', '這個節點有細節圖；點它，或選取後按 Enter', '<circle cx="16" cy="12" r="9" fill="currentColor"/><path d="M14 8l4 4-4 4" fill="none" stroke="var(--background)" stroke-width="2"/>'],
];
type Editor = { kind: 'rename' | 'mark'; id: string; value: string; old: string; rest: string[]; edge: boolean };
type Box = { x: number; y: number; w: number; h: number };
type Gesture = { kind: 'pan' | 'drag'; x0: number; y0: number; vb: VB; dx: number; dy: number; moved: boolean; g?: Element; box?: Box; was?: string | null };

// 節點形狀在 SVG 自己單位裡的框，穿過群組上的 transform（board-edit.js:450-460）；沒有 getBBox 時不拖。
function boxOf(g: Element): Box | null {
  const s = (g.querySelector('.cr-shape, .cr-frame') ?? g) as SVGGraphicsElement;
  if (typeof s.getBBox !== 'function') return null;
  const b = s.getBBox(), sm = s.getScreenCTM?.(), vm = s.ownerSVGElement?.getScreenCTM?.();
  if (!sm || !vm) return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height) };
  const m = vm.inverse().multiply(sm), x = m.a * b.x + m.c * b.y + m.e, y = m.b * b.x + m.d * b.y + m.f;
  const x2 = m.a * (b.x + b.width) + m.c * (b.y + b.height) + m.e, y2 = m.b * (b.x + b.width) + m.d * (b.y + b.height) + m.f;
  return { x: Math.round(x), y: Math.round(y), w: Math.round(x2 - x), h: Math.round(y2 - y) };
}
// .board 裡節點的 x/y 相對於它的 frame，SVG 是平的：找包住它的最小 frame（board-edit.js:461-470）。
function frameOf(svg: Element, b: Box): Box {
  let best: Box | null = null;
  for (const f of Array.from(svg.querySelectorAll('[data-type="frame"]'))) {
    const r = boxOf(f);
    if (r && r.x <= b.x && r.y <= b.y && r.x + r.w >= b.x + b.w && r.y + r.h >= b.y + b.h && (!best || r.w * r.h < best.w * best.h)) best = r;
  }
  return best ?? { x: 0, y: 0, w: 0, h: 0 };
}
const labels = (el: Element) => Array.from(el.querySelectorAll('text.cr-label')).map((t) => (t.textContent ?? '').trim());

export function Board({ src, readOnly, onChange }: { src: string; readOnly: boolean; onChange(changes: BoardChange[]): void }) {
  const [st, setSt] = useState<BoardState | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>('select');
  const [sel, setSel] = useState<string | null>(null), [from, setFrom] = useState<string | null>(null); // 選取的節點、連線的起點
  const [cat, setCat] = useState('service'), [loop, setLoop] = useState(false); // 新節點的類別、新連線畫成回圈
  const [path, setPath] = useState<string[]>([]);
  const [vb, setVb] = useState<VB | null | undefined>(undefined); // undefined：這個視圖還沒看過
  const [menu, setMenu] = useState<null | 'more' | 'dir'>(null), [ed, setEd] = useState<Editor | null>(null);
  const viewRef = useRef<HTMLDivElement>(null), canvasRef = useRef<HTMLDivElement>(null), moreRef = useRef<HTMLDivElement>(null);
  const said = useRef(onChange), gest = useRef<Gesture | null>(null), swallow = useRef(false);
  said.current = onChange;

  useEffect(() => {
    let live = true;
    readBoard(src).then((r) => {
      if (!live) return;
      if (r.ok) { setSt(r.data); setErr(null); } else setErr('讀不到白板：' + r.why);
    });
    return () => { live = false; };
  }, [src, readOnly]);
  useEffect(() => { if (st) said.current(toChanges(st.changes)); }, [st]);

  const on = Boolean(st?.editable) && !readOnly;
  const views = st?.views ?? [];
  const p = cleanPath(path, st);
  const view = views.find((v) => v.id === p[p.length - 1]) ?? null;
  const svg = view?.svg ?? st?.svg ?? '';
  const base = boxOfSvg(svg);
  const here = view?.id ?? st?.root ?? '';
  const live = st ? toChanges(st.changes).length : 0;
  const dirNow = view?.dir ?? st?.dir ?? 'LR';
  const rect = () => canvasRef.current?.getBoundingClientRect() ?? { left: 0, top: 0, width: 0, height: 0 };
  const cur = () => vb ?? fitView(base, rect());
  const at = (cx: number, cy: number) => { const r = rect(), c = cur(); return { x: Math.round(c.x + (cx - r.left) / c.s), y: Math.round(c.y + (cy - r.top) / c.s) }; };

  // 每次畫完：套上 viewBox、泳道標題的位移、選取的節點。React 只在 svg 字串變了才換掉內容。
  useLayoutEffect(() => {
    const el = canvasRef.current?.querySelector('svg');
    if (!el) return;
    const r = rect();
    if (vb === undefined && r.width > 0 && r.height > 0) setVb(startView(base, r));
    const v = vb ?? null;
    el.setAttribute('viewBox', (v ? [v.x, v.y, v.w, v.h] : base).join(' '));
    if (v) el.setAttribute('preserveAspectRatio', 'xMinYMin meet'); else el.removeAttribute('preserveAspectRatio');
    el.querySelectorAll('[data-lane-head]').forEach((h) => {
      const s = h.getAttribute('data-stick') ?? '', d = headShift(s, Number(h.getAttribute('data-at')), Number(h.getAttribute('data-max')), v);
      if (d) h.setAttribute('transform', s === 'x' ? `translate(${d} 0)` : `translate(0 ${d})`); else h.removeAttribute('transform');
    });
    el.querySelectorAll('[data-id]').forEach((x) => { const id = x.getAttribute('data-id'); x.toggleAttribute('data-bd-on', Boolean(id) && (id === sel || id === from)); });
  });
  useEffect(() => {
    if (!menu) return;
    const off = (e: Event) => { if (!moreRef.current?.contains(e.target as Node)) setMenu(null); };
    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [menu]);
  // React 的 onWheel 是 passive，攔不住 Ctrl+滾輪（觸控板捏合也是這個）的頁面縮放，所以自己掛。
  const wheel = useRef<(e: WheelEvent) => void>(() => {});
  wheel.current = (e) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const r = rect(), c = cur();
    setVb(zoomAt(c, c.s * Math.exp(-e.deltaY * 0.002), e.clientX - r.left, e.clientY - r.top));
  };
  useEffect(() => {
    const v = viewRef.current, h = (e: WheelEvent) => wheel.current(e);
    v?.addEventListener('wheel', h, { passive: false });
    return () => v?.removeEventListener('wheel', h);
  }, []);

  const send = async (fields: Record<string, string>) => {
    const r = await postBoard(src, fields, await stationNonce());
    if (r.ok) { setSt((prev) => merge(prev, r.data)); setErr(null); } else setErr(r.status === 0 ? '連不到 station，改動沒有寫進去' : '沒有寫進去：' + r.why);
    return r.ok;
  };
  const edit = (e: Edit, was?: string) => send({ op: 'edit', batch: JSON.stringify(opFor(e)), text: textFor(e, was) });
  const go = (next: string[]) => { setPath(next); setVb(undefined); setSel(null); setFrom(null); setEd(null); viewRef.current?.focus(); };
  const open = (to: string) => go([...p, to]);
  const pick = (t: Tool) => { setTool(t); setFrom(null); setMenu(null); setEd(t === 'mark' && sel ? { kind: 'mark', id: sel, value: '', old: '', rest: [], edge: false } : null); };
  const undo = () => { const i = st ? lastLive(st.changes) : -1; if (on && i >= 0) void send({ op: 'drop', at: String(i) }); };
  const del = () => { if (on && sel) { const id = sel; setSel(null); setMenu(null); void edit({ t: 'delete', id }); } };
  const setDir = (d: string) => { setMenu(null); if (on && here && d !== dirNow) void edit({ t: 'dir', id: here, dir: d }); };
  const zoom = (z: 'in' | 'out' | 'one' | 'fit') => {
    const r = rect(), c = cur();
    if (z === 'fit') setVb(null);
    else if (z === 'one') setVb(zoomAt(c, 1, r.width / 2, r.height / 2));
    else setVb(stepZoom(c, z === 'in' ? 1 : -1, r.width, r.height));
  };
  // 寫不進去時編輯框留著，打的字還在。
  const save = async () => {
    if (!ed) return;
    const v = ed.value.trim();
    if (!v || (ed.kind === 'rename' && v === ed.old)) return setEd(null);
    const ok = ed.kind === 'mark'
      ? await send({ op: 'mark', target: ed.id, note: v })
      : await edit({ t: 'rename', id: ed.id, label: [v, ...ed.rest].join('\n'), edge: ed.edge }, [ed.old, ...ed.rest].join('\n'));
    if (ok) setEd(null);
  };

  const onClick = (e: MouseEvent) => {
    if (swallow.current) { swallow.current = false; return; }
    const t = e.target as Element, to = t.closest('[data-badge]')?.getAttribute('data-view');
    if (to) return open(to); // › 在每個工具、唯讀時都能進細節圖
    if (!on || !st) return;
    const g = t.closest('[data-type="node"]'), id = g?.getAttribute('data-id') ?? null;
    if (tool === 'add-node') { if (!g) void edit({ t: 'add-node', id: newId('n', st), view: here, cat, ...at(e.clientX, e.clientY) }); return; }
    if (!id) { if (tool === 'select') setSel(null); return; }
    if (tool === 'add-edge') {
      if (!from) { setSel(id); setFrom(id); } else if (id !== from) { setFrom(null); void edit({ t: 'add-edge', id: newId('e', st), view: here, from, to: id, loop }); }
      return;
    }
    setSel(id);
    if (tool === 'mark') setEd({ kind: 'mark', id, value: '', old: '', rest: [], edge: false });
  };
  const onDouble = (e: MouseEvent) => {
    if (!on) return;
    const t = e.target as Element, g = t.closest('[data-type="node"]');
    if (g) { const ls = labels(g); return setEd({ kind: 'rename', id: g.getAttribute('data-id') ?? '', value: ls[0] ?? '', old: ls[0] ?? '', rest: ls.slice(1), edge: false }); }
    // 連線的字畫在自己的 data-label-for 群組裡，不在線上。
    const lab = t.closest('[data-label-for]'), id = lab?.getAttribute('data-label-for') ?? t.closest('[data-type="edge"]')?.getAttribute('data-id');
    if (!id) return;
    const pill = lab ?? Array.from(canvasRef.current?.querySelectorAll('[data-label-for]') ?? []).find((x) => x.getAttribute('data-label-for') === id);
    const ls = pill ? labels(pill) : [];
    setEd({ kind: 'rename', id, value: ls[0] ?? '', old: ls[0] ?? '', rest: ls.slice(1), edge: true });
  };
  // 空白處拖曳平移（每個工具都行），選取工具下拖節點移動。
  const onDown = (e: PointerEvent<HTMLDivElement>) => {
    swallow.current = false;
    const t = e.target as Element, g = t.closest('[data-type="node"]'), c = cur();
    if (e.button || ed || gest.current || t.closest('[data-badge]')) return; // 第二根手指不另起手勢
    const box = g && on && tool === 'select' ? boxOf(g) : null;
    if (g && box) gest.current = { kind: 'drag', x0: e.clientX, y0: e.clientY, vb: c, dx: 0, dy: 0, moved: false, g, box, was: g.getAttribute('transform') };
    else if (!g) gest.current = { kind: 'pan', x0: e.clientX, y0: e.clientY, vb: c, dx: 0, dy: 0, moved: false };
  };
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const k = gest.current;
    if (!k) return;
    const dx = e.clientX - k.x0, dy = e.clientY - k.y0;
    if (!k.moved && Math.abs(dx) < 3 && Math.abs(dy) < 3) return;
    if (!k.moved) e.currentTarget.setPointerCapture(e.pointerId);
    Object.assign(k, { moved: true, dx, dy });
    if (k.kind === 'pan') setVb(panBy(k.vb, dx, dy));
    else k.g?.setAttribute('transform', `translate(${dx / k.vb.s} ${dy / k.vb.s})` + (k.was ? ' ' + k.was : ''));
  };
  const undrag = (k: Gesture) => { if (k.was) k.g?.setAttribute('transform', k.was); else k.g?.removeAttribute('transform'); };
  const onUp = () => {
    const k = gest.current;
    gest.current = null;
    if (!k || !k.moved) return;
    swallow.current = true;
    if (k.kind !== 'drag' || !k.g || !k.box) return;
    const f = frameOf(k.g.closest('svg') ?? k.g, k.box);
    void edit({ t: 'move', id: k.g.getAttribute('data-id') ?? '', x: Math.round(k.box.x + k.dx / k.vb.s - f.x), y: Math.round(k.box.y + k.dy / k.vb.s - f.y), w: k.box.w, h: k.box.h })
      .then((ok) => { if (!ok) undrag(k); });
  };
  const onCancel = () => { if (gest.current?.kind === 'drag') undrag(gest.current); gest.current = null; };
  // 白板有焦點時：+ − 0 與方向鍵管視圖；V N E M 換工具；Delete、Ctrl+Z；Enter 開 ›，Esc 回上一層。
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const t = e.target as Element, low = e.key.toLowerCase(), d = 40;
    if (e.key === 'Enter') {
      const mine = sel ? Array.from(e.currentTarget.querySelectorAll('[data-badge]')).find((x) => x.getAttribute('data-badge') === sel) : null;
      const to = t.closest('[data-badge]')?.getAttribute('data-view') ?? (t === e.currentTarget ? mine?.getAttribute('data-view') : null);
      if (to) { e.preventDefault(); open(to); }
      return;
    }
    if (t !== e.currentTarget) return;
    if (e.key === 'Escape' && p.length > 1) go(p.slice(0, -1));
    else if (e.key === '+' || e.key === '=') zoom('in');
    else if (e.key === '-') zoom('out');
    else if (e.key === '0') zoom('fit');
    else if (e.key.startsWith('Arrow')) setVb(panBy(cur(), e.key === 'ArrowLeft' ? d : e.key === 'ArrowRight' ? -d : 0, e.key === 'ArrowUp' ? d : e.key === 'ArrowDown' ? -d : 0));
    else if ((e.ctrlKey || e.metaKey) && low === 'z') undo();
    else if (e.key === 'Delete' || e.key === 'Backspace') del();
    else if (!e.ctrlKey && !e.metaKey && !e.altKey && KEY_TOOL[low] && on) pick(KEY_TOOL[low]);
    else return;
    e.preventDefault();
  };

  const tb = (t: Tool, Icon: LucideIcon) => (
    <Button type="button" variant="ghost" size="sm" className="bd-tool" data-action="board-tool" data-tool={t} aria-pressed={tool === t} title={NAME[t] + '（' + KEY[t] + '）'} disabled={!on} onClick={() => pick(t)}><Icon aria-hidden="true" />{NAME[t]}</Button>);
  const inMenu = tool === 'add-node' || tool === 'add-edge';
  const nameOf = (id: string) => (id === st?.root ? '總覽' : views.find((v) => v.id === id)?.title ?? id);
  const probs = st?.check?.problems ?? [];
  return (
    <section data-block="board-pane" className="bd" aria-labelledby="bd-h">
      <header className="bd-head">
        <h2 id="bd-h" className="bd-h2">白板</h2>
        <code className="bd-file">{fileOf(src)}</code>
        <span className="bd-edit" data-on={on ? '' : undefined} role="status">
          {on ? <Pencil aria-hidden="true" /> : <Lock aria-hidden="true" />}{on ? 'session 停在關卡，可以改圖' : '唯讀：session 不在關卡'}
        </span>
      </header>
      <div data-block="board-toolbar" role="toolbar" aria-label="白板編輯" className="bd-toolbar">
        {tb('select', MousePointer2)}
        {tb('mark', MessageSquareDot)}
        <Button type="button" variant="ghost" size="sm" className="bd-tool" data-action="board-undo" title="復原（Ctrl+Z）" aria-label={live ? `復原，還有 ${live} 個改動` : '復原'}
          disabled={!on || !live} onClick={undo}><Undo2 aria-hidden="true" />復原{live > 0 && <span className="bd-n">{live}</span>}</Button>
        <div className="bd-more" ref={moreRef} onKeyDown={(e) => { if (e.key === 'Escape' && menu) { e.stopPropagation(); setMenu(null); } }}>
          <Button type="button" variant="ghost" size="sm" className="bd-tool" data-action="board-more" aria-haspopup="menu" aria-expanded={menu !== null} aria-pressed={inMenu || undefined}
            onClick={() => setMenu(menu ? null : 'more')}><Ellipsis aria-hidden="true" />{inMenu ? '更多：' + NAME[tool] : '更多工具'}</Button>
          {menu && (
            <div role="menu" aria-label="更多白板工具" className="bd-menu">
              <Button type="button" role="menuitem" variant="ghost" size="sm" className="bd-mi" data-action="board-tool" data-tool="add-node" title="新增節點（N）" disabled={!on} onClick={() => pick('add-node')}><SquarePlus aria-hidden="true" />新增節點</Button>
              <Button type="button" role="menuitem" variant="ghost" size="sm" className="bd-mi" data-action="board-tool" data-tool="add-edge" title="新增連線（E）" disabled={!on} onClick={() => pick('add-edge')}><Spline aria-hidden="true" />新增連線</Button>
              <Button type="button" role="menuitem" variant="ghost" size="sm" className="bd-mi" data-action="board-delete" title="刪除（Delete）" disabled={!on || !sel} onClick={del}><Trash2 aria-hidden="true" />{sel ? <>刪除 <code>{sel}</code></> : '刪除選取的節點'}</Button>
              <Button type="button" role="menuitem" variant="ghost" size="sm" className="bd-mi" data-action="board-dir-menu" aria-haspopup="menu" aria-expanded={menu === 'dir'} disabled={!on}
                onClick={() => setMenu(menu === 'dir' ? 'more' : 'dir')}><Workflow aria-hidden="true" />排版方向：{DIR_NAME[dirNow]}<ChevronRight aria-hidden="true" /></Button>
              {menu === 'dir' && (
                <div role="menu" aria-label="排版方向" className="bd-menu bd-sub">{DIRS.map((d) => (
                  <Button key={d} type="button" role="menuitemradio" aria-checked={d === dirNow} variant="ghost" size="sm" className="bd-mi" data-action="board-dir" data-dir={d} disabled={!on}
                    onClick={() => setDir(d)}><Check className={d === dirNow ? '' : 'invisible'} aria-hidden="true" />{DIR_NAME[d]}</Button>))}</div>
              )}
            </div>
          )}
        </div>
      </div>
      <div className="bd-hint-row">
        {ed ? (
          <form data-block="board-editor" className="bd-editor" onSubmit={(e) => { e.preventDefault(); void save(); }}>
            <label htmlFor="bd-ed">{ed.kind === 'mark' ? `標記 ${ed.id} 給 AI` : ed.edge ? `連線 ${ed.id} 的文字` : `改名 ${ed.id}`}</label>
            <input id="bd-ed" autoFocus value={ed.value} placeholder={ed.kind === 'mark' ? '要 AI 看什麼' : '節點名稱'}
              onChange={(e) => { const value = e.target.value; setEd((x) => x && { ...x, value }); }}
              onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); setEd(null); viewRef.current?.focus(); } }} />
            <span className="bd-keys">Enter 存檔 · Esc 取消</span>
          </form>
        ) : (
          <p className="bd-hint" role="status">{on ? <><b>{NAME[tool]}</b>{HINT[tool]}</> : '關卡停下時才能改圖；現在可以平移、縮放、進細節圖'}</p>
        )}
        {on && tool === 'add-node' && st && st.categories.length > 0 && (<><label className="bd-keys" htmlFor="bd-cat">類別</label>
          <select id="bd-cat" className="bd-select" value={cat} onChange={(e) => setCat(e.target.value)}>{st.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></>)}
        {on && tool === 'add-edge' && <Button type="button" variant="ghost" size="sm" className="bd-tool" data-action="board-loop" aria-pressed={loop} title="新連線畫成虛線，接回前面的步驟" onClick={() => setLoop(!loop)}>回圈（虛線）</Button>}
      </div>
      {err && <p role="alert" className="bd-err">{err}</p>}
      {!st && !err && <p role="status" className="bd-hint">讀取白板中…</p>}
      <div className="bd-viewbar">
        <nav data-block="board-crumbs" aria-label="白板的視圖" className="bd-crumbs">
          <ol className="bd-crumb-list">
            {p.map((id, i) => (
              <li key={id}>{i > 0 && <ChevronRight className="bd-crumb-sep" aria-hidden="true" />}
                {i === p.length - 1 ? <span aria-current="page" className="bd-here">{nameOf(id)}</span>
                  : <button type="button" data-action="board-view" data-view={id} className="bd-crumb" onClick={() => go(p.slice(0, i + 1))}>{nameOf(id)}</button>}</li>
            ))}
          </ol>
          {view && (
            <span className="bd-counts" dir="auto">
              {view.id === st?.root && <span className="bd-vtitle" title={view.title}>{view.title}</span>}
              <span><b>{view.nodes}</b> 個節點</span>
              {view.lanes > 0 && <span><b>{view.lanes}</b> 條泳道</span>}
              {view.forks > 0 && <span><b>{view.forks}</b> 個分岔條</span>}
              {view.details > 0 && <span><b>{view.details}</b> 個細節圖</span>}
              <span>{p.length > 1 ? 'Esc 回上一層' : '選 › 按 Enter 打開'}</span>
            </span>
          )}
          {views.length > 1 && (
            <><label className="sr-only" htmlFor="bd-jump">跳到另一個視圖</label>
              <select id="bd-jump" className="bd-select" data-action="board-jump" value={here}
                onChange={(e) => go(e.target.value === st?.root ? [e.target.value] : [st?.root ?? '', e.target.value])}>
                {views.map((v) => <option key={v.id} value={v.id}>{nameOf(v.id) + ' · ' + v.nodes}</option>)}
              </select></>
          )}
        </nav>
        <div data-block="board-zoom" role="group" aria-label="縮放" className="bd-zoom">
          <Button type="button" variant="ghost" size="sm" data-action="board-zoom" data-z="out" aria-label="縮小（−）" title="縮小（−）" onClick={() => zoom('out')}><ZoomOut aria-hidden="true" /></Button>
          <Button type="button" variant="ghost" size="sm" className="bd-pct" data-action="board-zoom" data-z="one" title="回到 100%"
            aria-label={vb ? `目前 ${pctOf(vb)}，回到 100%` : '目前依寬度縮放，回到 100%'} onClick={() => zoom('one')}>{pctOf(vb)}</Button>
          <Button type="button" variant="ghost" size="sm" data-action="board-zoom" data-z="in" aria-label="放大（+）" title="放大（+）" onClick={() => zoom('in')}><ZoomIn aria-hidden="true" /></Button>
          <Button type="button" variant="ghost" size="sm" data-action="board-zoom" data-z="fit" title="符合畫面（0）" aria-pressed={!vb} onClick={() => zoom('fit')}><Scan aria-hidden="true" />符合畫面</Button>
        </div>
      </div>
      <div ref={viewRef} data-block="board" className="bd-view" tabIndex={0} data-tool={tool} aria-label="白板：方向鍵平移，+ 與 − 縮放，0 符合畫面"
        onClick={onClick} onDoubleClick={onDouble} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onCancel} onKeyDown={onKey}>
        <div ref={canvasRef} className="bd-canvas" dangerouslySetInnerHTML={{ __html: svg }} />
      </div>
      {st?.check && (
        <div data-block="board-check" className="bd-check" data-ok={probs.length ? undefined : ''} role="status">
          <p className="bd-check-h">{probs.length ? <TriangleAlert aria-hidden="true" /> : <CircleCheck aria-hidden="true" />}
            <span>檢查：<b>{probs.length}</b> 個問題{probs.length ? (st.check.ok ? '，都是警告，圖照樣畫得出來' : '，有錯誤，先照修法改 .board') : ''}</span></p>
          {probs.length > 0 && (
            <ul className="bd-probs">{probs.map((q, i) => (
              <li key={i}><span><code>{q.code}</code>{q.id && <b> {q.id}</b>}{q.line ? <span className="bd-muted"> 第 {q.line} 行</span> : null}</span>
                <span className="bd-prob-m" dir="auto">{q.message}{q.fix && <span className="bd-muted"> 修法：{q.fix}</span>}</span></li>
            ))}</ul>
          )}
        </div>
      )}
      {view?.legend && (
        <details data-block="board-legend" className="bd-legend">
          <summary className="bd-sum"><ChevronRight className="bd-sum-chev" aria-hidden="true" />圖例
            <span className="bd-muted">這個視圖用到 <b>{view.legend.rows.filter((r) => r.n).length}</b> 種類別</span></summary>
          <ul className="bd-lg">
            {view.legend.rows.map((r) => (
              <li key={r.id} className={r.n ? '' : 'bd-lg-zero'}>
                <svg viewBox="0 0 24 24" className="bd-lg-chip" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="5" fill={r.tint} stroke={r.color} />
                  <g transform="translate(5 5) scale(0.58)" fill="none" stroke={r.color} strokeWidth="2" dangerouslySetInnerHTML={{ __html: r.glyph ?? '' }} /></svg>
                <span className="bd-lg-name">{r.name} <code>fk:{r.id}</code></span><span className="bd-lg-n">{r.n}</span><span className="bd-lg-d">{r.def}</span>
              </li>
            ))}
            {MARKS.map(([n, d, shape]) => (
              <li key={n}><svg viewBox="0 0 32 24" className="bd-lg-chip" aria-hidden="true" dangerouslySetInnerHTML={{ __html: shape }} />
                <span className="bd-lg-name">{n}</span><span className="bd-lg-n" /><span className="bd-lg-d">{d}</span></li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
```

5. In `station-ui/src/components/Board.css`, write:

```css
/* station-ui/src/components/Board.css — 白板窗格（mockup-F11 的 gp-board 樣式，改用 bd- 前綴，免得跟 GatePage.css 撞名）。 */
.bd { --bd-paper: oklch(0.985 0 0); --bd-sheet: var(--bd-paper); --bd-warn: oklch(0.58 0.12 75); display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; }
.dark .bd { --bd-warn: oklch(0.8 0.1 80); --bd-sheet: oklch(0.905 0 0); }
.bd-head, .bd-viewbar, .bd-crumbs { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 16px; min-inline-size: 0; }
.bd-h2 { margin: 0; font-size: 16px; font-weight: 600; }
.bd-file, .bd-muted, .bd-keys, .bd-counts, .bd-crumb-sep, .bd-lg-d, .bd-lg-chip { color: var(--muted-foreground); }
.bd-file, .bd-keys, .bd-counts, .bd-edit, .bd-lg-d { font-size: 12px; }
.bd-file { min-inline-size: 0; overflow-wrap: anywhere; }
.bd-edit { display: inline-flex; align-items: center; gap: 4px; margin-inline-start: auto; color: var(--muted-foreground); white-space: nowrap; }
.bd-edit[data-on] { color: var(--foreground); font-weight: 500; }
.bd-edit svg { inline-size: 14px; block-size: 14px; }
.bd-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; padding-block: 4px; border-block: 1px solid var(--border); }
.bd-tool, .bd-mi { font-weight: 400; }
.bd-tool[aria-pressed="true"] { background: var(--muted); color: var(--foreground); font-weight: 600; box-shadow: inset 0 0 0 1px var(--foreground); }
.bd-n { border-radius: 999px; background: var(--primary); color: var(--primary-foreground); padding-inline: 4px; min-inline-size: 20px; font-size: 12px; line-height: 20px; text-align: center; }
.bd-more { position: relative; }
.bd-menu { position: absolute; inset-block-start: calc(100% + 4px); inset-inline-start: 0; z-index: 20; display: flex; flex-direction: column; min-inline-size: 14rem; padding: 4px; border: 1px solid var(--border); border-radius: 8px; background: var(--popover); color: var(--popover-foreground); box-shadow: 0 8px 24px oklch(0 0 0 / 0.18); }
.bd-sub { inset-block-start: 0; inset-inline-start: calc(100% + 4px); }
.bd-mi { justify-content: flex-start; }
.bd-mi > svg:last-child:not(:first-child) { margin-inline-start: auto; }
.bd-select, .bd-editor input { block-size: 32px; max-inline-size: 14rem; padding-inline: 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--background); color: var(--foreground); font: inherit; font-size: 13px; }
.bd-editor input { inline-size: min(20rem, 100%); max-inline-size: none; }
.bd-hint-row, .bd-editor { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-block-size: 32px; font-size: 13px; }
.bd-hint { margin: 0; display: flex; flex-wrap: wrap; gap: 4px 8px; font-size: 13px; line-height: 1.6; color: var(--muted-foreground); }
.bd-hint b, .bd-counts b, .bd-check b, .bd-sum b { color: var(--foreground); font-weight: 600; font-variant-numeric: tabular-nums; }
.bd-err { margin: 0; font-size: 13px; color: var(--destructive); }
.bd-crumbs { flex: 1; font-size: 13px; }
.bd-crumb-list, .bd-crumb-list li { display: flex; align-items: center; gap: 4px; margin: 0; padding: 0; list-style: none; }
.bd-crumb-sep { inline-size: 12px; block-size: 12px; }
.bd-crumb { min-block-size: 24px; padding: 0; border: 0; background: transparent; color: var(--primary); font: inherit; text-decoration: underline; text-underline-offset: 4px; cursor: pointer; }
.bd-here { font-weight: 600; }
.bd-counts { display: flex; flex-wrap: wrap; gap: 4px 16px; min-inline-size: 0; }
.bd-vtitle { max-inline-size: 32ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.bd-zoom { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
.bd-pct { min-inline-size: 56px; font-variant-numeric: tabular-nums; }
/* 畫布：Chartroom 的顏色寫在節點上，兩種主題都畫在淺色紙上；深色下內縮 16px，框底約 #e1e1e1 */
.bd-view { position: relative; block-size: clamp(360px, 62vh, 600px); border: 1px solid var(--border); border-radius: 10px; overflow: hidden; background: var(--bd-paper); outline: none; touch-action: none; }
.dark .bd-view { background: var(--muted); }
.bd-view:focus-visible { box-shadow: 0 0 0 2px var(--background), 0 0 0 4px var(--ring); }
.bd-canvas { position: absolute; inset: 0; background: var(--bd-sheet); cursor: grab; }
.dark .bd-canvas { inset: 16px; box-shadow: 0 0 0 1px var(--border); }
.bd-canvas > svg { display: block; inline-size: 100%; block-size: 100%; }
.dark .bd-canvas > svg { filter: brightness(0.9); }
.bd-view[data-tool="select"] [data-type="node"] { cursor: move; } .bd-view[data-tool="add-node"] .bd-canvas { cursor: crosshair; }
.bd-view[data-tool="add-edge"] [data-type="node"], .bd-view[data-tool="mark"] [data-type="node"], .bd-canvas [data-badge] { cursor: pointer; }
.bd-canvas [data-type="node"]:hover .cr-shape { stroke-width: 2; }
.bd-canvas [data-bd-on] .cr-shape { stroke: oklch(0.25 0 0); stroke-width: 2.5; }
.bd-check { display: flex; flex-direction: column; gap: 8px; font-size: 13px; line-height: 1.6; }
.bd-check[data-ok] { color: var(--muted-foreground); }
.bd-check[data-ok] svg { color: var(--sd-ok, oklch(0.6 0.12 155)); }
.bd-check-h { margin: 0; display: flex; align-items: center; gap: 8px; } .bd-check-h svg { color: var(--bd-warn); flex-shrink: 0; }
.bd-probs { margin: 0; padding: 0; list-style: none; border-block-start: 1px solid var(--border); }
.bd-probs li { display: grid; grid-template-columns: minmax(12rem, auto) minmax(0, 1fr); gap: 4px 16px; padding-block: 8px; border-block-end: 1px solid var(--border); }
.bd-prob-m { min-inline-size: 0; overflow-wrap: anywhere; max-inline-size: 72ch; }
.bd-sum { display: flex; align-items: center; gap: 8px; min-block-size: 32px; font-size: 13px; font-weight: 500; cursor: pointer; list-style: none; }
.bd-sum::-webkit-details-marker { display: none; } .bd-sum-chev { transition: transform 150ms ease-out; flex-shrink: 0; }
details[open] > .bd-sum .bd-sum-chev { transform: rotate(90deg); }
.bd-lg { margin: 8px 0 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(auto-fill, minmax(min(18rem, 100%), 1fr)); gap: 8px 24px; }
.bd-lg li { display: grid; grid-template-columns: 24px minmax(0, 1fr) auto; grid-template-areas: "c n k" "c d d"; column-gap: 8px; font-size: 13px; line-height: 1.7; }
.bd-lg-chip { grid-area: c; inline-size: 24px; block-size: 24px; } .bd-lg-name { grid-area: n; min-inline-size: 0; } .bd-lg-n { grid-area: k; font-weight: 600; } .bd-lg-d { grid-area: d; }
.bd-lg-zero .bd-lg-name, .bd-lg-zero .bd-lg-n { color: var(--muted-foreground); font-weight: 400; }
@media (prefers-reduced-motion: reduce) { .bd-sum-chev { transition: none; } }
```

6. Run it and watch it pass:

```
cd station-ui && npx vitest run src/components/Board.test.tsx
```

Expected: the 9 lib tests and the 7 Board tests pass. Then `npm run check` and `npm test` in `station-ui/`, both green. Do not run `npm run build`: `assets/station-v2/` is rebuilt only by group W.

7. Commit: `git add station-ui/src/components/Board.tsx station-ui/src/components/Board.css station-ui/src/components/Board.test.tsx`，訊息 `feat: station-ui Board pane for the gate page (L2 task 2)`。

## Coverage

| promise | task |
|---|---|
| F11 guest 改 board 再回答，largest block「board 圖」，done when「圖更新且答案送出」— 圖更新這一半：改動寫進 .board 後圖重畫、改動列多一列並經 `onChange` 交出去 | Task 2 |
| F11 done when 的「答案送出」那一半 | struck — 答案的送出鈕在 `GatePage`（L1 組），本組只交 `onChange` 的改動列 |
| 每頁 vitest 斷言 flow 表的 `data-action`（answer、compare、clear、open-todo、open-doc、reply、pair、open-gate）存在且按下後狀態變成 done when 那一格 | Task 2 — board 的 `data-action`（board-tool、board-undo、board-more、board-dir、board-zoom、board-view、board-jump、board-loop、board-delete）由 `Board.test.tsx` 按下並斷言圖與改動列更新；`answer` 在 L1 |
| mockup-review F11：深色下 board 畫布整塊 #fff；符合畫面與復原只有圖示；9 個次要動作全攤開；board 節點點擊區太小 | Task 2 — 深色 16px 內縮框（`Board.css`）、「符合畫面」「復原」帶文字、工具列 3 個加「更多工具」選單 4 項與子選單 4 項；縮小下限 67%（Task 1 `MIN`）。› 的 40 單位點擊圓在 `lib/board-look.js`，不在本組 |
