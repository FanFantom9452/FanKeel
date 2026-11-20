---
status: current
task: task-20261119T031644
---

# station 版面重新設計 F1 work-shell Implementation Plan

**Goal:** 做出「工作」頁的外殼——左欄 Sessions／TODO、中央任務卡與分頁列、右側改的檔抽屜與 diff 分頁、面板選單——面板位置寫回 F0 加的 profile 機器層 `ui.panels`。
**Architecture:** 中央分頁照註冊先後排，F1 自己的 `diff` 永遠排第一。`ui.*` 三個鍵與機器層限定是 F0（`2026-11-19-station-redesign-f0-profile-ui.md`），本組只讀 `lib/profile.js`。前端 `lib/layout.ts` 是一個模組層 store：位置自動寫回 `POST /profile`（400 ms 合併一次），localStorage 留鏡像讓第一屏不跳，寬度只存 localStorage；`PanelMenu`、`machineUi`（讀機器層 `ui.*`）與 `saveUi`（G、J1 寫 `ui.files.mode`／`ui.landing`）也在這裡。`lib/worktabs.ts` 是中央分頁的註冊表，F2 往裡註冊 gate／派工／經過／對話，F1 自己註冊 diff；`Work.tsx` 以 `registerPage('work', …)` 掛上 D 的外框。
**Tech Stack:** Node ≥ 22.13（`node:test`）；station-ui：React 19.3.1、TypeScript 7.0.2（strict）、vitest 5.1.0、@testing-library/react 16.3.3、jsdom 31.0.0、lucide-react 1.72.0、sonner 2.0.8；不加任何套件。
**Spec:** [2026-11-19-station-redesign-design.md](2026-11-19-station-redesign-design.md)
**Planned at:** cd81a774d

核准的畫面：`.fankeel/build/2026-11-19-station-concepts/synthesis.html` 的工作框（①任務卡＋抽屜、③抽屜移到下方、④打開 pane.ts 的 diff、⑦ Gate 分頁時抽屜收起），`.fankeel/build/2026-11-19-station-desktop/mockup-F6.html`（工作 › 改的檔，`d-changes`／`d-diff`）。判決：`docs/90-agent/judgements/2026-11-19-station-profile-prefs.md`（位置自動記住、寬度只記 localStorage、選單＋拖分隔線）。

## Global Constraints

- 依賴 F0：`ui.panels`（`{ [panelId]: 'left'|'right'|'bottom'|'hidden' }`，寫入收 `"<id>:<side>,…"`，空字串清除）、`ui.files.mode`（`changes|flat|path|tree`，內建 `changes`）、`ui.landing`（`PageKey`，內建 `now`）都只在機器層（index `## 共用介面` 的 `ui.*` profile 鍵列）；`lib/profile.js` 本組只讀，不改。
- `POST /profile` 收表單欄位 `nonce`、`scope=machine`、`key`、`value`；空字串是清除該鍵；每一對先過 `profile.parseValue` 才寫（`scripts/station.js:1444-1477`）。前端送表單用 `postForm`（`station-ui/src/lib/fetch.ts:54`，回 `Got<string>`，不丟例外）。
- station-ui 是 TypeScript strict、2 格縮排、`@/` 對到 `src/`（`tsconfig.json` `paths`）；每個檔第一行是 `// station-ui/src/<路徑> — <繁中說明>`。
- 不加套件：`station-ui/package.json` 的 devDependencies 照舊；spec §8 預算是其他頁 app.js 不比 801,766 bytes 大超過 5%。圖示只用 lucide-react 已有的（`Ellipsis`、`Check`、`FileDiff`、`FolderOpen`、`PanelRight`、`ChevronUp`、`ChevronDown`、`Copy`、`X`、`ListTodo` 都在 1.72.0）。
- 位置寫 `ui.panels`（機器層）；寬度只寫 localStorage `fk.panel.<id>.w`（index `## 共用介面` 的 `usePanel` 列）。
- 每個 `.css` 的 class 都要有 `src` 裡的檔點名（`scripts/css-dead.js` 的 `scan()`，`station-ui/src/components/ui/css-dead.test.ts` 同一套）。
- 實作者只跑自己的測試：在 `station-ui/` 下 `npx vitest run <檔>`。commit 訊息要符合 `commit.format` `^(chore|docs|feat|fix|merge|test)(\([^)]+\))?:`（`.fankeel/profile.json`）。
- 路由形狀照 index：`parseRoute(hash) → { page, id?, tab?, query }`、`hrefOf(page, id?, tab?)`；頁以 `registerPage(key, render)`（`station-ui/src/lib/pages.ts`，D）註冊，D 的 `App.tsx` 以 eager glob 載入 `./components/Work.tsx`。

## Risks

- F0 還沒落地時 `POST /profile` 會以 unknown key 拒收 `ui.panels`，位置一動就退回並跳 toast — Task 1 — build order 是 F1 在 F0 之後；實作前在 repo 根跑 `node -e "require('./lib/profile.js').KEYS['ui.panels'] || process.exit(1)"` 確認 F0 已在，不在就停下回報。
- C 的 `station-ui/src/lib/files.ts` 只在 index 寫了函式名與 JSON 形狀，沒寫回傳包不包 `Got<T>` — Task 2 — 先讀 `files.ts` 的 `fetchTree`／`fetchDiff` 簽名；本計畫假設 `fetchTree(q: { project, mode, scope?, path? }): Promise<Got<{ entries }>>`、`fetchDiff(q: { project, path, scope? }): Promise<Got<{ path, hunks }>>`，不同就只改 `useChanged` 與 `DiffPane` 兩處的取值。
- D 的 `Route` 是否真的帶 `id`／`tab`、`hrefOf('work', id, tab)` 是否產生 `#/work/<id>/<tab>` — Task 2 — 先讀 `station-ui/src/lib/route.ts` 與 `pages.ts`；本計畫的 query（`path`、`left`、`todo`）都接在 `hrefOf` 結果後面以 `?` 起頭，`parseRoute` 照現況把 `?` 之後讀成 `query`。
- F2 的分頁還沒寫：F2 在 `Session.tsx`（它再 import `GatePage.tsx`）模組頂層註冊 gate／派工／經過／對話（F2 的 notes 檔 `2026-11-19-station-redesign-f2-work-tabs-notes.md`），所以 `Work.tsx` 以 `import '@/components/Session';` 副作用載入它；F2 落地前那個檔還沒有 `registerWorkTab`，就只有任務卡與 diff — Task 2 — 測試自己註冊一個假分頁，不依賴 F2。
- 「在 Desktop 開對話」今天沒有任何深連結或路由（`station-ui/src`、`scripts/station.js`、`lib/station.js` grep 不到）— Task 2 — 先做成複製 `claude --resume <id>`，記在 notes 檔請 plan session 決定。

## Task 1: 面板 store、`usePanel`、`PanelMenu` 與分頁註冊表

**Files:**
- Modify: `station-ui/src/lib/layout.ts` — 新檔：位置 store（`ui.panels` 鏡像、合併寫回、失敗退回）、`usePanel`、`useLayoutSync`、`PanelMenu`、`machineUi`、`saveUi`。
- Modify: `station-ui/src/lib/worktabs.ts` — 新檔：`WorkTab` 型別、`registerWorkTab`、`workTabs`、`workTab`。
- Read: `station-ui/src/lib/fetch.ts` — `postForm`、`Got`。
- Read: `station-ui/src/lib/route.ts` — `StationData`、`PageProps`（D 改寫後的形狀）。
- Read: `station-ui/src/lib/model.js` — `Session` 型別。
- Test: `station-ui/src/lib/layout.test.ts`

**Interfaces:**
- Consumes: `PageProps`、`StationData`（D，`station-ui/src/lib/route.ts`）；`postForm(url, fields, fetchImpl?) → Promise<Got<string>>`（`station-ui/src/lib/fetch.ts`）。
- Produces: `usePanel(id: string, fallback: 'left'|'right'|'bottom') → { side: Place, setSide(side: Place): void, width: number | null, setWidth(px: number): void }`；`type Place = 'left'|'right'|'bottom'|'hidden'`；`PanelMenu(p: { id: string, label?: string })`；`useLayoutSync(data: StationData | null): void`；`machineUi(data: StationData | null) → { panels: Panels, filesMode: FilesMode, landing: Landing }`（不認得的值退回內建 `changes`／`now`）；`saveUi(key: 'ui.files.mode'|'ui.landing', value: string, nonce: string) → Promise<Got<string>>`（G 與 J1 寫這兩個鍵用；空字串清除；不丟例外）；`resetLayoutForTest(fake?: typeof postForm): void`。`type WorkTab = { key: 'diff'|'gate'|'dispatch'|'trail'|'chat', icon: LucideIcon, label: string, render(s: Session, p: PageProps): ReactNode }`；`registerWorkTab(t: WorkTab): void`；`workTabs(): WorkTab[]`（`diff` 先，其餘照第一次註冊的先後；同 key 再註冊只換內容不換位置）；`workTab(key: string): WorkTab | null`。

