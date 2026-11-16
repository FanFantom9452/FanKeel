---
status: design-intent
last_verified: 2026-11-17
---

# J2 profile-setup — station v2 設定頁的「專案設定」段 Implementation Plan

**Goal:** 用 React 重寫設定頁的專案設定：十題快速設定一次設一個專案，每題先選好推薦，改動累積成「寫入 N 項改動」，一次 `POST /profile` 寫進那個專案的 `.fankeel/profile.json`。功能對齊舊版 `assets/station/settings-page.js` 的快速設定，畫面照 mockup-F9.html 的 `settings-profile`。
**Architecture:** `station-ui/src/lib/profile-setup.ts` 放純函式：十題題目表照 `settings-page.js` 的 `questions()` 原樣搬過來，另外有現值、推薦、要寫的改動，以及 `POST /profile` 的一次寫入（key、value 成對重複，所以直接用 `fetch`）。`station-ui/src/components/ProfileSetup.tsx` 匯出索引 `## 共用介面` 的 `ProfileSetup(props: { data: StationData | null; nonce?: string; reload(): void })`，由 J1 的 `Settings` 放進頁面。伺服端一行不改。這段用 Tailwind utility 排版，不另開 CSS 檔，因為本組 owns 沒有 `.css`。
**Tech Stack:** React 19.3.1、TypeScript 7.0.2（`tsc --noEmit`）、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、Tailwind 4.3.5、lucide-react 1.72.0、`@/components/ui/button`（shadcn，variant `default`、`outline`，size `default`、`sm`）
**Spec:** [2026-11-17-station-react-design.md](2026-11-17-station-react-design.md)
**Planned at:** e9a7cd3e7

## Global Constraints

- 沒有 `CLAUDE.md`，慣例寫在 `CONTRIBUTING.md`。不加新依賴：`CONTRIBUTING.md` 的 Issue first 那節規定新依賴要先開 issue。`station-ui/package.json` 的 devDependencies 全部釘死版本，本組一個都不加。
- 指令只有三個（`station-ui/package.json`）：`npm run check` 跑 `tsc --noEmit`，`npm test` 跑 `vitest run`，`npm run build` 跑 `vite build`。本組做完時 `npm run check` 和 `npm test` 都要綠。`npm run build` 寫的是 `assets/station-v2/`，那是 W 組的 owns，本組不跑。
- vitest 環境是 jsdom，setup 檔是 `./src/vitest-setup.ts`（`station-ui/vite.config.ts:63`）。A 組 Task 1 會把 `test.include` 改成 `['src/**/*.test.{ts,tsx}']`，在那之前 `.test.ts` 不會被收（index `## 共用介面` 的 `station-ui/vite.config.ts` 列）。單檔的跑法是 `cd station-ui && npx vitest run <file>`。
- `tsconfig.json`：`strict: true`、`allowJs: true`、路徑別名 `@/*` → `./src/*`、`jsx: react-jsx`。
- 介面文字一律用繁體中文，字句照 mockup-F9.html。間距只用 4/8/16/24/32/48，對應 Tailwind 的 `1/2/4/6/8/12`（mockup-F9.html:9）。顏色只用 app.css 的 token（`text-muted-foreground`、`border-border`、`bg-muted`、`text-primary`、`text-destructive`），另外加上 A 組 `index.css` 補的 `--sd-ok`、`--sd-muted-ink`，表格外層用 A 的 `.sd-scroll`。不改 `index.css`。
- 每個 POST 都要帶 `nonce`。`scripts/station.js:587` 不收沒有 nonce 的表單。值優先用 `props.nonce`，沒給時用 `data.nonce`（`lib/station.js:1252`）。兩個都沒有時，寫入鈕停用，並顯示「這頁不是經由監控站伺服器開的，不能寫入。」（舊版 `sq.unserved`）。
- `POST /profile`（`scripts/station.js:1348`）：`scope` 是 `project` 時要帶 `project=<dir>`。`key`、`value` 成對重複，值是空字串就代表 unset。伺服端會先把每一對都驗過才開始寫。A 的 `postForm` 收的是 `Record<string, string>`，同一個鍵不能出現兩次，所以這裡直接用 `fetch`（index `## 共用介面` 的 `ProfileSetup` 列）。
- 專案清單與現值來自 station-data.js 的 `profiles: { machine: { values }, projects: { <dir>: { values } } }`（`lib/station.js:1173-1177`）。推薦來自 `GET /station/suggest?project=<dir>`（`scripts/station.js:675`），回 `{ front, recs: { <id>: { o, src, v } }, commitFormat }`（`lib/settingsuggest.js:23-24`、`:146`）。
- 不連到 `#/settings/detail`：逐題的詳細設定在 v2 沒有頁面，是索引「目前沒有組的功能」列的一項。
- 每個 Dispatch 行都是 `implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)`。

## Risks

- A 組的 `route.ts`、`fetch.ts`、`vite.config.ts` 在這組開工時可能還沒寫好，也可能和索引寫的形狀不同。影響 Task 1、2。每個 Task 開工前先打開 `station-ui/src/lib/route.ts`、`station-ui/src/lib/fetch.ts`，核對 `StationData` 與 `Got<T>`、`getJson<T>` 的簽名，再跑 `cd station-ui && npx vitest list src/lib/profile-setup.test.ts`。簽名不一致，或印出 `No test files found`，就停手回報。
- lucide-react 1.72.0 的圖示名稱寫 plan 時無法確認，因為 `station-ui/node_modules` 還不存在。要確認的是 `Check`、`ChevronDown`、`ChevronRight`、`CircleCheck`、`TriangleAlert`。影響 Task 2。先跑 `cd station-ui && npm ci`，再到 `node_modules/lucide-react/dist/lucide-react.d.ts` 找這幾個名字；找不到的換成同一個圖形的現名。
- 本組 owns 沒有 CSS 檔，mockup 的 `.st-*` 規則要改寫成 Tailwind utility。影響 Task 2。不 `import` 任何 `.css`，也不去改 J1 的 `Settings.css`。
- 寫入成功後，要等 `reload()` 帶回新的 `data` 才看得到新現值；在那之前表格會把剛寫的值再列一次。影響 Task 2。剛寫進去的值先疊在現值上（`wrote.vals`），所以 poll 追上之前也不會重列。
- 推薦晚到時，使用者可能已經改過答案。影響 Task 2。照舊版 `ask()`（`settings-page.js:417-432`）的做法，只換還停在作者推薦的題。

## Task 1: profile-setup.ts — 十題、現值、推薦、改動與 POST /profile

**Files:**
- Modify: `station-ui/src/lib/profile-setup.ts` — 新檔：題目表、`lab`、`profilesOf`/`cur`、`recOf`/`startAnswers`/`applies`/`visible`、`evidence`、`changes`、`short`、`baseName`、`projectFile`、`postProfile`
- Read: `assets/station/settings-page.js` — `questions()`（:192-266）、`names()`（:273-280）、`lab()`（:285-304）、`cur()`（:315-323）、`post()`（:326-338）、`rec()`、`applies()`（:360-369）、`changes()`（:384-393）、`srcHtml()` 的「紀錄：」退路（:485-495），照它搬，原檔不改
- Read: `lib/settingsuggest.js` — `GET /station/suggest` 的回應形狀（:23-24、:146）
- Read: `station-ui/src/lib/route.ts` — A 組的 `StationData`
- Read: `station-ui/src/lib/fetch.ts` — A 組的 `Got<T>`
- Test: `station-ui/src/lib/profile-setup.test.ts`

