---
status: design-intent
last_verified: 2026-11-18
---

# Station rework R — 設定頁改成 dashboard Implementation Plan

**Goal:** 設定頁照 `mockup-settings.html` 改成「要你做的事」一列、四塊 KPI、四張工具卡（手機配對、專案設定建議、已配對的手機、手機接上之後），F9「設定 → 配對」按一下就出 QR；窄螢幕四張卡用 K 的 `SegTabs` 分頁切換。
**Architecture:** 卡框、KPI 磚、要你做的事用 K 組 `Dash.tsx` 的 `ToolCard`／`KpiTile`／`AskBanner`。新的「專案設定建議」卡與它的資料（每個專案問一次 `GET /station/suggest`，算出跟推薦不同的題）放在 `ProfileSetup.tsx`，跟十題設定共用 `lib/profile-setup.ts`；`Settings.tsx` 的手機段改成 `usePhone` hook 加三個卡內元件，「看全部」是 `#/settings?view=profile|devices|peers`（K 的 `parseRoute` 對 `settings` 保留 `query`）。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`strict`）、Tailwind 4.3.5、lucide-react 1.72.0（`QrCode`、`ArrowLeft` 已確認在 `node_modules/lucide-react/dist/lucide-react.d.ts`）、vitest 5.1.0 + @testing-library/react 16.3.3 + jsdom 31.0.0（`station-ui/package.json`）。
**Spec:** [../../../.fankeel/build/task-20261118T051205/design.md](../../../.fankeel/build/task-20261118T051205/design.md)
**Planned at:** d33c7abd4

索引：[2026-11-18-station-rework-index.md](2026-11-18-station-rework-index.md)。本組用 `## 共用介面` 的 `station-ui/src/components/Dash.tsx`（`AskBanner`、`KpiTile`、`ToolCard`、`SegTabs`）與 `station-ui/src/lib/route.ts` `PageKey`（`'settings'`），都由 K 產出；本組不產出共用介面。mockup：`.fankeel/build/2026-11-18-station-rework/mockup-settings.html`。

## Global Constraints

- 本 repo 沒有 `CLAUDE.md`；慣例在 `CONTRIBUTING.md`，`station-ui/` 的規則取自 `.fankeel/map.md`（HEAD d33c7abd4 生成）與 `station-ui/` 本身。
- `station-ui/` 是 station v2 的原始碼，建置產物 `assets/station-v2/` 是 V 組的事；本組不跑 `npm run build`。
- 不加依賴：`station-ui/package.json` 的 devDependencies 是全部（`CONTRIBUTING.md:41`）。
- 測試：`cd station-ui && npx vitest run <file>`，只跑自己的測試檔；型別：`cd station-ui && npm run check`（`tsc --noEmit`，`strict: true`，`checkJs: false`，所以 `lib/model.js` 的 `agoLabel` 回傳照 JS 推斷）。
- 介面名照索引 `## 共用介面`，一字不改：`AskBanner(p: { items: { text: string; href?: string; action?: string }[]; empty?: string })`、`KpiTile(p: { label: string; value: string; sub?: string; tone?: 'ok' | 'warn' | 'bad'; emphasis?: boolean; spark?: number[] })`、`ToolCard(p: { title: string; count?: number; more?: string; block: string; children: ReactNode; scroll?: boolean })`、`SegTabs(p: { tabs: { key: string; label: string; count?: number }[]; active: string; onPick(key: string): void; block: string })`（只在 `max-width: 640px` 顯示，`data-block` 為 `block`）。K 的計畫裡 `ToolCard` 的 `more` 是「看全部」的 href，根是 `<section data-block={block} aria-label={title}>`，連結名「看全部：{title}」；`KpiTile` 根是 `role="group" aria-label={label}`；`AskBanner` 自己帶 `data-block="ask"`。
- 顏色只用 token，間距 4/8/16/24/32/48（`Settings.css:1` 檔頭）；觸控目標至少 44px（`@media (pointer: coarse)`、`pointer-coarse:h-11`）；只用邏輯屬性；使用者文字 `dir="auto"` 或 `<bdi>`。
- 檔頭註解繁體中文一到三行，說這檔是什麼；commit 訊息英文、`feat:` 前綴。
- 每次 fankeel 變更都要 bump 版本（功能 bump minor，`node scripts/version.js`），由 land 的主 session 做，不在本組任務內。

## Risks

- `Dash.tsx` 在 K 落地前不存在 — Task 1、Task 2、Task 3 — 開工先 `ls station-ui/src/components/Dash.tsx`；不在就停下回報「等 K 的 Dash.tsx」，不要自己造。
- `ToolCard` 沒有 `data-state` 也沒有 footer 槽：mockup 把 `data-state` 寫在卡上 — Task 1、Task 2 — 狀態寫在卡內第一個子元素（`[data-block="settings-pair"] [data-state]`），測試照這個選；「全部套用」放在卡身最底一列。
- `KpiTile` 不收 children，mockup 的語言 KPI 磚裡有三顆 radio — Task 2 — 語言磚畫成 `KpiTile`（現值）加緊接在下的 radio 列，包在 `data-block="settings-lang"` 裡；手機版不換成下拉。差異記在 notes 檔給 K。
- mockup 的配對卡要先按「產生配對 QR」才出 QR；伺服端已有一個還沒過期的代碼時，本組直接畫 QR（F9 的終點就是「QR 出現」），代碼沒有或過期才畫「產生配對 QR」 — Task 2 — 兩種都有測試。
- `#/settings?view=…` 靠 K 的 `parseRoute` 對 `settings` 保留 `query`（K 計畫 `if (head === 'settings') return to('settings');`，`to` 帶 `query`）— Task 2 — 測試用 `parseRoute('#/settings?view=profile')` 畫，K 若改了會直接紅。
- 專案設定建議一題可能寫好幾個鍵（「你的改動怎麼進 main？」寫 `worktree` 與 `land.integration`），只寫一個鍵會把設定拆成不一致 — Task 1 — 一題一列，套用時這題所有會變的鍵一起寫；列名與前後值取第一個會變的鍵。
- 套用之後 `reload()` 的新資料到之前，列還在 — Task 1 — 寫入中按鈕全 disabled；新資料一到 `suggestRows` 重算，列就消失。
- 舊測試靠 `data-block="phone-qr"`、`phone-devices`、`phone-peers`、`data-action="pair"` 與段落跳轉連結 — Task 2 — 用一段 `sed` 換名（列在步驟裡），只有形狀改了的五個測試整段換掉。
- 窄螢幕分頁用 K 的 `SegTabs`，`## 共用介面` 只給簽名，不保證分頁的 role、id 與鍵盤 — Task 3 — 本組只靠 `data-block="settings-tabs"` 與分頁字樣點擊，鍵盤與 `aria-selected` 歸 K 的測試；藏卡是本組的 `.st-panel:not([data-on])`，界線 `max-width: 640px` 跟 `SegTabs` 同一條。jsdom 不套 CSS，測試只斷言 `data-on`；看起來對不對由 verify 的 render 審查看 `?frame=phone`。

## Task 1: 專案設定建議卡（`suggestRows`、`useSuggest`、`SuggestCard`）

**Files:**
- Modify: `station-ui/src/components/ProfileSetup.tsx` — 加 `SugRow`、`suggestRows`、`useSuggest`、`SuggestCard`；`ProfileSetup` 本身不動
- Read: `station-ui/src/lib/profile-setup.ts` — `QUESTIONS`、`NAMES`、`startAnswers`、`visible`、`recOf`、`evidence`、`lab`、`cur`、`baseName`、`profilesOf`、`postProfile`、`Suggest`、`Profiles`
- Read: `station-ui/src/components/Dash.tsx` — `ToolCard`（K 產出）
- Read: `station-ui/src/lib/fetch.ts` — `getJson`、`Got`
- Read: `.fankeel/build/2026-11-18-station-rework/mockup-settings.html` — `settings-suggest` 的列（line 492–509）與三種狀態（line 745–761）
- Test: `station-ui/src/components/ProfileSetup.test.tsx`

**Interfaces:**
- Consumes: `ToolCard(p: { title: string; count?: number; more?: string; block: string; children: ReactNode; scroll?: boolean })`（K，`station-ui/src/components/Dash.tsx`）
- Produces: `export type SugRow = { dir: string; q: string; name: string; src: string; from: string; to: string; risk?: string; keys: { k: string; to: string }[] }`；`export function suggestRows(p: Profiles, dir: string, sug: Suggest | null): SugRow[]`；`export function useSuggest(data: StationData | null, nonce: string, reload: () => void): { rows: SugRow[] | null; why: string; busy: boolean; said: { ok: boolean; text: string } | null; projects: number; apply(pick: SugRow[]): Promise<void>; retry(): void }`；`export function SuggestCard(p: { s: ReturnType<typeof useSuggest> }): JSX.Element` — `ToolCard` `block="settings-suggest"`、`more="#/settings?view=profile"`，按鈕 `data-action="apply-suggestion"`、`data-action="apply-all-suggestions"`、`data-action="retry"`

