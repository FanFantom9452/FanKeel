---
status: design-intent
task: task-20261124T130719
---

# TODO 全表盤點（第五輪）H2 mobile-states Implementation Plan

**Goal:** H 組做完之後補上兩件它裝不下的事：手機 gate 面板開著時，gate 答完了、題目還沒到、這台讀不到，各畫 mockup F1 的那一格（「這道 gate 已經答完了」、骨架、「讀不到這道 gate 的題目」＋「重新讀取題目」），選到一半的答案留著；以及把 JUSSAY 的決定（偵測，沒裝就灰掉，點了提示連到 `#/set/voice`）寫進 /m 的設計文件，然後關掉 station-ui-22。
**Architecture:** Task 1 在 H 寫好的 `GateAsk`（MobileSession.tsx）加 `state` prop：所有 hook 跑完之後才依 `state` 回傳那一格，所以 GateAsk 一直掛著、選過的答案不丟。SessionPage 算出 `sheetState`，讓 sheet 在 gate 換掉時不自己收起；別台電腦連不上時照 H 的「開機後才能答」，不畫讀不到那一格。Task 2 改 `docs/03-decisions/2026-11-24-mobile-station-redesign.md`（/m 的設計決定紀錄）。
**Tech Stack:** station-ui：React 19.3.1、TypeScript 7.0.2（`tsc --noEmit`）、vitest 5.1.0 + jsdom 31.0.0 + @testing-library/react 16.3.3；node 端 `node --test`。
**Spec:** [2026-11-24-todo-patrol-5-design.md](2026-11-24-todo-patrol-5-design.md)
**Planned at:** bb829ffeb

## Global Constraints

- 在 H 組三個 task 都 commit 之後才開始：這裡改的是 H 寫好的 `GateAsk`、`GateSheet` 和 H 改寫過的 `MobileSession.test.tsx`（[H 的計畫](2026-11-24-todo-patrol-5-h-mobile.md) Task 1、Task 3）。
- 不加任何依賴（CONTRIBUTING.md:40-41 的 Maintenance 條件要求「no new dependency」）。
- `station-ui` 的檢查是 `npm --prefix F:/ymlab/fankeel/station-ui run check`（`tsc --noEmit`）與 `npm --prefix F:/ymlab/fankeel/station-ui test -- <file>`（`vitest run`），`station-ui/package.json:7-9`。
- `assets/station-v2/` 不動：由 L 組 build 並 commit（index `## 共用介面`）。
- `docs/90-agent/todo/*.md` 只用 `node F:/ymlab/fankeel/scripts/todo.js done <id> --sha <sha>` 改（index 第 15 行）。
- 不 export 新名字：每個 export 都要有 importer（CONTRIBUTING.md:24）；`AskState` 只是檔內的 type。
- `prefers-reduced-motion: reduce` 時 `.m-phone`、`.m-sheet` 底下的動畫一律關掉（Mobile.css:210），骨架的 `animate-pulse` 不必自己再寫一份。
- 點擊目標 44px，相鄰的目標相隔 8px（MobileCss.test.tsx:105-112）；新的鈕都用現成的 `m-btn`。
- 指令一律用絕對路徑 `F:/ymlab/fankeel/...`；只跑自己的測試檔，不跑整套。

## Risks

- H 的 effect（MobileSession.tsx 約 :304）在 `!waiting` 時收起 sheet；這裡改成 `sheetState` 有值時不收，可能讓 gate 過時（倒數到 0）時 sheet 也留著 — Task 1 — `sheetState` 只在 gate 不見、題目是空的、或這台讀不到時有值，過時的 gate 三者都不是；跑 H 的「a gate past its time is handed back to the terminal」那一案確認仍然通過。
- 這台 station 一次讀不到就畫讀不到那一格，下一次 2 秒輪詢讀到又換回題目，畫面會閃 — Task 1 — 接受：mockup 這一格寫「電腦開機後這裡會自己重讀」；選過的答案留著，所以閃一下不丟東西。
- 「讀取中」在實際頁面上只在 gate 的題目是空陣列時出現（phone.json 還沒回之前 sheet 打不開）— Task 1 — 測試就用空陣列的 gate 走這一格，不另外造一條打開 sheet 的路。
- `cjk-docs` 與 `docs` 測試會檢查 docs 底下的中文寫法 — Task 2 — 改完先跑這兩個測試檔。