**Interfaces:**
- Consumes: `StationData`（`@/lib/route`）、`Got<T>`（`@/lib/fetch`）
- Produces: `type GroupId`、`type Opt`、`type Question`、`GROUPS: { id: GroupId; n: string }[]`、`AUTHOR: Record<string, string>`、`QUESTIONS: Question[]`、`NAMES: Record<string, string>`、`lab(k: string, v: string): string`、`type Profiles = { machine: Record<string, unknown>; projects: Record<string, Record<string, unknown>> }`、`profilesOf(data: StationData | null): Profiles`、`cur(p: Profiles, dir: string | null, k: string): string`、`type Rec = { o: string; src: 'rec' | 'author'; v: Record<string, unknown> }`、`type Suggest = { front: boolean; recs: Record<string, Rec>; commitFormat: string | null }`、`recOf(q: Question, sug: Suggest | null): Rec`、`startAnswers(sug: Suggest | null): Record<string, string>`、`applies(q: Question, ans: Record<string, string>, sug: Suggest | null): boolean`、`visible(ans: Record<string, string>, sug: Suggest | null): Question[]`、`evidence(q: Question, r: Rec): string`、`type Change = { k: string; from: string; to: string }`、`changes(p: Profiles, dir: string, ans: Record<string, string>, inp: Record<string, string>, sug: Suggest | null, withFormat: boolean): Change[]`、`short(q: Question, ans: Record<string, string>, inp: Record<string, string>): string`、`baseName(dir: string): string`、`projectFile(dir: string): string`、`postProfile(scope: 'machine' | 'project', project: string | null, rows: { k: string; to: string }[], nonce: string, fetchImpl?: typeof fetch): Promise<Got<string>>`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 先確認 Risks 第一條：

   ```
   cd station-ui && npx vitest list src/lib/profile-setup.test.ts
   ```

   印出 `No test files found` 就停在這裡回報，不往下做。

2. 寫會失敗的測試。在 `station-ui/src/lib/profile-setup.test.ts` 寫：

   ```ts
   // station-ui/src/lib/profile-setup.test.ts — F9 專案設定的純函式：十題、現值、推薦、改動、POST /profile。
   import { describe, expect, it, vi } from 'vitest';
   import { QUESTIONS, applies, baseName, changes, cur, evidence, lab, postProfile, profilesOf, projectFile, recOf, short, startAnswers } from './profile-setup';
   import type { Suggest } from './profile-setup';

   const P = profilesOf({ sessions: [], profiles: { machine: { values: { 'phone.hold': 600 } }, projects: { 'F:\\p': { values: { worktree: 'false', 'land.integration': 'merge', guard: 'ask', 'dispatch.inflight': 8 } } } } });
   const Q = (id: string) => QUESTIONS.find((q) => q.id === id)!;
   const SUG: Suggest = { front: true, recs: { main: { o: 'pr', src: 'rec', v: { local: 1, pr: 9 } }, push: { o: 'nope', src: 'rec', v: {} }, sessions: { o: 'some', src: 'rec', v: { n: 3 } } }, commitFormat: '^(feat|merge): ' };

   describe('profile-setup', () => {
     it('ten questions in the five groups, in the old page order', () => {
       expect(QUESTIONS.map((q) => q.id)).toEqual(['main', 'push', 'sessions', 'inflight', 'ctx', 'lang', 'gates', 'floor', 'screen', 'where']);
       expect(Q('inflight').opts.map((a) => a.o).slice(-2)).toEqual(['20', 'unlimited']);
     });
     it('reads each project and the machine, values as strings', () => {
       expect([cur(P, 'F:\\p', 'dispatch.inflight'), cur(P, null, 'phone.hold'), cur(P, 'F:\\p', 'land.push')]).toEqual(['8', '600', '']);
       expect(profilesOf(null)).toEqual({ machine: {}, projects: {} });
     });
     it('a suggestion naming one of the answers wins; anything else is the author pick', () => {
       expect(recOf(Q('main'), SUG)).toEqual({ o: 'pr', src: 'rec', v: { local: 1, pr: 9 } });
       expect(recOf(Q('push'), SUG)).toEqual({ o: 'false', src: 'author', v: {} });
       expect(startAnswers(null).main).toBe('merge');
     });
     it('evidence fills the tip from the record, falls back to the raw facts, and says nothing for the author pick', () => {
       expect(evidence(Q('main'), recOf(Q('main'), SUG))).toBe(' 依據：git 本機 merge 1 次、PR 9 個。');
       expect(evidence(Q('sessions'), recOf(Q('sessions'), SUG))).toBe(' 依據：紀錄：n 3。');
       expect(evidence(Q('push'), recOf(Q('push'), SUG))).toBe('');
     });
     it('push is asked only for direct or merge; screen only once a front end was found', () => {
       expect([applies(Q('push'), { main: 'pr' }, null), applies(Q('push'), { main: 'direct' }, null)]).toEqual([false, true]);
       expect([applies(Q('screen'), {}, null), applies(Q('screen'), {}, SUG)]).toEqual([false, true]);
     });
     it('changes lists only keys whose value moves, typed text and the commit format included', () => {
       const ans = startAnswers(null);
       expect(changes(P, 'F:\\p', ans, {}, null, false).map((c) => c.k)).toEqual(['worktree', 'land.push', 'stage.agents', 'dispatch.floor', 'judge.model', 'gate.station', 'gate.away']);
       const more = changes(P, 'F:\\p', { ...ans, lang: 'other' }, { lang: ' Deutsch ' }, SUG, true);
       expect(more.find((c) => c.k === 'model.lang')).toEqual({ k: 'model.lang', from: '', to: 'Deutsch' });
       expect(more.at(-1)).toEqual({ k: 'commit.format', from: '', to: '^(feat|merge): ' });
       expect(changes(P, 'F:\\p', { ...ans, lang: 'other' }, { lang: '  ' }, null, false).some((c) => c.k === 'model.lang')).toBe(false);
     });
     it('names values the way the old page did, and the rail shows typed text over the short form', () => {
       expect([lab('land.push', ''), lab('worktree', 'bounded'), lab('dispatch.inflight', 'unlimited'), lab('judge.model', '')]).toEqual(['每次問', 'bounded 以上', '無上限', '不設']);
       expect([short(Q('lang'), { lang: 'other' }, { lang: ' Deutsch ' }), short(Q('lang'), { lang: 'other' }, {}), short(Q('inflight'), { inflight: '8' }, {})]).toEqual(['Deutsch', '其他', '一次 8 個']);
     });
     it('names a project by its last folder and points at its profile.json', () => {
       expect([baseName('F:\\ymlab\\fankeel\\'), projectFile('F:\\ymlab\\fankeel'), projectFile('/home/u/app/')]).toEqual(['fankeel', 'F:\\ymlab\\fankeel\\.fankeel\\profile.json', '/home/u/app/.fankeel/profile.json']);
     });
     it('postProfile repeats key/value pairs with the nonce and scope, and says why a refusal failed', async () => {
       const ok = vi.fn(async () => ({ ok: true, status: 200, text: async () => 'written\n' }) as Response);
       expect(await postProfile('project', 'F:\\p', [{ k: 'worktree', to: 'bounded' }, { k: 'land.push', to: '' }], 'n1', ok)).toEqual({ ok: true, data: 'written\n' });
       const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit];
       const body = init.body as URLSearchParams;
       expect([url, init.method, body.get('nonce'), body.get('scope'), body.get('project'), body.getAll('key'), body.getAll('value')])
         .toEqual(['/profile', 'POST', 'n1', 'project', 'F:\\p', ['worktree', 'land.push'], ['bounded', '']]);
       const no = vi.fn(async () => ({ ok: false, status: 400, text: async () => 'not a profile key/value: x=y\nmore' }) as Response);
       expect(await postProfile('machine', null, [{ k: 'x', to: 'y' }], 'n1', no)).toEqual({ ok: false, status: 400, why: 'not a profile key/value: x=y' });
       const blank = vi.fn(async () => ({ ok: false, status: 500, text: async () => '' }) as Response);
       expect(await postProfile('machine', null, [{ k: 'x', to: 'y' }], 'n1', blank)).toEqual({ ok: false, status: 500, why: 'HTTP 500' });
       const down = vi.fn(async () => { throw new Error('down'); });
       expect(await postProfile('machine', null, [{ k: 'x', to: 'y' }], 'n1', down)).toEqual({ ok: false, status: 0, why: 'network' });
     });
   });
   ```