**Flows:** F9

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. 開工先確認 K 已落地：

   ```sh
   ls station-ui/src/components/Dash.tsx
   ```

   不在就停下回報「等 K 的 Dash.tsx」。

2. Write the failing test. In `station-ui/src/components/ProfileSetup.test.tsx`, change the import on line 5 to:

   In `station-ui/src/components/ProfileSetup.test.tsx`, line 5:

   ```tsx
   import { ProfileSetup, SuggestCard, suggestRows, useSuggest } from './ProfileSetup';
   import { profilesOf } from '@/lib/profile-setup';
   ```

3. In `station-ui/src/components/ProfileSetup.test.tsx`, append after the closing `});` of `describe('ProfileSetup', …)` (end of file):

   In `station-ui/src/components/ProfileSetup.test.tsx`, at the end:

   ```tsx
   // 設定頁的「專案設定建議」卡（mockup-settings settings-suggest）：一題一列，套用寫那一題會變的每個鍵。
   const VALS = { worktree: 'false', 'land.integration': 'merge', 'land.push': 'false', guard: 'ask', 'dispatch.inflight': 8, 'stage.agents': 'survey,build,verify', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'gate.station': 'off', 'gate.away': 'hint' };
   const PQ = { ...DATA, profiles: { machine: { values: {} }, projects: { 'F:\\p': { values: VALS }, 'F:\\q': { values: { ...VALS, worktree: 'bounded', 'land.push': '' } } } } };
   const MERGE = { front: false, recs: { main: { o: 'merge', src: 'rec', v: { local: 41, pr: 0 } } }, commitFormat: null };
   function Card({ data, reload }: { data: unknown; reload(): void }) {
     return <SuggestCard s={useSuggest(data as never, 'n1', reload)} />;
   }
   describe('專案設定建議', () => {
     it('suggestRows: one row per question that moves, named by its first moving key, carrying every moving key of it', () => {
       const got = suggestRows(profilesOf(DATA as never), 'F:\\p', SUG as never);
       expect(got.map((r) => r.name)).toEqual(['開 worktree', '推不推遠端', '交出去的站', 'gate 頁等你']);
       expect(got[0]).toMatchObject({ dir: 'F:\\p', q: 'main', src: '依你的紀錄：git 本機 merge 41 次、PR 0 個', from: '不開', to: 'bounded 以上', keys: [{ k: 'worktree', to: 'bounded' }] });
       expect(got[1].src).toBe('作者推薦：commit 留在本機');
       expect(got[3].keys).toEqual([{ k: 'gate.station', to: 'off' }, { k: 'gate.away', to: 'hint' }]);
       expect(suggestRows(profilesOf(PQ as never), 'F:\\p', MERGE as never).map((r) => r.name)).toEqual(['開 worktree']);
     });
     it('the card lists them; 套用 writes one question to its project, 全部套用 one POST per project, each then reload()', async () => {
       serve({ '/station/suggest': [{ body: MERGE }], '/profile': [{ body: 'written\n' }] });
       const reload = vi.fn();
       const { container } = render(<Card data={PQ} reload={reload} />);
       await screen.findByText('依你的紀錄：git 本機 merge 41 次、PR 0 個');
       expect(screen.getByRole('link', { name: '看全部：專案設定建議' }).getAttribute('href')).toBe('#/settings?view=profile');
       fireEvent.click(screen.getByRole('button', { name: '套用「開 worktree」到 p' }));
       await waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
       fireEvent.click(container.querySelector('[data-action="apply-all-suggestions"]')!);
       await waitFor(() => expect(reload).toHaveBeenCalledTimes(2));
       expect(posts().map((c) => [c.body!.get('scope'), c.body!.get('project'), c.body!.getAll('key').join(','), c.body!.getAll('value').join(',')]))
         .toEqual([['project', 'F:\\p', 'worktree', 'bounded'], ['project', 'F:\\p', 'worktree', 'bounded'], ['project', 'F:\\q', 'land.push', 'false']]);
       expect(calls.filter((c) => c.url.startsWith('/station/suggest')).map((c) => c.url))
         .toEqual(['/station/suggest?project=' + encodeURIComponent('F:\\p'), '/station/suggest?project=' + encodeURIComponent('F:\\q')]);
     });
     it('a failed read says why with 再讀一次建議; nothing to change is the empty line; no data reads nothing', async () => {
       serve({ '/station/suggest': [{ status: 502, body: 'suggest timed out\n' }, { body: MERGE }] });
       const one = { ...PQ, profiles: { machine: { values: {} }, projects: { 'F:\\p': { values: { ...VALS, worktree: 'bounded' } } } } };
       const { container, unmount } = render(<Card data={one} reload={vi.fn()} />);
       await screen.findByText('讀不到建議：suggest timed out');
       fireEvent.click(screen.getByRole('button', { name: '再讀一次建議' }));
       await screen.findByText('1 個專案的設定都跟建議一樣。想逐題調整，按看全部。');
       expect(container.querySelector('[data-block="settings-suggest"] [data-state="empty"]')).not.toBeNull();
       unmount();
       calls = [];
       const none = render(<Card data={null} reload={vi.fn()} />);
       expect(none.container.querySelector('[data-block="settings-suggest"] [data-state="loading"]')).not.toBeNull();
       expect(calls).toHaveLength(0);
     });
   });
   ```

4. Run it and watch it fail:

   ```
   cd station-ui && npx vitest run src/components/ProfileSetup.test.tsx
   ```

   Expected: the three new tests fail (`suggestRows is not a function` / `SuggestCard` undefined); the twelve `ProfileSetup` tests still pass.

5. Write the implementation. In `station-ui/src/components/ProfileSetup.tsx`, replace lines 1–11 (the header comment through the `import type { Profiles, … }` line) with:

   In `station-ui/src/components/ProfileSetup.tsx`, lines 1–11:

   ```tsx
   // station-ui/src/components/ProfileSetup.tsx — 設定頁的專案設定：#/settings?view=profile 的十題（一次一個專案，
   // 「寫入 N 項改動」一次 POST /profile scope=project），與首頁那張「專案設定建議」卡（每個專案跟推薦不同的題，一題一列）。
   // 推薦都來自 GET /station/suggest；樣式用 Tailwind，本檔沒有 CSS 檔。
   import { useEffect, useMemo, useRef, useState } from 'react';
   import type { ReactNode } from 'react';
   import { Check, ChevronDown, ChevronRight, CircleAlert, CircleCheck, RefreshCw, TriangleAlert } from 'lucide-react';
   import { Button } from '@/components/ui/button';
   import { ToolCard } from '@/components/Dash';
   import { getJson } from '@/lib/fetch';
   import type { StationData } from '@/lib/route';
   import { AUTHOR, GROUPS, NAMES, QUESTIONS, baseName, changes, cur, evidence, lab, postProfile, profilesOf, projectFile, recOf, short, startAnswers, visible } from '@/lib/profile-setup';
   import type { Profiles, Question, Suggest } from '@/lib/profile-setup';
   ```

