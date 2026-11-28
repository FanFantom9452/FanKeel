---
status: design-intent
task: task-20261128T145612
date: 2026-11-28
---

# TODO 驗收三段 — group E entries Implementation Plan

**Goal:** 72 條未結 TODO（worktree 的 69 條，加上主 checkout 未 commit 的 inject-8、9、10）全部改寫成 `## 要做的`／`## 驗收`／`## 不算完成` 三段，經 `todo.js rewrite` 過 lint 並寫入 `accept:`。最後 `node scripts/todo.js lint --all` 印 `fankeel todo lint: 72 entries, 0 failing`，`node scripts/todo-check.js` 綠。
**Architecture:** 不寫程式。build session 先把三條 inject 搬進 worktree，再分批派 `fankeel:fankeel-implementer`（有 Write 與 Bash），每批拿一份條目 id 清單。implementer 讀舊 body，把「要做成／完成條件」改寫成三段，存到 `F:/ymlab/fankeel/.fankeel/build/task-20261128T145612/scratch/e-bodies/<id>.md`，再跑 group C 的 `todo.js rewrite`（引了判決的條目，每份判決一個 `--from`；要改 state 的帶 `--state`）。`rewrite` 印出的每一條 `MISSING:`，都在 body 裡用 `path:line` 引那一行來回應，不停下。ready 條目的 `run:`／`measure:` 現在必須紅（group A 的 `lint` 會實跑）；寫不出紅指令的 ready 條目，用 `rewrite --state decision` 改成 decision，驗收只留一條 `user:`。每批收尾時，implementer 和 session 都跑 `lint --all`。
**Tech Stack:** node >=22.13（`package.json` engines）；用到 group A 的 `lib/todolint.js`、group C 的 `scripts/todo.js rewrite`／`lint --all`、group D 改過的 `negations`（lib/upstream.js）。不加相依套件。
**Spec:** [2026-11-28-todo-acceptance-design.md](2026-11-28-todo-acceptance-design.md)
**Planned at:** 259f4d72d

## Global Constraints

