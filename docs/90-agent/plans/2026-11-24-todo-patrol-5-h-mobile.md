---
status: design-intent
task: task-20261124T130719
---

# TODO 全表盤點（第五輪）H mobile Implementation Plan

**Goal:** 手機 /m 的三件事：範圍面板搜尋框離相鄰點擊目標 8px（§10）、gate 面板一次一題、選項與送出不被報告擠下首屏（§11，F1），麥克風在電腦沒裝 JUSSAY 時灰掉並說怎麼辦，偵測中畫骨架、看不出來時給「重新偵測 JUSSAY」（§13，F3）。gate 面板的「答完了／讀取中／讀不到」三格（mockup F1），以及把 JUSSAY 的決定寫進 /m 設計文件、關掉 station-ui-22，放在 [H2](2026-11-24-todo-patrol-5-h2-mobile-states.md)：這組再加就超過 LINE_CAP 800。
**Architecture:** §10 是 Mobile.css 一條規則。§11 在 MobileSession.tsx 裡新寫 `GateAsk` 取代 GateSheet 裡的 MobileAsk（MobileAsk.tsx 不在 H 的 owns；它的 `AskReport`、`answerOf`、`answersOf` 等 export 照用），一次畫一題、‹ › 與題號 chips 換題、選了 220 ms 跳下一題，報告收進「為什麼這樣建議」自己捲。§13 新增 `lib/jussay.js` 偵測，`scripts/station.js` 把結果放上 phone.json 與 mobile.json 的 `jussay`，Composer 拿到 `voice={false}` 時畫灰掉的麥克風與 `m-mic-hint`；`voice={null}`（看不出來）時畫灰掉的麥克風、「連不到電腦」一行、「重新偵測 JUSSAY」（重讀 phone.json）與設定連結；還沒給（phone.json 還沒回）時畫骨架麥克風與「正在看電腦有沒有裝 JUSSAY；打字不用等」。☰ 的「語音 JUSSAY」列寫已裝或還沒裝。
**Tech Stack:** station-ui：React 19.3.1、TypeScript 7.0.2（`tsc --noEmit`）、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3、vaul 1.1.2、lucide-react 1.72.0、Tailwind 4.3.5；node 端 CommonJS、`node --test`。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md)
**Planned at:** bb829ffeb

## Global Constraints

- 不加任何依賴：station-ui 的 devDependencies 全部釘死版本（`station-ui/package.json`），CONTRIBUTING.md:40-41 的 Maintenance 條件要求「no new dependency」。
- `station-ui` 的檢查是 `npm --prefix F:/ymlab/fankeel/station-ui run check`（`tsc --noEmit`）與 `npm --prefix F:/ymlab/fankeel/station-ui test -- <file>`（`vitest run`），`station-ui/package.json:7-9`。
- `assets/station-v2/` 不 commit：由 L 組 `npm --prefix station-ui run build` 產生並 commit（index `## 共用介面`）。Task 1 第 6 步為了在 412×900 實際量，會在本機 build 一次；寫出來的檔不 stage。
- `docs/90-agent/todo/*.md` 只用 `node F:/ymlab/fankeel/scripts/todo.js done <id> --sha <sha>` 改，不手改（index 第 15 行）。
- `scripts/station.js` 只在 G 組改完之後動，而且只加讀 `lib/jussay.js` 的三行（index `## 共用介面` 的 `scripts/station.js` 列）。
- `lib/` 不 require `scripts/` 或 `hooks/`（CONTRIBUTING.md:20）。tests 用 `node --test`；每個 export 都要有 importer，新檔要先 `git add` 才看得到（CONTRIBUTING.md:24，`tests/source.test.js:136-143`）。
- Mobile.css：間距只用 4/8/16/24/32，sheet、卡片圓角 10，按鈕與列 6（Mobile.css:1）；規則不分層，用來蓋過同元素上的 Tailwind 類（Mobile.css:2-3）。
- 整份 Mobile.css 只有一個 `:focus-visible` 選擇器 `:is(.m-phone, .m-sheet) :focus-visible`（MobileCss.test.tsx:114）。
- `@media (pointer: coarse)` 裡每個 `min-block-size` 至少 48px（MobileCss.test.tsx:158-162），不重複 base 已有的同一值（:163-169），`[data-block="m-ask…` 開頭的 48px 手指目標只能是同一條選擇器清單（:248-249）。
- 沒有任何 `[data-block="m-ask` 開頭的規則帶 `line-clamp`（MobileCss.test.tsx:211）。
- `prefers-reduced-motion: reduce` 時 `.m-phone`、`.m-sheet` 底下的動畫一律關掉（Mobile.css:210），新動畫不必自己再寫一份。
- 點擊目標 44px（手指 48px），相鄰的目標相隔 8px（MobileCss.test.tsx:105-112）。
- 提示裡不寫 JUSSAY 的安裝指令（spec §13）。
- 指令一律用絕對路徑 `F:/ymlab/fankeel/...`；只跑自己的測試檔，不跑整套。

## Risks

- G 組還沒拿掉 `/phone/attach` 就改 `scripts/station.js`，兩組的 diff 疊在一起 — Task 2 — 先跑 `git -C F:/ymlab/fankeel grep -n "phone/attach" -- scripts/station.js`，有輸出就停下回報，等 G。
- JUSSAY 怎麼偵測 design 沒驗過（design.md 的 `unverified:`）；`lib/jussay.js` 用「`JUSSAY_HOME` 指到存在的路徑，或 PATH 裡有 `jussay` 執行檔」— Task 2 — 先跑 `command -v jussay; echo "JUSSAY_HOME=$JUSSAY_HOME"`，這台若用別的方式裝了 JUSSAY（例如固定資料夾），把那個位置加進 `detect` 並在回報裡寫明。
- 範圍面板裡跟 `.m-own` 只隔 2px 的是哪個元素沒量過（spec §10「build 用 render 實際量過再定」）— Task 1 — 搜尋框是 `inline-size: 100%`（Mobile.css:135），左右沒有鄰居，所以用 `margin-block: 8px` 同時讓開上下兩邊；第 6 步在 412×900 用 `render.js --a11y` 實際量，`tap-spacing` 裡有 `m-own` 就不關 mobile-1。
- 拿掉 MobileSession.test.tsx 的 MobileAsk mock 之後，九個 gate 測試改成點真的 radio 再按送出；220 ms 的自動跳題計時器可能和假時鐘的 5 s 扣住、2 s 輪詢交錯 — Task 1 — 每個改寫的測試先單獨跑一次（`-t '<測試名>'`），再整檔跑。
- 收起的 `<details>` 裡的報告 jsdom 照樣放在 DOM 裡；測試靠 `textContent` 讀它 — Task 1 — 先確認 `AskReport` 把 `## 報告\n內容` 畫出含「內容」的字（MobileAsk.tsx:303-305 的 `inline(s)` 分支）。
- 第 6 步要本機的 Chrome 和兩個 fixture station（28889 給範圍面板、28890 給 gate 面板）— Task 1 — 先跑 `render.js preflight`；Chrome 或 fixture 起不來，就回報印出來的字，不關 mobile-1 與 station-ui-23。
- focus-station 那道 gate 的報告多長沒量過，station-ui-23 說的是「長報告時」— Task 1 — 第 6 步印出 `m-ask` 的 `firstScreen`；回報裡照 `render.png` 寫報告有沒有長到把選項擠下去的程度。
- Task 3 把「沒給 `voice`」當成還在偵測；MobileSession.tsx 只在 phone.json 還沒回時不給，可是 `MobileMedia.test.tsx` 現有的 25 個 `<Composer` 都沒給 — Task 3 — 第 1 步先用 sed 一次給它們補上 `voice`（= true），數到 25 才往下。

## Task 1: 範圍面板間距與一次一題的 gate 面板

**Flows:** F1

**Files:**
- Modify: `station-ui/src/components/MobileSession.tsx` — 新增 `ADVANCE_MS`、`GateOpt`、`GateAsk`；GateSheet 改畫 `GateAsk`；import 換成 MobileAsk 的 helper
- Modify: `station-ui/src/components/Mobile.css` — `.m-own` 在範圍 sheet 的 `margin-block`；`m-ask-why`、`m-ask-pager`、換題動畫；coarse 清單加 pager
- Read: `station-ui/src/components/MobileAsk.tsx` — `AskReport`、`OTHER`、`answerOf`、`answersOf`、`splitAsk`、`stemOf` 的形狀，與 `Opt`（:100-111）的畫法
- Read: `station-ui/src/lib/model.js` — `RECOMMENDED`、`bareLabel`（:46-47）
- Read: `station-ui/src/components/Mobile.tsx` — 範圍 sheet 的 `.m-own`（:335）
- Read: `.fankeel/render.json` — `m-scope` 與 `m-ask` 兩列的 `url` 和 `act`
- Read: `scripts/render.js` — `preflight`、`--viewport`、`--act`、`--a11y`、`--layout` 的用法（:7-15）
- Test: `station-ui/src/components/MobileSession.test.tsx`
- Test: `station-ui/src/components/MobileCss.test.tsx`

**Interfaces:**
- Consumes: `AskReport({ report: string | null; plain: string[] })`、`OTHER = '__other'`、`answerOf(q, picks, other): string | null`、`answersOf(qs, picks, other): Record<string, string>`、`splitAsk(stem): { pre; ask; post }`、`stemOf(question): string`（MobileAsk.tsx 現有 export）；`RECOMMENDED: RegExp`、`bareLabel(label): string`（model.js）
- Produces: `export const ADVANCE_MS = 220`（MobileSession.tsx）；DOM：`[data-block="m-ask-why"]` 收起的 `<details>`，裡面 `[data-scroll="report"]`；題目在 `[data-scroll="ask"]`，一次只有一個 `[data-page]`；`[data-block="m-ask-pager"]` 內 `data-action="prev"`（aria-label 上一題）、`nav[aria-label="題號"]` 的 chips（`aria-current="step"`）、`data-action="next"`（aria-label 下一題）；選項帶 `data-action="pick"`；`[data-block="m-ask-foot"]` 內「已選 n / m 題」、看得見的「送出後 5 秒內可以復原」與 `data-action="send"`；`[data-block="m-gate-sheet"] [data-block="m-ask"]` 只讓上下捲（`touch-action: pan-y`）

**Dispatch:** implementer, opus — GateAsk 取代 GateSheet 裡的 MobileAsk，九個扣住答案的測試要圍著它改寫；220 ms 跳題、5 s 扣住與 2 s 輪詢三個計時器怎麼交錯要推理，不是照抄。