**Flows:** none

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test.

   在 `station-ui/src/lib/layout.test.ts`：

   ```ts
   // station-ui/src/lib/layout.test.ts — 面板位置 store、PanelMenu 與 worktabs 註冊表。
   import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
   import { createElement } from 'react';
   import { FileDiff } from 'lucide-react';
   import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
   import { toast } from 'sonner';
   import { PanelMenu, machineUi, resetLayoutForTest, saveUi, useLayoutSync, usePanel } from './layout';
   import { registerWorkTab, workTab, workTabs } from './worktabs';
   import type { StationData } from './route';

   vi.mock('sonner', () => ({ toast: { error: vi.fn() } }));
   const ok = () => Promise.resolve({ ok: true as const, data: '' });
   const data = (panels: unknown, nonce = 'n1'): StationData => ({ sessions: [], nonce, profiles: { machine: { values: { 'ui.panels': panels, 'ui.files.mode': 'tree' } } } });

   let post: ReturnType<typeof vi.fn>;
   beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); post = vi.fn(ok); resetLayoutForTest(post); });
   afterEach(() => { vi.useRealTimers(); vi.mocked(toast.error).mockClear(); });
   const settle = () => act(async () => { await vi.advanceTimersByTimeAsync(400); });

   describe('usePanel', () => {
     it('starts on the fallback, moves at once, and saves one merged POST after 400 ms', async () => {
       renderHook(() => useLayoutSync(data(undefined)));
       const { result } = renderHook(() => usePanel('changes', 'right'));
       expect(result.current.side).toBe('right');
       act(() => result.current.setSide('left'));
       act(() => result.current.setSide('bottom'));
       expect(result.current.side).toBe('bottom');
       expect(JSON.parse(localStorage.getItem('fk.panels')!)).toEqual({ changes: 'bottom' });
       expect(post).not.toHaveBeenCalled();
       await settle();
       expect(post).toHaveBeenCalledTimes(1);
       expect(post).toHaveBeenCalledWith('/profile', { nonce: 'n1', scope: 'machine', key: 'ui.panels', value: 'changes:bottom' });
     });
     it('drops the key when a panel goes back to its fallback', async () => {
       const { result } = renderHook(() => usePanel('changes', 'right'));
       act(() => result.current.setSide('hidden'));
       await settle();
       act(() => result.current.setSide('right'));
       await settle();
       expect(post).toHaveBeenLastCalledWith('/profile', expect.objectContaining({ value: '' }));
     });
     it('reverts to the last saved place and says so when the save fails', async () => {
       resetLayoutForTest(vi.fn(() => Promise.resolve({ ok: false as const, status: 409, why: 'does not parse' })));
       const { result } = renderHook(() => usePanel('changes', 'right'));
       act(() => result.current.setSide('left'));
       await settle();
       expect(result.current.side).toBe('right');
       expect(toast.error).toHaveBeenCalledWith('面板位置沒有存起來，已退回', { description: 'does not parse' });
     });
     it('takes ui.panels from the first poll only, so an open page is not rearranged by another window', () => {
       const sync = renderHook(({ d }) => useLayoutSync(d), { initialProps: { d: data({ sessions: 'right' }) } });
       const { result } = renderHook(() => usePanel('sessions', 'left'));
       expect(result.current.side).toBe('right');
       sync.rerender({ d: data({ sessions: 'bottom' }) });
       expect(result.current.side).toBe('right');
     });
     it('keeps the width in localStorage only, clamped to 160–720', () => {
       const { result } = renderHook(() => usePanel('changes', 'right'));
       act(() => result.current.setWidth(1000));
       expect(result.current.width).toBe(720);
       expect(localStorage.getItem('fk.panel.changes.w')).toBe('720');
       expect(post).not.toHaveBeenCalled();
     });
   });

   describe('machineUi and saveUi', () => {
     it('reads the machine ui.* values, falling back to the builtins', () => {
       expect(machineUi(data({ changes: 'left', x: 'top' }))).toEqual({ panels: { changes: 'left' }, filesMode: 'tree', landing: 'now' });
       expect(machineUi(null)).toEqual({ panels: {}, filesMode: 'changes', landing: 'now' });
     });
     it('posts one machine key with the nonce it is given', async () => {
       expect(await saveUi('ui.landing', 'work', 'n9')).toEqual({ ok: true, data: '' });
       expect(post).toHaveBeenCalledWith('/profile', { nonce: 'n9', scope: 'machine', key: 'ui.landing', value: 'work' });
     });
   });

   describe('PanelMenu', () => {
     it('offers the four places and reset, ticks the current one, and closes after a pick', () => {
       renderHook(() => usePanel('changes', 'right'));
       render(createElement(PanelMenu, { id: 'changes', label: '改的檔' }));
       fireEvent.click(screen.getByRole('button', { name: '改的檔 面板選單' }));
       const items = screen.getAllByRole('menuitemradio');
       expect(items.map((i) => i.textContent)).toEqual(['移到左側', '移到右側', '移到下方', '隱藏']);
       expect(items[1].getAttribute('aria-checked')).toBe('true');
       expect((screen.getByRole('menuitem', { name: '放回預設位置' }) as HTMLButtonElement).disabled).toBe(true);
       expect(screen.getByText('位置會自動記住')).toBeTruthy();
       fireEvent.click(items[2]);
       expect(screen.queryByRole('menu')).toBeNull();
       fireEvent.click(screen.getByRole('button', { name: '改的檔 面板選單' }));
       expect(screen.getAllByRole('menuitemradio')[2].getAttribute('aria-checked')).toBe('true');
       fireEvent.click(screen.getByRole('menuitem', { name: '放回預設位置' }));
       fireEvent.click(screen.getByRole('button', { name: '改的檔 面板選單' }));
       expect(screen.getAllByRole('menuitemradio')[1].getAttribute('aria-checked')).toBe('true');
     });
   });

   describe('worktabs', () => {
     it('puts diff first, then the rest in registration order; re-registering a key keeps its place', () => {
       const r = () => null;
       registerWorkTab({ key: 'gate', icon: FileDiff, label: 'x', render: r });
       registerWorkTab({ key: 'chat', icon: FileDiff, label: '對話', render: r });
       registerWorkTab({ key: 'gate', icon: FileDiff, label: 'Gate', render: r });
       registerWorkTab({ key: 'diff', icon: FileDiff, label: 'diff', render: r });
       expect(workTabs().map((t) => t.label)).toEqual(['diff', 'Gate', '對話']);
       expect(workTab('chat')?.label).toBe('對話');
       expect(workTab('nope')).toBeNull();
     });
   });
   ```

2. Run it and watch it fail: 在 `station-ui/` 下 `npx vitest run src/lib/layout.test.ts` — 找不到 layout 模組。