## Task 1: gate 面板的三格狀態（答完了、讀取中、讀不到）

**Flows:** F1

**Files:**
- Modify: `station-ui/src/components/MobileSession.tsx` — `AskState`；`GateAsk` 的 `state`、`onClose`、`onRetry` 與三格；`GateSheet` 收可以是 null 的 gate、`state`、`onRetry`；SessionPage 的 `askState`、`sheetState`、收起 sheet 的 effect 與 sheet 的條件
- Read: `.fankeel/build/2026-11-24-mobile-gate-sheet/mockup.html` — `.mk-states` 的三格（:413-442）
- Test: `station-ui/src/components/MobileSession.test.tsx`

**Interfaces:**
- Consumes: H 的 `GateAsk(p: AskProps)`、`GateSheet(...)`、`ADVANCE_MS`（MobileSession.tsx）；`usePhone(...).retry()`、`phone.status`（MobileSession.tsx:67-91）
- Produces: DOM：`[data-block="m-ask"][data-state="empty"]`（「這道 gate 已經答完了」、`data-action="close-gate"` 的「回到對話」）、`[data-block="m-ask"][data-state="loading"][aria-busy="true"]`（三個 `[data-skel="opt"]`、sr-only「正在讀這道 gate 的題目」）、`[data-block="m-ask"][data-state="error"][role="alert"]`（「讀不到這道 gate 的題目」、`data-action="retry"` 的「重新讀取題目」，按了立刻重讀 phone.json）

**Dispatch:** implementer, opus — sheet 收不收起要跟 H 的升起 effect、扣住的答案、2 秒輪詢一起想；三格要讓 GateAsk 保持掛著，選過的答案才不會丟。

1. Write the failing tests.

   In `station-ui/src/components/MobileSession.test.tsx`, add at the end of the file, after the last `describe` H added (`describe('MobileSession gate sheet, one question at a time (design §11, mockup F1)', …)`):

   ```tsx
   describe('MobileSession gate sheet, its other three states (mockup F1: 沒有題目、讀取中、讀不到)', () => {
     it('a gate answered elsewhere while the sheet is up says 這道 gate 已經答完了, and 回到對話 folds the sheet', async () => {
       vi.useFakeTimers();
       let cur = view({ gate: GATE });
       stub({ '/station/phone.json': () => json(cur)() });
       mount();
       await tick();
       expect(sheet()!.querySelector('[role="radio"]')).not.toBeNull();
       cur = view();
       await tick(2000);
       const ask = sheet()!.querySelector('[data-block="m-ask"]') as HTMLElement;
       expect([ask.getAttribute('data-state'), ask.textContent!.includes('這道 gate 已經答完了'), ask.querySelector('[role="radio"]')]).toEqual(['empty', true, null]);
       fireEvent.click(within(ask).getByRole('button', { name: '回到對話' }));
       await tick();
       expect(sheet()).toBeNull();
     });

     it('a gate whose questions have not come yet draws the skeleton, busy, then the questions once they come', async () => {
       vi.useFakeTimers();
       let cur = view({ gate: GATE });
       stub({ '/station/phone.json': () => json(cur)() });
       mount();
       await tick();
       cur = view({ gate: { ...GATE, questions: [] } });
       await tick(2000);
       const ask = sheet()!.querySelector('[data-block="m-ask"]')!;
       expect([ask.getAttribute('data-state'), ask.getAttribute('aria-busy'), ask.querySelectorAll('[data-skel="opt"]').length]).toEqual(['loading', 'true', 3]);
       expect(ask.textContent).toContain('正在讀這道 gate 的題目');
       cur = view({ gate: GATE });
       await tick(2000);
       expect(within(sheet() as HTMLElement).getByRole('radio', GO)).toBeTruthy();
     });

     it('this station not answering while the sheet is up says 讀不到這道 gate 的題目; 重新讀取題目 reads at once, and the pick is still there after', async () => {
       vi.useFakeTimers();
       let up = true;
       const hits = stub({ '/station/phone.json': () => (up ? json(view({ gate: GATE4 }))() : new Response('down', { status: 500 })) });
       mount();
       await tick();
       fireEvent.click(screen.getByRole('radio', { name: /^o1/ }));
       up = false;
       await tick(2000);
       const ask = sheet()!.querySelector('[data-block="m-ask"]') as HTMLElement;
       expect([ask.getAttribute('data-state'), ask.getAttribute('role'), ask.textContent!.includes('讀不到這道 gate 的題目')]).toEqual(['error', 'alert', true]);
       const before = phoneHits(hits);
       up = true;
       fireEvent.click(within(ask).getByRole('button', { name: '重新讀取題目' }));
       await tick(10);
       expect(phoneHits(hits)).toBe(before + 1);
       expect(sheet()!.querySelector('[data-block="m-ask-foot"]')!.textContent).toContain('已選 1 / 4 題');
     });
   });
   ```