1. Write the failing tests.

   In `station-ui/src/components/MobileCss.test.tsx`, add as the last `it` of `describe('Mobile.css — the shell …')` (after the `it` that ends at :104):

   ```tsx
     it('the 範圍 search box stays 8px clear of the targets above and below it (mobile-1)', () => {
       const own = decl(BASE, '[data-block="m-scope-sheet"] .m-own');
       expect(Number(/margin-block:\s*(\d+)px/.exec(own)?.[1] ?? 0)).toBeGreaterThanOrEqual(8);
     });
   ```

   In `station-ui/src/components/MobileCss.test.tsx`, add as the last `it` of `describe('Mobile.css — asks and long content …')` (before its closing `});` at :254):

   ```tsx
     it('F1: the 為什麼 row scrolls its report on its own, at most 40dvh; ‹ › are 44px squares, 48px for a finger; chips are square; the ask pans only up and down', () => {
       const rep = decl(BASE, '[data-block="m-ask-why"] > [data-scroll="report"]');
       expect(rep).toMatch(/max-block-size:\s*40dvh/);
       expect(rep).toMatch(/overflow-y:\s*auto/);
       expect(decl(BASE, '[data-block="m-ask-why"] > summary')).toMatch(/min-block-size:\s*44px/);
       const arrow = decl(BASE, '[data-block="m-ask-pager"] > [data-action]');
       expect(arrow).toMatch(/inline-size:\s*44px/);
       expect(arrow).toMatch(/min-block-size:\s*44px/);
       expect(decl(COARSE, '[data-block="m-ask-pager"] > [data-action]')).toMatch(/min-block-size:\s*48px/);
       expect(decl(BASE, '[data-block="m-ask-pager"] nav[aria-label="題號"] > button')).toMatch(/min-inline-size:\s*44px/);
       expect(decl(BASE, '[data-block="m-ask-pager"]')).toMatch(/(?<![-\w])gap:\s*8px/);
       expect(decl(BASE, '[data-block="m-gate-sheet"] [data-block="m-ask"]')).toMatch(/touch-action:\s*pan-y/);
     });
   ```

   In `station-ui/src/components/MobileSession.test.tsx`, delete the MobileAsk mock (:28-40, from the comment `// One button per option of the first question…` through the closing `});` of `vi.mock('@/components/MobileAsk', …)`), and make :72 read:

   ```tsx
   afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
   ```

   In `station-ui/src/components/MobileSession.test.tsx`, change the import at :4 to:

   ```tsx
   import { ADVANCE_MS, MobileSession, dispatchesOf, shortOfAnswers, itemsOf, leftSecs, paneSwipe, posOf, sayWhy, toolSum } from './MobileSession';
   ```

   In `station-ui/src/components/MobileSession.test.tsx`, make the comment above `describe('MobileSession on another computer', …)` (:148-149) stop naming the attach route G removes (station-116's done condition counts every mention of that route left under `station-ui/`; G handed this line to H):

   ```tsx
   // A session on another computer (Mobile.tsx #/s/<id>?m=<machine>): scripts/station.js passes phone.json, /answer
   // and /phone/say on through /station/peer/<machine>/ (lib/peers.js FORWARD), with that computer's token.
   ```

   In `station-ui/src/components/MobileSession.test.tsx`, replace everything from `const Q = 'Design -> Plan | fankeel : 照這份設計進 plan？';` (:490) to the end of the file with:

   ```tsx
   const Q = 'Design -> Plan | fankeel : 照這份設計進 plan？';
   const GATE = { questions: [{ header: 'Design -> Plan', question: Q, options: [{ label: '再改設計' }, { label: 'Go to Plan (Recommended)' }] }], since: T0 - 60e3, until: T0 + 98e3, plain: ['做了什麼：設計寫好了'], report: '## 報告\n內容' };
   const GATE2 = { questions: [{ question: 'Q1？', options: [{ label: 'a1' }, { label: 'a2' }] }, { question: 'Q2？', options: [{ label: 'b1' }, { label: 'b2' }] }], since: T0 - 60e3, until: T0 + 98e3 };
   const GATE4 = {
     questions: [1, 2, 3, 4].map((k) => ({ header: '題 ' + k, question: 'Q' + k + '？', options: [{ label: 'r' + k + ' (Recommended)', description: '建議的' }, { label: 'o' + k }] })),
     since: T0 - 60e3, until: T0 + 98e3, plain: ['做了什麼：盤點'], report: '## 報告\n' + '很長的一段報告。'.repeat(400),
   };
   const answers = (hits: Hit[]) => hits.filter((h) => h.url.endsWith('/answer')).map((h) => JSON.parse(new URLSearchParams(h.init!.body as URLSearchParams).get('answers')!));
   const peek = () => document.querySelector('[data-block="m-gate-peek"]') as HTMLElement;
   const sheet = () => document.querySelector('[data-block="m-gate-sheet"]');
   const GO = { name: /^Go to Plan/ };
   /** 送出在 sheet 的拇指區；Composer 的 mock 也有一顆「送出下一句」，所以只在 sheet 裡找。 */
   const sendIn = () => within(sheet() as HTMLElement).getByRole('button', { name: /^送出/ });
   const h2 = () => sheet()!.querySelector('[data-page] h2')!.textContent;

   describe('MobileSession gate sheet', () => {
     it('a gate raises its sheet with the 為什麼 row folded; a pick and 送出 are held 5 s in the peek, then posted with no nonce', async () => {
       const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': created });
       mount();
       const go = await screen.findByRole('radio', GO);
       const why = sheet()!.querySelector('[data-block="m-ask-why"]') as HTMLDetailsElement;
       expect([why.open, why.textContent!.includes('設計寫好了'), why.textContent!.includes('內容')]).toEqual([false, true, true]);
       expect(screen.getByRole('link', { name: '看完整報告' }).getAttribute('href')).toBe('/f/s1/gate');
       vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
       fireEvent.click(go);
       expect(sheet()).not.toBeNull();
       fireEvent.click(sendIn());
       expect(sheet()).toBeNull();
       expect([peek().getAttribute('data-state'), peek().textContent!.includes('已送出「Go to Plan」')]).toEqual(['sent', true]);
       expect(answers(hits)).toEqual([]);
       await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
       const b = bodyOf(hits, '/answer');
       expect(JSON.parse(b.get('answers')!)).toEqual({ [Q]: 'Go to Plan (Recommended)' });
       expect([b.get('id'), b.get('root'), b.get('nonce')]).toEqual(['s1', ROOT, '']);
     });

     it('看完整報告 comes before the ask in the sheet, so reading and focus order follow the row it sits on', async () => {
       stub({ '/station/phone.json': json(view({ gate: GATE })) });
       mount();
       await screen.findByRole('radio', GO);
       const link = within(sheet() as HTMLElement).getByRole('link', { name: '看完整報告' });
       expect(link.compareDocumentPosition(sheet()!.querySelector('[data-block="m-ask"]')!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
     });

     it('復原答案 inside the hold posts nothing and brings 回答這題 back without raising the sheet again', async () => {
       const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': created });
       mount();
       const go = await screen.findByRole('radio', GO);
       vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
       fireEvent.click(go);
       fireEvent.click(sendIn());
       fireEvent.click(screen.getByRole('button', { name: '復原答案' }));
       await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
       expect([answers(hits), sheet()]).toEqual([[], null]);
       expect(within(peek()).getByRole('button', { name: /回答這題/ })).toBeTruthy();
     });

     it('稍後再答 and Android back fold the sheet to the peek; 回答這題 and 進度 › 回答這題 open it again', async () => {
       stub({ '/station/phone.json': json(view({ gate: GATE })) });
       mount();
       await screen.findByRole('radio', GO);
       fireEvent.click(screen.getByRole('button', { name: '稍後再答' }));
       await waitFor(() => expect(sheet()).toBeNull());
       expect(peek().textContent).toContain(Q);
       fireEvent.click(within(peek()).getByRole('button', { name: /回答這題/ }));
       await screen.findByRole('radio', GO);
       act(() => { window.dispatchEvent(new PopStateEvent('popstate')); });
       await waitFor(() => expect(sheet()).toBeNull());
       fireEvent.click(tab('進度'));
       fireEvent.click(within(await shown('m-gate-now')).getByRole('button', { name: '回答這題' }));
       expect(await screen.findByRole('radio', GO)).toBeTruthy();
     });

     it('a two-question gate says 2 題 and sends both answers in one /answer, the unpicked one as its first option', async () => {
       vi.useFakeTimers();
       const hits = stub({ '/station/phone.json': json(view({ gate: GATE2 })), '/answer': created });
       mount();
       await tick();
       expect(peek().textContent).toContain('2 題');
       fireEvent.click(screen.getByRole('radio', { name: /^a2/ }));
       fireEvent.click(sendIn());
       expect(peek().textContent).toContain('已送出「2 個答案」');
       await tick(HOLD_MS + 10);
       expect(answers(hits)).toEqual([{ 'Q1？': 'a2', 'Q2？': 'b1' }]);
     });

     it('a held answer whose gate goes away is not sent, and says so', async () => {
       vi.useFakeTimers();
       let cur = view({ gate: GATE });
       const hits = stub({ '/station/phone.json': () => json(cur)(), '/answer': created });
       mount();
       await tick();
       fireEvent.click(screen.getByRole('radio', GO));
       fireEvent.click(sendIn());
       cur = view();
       await tick(2000);
       expect(screen.getByRole('alert').textContent).toContain('已經在終端答了');
       await tick(HOLD_MS);
       expect(answers(hits)).toEqual([]);
     });

     it('a gate past its time is handed back to the terminal: no sheet, and the composer says a line', async () => {
       const hits = stub({ '/station/phone.json': json(view({ gate: { ...GATE, until: T0 - 1000 } })), '/phone/say': created });
       mount();
       await waitFor(() => expect(peek()?.getAttribute('data-state')).toBe('gone'));
       // The sheet rises from an effect after the render that drew the peek, so a sync check would pass too early.
       await expect(screen.findByRole('radio', GO, { timeout: 300 })).rejects.toThrow();
       expect(sheet()).toBeNull();
       fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
       await waitFor(() => expect(hits.some((h) => h.url === '/phone/say')).toBe(true));
     });

     it('on a one-question gate the composer sends its words as the answer', async () => {
       const hits = stub({ '/station/phone.json': json(view({ gate: GATE })), '/answer': created });
       mount();
       await screen.findByRole('radio', GO);
       fireEvent.click(screen.getByRole('button', { name: '稍後再答' }));
       await waitFor(() => expect(sheet()).toBeNull());
       vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
       fireEvent.click(screen.getByRole('button', { name: '送出下一句' }));
       await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
       expect(answers(hits)).toEqual([{ [Q]: '下一句' }]);
       expect(hits.some((h) => h.url === '/phone/say')).toBe(false);
     });

     it('another computer\'s gate is answered through /station/peer/<machine>/answer and links no /f/ report; offline, the sheet stays up but cannot send: 開機後才能答', async () => {
       const P = '/station/peer/lab-pc';
       let up = true;
       const hits = stub({ [P + '/station/phone.json']: () => (up ? json(view({ id: 's9', gate: GATE }))() : new Response('cannot reach lab-pc', { status: 502 })), [P + '/answer']: created });
       const first = render(<MobileSession id="s9" machine="lab-pc" back={() => {}} />);
       const go = await screen.findByRole('radio', GO);
       expect(screen.queryByRole('link', { name: '看完整報告' })).toBeNull();
       vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
       fireEvent.click(go);
       fireEvent.click(sendIn());
       await act(() => vi.advanceTimersByTimeAsync(HOLD_MS + 10));
       expect(bodyOf(hits, P + '/answer').get('id')).toBe('s9');
       expect(hits.filter((h) => !h.url.startsWith(P + '/'))).toEqual([]);
       first.unmount();
       vi.useRealTimers();
       render(<MobileSession id="s9" machine="lab-pc" back={() => {}} />);
       await screen.findByRole('radio', GO);
       up = false;
       await waitFor(() => expect((screen.getByRole('radio', GO) as HTMLButtonElement).disabled).toBe(true), { timeout: 3000 });
       expect([Boolean(sheet()), (sendIn() as HTMLButtonElement).disabled, sheet()!.textContent!.includes('開機後才能答'), peek().textContent!.includes('開機後才能答')]).toEqual([true, true, true, true]);
     });

     it('one failed read of another computer while on question 3 of 3 keeps the picks once the next read succeeds', async () => {
       vi.useFakeTimers();
       const P = '/station/peer/lab-pc';
       const G3 = { questions: ['Q1？', 'Q2？', 'Q3？'].map((q, i) => ({ question: q, options: [{ label: 'x' + i }, { label: 'y' + i }] })), since: T0 - 60e3, until: T0 + 98e3 };
       let up = true;
       stub({ [P + '/station/phone.json']: () => (up ? json(view({ id: 's9', gate: G3 }))() : new Response('cannot reach lab-pc', { status: 502 })) });
       render(<MobileSession id="s9" machine="lab-pc" back={() => {}} />);
       await tick();
       fireEvent.click(screen.getByRole('radio', { name: /^y0/ }));
       fireEvent.click(screen.getByRole('button', { name: '下一題' }));
       fireEvent.click(screen.getByRole('radio', { name: /^y1/ }));
       await tick(ADVANCE_MS);
       expect(h2()).toBe('Q3？');
       up = false;
       await tick(2000);
       expect([Boolean(sheet()), (screen.getByRole('radio', { name: /^y2/ }) as HTMLButtonElement).disabled]).toEqual([true, true]);
       up = true;
       await tick(2000);
       fireEvent.click(screen.getByRole('button', { name: '上一題' }));
       expect(screen.getByRole('radio', { name: /^y1/ }).getAttribute('aria-checked')).toBe('true');
       fireEvent.click(screen.getByRole('button', { name: '上一題' }));
       expect(screen.getByRole('radio', { name: /^y0/ }).getAttribute('aria-checked')).toBe('true');
     });

     it('a multiSelect answer says its picks without (Recommended)', () => {
       const q = { question: 'M？', multiSelect: true, options: [{ label: 'A (Recommended)' }, { label: 'B' }] };
       expect(shortOfAnswers([q], { 'M？': 'A (Recommended), B' })).toBe('A, B');
       expect(shortOfAnswers([q], { 'M？': 'B, 自己寫的' })).toBe('B, 自己寫的');
     });
   });

   describe('MobileSession gate sheet, one question at a time (design §11, mockup F1)', () => {
     it('with a long report the options and 送出 sit outside the report\'s scroller, the 為什麼 row starts folded, and only one question is drawn', async () => {
       stub({ '/station/phone.json': json(view({ gate: GATE4 })) });
       mount();
       await screen.findByRole('radio', { name: /^r1/ });
       const report = sheet()!.querySelector('[data-scroll="report"]')!;
       expect(report.querySelector('[data-block="m-ask-report"]')).not.toBeNull();
       expect([...sheet()!.querySelectorAll('[role="radio"], [data-action="send"]')].filter((el) => report.contains(el))).toEqual([]);
       expect(sheet()!.querySelectorAll('[data-action="send"]')).toHaveLength(1);
       expect((sheet()!.querySelector('[data-block="m-ask-why"]') as HTMLDetailsElement).open).toBe(false);
       expect(sheet()!.querySelector('[data-block="m-ask-why"] > summary')!.textContent).toBe('為什麼這樣建議');
       expect(sheet()!.querySelectorAll('[data-page]')).toHaveLength(1);
     });

     it('› and ‹ change the question; a chip jumps to its question and carries aria-current', async () => {
       stub({ '/station/phone.json': json(view({ gate: GATE4 })) });
       mount();
       await screen.findByRole('radio', { name: /^r1/ });
       expect(h2()).toBe('Q1？');
       expect((screen.getByRole('button', { name: '上一題' }) as HTMLButtonElement).disabled).toBe(true);
       fireEvent.click(screen.getByRole('button', { name: '下一題' }));
       expect(h2()).toBe('Q2？');
       fireEvent.click(screen.getByRole('button', { name: '上一題' }));
       expect(h2()).toBe('Q1？');
       const chips = within(screen.getByRole('navigation', { name: '題號' })).getAllByRole('button');
       expect(chips).toHaveLength(4);
       fireEvent.click(chips[3]);
       expect([h2(), chips[3].getAttribute('aria-current'), chips[0].getAttribute('aria-current')]).toEqual(['Q4？', 'step', null]);
       expect((screen.getByRole('button', { name: '下一題' }) as HTMLButtonElement).disabled).toBe(true);
     });

     it('a pick moves on after 220 ms and 其他 does not; a sideways swipe on the question changes it too', async () => {
       vi.useFakeTimers();
       stub({ '/station/phone.json': json(view({ gate: GATE4 })) });
       mount();
       await tick();
       fireEvent.click(screen.getByRole('radio', { name: /^o1/ }));
       expect(h2()).toBe('Q1？');
       await tick(ADVANCE_MS);
       expect(h2()).toBe('Q2？');
       fireEvent.click(screen.getByRole('radio', { name: /^其他/ }));
       await tick(ADVANCE_MS);
       expect(h2()).toBe('Q2？');
       const pane = sheet()!.querySelector('[data-scroll="ask"]')!;
       fireEvent.touchStart(pane, { touches: [{ clientX: 300, clientY: 400 }] });
       fireEvent.touchEnd(pane, { changedTouches: [{ clientX: 200, clientY: 405 }] });
       expect(h2()).toBe('Q3？');
       fireEvent.touchStart(pane, { touches: [{ clientX: 300, clientY: 400 }] });
       fireEvent.touchEnd(pane, { changedTouches: [{ clientX: 400, clientY: 402 }] });
       expect(h2()).toBe('Q2？');
     });

     it('送出 can be pressed before every question is answered: the foot says 已選 1 / 4 題 and the button how many go as recommended', async () => {
       vi.useFakeTimers();
       const hits = stub({ '/station/phone.json': json(view({ gate: GATE4 })), '/answer': created });
       mount();
       await tick();
       fireEvent.click(screen.getByRole('radio', { name: /^o1/ }));
       const foot = sheet()!.querySelector('[data-block="m-ask-foot"]') as HTMLElement;
       expect(foot.textContent).toContain('已選 1 / 4 題');
       expect(within(foot).getByText('送出後 5 秒內可以復原').closest('.sr-only')).toBeNull();
       const send = within(foot).getByRole('button', { name: /^送出/ }) as HTMLButtonElement;
       expect([send.textContent, send.disabled]).toEqual(['送出 4 個答案（3 題照建議）', false]);
       fireEvent.click(send);
       await tick(HOLD_MS + 10);
       expect(answers(hits)).toEqual([{ 'Q1？': 'o1', 'Q2？': 'r2 (Recommended)', 'Q3？': 'r3 (Recommended)', 'Q4？': 'r4 (Recommended)' }]);
     });
   });
   ```

2. Run them and watch them fail.

   ```sh
   npm --prefix F:/ymlab/fankeel/station-ui test -- src/components/MobileCss.test.tsx src/components/MobileSession.test.tsx
   ```

   Expected: the import of `ADVANCE_MS` fails (MobileSession.tsx does not export it), and the two new MobileCss tests fail on the missing `[data-block="m-scope-sheet"] .m-own` and `[data-block="m-ask-why"] > [data-scroll="report"]` rules.

3. Write the CSS.

   In `station-ui/src/components/Mobile.css`, add right after the `[data-block="m-scope-sheet"] input[type="search"]` rule (:135):

   ```css
   /* 搜尋框（mobile-1）：寬 100%，鄰居只在上下；上下各讓 8px，和說明字、第一列「全部機器」都不貼著。 */
   [data-block="m-scope-sheet"] .m-own { margin-block: 8px; }
   ```

   In `station-ui/src/components/Mobile.css`, add right after the `[data-block="m-gate-sheet"] .m-sheet-body > div:has(> [data-block="m-ask"])` rule (:307):

   ```css
   /* 一次一題（design §11，mockup F1）：「為什麼這樣建議」一列 44px 灰字、收起時不帶摘要；打開時報告在自己的捲動區、最多 40dvh，選項與送出在它外面；題目區只讓上下捲，左右滑留給換題（mockup F1）。 */
   [data-block="m-gate-sheet"] [data-block="m-ask"] { touch-action: pan-y; }
   [data-block="m-ask-why"] { flex-shrink: 0; margin-inline: 16px; border-block-end: 1px solid var(--border); }
   [data-block="m-ask-why"] > summary { display: flex; align-items: center; gap: 8px; min-block-size: 44px; list-style: none; color: var(--muted-foreground); font-size: 14px; line-height: 1.4; cursor: pointer; user-select: none; touch-action: manipulation; }
   [data-block="m-ask-why"] > summary::-webkit-details-marker { display: none; }
   [data-block="m-ask-why"][open] > summary svg { transform: rotate(90deg); }
   [data-block="m-ask-why"] > [data-scroll="report"] { max-block-size: 40dvh; overflow-y: auto; overscroll-behavior: contain; }
   /* ‹ 題號 › 一列（mockup F1 mk-pager）：‹ › 是 44px 方鈕，中間的題號 chips 也是方的、只寫號碼。 */
   [data-block="m-ask-pager"] { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
   [data-block="m-ask-pager"] > [data-action] { display: inline-grid; place-items: center; flex-shrink: 0; inline-size: 44px; min-block-size: 44px; padding: 0; border: 1px solid color-mix(in oklch, var(--foreground) 45%, transparent); border-radius: 6px; background: transparent; color: inherit; touch-action: manipulation; }
   [data-block="m-ask-pager"] > [data-action]:disabled { opacity: 0.4; }
   [data-block="m-ask-pager"] nav[aria-label="題號"] > button { justify-content: center; min-inline-size: 44px; padding-inline: 8px; }
   [data-block="m-ask"] [data-page][data-in="next"] { animation: m-ask-in-next 180ms ease-out; }
   [data-block="m-ask"] [data-page][data-in="prev"] { animation: m-ask-in-prev 180ms ease-out; }
   @keyframes m-ask-in-next { from { opacity: 0; transform: translateX(16px); } }
   @keyframes m-ask-in-prev { from { opacity: 0; transform: translateX(-16px); } }
   ```

   In `station-ui/src/components/Mobile.css`, replace the coarse rule at :310 (the one selector list of the ask's 48px finger targets) with:

   ```css
     [data-block="m-ask-foot"] [data-slot="button"], [data-block="m-ask-foot"] nav[aria-label="題號"] > button, [data-block="m-ask-pager"] > [data-action], [data-block="m-ask"][data-compact] [role="group"] > button, [data-block="m-ask"] [data-action="stem-more"], [data-block="m-ask-report"] button:not([data-slot]), [data-block="m-ask-report"] [data-slot="button"], [data-block="m-ask-review"] [data-slot="button"] { min-block-size: 48px; }
   ```

4. Write GateAsk.

   In `station-ui/src/components/MobileSession.tsx`, replace the imports at :4, :6 and :9 with:

   ```tsx
   import { useEffect, useId, useRef, useState } from 'react';
   import { Check, ChevronLeft, ChevronRight, ChevronUp, CirclePause, CircleStop, Copy, Ellipsis, Laptop, Moon, Play, Wrench } from 'lucide-react';
   import { AskReport, OTHER, answerOf, answersOf, splitAsk, stemOf } from '@/components/MobileAsk';
   import { RECOMMENDED, bareLabel } from '@/lib/model.js';
   ```

   In `station-ui/src/components/MobileSession.tsx`, replace GateSheet's doc comment and its `<MobileAsk … />` line (:137 and :147) so the function reads:

   ```tsx
   /** 回答的 sheet（prototype m-gate-sheet）：GateAsk 一次畫一題、底部釘著已選幾題與送出；送出就收起，扣著的答案在 GatePeek 倒數。 */
   function GateSheet({ id, task, gate, local, off, onSend, onClose }: { id: string; task: string; gate: NonNullable<PhoneView['gate']>; local: boolean; off: boolean; onSend(answers: Record<string, string>): void; onClose(): void }) {
     const n = gate.questions.length;
     return (
       <Sheet block="m-gate-sheet" title={'回答「' + task + '」' + (n > 1 ? '的 ' + n + ' 題' : '')} hint="選好就送出；送出後 5 秒內可以在回覆框上方復原" onClose={onClose}>
         {/* /f/ is a redirect into this station's desktop shell (scripts/station.js /f/<id>/<tab>): another computer's report is read on that computer. */}
         {local && <a className="sd-link inline-flex min-h-11 items-center" href={'/f/' + encodeURIComponent(id) + '/gate'}>看完整報告</a>}
         <Button type="button" variant="outline" className="m-btn self-end" data-action="close-gate" onClick={onClose}>稍後再答</Button>
         {off && <p className="text-xs text-muted-foreground">那台電腦連不上，開機後才能答</p>}
         <div className="flex min-h-0 flex-1 flex-col">
           <GateAsk questions={gate.questions} plain={gate.plain ?? []} report={gate.report ?? null} disabled={off} onSend={onSend} />
         </div>
       </Sheet>
     );
   }
   ```

   In `station-ui/src/components/MobileSession.tsx`, add right above GateSheet:

   ```tsx
   /** 選了之後多久跳到下一題（design §11）：先讓打勾看得到；「其他」與複選不跳。 */
   export const ADVANCE_MS = 220;

   type OptProps = { role: 'radio' | 'checkbox'; on: boolean; label: string; rec: boolean; description?: string; disabled?: boolean; onClick(): void };
   /** 一個選項（照 MobileAsk 的 Opt）：說明夾到兩行，選了才整段展開。 */
   function GateOpt({ role, on, label, rec, description, disabled, onClick }: OptProps) {
     const mark = 'mt-0.5 grid size-5 shrink-0 place-items-center border ' + (role === 'checkbox' ? 'rounded-sm' : 'rounded-full') + (on ? ' border-primary bg-primary text-primary-foreground' : '');
     return (
       <button type="button" role={role} aria-checked={on} data-action="pick" data-rec={rec || undefined} disabled={disabled} onClick={onClick} className="flex min-h-11 w-full items-start gap-3 rounded-lg border bg-card p-3 text-start">
         <span aria-hidden="true" className={mark}>{on ? <Check className="size-3.5" /> : null}</span>
         <span className="flex min-w-0 flex-col gap-0.5">
           <span dir="auto" className="font-medium">{label}{rec ? <span className="ms-2 rounded bg-muted px-1.5 py-0.5 text-xs font-normal">建議</span> : null}</span>
           {description ? <small dir="auto" className={'text-sm text-muted-foreground' + (on ? '' : ' line-clamp-2')}>{description}</small> : null}
         </span>
       </button>
     );
   }

   type AskProps = { questions: PQuestion[]; plain: string[]; report: string | null; disabled?: boolean; onSend(answers: Record<string, string>): void };
   /** sheet 裡的題目（design §11，mockup F1）：一次一題，‹ ›、左右滑或題號 chips 換題；選了 ADVANCE_MS 後跳下一題；
    *  報告收成「為什麼這樣建議」一列、在自己的捲動區；底部釘著「已選 n / m 題」與送出，沒答完也能送，沒選的照建議（answersOf）。 */
   function GateAsk(p: AskProps) {
     const qs = p.questions, n = qs.length, uid = useId();
     const sig = qs.map((q) => q.question).join('\n');
     const [seen, setSeen] = useState(sig);
     const [cur, setCur] = useState(0);
     const [dir, setDir] = useState<'next' | 'prev' | null>(null);
     const [picks, setPicks] = useState<string[][]>(() => qs.map(() => []));
     const [other, setOther] = useState<string[]>(() => qs.map(() => ''));
     // at: the question on screen, read by the advance timer and the swipe, which run from closures made earlier.
     const at = useRef(0);
     at.current = cur;
     const timer = useRef<number | undefined>(undefined);
     const touch = useRef<{ x: number; y: number } | null>(null);
     const pane = useRef<HTMLDivElement>(null);
     // 換了一組題目（同一個 session 的下一個提問）：選過的不帶過去；同一組每 2 秒重讀一次不算換。
     if (seen !== sig) { setSeen(sig); setCur(0); setDir(null); setPicks(qs.map(() => [])); setOther(qs.map(() => '')); }
     useEffect(() => () => window.clearTimeout(timer.current), []);
     useEffect(() => {
       if (!dir) return;
       if (pane.current) pane.current.scrollTop = 0;
       pane.current?.querySelector<HTMLElement>('[data-page] h2')?.focus({ preventScroll: true });
     }, [cur, dir]);
     const go = (k: number) => {
       if (k < 0 || k >= n || k === at.current) return;
       window.clearTimeout(timer.current);
       setDir(k > at.current ? 'next' : 'prev');
       at.current = k;
       setCur(k);
     };
     const done = (i: number) => answerOf(qs[i], picks[i] ?? [], other[i] ?? '') !== null;
     const hasRec = (q: PQuestion) => q.options.some((o) => RECOMMENDED.test(o.label));
     const nDone = qs.filter((_, i) => done(i)).length;
     const nRec = qs.filter((q, i) => !done(i) && hasRec(q)).length;
     const nFirst = qs.filter((q, i) => !done(i) && !hasRec(q) && q.options.length > 0).length;
     const rest = [nRec ? nRec + ' 題照建議' : '', nFirst ? nFirst + ' 題送第一個' : ''].filter(Boolean).join('、');
     const word = (i: number) => (picks[i] ?? []).map((l) => (l === OTHER ? (other[i] ?? '').trim() : bareLabel(l))).filter(Boolean).join('、');
     const label = n === 1 && done(0) ? '送出「' + word(0) + '」' : '送出' + (n > 1 ? ' ' + n + ' 個答案' : '') + (rest ? '（' + rest + '）' : '');
     const pick = (qi: number, l: string) => {
       const multi = Boolean(qs[qi].multiSelect);
       setPicks((all) => all.map((c, i) => (i !== qi ? c : multi ? (c.includes(l) ? c.filter((x) => x !== l) : [...c, l]) : [l])));
       if (multi || l === OTHER || qi + 1 >= n) return;
       window.clearTimeout(timer.current);
       timer.current = window.setTimeout(() => { if (at.current === qi) go(qi + 1); }, ADVANCE_MS);
     };
     const type = (qi: number, t: string) => setOther((all) => all.map((x, i) => (i === qi ? t : x)));
     const q = qs[cur];
     if (!q) return null;
     const stem = splitAsk(stemOf(q.question)), multi = Boolean(q.multiSelect), role = multi ? 'checkbox' : 'radio';
     const on = picks[cur] ?? [];
     const qid = uid + '-q';
     return (
       <div data-block="m-ask" className="flex min-h-0 flex-1 flex-col">
         {p.report || p.plain.length ? (
           <details data-block="m-ask-why">
             <summary data-action="why"><ChevronRight aria-hidden="true" className="size-4 shrink-0" /><span>為什麼這樣建議</span></summary>
             <div data-scroll="report"><AskReport report={p.report} plain={p.plain} /></div>
           </details>
         ) : null}
         <div ref={pane} data-scroll="ask" className="min-h-0 flex-1 overflow-y-auto px-4 pb-4"
           onTouchStart={(e) => { const t = e.touches[0]; touch.current = t && !(e.target as HTMLElement).closest('textarea') ? { x: t.clientX, y: t.clientY } : null; }}
           onTouchEnd={(e) => {
             const s = touch.current, t = e.changedTouches[0];
             touch.current = null;
             const d = s && t ? paneSwipe(s.x, t.clientX - s.x, t.clientY - s.y, window.innerWidth) : 0;
             if (d) go(at.current + d);
           }}>
           <p className="sr-only" aria-live="polite">{dir ? '第 ' + (cur + 1) + ' 題，共 ' + n + ' 題' : ''}</p>
           <section key={cur} data-page data-qp={cur} data-in={dir ?? undefined} aria-labelledby={qid} className="flex flex-col gap-2">
             <p className="text-xs text-muted-foreground">{(n > 1 ? '第 ' + (cur + 1) + ' 題，共 ' + n + ' 題 · ' : '') + (q.header ?? '')}{multi ? <> · <b>可以選幾個</b></> : null}</p>
             {stem.pre ? <p dir="auto" className="whitespace-pre-line text-sm text-muted-foreground">{stem.pre}</p> : null}
             <h2 id={qid} tabIndex={-1} dir="auto" className="outline-none">{stem.ask}</h2>
             {stem.post ? <p dir="auto" className="whitespace-pre-line text-sm text-muted-foreground">{stem.post}</p> : null}
             <div role={multi ? 'group' : 'radiogroup'} aria-labelledby={qid} className="flex flex-col gap-2 pt-1">
               {q.options.map((o) => <GateOpt key={o.label} role={role} on={on.includes(o.label)} label={bareLabel(o.label)} rec={RECOMMENDED.test(o.label)} description={o.description} disabled={p.disabled} onClick={() => pick(cur, o.label)} />)}
               <GateOpt role={role} on={on.includes(OTHER)} label="其他（自己寫）" rec={false} description="選項都不對時寫你的答案，Claude 會讀到原文。" disabled={p.disabled} onClick={() => pick(cur, OTHER)} />
               {on.includes(OTHER) ? (
                 <label className="flex flex-col gap-1 text-sm"><span>{'你的答案' + (multi ? '（跟勾的一起送出）' : '')}</span>
                   <textarea autoFocus rows={3} dir="auto" enterKeyHint="done" value={other[cur] ?? ''} disabled={p.disabled} onChange={(e) => type(cur, e.target.value)} /></label>
               ) : null}
             </div>
           </section>
         </div>
         <div data-block="m-ask-foot" className="flex flex-col gap-2 border-t px-4">
           {n > 1 ? (
             <div data-block="m-ask-pager">
               <button type="button" data-action="prev" aria-label="上一題" title="上一題" disabled={cur === 0} onClick={() => go(cur - 1)}><ChevronLeft aria-hidden="true" className="size-5" /></button>
               <nav aria-label="題號" className="flex gap-2">
                 {qs.map((x, i) => (
                   <button key={i} type="button" data-step={i} data-done={done(i) || undefined} aria-current={i === cur ? 'step' : undefined} onClick={() => go(i)} className="flex min-h-11 items-center">
                     <span aria-hidden="true" className="grid size-5 place-items-center rounded-full bg-muted text-xs">{done(i) ? <Check className="size-3.5" /> : i + 1}</span>
                     <span className="sr-only">{'第 ' + (i + 1) + ' 題' + (x.header ? ' ' + x.header : '') + (done(i) ? '，已選' : '，還沒選')}</span>
                   </button>
                 ))}
               </nav>
               <button type="button" data-action="next" aria-label="下一題" title="下一題" disabled={cur === n - 1} onClick={() => go(cur + 1)}><ChevronRight aria-hidden="true" className="size-5" /></button>
             </div>
           ) : null}
           <div className="flex items-center gap-2">
             <p className="flex min-w-0 flex-1 flex-col text-xs text-muted-foreground"><span>已選 <b className="tabular-nums text-foreground">{nDone + ' / ' + n}</b> 題</span><span>送出後 5 秒內可以復原</span></p>
             <Button type="button" data-action="send" disabled={p.disabled} onClick={() => p.onSend(answersOf(qs, picks, other))}>{label}</Button>
           </div>
         </div>
       </div>
     );
   }
   ```

   `paneSwipe` is the existing export further down the same file (:169); it drops a swipe that starts within 24px of either edge (Android's back gesture) and needs 60px across, 40px down at most.

5. Run them and watch them pass, then type-check.

   ```sh
   npm --prefix F:/ymlab/fankeel/station-ui test -- src/components/MobileCss.test.tsx src/components/MobileSession.test.tsx
   npm --prefix F:/ymlab/fankeel/station-ui run check
   ```

6. Measure both done conditions at 412×900 in a real browser.

   mobile-1 and station-ui-23 close on what a 412×900 screen shows, which jsdom cannot see. Build the bundle (it is not staged; L commits it), check the two fixture stations, then shoot the `m-scope` and `m-ask` rows of `.fankeel/render.json` with their own `act` steps:

   ```sh
   npm --prefix F:/ymlab/fankeel/station-ui run build
   node F:/ymlab/fankeel/scripts/render.js preflight F:/ymlab/fankeel/.fankeel/render.json
   ```

   If `http://127.0.0.1:28889` or `http://127.0.0.1:28890` prints `down:`, start it from `F:/ymlab/fankeel` in the background with the `start:` its line names (`node tests/fixtures/mobile-station.js`, `node tests/fixtures/focus-station.js`), then run the preflight again with `--wait 20`. Then:

   ```sh
   S=F:/ymlab/fankeel/.fankeel/build/task-20261124T130719/scratch/h-measure
   mkdir -p "$S"
   node -e "const fs=require('fs');const c=JSON.parse(fs.readFileSync('F:/ymlab/fankeel/.fankeel/render.json','utf8'));for(const n of ['m-scope','m-ask']){const r=c.pages.find((p)=>p.name===n);fs.writeFileSync(process.argv[1]+'/'+n+'.act.json',JSON.stringify(r.act));fs.writeFileSync(process.argv[1]+'/'+n+'.url',r.url);}" "$S"
   export FANKEEL_BROWSER="C:/Program Files/Google/Chrome/Application/chrome.exe"
   node F:/ymlab/fankeel/scripts/render.js "$(cat "$S/m-scope.url")" --act "$S/m-scope.act.json" --viewport 412,900 --a11y --out "$S/m-scope"
   node F:/ymlab/fankeel/scripts/render.js "$(cat "$S/m-ask.url")" --act "$S/m-ask.act.json" --viewport 412,900 --layout --out "$S/m-ask"
   node -e "const fs=require('fs'),S=process.argv[1];const a=JSON.parse(fs.readFileSync(S+'/m-scope/render.a11y.json','utf8'));const near=(a.errors||[]).filter((e)=>e.check==='tap-spacing'&&/m-own/.test(e.sel));const first=JSON.parse(fs.readFileSync(S+'/m-ask/render.layout.json','utf8')).firstScreen||[];const sends=first.filter((x)=>x==='send').length;console.log(JSON.stringify({near,first}));process.exit(near.length||!first.includes('pick')||sends<2?1:0);" "$S"
   ```

   Expected: the last command prints `"near":[]` and a `first` list holding `pick` and `send` twice (the sheet's 送出 and the composer's), and exits 0. `near` is every pair of targets closer than 8px that has the search box in it (mobile-1); `pick` in `first` is a gate option above the fold of the sheet (station-ui-23). If Chrome will not start, a fixture will not come up, or one of the files is missing, stop here, report what was printed, and do not run the two `todo.js done` lines in step 7. If it exits 1, report `near` and `first`, and close neither entry.

7. Commit; close the two TODOs only when step 6 exited 0.

   The `git add` names the four source files only, so the bundle step 6 built stays out of the commit.

   ```sh
   git -C F:/ymlab/fankeel add station-ui/src/components/MobileSession.tsx station-ui/src/components/Mobile.css station-ui/src/components/MobileSession.test.tsx station-ui/src/components/MobileCss.test.tsx
   git -C F:/ymlab/fankeel commit -m "station-ui: /m gate sheet one question at a time, scope search 8px clear"
   node F:/ymlab/fankeel/scripts/todo.js done mobile-1 --sha "$(git -C F:/ymlab/fankeel rev-parse --short HEAD)"
   node F:/ymlab/fankeel/scripts/todo.js done station-ui-23 --sha "$(git -C F:/ymlab/fankeel rev-parse --short HEAD)"
   ```

## Task 2: station 偵測 JUSSAY，放上 phone.json 與 mobile.json

**Flows:** none

**Files:**
- Modify: `lib/jussay.js` — 新檔：`detect`、`installed`（每 60 s 重看一次）、`forget`、`TTL`
- Modify: `scripts/station.js:66-1338` — 只動兩處：:68 下面 require `lib/jussay.js`；:1263-1338 的 `/station/phone.json` 加 `got.jussay`、`/station/mobile.json` 加 `body.jussay`（G 組改完之後；index `## 共用介面` 的 `scripts/station.js` 列）。寫成一個範圍、一列，是因為 FILE_CAP 數的是 `Modify:` 的列數；中間那一千多行不用讀
- Modify: `docs/90-agent/reference/station.md:1131-1135` — phone.json（:1131-1134）與 mobile.json（:1135）的欄位說明各加一句 `jussay`；G 改完之後才動，而且只動這幾行（index `## 共用介面` 的 station.md 列）；用句子找位置，不用行號
- Test: `tests/jussay.test.js`

**Interfaces:**
- Consumes: none
- Produces: `detect(env?: object, exists?: (p: string) => boolean, platform?: string) → { installed: boolean, at: string | null }`；`installed(now?: number, look?: () => { installed: boolean }) → boolean | null`（`null` 是檢查本身失敗；不記住，下一次讀就重看）；`forget() → void`；`TTL = 60000`。`GET /station/phone.json` 與 `GET /station/mobile.json` 的回應多一個鍵 `jussay: boolean | null`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Check G has landed and what this machine has.

   ```sh
   git -C F:/ymlab/fankeel grep -n "phone/attach" -- scripts/station.js
   command -v jussay; echo "JUSSAY_HOME=$JUSSAY_HOME"
   ```

   The first must print nothing; if it prints a line, stop and report that G has not landed. The second tells you whether this machine already has a JUSSAY the detection should find; say what it printed in your report.

2. Write the failing test.

   In `tests/jussay.test.js`:

   ```js
   'use strict';
   // lib/jussay.js — whether this computer has JUSSAY (docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §13),
   // and scripts/station.js putting the answer on phone.json and mobile.json.
   const test = require('node:test');
   const assert = require('node:assert/strict');
   const fs = require('node:fs');
   const path = require('node:path');
   const jussay = require('../lib/jussay.js');

   const has = (...paths) => (p) => paths.includes(p);

   test('a jussay executable in a PATH directory counts; the first directory that has it wins', () => {
       const env = { PATH: '/usr/bin:/opt/jussay/bin:/home/u/bin' };
       assert.deepEqual(jussay.detect(env, has('/opt/jussay/bin/jussay', '/home/u/bin/jussay'), 'linux'), { installed: true, at: '/opt/jussay/bin/jussay' });
   });

   test('on Windows PATH (or Path) splits on ; and jussay.exe, .cmd or .bat counts', () => {
       const env = { Path: 'C:\\Windows;C:\\Tools\\Jussay' };
       assert.deepEqual(jussay.detect(env, has('C:\\Tools\\Jussay\\jussay.cmd'), 'win32'), { installed: true, at: 'C:\\Tools\\Jussay\\jussay.cmd' });
   });

   test('JUSSAY_HOME naming a path that exists counts before PATH is looked at', () => {
       const env = { JUSSAY_HOME: 'D:\\apps\\jussay', PATH: '' };
       assert.deepEqual(jussay.detect(env, has('D:\\apps\\jussay'), 'win32'), { installed: true, at: 'D:\\apps\\jussay' });
   });

   test('JUSSAY_HOME naming a missing path, and no jussay on PATH, is not installed', () => {
       const env = { JUSSAY_HOME: 'D:\\gone', PATH: 'C:\\Windows' };
       assert.deepEqual(jussay.detect(env, has(), 'win32'), { installed: false, at: null });
       assert.deepEqual(jussay.detect({}, has(), 'linux'), { installed: false, at: null });
   });

   test('installed() looks once per TTL and again after it; a check that throws is null, not false, and is not remembered', () => {
       jussay.forget();
       let n = 0;
       const look = () => { n++; return { installed: true, at: 'x' }; };
       assert.equal(jussay.installed(1000, look), true);
       assert.equal(jussay.installed(1000 + jussay.TTL - 1, look), true);
       assert.equal(n, 1);
       assert.equal(jussay.installed(1000 + jussay.TTL, look), true);
       assert.equal(n, 2);
       jussay.forget();
       assert.equal(jussay.installed(5000, () => { throw new Error('EPERM'); }), null);
       assert.equal(jussay.installed(5001, () => ({ installed: false, at: null })), false, 'a null is not remembered: 重新偵測 JUSSAY looks again');
       jussay.forget();
   });

   test('scripts/station.js puts the flag on phone.json and mobile.json, both through lib/jussay.js', () => {
       const src = fs.readFileSync(path.join(__dirname, '..', 'scripts', 'station.js'), 'utf8');
       const handler = (route) => {
           const at = src.indexOf("url.pathname === '" + route + "'");
           assert.ok(at > 0, route);
           const rest = src.slice(at);
           return rest.slice(0, rest.search(/\r?\n {8}\}\r?\n/));
       };
       assert.match(src, /const jussay = require\('\.\.\/lib\/jussay\.js'\);/);
       assert.match(handler('/station/phone.json'), /got\.jussay = jussay\.installed\(\);/);
       assert.match(handler('/station/mobile.json'), /body\.jussay = jussay\.installed\(\);/);
   });

   test('the station reference names the jussay key of phone.json and of mobile.json', () => {
       const doc = fs.readFileSync(path.join(__dirname, '..', 'docs', '90-agent', 'reference', 'station.md'), 'utf8');
       assert.match(doc, /`phone\.json` also carries `jussay`: `true` when/);
       assert.match(doc, /`lib\/jussay\.js:\d+`, `function installed\(now = Date\.now\(\), look = detect\) \{`/);
       assert.match(doc, /`mobile\.json` carries the same `jussay`/);
   });
   ```

3. Run it and watch it fail.

   ```sh
   node --test F:/ymlab/fankeel/tests/jussay.test.js
   ```

   Expected: `Cannot find module '../lib/jussay.js'`.

4. Write the module.

   In `lib/jussay.js`:

   ```js
   'use strict';
   // Whether this computer has JUSSAY, the speech-to-text the phone's mic needs
   // (docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §13). How JUSSAY
   // installs is not settled (docs/90-agent/todo/station-ui-22.md), so the check is
   // the narrowest one an install can meet: JUSSAY_HOME naming a path that exists,
   // or a `jussay` executable in a PATH directory. scripts/station.js puts the
   // answer on /station/phone.json (read every 2 s) and /station/mobile.json
   // (every 5 s), so it is remembered for TTL rather than looked up per read.
   const fs = require('node:fs');
   const path = require('node:path');

   const TTL = 60e3;
   let memo = null;

   function detect(env = process.env, exists = fs.existsSync, platform = process.platform) {
       const home = env.JUSSAY_HOME;
       if (home && exists(home)) return { installed: true, at: home };
       const win = platform === 'win32';
       const names = win ? ['jussay.exe', 'jussay.cmd', 'jussay.bat'] : ['jussay'];
       const join = win ? path.win32.join : path.posix.join;
       const dirs = String(env.PATH || env.Path || '').split(win ? ';' : ':').filter(Boolean);
       for (const d of dirs) {
           for (const n of names) {
               const p = join(d, n);
               if (exists(p)) return { installed: true, at: p };
           }
       }
       return { installed: false, at: null };
   }

   // true or false; null when the check itself threw, so the phone can say it cannot tell
   // instead of saying JUSSAY is missing. A null is not remembered: 重新偵測 JUSSAY looks again.
   function installed(now = Date.now(), look = detect) {
       if (memo && now - memo.at < TTL) return memo.value;
       let value;
       try { value = Boolean(look().installed); } catch { value = null; }
       memo = value === null ? null : { at: now, value };
       return value;
   }

   function forget() { memo = null; }

   module.exports = { TTL, detect, installed, forget };
   ```

5. Wire it into the station.

   In `scripts/station.js`, add right after `const contextLib = require('../lib/context.js');` (:68):

   ```js
   const jussay = require('../lib/jussay.js');
   ```

   In `scripts/station.js`, in the `/station/phone.json` handler, put this line right above its `return send(200, 'application/json', JSON.stringify(got), noStore);`:

   ```js
               // design §13: the phone greys its mic when this computer has no JUSSAY (lib/jussay.js).
               got.jussay = jussay.installed();
   ```

   In `scripts/station.js`, in the `/station/mobile.json` handler, put this line right above its `return send(200, 'application/json', JSON.stringify(body), noStore);`:

   ```js
               // ☰ › 語音 JUSSAY says 已裝 or 還沒裝 for this computer (design §13).
               body.jussay = jussay.installed();
   ```

6. Write the key into the station reference.

   G edits `docs/90-agent/reference/station.md` first (index `## 共用介面`), so find the two places by their words, not their line numbers. Check which line `installed` sits on, for the citation:

   ```sh
   grep -n "function installed" F:/ymlab/fankeel/lib/jussay.js
   ```

   It prints `33:`; if it prints another number, use that number in place of `33` below. In `docs/90-agent/reference/station.md`, the end of the `phone.json` paragraph, `over the phone module's files, 404 for a session not on this station.`, becomes:

   ```md
   over the phone module's files, 404 for a session not on this station. `phone.json` also carries `jussay`: `true` when this computer has JUSSAY (`JUSSAY_HOME` naming a path that exists, or a `jussay` executable in a PATH directory), `false` when it has none, `null` when the check itself threw (`installed`, `lib/jussay.js:33`, `function installed(now = Date.now(), look = detect) {`; an answer is remembered 60 s, a `null` is not); the phone greys its mic on `false` and on `null`.
   ```

   In the same file, right after `so the inbox answers on the row without `phone.json`.` on the `mobile.json` line, add:

   ```md
    `mobile.json` carries the same `jussay`, for the 語音 JUSSAY row under ☰.
   ```

7. Run it and watch it pass.

   ```sh
   node --test F:/ymlab/fankeel/tests/jussay.test.js
   ```

8. Commit; the new files are staged before the commit so `tests/source.test.js` sees them.

   ```sh
   git -C F:/ymlab/fankeel add lib/jussay.js tests/jussay.test.js scripts/station.js docs/90-agent/reference/station.md
   git -C F:/ymlab/fankeel commit -m "station: detect JUSSAY, jussay flag on phone.json and mobile.json"
   ```

## Task 3: 麥克風沒裝 JUSSAY 時灰掉，☰ 寫已裝或還沒裝

**Flows:** F3

**Files:**
- Modify: `station-ui/src/components/MobileMedia.tsx` — Composer 的 `voice`、`onRetry` prop；偵測中的骨架、灰掉的麥克風（沒裝／看不出來）、`m-mic-hint`、「重新偵測 JUSSAY」、提示行
- Modify: `station-ui/src/components/MobileSession.tsx` — `PhoneView.jussay`；交給 Composer 的 `voice`（phone.json 還沒回時不給；沒有這個鍵的舊 station 當成已裝），`onRetry={phone.retry}`
- Modify: `station-ui/src/components/Mobile.tsx` — `MobileModel.jussay`；☰ 的「語音 JUSSAY」列與 `#/set/voice` 頁寫已裝、還沒裝或看不出來
- Test: `station-ui/src/components/MobileMedia.test.tsx`
- Test: `station-ui/src/components/MobileSession.test.tsx`

**Interfaces:**
- Consumes: `jussay: boolean | null` on `GET /station/phone.json` and `GET /station/mobile.json` (Task 2)
- Produces: `Composer(props: { sessionId: string; root: string; base?: string; voice?: boolean | null; onRetry?(): void; onSend(text: string): void | Promise<boolean> })`；`voice` 沒給時 `[data-block="m-detail-att"][data-state="loading"][aria-busy="true"]`，麥克風的位置是 `[data-mic="wait"]` 骨架；`voice === null` 時表單 `data-state="error"`、`[data-action="mic"][data-state="unknown"][aria-disabled="true"]`、`[data-action="retry"]`「重新偵測 JUSSAY」呼叫 `onRetry`、`a[data-action="open-voice-set"]`；`voice === false` 時 `[data-action="mic"][data-state="off"]`、`aria-disabled="true"`、`aria-expanded`、`aria-controls` 指向 `[data-block="m-mic-hint"]`，提示裡的連結 `href="#/set/voice"`、`data-action="open-voice-set"`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing tests.

   Leaving `voice` out now means phone.json has not answered yet, so first give every `<Composer` the file already has an explicit `voice` (true), and count them:

   ```sh
   sed -i 's/<Composer sessionId="\(s[19]\)" root="F:\\ws" /<Composer sessionId="\1" root="F:\\ws" voice /' F:/ymlab/fankeel/station-ui/src/components/MobileMedia.test.tsx
   grep -c '<Composer sessionId="s[19]" root="F:\\ws" voice ' F:/ymlab/fankeel/station-ui/src/components/MobileMedia.test.tsx
   ```

   The count must be 25, every `<Composer` the file had before this task; if it is not, stop and report the number.

   In `station-ui/src/components/MobileMedia.test.tsx`, change the import at :3 to:

   ```tsx
   import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
   ```

   In `station-ui/src/components/MobileMedia.test.tsx`, add a new `describe` right after the closing `});` of `describe('Composer', …)`:

   ```tsx
   describe('Composer — JUSSAY (design §13, mockup F3)', () => {
     it('with voice false the mic is drawn greyed even without browser speech, the line says why, and a tap opens the hint that links #/set/voice', () => {
       render(<Composer sessionId="s1" root="F:\ws" voice={false} onSend={() => {}} />);
       const mic = screen.getByRole('button', { name: /用講的輸入（還沒裝 JUSSAY/ });
       expect([mic.getAttribute('aria-disabled'), mic.getAttribute('data-state'), mic.getAttribute('aria-expanded')]).toEqual(['true', 'off', 'false']);
       expect(say()).toBe('麥克風灰著：還沒裝 JUSSAY，點它看怎麼裝 · 打字照樣能送');
       expect(document.querySelector('[data-block="m-mic-hint"]')).toBeNull();
       fireEvent.click(mic);
       const hint = document.querySelector('[data-block="m-mic-hint"]') as HTMLElement;
       expect(within(hint).getByRole('link', { name: '到設定看語音 JUSSAY' }).getAttribute('href')).toBe('#/set/voice');
       expect(hint.textContent).not.toMatch(/npm|install|winget|pip/);
       expect([mic.getAttribute('aria-expanded'), mic.getAttribute('aria-controls')]).toEqual(['true', hint.id]);
       fireEvent.click(within(hint).getByRole('button', { name: '關上提示' }));
       expect(document.querySelector('[data-block="m-mic-hint"]')).toBeNull();
       expect(document.activeElement).toBe(mic);
     });

     it('a greyed mic never starts listening, and typing still sends', () => {
       vi.stubGlobal('webkitSpeechRecognition', FakeRec);
       const onSend = vi.fn();
       render(<Composer sessionId="s1" root="F:\ws" voice={false} onSend={onSend} />);
       fireEvent.click(screen.getByRole('button', { name: /還沒裝 JUSSAY/ }));
       expect(FakeRec.last).toBeNull();
       fireEvent.change(box(), { target: { value: '打字' } });
       fireEvent.click(sendBtn());
       expect(onSend).toHaveBeenCalledWith('打字');
     });

     it('with voice true the mic is the live one it was', () => {
       vi.stubGlobal('webkitSpeechRecognition', FakeRec);
       render(<Composer sessionId="s1" root="F:\ws" voice onSend={() => {}} />);
       expect(screen.getByRole('button', { name: '用講的輸入' }).hasAttribute('aria-disabled')).toBe(false);
     });

     it('with voice not given yet (phone.json still on its way) a skeleton holds the mic place, the line says so, and typing does not wait', () => {
       vi.stubGlobal('webkitSpeechRecognition', FakeRec);
       const onSend = vi.fn();
       render(<Composer sessionId="s1" root="F:\ws" onSend={onSend} />);
       const form = document.querySelector('[data-block="m-detail-att"]')!;
       expect([form.getAttribute('data-state'), form.getAttribute('aria-busy')]).toEqual(['loading', 'true']);
       expect(form.querySelector('[data-mic="wait"]')!.getAttribute('aria-hidden')).toBe('true');
       expect(screen.queryByRole('button', { name: /用講的輸入/ })).toBeNull();
       expect(say()).toBe('正在看電腦有沒有裝 JUSSAY；打字不用等');
       fireEvent.change(box(), { target: { value: '打字' } });
       fireEvent.click(sendBtn());
       expect(onSend).toHaveBeenCalledWith('打字');
     });

     it('with voice null the mic is greyed, the line says the computer was not reached, 重新偵測 JUSSAY asks again and 設定 is linked', () => {
       vi.stubGlobal('webkitSpeechRecognition', FakeRec);
       const onRetry = vi.fn();
       render(<Composer sessionId="s1" root="F:\ws" voice={null} onRetry={onRetry} onSend={() => {}} />);
       expect(document.querySelector('[data-block="m-detail-att"]')!.getAttribute('data-state')).toBe('error');
       const mic = screen.getByRole('button', { name: '用講的輸入（看不出 JUSSAY 裝了沒有）' });
       expect([mic.getAttribute('aria-disabled'), mic.getAttribute('data-state')]).toEqual(['true', 'unknown']);
       fireEvent.click(mic);
       expect(FakeRec.last).toBeNull();
       expect(say()).toBe('看不出 JUSSAY 裝了沒有：連不到電腦。打字照樣能送，電腦醒來會再看一次。');
       fireEvent.click(screen.getByRole('button', { name: '重新偵測 JUSSAY' }));
       expect(onRetry).toHaveBeenCalledTimes(1);
       expect(screen.getByRole('link', { name: '到設定看語音 JUSSAY' }).getAttribute('href')).toBe('#/set/voice');
     });
   });
   ```

   In `station-ui/src/components/MobileSession.test.tsx`, make the Composer mock (:13-16) carry the prop it is handed:

   ```tsx
       Composer: (p: { sessionId: string; base?: string; voice?: boolean | null; onRetry?(): void; onSend(text: string): unknown }) => {
         const [n] = useState(() => ++media.mounts);
         return <form data-block="m-detail-att" data-session={p.sessionId} data-base={p.base} data-voice={String(p.voice)} data-mount={n}><button type="button" onClick={() => { media.results.push(p.onSend('下一句')); }}>送出下一句</button><button type="button" onClick={() => p.onRetry?.()}>重新偵測 JUSSAY</button></form>;
       },
   ```

   In `station-ui/src/components/MobileSession.test.tsx`, add as the last two `it`s of `describe('MobileSession page', …)` (:285-:488), before its closing `});` at :488:

   ```tsx
     it('phone.json\'s jussay reaches the composer as voice; before the first read none is given, and a station that sends no jussay counts as having it (design §13)', async () => {
       const voice = () => document.querySelector('[data-block="m-detail-att"]')!.getAttribute('data-voice');
       stub({ '/station/phone.json': json(view({ jussay: false })) });
       const first = mount();
       expect(voice()).toBe('undefined');
       await waitFor(() => expect(voice()).toBe('false'));
       first.unmount();
       stub({ '/station/phone.json': json(view()) });
       mount();
       await waitFor(() => expect(voice()).toBe('true'));
     });

     it('重新偵測 JUSSAY reads phone.json again at once, not on the next 2 s poll', async () => {
       vi.useFakeTimers();
       const hits = stub({ '/station/phone.json': json(view({ jussay: null })) });
       mount();
       await tick();
       expect(document.querySelector('[data-block="m-detail-att"]')!.getAttribute('data-voice')).toBe('null');
       const before = phoneHits(hits);
       fireEvent.click(screen.getByRole('button', { name: '重新偵測 JUSSAY' }));
       await tick(10);
       expect(phoneHits(hits)).toBe(before + 1);
     });
   ```

2. Run them and watch them fail.

   ```sh
   npm --prefix F:/ymlab/fankeel/station-ui test -- src/components/MobileMedia.test.tsx src/components/MobileSession.test.tsx
   ```

   Expected: no button named `用講的輸入（還沒裝 JUSSAY…` or `用講的輸入（看不出 JUSSAY 裝了沒有）`, no `data-state="loading"` on the form, and `data-voice` stays `undefined` after the read.

3. Write the composer side.

   In `station-ui/src/components/MobileMedia.tsx`, add under `const MIC_MISSED = …` (:18):

   ```tsx
   const MIC_OFF = '麥克風灰著：還沒裝 JUSSAY，點它看怎麼裝 · 打字照樣能送';
   const MIC_WAIT = '正在看電腦有沒有裝 JUSSAY；打字不用等';
   const MIC_UNKNOWN = '看不出 JUSSAY 裝了沒有：連不到電腦。打字照樣能送，電腦醒來會再看一次。';
   const GREY = ' border border-dashed border-[var(--sd-muted-ink)] text-[var(--sd-muted-ink)]';
   ```

   In `station-ui/src/components/MobileMedia.tsx`, change the signature at :33 and add these lines under `const [interim, setInterim] = useState(false);` (:41):

   The new signature at :33 of `station-ui/src/components/MobileMedia.tsx`:

   ```tsx
   export function Composer(props: { sessionId: string; root: string; base?: string; voice?: boolean | null; onRetry?(): void; onSend(text: string): void | Promise<boolean> }) {
   ```

   And, in `station-ui/src/components/MobileMedia.tsx`, the lines under :41:

   ```tsx
     // voice is phone.json's jussay (design §13, mockup F3). false, no JUSSAY: greyed mic, a tap opens the hint. null, the computer
     // could not tell: greyed mic, 重新偵測 and 設定. Not given, phone.json has not answered yet: a skeleton holds the mic place.
     const off = props.voice === false, unknown = props.voice === null, wait = props.voice === undefined;
     const [tip, setTip] = useState(false);
     const micRef = useRef<HTMLButtonElement>(null);
   ```

   In `station-ui/src/components/MobileMedia.tsx`, replace the `hint` line (:57) with:

   ```tsx
     const hint = note || (up >= 0 ? `第 ${up + 1} 張還在上傳，傳完才能送出` : wait ? MIC_WAIT : unknown ? MIC_UNKNOWN : off ? MIC_OFF : '這回合跑完就送進去' + (SR && !listening ? ' · 按麥克風用講的' : ''));
   ```

   In `station-ui/src/components/MobileMedia.tsx`, the form's opening tag (:150) says whether it is still waiting or could not tell:

   ```tsx
       <form className="flex flex-col gap-2 border-t p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]" data-block="m-detail-att" data-state={wait ? 'loading' : unknown ? 'error' : undefined} aria-busy={wait || undefined} onSubmit={send}>
   ```

   In `station-ui/src/components/MobileMedia.tsx`, put the hint right above `<div className="flex items-end gap-1">` (:177), and replace the `{SR && <button … data-action="mic" …>}` line (:178) with the mic in its four states:

   ```tsx
         {off && tip && (
           <div data-block="m-mic-hint" id={'mic-hint-' + sessionId} role="region" aria-labelledby={'mic-hint-' + sessionId + '-h'} className="flex flex-col gap-2 rounded-[10px] bg-muted pt-2 pb-4 ps-4 pe-2">
             <div className="flex min-w-0 items-center gap-2">
               <Info className="size-5 shrink-0" aria-hidden="true" />
               <p id={'mic-hint-' + sessionId + '-h'} className="m-0 min-w-0 flex-1 text-sm font-semibold [overflow-wrap:anywhere]">還沒裝 JUSSAY</p>
               <button type="button" className={TAP + ' size-11 rounded-md ' + RING} data-action="close-hint" aria-label="關上提示" onClick={() => { setTip(false); micRef.current?.focus(); }}><X className="size-5" aria-hidden="true" /></button>
             </div>
             <p className="m-0 max-w-[45ch] pe-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">語音輸入要電腦裝了 JUSSAY 才能用。怎麼裝看「設定」裡的「語音 JUSSAY」；裝好之前，打字照樣能送。</p>
             <a className="m-btn self-start" href="#/set/voice" data-action="open-voice-set">到設定看語音 JUSSAY</a>
           </div>
         )}
   ```

   And the mic that replaces :178 of `station-ui/src/components/MobileMedia.tsx`:

   ```tsx
           {wait ? <span data-mic="wait" aria-hidden="true" className="size-11 shrink-0 animate-pulse rounded-full bg-muted" />
             : unknown ? <button type="button" className={ROUND + ' ' + RING + GREY} data-action="mic" data-state="unknown" aria-disabled="true" aria-label="用講的輸入（看不出 JUSSAY 裝了沒有）" title="看不出 JUSSAY 裝了沒有"><Mic aria-hidden="true" /></button>
             : off ? <button ref={micRef} type="button" className={ROUND + ' ' + RING + GREY + (tip ? ' border-solid' : '')} data-action="mic" data-state="off" aria-disabled="true" aria-expanded={tip} aria-controls={'mic-hint-' + sessionId} aria-label="用講的輸入（還沒裝 JUSSAY，點了看怎麼裝）" title="還沒裝 JUSSAY，點了看怎麼裝" onClick={() => setTip((o) => !o)}><Mic aria-hidden="true" /></button>
             : SR && <button type="button" className={ROUND + ' ' + RING + (listening ? ' bg-[var(--sd-ok)] text-white ring-2 ring-[var(--sd-ok)]' : '')} data-action="mic" aria-pressed={listening} aria-label={listening ? '錄音中，按一下停止' : '用講的輸入'} onClick={listen}><Mic aria-hidden="true" /></button>}
   ```

   In `station-ui/src/components/MobileMedia.tsx`, right under the `<p … role="status" data-say>{hint}</p>` line (:189), the two ways on when the computer could not tell (mockup F3, 看不出裝了沒有):

   ```tsx
         {unknown && (
           <div className="flex flex-wrap items-center gap-2">
             <button type="button" className="m-btn" data-action="retry" onClick={() => props.onRetry?.()}>重新偵測 JUSSAY</button>
             <a className="sd-link inline-flex min-h-11 items-center" href="#/set/voice" data-action="open-voice-set">到設定看語音 JUSSAY</a>
           </div>
         )}
   ```

   The hint carries no install command (spec §13: how JUSSAY installs is not settled); the 設定 page says the same.

4. Hand the flag through.

   In `station-ui/src/components/MobileSession.tsx`, add `jussay?: boolean | null;` to `PhoneView` (:21) right after `background?: Bg[];`, so the type reads:

   ```tsx
   export type PhoneView = { id: string; root: string; task: string; project?: string; stage: string; route: string[]; state: string; attached: boolean; chat: Line[]; background?: Bg[]; jussay?: boolean | null; gate: { questions: PQuestion[]; since: number; until: number; plain?: string[]; report?: string | null } | null; at?: number };
   ```

   In `station-ui/src/components/MobileSession.tsx`, replace the Composer's opening line (:514) so it passes the flag and the retry:

   ```tsx
           {/* voice: not given until phone.json first answers (the skeleton mic); a station from before jussay sends no key and keeps the live mic. */}
           <Composer sessionId={id} root={root} base={base || undefined} voice={v ? (v.jussay === undefined ? true : v.jussay) : undefined} onRetry={phone.retry}
   ```

   In `station-ui/src/components/Mobile.tsx`, make `MobileModel` (:31) carry the flag, and add the word helper right above MenuSheet's doc comment (:361):

   ```tsx
   export type MobileModel = { host: string; at: number; tasks: MRow[]; stopped: MRow[]; done: MDone[]; machines?: MMachine[]; jussay?: boolean | null };
   ```

   And the helper in `station-ui/src/components/Mobile.tsx`, above :361:

   ```tsx
   /** ☰ › 語音 JUSSAY 那一列的小字（design §13）：mobile.json 的 jussay；舊的 station 沒送這個鍵時是看不出來。 */
   const voiceWord = (v: boolean | null | undefined) => (v === true ? '已裝' : v === false ? '還沒裝' : '看不出裝了沒有');
   ```

   In `station-ui/src/components/Mobile.tsx`, give MenuSheet a `voice` prop — its signature (:362), the 語音 JUSSAY row (:386) and the call (:538):

   ```tsx
   function MenuSheet({ scope, machines, voice, onScope, to, onClose, dock }: { scope: Scope; machines: MMachine[]; voice?: boolean | null; onScope(): void; to(h: string): void; onClose(): void; dock(el: HTMLDivElement | null): void }) {
   ```

   The row at :386 of `station-ui/src/components/Mobile.tsx`:

   ```tsx
               {link('#/set/voice', Mic, '語音 JUSSAY', voiceWord(voice))}
   ```

   The call at :538 of `station-ui/src/components/Mobile.tsx`:

   ```tsx
         {nav.layer === 'drawer' && <MenuSheet scope={scope} machines={m?.machines ?? []} voice={m?.jussay} onScope={() => nav.openLayer('scope')} to={nav.layerTo} onClose={nav.closeLayer} dock={setLayerDock} />}
   ```

   In `station-ui/src/components/Mobile.tsx`, replace the `voice` page line (:400) with:

   ```tsx
     if (k === 'voice') {
       const j = poll.data?.jussay;
       return <p className="sd-p">{j === true ? '這台電腦裝了 JUSSAY：回覆框的麥克風可以按，講的話會轉成文字放進回覆框，按送出才會送。'
         : j === false ? 'JUSSAY 還沒裝，回覆框的麥克風先灰著。裝好之後，按麥克風說話會自動轉成文字放進回覆框；JUSSAY 怎麼裝還沒定，裝好之前打字照樣能送。'
         : '還看不出這台電腦裝了 JUSSAY 沒有；讀到之後這裡會寫。打字照樣能送。'}</p>;
     }
   ```

5. Run them and watch them pass, then type-check.

   ```sh
   npm --prefix F:/ymlab/fankeel/station-ui test -- src/components/MobileMedia.test.tsx src/components/MobileSession.test.tsx src/components/Mobile.test.tsx
   npm --prefix F:/ymlab/fankeel/station-ui run check
   ```

   `Mobile.test.tsx` is run, not edited: its ☰ test (:504) reads only the row labels, which do not change.

6. Commit. station-ui-22 stays open: its done condition also wants the decision written into the /m design doc, which H2 Task 2 does before it closes the entry.

   ```sh
   git -C F:/ymlab/fankeel add station-ui/src/components/MobileMedia.tsx station-ui/src/components/MobileSession.tsx station-ui/src/components/Mobile.tsx station-ui/src/components/MobileMedia.test.tsx station-ui/src/components/MobileSession.test.tsx
   git -C F:/ymlab/fankeel commit -m "station-ui: grey the /m mic when the computer has no JUSSAY"
   ```

## Coverage

| promise | task |
|---|---|
| `station-ui/src/components/Mobile.tsx:335` 範圍面板的搜尋框 `.m-own`，和相鄰的點擊目標之間至少留 8px。相鄰的是哪一個元素，build 用 render 實際量過再定。 | Task 1（`margin-block: 8px`；第 6 步在 412×900 用 `render.js --a11y` 實際量） |
| 驗收：`MobileCss.test.tsx` 斷言 `[data-block="m-scope-sheet"] .m-own` 的 margin 或 gap 至少 8px。 | Task 1 |
| `station-ui/src/components/MobileSession.tsx` 的 GateSheet 與 MobileAsk 一次只顯示一題，用 ‹ › 切題，也可以左右滑；底部的題號 chips 1–4 可以直接跳到某一題，目前那一題用 `aria-current` 標出。 | Task 1（GateSheet 改畫 GateAsk；MobileAsk.tsx 不在 H 的 owns，見 notes） |
| 選一個選項後，220 ms 後自動跳到下一題；選「其他」時不跳。 | Task 1 |
| 報告收成一列「為什麼這樣建議」，收起時不顯示摘要句。 | Task 1 |
| 底部釘住兩樣東西：「已選 n/4」和送出鈕（`data-action="send"`）。送出鈕在答完 4/4 之前也能按，沒選的題目照建議送出，鈕上寫「n 題照建議」。 | Task 1 |
| 驗收：`MobileSession.test.tsx` 斷言在報告很長時，選項和送出鈕都在報告的捲動區之外；按 › 會換題；chips 能跳題。 | Task 1 |
| station 偵測有沒有裝 JUSSAY，把結果寫進 `phone.json` 的一個旗標。 | Task 2 |
| `station-ui/src/components/MobileMedia.tsx:178` 的麥克風鈕在旗標是 false 時照樣畫出來，但灰掉並加一圈虛線外框，底下寫「麥克風灰著：還沒裝 JUSSAY，點它看怎麼裝 · 打字照樣能送」。 | Task 3 |
| 點了會出現 `m-mic-hint`，連到 `#/set/voice`；`Mobile.tsx:386` 那一列寫已裝或還沒裝。 | Task 3（列的資料來自 Task 2 的 mobile.json `jussay`） |
| 提示裡不寫安裝指令，因為 JUSSAY 要怎麼裝還沒定。 | Task 3 |
| 驗收：`MobileMedia.test.tsx` 斷言旗標是 false 時鈕是 disabled 的樣子，點了出現提示。 | Task 3 |