3. Write the minimal implementation.

   在 `station-ui/src/lib/worktabs.ts`：

   ```ts
   // station-ui/src/lib/worktabs.ts — 工作頁中央分頁的註冊表（spec §3）。F2 在 Session.tsx 頂層註冊 gate、派工、經過、對話；
   // diff 由 Work.tsx 註冊。排序：diff 先，其餘照第一次註冊的先後；同一個 key 再註冊只換內容（Map.set 不動位置）。
   import type { ReactNode } from 'react';
   import type { LucideIcon } from 'lucide-react';
   import type { Session } from '@/lib/model.js';
   import type { PageProps } from '@/lib/route';

   export type WorkTabKey = 'diff' | 'gate' | 'dispatch' | 'trail' | 'chat';
   export type WorkTab = { key: WorkTabKey; icon: LucideIcon; label: string; render(s: Session, p: PageProps): ReactNode };

   const tabs = new Map<WorkTabKey, WorkTab>();

   export function registerWorkTab(t: WorkTab): void {
     tabs.set(t.key, t);
   }
   export function workTabs(): WorkTab[] {
     const all = [...tabs.values()];
     return [...all.filter((t) => t.key === 'diff'), ...all.filter((t) => t.key !== 'diff')];
   }
   export const workTab = (key: string): WorkTab | null => tabs.get(key as WorkTabKey) ?? null;
   ```

   在 `station-ui/src/lib/layout.ts`：

   ```ts
   // station-ui/src/lib/layout.ts — 面板放哪一邊與多寬（spec §3「面板選單」、判決 2026-11-19-station-profile-prefs.md §4）。
   // 位置寫 profile 機器層 ui.panels（POST /profile，連續改動 400 ms 合併成一次；失敗退回上次存好的）；localStorage fk.panels
   // 留鏡像讓第一屏不跳。寬度只存 localStorage fk.panel.<id>.w。輪詢來的 ui.panels 只在第一次收到時採用：開著的頁不被別的視窗拉著重排。
   // PanelMenu 用 createElement 寫，這個檔才能留在 .ts；它的 pm-* 樣式在 components/Work.css。
   import { createElement as h, useEffect, useState, useSyncExternalStore } from 'react';
   import type { ReactNode } from 'react';
   import { Check, Ellipsis } from 'lucide-react';
   import { toast } from 'sonner';
   import { postForm, type Got } from '@/lib/fetch';
   import type { StationData } from '@/lib/route';

   export type Side = 'left' | 'right' | 'bottom';
   export type Place = Side | 'hidden';
   export type Panels = Record<string, Place>;
   export type FilesMode = 'changes' | 'flat' | 'path' | 'tree';
   export type Landing = 'now' | 'work' | 'files' | 'review' | 'prefs';
   const MODES: FilesMode[] = ['changes', 'flat', 'path', 'tree'];
   const LANDINGS: Landing[] = ['now', 'work', 'files', 'review', 'prefs'];

   const MIRROR = 'fk.panels';
   const SAVE_MS = 400;
   export const W_MIN = 160;
   export const W_MAX = 720;
   const PLACES: Place[] = ['left', 'right', 'bottom', 'hidden'];
   const LABEL: Record<Place, string> = { left: '移到左側', right: '移到右側', bottom: '移到下方', hidden: '隱藏' };

   function clean(v: unknown): Panels {
     const out: Panels = {};
     if (v && typeof v === 'object' && !Array.isArray(v)) for (const [k, s] of Object.entries(v)) if (PLACES.includes(s as Place)) out[k] = s as Place;
     return out;
   }
   function readMirror(): Panels {
     try { return clean(JSON.parse(localStorage.getItem(MIRROR) || '{}')); } catch { return {}; }
   }
   // 無痕視窗寫不進去：只是下次第一屏會跳一下。
   function mirror(): void {
     try { localStorage.setItem(MIRROR, JSON.stringify(panels)); } catch { /* 見上 */ }
   }

   let panels: Panels = readMirror();
   let saved: Panels = panels;
   let seeded = false;
   let nonce = '';
   let timer: ReturnType<typeof setTimeout> | null = null;
   let post: typeof postForm = postForm;
   const fallbacks = new Map<string, Side>();
   const subs = new Set<() => void>();
   const emit = () => subs.forEach((f) => f());
   const subscribe = (f: () => void) => (subs.add(f), () => void subs.delete(f));

   /** 測試換掉送出的那一層，並把 store 歸零（重讀 localStorage 鏡像）。 */
   export function resetLayoutForTest(fake?: typeof postForm): void {
     if (timer) clearTimeout(timer);
     timer = null; post = fake ?? postForm; panels = readMirror(); seeded = false; nonce = '';
     saved = panels;
     fallbacks.clear();
     emit();
   }

   /** ui.panels 寫成 POST /profile 收的字串（lib/profile.js parsePanels）；空字串是清除。 */
   export const panelsText = (p: Panels): string => Object.entries(p).map(([k, s]) => k + ':' + s).join(',');

   /** station-data 的 profiles.machine.values（lib/station.js:1255）。 */
   const valuesOf = (data: StationData | null): Record<string, unknown> =>
     (data?.profiles as { machine?: { values?: Record<string, unknown> } } | undefined)?.machine?.values ?? {};
   /** 機器層的 ui.*（F0）；不認得的值退回內建。 */
   export function machineUi(data: StationData | null): { panels: Panels; filesMode: FilesMode; landing: Landing } {
     const v = valuesOf(data), m = v['ui.files.mode'] as FilesMode, l = v['ui.landing'] as Landing;
     return { panels: clean(v['ui.panels']), filesMode: MODES.includes(m) ? m : 'changes', landing: LANDINGS.includes(l) ? l : 'now' };
   }
   /** 寫一個機器層 ui.* 鍵（G 的檔案頁列法、J1 的起始頁）；不丟例外，回 postForm 的 Got。 */
   export const saveUi = (key: 'ui.files.mode' | 'ui.landing', value: string, nonce: string): Promise<Got<string>> =>
     post('/profile', { nonce, scope: 'machine', key, value });

   async function flush(): Promise<void> {
     const want = panels;
     const got = await post('/profile', { nonce, scope: 'machine', key: 'ui.panels', value: panelsText(want) });
     if (got.ok) return void (saved = want);
     // 送出途中又改了：那次改動自己會再送一次，這裡不退。
     if (panels !== want) return;
     panels = saved;
     mirror();
     emit();
     toast.error('面板位置沒有存起來，已退回', { description: got.why });
   }
   function commit(next: Panels): void {
     panels = next;
     mirror();
     emit();
     if (timer) clearTimeout(timer);
     timer = setTimeout(() => { timer = null; void flush(); }, SAVE_MS);
   }
   // 回到預設位置就拿掉這個鍵：ui.panels 只記改過的面板。
   function movePanel(id: string, to: Place | null): void {
     const next = { ...panels };
     if (to === null || to === fallbacks.get(id)) delete next[id];
     else next[id] = to;
     commit(next);
   }
   const placeOf = (id: string): Place => panels[id] ?? fallbacks.get(id) ?? 'right';

   /** 頁元件每次拿到新資料就呼叫：記下 nonce；ui.panels 只在第一次、且沒有待送的改動時採用。 */
   export function useLayoutSync(data: StationData | null): void {
     useEffect(() => {
       if (!data) return;
       if (typeof data.nonce === 'string') nonce = data.nonce;
       if (seeded) return;
       seeded = true;
       const v = valuesOf(data)['ui.panels'];
       if (v === undefined || timer) return;
       panels = saved = clean(v);
       mirror();
       emit();
     }, [data]);
   }

   const wKey = (id: string) => 'fk.panel.' + id + '.w';
   const clampW = (px: number) => Math.round(Math.min(W_MAX, Math.max(W_MIN, px)));
   function readW(id: string): number | null {
     const n = Number(localStorage.getItem(wKey(id)));
     return Number.isFinite(n) && n > 0 ? clampW(n) : null;
   }

   export function usePanel(id: string, fallback: Side): { side: Place; setSide(side: Place): void; width: number | null; setWidth(px: number): void } {
     fallbacks.set(id, fallback);
     const side = useSyncExternalStore(subscribe, () => panels[id] ?? fallback);
     const [width, setW] = useState<number | null>(() => readW(id));
     return {
       side,
       setSide: (to) => movePanel(id, to),
       width,
       setWidth: (px) => {
         const w = clampW(px);
         setW(w);
         try { localStorage.setItem(wKey(id), String(w)); } catch { /* 寫不進去就只記在這一頁 */ }
       },
     };
   }

   /** 面板標題列的 ⋯（synthesis.html ③）：移到左／右／下、隱藏、放回預設位置；目前位置打勾，選了就關。 */
   export function PanelMenu({ id, label }: { id: string; label?: string }): ReactNode {
     const [open, setOpen] = useState(false);
     const cur = useSyncExternalStore(subscribe, () => placeOf(id));
     const moved = useSyncExternalStore(subscribe, () => id in panels);
     useEffect(() => {
       if (!open) return;
       const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
       window.addEventListener('keydown', esc);
       return () => window.removeEventListener('keydown', esc);
     }, [open]);
     const name = (label ?? id) + ' 面板選單';
     const pick = (f: () => void) => () => { f(); setOpen(false); };
     const gap = h('span', { className: 'pm-gap', 'aria-hidden': true });
     return h('div', { className: 'pm', 'data-block': 'panel-menu', 'data-panel': id },
       h('button', { type: 'button', className: 'pm-btn', title: name, 'aria-label': name, 'aria-haspopup': 'menu', 'aria-expanded': open, onClick: () => setOpen((o) => !o) },
         h(Ellipsis, { 'aria-hidden': true })),
       open && h('div', { role: 'menu', 'aria-label': name, className: 'pm-menu' },
         ...PLACES.map((p) => h('button', { key: p, type: 'button', role: 'menuitemradio', 'aria-checked': cur === p, className: 'pm-item', 'data-action': 'panel-' + p, onClick: pick(() => movePanel(id, p)) },
           cur === p ? h(Check, { 'aria-hidden': true }) : gap, LABEL[p])),
         h('button', { key: 'reset', type: 'button', role: 'menuitem', className: 'pm-item', 'data-action': 'panel-reset', disabled: !moved, onClick: pick(() => movePanel(id, null)) }, gap, '放回預設位置'),
         h('p', { key: 'note', className: 'pm-note' }, '位置會自動記住')));
   }

   ```

4. Run it and watch it pass: 在 `station-ui/` 下 `npx vitest run src/lib/layout.test.ts`。
5. Commit: `feat(station-ui): panel store, usePanel, PanelMenu, saveUi and the work tab registry`。

## Task 2: 工作頁——左欄、任務卡、改的檔抽屜、diff 分頁