6. In `station-ui/src/components/ProfileSetup.tsx`, append at the end of the file (after `ProfileSetup`'s closing `}`):

   In `station-ui/src/components/ProfileSetup.tsx`, at the end:

   ```tsx
   export type SugRow = { dir: string; q: string; name: string; src: string; from: string; to: string; risk?: string; keys: { k: string; to: string }[] };
   /** 一個專案跟推薦不同的題：一題一列，名字與前後值取這題第一個會變的鍵；套用時這題會變的鍵一起寫，設定才不會拆得不一致。 */
   export function suggestRows(p: Profiles, dir: string, sug: Suggest | null): SugRow[] {
     const ans = startAnswers(sug);
     return visible(ans, sug).flatMap((q) => {
       const a = q.opts.find((x) => x.o === ans[q.id]);
       const keys = a && !a.input ? Object.entries(a.w).filter(([k, v]) => cur(p, dir, k) !== v).map(([k, to]) => ({ k, to })) : [];
       if (!a || !keys.length) return [];
       const r = recOf(q, sug);
       const src = r.src === 'rec' ? evidence(q, r).trim().replace(/^依據：(紀錄：)?/, '依你的紀錄：').replace(/。$/, '') : '作者推薦：' + a.e;
       const k = keys[0].k;
       return [{ dir, q: q.id, name: NAMES[k] ?? k, src, from: lab(k, cur(p, dir, k)), to: lab(k, keys[0].to), risk: a.risk, keys }];
     });
   }

   /** 每個登錄的專案各問一次 GET /station/suggest；套用時一個專案一次 POST /profile scope=project，全寫完才叫 reload()。 */
   export function useSuggest(data: StationData | null, nonce: string, reload: () => void) {
     const p = useMemo(() => profilesOf(data), [data]);
     const key = Object.keys(p.projects).join('\n');
     const ready = data != null;
     const [sugs, setSugs] = useState<Record<string, Suggest> | null>(null);
     const [why, setWhy] = useState('');
     const [tick, setTick] = useState(0);
     const [busy, setBusy] = useState(false);
     const [said, setSaid] = useState<{ ok: boolean; text: string } | null>(null);
     useEffect(() => {
       if (!ready) return;
       const dirs = key ? key.split('\n') : [];
       let live = true;
       setSugs(null);
       setWhy('');
       void Promise.all(dirs.map((d) => getJson<Suggest>('/station/suggest?project=' + encodeURIComponent(d)))).then((got) => {
         if (!live) return;
         const out: Record<string, Suggest> = {};
         for (const [i, g] of got.entries()) {
           if (!g.ok) { setWhy(g.why); return; }
           out[dirs[i]] = g.data;
         }
         setSugs(out);
       });
       return () => { live = false; };
     }, [ready, key, tick]);
     const rows = useMemo(() => (sugs ? Object.keys(sugs).flatMap((d) => suggestRows(p, d, sugs[d])) : null), [p, sugs]);
     const apply = async (pick: SugRow[]) => {
       if (!nonce || busy || !pick.length) return;
       setBusy(true);
       const by = new Map<string, { k: string; to: string }[]>();
       for (const x of pick) by.set(x.dir, [...(by.get(x.dir) ?? []), ...x.keys]);
       for (const [dir, keys] of by) {
         const got = await postProfile('project', dir, keys, nonce);
         if (!got.ok) { setSaid({ ok: false, text: '沒套用：' + got.why }); setBusy(false); return; }
       }
       setSaid({ ok: true, text: '已套用 ' + pick.length + ' 項，下一個任務照新的跑' });
       setBusy(false);
       reload();
     };
     return { rows, why, busy, said, projects: key ? key.split('\n').length : 0, apply, retry: () => setTick((t) => t + 1) };
   }

   const ROW_BTN = 'min-h-11 h-auto whitespace-normal sm:min-h-10';
   /** mockup-settings settings-suggest：最多 5 列，其餘在「看全部」（#/settings?view=profile 的十題）。 */
   export function SuggestCard({ s }: { s: ReturnType<typeof useSuggest> }) {
     const { rows } = s;
     return (
       <ToolCard title="專案設定建議" count={rows?.length} more="#/settings?view=profile" block="settings-suggest" scroll>
         {s.why ? (
           <div data-state="error" role="alert" className="flex flex-col items-start gap-2">
             <p className="m-0 flex items-center gap-2 font-medium"><CircleAlert className="size-4 shrink-0 text-destructive" aria-hidden="true" />讀不到建議：{s.why}</p>
             <p className={MUTED + ' m-0'}>專案設定還是能逐題改，只是每題先選作者推薦。再讀一次，或按看全部逐題設定。</p>
             <Button variant="outline" size="sm" className={ROW_BTN} data-action="retry" onClick={s.retry}><RefreshCw aria-hidden="true" />再讀一次建議</Button>
           </div>
         ) : !rows ? <div data-state="loading" aria-busy="true" className="h-11 rounded-md bg-muted"><span className="sr-only">讀取中</span></div>
           : !rows.length ? <p data-state="empty" className={MUTED + ' m-0'}>{s.projects} 個專案的設定都跟建議一樣。想逐題調整，按看全部。</p> : (
             <>
               <ul className="m-0 flex list-none flex-col divide-y p-0" aria-label="跟建議不同的專案設定">{rows.slice(0, 5).map((x) => (
                 <li key={x.dir + ' ' + x.q} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-2">
                   <span className="flex min-w-0 flex-col gap-1">
                     <span className="flex flex-wrap items-center gap-2"><bdi className="font-medium">{x.name}</bdi>{x.risk ? <span className={TAG}><TriangleAlert aria-hidden="true" />{x.risk}</span> : null}</span>
                     <span className="flex flex-wrap gap-x-2 text-xs text-muted-foreground"><span dir="auto" className="[overflow-wrap:anywhere]">{baseName(x.dir)}</span><span>{x.src}</span></span>
                     <span className="text-[13px]"><span className="text-muted-foreground">{x.from}</span><span aria-hidden="true"> → </span><span className="sr-only">改成</span><b>{x.to}</b></span>
                   </span>
                   <Button variant="outline" size="sm" className={ROW_BTN} data-action="apply-suggestion" disabled={s.busy} onClick={() => void s.apply([x])}>套用<span className="sr-only">「{x.name}」到 {baseName(x.dir)}</span></Button>
                 </li>))}</ul>
               <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-2">
                 <span className={MUTED}>寫進各專案的 <code>.fankeel/profile.json</code>，下一個任務照新的跑</span>
                 <Button variant="outline" size="sm" className={ROW_BTN + ' ms-auto'} data-action="apply-all-suggestions" disabled={s.busy} onClick={() => void s.apply(rows)}>全部套用 <span className="tabular-nums">{rows.length}</span> 項</Button>
               </div>
             </>
           )}
         {s.said ? <p className={'m-0 text-[13px] ' + (s.said.ok ? 'text-[var(--sd-ok)]' : 'text-destructive')} role="status">{s.said.text}</p> : null}
       </ToolCard>
     );
   }
   ```

7. Run it and watch it pass, then the type check:

   ```
   cd station-ui && npx vitest run src/components/ProfileSetup.test.tsx && npm run check
   ```

   Expected: 15 tests pass; `tsc` prints nothing.

8. Commit:

   ```
   git add station-ui/src/components/ProfileSetup.tsx station-ui/src/components/ProfileSetup.test.tsx
   git commit -m "feat: station settings — project suggestion card, one row per question"
   ```

## Task 2: 設定頁 dashboard：要你做的事、KPI、配對／手機／接上之後三張卡、看全部的 view

**Files:**
- Modify: `station-ui/src/components/Settings.tsx` — 手機段改成 `usePhone` hook；`PairCard`／`PairState`／`DevList`／`MoreCard`／`LangTile`；`Settings` 畫 `AskBanner`、四塊 `KpiTile`、四張卡，`?view=profile|devices|peers` 畫看全部
- Read: `station-ui/src/components/Dash.tsx` — `AskBanner`、`KpiTile`、`ToolCard`（K 產出）
- Read: `station-ui/src/lib/route.ts` — `PageProps`、`parseRoute`（K 改過的版本；`settings` 保留 `query`）
- Read: `station-ui/src/lib/settings.ts` — `clock`、`holdOk`、`machineOf`、`mval`、`newDevice`、`peersOf`、`saveMachine`、`Device`、`Peer`、`Remote`、`MachineKey`
- Read: `station-ui/src/lib/profile-setup.ts` — `baseName`
- Read: `station-ui/src/lib/fetch.ts` — `getJson`、`postForm`
- Read: `station-ui/src/lib/model.js` — `agoLabel`（`ms` → `'3 分前'`／`null`）、`dayOf`
- Read: `.fankeel/build/2026-11-18-station-rework/mockup-settings.html` — 桌機框 line 432–544、狀態 line 700–744
- Test: `station-ui/src/components/Settings.test.tsx`

**Interfaces:**
- Consumes: `AskBanner`、`KpiTile`、`ToolCard`（K，形狀見 Global Constraints）；`PageProps`（K，`route.query`）；Task 1 的 `SuggestCard(p: { s: ReturnType<typeof useSuggest> })`、`useSuggest(data: StationData | null, nonce: string, reload: () => void)` 其回傳的 `rows: SugRow[] | null`、`projects: number`，與 `SugRow.dir`
- Produces: `export function Settings(p: PageProps): JSX.Element`（名字不變，App 照舊 import）；頁內 `data-block`：`settings-page`／`settings-view`、`settings-todo`、`settings-kpi`、`settings-lang`、`settings-pair`、`settings-suggest`、`settings-devices`、`settings-phone-more`、`settings-peers`；`data-action`：`remote-switch`、`pair-phone`、`new-qr`、`copy-url`、`revoke`、`undo-revoke`、`retry`、`open-peers`、`peer-pair`；配對卡的狀態 `[data-block="settings-pair"] [data-state]` 是 `loading | empty | error | idle | qr | paired`。Task 3 用 `Settings` 裡的 `ph`、`sg`、`devs`、`rows`、`peers`、`PairCard`、`SuggestCard`、`DevList`、`MoreCard`、`Hold` 這些名字。

**Flows:** F9

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. 開工先確認 K 與 Task 1 都已落地：

   ```sh
   ls station-ui/src/components/Dash.tsx && grep -n "export function SuggestCard" station-ui/src/components/ProfileSetup.tsx
   ```

2. Rename what the old tests select, then point the five other-computer tests at `view=peers`. Line numbers are the file at d33c7abd4; `sed` addresses input lines, so the deletes do not shift the others:

   ```sh
   cd station-ui && sed -i \
     -e '153s/"phone-qr"\]/"settings-pair"] [data-state]/' \
     -e '170s/"phone-qr"\]/"settings-pair"] [data-state]/' \
     -e '182s/"phone-qr"\]/"settings-pair"] [data-state]/' \
     -e '107s/draw()/atPeers()/' -e '118s/draw()/atPeers()/' -e '349s/draw()/atPeers()/' -e '358s/draw()/atPeers()/' -e '364s/draw()/atPeers()/' \
     -e '350d' -e '359d' \
     -e 's/"phone-qr"/"settings-pair"/g' \
     -e 's/"phone-devices"\] h3/"settings-devices"] [data-focus]/g' \
     -e 's/"phone-devices"/"settings-devices"/g' \
     -e 's/"phone-peers"/"settings-peers"/g' \
     -e 's/data-action="pair"\]/data-action="new-qr"]/g' \
     -e "s/toBe('pair')/toBe('new-qr')/g" \
     -e 's/不設：站頁照瀏覽器，面板中文/跟瀏覽器/g' \
     src/components/Settings.test.tsx
   ```

3. In `station-ui/src/components/Settings.test.tsx`, replace lines 1–16 (header and the `vi.mock` block) with — the mock keeps the real `SuggestCard` and `useSuggest`:

   In `station-ui/src/components/Settings.test.tsx`, lines 1–16:

   ```tsx
   // station-ui/src/components/Settings.test.tsx — 設定頁（F9，mockup-settings.html）：要你做的事、KPI、四張卡；配對手機到
   // 「已配對」、解除配對 8 秒可復原、機器設定改了就存、看全部的 view（profile、devices、peers）、這頁沒有 prose 編輯器。
   import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
   import { afterEach, describe, expect, it, vi } from 'vitest';
   import { Settings } from './Settings';
   import { parseRoute } from '@/lib/route';
   import type { PageProps } from '@/lib/route';

   // ProfileSetup（十題）換成替身；同檔的 SuggestCard、useSuggest 用真的。
   vi.mock('@/components/ProfileSetup', async (importOriginal) => {
     const { createElement: h } = await import('react');
     return {
       ...(await importOriginal<typeof import('./ProfileSetup')>()),
       ProfileSetup: (p: { data: { nonce?: string } | null; nonce?: string; reload(): void }) =>
         h('div', { 'data-block': 'profile-stub', id: 'st-profile' }, h('span', null, 'nonce=' + p.nonce + ' data=' + (p.data?.nonce ?? 'none')), h('button', { type: 'button', onClick: p.reload }, 'stub-reload')),
     };
   });
   ```

4. In `station-ui/src/components/Settings.test.tsx`, directly after the `const draw = …` line, add:

   In `station-ui/src/components/Settings.test.tsx`, after `const draw`:

   ```tsx
   const at = (view: string, over: Partial<PageProps> = {}) => draw({ route: parseRoute('#/settings?view=' + view), ...over });
   const atPeers = () => at('peers');
   const stateOf = (c: HTMLElement, block: string) => c.querySelector('[data-block="' + block + '"] [data-state]')?.getAttribute('data-state');
   ```

5. In `station-ui/src/components/Settings.test.tsx`, replace five whole tests — `it('the project section is J2 ProfileSetup …')`, `it('no paired phone draws the empty list with 0 支' …)`, `it('a QR past its until says 已過期 …')`, `it('an answer without a code draws no QR image …')` and `it('the section links scroll to their section …')` — each from its `it(` line through its closing `});`, by these, in the place of the first one:

   In `station-ui/src/components/Settings.test.tsx`, replacing those five tests:

   ```tsx
     it('the page is the ask line, four KPI tiles and four cards in the mockup order, with no ProfileSetup on it', async () => {
       serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }] });
       const { container } = draw();
       await screen.findByText('K7Q4MZ2P');
       const order = [...container.querySelectorAll('[data-block="settings-todo"], [data-block="settings-kpi"], [data-block="settings-pair"], [data-block="settings-suggest"], [data-block="settings-devices"], [data-block="settings-phone-more"]')].map((e) => e.getAttribute('data-block'));
       expect(order).toEqual(['settings-todo', 'settings-kpi', 'settings-pair', 'settings-suggest', 'settings-devices', 'settings-phone-more']);
       expect(container.querySelector('[data-block="profile-stub"]')).toBeNull();
       await waitFor(() => expect(container.querySelector('[data-block="settings-todo"]')!.textContent).toContain('沒有要你處理的。手機遠端開著、已配對 1 支；0 個專案的設定都跟建議一樣。'));
       const kpi = container.querySelector('[data-block="settings-kpi"]')!;
       expect([...kpi.querySelectorAll('[role="group"]')].map((g) => g.getAttribute('aria-label'))).toEqual(['手機遠端', '已配對的手機', '介面語言', '專案設定建議']);
       await waitFor(() => expect(kpi.textContent).toContain('已連上 Tailscale · tailnet 上 1 台電腦'));
       expect(screen.getByRole('link', { name: '看全部：已配對的手機' }).getAttribute('href')).toBe('#/settings?view=devices');
       expect(container.querySelector('[data-action="open-peers"]')!.getAttribute('href')).toBe('#/settings?view=peers');
     });
     it('suggestions waiting put a line in 要你做的事 and a count on the KPI tile', async () => {
       const data = { ...DATA, profiles: { ...DATA.profiles, projects: { 'F:\\p': { values: { worktree: 'false' } } } } };
       serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }], '/station/suggest': [{ body: { front: false, recs: {}, commitFormat: null } }] });
       const { container } = draw({ data });
       await waitFor(() => expect(container.querySelector('[data-block="settings-todo"]')!.textContent).toContain('7 項專案設定建議等你套用，在 p'));
       expect(container.querySelector('[data-block="settings-kpi"]')!.textContent).toContain('7 項');
     });
     it('看全部 at view=profile is J2 ProfileSetup with data, nonce and reload, a link back, and no cards', async () => {
       serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }] });
       const reload = vi.fn();
       const { container } = at('profile', { reload });
       expect(screen.getByText('nonce=n1 data=n1')).toBeTruthy();
       fireEvent.click(screen.getByRole('button', { name: 'stub-reload' }));
       expect(reload).toHaveBeenCalledTimes(1);
       expect(screen.getByRole('link', { name: '回設定' }).getAttribute('href')).toBe('#/settings');
       expect(container.querySelector('[data-block="settings-pair"], [data-block="settings-kpi"]')).toBeNull();
     });
     it('the devices card lists five phones; 看全部 at view=devices lists every one', async () => {
       const seven = Array.from({ length: 7 }, (_, i) => DEV('d' + i, 'Phone ' + i));
       serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, devices: seven } }] });
       const { container, unmount } = draw();
       await screen.findByText('Phone 0');
       expect(container.querySelectorAll('[data-block="settings-devices"] .st-dev')).toHaveLength(5);
       unmount();
       const all = at('devices');
       await screen.findByText('Phone 6');
       expect(all.container.querySelectorAll('[data-block="settings-devices"] .st-dev')).toHaveLength(7);
     });
     it('no paired phone draws the empty list with 0 支', async () => {
       serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, devices: [] } }] });
       const { container } = draw();
       await screen.findByText('還沒有配對的手機。');
       expect(stateOf(container, 'settings-devices')).toBe('empty');
       expect(container.querySelector('[data-block="settings-kpi"]')!.textContent).toContain('0 支');
     });
     it('a QR past its until goes back to 產生配對 QR and says when the old one ran out', async () => {
       serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, until: Date.now() - 1000 } }] });
       const { container } = draw();
       await screen.findByText(/失效了/);
       expect(stateOf(container, 'settings-pair')).toBe('idle');
       expect(screen.queryByText('K7Q4MZ2P')).toBeNull();
       expect(container.querySelector('[data-action="pair-phone"]')).not.toBeNull();
     });
     it('F9: with no code the card waits on 產生配對 QR; data-action="pair-phone" mints one and the QR appears', async () => {
       serve({ ...NOPEERS, '/station/remote': [{ body: { ...REMOTE, code: null } }, { body: REMOTE }], '/station/remote/code': [{ status: 201, body: {} }] });
       const { container } = draw();
       await screen.findByText('還沒有產生 QR');
       expect(container.querySelector('[data-block="settings-pair"] img')).toBeNull();
       fireEvent.click(container.querySelector('[data-action="pair-phone"]')!);
       await screen.findByText('K7Q4MZ2P');
       expect(container.querySelector('[data-block="settings-pair"] img')?.getAttribute('src')).toBe('/station/remote/qr.svg?c=K7Q4MZ2P');
       expect(posts('/station/remote/code').map((b) => b.get('nonce'))).toEqual(['n1']);
       await waitFor(() => expect(document.activeElement?.getAttribute('data-action')).toBe('new-qr'));
     });
   ```

6. Run it and watch it fail:

   ```
   cd station-ui && npx vitest run src/components/Settings.test.tsx
   ```

   Expected: the new and renamed tests fail (no `settings-pair` block, no `atPeers` view); the hold, language and revoke-timer tests may still pass.

7. Write the implementation. Edit `station-ui/src/components/Settings.tsx` bottom-up, so every line number below is the file at d33c7abd4. First replace lines 368–410 (`const LANGS = …` through the end of the file) with:

   In `station-ui/src/components/Settings.tsx`, lines 368–410:

   ```tsx
   const LANGS = [['zh', '中文'], ['en', 'English'], ['', '跟瀏覽器']] as const;
   /** mockup 的語言 KPI 磚：KpiTile 不收 children，現值是磚，三顆 radio 緊接在下。 */
   function LangTile({ value, say, save }: { value: string; say?: Say; save: Save }) {
     return (
       <div data-block="settings-lang" className="st-kpi-lang">
         <KpiTile label="介面語言" value={LANGS.find(([v]) => v === value)?.[1] ?? value} sub="存在這台機器" />
         <fieldset className="st-seg" aria-label="介面語言" aria-describedby="lang-help">
           {LANGS.map(([v, label]) => (
             <label key={v} className="st-chip"><input type="radio" name="uilang" value={v} checked={value === v} onChange={() => save('ui.lang', v, label)} />{label}</label>
           ))}
         </fieldset>
         <span id="lang-help" className="sr-only">監控站和面板都照這裡，改了就存進這台機器；跟右上角的語言是同一個設定。</span>
         <Saved say={say} />
       </div>
     );
   }

   function MoreCard({ peers, hold }: { peers: Peer[] | null; hold: ReactNode }) {
     return (
       <ToolCard title="手機接上之後" count={2} more={viewHref('peers')} block="settings-phone-more">
         {hold}
         <div className="st-peer-row">
           <Monitor className="size-4 st-dev-ic" aria-hidden="true" />
           <span className="st-dev-text"><span className="st-dev-name">另一台電腦的監控站</span>
             <span className="st-dev-meta">{peers ? 'tailnet 上 ' + peers.length + ' 台 · ' + peers.filter((x) => x.paired).length + ' 台已配對' : '手機遠端打開、Tailscale 連上之後才找得到'}</span></span>
           <a href={viewHref('peers')} data-action="open-peers" className="st-link">配對另一台</a>
         </div>
       </ToolCard>
     );
   }

   export function Settings({ data, now, route, reload }: PageProps) {
     const m = useMemo(() => machineOf(data), [data]);
     const nonce = typeof data?.nonce === 'string' ? data.nonce : '';
     const { say, held, save } = useMachineSave(nonce, m);
     const machine = (k: MachineKey) => held[k] ?? mval(m, k);
     const root = useRef<HTMLDivElement>(null);
     const ph = usePhone(nonce, root);
     const sg = useSuggest(data, nonce, reload);
     const view = (Object.keys(VIEWS) as View[]).find((k) => k === route.query.get('view')) ?? null;
     const serving = Boolean(ph.r?.on && ph.r.active);
     const [peers, setPeers] = useState<Peer[] | null>(null);
     // 卡上「另一台電腦的監控站」只要台數；完整清單與配對在 view=peers，那裡的 Peers 自己讀。
     useEffect(() => {
       setPeers(null);
       if (view || !serving) return;
       let live = true;
       void getJson<unknown>('/station/mobile.json').then((g) => { if (live && g.ok) setPeers(peersOf(g.data)); });
       return () => { live = false; };
     }, [view, serving]);
     const said = ph.said ? <p className="st-err" role="alert"><CircleAlert className="size-4 shrink-0" aria-hidden="true" />{ph.said}</p> : null;
     if (view) {
       return (
         <div ref={root} data-block="settings-view" className="st-page">
           <a href="#/settings" className="st-back"><ArrowLeft className="size-4" aria-hidden="true" />回設定</a>
           <h1 className="st-h1">{VIEWS[view]}</h1>
           {said}
           {view === 'profile' ? <ProfileSetup data={data} nonce={nonce || undefined} reload={reload} />
             : view === 'peers' ? <Peers nonce={nonce} />
             : <div data-block="settings-devices"><DevList ph={ph} now={now} all /></div>}
         </div>
       );
     }
     const r = ph.r;
     const devs = r?.devices ?? null;
     const seen = devs ? Math.max(0, ...devs.map((d) => d.seen)) : 0;
     const rows = sg.rows;
     const where = rows ? [...new Set(rows.map((x) => baseName(x.dir)))] : [];
     const items = [
       ...(r?.on && !r.active ? [{ text: 'Tailscale 沒有替監控站開門，手機連不進來' }] : []),
       ...(rows?.length ? [{ text: rows.length + ' 項專案設定建議等你套用，在 ' + where.join('、'), href: viewHref('profile') }] : []),
     ];
     const fine = [r ? (r.on ? '手機遠端開著、已配對 ' + r.devices.length + ' 支' : '手機遠端關著') : '', rows ? sg.projects + ' 個專案的設定都跟建議一樣' : ''].filter(Boolean);
     return (
       <div ref={root} data-block="settings-page" className="st-page">
         <h1 className="sr-only">設定</h1>
         <div data-block="settings-todo"><AskBanner items={items} empty={'沒有要你處理的。' + (fine.length ? fine.join('；') + '。' : '')} /></div>
         <div data-block="settings-kpi" className="st-kpis">
           <KpiTile label="手機遠端" value={!r ? '—' : r.on ? '開' : '關'} tone={r?.on ? (r.active ? 'ok' : 'warn') : undefined}
             sub={!r ? undefined : !r.on ? '只在這台電腦看得到' : !r.active ? 'Tailscale 沒有開門' : '已連上 Tailscale' + (peers ? ' · tailnet 上 ' + (peers.length + 1) + ' 台電腦' : '')} />
           <KpiTile label="已配對的手機" value={devs ? devs.length + ' 支' : '—'} sub={seen > 0 ? '最後連線 ' + (agoLabel(now - seen) || '—') : undefined} />
           <LangTile value={machine('ui.lang')} say={say['ui.lang']} save={save} />
           <KpiTile label="專案設定建議" value={rows ? rows.length + ' 項' : '—'} tone={rows?.length ? 'warn' : undefined} sub={rows?.length ? '在 ' + where.length + ' 個專案' : undefined} />
         </div>
         {said}
         <div className="st-cards">
           <PairCard ph={ph} now={now} />
           <SuggestCard s={sg} />
           <ToolCard title="已配對的手機" count={devs?.length} more={viewHref('devices')} block="settings-devices" scroll><DevList ph={ph} now={now} /></ToolCard>
           <MoreCard peers={peers} hold={<Hold value={machine('phone.hold')} say={say['phone.hold']} save={save} />} />
         </div>
       </div>
     );
   }
   ```

8. In `station-ui/src/components/Settings.tsx`, the old `Phone` component (lines 247–366) becomes the `usePhone` hook. Replace lines 342–365 (`const on = Boolean(r?.on);` through the `);` that closes its `return (`) with the hook's return, and add the type after the closing `}` on line 366:

   In `station-ui/src/components/Settings.tsx`, lines 342–366:

   ```tsx
     return { r, why, said, done, busy, copied, gone, fresh, toggle, pair, copy, revoke, undo };
   }
   type Phone = ReturnType<typeof usePhone>;
   ```

9. In `station-ui/src/components/Settings.tsx`, inside the same function: line 307 `want.current = { action: 'pair' };` becomes the first line below (the focus lands on the new card's 換一個 QR); line 265's selector becomes the second; delete line 259 (`const root = useRef<HTMLElement>(null);`); and line 247 (`function Phone({ nonce, now, hold }: …) {`) becomes the last two lines:

   In `station-ui/src/components/Settings.tsx`, lines 307, 265, 259 and 247:

   ```tsx
       want.current = { action: 'new-qr' };
       const el = w === 'devices' ? root.current?.querySelector<HTMLElement>('[data-block="settings-devices"] [data-focus]')
   /** 手機遠端：GET /station/remote、配對代碼（「產生配對 QR」與「換一個 QR」同一個動作）、等手機掃描、解除配對 8 秒可復原。 */
   function usePhone(nonce: string, root: RefObject<HTMLElement | null>) {
   ```

10. In `station-ui/src/components/Settings.tsx`, `Peers` is now the whole of `view=peers`, not a fold: line 243 (the closing details tag) becomes the closing section tag, and lines 213–215 (the opening details tag with data-block phone-peers, through the end of its summary) become:

    In `station-ui/src/components/Settings.tsx`, lines 213–215:

    ```tsx
        <section data-block="settings-peers" className="st-peers" aria-label="另一台電腦的監控站">
          <p className="st-help">讓這台的手機頁也列出那台的 session · tailnet 上 <span className="tabular-nums">{rows ? rows.length : '—'}</span> 台</p>
    ```

11. In `station-ui/src/components/Settings.tsx`, `Hold` lines 177–178 (the `<legend>` and the help `<p>`) become:

    In `station-ui/src/components/Settings.tsx`, lines 177–178:

    ```tsx
          <legend className="st-legend">每回合等你多久</legend>
          <p className="st-help" id="hold-help">手機接上 session 時，每回合結束等手機的下一句最多這麼久；逾時就把 session 交還電腦。改了就存進這台機器。</p>
    ```

12. In `station-ui/src/components/Settings.tsx`, replace `Devices` (lines 135–163, `type DevProps = …` through its closing `}`) with `DevList` — the wrapper with `data-focus` is where focus goes when a revoke lands, so it is drawn in the empty state too:

    In `station-ui/src/components/Settings.tsx`, lines 135–163:

    ```tsx
    function DevList({ ph, now, all }: { ph: Phone; now: number; all?: boolean }) {
      const { r, why, done, gone } = ph;
      const list = r ? r.devices : null;
      if (!list && why) {
        return (
          <div data-state="error" role="alert" className="st-empty"><p className="st-err-h"><CircleAlert className="size-4" aria-hidden="true" /><b>讀不到已配對的手機</b></p>
            <p className="st-help">serve 沒有回應 GET /station/remote（{why}）。已配對的手機不受影響，照樣連得上。</p>
            <Button variant="outline" size="sm" className="self-start" data-action="retry" onClick={() => void ph.fresh()}><RefreshCw aria-hidden="true" />重新讀取已配對的手機</Button></div>
        );
      }
      if (!list) return <div data-state="loading" aria-busy="true" className="st-sk st-sk-row"><span className="sr-only">讀取中</span></div>;
      return (
        <div className="st-devs" tabIndex={-1} data-focus="" aria-label="已配對的手機">
          {!list.length ? (
            <div data-state="empty" className="st-empty"><p>還沒有配對的手機。</p><p className="text-muted-foreground">按「產生配對 QR」，用手機掃，配好的手機會列在這裡，之後隨時能解除。</p></div>
          ) : (
            <ul className="st-dev-list">{(all ? list : list.slice(0, MAX)).map((d) => (
              <li key={d.id} className="st-dev">
                <Smartphone className="size-4 st-dev-ic" aria-hidden="true" />
                <span className="st-dev-text"><span className="st-dev-name" dir="auto">{d.name}{d.id === done?.id ? <> <span className="st-dev-new">剛配好</span></> : null}</span>
                  <span className="st-dev-meta">配對於 <span className="tabular-nums">{dayOf(d.paired)}</span> · 最後連線 <span className="tabular-nums">{(d.seen > 0 && agoLabel(now - d.seen)) || '—'}</span></span></span>
                {gone.includes(d.id) ? (
                  <span className="st-dev-gone" role="status"><span>已解除配對 <bdi>{d.name}</bdi>，8 秒內可以復原</span>
                    <Button variant="outline" size="sm" data-action="undo-revoke" data-id={d.id} onClick={() => ph.undo(d.id)}>復原配對 <bdi>{d.name}</bdi></Button></span>
                ) : (
                  <Button variant="outline" size="sm" className="st-dev-btn" data-action="revoke" data-id={d.id} aria-label={'解除配對「' + d.name + '」（配對於 ' + dayOf(d.paired) + '）'} onClick={() => ph.revoke(d.id)}>
                    <span>解除配對「<bdi>{d.name}</bdi>」</span></Button>
                )}
              </li>))}</ul>
          )}
        </div>
      );
    }
    ```

13. In `station-ui/src/components/Settings.tsx`, replace lines 48–133 (the `// 這頁的路由在 hash 裡…` comment and `jump`, `type Card`, and `PairCard`) with the card and its states. The switch row is drawn in every state, disabled until `/station/remote` answers:

    In `station-ui/src/components/Settings.tsx`, lines 48–133:

    ```tsx
    function PairCard({ ph, now }: { ph: Phone; now: number }) {
      const { r, busy } = ph;
      const on = Boolean(r?.on);
      return (
        <ToolCard title="手機配對" block="settings-pair">
          <div className="st-remote">
            <label className="st-switch"><span>手機遠端</span>
              <input type="checkbox" role="switch" data-action="remote-switch" checked={on} disabled={!r || busy === 'switch'} aria-busy={busy === 'switch' || undefined} onChange={(e) => void ph.toggle(e.target.checked)} />
              <span className="st-switch-word" aria-hidden="true">{on ? '開' : '關'}</span></label>
            {r?.on && r.active ? <span className="st-badge st-badge-ok"><CircleCheck className="size-4" aria-hidden="true" />Tailscale 已連上</span> : null}
          </div>
          <PairState ph={ph} now={now} />
        </ToolCard>
      );
    }

    function PairState({ ph, now }: { ph: Phone; now: number }) {
      const { r, why, done, busy } = ph;
      const mint = (action: 'pair-phone' | 'new-qr', text: string) => (
        <Button variant={action === 'pair-phone' ? 'default' : 'outline'} size="sm" data-action={action} disabled={busy === 'pair'} aria-busy={busy === 'pair' || undefined} onClick={() => void ph.pair()}>
          {action === 'pair-phone' ? <QrCode aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}{text}</Button>
      );
      if (!r && why) {
        return (
          <div data-state="error" role="alert" className="st-off"><p className="st-pair-h">讀不到手機遠端的狀態：{why}</p><p className="st-help">確認 station serve 還在跑，再讀一次。</p>
            <Button variant="outline" size="sm" className="self-start" data-action="retry" onClick={() => void ph.fresh()}><RefreshCw aria-hidden="true" />再讀一次手機遠端</Button></div>
        );
      }
      if (!r) return <div data-state="loading" aria-busy="true" className="st-pair"><div className="st-qr st-sk" /><span className="sr-only">讀取手機遠端的狀態</span></div>;
      if (!r.on) {
        return (
          <div data-state="empty" className="st-off">
            <h3 className="st-pair-h">手機遠端關著</h3>
            <p>只在這台電腦看得到（127.0.0.1）</p>
            <p className="st-help">打開之後，同一個 tailnet 裡的手機能開手機頁 /m，在外面看概覽、回 gate。</p>
            <h4 className="st-h4">開之前要先完成</h4>
            <ul className="st-need"><li>這台電腦與手機都裝好 Tailscale，並登入同一個帳號。</li><li>在 tailnet 的 admin console 打開 MagicDNS 與 HTTPS 憑證。</li></ul>
            <p className="st-help">兩項都好了，打開上面的開關，這裡就換成「產生配對 QR」。</p>
          </div>
        );
      }
      if (!r.active) {
        return (
          <div data-state="error" className="st-off">
            <p className="st-err-h"><CircleAlert className="size-4" aria-hidden="true" /><b>Tailscale 沒有替監控站開門</b></p>
            {r.warning ? <p className="st-help">{r.warning}</p> : null}
            <p className="st-help">手機連不進來。確認這台電腦的 Tailscale 開著、<code>tailscale serve</code> 指到監控站，再重新檢查。</p>
            <Button variant="outline" size="sm" className="self-start" data-action="retry" onClick={() => void ph.fresh()}><RefreshCw aria-hidden="true" />重新檢查 Tailscale</Button>
          </div>
        );
      }
      if (done) {
        return (
          <div data-state="paired" className="st-pair">
            <div className="st-qr st-qr-done" role="img" aria-label={'已配對 ' + done.name}><CircleCheck className="st-done-ic" aria-hidden="true" /><b>已配對</b><span dir="auto">{done.name}</span></div>
            <div className="st-pair-body">
              <p className="st-pair-meta" role="status"><span className="tabular-nums">{clock(done.paired)}</span> 配好；這個 QR 已經用掉</p>
              <h3 className="st-pair-h" dir="auto">{done.name + ' 已配對，可以在手機開 /m'}</h3>
              <div className="st-pair-foot">{mint('new-qr', '再配一支手機')}</div>
            </div>
          </div>
        );
      }
      const expired = r.until != null && now > r.until;
      if (!r.code || expired) {
        return (
          <div data-state="idle" className="st-pair">
            <div className="st-qr st-qr-slot">產生之後，QR 會出現在這裡</div>
            <div className="st-pair-body">
              <p className="st-pair-meta" role="status">{expired ? '上一個 QR 在 ' + clock(r.until) + ' 失效了' : '還沒有產生 QR'}</p>
              <p className="st-help">手機和這台電腦登入同一個 Tailscale 帳號，按下面的鈕產生 QR，用手機相機掃。QR 10 分鐘內有效。</p>
              <div className="st-pair-foot">{mint('pair-phone', '產生配對 QR')}</div>
            </div>
          </div>
        );
      }
      return (
        <div data-state="qr" className="st-pair">
          <div className="st-qr" role="img" aria-label={'配對 QR，代碼 ' + r.code}><img src={'/station/remote/qr.svg?c=' + encodeURIComponent(r.code)} alt="" /></div>
          <div className="st-pair-body">
            <p className="st-pair-meta" role="status"><span className="st-badge st-badge-wait"><Clock className="size-4" aria-hidden="true" />等手機掃描</span><span>到 <span className="tabular-nums">{clock(r.until)}</span> 失效</span></p>
            <dl className="st-kv">
              <div><dt>配對代碼</dt><dd><span className="st-code">{r.code}</span></dd></div>
              <div><dt>或在手機開</dt><dd><code className="st-url">{r.url}</code></dd></div>
            </dl>
            <div className="st-pair-foot">
              <Button variant="outline" size="sm" data-action="copy-url" onClick={() => void ph.copy(r.url ?? '')}><Copy aria-hidden="true" /><span>{ph.copied || '複製網址'}</span></Button>
              {mint('new-qr', '換一個 QR')}
            </div>
          </div>
        </div>
      );
    }
    ```

14. In `station-ui/src/components/Settings.tsx`, replace lines 1–14 (header and imports) with:

    In `station-ui/src/components/Settings.tsx`, lines 1–14:

    ```tsx
    // station-ui/src/components/Settings.tsx — 設定頁（F9，mockup-settings.html）：要你做的事、四塊 KPI、四張工具卡（手機配對、
    // 專案設定建議、已配對的手機、手機接上之後）；卡上的「看全部」是 #/settings?view=profile|devices|peers。
    // 手機與語言存在這台機器，改了就存；建議套用時寫進該專案的 .fankeel/profile.json。prose 編輯器在文件頁。
    import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
    import type { ReactNode, RefObject } from 'react';
    import { ArrowLeft, Check, CircleAlert, CircleCheck, Clock, Copy, Monitor, QrCode, RefreshCw, Smartphone } from 'lucide-react';
    import { Button } from '@/components/ui/button';
    import { AskBanner, KpiTile, ToolCard } from '@/components/Dash';
    import { ProfileSetup, SuggestCard, useSuggest } from '@/components/ProfileSetup';
    import { getJson, postForm } from '@/lib/fetch';
    import { agoLabel, dayOf } from '@/lib/model.js';
    import { baseName } from '@/lib/profile-setup';
    import type { PageProps } from '@/lib/route';
    import { clock, holdOk, machineOf, mval, newDevice, peersOf, saveMachine } from '@/lib/settings';
    import type { Device, MachineKey, Peer, Remote } from '@/lib/settings';
    import './Settings.css';

    const MAX = 5;
    const VIEWS = { profile: '專案設定', devices: '已配對的手機', peers: '另一台電腦的監控站' } as const;
    type View = keyof typeof VIEWS;
    const viewHref = (v: View) => '#/settings?view=' + v;
    ```

    `UNDO_MS`, `POLL_MS`, `Say`, `Save`, `useMachineSave` and `Saved` (old lines 16–47) stay as they are.

15. Run it and watch it pass, then the type check:

    ```
    cd station-ui && npx vitest run src/components/Settings.test.tsx && npm run check
    ```

    Expected: every Settings test passes; `tsc` prints nothing.

16. Commit:

    ```
    git add station-ui/src/components/Settings.tsx station-ui/src/components/Settings.test.tsx
    git commit -m "feat: station settings — dashboard cards, F9 pair in one press, see-all views"
    ```

## Task 3: 窄螢幕四張卡分頁與設定頁樣式

**Files:**
- Modify: `station-ui/src/components/Settings.tsx` — 加 `TABS`、`Panel`；`Settings` 多一個 `tab` 狀態，畫 K 的 `SegTabs`（`block="settings-tabs"`），四張卡各包一個 `Panel`
- Modify: `station-ui/src/components/Settings.css` — 頁、KPI 列、2×2 卡格、QR 160px、窄於 640px 只顯示選中的卡、看全部 view 的回上頁
- Read: `station-ui/src/components/Dash.tsx` — `SegTabs`（K 產出）
- Read: `.fankeel/build/2026-11-18-station-rework/mockup-settings.html` — 手機框 line 562–683（`settings-tabs` line 604–609）
- Test: `station-ui/src/components/Settings.test.tsx`

**Interfaces:**
- Consumes: Task 2 的 `Settings` 內名 `ph`、`sg`、`devs`、`rows`、`peers`、`machine`、`say`、`save` 與元件 `PairCard`、`SuggestCard`、`DevList`、`MoreCard`、`Hold`；K 的 `SegTabs(p: { tabs: { key: string; label: string; count?: number }[]; active: string; onPick(key: string): void; block: string })`
- Produces: `SegTabs` `block="settings-tabs"`，分頁 key `pair`、`devices`、`suggest`、`more`，字樣 `配對`、`手機`、`建議`、`其他`（`手機`、`建議` 帶非零 `count`）；每張卡外層 `.st-panel`，`id="st-panel-<key>"`，選中的帶 `data-on`

**Flows:** F9

**Dispatch:** implementer, opus, high — class architectural floor; the plan carries the code; transcription plus tests.

1. Write the failing test. In `station-ui/src/components/Settings.test.tsx`, before the final `});` of `describe('Settings', …)`, add:

   In `station-ui/src/components/Settings.test.tsx`, at the end of the describe:

   ```tsx
     it('narrow: SegTabs settings-tabs carries four tabs, one card on at a time, 配對 first', async () => {
       serve({ ...NOPEERS, '/station/remote': [{ body: REMOTE }] });
       const { container } = draw();
       await screen.findByText('K7Q4MZ2P');
       const bar = container.querySelector('[data-block="settings-tabs"]') as HTMLElement;
       expect(bar).not.toBeNull();
       for (const label of ['配對', '手機', '建議', '其他']) expect(bar.textContent).toContain(label);
       const on = () => [...container.querySelectorAll('.st-panel[data-on]')].map((p) => p.id);
       expect(on()).toEqual(['st-panel-pair']);
       fireEvent.click(within(bar).getByText('建議'));
       expect(on()).toEqual(['st-panel-suggest']);
       expect(container.querySelector('#st-panel-suggest [data-block="settings-suggest"]')).not.toBeNull();
       fireEvent.click(within(bar).getByText('其他'));
       expect(on()).toEqual(['st-panel-more']);
       expect(container.querySelectorAll('.st-panel')).toHaveLength(4);
     });
   ```

   and change line 3's import to add `within`:

   In `station-ui/src/components/Settings.test.tsx`, line 3:

   ```tsx
   import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
   ```

2. Run it and watch it fail:

   ```
   cd station-ui && npx vitest run src/components/Settings.test.tsx
   ```

   Expected: the new test fails — no `settings-tabs` block.

3. Write the implementation. In `station-ui/src/components/Settings.tsx`, the `Dash` import line becomes:

   In `station-ui/src/components/Settings.tsx`, `import { AskBanner, KpiTile, ToolCard } from '@/components/Dash';`:

   ```tsx
   import { AskBanner, KpiTile, SegTabs, ToolCard } from '@/components/Dash';
   ```

4. In `station-ui/src/components/Settings.tsx`, directly above `export function Settings`, add:

   In `station-ui/src/components/Settings.tsx`, above `export function Settings`:

   ```tsx
   // 手機 412px：四張卡用 K 的 SegTabs 一次看一張，預設「配對」（mockup-settings settings-tabs）。寬螢幕 SegTabs 不顯示、四張都在。
   const TABS = [['pair', '配對'], ['devices', '手機'], ['suggest', '建議'], ['more', '其他']] as const;
   type Tab = (typeof TABS)[number][0];
   function Panel({ id, tab, children }: { id: Tab; tab: Tab; children: ReactNode }) {
     return <div id={'st-panel-' + id} className="st-panel" data-on={id === tab || undefined}>{children}</div>;
   }
   ```

5. In `station-ui/src/components/Settings.tsx`, in `Settings`, right after `const sg = useSuggest(data, nonce, reload);` add the tab state (above the early `if (view)` return, so the hook order never changes):

   In `station-ui/src/components/Settings.tsx`, after `const sg = useSuggest(…)`:

   ```tsx
     const [tab, setTab] = useState<Tab>('pair');
   ```

6. In `station-ui/src/components/Settings.tsx`, in `Settings`'s last return, replace the whole `<div className="st-cards">…</div>` block with:

   In `station-ui/src/components/Settings.tsx`, the `st-cards` block:

   ```tsx
         <SegTabs block="settings-tabs" active={tab} onPick={(k) => setTab(k as Tab)}
           tabs={TABS.map(([key, label]) => ({ key, label, count: (key === 'devices' ? devs?.length : key === 'suggest' ? rows?.length : 0) || undefined }))} />
         <div className="st-cards">
           <Panel id="pair" tab={tab}><PairCard ph={ph} now={now} /></Panel>
           <Panel id="suggest" tab={tab}><SuggestCard s={sg} /></Panel>
           <Panel id="devices" tab={tab}><ToolCard title="已配對的手機" count={devs?.length} more={viewHref('devices')} block="settings-devices" scroll><DevList ph={ph} now={now} /></ToolCard></Panel>
           <Panel id="more" tab={tab}><MoreCard peers={peers} hold={<Hold value={machine('phone.hold')} say={say['phone.hold']} save={save} />} /></Panel>
         </div>
   ```

7. Run it and watch it pass:

   ```
   cd station-ui && npx vitest run src/components/Settings.test.tsx
   ```

   Expected: all pass.

8. Styles. Edit `station-ui/src/components/Settings.css` bottom-up (line numbers at d33c7abd4). Replace lines 90–101 (both width media blocks) with:

   In `station-ui/src/components/Settings.css`, lines 90–101:

   ```css
   @media (max-width: 1100px) {
     .st-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
   }
   /* 手機 412px：KPI 兩欄兩列，四張卡用分頁一次看一張（mockup-settings 手機框）。 */
   @media (max-width: 640px) {
     .st-cards { grid-template-columns: minmax(0, 1fr); }
     .st-panel:not([data-on]) { display: none; }
     .st-pair { grid-template-columns: minmax(0, 1fr); }
     .st-qr { inline-size: min(160px, 100%); block-size: auto; aspect-ratio: 1; }
     .st-qr-done { aspect-ratio: auto; min-block-size: 120px; }
     .st-kv > div { grid-template-columns: minmax(0, 1fr); gap: 4px; }
     .st-peer { grid-template-columns: auto minmax(0, 1fr); }
     .st-peer-end { grid-column: 1 / -1; justify-self: start; }
     .st-input { flex: 1 1 9rem; }
   }
   ```

9. In `station-ui/src/components/Settings.css`, replace lines 75–81 (the `<details>` rules `.st-peers` through `.st-peer-end`) with:

   In `station-ui/src/components/Settings.css`, lines 75–81:

   ```css
   .st-peers { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; }
   .st-peer-end { justify-self: end; }
   .st-peer-row { padding-block: 8px; border-block-start: 1px solid var(--border); }
   .st-link { display: inline-flex; align-items: center; min-block-size: 40px; margin-inline-start: auto; padding-inline: 16px; border: 1px solid var(--border); border-radius: 6px; font-size: 14px; font-weight: 500; white-space: nowrap; }
   .st-link:hover { background: color-mix(in oklch, var(--muted) 60%, transparent); }
   .st-link:focus-visible, .st-back:focus-visible, .st-devs:focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
   @media (pointer: coarse) { .st-link, .st-back { min-block-size: 44px; } }
   ```

10. In `station-ui/src/components/Settings.css`, line 40 (`.st-qr { … inline-size: 224px; block-size: 224px; … }`) becomes the first line below, with the idle slot after it; and lines 36–38 (`.st-phone-grid`, `.st-pair`, `.st-pair[data-off]`) become the rest:

    In `station-ui/src/components/Settings.css`, line 40 and lines 36–38:

    ```css
    .st-qr { display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 8px; box-sizing: border-box; inline-size: 160px; block-size: 160px; background: oklch(0.985 0 0); text-align: center; }
    .st-qr-slot { padding: 16px; font-size: 13px; line-height: 1.5; color: var(--muted-foreground); background: var(--muted); }
    .st-cards { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    .st-panel { display: flex; min-inline-size: 0; }
    .st-panel > * { flex: 1 1 auto; min-inline-size: 0; }
    .st-pair { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; align-items: start; min-inline-size: 0; }
    ```

11. In `station-ui/src/components/Settings.css`, replace lines 7–8 (`.st-sec` and `.st-sec + .st-sec`) with:

    In `station-ui/src/components/Settings.css`, lines 7–8:

    ```css
    .st-kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
    .st-kpi-lang { display: flex; flex-direction: column; gap: 8px; min-inline-size: 0; }
    .st-seg { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; border: 0; }
    .st-back { display: inline-flex; align-items: center; gap: 4px; min-block-size: 24px; font-size: 13px; color: var(--muted-foreground); }
    ```

12. In `station-ui/src/components/Settings.css`, replace lines 1–2 (header and `.st-page`) with:

    In `station-ui/src/components/Settings.css`, lines 1–2:

    ```css
    /* station-ui/src/components/Settings.css — 設定頁（mockup-settings.html）卡片裡的 .st-* 規則；卡框、KPI 磚、要你做的事是 Dash.tsx 的 .sd-*。
       顏色只用 token，間距 4/8/16/24/32/48；桌機 1440×900 整頁不捲，資料多時卡內捲；窄於 640px 四張卡用分頁切換。 */
    .st-page { --st-edge: color-mix(in oklch, var(--foreground) 24%, transparent); display: flex; flex-direction: column; gap: 16px; min-inline-size: 0; }
    ```

13. Run the tests and the type check again:

    ```
    cd station-ui && npx vitest run src/components/Settings.test.tsx src/components/ProfileSetup.test.tsx && npm run check
    ```

    Expected: all pass; `tsc` prints nothing.

14. Commit:

    ```
    git add station-ui/src/components/Settings.tsx station-ui/src/components/Settings.css station-ui/src/components/Settings.test.tsx
    git commit -m "feat: station settings — phone tabs and dashboard layout"
    ```

## Coverage

| promise | task |
|---|---|
| F9 \| guest \| 配對手機 \| 設定 → 配對 (2) \| 設定 \| 設定 \| 手機配對 \| QR 出現 | Task 2（`pair-phone` 一按出 QR；已有有效代碼時直接畫）、Task 3（手機預設停在「配對」分頁） |
| 設定 \| 手機配對、語言、專案設定建議 | Task 2（配對、語言磚）、Task 1（建議卡） |
| When 要配對手機或換語言，guest wants to 到設定頁一步做完。 | Task 2 |
| 每頁開頭一條「要你做的事」：這頁有待處理的事就列出（關卡、可清的 session、到期 TODO、超額帳號），沒有就說「沒有要你處理的」。 | Task 2（設定頁的 `AskBanner`：Tailscale 沒開門、建議等你套用；元件本身是 K） |
| Dashboard 版型（使用者選「KPI 磚＋小工具格」，kind: dashboard） | Task 2（四塊 `KpiTile`、四張 `ToolCard`，最多 5 列進看全部）、Task 3（2×2 卡格） |
| 少捲動（使用者要求）：桌機 1440×900、typical 資料下整頁不捲動（document 高 ≤ 視窗高）；用並排欄位取代上下堆疊，次要區塊摺成一列計數 | Task 3（KPI 一列、卡 2×2、卡內捲；量測由 verify 的 render 審查做）；手機用分頁切換：Task 3 |
| mockup-settings `settings-todo` / `settings-kpi` / `settings-pair` / `settings-devices` / `settings-phone-more` | Task 2 |
| mockup-settings `settings-suggest`（列、套用、全部套用、看全部；empty / loading / error） | Task 1 |
| mockup-settings `settings-tabs`（手機 412px 四張卡分頁） | Task 3（K 的 `SegTabs`，`block="settings-tabs"`） |
| mockup-settings `mock-states`：`settings-pair` loading / empty / error、`settings-devices` empty / loading / error、`settings-todo` empty | Task 2 |
| mockup-settings 手機版語言改下拉 | struck — `KpiTile` 不收 children，語言是磚加 radio 列，窄螢幕照樣用 radio；見 notes |