2. Run them and watch them fail.

   ```sh
   npm --prefix F:/ymlab/fankeel/station-ui test -- src/components/MobileSession.test.tsx -t "its other three states"
   ```

   Expected: all three fail on `sheet()` being null after the gate changes (H's effect folds the sheet when the gate stops waiting), or on a missing `data-state`.

3. Give GateAsk its three states.

   In `station-ui/src/components/MobileSession.tsx`, right above H's `type AskProps = …` line, add:

   ```tsx
   /** mockup F1 的三格：sheet 開著時 gate 已經答完了（empty）、題目還沒到（loading）、這台讀不到（error）。 */
   type AskState = 'empty' | 'loading' | 'error';
   ```

   In `station-ui/src/components/MobileSession.tsx`, H's `type AskProps = …` line becomes:

   ```tsx
   type AskProps = { questions: PQuestion[]; plain: string[]; report: string | null; state?: AskState; disabled?: boolean; onSend(answers: Record<string, string>): void; onClose?(): void; onRetry?(): void };
   ```

   In `station-ui/src/components/MobileSession.tsx`, inside `GateAsk`, put these right above `const q = qs[cur];` — after every hook, so GateAsk stays mounted through a state and keeps its picks:

   ```tsx
     if (p.state === 'empty') return (
       <div data-block="m-ask" data-state="empty" className="flex flex-col gap-2 px-4 py-4">
         <p className="font-medium">這道 gate 已經答完了</p>
         <p className="text-sm text-muted-foreground">電腦上已經回答過，session 已往下走；下一個提問會出現在「等你」。</p>
         <div><Button type="button" variant="outline" className="m-btn" data-action="close-gate" onClick={p.onClose}>回到對話</Button></div>
       </div>
     );
     if (p.state === 'loading') return (
       <div data-block="m-ask" data-state="loading" aria-busy="true" className="flex flex-col gap-2 px-4 py-4">
         <span className="sr-only">正在讀這道 gate 的題目</span>
         <span aria-hidden="true" data-skel="meta" className="h-3 w-24 animate-pulse rounded bg-muted" />
         <span aria-hidden="true" data-skel="title" className="h-5 w-3/4 animate-pulse rounded bg-muted" />
         {[0, 1, 2].map((k) => <span key={k} aria-hidden="true" data-skel="opt" className="h-16 animate-pulse rounded-lg bg-muted" />)}
       </div>
     );
     if (p.state === 'error') return (
       <div data-block="m-ask" data-state="error" role="alert" className="flex flex-col gap-2 px-4 py-4">
         <p className="m-field-err">讀不到這道 gate 的題目</p>
         <p className="text-sm text-muted-foreground">電腦沒有回應。電腦醒來後這裡會自己重讀，也可以現在重試；你在這裡選過的答案會留著。</p>
         <div><Button type="button" variant="outline" className="m-btn" data-action="retry" onClick={p.onRetry}>重新讀取題目</Button></div>
       </div>
     );
   ```

4. Let the sheet carry them.

   In `station-ui/src/components/MobileSession.tsx`, H's `GateSheet` becomes:

   ```tsx
   /** 回答的 sheet（prototype m-gate-sheet）：GateAsk 一次畫一題、底部釘著已選幾題與送出；送出就收起，扣著的答案在 GatePeek 倒數。
    *  state 有值時（mockup F1 的三格）gate 可能已經不在，所以 gate 可以是 null；GateAsk 留在同一個位置，選過的答案不丟。 */
   function GateSheet({ id, task, gate, state, local, off, onSend, onClose, onRetry }: { id: string; task: string; gate: PhoneView['gate']; state?: AskState; local: boolean; off: boolean; onSend(answers: Record<string, string>): void; onClose(): void; onRetry(): void }) {
     const n = gate?.questions.length ?? 0;
     return (
       <Sheet block="m-gate-sheet" title={'回答「' + task + '」' + (n > 1 ? '的 ' + n + ' 題' : '')} hint="選好就送出；送出後 5 秒內可以在回覆框上方復原" onClose={onClose}>
         {/* /f/ is a redirect into this station's desktop shell (scripts/station.js /f/<id>/<tab>): another computer's report is read on that computer. */}
         {local && !state && <a className="sd-link inline-flex min-h-11 items-center" href={'/f/' + encodeURIComponent(id) + '/gate'}>看完整報告</a>}
         <Button type="button" variant="outline" className="m-btn self-end" data-action="close-gate" onClick={onClose}>稍後再答</Button>
         {off && <p className="text-xs text-muted-foreground">那台電腦連不上，開機後才能答</p>}
         <div className="flex min-h-0 flex-1 flex-col">
           <GateAsk questions={gate?.questions ?? []} plain={gate?.plain ?? []} report={gate?.report ?? null} state={state} disabled={off} onSend={onSend} onClose={onClose} onRetry={onRetry} />
         </div>
       </Sheet>
     );
   }
   ```

   In `station-ui/src/components/MobileSession.tsx`, right under `const canAsk = waiting && !off;` (H's GateAsk moved every line below :137, so find these by their text), add:

   ```tsx
     // mockup F1's three cards, while the sheet is up: this station not answering (another computer's stays H's 開機後才能答),
     // the gate gone (answered elsewhere), or its questions not here yet. A held answer has already folded the sheet.
     const askState = phone.status === 'fail' && !machine ? 'error' : !v ? 'loading' : !v.gate ? 'empty' : !v.gate.questions.length ? 'loading' : undefined;
     const sheetState = held ? undefined : askState === 'error' ? 'error' : waiting ? undefined : askState;
   ```

   In `station-ui/src/components/MobileSession.tsx`, the raising effect right under it (the one with `rose.current = since;`) folds the sheet only when no state card is showing:

   ```tsx
     useEffect(() => {
       if (!waiting) { if (layers.layer === 'gate' && !sheetState) layers.close(); return; }
       if (!canAsk || rose.current === since) return;
       rose.current = since;
       layers.open('gate');
     }, [since, waiting, canAsk, sheetState]);
   ```

   In `station-ui/src/components/MobileSession.tsx`, the sheet line (`{layers.layer === 'gate' && waiting && v?.gate && <GateSheet …`) becomes:

   ```tsx
         {layers.layer === 'gate' && (waiting || sheetState) && <GateSheet id={id} task={task} gate={v?.gate ?? null} state={sheetState} local={!machine} off={off} onClose={layers.close} onRetry={phone.retry} onSend={(a) => { layers.close(); void answer(a, shortOfAnswers(v!.gate!.questions, a)); }} />}
   ```

5. Run them and watch them pass, then the whole file and the type-check.

   ```sh
   npm --prefix F:/ymlab/fankeel/station-ui test -- src/components/MobileSession.test.tsx -t "its other three states"
   npm --prefix F:/ymlab/fankeel/station-ui test -- src/components/MobileSession.test.tsx
   npm --prefix F:/ymlab/fankeel/station-ui run check
   ```

   The whole file has to pass too: H's gate-sheet tests (the held answer whose gate goes away, the gate past its time, another computer offline) are the ones that check the sheet still folds when it should.

6. Commit.

   ```sh
   git -C F:/ymlab/fankeel add station-ui/src/components/MobileSession.tsx station-ui/src/components/MobileSession.test.tsx
   git -C F:/ymlab/fankeel commit -m "station-ui: /m gate sheet says answered, loading and unreadable"
   ```

## Task 2: /m 設計記下 JUSSAY 的決定，關掉 station-ui-22

**Flows:** none

**Files:**
- Modify: `docs/03-decisions/2026-11-24-mobile-station-redesign.md` — `## 決定` 加 JUSSAY 一條；`## 放棄了什麼` 的「這次不做」拿掉 JUSSAY
- Read: `docs/90-agent/todo/station-ui-22.md` — 完成條件（:11）
- Read: `lib/jussay.js` — H Task 2 的偵測，文字裡要點名它
- Read: `.fankeel/build/2026-11-24-mobile-gate-sheet/mockup-F3.html` — 沒裝、還在看、看不出來三種回覆框
- Read: `tests/cjk-docs.test.js` — run, not edited: checks how docs write Chinese
- Read: `tests/docs.test.js` — run, not edited

**Interfaces:**
- Consumes: the `jussay` key (boolean or null) on `GET /station/phone.json` and `GET /station/mobile.json`（H Task 2）；Composer 的 `voice`（H Task 3）
- Produces: none

**Dispatch:** implementer, sonnet — the plan carries the text; two edits, two test runs and a TODO close.

1. Check the decision is not written yet.

   ```sh
   grep -n "JUSSAY" F:/ymlab/fankeel/docs/03-decisions/2026-11-24-mobile-station-redesign.md
   ```

   Expected: two lines, the ☰ line (:15) and the 這次不做 line (:33); neither says what the mic does without JUSSAY.

2. Write the decision.

   In `docs/03-decisions/2026-11-24-mobile-station-redesign.md`, right after the `## 決定` bullet that starts `- ☰ 在左上，只放次要的` (:15), add:

   ```md
   - 語音用 JUSSAY 轉文字，做成偵測（2026-11-24，使用者選「偵測，沒裝就灰掉」；`docs/90-agent/todo/station-ui-22.md`）。station 看這台電腦有沒有裝 JUSSAY（`lib/jussay.js`），結果放在 `/station/phone.json` 與 `/station/mobile.json` 的 `jussay`。沒裝時，回覆框的麥克風照樣畫出來，但灰掉、加一圈虛線框，底下寫「麥克風灰著：還沒裝 JUSSAY，點它看怎麼裝 · 打字照樣能送」；點了打開 `m-mic-hint`，連到 ☰ › 設定 › 語音 JUSSAY（網址 #/set/voice）。看不出來時麥克風也灰著，旁邊給「重新偵測 JUSSAY」；還在看時畫骨架。提示裡不寫安裝指令，因為 JUSSAY 怎麼裝還沒定。
   ```

   In the same file, the `## 放棄了什麼` line (:33):

   ```md
   - 這次不做：JUSSAY 語音輸入（`docs/90-agent/todo/station-ui-22.md`），以及從手機開新任務（按鈕只複製指令）。
   ```

   becomes:

   ```md
   - 這次不做：從手機開新任務（按鈕只複製指令）。JUSSAY 語音輸入這次也沒做；2026-11-24 定為偵測，見上面「決定」。
   ```

3. Run the two doc tests.

   ```sh
   node --test F:/ymlab/fankeel/tests/cjk-docs.test.js F:/ymlab/fankeel/tests/docs.test.js
   ```

   Both must pass; a failure names the line to fix in the paragraph you added.

4. Commit and close the TODO.

   ```sh
   git -C F:/ymlab/fankeel add docs/03-decisions/2026-11-24-mobile-station-redesign.md
   git -C F:/ymlab/fankeel commit -m "docs: /m design records the JUSSAY decision"
   node F:/ymlab/fankeel/scripts/todo.js done station-ui-22 --sha "$(git -C F:/ymlab/fankeel rev-parse --short HEAD)"
   ```

   station-ui-22's done condition — 決定 JUSSAY 是偵測、寫進 /m 設計、定下沒裝時麥克風的行為 — is met by this commit together with H Task 2 and Task 3.

## Coverage

| promise | task |
|---|---|
| mockup F1 的「沒有題目時」：「這道 gate 已經答完了」與「回到對話」 | Task 1 |
| mockup F1 的「讀取中」：骨架，`aria-busy` | Task 1 |
| mockup F1 的「讀不到時」：「讀不到這道 gate 的題目」與「重新讀取題目」，選過的答案留著 | Task 1 |
| station-ui-22 完成條件：決定 JUSSAY 是偵測並寫進 /m 設計；沒裝時麥克風的行為定下來 | Task 2 |