3. 跑一次，確認它失敗（`./profile-setup` 還不存在）：

   ```
   cd station-ui && npx vitest run src/lib/profile-setup.test.ts
   ```

4. 寫實作。在 `station-ui/src/lib/profile-setup.ts` 寫：

   ```ts
   // station-ui/src/lib/profile-setup.ts — F9 專案設定的純函式（mockup-F9.html settings-profile）。五組十題照
   // assets/station/settings-page.js questions() 搬來；現值、推薦、要寫的改動，與 POST /profile 的一次寫入。
   // POST /profile 的 key/value 成對重複，fetch.ts 的 postForm 收的是 Record、鍵不能重複，所以這裡自己送。
   import type { Got } from '@/lib/fetch';
   import type { StationData } from '@/lib/route';

   export type GroupId = 'land' | 'parallel' | 'ctx' | 'verify' | 'away';
   export type Opt = { o: string; t: string; e: string; s: string; w: Record<string, string>; risk?: string; cost?: boolean; input?: boolean };
   export type Question = { id: string; b: GroupId; title: string; why: string; tip: string; cond?: 'push' | 'front'; slider?: boolean; opts: Opt[] };

   export const GROUPS: { id: GroupId; n: string }[] = [
     { id: 'land', n: '改動怎麼收' }, { id: 'parallel', n: '同時跑多少' }, { id: 'ctx', n: '主對話與報告' },
     { id: 'verify', n: '驗證與成本' }, { id: 'away', n: '離開電腦時' },
   ];
   export const AUTHOR: Record<string, string> = { main: 'merge', push: 'false', sessions: 'some', inflight: '8', ctx: 'rw', lang: 'en', gates: 'survey', floor: 'sonnet', screen: 'opus', where: 'term' };
   const ZH = '繁體中文';
   const PUSH = '推到遠端';
   const O = (o: string, t: string, e: string, s: string | null, w: Record<string, string>, x: Partial<Opt> = {}): Opt => ({ o, t, e, s: s ?? t, w, ...x });
   const STOPS: Opt[] = [
     ...Array.from({ length: 20 }, (_, i) => O(String(i + 1), i + 1 + ' 個', '一次最多 ' + (i + 1) + ' 個；超過就先問', '一次 ' + (i + 1) + ' 個', { 'dispatch.inflight': String(i + 1) })),
     O('unlimited', '無上限', '再多也不問；API 用量與檔案衝突要自己留意', null, { 'dispatch.inflight': 'unlimited' }),
   ];

   export const QUESTIONS: Question[] = [
     { id: 'main', b: 'land', title: '你的改動怎麼進 main？', why: '錯了不會有任何提示，所以排第一。開分支的三個答案會替任務開 worktree。', tip: 'git 本機 merge {local} 次、PR {pr} 個', opts: [
       O('direct', '直接 commit 在目前分支', '不開分支，收尾不用 merge', '直接 commit', { worktree: 'false', 'land.integration': 'merge' }),
       O('merge', '開分支，本機 merge 回來', '每個任務一個 worktree，收尾自動 merge', '本機 merge', { worktree: 'bounded', 'land.integration': 'merge' }),
       O('pr', '開分支發 PR，review 過才合', '收尾時推上去開 PR', '發 PR', { worktree: 'bounded', 'land.integration': 'pr', 'land.push': 'true' }, { risk: PUSH }),
       O('keep', '分支留著，我自己整合', '收尾時分支不動', '分支留著', { worktree: 'bounded', 'land.integration': 'keep', 'land.push': 'false' })] },
     { id: 'push', b: 'land', cond: 'push', title: '合回去之後，要推到遠端嗎？', why: 'push 出去就收不回來。上一題選發 PR 或分支留著時不問。', tip: 'git 有 {unpushed} 個 commit 不在任何遠端', opts: [
       O('true', '推', '收尾完就 push，不再問', null, { 'land.push': 'true' }, { risk: PUSH }),
       O('false', '不推，我自己推', 'commit 留在本機', '不推', { 'land.push': 'false' }),
       O('ask', '每次問我', '收尾時再問', '每次問', { 'land.push': '' })] },
     { id: 'sessions', b: 'parallel', title: '同一個 repo，你會同時開幾個 session？', why: '兩個 session 互相蓋掉檔案是靜默的；不同 worktree 之間不算撞檔。這個值在任務開始時就固定。', tip: '{n} 個 session：{share}% 的時間同時開兩個以上，最多同時 {peak} 個', opts: [
       O('one', '通常一個', '幾乎不會撞；撞到同一個檔時問你', '一個', { guard: 'ask' }),
       O('some', '偶爾兩三個', '撞到同一個檔時停下來問你', '兩三個', { guard: 'ask' }),
       O('many', '常態好幾個', '每個任務開自己的 worktree，撞檔直接擋', '好幾個', { worktree: 'true', guard: 'deny' })] },
     { id: 'inflight', b: 'parallel', slider: true, title: '一次最多同時派幾個 agent？', why: '同一個回應派出的 Agent 超過這個數就先停下來問你。擋的是 API 用量、主對話 context 和共用 checkout 的檔案衝突，不是 CPU。', tip: 'dispatch.inflight 現在是 {now}', opts: STOPS },
     { id: 'ctx', b: 'ctx', title: '長任務時，主對話要留著細節嗎？', why: '交出去的站在乾淨的 context 裡跑，主對話只收路徑和 gate。', tip: '最近 {n} 個記下設定的任務多半這樣跑', opts: [
       O('none', '留著，每站都在主對話跑', '看得最清楚；context 一路堆高', '留細節', { 'stage.agents': '' }),
       O('rw', '讀和做交出去', 'survey、build、verify 另開乾淨 context', null, { 'stage.agents': 'survey,build,verify' }),
       O('all', '全部交出去', '主控只轉路徑；適合用手機遠端', null, { 'stage.agents': 'survey,design,plan,build,verify,audit,land' })] },
     { id: 'lang', b: 'ctx', title: '交出去的站，報告和 gate 用什麼語言？', why: '站 agent 寫報告和 gate 時用；不設是英文。', tip: 'model.lang 已經是 {lang}', opts: [
       O('zh', ZH, '跟這段對話一樣', null, { 'model.lang': ZH }),
       O('en', 'English', '不設時就是英文', null, { 'model.lang': '' }),
       O('other', '其他語言', '填語言名稱', '其他', { 'model.lang': '$in' }, { input: true })] },
     { id: 'gates', b: 'verify', title: '一個改動要過幾關才算完成？', why: '定的是起任務沒說類別時走哪條路線。沒有 spike：它不跑 verify 也不 land，要時起任務加 --class spike。', tip: '這裡的任務預設類別是 {cls}', opts: [
       O('survey', '讓 survey 看任務決定', '從 7 站開始，依任務縮減', 'survey 決定', { 'class.default': '' }),
       O('bounded', '設計 → 實作 → 驗證 → 收尾', '每個任務都跑 verify，不寫 plan', '5 站', { 'class.default': 'bounded' }),
       O('arch', '全部 7 站', '每個都有 plan 和 audit，子代理至少 opus', '7 站', { 'class.default': 'architectural', 'land.archivePlan': 'true' }, { cost: true })] },
     { id: 'floor', b: 'verify', title: '派出去的子代理，寧可省還是穩？', why: '子代理指實作、閱讀、review；mockup 的模型不歸這題管。錯了的代價是錢，看得到，也隨時能改。', tip: 'dispatch.floor 已經是 {floor}', opts: [
       O('haiku', '省：小事用 haiku', '最便宜；複雜任務品質可能下降', '省', { 'dispatch.floor': 'haiku', 'judge.model': 'opus' }),
       O('sonnet', '平衡', '至少 sonnet，架構級自動提到 opus', null, { 'dispatch.floor': 'sonnet', 'judge.model': 'fable' }),
       O('opus', '穩：一律 opus 以上', '花費約翻倍', '穩', { 'dispatch.floor': 'opus', 'judge.model': 'fable' }, { cost: true })] },
     { id: 'screen', b: 'verify', cond: 'front', title: '這個 repo 有畫面嗎？', why: '偵測到前端才問。mockup 固定用 opus 以上畫。', tip: 'design.mockup 已經是 {mockup}', opts: [
       O('false', '沒有／不用畫', 'design 站不畫頁面', '不畫', { 'design.mockup': 'false' }),
       O('opus', '有，每次先問我', '前端工作先問要不要畫 mockup', '先問再畫', { 'design.mockup': 'opus' }, { cost: true }),
       O('auto', '有，直接畫', '不問就畫，畫完打開頁面', '直接畫', { 'design.mockup': 'auto' }, { cost: true })] },
     { id: 'where', b: 'away', title: 'gate 等你的時候，你多半在哪？', why: '大多只是摩擦。選「常離開」時，手機遠端在上面「手機 /m」打開。', tip: '{from} 已經這樣設', opts: [
       O('term', '就在 terminal 前', '直接在 terminal 問', 'terminal 前', { 'gate.station': 'off', 'gate.away': 'hint' }),
       O('station', '旁邊開著監控站', 'gate 先在監控站等你 2 分鐘', '開著監控站', { 'gate.station': '120', 'gate.away': 'hint' }),
       O('away', '常離開，用手機看', '做到下一個要你決定的地方，壓縮後停', '常離開', { 'gate.station': '300', 'gate.away': 'ask' })] },
   ];

   export const NAMES: Record<string, string> = {
     'land.integration': '怎麼進 main', 'land.push': '推不推遠端', 'land.archivePlan': '計畫封存', 'commit.format': 'commit 格式', worktree: '開 worktree', guard: '撞檔時',
     'dispatch.inflight': '一次派幾個', 'class.default': '過幾關', 'dispatch.floor': '子代理模型', 'judge.model': '判官模型', 'stage.agents': '交出去的站', 'model.lang': '報告語言',
     'gate.station': 'gate 頁等你', 'gate.away': '離開前', 'design.mockup': '畫 mockup',
   };
   const X: Record<string, Record<string, string>> = {
     'land.integration': { merge: '本機 merge', pr: '發 PR', keep: '分支留著' }, worktree: { false: '不開', bounded: 'bounded 以上', true: '一律' },
     guard: { ask: '問你', deny: '擋下', off: '只警告' }, 'gate.station': { off: '不等', '120': '2 分', '300': '5 分' },
     'gate.away': { hint: '提示', ask: '多問一題' }, 'land.archivePlan': { true: '封存', false: '先留著', cited: '依引用' },
   };
   /** 一個值給人看的名字：共用的值表、只寫這一個鍵的答案的簡稱；空字串是「不設」，其餘原樣。 */
   export function lab(k: string, v: string): string {
     if (X[k]?.[v] !== undefined) return X[k][v];
     for (const q of QUESTIONS) for (const a of q.opts) {
       const ks = Object.keys(a.w);
       if (ks.length === 1 && ks[0] === k && a.w[k] === v) return a.s;
     }
     return v === '' ? '不設' : v;
   }

   export type Profiles = { machine: Record<string, unknown>; projects: Record<string, Record<string, unknown>> };
   type Box = { values?: Record<string, unknown> };
   /** station-data.js 的 profiles（lib/station.js:1173）：每個專案合併後的值，與這台機器的值。 */
   export function profilesOf(data: StationData | null): Profiles {
     const p = (data?.profiles ?? {}) as { machine?: Box; projects?: Record<string, Box> };
     const projects: Profiles['projects'] = {};
     for (const [dir, box] of Object.entries(p.projects ?? {})) projects[dir] = box?.values ?? {};
     return { machine: p.machine?.values ?? {}, projects };
   }
   const str = (v: unknown): string => (v == null ? '' : Array.isArray(v) ? v.join(',') : String(v));
   export const cur = (p: Profiles, dir: string | null, k: string): string => str(dir ? p.projects[dir]?.[k] : p.machine[k]);

   export type Rec = { o: string; src: 'rec' | 'author'; v: Record<string, unknown> };
   export type Suggest = { front: boolean; recs: Record<string, Rec>; commitFormat: string | null };
   /** 推薦：station/suggest 點名的答案是這題有的就用它，否則作者推薦（settings-page.js rec()）。 */
   export function recOf(q: Question, sug: Suggest | null): Rec {
     const r = sug?.recs?.[q.id];
     if (r && q.opts.some((a) => a.o === String(r.o))) return { o: String(r.o), src: r.src === 'rec' ? 'rec' : 'author', v: r.v ?? {} };
     return { o: AUTHOR[q.id], src: 'author', v: {} };
   }
   export const startAnswers = (sug: Suggest | null): Record<string, string> => Object.fromEntries(QUESTIONS.map((q) => [q.id, recOf(q, sug).o]));
   export function applies(q: Question, ans: Record<string, string>, sug: Suggest | null): boolean {
     if (q.cond === 'push') return ans.main === 'direct' || ans.main === 'merge';
     if (q.cond === 'front') return Boolean(sug?.front);
     return true;
   }
   export const visible = (ans: Record<string, string>, sug: Suggest | null): Question[] => QUESTIONS.filter((q) => applies(q, ans, sug));
   /** 題目說明後面的「依據」：tip 填上紀錄的值；有填不上的 {var} 就列原始紀錄（settings-page.js srcHtml()）。作者推薦沒有依據。 */
   export function evidence(q: Question, r: Rec): string {
     if (r.src !== 'rec') return '';
     const filled = q.tip.replace(/\{(\w+)\}/g, (m, k: string) => (k in r.v ? String(r.v[k]) : m));
     const said = /\{\w+\}/.test(filled) ? '紀錄：' + Object.entries(r.v).map(([k, v]) => k + ' ' + String(v)).join(' · ') : filled;
     return ' 依據：' + said + '。';
   }

   export type Change = { k: string; from: string; to: string };
   /** 答案要寫的鍵裡，值會變的那些；`$in` 是填的字，空的不寫；withFormat 時加上 git 推得的 commit 格式。 */
   export function changes(p: Profiles, dir: string, ans: Record<string, string>, inp: Record<string, string>, sug: Suggest | null, withFormat: boolean): Change[] {
     const plan: Record<string, string> = {};
     for (const q of visible(ans, sug)) {
       const a = q.opts.find((x) => x.o === ans[q.id]);
       for (const [k, raw] of Object.entries(a ? a.w : {})) {
         const v = raw === '$in' ? (inp[q.id] ?? '').trim() : raw;
         if (raw !== '$in' || v) plan[k] = v;
       }
     }
     if (withFormat && sug?.commitFormat) plan['commit.format'] = sug.commitFormat;
     return Object.entries(plan).map(([k, to]) => ({ k, from: cur(p, dir, k), to })).filter((c) => c.from !== c.to);
   }
   export function short(q: Question, ans: Record<string, string>, inp: Record<string, string>): string {
     const a = q.opts.find((x) => x.o === ans[q.id]);
     return !a ? '' : a.input && inp[q.id]?.trim() ? inp[q.id].trim() : a.s;
   }
   export const baseName = (dir: string): string => dir.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || dir;
   export function projectFile(dir: string): string {
     const sep = dir.includes('\\') ? '\\' : '/';
     return dir.replace(/[\\/]+$/, '') + sep + '.fankeel' + sep + 'profile.json';
   }

   /** POST /profile 一次寫一個 scope（scripts/station.js:1348）：key/value 成對重複，先全部驗過才寫。 */
   export async function postProfile(scope: 'machine' | 'project', project: string | null, rows: { k: string; to: string }[], nonce: string, fetchImpl: typeof fetch = fetch): Promise<Got<string>> {
     const body = new URLSearchParams();
     body.set('nonce', nonce);
     body.set('scope', scope);
     if (project) body.set('project', project);
     for (const r of rows) {
       body.append('key', r.k);
       body.append('value', r.to);
     }
     try {
       const res = await fetchImpl('/profile', { method: 'POST', body, headers: { Accept: 'application/json' } });
       const text = await res.text();
       return res.ok ? { ok: true, data: text } : { ok: false, status: res.status, why: text.split('\n')[0] || 'HTTP ' + res.status };
     } catch {
       return { ok: false, status: 0, why: 'network' };
     }
   }
   ```