**Files:**
- Modify: `station-ui/src/components/Work.tsx` — 新檔：`Work` 頁、左欄 Sessions／TODO、任務卡、分頁列、改的檔抽屜、diff 分頁（`registerWorkTab({ key: 'diff' })`）、分隔線；`registerPage('work', …)`。
- Modify: `station-ui/src/components/Work.css` — 新檔：工作頁版面與 `pm-*`（PanelMenu）樣式。
- Read: `station-ui/src/lib/layout.ts` — `usePanel`、`useLayoutSync`、`PanelMenu`、`Place`、`Side`。
- Read: `station-ui/src/lib/worktabs.ts` — `registerWorkTab`、`workTabs`、`workTab`。
- Read: `station-ui/src/lib/files.ts` — `fetchTree`、`fetchDiff`（C）。
- Read: `station-ui/src/lib/pages.ts` — `registerPage`（D）。
- Read: `station-ui/src/lib/route.ts` — `hrefOf`、`PageProps`、`StationData`（D）。
- Read: `station-ui/src/lib/detail.ts` — `Detail`、`detailUrl`、`detailOf`、`costByStage`、`dollars`、`stageAt`、`took`、`clockText`。
- Read: `station-ui/src/lib/fetch.ts` — `getText`。
- Read: `station-ui/src/lib/sessions.ts` — `Sess`、`lastOf`、`startOf`、`costOf`、`needOf`、`NEED_WORD`。
- Read: `station-ui/src/lib/model.js` — `dayOf`、`usd`、`Session`。
- Read: `station-ui/src/components/Session.tsx` — 副作用 import：F2 在它頂層註冊 gate／派工／經過／對話分頁；不改。
- Read: `station-ui/src/components/TodoPanel.tsx` — `TodoPanel`、`TodoEntry`、`todoOrder`、`todoTone`、`plain`。
- Read: `scripts/css-dead.js` — 收尾時跑它確認 `Work.css` 沒有死 class。
- Test: `station-ui/src/components/Work.test.tsx`

**Interfaces:**
- Consumes: `usePanel`、`useLayoutSync`、`PanelMenu`、`type Place`、`type Side`（Task 1，`station-ui/src/lib/layout.ts`）；`registerWorkTab`、`workTabs`、`workTab`（Task 1，`station-ui/src/lib/worktabs.ts`）；`fetchTree(q) / fetchDiff(q)`（C，`station-ui/src/lib/files.ts`，回 `GET /station/files/tree`、`/diff` 的 JSON）；`registerPage(key, render)`（D，`station-ui/src/lib/pages.ts`）；`hrefOf(page, id?, tab?)`、`PageProps`（D）；檔案頁 hash `#/files?project=<pkey>&scope=session:<id>&mode=diff`（D，抽屜「到檔案頁」）；F2 在 `station-ui/src/components/Session.tsx` 模組頂層對 gate、dispatch、trail、chat 呼叫的 `registerWorkTab`。
- Produces: `export function Work(p: PageProps)`；`shareOf(all: Sess[], s: Sess, days: Set<string>) → number | null`；`lastDays(now: number, n: number) → Set<string>`；`historyOf(d: Detail, now: number) → HistRow[]`；`diffRows(h: Hunk) → DiffRow[]`；路由 `#/work/<id>/<tab>?path=<rel>&left=todo&todo=<id>`。

**Flows:** F6

**Dispatch:** implementer, opus, high — class architectural 的 floor（profile 的 dispatchFor 解出 opus、high）。

1. Write the failing test.

   在 `station-ui/src/components/Work.test.tsx`：

   ```tsx
   // station-ui/src/components/Work.test.tsx — 工作頁：左欄、任務卡、抽屜、diff 分頁、面板移動、Gate 分頁收起抽屜、純函式。
   import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
   import { FileDiff } from 'lucide-react';
   import { beforeEach, describe, expect, it, vi } from 'vitest';
   import { registerPage } from '@/lib/pages';
   import { fetchDiff, fetchTree } from '@/lib/files';
   import { blankDetail } from '@/lib/detail';
   import { resetLayoutForTest } from '@/lib/layout';
   import { registerWorkTab } from '@/lib/worktabs';
   import type { PageProps } from '@/lib/route';
   import { Work, historyOf, lastDays, shareOf } from './Work';

   vi.mock('@/lib/pages', () => ({ registerPage: vi.fn() }));
   vi.mock('@/lib/files', () => ({ fetchTree: vi.fn(), fetchDiff: vi.fn() }));
   vi.mock('@/lib/fetch', async (orig) => ({ ...(await orig<typeof import('@/lib/fetch')>()), getText: vi.fn(() => Promise.resolve({ ok: false, status: 404, why: 'x' })), postForm: vi.fn(() => Promise.resolve({ ok: true, data: '' })) }));

   const NOW = new Date(2026, 10, 19, 14, 0).getTime();
   const TODAY = '2026-11-19';
   const A = { id: 'aaaa1111', pkey: 'fankeel', task: 'Pane 遠端 chip 被拒時顯示原因', stage: 'plan', route: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'], started: NOW - 82 * 6e4, updated: NOW - 6e4, gateAt: NOW - 6e5, state: 'up', usd: 3, agentUsd: 1.36, days: [{ day: TODAY, usd: 4.36 }] };
   const B = { id: 'bbbb2222', pkey: 'fankeel', task: '週報頁加匯出 PDF', stage: 'build', route: A.route, started: NOW - 9e6, updated: NOW - 6e5, state: 'up', usd: 10, days: [{ day: TODAY, usd: 18.6 }] };
   const TODO = { id: 'station-9', title: '**白板**縮放', state: 'ready', stamp: '2026-11-10', body: '要做：縮放' };
   const ENTRIES = [{ path: 'hooks/pane.ts', kind: 'file', status: 'M', add: 61, del: 15, claimedBy: null }, { path: 'hooks/pane-chip.css', kind: 'file', status: 'A', add: 12, del: 0, claimedBy: null }, { path: 'hooks', kind: 'dir', status: null, add: null, del: null, claimedBy: null }];

   function props(hash: { id?: string; tab?: string; q?: string } = {}): PageProps {
     const go = vi.fn();
     return {
       data: { sessions: [B, A], nonce: 'n', projects: [{ todos: [{ pkey: 'fankeel', mode: 'folder', folder: 'docs/todo', open: [TODO] }] }] } as unknown as PageProps['data'],
       load: 'ok' as PageProps['load'], now: NOW, go, reload: vi.fn(), openGate: vi.fn(),
       route: { page: 'work', id: hash.id, tab: hash.tab, query: new URLSearchParams(hash.q ?? '') } as unknown as PageProps['route'],
     };
   }

   beforeEach(() => {
     localStorage.clear();
     resetLayoutForTest();
     vi.mocked(fetchTree).mockResolvedValue({ ok: true, data: { entries: ENTRIES } } as never);
     vi.mocked(fetchDiff).mockResolvedValue({ ok: true, data: { path: 'hooks/pane.ts', hunks: [{ oldStart: 782, newStart: 782, lines: [' ctx', '-old', '+new', '+two'] }] } } as never);
   });

   describe('Work', () => {
     it('registers itself as the work page', () => {
       expect(registerPage).toHaveBeenCalledWith('work', expect.any(Function));
     });

     it('lists sessions newest first and shows the selected task card', async () => {
       const { container } = render(<Work {...props({ id: 'aaaa1111' })} />);
       expect([...container.querySelectorAll('[data-block="work-list"] [data-row]')].map((r) => r.getAttribute('data-row'))).toEqual(['aaaa1111', 'bbbb2222']);
       const card = container.querySelector('[data-block="task-card"]')!;
       expect(card.querySelector('h2')?.textContent).toBe('Pane 遠端 chip 被拒時顯示原因');
       expect(card.querySelector('[aria-label="第 3 站，共 7 站：plan"]')).toBeTruthy();
       expect(card.querySelector('[data-block="card-wait"]')?.textContent).toContain('卡在 plan，等你回答');
       expect(card.querySelector('[data-fact="usd"]')?.textContent).toContain('$4.36');
       expect(card.querySelector('[data-fact="today"]')?.textContent).toContain('19%');
       await waitFor(() => expect(card.querySelector('[data-fact="files"]')?.textContent).toContain('2'));
       expect(fetchTree).toHaveBeenCalledWith({ project: 'fankeel', mode: 'changes', scope: 'session:aaaa1111' });
     });

     it('switches the left column to this project TODO and opens one in the centre', () => {
       const { container } = render(<Work {...props({ id: 'aaaa1111', q: 'left=todo&todo=station-9' })} />);
       expect(container.querySelector('[data-block="work-todo"]')?.textContent).toContain('白板縮放');
       expect(container.querySelector('[data-block="todo-panel"] h2')?.textContent).toBe('白板縮放');
     });

     it('lists the changed files in the drawer and opens a file as a diff tab', async () => {
       const p = props({ id: 'aaaa1111' });
       const { container } = render(<Work {...p} />);
       const link = await screen.findByRole('link', { name: /pane\.ts/ });
       expect(container.querySelectorAll('[data-block="d-changes"] li')).toHaveLength(2);
       expect(link.getAttribute('data-action')).toBe('open-diff');
       expect(link.getAttribute('href')).toBe('#/work/aaaa1111/diff?path=hooks%2Fpane.ts');
       expect(screen.getByRole('link', { name: /到檔案頁/ }).getAttribute('href')).toBe('#/files?project=fankeel&scope=session%3Aaaaa1111&mode=diff');
     });

     it('draws the diff with both line numbers and steps to the next file', async () => {
       const p = props({ id: 'aaaa1111', tab: 'diff', q: 'path=hooks%2Fpane.ts' });
       const { container } = render(<Work {...p} />);
       await waitFor(() => expect(container.querySelectorAll('[data-block="d-diff"] .wk-d-add')).toHaveLength(2));
       expect(container.querySelector('[data-block="d-diff"] .wk-d-del')?.textContent).toContain('old');
       await waitFor(() => expect(screen.getByText('1 / 2')).toBeTruthy());
       fireEvent.click(screen.getByRole('button', { name: '下一個檔' }));
       expect(p.go).toHaveBeenCalledWith('#/work/aaaa1111/diff?path=hooks%2Fpane-chip.css');
     });

     it('moves the drawer to the bottom from its panel menu', () => {
       const { container } = render(<Work {...props({ id: 'aaaa1111' })} />);
       fireEvent.click(screen.getByRole('button', { name: '改的檔 面板選單' }));
       act(() => { fireEvent.click(screen.getByRole('menuitemradio', { name: '移到下方' })); });
       expect(container.querySelector('[data-slot="bottom"] [data-panel="changes"]')).toBeTruthy();
     });

     it('tucks the drawer away on the Gate tab and renders the registered tab', () => {
       registerWorkTab({ key: 'gate', icon: FileDiff, label: 'Gate', render: (s) => <p>gate of {s.id}</p> });
       const { container } = render(<Work {...props({ id: 'aaaa1111', tab: 'gate' })} />);
       expect(screen.getByText('gate of aaaa1111')).toBeTruthy();
       expect(container.querySelector('[data-panel="changes"]')).toBeNull();
       fireEvent.click(screen.getByRole('button', { name: '打開改的檔面板' }));
       expect(container.querySelector('[data-panel="changes"]')).toBeTruthy();
     });
   });

   describe('pure parts', () => {
     it('shareOf divides this session by every session over the same days', () => {
       expect(shareOf([A, B] as never, A as never, lastDays(NOW, 1))).toBe(19);
       expect(shareOf([A] as never, A as never, new Set(['2020-01-01']))).toBeNull();
     });
     it('historyOf gives one row per step with its time, answer and cost', () => {
       const d = { ...blankDetail('a'), route: ['design', 'plan'], seq: [{ stage: 'design', at: NOW - 36e5, source: 'cmd' as const }, { stage: 'plan', at: NOW - 6e5, source: 'cmd' as const }],
         days: [{ day: TODAY, stage: 'design', model: null, who: 'main' as const, type: null, tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite5m: 0, cacheWrite1h: 0 }, cost: null, usd: 1.5, estimated: false }],
         events: [{ t: NOW - 7e5, kind: 'gate' as const, turn: 1, askedAt: null, qs: [{ q: '進 plan？', a: '進 Plan', own: false, labels: [] }] }] };
       expect(historyOf(d, NOW)).toEqual([{ stage: 'design', took: '50 分', answer: '進 Plan', usd: '$1.50' }, { stage: 'plan', took: '10 分', answer: null, usd: null }]);
     });
   });
   ```