- TODO 條目只經 `scripts/todo.js` 寫入，不手改條目檔。手改 `## 驗收` 會讓 `accept:` 對不上，`todo-check` 會紅（設計 §3；CONTRIBUTING.md:27「written by `scripts/todo.js`」）。
- 條目 body 至少 200 字元，要說出來源、要做成什麼、什麼算完成（CONTRIBUTING.md:27）。來源段照舊寫在三段之前（設計 §1 第 1 條）。
- `## 要做的` 每項以 repository 路徑開頭。路徑還不存在的寫「（新檔）」，且上層目錄要存在。`package.json`、`CHANGELOG.md`、`.claude-plugin/`、`docs/90-agent/todo/`、`docs/90-agent/records/` 不算數（設計 §1）。
- `## 驗收` 只放 `run:`／`measure:`／`user:`。指令開頭只准 `node --test <tests/ 下的檔>`、`node scripts/<檔>`、`node <plugin>/scripts/<檔>`、`npx vitest run <檔>`、`count-bytes`、`count-lines`、`count-matches`。不准出現 `;`、`&`、`|`、`` ` ``、`$(`、`>`、`<`、`..`；`node --test` 一定要帶檔名（設計 §2）。
- `## 不算完成` 只放 `touch:`／`limit:`／`skip:`，不放散文（設計 §1）。
- ready 條目的 `run:` 現在 exit ≠ 0，`measure:` 現在還不滿足；watch／blocked 不要求紅（設計 §1、§2）。
- decision 條目的驗收只有一條 `user:`：路徑是條目自己，引號裡是條目 frontmatter 的 `title:` 原字，例如 `user: docs/90-agent/todo/inject-10.md 「inject｜…」`。不寫「做」「不做」兩條互相打架的行；使用者決定了什麼，由 done 的 `--reason` 記下。
- body 出現「判決」或 `docs/90-agent/judgements/` 路徑時，每份被提到的判決都要寫出路徑，並各給一個 `--from`（設計 §2）。`rewrite` 印出的每條 `MISSING: <file>:<line> 「<keyword>」`，都在 body 的判決邊界行裡加上 `<file>:<line>` 來回應（scripts/todo.js:183-185「by its keyword or by a cite of its line」），不停下回報。
- 770 條已結條目不動（設計開頭「770 條已結不動」）。
- `--root` 一律用 worktree 的絕對路徑 `F:/ymlab/fankeel/.fankeel/worktrees/f04f976c`，不用相對路徑（agents/fankeel-todo-writer.md:43-48）。
- body 檔放 `F:/ymlab/fankeel/.fankeel/build/task-20261128T145612/scratch/e-bodies/`，不用系統 temp。
- CJK 直接寫。版本號只在 land 時經 `scripts/version.js` 改（CONTRIBUTING.md:29）。
- 本組不改 `lib/`、`scripts/`、`agents/`、`tests/`，那些是 A、B、C、D 的 owns（index 表）。

## Risks

- group C 合進來之後、本組做完之前，69 條沒有 `accept:` 的未結條目會讓 `todo-check` 和 suite 紅 — Task 1、Task 2 — 兩個 task 在同一個 build 批次裡緊接著 C 做，Task 2 最後一步才跑 suite 判綠；中途的紅不算本組失敗。
- group D 量過，兩份回歸判決還會報 8 條和 10 條 MISSING（index `negations` 列；d-negations.md:117、:123）：`2026-11-24-workflow-users-first.md` 的 19、23、33、34、35、121、150、209，以及 `2026-11-26-todo-skill-injection.md` 的 54、63、90、91、122、135、162、228、238、271 — Task 1、Task 2 — 引這兩份判決的條目（inject-8 引兩份，inject-9 引後一份）先跑一次 `rewrite`，把印出的每條 `MISSING:` 都在判決邊界行用 `path:line` 引上，再跑一次。回應 MISSING 的這一輪不算拒絕次數。
- 「ready 的 run: 必須紅」對已經部分完成的條目，可能找不到紅的指令（例：render-17，若 tests/mdhtml.test.js 已經有案例） — Task 1 — 先單獨跑候選指令看 exit；綠的話照設計 §6 第 2 條用 `rewrite --state decision` 改成 decision，不硬湊 `assert` 或 `>= 0`。
- inject-8、9、10 只在主 checkout，而且沒 commit；合併時主 checkout 的同名未追蹤檔會擋住 merge — Task 1 — 複製進 worktree 後，主 checkout 那三份由 land 刪（`**Blocked:** delete — land`），本組不碰主 checkout。
- 72 條要用 72 份 body，session 自己寫會把 context 撐大 — Task 1、Task 2 — body 由 implementer 批次寫進 scratch，session 只看每批回報的那一行和 `lint --all` 的輸出。

## Task 1: 搬入 inject 三條，重寫 16 條 ready／decision

**Files:**
- Modify: `docs/90-agent/todo/` — 新增 inject-8.md、inject-9.md、inject-10.md（從主 checkout 複製）；改寫 ready 的 await-30、away-16、build-23、init-5、mod-2、pane-33、pane-37、render-17、suite-11、suite-12、inject-8，以及 decision 的 design-21、hooks-4、render-16、test-30、inject-10，共 16 條
- Delete: `F:/ymlab/fankeel/docs/90-agent/todo/inject-8.md` — 主 checkout 的未追蹤副本，已搬進 worktree；**Blocked:** delete — land
- Delete: `F:/ymlab/fankeel/docs/90-agent/todo/inject-9.md` — 同上；**Blocked:** delete — land
- Delete: `F:/ymlab/fankeel/docs/90-agent/todo/inject-10.md` — 同上；**Blocked:** delete — land
- Read: `docs/90-agent/plans/2026-11-28-todo-acceptance-design.md` — §1、§2 的格式與 lint 規則

**Interfaces:**
- Consumes: `todo.js rewrite <id> --body <file> --why <一句話> [--from <judgement>]... [--state ready|decision|watch|blocked]`（`共用介面`）；`todo.js lint --all` 印 `fankeel todo lint: <n> entries, <m> failing`，之後每條一行 `<id>: <violation>`，m > 0 時 exit 1（`共用介面`）；frontmatter `accept: <64 hex>`（`共用介面`）；`negations(upstream, productText) → [{ file, line, keyword }]`，兩份回歸判決剩 8 與 10 條（`共用介面`）
- Produces: 16 條帶三段與 `accept:` 的條目；inject-8、9、10 進到 worktree 的 `docs/90-agent/todo/`

**Components:** none

**Dispatch:** implementer, opus, high — 分四批派 `fankeel:fankeel-implementer`，四位在同一個回應送出，每位拿一份 id 清單：(a) await-30 away-16 build-23 init-5；(b) mod-2 pane-33 pane-37 render-17；(c) suite-11 suite-12 inject-8；(d) design-21 hooks-4 render-16 test-30 inject-10。搬檔和收尾的 lint 由 session 做。這是照模板改寫加實跑候選指令，不需要推理新設計。

1. session 確認 C、D 的介面已經在 tree 上。從 worktree 根目錄跑：

   ```sh
   node scripts/todo.js rewrite
   node scripts/todo.js lint --all
   ```

   第一行印出的 usage 必須有 `--body`、`--why`、`--from`、`--state`。第二行要印 `fankeel todo lint: 69 entries, <m> failing`。任一項不符就停下，把印出的內容回報 session。

2. session 把主 checkout 的三條複製進 worktree，內容不改：

   ```sh
   mkdir -p F:/ymlab/fankeel/.fankeel/build/task-20261128T145612/scratch/e-bodies
   cp F:/ymlab/fankeel/docs/90-agent/todo/inject-8.md F:/ymlab/fankeel/docs/90-agent/todo/inject-9.md F:/ymlab/fankeel/docs/90-agent/todo/inject-10.md F:/ymlab/fankeel/.fankeel/worktrees/f04f976c/docs/90-agent/todo/
   node scripts/todo.js list
   ```

   `list` 要多出 `ready inject-8`、`blocked inject-9`、`decision inject-10`，共 72 條。主 checkout 那三份留到 land 再刪：

   **Blocked:** delete — land

   ```sh
   rm F:/ymlab/fankeel/docs/90-agent/todo/inject-8.md F:/ymlab/fankeel/docs/90-agent/todo/inject-9.md F:/ymlab/fankeel/docs/90-agent/todo/inject-10.md
   ```

3. 派四位 implementer。每位的 brief 包含：自己那份 id 清單、`--root F:/ymlab/fankeel/.fankeel/worktrees/f04f976c`、body 目錄 F:/ymlab/fankeel/.fankeel/build/task-20261128T145612/scratch/e-bodies/，以及下面的模板和規則。每條條目的新 body 先用 Write 存成 e-bodies/<id>.md，模板如下：

   In `docs/90-agent/todo/` (每條條目的 body)，三段長這樣：

   ```md
   來源：<舊 body 的來源段原文，一個字都不刪；判決照舊寫出完整路徑 docs/90-agent/judgements/<檔>.md>
   判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）：<舊的那串 <檔>.md:<行>，加上 rewrite 印出的每條 MISSING 的 <檔>.md:<行>>

   ## 要做的
   - <repository 路徑> — <舊「要做成」裡對這個檔的改動>
   - <不存在的路徑>（新檔） — <它要放什麼>

   ## 驗收
   - run: node --test tests/<點名的測試檔>.test.js
   - measure: count-matches <字串> <路徑> >= <數字>

   ## 不算完成
   - touch: <不准改的檔>
   - limit: tests/skill-size.test.js
   - skip: tests/<點名的測試檔>.test.js
   ```

   decision 條目的 `## 驗收` 只有一行，引號裡抄 frontmatter `title:` 的原字：

   In `docs/90-agent/todo/` (decision 條目的 `## 驗收`)：

   ```md
   ## 驗收
   - user: docs/90-agent/todo/<id>.md 「<frontmatter title: 原字>」
   ```

   規則（implementer 照做，一條一條核）：
   - 舊的「完成條件：」那一行刪掉，它的每個子句各自變成 `## 驗收` 的一項。舊的補記段（`2026-11-26 補（冷讀 1）：…`、判決邊界清單）原樣留在來源段之後、三段之前。
   - ready：每條 `run:`／`measure:` 現在要紅。先單獨跑候選指令，看 exit 或數字；已經綠的不寫。整條都寫不出紅指令的，就不放 `run:`，驗收改成上面那一條 decision 的 `user:`，rewrite 時帶 `--state decision`（第 4 步）。
   - decision（design-21、hooks-4、render-16、test-30、inject-10）：驗收只放上面那一條 `user:`。不寫「做」「不做」兩行；使用者選了什麼，由 done 時的 `--reason` 記下。
   - `## 不算完成`：條目點名的上限檔寫 `limit:`（inject-8 的 `tests/skill-size.test.js`），條目點名的測試檔寫 `skip:`，其餘不准動的檔寫 `touch:`；每條至少一項。
   - 引了判決的條目（本 task 的 away-16、design-21、init-5、mod-2、pane-37、test-30、inject-8、inject-10），每份判決給一個 `--from`。
   - `rewrite` 印出 `MISSING: <file>:<line> 「<keyword>」` 時，把每個 `<file>:<line>` 加到判決邊界那一行，再跑一次；這一輪不算拒絕。inject-8 預期會拿到 2026-11-24-workflow-users-first.md 的 8 條和 2026-11-26-todo-skill-injection.md 的 10 條（見 Risks）。

   implementer 跑的指令（以 mod-2 為例）：

   ```sh
   node scripts/todo.js rewrite mod-2 --root F:/ymlab/fankeel/.fankeel/worktrees/f04f976c --body F:/ymlab/fankeel/.fankeel/build/task-20261128T145612/scratch/e-bodies/mod-2.md --why "改成三段驗收" --from docs/90-agent/judgements/2026-11-26-cc-2-1-317-332.md
   ```

   rewrite 因 MISSING 以外的原因拒絕時，照訊息改 body 再跑。這類拒絕第二次出現，就把那條記成 `refused: <id> <訊息>`，接著做清單上的下一條。

   自己清單上的條目都跑完後，implementer 跑一次批次 lint：

   ```sh
   node scripts/todo.js lint --all --root F:/ymlab/fankeel/.fankeel/worktrees/f04f976c
   ```

   違規行裡出現自己清單上的 id，就照違規行改 body、重跑 rewrite。最後回報每條一行：`rewrote <id>`、`rewrote <id> ready→decision` 或 `refused: <id> <訊息>`。

4. ready 寫不出紅指令的條目，rewrite 時一併改 state（條目還沒有 `accept:`，所以不能先 `amend`）：

   ```sh
   node scripts/todo.js rewrite render-17 --root F:/ymlab/fankeel/.fankeel/worktrees/f04f976c --body F:/ymlab/fankeel/.fankeel/build/task-20261128T145612/scratch/e-bodies/render-17.md --why "寫不出現在紅的驗收，改 decision 讓使用者驗" --state decision
   ```

   （render-17 只是舉例；哪幾條要改，由第 3 步實跑的結果決定。）

5. 四位都回來後，session 跑收尾：

   ```sh
   node scripts/todo.js lint --all
   node scripts/todo-check.js
   ```

   `lint --all` 的違規行裡不准出現本 task 的 16 條 id。出現的那條，重派一位 implementer 只做那一條，並附上違規行。其餘 56 條的違規屬於 Task 2，所以這時 `todo-check` 仍然是紅的。

6. Commit：`docs: TODO 三段驗收重寫 ready／decision 16 條，搬入 inject-8、9、10`，`git add docs/90-agent/todo/`。

## Task 2: 重寫 56 條 watch／blocked，全表過 lint

**Files:**
- Modify: `docs/90-agent/todo/` — 改寫 watch 44 條（ask-4 audit-10 await-15 away-14 away-5 compact-9 design-18 design-30 design-33 design-37 entry-1 entry-4 explain-2 flaky-1 flaky-3 flaky-4 flaky-5 flaky-6 foreign-model-4 foreign-model-5 guard-23 model-3 pane-18 pane-21 pane-30 pane-34 pane-35 plugin-2 ponytail-1 record-7 record-8 render-2 stage-agents-10 stall-1 station-103 station-99 station-ui-21 survey-1 survey-2 survey-8 test-1 test-14 test-8 tour-2）與 blocked 12 條（agent-4 audit-1 build-17 chartroom-1 design-25 design-32 station-ui-12 station-ui-24 station-ui-27 test-19 verify-11 inject-9）
- Read: `docs/90-agent/plans/2026-11-28-todo-acceptance-design.md` — §1 的 watch／blocked 規則

**Interfaces:**
- Consumes: `todo.js rewrite <id> --body <file> --why <一句話> [--from <judgement>]... [--state ready|decision|watch|blocked]`（`共用介面`）；`todo.js lint --all` 印 `fankeel todo lint: <n> entries, <m> failing`（`共用介面`）；frontmatter `accept: <64 hex>`（`共用介面`）；`negations` 兩份回歸判決剩 8 與 10 條（`共用介面`）；Task 1 搬進來的 `docs/90-agent/todo/inject-9.md`
- Produces: 72 條全部帶三段與 `accept:`；`node scripts/todo.js lint --all` 印 `fankeel todo lint: 72 entries, 0 failing`

**Components:** none

**Dispatch:** implementer, opus, high — 同 Task 1 的理由。分七批派 `fankeel:fankeel-implementer`，七位在同一個回應送出，每位八條：(a) ask-4 audit-10 await-15 away-14 away-5 compact-9 design-18 design-30；(b) design-33 design-37 entry-1 entry-4 explain-2 flaky-1 flaky-3 flaky-4；(c) flaky-5 flaky-6 foreign-model-4 foreign-model-5 guard-23 model-3 pane-18 pane-21；(d) pane-30 pane-34 pane-35 plugin-2 ponytail-1 record-7 record-8 render-2；(e) stage-agents-10 stall-1 station-103 station-99 station-ui-21 survey-1 survey-2 survey-8；(f) test-1 test-14 test-8 tour-2 agent-4 audit-1 build-17 chartroom-1；(g) design-25 design-32 station-ui-12 station-ui-24 station-ui-27 test-19 verify-11 inject-9。Task 1 改的是同一個目錄，所以這個 task 等 Task 1 commit 後才開始。

1. session 確認 Task 1 已經 commit：`node scripts/todo.js list` 印 `72 open`，而且 `node scripts/todo.js lint --all` 的違規行只剩本 task 的 56 條 id。

2. 派七位 implementer。brief 的內容同 Task 1 第 3 步（id 清單、`--root`、body 目錄 F:/ymlab/fankeel/.fankeel/build/task-20261128T145612/scratch/e-bodies/、批次 lint、回報格式）。模板在下面重抄一次，因為 implementer 只看自己的 brief：

   In `docs/90-agent/todo/` (每條條目的 body)，三段長這樣：

   ```md
   來源：<舊 body 的來源段原文，一個字都不刪；判決照舊寫出完整路徑 docs/90-agent/judgements/<檔>.md>
   判決的邊界（不動、不重判、不憑名稱猜的項，照判決不在本條重開）：<舊的那串 <檔>.md:<行>，加上 rewrite 印出的每條 MISSING 的 <檔>.md:<行>>

   ## 要做的
   - <repository 路徑> — <舊「要做成」裡對這個檔的改動>
   - <不存在的路徑>（新檔） — <它要放什麼>

   ## 驗收
   - run: node --test tests/<點名的測試檔>.test.js
   - measure: count-lines <路徑> <= <數字>

   ## 不算完成
   - touch: <不准改的檔>
   - limit: tests/skill-size.test.js
   - skip: tests/<點名的測試檔>.test.js
   ```

   觀望外部工具、寫不出 repository 指令的條目，`## 驗收` 只放一行：

   In `docs/90-agent/todo/` (觀望外部工具類的 `## 驗收`)：

   ```md
   ## 驗收
   - user: docs/90-agent/todo/<id>.md 「<frontmatter title: 原字>」
   ```

   規則：
   - watch／blocked 的 `run:`／`measure:` 現在不必紅，因為觸發條件還沒發生。但轉成 ready 時就要紅，所以寫的是「做完才會綠」的那條，不寫現在就綠的。例：flaky-1 寫 `run: node --test tests/reviewcheck.test.js` 之前，先確認那支測試存在。
   - `timing:`、`group:`、`stamp:` 這些 frontmatter 不動；`rewrite` 不帶 `--state`，只換 body。
   - 偶發紅類（audit-10 await-15 flaky-1 flaky-3 flaky-4 flaky-5 flaky-6 test-1 test-8 test-14）：驗收寫成跑點名那支測試的 `run:`，`## 不算完成` 寫那支測試的 `skip:`，擋掉「把偶發紅的測試 skip 掉就算完成」。
   - 觀望外部工具類（agent-4 foreign-model-4 foreign-model-5 render-2 survey-2 ponytail-1）：寫不出 repository 指令時，驗收是上面那一條 `user:`，只一條，引號裡是 title 原字；使用者的決定記在 done 的 `--reason`。
   - 舊的「完成條件：」那一行刪掉，子句各變一項；補記段原樣留在來源段之後。
   - 引了判決的條目（ask-4 away-14 away-5 compact-9 design-25 design-30 design-32 design-33 foreign-model-4 foreign-model-5 guard-23 pane-18 plugin-2 ponytail-1 record-7 record-8 stage-agents-10 stall-1 station-103 station-99 test-19 verify-11 inject-9），每份判決給一個 `--from`。
   - `rewrite` 印出的每條 `MISSING: <file>:<line> 「<keyword>」`，都把 `<file>:<line>` 加到判決邊界那一行後再跑；這一輪不算拒絕。inject-9 預期會拿到 2026-11-26-todo-skill-injection.md 的 10 條（54、63、90、91、122、135、162、228、238、271）。

   implementer 跑的指令（以 inject-9 為例）：

   ```sh
   node scripts/todo.js rewrite inject-9 --root F:/ymlab/fankeel/.fankeel/worktrees/f04f976c --body F:/ymlab/fankeel/.fankeel/build/task-20261128T145612/scratch/e-bodies/inject-9.md --why "改成三段驗收" --from docs/90-agent/judgements/2026-11-26-todo-skill-injection.md
   ```

   因 MISSING 以外的原因第二次被拒絕，就記成 `refused: <id> <訊息>`，接著做下一條。清單跑完後跑批次 lint：

   ```sh
   node scripts/todo.js lint --all --root F:/ymlab/fankeel/.fankeel/worktrees/f04f976c
   ```

   違規行裡有自己的 id，就修好再 rewrite；回報每條一行。

3. 七位都回來後，session 跑：

   ```sh
   node scripts/todo.js lint --all
   ```

   違規行裡出現的每個 id，各重派一位 implementer，附上違規行。一直做到印出 `fankeel todo lint: 72 entries, 0 failing` 並 exit 0。

4. 全表收尾，三行都要綠：

   ```sh
   node scripts/todo.js lint --all
   node scripts/todo-check.js
   node scripts/suite.js --fast
   ```

   第一行印 `fankeel todo lint: 72 entries, 0 failing`；第二行 exit 0；第三行綠。接著用 `Grep` 在 `docs/90-agent/todo/` 的未結條目裡找 `^完成條件：`，要 0 筆。

5. Commit：`docs: TODO 三段驗收重寫 watch／blocked 56 條，72 條全過 lint`，`git add docs/90-agent/todo/`。

## Coverage

| promise | task |
|---|---|
| 14 條 ready／decision、55 條 watch／blocked、inject-8、9、10，全部改成三段並過 lint | Task 1（16 條 ready／decision，含 inject-8、inject-10，並搬入三條）、Task 2（56 條 watch／blocked，含 inject-9） |
| ready 條目的 `run:` 照第 2 節必須現在是紅的；寫不出的，改成 decision，驗收是一條 `user:` | Task 1 第 3、4 步 |
| 重寫由 fankeel-todo-writer 分批做，每批跑 `node scripts/todo.js lint --all`（新子指令）與 `node scripts/todo-check.js` | Task 1 第 3、5 步、Task 2 第 2、3、4 步（改派 fankeel-implementer：writer 不能寫檔、不能跑 rewrite，agents/fankeel-todo-writer.md:67-68） |
| `node scripts/todo.js lint --all` exit 0，72 條全過；`node scripts/todo-check.js` 綠。 | Task 2 第 4 步 |