5. 再跑一次，確認通過；接著跑型別檢查：

   ```
   cd station-ui && npx vitest run src/lib/profile-setup.test.ts && npm run check
   ```

6. Commit：`feat(station-ui): profile-setup.ts — F9 專案設定十題與 /profile 寫入`

## Task 2: ProfileSetup.tsx — 選專案、五組十題、「寫入 N 項改動」

**Flows:** F9

**Files:**
- Modify: `station-ui/src/components/ProfileSetup.tsx` — 新檔：`ProfileSetup`，內含 `Slider`、`Ask` 兩個內部元件
- Read: `station-ui/src/lib/profile-setup.ts` — Task 1 的題目表與函式
- Read: `station-ui/src/lib/fetch.ts` — A 組的 `getJson`
- Read: `station-ui/src/lib/route.ts` — A 組的 `StationData`
- Read: `station-ui/src/components/ui/button.tsx` — `Button`，variant `default`、`outline`，size `sm`
- Read: `assets/station/settings-page.js` — 舊快速設定的行為：推薦晚到時只換還停在推薦的題（:417-432）、寫入前的檢查畫面（:526-568）、寫入（:792-818）、選專案（:631-644）。原檔不改
- Read: `.fankeel/build/2026-11-17-station-v2/mockup-F9.html` — `settings-profile`、`profile-project`、`profile-steps`、`profile-question`、`profile-write`（:631-648），各狀態（:685-690），以及行為（:905-963）
- Test: `station-ui/src/components/ProfileSetup.test.tsx`