2. Run it and watch it fail: 在 `station-ui/` 下 `npx vitest run src/components/Work.test.tsx` — 找不到 Work 模組。

3. Write the minimal implementation. 先開 `station-ui/src/lib/files.ts`、`route.ts`、`pages.ts` 對照 Risks 的三條假設；有出入只改取值那幾行。

   在 `station-ui/src/components/Work.tsx`：

   ```tsx
   // station-ui/src/components/Work.tsx — 工作頁（spec §3；synthesis.html ①③④⑦、mockup-F6.html）：左欄 Sessions／TODO、中間任務卡與分頁、
   // 改的檔抽屜（預設在右，面板選單可移）。路由 #/work/<id>/<tab>?path=<檔>&left=todo&todo=<id>。分頁從 lib/worktabs.ts 來：
   // gate、派工、經過、對話由 F2 在 Session.tsx 頂層註冊（下面的副作用 import 載入它；還沒註冊時就沒有那幾個分頁），diff 在這裡註冊、排第一。
   import { useEffect, useMemo, useState } from 'react';
   import type { KeyboardEvent as RKeyboardEvent, PointerEvent as RPointerEvent, ReactNode } from 'react';
   import { ChevronDown, ChevronUp, Copy, FileDiff, FolderOpen, ListTodo, PanelRight, X } from 'lucide-react';
   import { clockText, costByStage, detailOf, detailUrl, dollars, stageAt, took, type Detail } from '@/lib/detail';
   import { getText } from '@/lib/fetch';
   import { fetchDiff, fetchTree } from '@/lib/files';
   import { PanelMenu, usePanel, useLayoutSync, type Place, type Side } from '@/lib/layout';
   import { dayOf, usd } from '@/lib/model.js';
   import type { Session } from '@/lib/model.js';
   import { registerPage } from '@/lib/pages';
   import { hrefOf } from '@/lib/route';
   import type { PageProps, StationData } from '@/lib/route';
   import { NEED_WORD, costOf, lastOf, needOf, startOf, type Sess } from '@/lib/sessions';
   import { registerWorkTab, workTab, workTabs } from '@/lib/worktabs';
   import { TodoPanel, plain, todoOrder, todoTone, type TodoEntry } from './TodoPanel';
   import './Work.css';

   import '@/components/Session';

   type Entry = { path: string; kind: 'file' | 'dir'; status: 'M' | 'A' | 'D' | 'R' | null; add: number | null; del: number | null; claimedBy: string | null };
   export type Hunk = { oldStart: number; newStart: number; lines: string[] };
   export type DiffRow = { kind: 'ctx' | 'add' | 'del'; old: number | null; new: number | null; text: string };
   export type HistRow = { stage: string; took: string | null; answer: string | null; usd: string | null };
   type TodoList = { pkey: string; folder: string | null; open: TodoEntry[] };
   type Panel = ReturnType<typeof usePanel>;

   const DAY = 864e5;
   const ROW: Record<DiffRow['kind'], string | undefined> = { ctx: undefined, add: 'wk-d-add', del: 'wk-d-del' };
   const MARK: Record<DiffRow['kind'], string> = { ctx: ' ', add: '+', del: '−' };
   const Delta = ({ add, del }: { add: number | null; del: number | null }) => <span className="num"><span className="wk-add">+{add ?? 0}</span> <span className="wk-del">−{del ?? 0}</span></span>;
   const base = (p: string) => p.split('/').pop() || p;
   const dirOf = (p: string) => (p.includes('/') ? p.slice(0, p.lastIndexOf('/') + 1) : '');
   /** 在 hrefOf 的結果後面接 query：set 裡 null 是拿掉。 */
   function withQuery(href: string, q: URLSearchParams, set: Record<string, string | null>): string {
     const next = new URLSearchParams(q);
     for (const [k, v] of Object.entries(set)) if (v === null) next.delete(k); else next.set(k, v);
     const s = next.toString();
     return href + (s ? '?' + s : '');
   }

   /** 這幾天裡，這個 session 的花費占全部 session 同幾天的幾 %；分母是 0 時 null。 */
   export function shareOf(all: Sess[], s: Sess, days: Set<string>): number | null {
     const sum = (x: Sess) => (x.days ?? []).reduce((n, d) => n + (d.day && days.has(d.day) && typeof d.usd === 'number' ? d.usd : 0), 0);
     const total = all.reduce((n, x) => n + sum(x), 0);
     return total > 0 ? Math.round((sum(s) / total) * 100) : null;
   }
   export const lastDays = (now: number, n: number): Set<string> => new Set(Array.from({ length: n }, (_, i) => dayOf(now - i * DAY)));
   /** 任務卡的關卡紀錄：seq 每一步一列；耗時到下一步（最後一步到現在），回答取那一站最後一個 gate 的答案，花費取 costByStage。 */
   export function historyOf(d: Detail, now: number): HistRow[] {
     const seq = d.seq || [];
     const cost = new Map(costByStage(d).stages.map((g) => [g.stage, g.total]));
     const answers = new Map<string, string>();
     for (const e of d.events || []) {
       const st = e.kind === 'gate' ? stageAt(seq, e.t) : null, a = e.kind === 'gate' ? e.qs.map((q) => q.a).filter(Boolean).join('；') : '';
       if (st && a) answers.set(st, a);
     }
     return seq.map((x, i) => ({ stage: x.stage, took: took((seq[i + 1]?.at ?? now) - x.at), answer: answers.get(x.stage) ?? null, usd: cost.get(x.stage) ? dollars(cost.get(x.stage)!) : null }));
   }
   /** 一段 hunk 逐行配上舊、新行號（行首 ' '、'-'、'+'）。 */
   export function diffRows(h: Hunk): DiffRow[] {
     let o = h.oldStart, n = h.newStart;
     return h.lines.map((l) => {
       const text = l.slice(1);
       if (l[0] === '+') return { kind: 'add', old: null, new: n++, text };
       if (l[0] === '-') return { kind: 'del', old: o++, new: null, text };
       return { kind: 'ctx', old: o++, new: n++, text };
     });
   }
   function todosOf(data: StationData | null): TodoList[] {
     const raw = (data as { projects?: unknown } | null)?.projects;
     const out: TodoList[] = [], seen = new Set<string>();
     for (const p of Array.isArray(raw) ? (raw as { todos?: TodoList[] }[]) : []) for (const t of p.todos ?? []) if (t && !seen.has(t.pkey)) { seen.add(t.pkey); out.push(t); }
     return out;
   }

   // 抽屜讀到的改動檔，diff 分頁拿來切上一個、下一個；以 session id 為鍵。
   const changed = new Map<string, Entry[]>();
   function useChanged(s: Sess | null): Entry[] | null {
     const [files, setFiles] = useState<Entry[] | null>(null);
     useEffect(() => {
       if (!s?.pkey) return void setFiles(null);
       let alive = true;
       setFiles(changed.get(s.id) ?? null);
       void fetchTree({ project: s.pkey, mode: 'changes', scope: 'session:' + s.id }).then((g) => {
         const list = alive && g.ok ? (g.data.entries as Entry[]).filter((e) => e.kind === 'file') : null;
         if (list) { changed.set(s.id, list); setFiles(list); }
       });
       return () => { alive = false; };
     }, [s?.id, s?.pkey, String(s?.updated ?? '')]);
     return files;
   }
   function useDetail(id: string, updated: unknown): Detail | null {
     const [d, setD] = useState<Detail | null>(null);
     useEffect(() => {
       let alive = true; setD(null);
       void getText(detailUrl(id)).then((r) => { if (alive && r.ok) setD(detailOf(r.data, id)); });
       return () => { alive = false; };
     }, [id, String(updated ?? '')]);
     return d;
   }

   function Splitter({ panel, label }: { panel: Panel; label: string }) {
     const tall = panel.side === 'bottom';
     const sign = panel.side === 'left' ? 1 : -1;
     const from = () => panel.width ?? (tall ? 220 : 280);
     const down = (e: RPointerEvent<HTMLDivElement>) => {
       const el = e.currentTarget, start = tall ? e.clientY : e.clientX, w = from();
       el.setPointerCapture(e.pointerId);
       const move = (m: PointerEvent) => panel.setWidth(w + sign * ((tall ? m.clientY : m.clientX) - start));
       const up = () => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); };
       el.addEventListener('pointermove', move); el.addEventListener('pointerup', up);
     };
     const key = (e: RKeyboardEvent<HTMLDivElement>) => {
       const d = { ArrowLeft: -16, ArrowUp: -16, ArrowRight: 16, ArrowDown: 16 }[e.key];
       if (d) { e.preventDefault(); panel.setWidth(from() + (tall ? -d : sign * d)); }
     };
     return <div role="separator" tabIndex={0} aria-orientation={tall ? 'horizontal' : 'vertical'} title={'拖曳調整' + label + (tall ? '高度' : '寬度')} className="wk-split" onPointerDown={down} onKeyDown={key} />;
   }
   function Dock({ id, label, panel, children }: { id: string; label: string; panel: Panel; children: ReactNode }) {
     const size = panel.width ?? undefined;
     const split = <Splitter panel={panel} label={label} />;
     return (
       <section className="wk-dock" data-panel={id} data-side={panel.side} aria-label={label + ' 面板'} style={panel.side === 'bottom' ? { height: size } : { width: size }}>
         {panel.side !== 'left' && split}
         <div className="wk-dock-in">{children}</div>
         {panel.side === 'left' && split}
       </section>
     );
   }

   function Left({ p, all, sel }: { p: PageProps; all: Sess[]; sel: Sess | null }) {
     const q = p.route.query;
     const todo = q.get('left') === 'todo';
     const here = hrefOf('work', sel?.id, p.route.tab);
     const todos = todosOf(p.data).filter((t) => !sel?.pkey || t.pkey === sel.pkey).flatMap((t) => t.open).sort(todoOrder);
     return (
       <>
         <header className="wk-ph">
           <nav className="wk-seg" aria-label="左欄顯示">
             <a href={withQuery(here, q, { left: null })} aria-current={!todo || undefined}>Sessions <span className="num">{all.length}</span></a>
             <a href={withQuery(here, q, { left: 'todo' })} aria-current={todo || undefined}><ListTodo aria-hidden="true" />TODO <span className="num">{todos.length}</span></a>
           </nav>
           <PanelMenu id="sessions" label="Sessions" />
         </header>
         {todo ? (
           <ul data-block="work-todo" className="wk-list">{todos.map((x, i) => {
             const t = todoTone(x, p.now);
             return <li key={x.id ?? i} data-need={t.tone || undefined}><a href={withQuery(here, q, { todo: x.id })} dir="auto">{plain(x.title)}</a><span className="wk-tone">{t.text}</span></li>;
           })}</ul>
         ) : (
           <ul data-block="work-list" className="wk-list">{all.map((s) => (
             <li key={s.id} data-row={s.id} data-need={needOf(s)} aria-current={s.id === sel?.id || undefined}><a href={withQuery(hrefOf('work', s.id), q, { path: null, todo: null })} dir="auto">{s.task ?? s.id.slice(0, 8)}</a>
               <span className="wk-tone">{s.stage ?? ''} · {NEED_WORD[needOf(s)]}</span></li>))}</ul>
         )}
       </>
     );
   }

   function Changes({ s, p, files }: { s: Sess; p: PageProps; files: Entry[] | null }) {
     const cur = p.route.query.get('path');
     return (
       <div data-block="d-changes" className="wk-changes">
         <header className="wk-ph">
           <span className="wk-ph-t">改的檔 <span className="num">{files?.length ?? '…'}</span></span>
           <a className="wk-link" href={withQuery(hrefOf('files'), new URLSearchParams(), { project: s.pkey ?? null, scope: 'session:' + s.id, mode: 'diff' })}><FolderOpen aria-hidden="true" />到檔案頁</a>
           <PanelMenu id="changes" label="改的檔" />
         </header>
         {files === null ? <p className="wk-empty">讀取中…</p> : !files.length ? <p className="wk-empty">這個 session 還沒有改到檔案。</p> : (
           <ul className="wk-files">{files.map((f) => (
             <li key={f.path} aria-current={f.path === cur || undefined}><a data-action="open-diff" href={withQuery(hrefOf('work', s.id, 'diff'), p.route.query, { path: f.path })} title={f.claimedBy ? f.claimedBy + ' 也在改這個檔' : f.path}>
               <span className="wk-dir">{dirOf(f.path)}</span>{base(f.path)}</a><Delta add={f.add} del={f.del} /></li>))}</ul>
         )}
       </div>
     );
   }

   function DiffPane({ s, p }: { s: Sess; p: PageProps }) {
     const path = p.route.query.get('path');
     const [hunks, setHunks] = useState<Hunk[] | null>(null);
     const [why, setWhy] = useState('');
     useEffect(() => {
       if (!path || !s.pkey) return;
       let alive = true;
       setHunks(null);
       void fetchDiff({ project: s.pkey, path, scope: 'session:' + s.id }).then((g) => {
         if (alive) { if (g.ok) setHunks(g.data.hunks as Hunk[]); else setWhy(g.why); }
       });
       return () => { alive = false; };
     }, [s.id, s.pkey, path]);
     if (!path) return <p className="wk-empty">在改的檔裡點一個檔，這裡會出現它的 diff。</p>;
     const files = changed.get(s.id) ?? [];
     const i = files.findIndex((f) => f.path === path), f = files[i];
     const step = (d: number) => files[i + d] && p.go(withQuery(hrefOf('work', s.id, 'diff'), p.route.query, { path: files[i + d].path }));
     return (
       <div data-block="d-diff" className="wk-diff">
         <header className="wk-dbar">
           <code dir="auto"><span className="wk-dir">{dirOf(path)}</span>{base(path)}</code>
           {f && <Delta add={f.add} del={f.del} />}
           {i >= 0 && <span className="wk-dnav"><button type="button" aria-label="上一個檔" disabled={i === 0} onClick={() => step(-1)}><ChevronUp aria-hidden="true" /></button>
             <span className="num">{i + 1} / {files.length}</span>
             <button type="button" aria-label="下一個檔" disabled={i >= files.length - 1} onClick={() => step(1)}><ChevronDown aria-hidden="true" /></button></span>}
           <a className="wk-link" href={withQuery(hrefOf('files'), new URLSearchParams(), { project: s.pkey ?? null, path })}>在檔案頁看全文</a>
         </header>
         {hunks === null ? <p className="wk-empty">{why ? '讀不到 diff：' + why : '讀取中…'}</p> : (
           <div className="wk-dbody">{hunks.map((h, k) => (
             <table key={k} className="wk-hunk"><tbody><tr className="wk-d-head"><td colSpan={3}>@@ −{h.oldStart} +{h.newStart} @@</td></tr>
               {diffRows(h).map((r, j) => <tr key={j} className={ROW[r.kind]}><td className="num">{r.old ?? ''}</td><td className="num">{r.new ?? ''}</td><td><pre>{MARK[r.kind]}{r.text}</pre></td></tr>)}
             </tbody></table>))}</div>
         )}
       </div>
     );
   }
   registerWorkTab({ key: 'diff', icon: FileDiff, label: 'diff', render: (s, p) => <DiffPane s={s as Sess} p={p} /> });

   function Bar({ pct, label, fact }: { pct: number | null; label: string; fact: string }) {
     return <span className="wk-mini" data-fact={fact}>{label} <span className="wk-mini-bar"><span style={{ width: (pct ?? 0) + '%' }} /></span> <span className="num">{pct === null ? '—' : pct + '%'}</span></span>;
   }
   function TaskCard({ s, p, all, files, openFiles }: { s: Sess; p: PageProps; all: Sess[]; files: Entry[] | null; openFiles(): void }) {
     const d = useDetail(s.id, s.updated);
     const [said, setSaid] = useState('');
     const route = s.route ?? [];
     const at = s.stage ? route.indexOf(s.stage) : -1;
     const need = needOf(s);
     const add = (files ?? []).reduce((n, f) => n + (f.add ?? 0), 0), del = (files ?? []).reduce((n, f) => n + (f.del ?? 0), 0);
     const resume = 'claude --resume ' + s.id;
     const copy = () => void navigator.clipboard?.writeText(resume).then(() => setSaid('已複製：' + resume), () => setSaid('瀏覽器擋下剪貼簿：' + resume));
     const rows = d ? historyOf(d, p.now) : [];
     return (
       <article data-block="task-card" className="wk-card">
         <header data-block="card-head" className="wk-card-head">
           <h2 dir="auto">{s.task ?? s.id.slice(0, 8)}</h2>
           <span className="wk-route" aria-label={'第 ' + (at + 1) + ' 站，共 ' + route.length + ' 站：' + (s.stage ?? '')}>
             {route.map((r, i) => <span key={r + i} className="wk-dot" data-at={i < at ? 'done' : i === at ? 'now' : undefined} />)}
             <span className="wk-stage">{s.stage}</span>
           </span>
           <button type="button" className="wk-desk" title={'複製 ' + resume + '，在 Desktop 或終端機接著這段對話'} onClick={copy}><Copy aria-hidden="true" />在 Desktop 開對話</button>
           <span role="status" aria-live="polite" className="wk-said">{said}</span>
         </header>
         <div data-block="card-wait" className="wk-wait" data-need={need}>
           {need === 'wait' ? <>卡在 {s.stage}，等你回答 <button type="button" onClick={() => p.openGate(s.id)}>回答</button> <a href={hrefOf('work', s.id, 'gate')}>展開</a></> : <>{s.stage ?? '—'} · {NEED_WORD[need]}</>}
         </div>
         <dl data-block="card-facts" className="wk-facts">
           <div><dt>開始</dt><dd className="num">{clockText(startOf(s) || null) ?? '—'}</dd></div>
           <div><dt>經過</dt><dd className="num">{took(p.now - startOf(s)) ?? '—'}</dd></div>
           <div data-fact="usd"><dt>這個任務花了</dt><dd className="num">{usd(costOf(s)) ?? '—'}</dd>
             <dd className="wk-shares"><Bar pct={shareOf(all, s, lastDays(p.now, 1))} label="今天" fact="today" /><Bar pct={shareOf(all, s, lastDays(p.now, 7))} label="本週" fact="week" /></dd></div>
           <div data-fact="files"><dt>改的檔</dt><dd><button type="button" className="wk-link num" onClick={openFiles}>{files?.length ?? '…'}</button> <Delta add={add} del={del} /></dd></div>
         </dl>
         <table data-block="card-history" className="wk-hist">
           <caption>關卡紀錄</caption>
           <thead><tr><th>站</th><th>耗時</th><th>關卡回答</th><th>花費</th></tr></thead>
           <tbody>{rows.length ? rows.map((r, i) => <tr key={i}><td>{r.stage}</td><td className="num">{r.took ?? '—'}</td><td dir="auto">{r.answer ?? '—'}</td><td className="num">{r.usd ?? '—'}</td></tr>)
             : <tr><td colSpan={4} className="wk-empty">{d ? '還沒有走過任何一站。' : '讀取中…'}</td></tr>}</tbody>
         </table>
       </article>
     );
   }

   export function Work(p: PageProps) {
     useLayoutSync(p.data);
     const all = useMemo(() => [...((p.data?.sessions ?? []) as Sess[])].sort((a, b) => lastOf(b) - lastOf(a)), [p.data]);
     const sel = all.find((s) => s.id === p.route.id) ?? (p.route.id ? null : all[0] ?? null);
     const left = usePanel('sessions', 'left');
     const drawer = usePanel('changes', 'right');
     const files = useChanged(sel);
     const tab = p.route.tab ?? 'card';
     const q = p.route.query;
     const [peek, setPeek] = useState(false);
     useEffect(() => setPeek(false), [tab]);
     // Gate 與派工分頁要寬：抽屜自己收起，不寫回位置（synthesis.html ⑦⑨）。
     const tucked = (tab === 'gate' || tab === 'dispatch') && !peek;
     const slots: Record<Side, ReactNode[]> = { left: [], right: [], bottom: [] };
     const put = (side: Place, node: ReactNode) => { if (side !== 'hidden') slots[side].push(node); };
     put(left.side, <Dock key="sessions" id="sessions" label="Sessions" panel={left}><Left p={p} all={all} sel={sel} /></Dock>);
     if (sel && !tucked) put(drawer.side, <Dock key="changes" id="changes" label="改的檔" panel={drawer}><Changes s={sel} p={p} files={files} /></Dock>);
     const openFiles = () => { setPeek(true); if (drawer.side === 'hidden') drawer.setSide('right'); };
     const todoId = q.get('todo');
     const todos = todosOf(p.data).filter((t) => !sel?.pkey || t.pkey === sel.pkey);
     const open = todos.flatMap((t) => t.open).sort(todoOrder);
     const ti = open.findIndex((x) => x.id === todoId);
     const path = q.get('path');
     const reg = tab === 'card' ? null : workTab(tab);
     let body: ReactNode;
     if (todoId) {
       body = <TodoPanel id={todoId} entry={open[ti] ?? null} folder={todos.find((t) => t.open.includes(open[ti]))?.folder ?? null} closeHref={withQuery(hrefOf('work', sel?.id, p.route.tab), q, { todo: null })}
         index={ti + 1} count={open.length} onStep={(d) => open[ti + d]?.id && p.go(withQuery(hrefOf('work', sel?.id, p.route.tab), q, { todo: open[ti + d].id }))} />;
     } else if (!sel) {
       body = <p className="wk-empty">{p.data ? '還沒有 session。在任一個專案資料夾開 Claude Code 跑 /fankeel，就會出現在這裡。' : '讀取中…'}</p>;
     } else if (tab === 'card') {
       body = <TaskCard s={sel} p={p} all={all} files={files} openFiles={openFiles} />;
     } else {
       body = reg ? reg.render(sel as Session, p) : <p className="wk-empty">這個分頁還沒有做好。</p>;
     }
     const tabHref = (t: string) => withQuery(t === 'card' ? hrefOf('work', sel?.id) : hrefOf('work', sel?.id, t), q, { todo: null });
     return (
       <div className="wk" data-block="work">
         {slots.left.length > 0 && <div className="wk-slot" data-slot="left">{slots.left}</div>}
         {left.side === 'hidden' && <button type="button" className="wk-handle" title="叫回 Sessions 面板" aria-label="叫回 Sessions 面板" onClick={() => left.setSide('left')} />}
         <div className="wk-mid">
           <main className="wk-centre" aria-label="中間：任務卡與打開的分頁">
             {sel && (
               <nav data-block="work-tabs" className="wk-tabs" aria-label="分頁">
                 <a href={tabHref('card')} aria-current={tab === 'card' || undefined}>任務卡</a>
                 {workTabs().map((t) => t.key !== 'diff' ? (
                   <a key={t.key} href={tabHref(t.key)} aria-current={tab === t.key || undefined} data-tab={t.key}><t.icon aria-hidden="true" />{t.label}</a>
                 ) : path ? (
                   <span key="diff" className="wk-tab-file" data-tab="diff" aria-current={tab === 'diff' || undefined}>
                     <a href={tabHref('diff')} className="num"><t.icon aria-hidden="true" />{base(path)}</a>
                     <a href={withQuery(hrefOf('work', sel.id), q, { path: null })} aria-label={'關閉 ' + base(path) + ' 分頁'}><X aria-hidden="true" /></a>
                   </span>
                 ) : null)}
                 <span className="wk-tabs-sp" />
                 {(tucked || drawer.side === 'hidden') && <button type="button" className="wk-ib" aria-label="打開改的檔面板" title="打開改的檔面板" onClick={openFiles}><PanelRight aria-hidden="true" /></button>}
               </nav>
             )}
             <div className="wk-pane">{body}</div>
           </main>
           {slots.bottom.length > 0 && <div className="wk-slot" data-slot="bottom">{slots.bottom}</div>}
         </div>
         {slots.right.length > 0 && <div className="wk-slot" data-slot="right">{slots.right}</div>}
       </div>
     );
   }

   registerPage('work', (p) => <Work {...p} />);
   ```