**Interfaces:**
- Consumes: Task 1 的 `AUTHOR`、`GROUPS`、`NAMES`、`QUESTIONS`、`baseName`、`changes`、`evidence`、`lab`、`postProfile`、`profilesOf`、`projectFile`、`recOf`、`short`、`startAnswers`、`visible`、`type Profiles`、`type Question`、`type Suggest`；`getJson<T>(url: string): Promise<Got<T>>`（`@/lib/fetch`）；`StationData`（`@/lib/route`）
- Produces: `export function ProfileSetup(props: { data: StationData | null; nonce?: string; reload(): void }): JSX.Element`（`station-ui/src/components/ProfileSetup.tsx`，index `## 共用介面` 的 `ProfileSetup` 列，J1 import）。根元素是 `<section data-block="settings-profile" id="st-profile">`

**Dispatch:** implementer, opus, high — class architectural floor (dispatchFor, lib/profile.js:498)

1. 寫會失敗的測試。在 `station-ui/src/components/ProfileSetup.test.tsx` 寫：

   ```tsx
   // station-ui/src/components/ProfileSetup.test.tsx — F9 專案設定：答案先選好推薦、表格只列會變的、
   // 「寫入 N 項改動」一次 POST /profile、寫不進去時選擇都還在、換專案另問推薦、不連到詳細設定。
   import { fireEvent, render, screen, waitFor } from '@testing-library/react';
   import { afterEach, describe, expect, it, vi } from 'vitest';
   import { ProfileSetup } from './ProfileSetup';

   const DATA = { sessions: [], nonce: 'n1', profiles: { machine: { values: {} },
     projects: { 'F:\\p': { values: { worktree: 'false', 'land.integration': 'merge', guard: 'ask', 'dispatch.inflight': 8, 'design.mockup': 'opus', 'dispatch.floor': 'sonnet', 'judge.model': 'fable' } } } } };
   const SUG = { front: true, recs: { main: { o: 'merge', src: 'rec', v: { local: 41, pr: 0 } } }, commitFormat: '^(feat|fix|merge): ' };
   type Reply = { status?: number; body: unknown };
   let calls: { url: string; body: URLSearchParams | null }[] = [];
   function serve(table: Record<string, Reply[]>) {
     calls = [];
     vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
       calls.push({ url: String(url), body: (init?.body as URLSearchParams) ?? null });
       const q = table[String(url).split('?')[0]] ?? [{ status: 404, body: 'no such route' }];
       const r = q.length > 1 ? q.shift()! : q[0];
       const text = typeof r.body === 'string' ? r.body : JSON.stringify(r.body);
       return { ok: (r.status ?? 200) < 300, status: r.status ?? 200, text: async () => text, json: async () => JSON.parse(text) } as Response;
     }));
   }
   const QUIET = { '/station/suggest': [{ body: SUG }] };
   const draw = (data: unknown = DATA, props: { nonce?: string } = { nonce: 'n1' }) => {
     const reload = vi.fn();
     return { reload, ...render(<ProfileSetup data={data as never} nonce={props.nonce} reload={reload} />) };
   };
   const rows = (c: HTMLElement) => [...c.querySelectorAll('[data-block="profile-write"] tbody th')].map((t) => t.textContent);
   afterEach(() => vi.unstubAllGlobals());

   describe('ProfileSetup', () => {
     it('F9 profile: answers start on the recommendations, the table lists only what moves, and data-action="write-profile" posts the project once', async () => {
       serve({ ...QUIET, '/profile': [{ body: 'written\n' }] });
       const { container, reload } = draw();
       await screen.findByText(/依據：git 本機 merge 41 次、PR 0 個。/);
       expect(rows(container)).toEqual(['開 worktree', '推不推遠端', '交出去的站', 'gate 頁等你', '離開前']);
       fireEvent.click(container.querySelector('[data-action="commit-format"]')!);
       fireEvent.click(screen.getByRole('button', { name: '寫入 6 項改動' }));
       await screen.findByText(/已寫入 6 項。/);
       const body = calls.find((c) => c.url === '/profile')!.body!;
       expect([body.get('scope'), body.get('project'), body.get('nonce')]).toEqual(['project', 'F:\\p', 'n1']);
       expect(body.getAll('key')).toEqual(['worktree', 'land.push', 'stage.agents', 'gate.station', 'gate.away', 'commit.format']);
       expect(body.getAll('value')).toEqual(['bounded', 'false', 'survey,build,verify', 'off', 'hint', '^(feat|fix|merge): ']);
       expect((container.querySelector('[data-action="write-profile"]') as HTMLButtonElement).disabled).toBe(true);
       expect(reload).toHaveBeenCalledTimes(1);
     });
     it('choosing a PR drops the push question, and 全部套用推薦 brings every answer back', async () => {
       serve(QUIET);
       const { container } = draw();
       await screen.findByText(/依據：git 本機 merge/);
       fireEvent.click(screen.getByLabelText(/開分支發 PR/));
       expect(screen.queryByText('合回去之後，要推到遠端嗎？')).toBeNull();
       fireEvent.click(container.querySelector('[data-action="apply-recs"]')!);
       expect(screen.getByText('合回去之後，要推到遠端嗎？')).toBeTruthy();
       expect((screen.getByLabelText(/開分支，本機 merge 回來/) as HTMLInputElement).checked).toBe(true);
     });
     it('a refused write keeps every choice and offers 再寫一次; with no nonce nothing can be written', async () => {
       serve({ ...QUIET, '/profile': [{ status: 400, body: 'not a profile key/value: x=y\n' }] });
       const { container, reload, unmount } = draw();
       await screen.findByText(/依據：git 本機 merge/);
       fireEvent.click(screen.getByRole('button', { name: '寫入 5 項改動' }));
       expect(await screen.findByText('沒寫進去：not a profile key/value: x=y。你的選擇都還在，再寫一次就好。')).toBeTruthy();
       expect(screen.getByRole('button', { name: '再寫一次 5 項' })).toBeTruthy();
       expect(rows(container)).toHaveLength(5);
       expect(reload).not.toHaveBeenCalled();
       unmount();
       const bare = draw({ ...DATA, nonce: undefined }, {});
       expect(screen.getByText('這頁不是經由監控站伺服器開的，不能寫入。')).toBeTruthy();
       expect((bare.container.querySelector('[data-action="write-profile"]') as HTMLButtonElement).disabled).toBe(true);
     });
     it('another project is picked from the list and asked for its own suggestion; no link to the missing detail page', async () => {
       const two = { ...DATA, profiles: { ...DATA.profiles, projects: { ...DATA.profiles.projects, 'F:\\q': { values: {} } } } };
       serve(QUIET);
       const { container, unmount } = draw(two);
       expect(container.querySelector('a[href^="#/settings/detail"]')).toBeNull();
       fireEvent.click(container.querySelector('[data-block="profile-project"] [aria-haspopup="listbox"]')!);
       fireEvent.change(screen.getByLabelText('找專案'), { target: { value: 'q' } });
       fireEvent.click(screen.getByRole('option', { name: /F:\\q/ }));
       await waitFor(() => expect(calls.some((c) => c.url === '/station/suggest?project=' + encodeURIComponent('F:\\q'))).toBe(true));
       unmount();
       const none = draw({ ...DATA, profiles: { machine: { values: {} }, projects: {} } });
       expect(screen.getByText('還沒有登錄的專案。')).toBeTruthy();
       none.unmount();
       const wait = draw(null);
       expect(wait.container.querySelector('[data-block="profile-project"][data-state="loading"]')).not.toBeNull();
     });
   });
   ```