4. 寫樣式。

   在 `station-ui/src/components/Work.css`：

   ```css
   /* station-ui/src/components/Work.css — 工作頁版面（synthesis.html ①③④⑦）與 PanelMenu（lib/layout.ts 的 pm-*）。 */
   .wk { display: flex; height: 100%; min-height: 0; }
   .wk-mid, .wk-centre { display: flex; flex: 1; min-width: 0; min-height: 0; flex-direction: column; }
   .wk-slot { display: flex; min-width: 0; }
   .wk-slot[data-slot="bottom"] { flex-direction: column; border-top: 1px solid var(--border); }
   .wk-dock { position: relative; display: flex; width: 280px; min-width: 160px; max-width: 720px; }
   .wk-dock[data-side="bottom"] { width: auto; height: 220px; min-height: 120px; flex-direction: column; }
   .wk-dock-in, .wk-pane { flex: 1; min-width: 0; min-height: 0; overflow: auto; }
   .wk-dock[data-side="bottom"] .wk-files { columns: 3; }
   .wk-split, .wk-handle { flex: 0 0 4px; width: 4px; border: 0; cursor: col-resize; background: var(--border); }
   .wk-dock[data-side="bottom"] .wk-split { width: auto; height: 4px; cursor: row-resize; }
   .wk-split:hover, .wk-split:focus-visible, .wk-handle:hover { background: var(--ring); outline: none; }
   .wk-ph, .wk-dbar { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-bottom: 1px solid var(--border); }
   .wk-ph-t, .wk-hist caption { font-weight: 600; }
   .wk-seg { display: flex; gap: 4px; flex: 1; } .wk-tabs-sp { flex: 1; }
   .wk-seg a, .wk-tabs a { display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; color: var(--muted-foreground); }
   .wk-seg a[aria-current], .wk-tabs [aria-current] { color: var(--foreground); box-shadow: inset 0 -2px 0 var(--foreground); }
   .wk-seg svg, .wk-tabs svg, .wk-link svg, .wk-desk svg, .wk-dnav svg, .pm-btn svg, .pm-item svg { width: 14px; height: 14px; }
   .wk-list, .wk-files { list-style: none; margin: 0; padding: 4px 0; }
   .wk-list li, .wk-files li { display: flex; justify-content: space-between; gap: 8px; padding: 4px 8px; }
   .wk-list li[aria-current], .wk-files li[aria-current] { background: var(--accent); }
   .wk-list li[data-need="wait"] .wk-tone, .wk-list li[data-need="stop"] .wk-tone { color: var(--destructive); }
   .wk-list a, .wk-files a { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
   .wk-tone, .wk-dir, .wk-said, .wk-empty, .wk-stage, .wk-facts dt, .pm-note { color: var(--muted-foreground); font-size: 12px; } .wk-empty { padding: 12px; }
   .wk-add { color: #3fb950; } .wk-del { color: #f85149; }
   .wk-link, .wk-ib, .wk-dnav button, .pm-btn { display: inline-flex; align-items: center; gap: 4px; padding: 4px; border: 0; background: none; cursor: pointer; }
   .wk-link { color: var(--primary); } .wk-ib, .pm-btn { color: var(--muted-foreground); }
   .wk-tabs { display: flex; align-items: center; gap: 2px; padding: 0 8px; border-bottom: 1px solid var(--border); }
   .wk-tab-file, .wk-route, .wk-dnav, .wk-mini { display: inline-flex; align-items: center; gap: 4px; }
   .wk-card { display: grid; gap: 16px; padding: 16px; }
   .wk-card-head { display: flex; flex-wrap: wrap; align-items: center; gap: 12px; }
   .wk-card-head h2 { flex: 1 1 100%; margin: 0; font-size: 18px; }
   .wk-dot { width: 8px; height: 8px; border-radius: 50%; border: 1px solid var(--muted-foreground); }
   .wk-dot[data-at="done"] { background: var(--muted-foreground); } .wk-dot[data-at="now"] { background: var(--primary); border-color: var(--primary); }
   .wk-desk { display: inline-flex; align-items: center; gap: 4px; margin-left: auto; padding: 4px 8px; border: 1px solid var(--border); border-radius: 6px; background: none; cursor: pointer; }
   .wk-wait { padding: 8px 12px; border-radius: 8px; background: var(--muted); }
   .wk-wait[data-need="wait"] { background: color-mix(in oklab, var(--destructive) 15%, transparent); }
   .wk-facts { display: flex; flex-wrap: wrap; gap: 24px; margin: 0; } .wk-facts dd { margin: 0; }
   .wk-shares { display: flex; gap: 12px; font-size: 12px; }
   .wk-mini-bar { display: inline-block; width: 48px; height: 4px; border-radius: 2px; background: var(--muted); overflow: hidden; }
   .wk-mini-bar span { display: block; height: 100%; background: var(--primary); }
   .wk-hist, .wk-hunk { width: 100%; border-collapse: collapse; font-size: 13px; }
   .wk-hist caption { text-align: left; padding-bottom: 4px; }
   .wk-hist th, .wk-hist td { padding: 4px 8px; text-align: left; border-bottom: 1px solid var(--border); }
   .wk-diff { display: flex; flex-direction: column; height: 100%; }
   .wk-dbody { flex: 1; overflow: auto; font-family: var(--font-mono, monospace); font-size: 12px; }
   .wk-hunk td { padding: 0 6px; vertical-align: top; } .wk-hunk pre { margin: 0; white-space: pre-wrap; }
   .wk-hunk td.num { width: 1%; color: var(--muted-foreground); text-align: right; user-select: none; }
   .wk-d-head td { color: var(--muted-foreground); background: var(--muted); }
   .wk-d-add { background: color-mix(in oklab, #3fb950 15%, transparent); } .wk-d-del { background: color-mix(in oklab, #f85149 15%, transparent); }
   .pm { position: relative; margin-left: auto; }
   .pm-menu { position: absolute; right: 0; z-index: 30; min-width: 160px; padding: 4px; border: 1px solid var(--border); border-radius: 8px; background: var(--popover); box-shadow: 0 8px 24px rgb(0 0 0 / 0.3); }
   .pm-item { display: flex; align-items: center; gap: 8px; width: 100%; padding: 6px 8px; border: 0; border-radius: 4px; background: none; text-align: left; cursor: pointer; }
   .pm-item:hover:not(:disabled) { background: var(--accent); } .pm-item:disabled { opacity: 0.5; cursor: default; }
   .pm-gap { display: inline-block; width: 14px; }
   .pm-note { margin: 4px 8px 2px; font-size: 11px; }
   ```