2. 跑一次，確認它失敗（`./ProfileSetup` 還不存在）：

   ```
   cd station-ui && npx vitest run src/components/ProfileSetup.test.tsx
   ```

3. 寫元件。在 `station-ui/src/components/ProfileSetup.tsx` 寫：

   ```tsx
   // station-ui/src/components/ProfileSetup.tsx — F9 設定頁的「專案設定」段（mockup-F9.html settings-profile）。
   // 一次設一個專案的十題；推薦來自 GET /station/suggest，改動累積成「寫入 N 項改動」一次 POST /profile scope=project。
   // 逐題的詳細設定在 v2 沒有頁面（索引「目前沒有組的功能」），所以這裡不連過去。樣式用 Tailwind，本組沒有 CSS 檔。
   import { useEffect, useState } from 'react';
   import { Check, ChevronDown, ChevronRight, CircleCheck, TriangleAlert } from 'lucide-react';
   import { Button } from '@/components/ui/button';
   import { getJson } from '@/lib/fetch';
   import type { StationData } from '@/lib/route';
   import { AUTHOR, GROUPS, NAMES, QUESTIONS, baseName, changes, evidence, lab, postProfile, profilesOf, projectFile, recOf, short, startAnswers, visible } from '@/lib/profile-setup';
   import type { Profiles, Question, Suggest } from '@/lib/profile-setup';

   const MUTED = 'text-[13px] leading-relaxed text-muted-foreground';
   const TAG = 'inline-flex items-center gap-1 rounded px-1 text-xs font-medium leading-5 shadow-[inset_0_0_0_1px_var(--border)] [&_svg]:size-3.5';
   const PATH = 'min-w-0 truncate font-mono text-xs text-muted-foreground';

   function Slider({ q, value, rec, answer }: { q: Question; value: string; rec: string; answer(id: string, o: string): void }) {
     const i = Math.max(0, q.opts.findIndex((a) => a.o === value));
     const a = q.opts[i];
     return (
       <div className="grid grid-cols-[minmax(0,24rem)_auto] items-center gap-x-4 gap-y-1">
         <input type="range" className="w-full accent-primary" min={1} max={q.opts.length} step={1} value={i + 1} data-q={q.id} aria-label="一次最多派幾個 agent" aria-valuetext={a.t}
           onChange={(e) => answer(q.id, q.opts[Number(e.target.value) - 1].o)} />
         <output className="flex items-center gap-2 tabular-nums">{a.t}{a.o === rec ? <span className={TAG + ' text-[var(--sd-ok)]'}>推薦</span> : null}</output>
         <span className="flex justify-between text-xs text-muted-foreground"><span>1</span><span>20</span><span>無上限</span></span>
       </div>
     );
   }

   type AskProps = { q: Question; sug: Suggest | null; sugErr: boolean; value: string; typed: string; answer(id: string, o: string): void; type(v: string): void };
   function Ask({ q, sug, sugErr, value, typed, answer, type }: AskProps) {
     const r = recOf(q, sug);
     const typing = q.opts.some((a) => a.input && a.o === value);
     return (
       <fieldset className="m-0 flex min-w-0 flex-col gap-2 border-0 p-0" aria-describedby={'why-' + q.id}>
         <legend className="flex flex-wrap items-center gap-x-4 gap-y-2 p-0 text-base font-semibold"><span>{q.title}</span>
           <span className={TAG + (r.src === 'rec' ? ' text-[var(--sd-ok)]' : '')}>{r.src === 'rec' ? '依你的紀錄' : sugErr ? '推薦取不到' : '作者推薦'}</span></legend>
         <p id={'why-' + q.id} className="m-0 max-w-[65ch] text-[13px] text-[var(--sd-muted-ink)]">{q.why + evidence(q, r)}</p>
         {q.slider ? <Slider q={q} value={value} rec={r.o} answer={answer} /> : (
           <div className="flex flex-col divide-y border-y">{q.opts.map((a) => (
             <label key={a.o} className="flex cursor-pointer items-start gap-4 p-2 has-[:checked]:bg-muted has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-ring">
               <input type="radio" className="mt-1 size-4 shrink-0 accent-primary" name={'q-' + q.id} value={a.o} data-q={q.id} checked={value === a.o} onChange={() => answer(q.id, a.o)} />
               <span className="flex min-w-0 flex-col gap-1"><span className="flex flex-wrap items-center gap-x-4 gap-y-1 font-medium [overflow-wrap:anywhere]" dir="auto">{a.t}
                 {a.o === r.o ? <span className={TAG + ' text-[var(--sd-ok)]'}><Check aria-hidden="true" />推薦</span> : null}
                 {a.risk ? <span className={TAG}><TriangleAlert aria-hidden="true" />{a.risk}</span> : null}
                 {a.cost ? <span className={TAG}>花費較高</span> : null}</span>
                 <span className="text-[13px] text-[var(--sd-muted-ink)]">{a.e}</span></span></label>))}</div>
         )}
         {typing ? (
           <span className="flex flex-wrap items-center gap-2"><label className="text-sm font-semibold" htmlFor={'in-' + q.id}>語言名稱</label>
             <input id={'in-' + q.id} className="h-8 w-64 rounded-md border bg-background px-2" placeholder="例：日本語" value={typed} onChange={(e) => type(e.target.value)} /></span>
         ) : null}
       </fieldset>
     );
   }

   function Head() {
     return (
       <div className="flex min-w-0 flex-col gap-2">
         <h2 id="st-profile-h" className="m-0 text-base font-semibold">專案設定</h2>
         <p className={MUTED + ' m-0 max-w-[65ch]'}>十題快速設定，每題都先選好推薦：有紀錄的照你的紀錄，沒有的用作者推薦。</p>
       </div>
     );
   }

   /** 專案設定：一次一個專案；推薦來自 GET /station/suggest，按「寫入 N 項改動」才 POST /profile scope=project，寫完叫 reload()。 */
   export function ProfileSetup({ data, nonce, reload }: { data: StationData | null; nonce?: string; reload(): void }) {
     const p: Profiles = profilesOf(data);
     const dirs = Object.keys(p.projects);
     const token = nonce ?? (typeof data?.nonce === 'string' ? data.nonce : '');
     const [pick, setPick] = useState<string | null>(null);
     const dir = pick && dirs.includes(pick) ? pick : dirs[0] ?? null;
     const [open, setOpen] = useState(false);
     const [pq, setPq] = useState('');
     const [sug, setSug] = useState<Suggest | null>(null);
     const [sugErr, setSugErr] = useState(false);
     const [ans, setAns] = useState(() => startAnswers(null));
     const [inp, setInp] = useState<Record<string, string>>({});
     const [g, setG] = useState(0);
     const [cf, setCf] = useState(false);
     const [state, setState] = useState<'' | 'busy' | 'done' | 'error'>('');
     const [why, setWhy] = useState('');
     const [wrote, setWrote] = useState<{ n: number; vals: Record<string, string> }>({ n: 0, vals: {} });
     useEffect(() => {
       setSug(null); setSugErr(false); setAns(startAnswers(null)); setInp({}); setCf(false); setState(''); setWrote({ n: 0, vals: {} });
       if (!dir) return;
       let live = true;
       void getJson<Suggest>('/station/suggest?project=' + encodeURIComponent(dir)).then((r) => {
         if (!live) return;
         if (!r.ok) { setSugErr(true); return; }
         setSug(r.data);
         // 推薦晚到時只換還停在作者推薦的題；你已經改過的不動（settings-page.js ask()）。
         setAns((a) => ({ ...a, ...Object.fromEntries(QUESTIONS.filter((q) => a[q.id] === AUTHOR[q.id]).map((q) => [q.id, recOf(q, r.data).o])) }));
       });
       return () => { live = false; };
     }, [dir]);

     if (!data) {
       return (
         <section data-block="settings-profile" id="st-profile" className="flex min-w-0 flex-col gap-6" aria-labelledby="st-profile-h"><Head />
           <div data-block="profile-project" data-state="loading" className="flex flex-col gap-2"><span className="text-sm font-semibold">專案</span>
             <div aria-busy="true" className="h-10 w-full rounded-md bg-muted"><span className="sr-only">讀取專案清單</span></div></div>
         </section>
       );
     }
     if (!dir) {
       return (
         <section data-block="settings-profile" id="st-profile" className="flex min-w-0 flex-col gap-6" aria-labelledby="st-profile-h"><Head />
           <div data-block="profile-project" data-state="empty" className="flex flex-col gap-2">
             <span className="text-sm font-semibold">專案 <span className="tabular-nums text-muted-foreground">0 個</span></span>
             <p className="m-0">還沒有登錄的專案。</p>
             <p className={MUTED + ' m-0'}>在專案裡跑一次 <code>/fankeel</code>，它就會出現在這裡；這台機器的設定在上面，不用專案也能改。</p></div>
         </section>
       );
     }
     // 剛寫進去的值在 reload 帶回新資料之前先算進現值，表格不會把剛寫的又列一次。
     const shown: Profiles = { ...p, projects: { ...p.projects, [dir]: { ...p.projects[dir], ...wrote.vals } } };
     const rows = changes(shown, dir, ans, inp, sug, cf);
     const vis = visible(ans, sug);
     const mine = vis.filter((q) => recOf(q, sug).src === 'rec').length;
     const keep = dirs.filter((d) => d.toLowerCase().includes(pq.trim().toLowerCase()));
     const answer = (id: string, o: string) => { setAns((a) => ({ ...a, [id]: o })); setState(''); };
     const write = async () => {
       if (!token || !rows.length) return;
       setState('busy');
       const got = await postProfile('project', dir, rows.map((c) => ({ k: c.k, to: c.to })), token);
       if (!got.ok) { setWhy(got.why); setState('error'); return; }
       setWrote((w) => ({ n: rows.length, vals: { ...w.vals, ...Object.fromEntries(rows.map((c) => [c.k, c.to])) } }));
       setState('done');
       reload();
     };
     const btn = state === 'busy' ? '寫入中⋯' : state === 'error' ? '再寫一次 ' + rows.length + ' 項' : '寫入 ' + rows.length + ' 項改動';
     return (
       <section data-block="settings-profile" id="st-profile" className="flex min-w-0 flex-col gap-6" aria-labelledby="st-profile-h">
         <Head />
         <div data-block="profile-project" className="relative flex max-w-[44rem] flex-col gap-2">
           <span className="text-sm font-semibold" id="st-proj-l">專案 <span className="tabular-nums text-muted-foreground">{dirs.length} 個</span></span>
           <button type="button" className="flex min-h-10 min-w-0 items-center gap-4 rounded-md border bg-background pl-4 pr-2 text-start" aria-haspopup="listbox" aria-expanded={open}
             aria-labelledby="st-proj-l st-proj-v" disabled={state === 'busy' || dirs.length < 2} onClick={() => setOpen(!open)}>
             <span id="st-proj-v" className="flex min-w-0 flex-1 items-baseline gap-4"><b>{baseName(dir)}</b><span className={PATH} title={dir}>{dir}</span></span><ChevronDown className="size-4" aria-hidden="true" /></button>
           {open ? (
             <div className="absolute inset-x-0 top-full z-20 flex flex-col gap-2 rounded-[10px] border bg-popover p-2 text-popover-foreground">
               <input type="search" className="h-8 rounded-md border bg-background px-2" aria-label="找專案" placeholder="找專案：路徑的任一段" value={pq} onChange={(e) => setPq(e.target.value)} autoFocus />
               <div role="listbox" aria-label="專案" className="flex max-h-64 flex-col gap-1 overflow-y-auto">{keep.map((d) => (
                 <button type="button" role="option" key={d} aria-selected={d === dir} className="flex min-h-10 min-w-0 items-center gap-4 rounded-md px-4 text-start aria-selected:bg-muted"
                   onClick={() => { setPick(d); setOpen(false); setPq(''); }}><b>{baseName(d)}</b><span className={PATH}>{d}</span></button>))}</div>
               {keep.length ? null : <p className={MUTED + ' m-0'}>沒有路徑含這段字的專案；清空篩選框就會列出全部。</p>}
             </div>
           ) : null}
         </div>
         <div className="grid items-start gap-8 lg:grid-cols-[16rem_minmax(0,1fr)]">
           <nav data-block="profile-steps" className="flex flex-col gap-4 lg:sticky lg:top-[72px]" aria-label="快速設定的五組">
             <ol className="m-0 flex list-none flex-col gap-2 p-0">{GROUPS.map((x, i) => (
               <li key={x.id}><button type="button" className="flex w-full items-start gap-4 rounded-md p-2 text-start aria-[current=step]:bg-muted" aria-current={i === g ? 'step' : undefined} onClick={() => setG(i)}>
                 <span className="grid size-6 shrink-0 place-items-center rounded-full border-[1.5px] border-current text-xs">{i + 1}</span>
                 <span className="flex min-w-0 flex-col gap-1"><span className="font-medium">{x.n}</span>
                   <span className="text-[13px] text-[var(--sd-muted-ink)]">{vis.filter((q) => q.b === x.id).map((q) => short(q, ans, inp)).join(' · ')}</span></span></button></li>))}</ol>
             <p className={MUTED + ' m-0'}>5 組 · 約 1 分鐘。沒問到的設定維持現在的值。</p>
           </nav>
           <div data-block="profile-question" className="flex min-w-0 flex-col gap-8">
             <h3 className="m-0 flex items-center gap-4 text-base font-semibold"><span className="tabular-nums text-muted-foreground">{g + 1} / 5</span>{GROUPS[g].n}</h3>
             {vis.filter((q) => q.b === GROUPS[g].id).map((q) => (
               <Ask key={q.id} q={q} sug={sug} sugErr={sugErr} value={ans[q.id]} typed={inp[q.id] ?? ''} answer={answer} type={(v) => { setInp((t) => ({ ...t, [q.id]: v })); setState(''); }} />))}
             <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t pt-4"><span className={MUTED}>每題都先選好推薦了：{mine} 題依你的紀錄、{vis.length - mine} 題作者推薦。</span>
               <Button variant="outline" size="sm" data-action="apply-recs" onClick={() => { setAns(startAnswers(sug)); setState(''); }}>全部套用推薦</Button>
               {g < GROUPS.length - 1 ? <Button variant="outline" size="sm" onClick={() => setG(g + 1)}>下一組：{GROUPS[g + 1].n}<ChevronRight aria-hidden="true" /></Button>
                 : <Button variant="outline" size="sm" onClick={() => document.getElementById('st-write')?.scrollIntoView({ block: 'start' })}>看要寫入的改動<ChevronDown aria-hidden="true" /></Button>}</div>
           </div>
         </div>
         <div data-block="profile-write" id="st-write" className="flex flex-col gap-4 border-t pt-6" aria-labelledby="st-write-h">
           <h3 className="m-0 text-sm font-semibold" id="st-write-h">要寫入的改動 <span className="tabular-nums text-muted-foreground">{rows.length} 項</span></h3>
           {state === 'done' ? <p className="m-0 flex items-center gap-2" role="status"><CircleCheck className="size-4 text-[var(--sd-ok)]" aria-hidden="true" />已寫入 {wrote.n} 項。下一個任務開始時照新設定跑；這裡改回去再寫一次就能還原。</p>
             : !rows.length ? <p className={MUTED + ' m-0'}>跟現在一樣，沒有要改的。上面改了答案，這裡就會列出來。</p> : (
               <div className="sd-scroll"><table className="w-full max-w-[48rem] border-collapse text-[13px]">
                 <thead><tr className="text-muted-foreground"><th scope="col" className="border-b p-2 text-start font-normal">設定</th><th scope="col" className="border-b p-2 text-start font-normal">現在</th><th scope="col" className="border-b p-2 text-start font-normal">改成</th></tr></thead>
                 <tbody>{rows.map((c) => (
                   <tr key={c.k}><th scope="row" className="border-b p-2 text-start font-medium">{NAMES[c.k] ?? c.k}</th>
                     <td className="border-b p-2 text-muted-foreground [overflow-wrap:anywhere]"><span dir="auto">{lab(c.k, c.from)}</span></td>
                     <td className="border-b p-2 font-medium [overflow-wrap:anywhere]"><span dir="auto">{lab(c.k, c.to)}</span></td></tr>))}</tbody>
               </table></div>
             )}
           {sug?.commitFormat ? (
             <label className="flex flex-wrap items-center gap-2"><input type="checkbox" className="size-4 accent-primary" data-action="commit-format" checked={cf} disabled={state === 'busy'} onChange={(e) => { setCf(e.target.checked); setState(''); }} />
               一併寫入 commit 格式：從 git log 推得 <code>{sug.commitFormat}</code></label>
           ) : null}
           {state === 'error' ? <p id="st-write-err" className="m-0 text-[13px] text-destructive" role="alert">{'沒寫進去：' + why + '。你的選擇都還在，再寫一次就好。'}</p> : null}
           {token ? null : <p className={MUTED + ' m-0'}>這頁不是經由監控站伺服器開的，不能寫入。</p>}
           <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
             <span className="flex min-w-0 flex-[1_1_24rem] flex-wrap gap-1 text-xs text-muted-foreground">寫到 <span className={PATH} title={projectFile(dir)}>{projectFile(dir)}</span>；沒問到的設定維持現在的值。</span>
             <Button data-action="write-profile" disabled={!token || !rows.length || state === 'busy'} aria-busy={state === 'busy' || undefined}
               aria-describedby={state === 'error' ? 'st-write-err' : undefined} onClick={() => void write()}>{btn}</Button></div>
         </div>
       </section>
     );
   }
   ```