5. Run it and watch it pass: 在 `station-ui/` 下 `npx vitest run src/components/Work.test.tsx`，再跑 `npx tsc --noEmit`（`npm run check`）確認型別，與 `node ../scripts/css-dead.js src` 確認輸出裡沒有 `Work.css` 的列。
6. Commit: `feat(station-ui): work page shell — left column, task card, changes drawer, diff tab`。
## Coverage

| promise | task |
|---|---|
| 左欄 Sessions／TODO 切換；中央任務卡（任務、站別點、卡在哪、開始、耗時、$ 與占今日／本週、改的檔數、各站 gate 紀錄、「在 Desktop 開對話」）。 | Task 2（「在 Desktop 開對話」先做成複製 `claude --resume <id>`，見 notes） |
| 中央分頁：diff、Gate（站報告、選項 1–9、自由輸入＋麥克風、Ctrl+Enter、送出可復原、背景工作、白板）、派工（依 $ 排、最貴標亮、展開看 prompt 與步驟）、經過（時間軸＋攔截）、對話。 | Task 1（`WorkTab` 註冊表）、Task 2（分頁列與 diff 分頁）；Gate、派工、經過、對話的內容是 F2 組 |
| 右側改的檔抽屜：檔、+/−、點檔開 diff 分頁、「到檔案頁」。 | Task 2（「到檔案頁」帶 `project`、`scope=session:<id>`、`mode=diff`） |
| 面板選單：移到左／右／下、隱藏、放回預設位置；分隔線可拖；位置自動記住（寫 profile 機器層 `ui.*`，寬度只記 localStorage）。 | Task 1（store、`usePanel`、`PanelMenu`、`machineUi`、`saveUi`）、Task 2（分隔線與三個停靠位置）；`ui.*` 鍵與機器層限定是 F0 |