4. 再跑一次，確認通過；接著跑型別檢查和整套測試：

   ```
   cd station-ui && npx vitest run src/components/ProfileSetup.test.tsx && npm run check && npm test
   ```

5. Commit：`feat(station-ui): ProfileSetup — F9 專案的十題快速設定與「寫入 N 項改動」`

## Coverage

本組只涵蓋 F9 的專案設定那一段。配對 QR、手機、介面語言，以及把 `ProfileSetup` 放進頁面，都是 J1 的事。

| promise | task |
|---|---|
| F9 guest 配對手機，3 步，nav → settings，settings (new)，largest block 配對 QR；done when：顯示「已配對」，`data-action="pair"` | J1 管配對 QR 與 `data-action="pair"`。本組是同一頁的專案設定段：Task 2 的 `settings-profile`，測試 `F9 profile: … data-action="write-profile" posts the project once`；純函式在 Task 1 |
| When 換手機或改習慣，guest wants to 改 profile、配對手機，so that 之後的 session 照新設定跑。（settings） | 「改 profile」那一半：Task 1（`changes`、`postProfile`）、Task 2（「寫入 N 項改動」，寫完的訊息是「下一個任務開始時照新設定跑」）；「配對手機」那一半是 J1 的 |
| mockups.md F9：phone.hold、ui.lang 改了就存，專案設定才走「寫入 N 項改動」 | Task 2（`profile-write`、`write-profile`，一次 `POST /profile scope=project`）；改了就存的兩個機器鍵是 J1 的 |
| mockups.md F9：23 題細項只是連結 | struck — v2 沒有 `#/settings/detail` 可連（index「與 mockup 和舊頁不一致、目前沒有組的功能」第三條），所以 Task 2 不放這個連結，測試斷言頁上沒有 `a[href^="#/settings/detail"]` |
