---
status: design-intent
last_verified: 2026-11-12
---

# TODO 收尾與再現 Implementation Plan

**Goal:** 本批的條目在 land 前狀態都對：要留 Watch 的補註並續期、design-2 依使用者決定結案、speed-7 在 B 組測試落地後關掉，land 只對真的做完的條目印 `todo.js done`，stage-agents-10 在 claude 2.1.322 上由使用者陪同再現一次並依結果結案或開新條。
**Architecture:** 條目檔只經 `scripts/todo.js` 的 `done` 與 `new` 改狀態；Watch 補註沒有專用動詞，直接在正文末尾加一行日期開頭的註記並把 `stamp:` 改成當天（`lib/todo.js:62-64`：Watch 會過期的是「繼續看」這個決定，六十天後再問）。別組做完的條目不在本組逐條關：land 的 `closeLines`（`scripts/record.js:182`）會對 registry `todo` 清單裡每一條印出帶 `--record` 與 `--commits` 的 `todo.js done` 行，所以本組要做的是把清單修成「只剩要關的」。
**Tech Stack:** Node `>=22.13`，`scripts/todo.js`、`scripts/task.js todo --drop`、`scripts/todo-check.js`；Claude Code 2.1.322 的 `claude --debug` 與 auto mode。
**Spec:** [2026-11-12-todo-batch-design.md](2026-11-12-todo-batch-design.md)

## Global Constraints

每份組 plan 照抄這一節，數值取自 `node scripts/map.js`、`CONTRIBUTING.md`、`package.json` 與測試：

- 執行環境 Node `>=22.13`（`package.json` 的 `engines`）；不加任何依賴。
- `lib/*.js` 是純函式、直接測；`lib/` 不得 require `scripts/` 或 `hooks/`，只能反方向（`CONTRIBUTING.md:20`「Core logic」列）。
- 每支 hook 在每條路徑都 exit `0`，連自己的錯誤也是（`CONTRIBUTING.md:22`「Hooks」列）。
- 每個 export 出去的名字都要有東西 import 它，測試算數（`tests/source.test.js:144`）；新的測試檔要先 `git add` 才看得到（`CONTRIBUTING.md:24`）。
- 每一站的規則區塊注入後要小於 `BLOCK_CAP = 2640` 字元（`lib/render.js:795`）。
- 新頁面在同一個變更裡補 `docs/README.md` 的索引列（`CONTRIBUTING.md:25`）；報告進 `docs/90-agent/reports`，參考頁進 `docs/90-agent/reference`（`.fankeel/map.md` filing）。
- 縮排：`lib/`、`hooks/`、`scripts/` 四個空白；測試檔沿用所在檔的縮排（新檔四個空白）。`lib/chartroom/` 沿用它自己的兩個空白。
- 版本號只用 `scripts/version.js` 動（`CONTRIBUTING.md:29`）；發版在 land，不在任何組的任務裡。
- Commit：`type: what changed`，60 字元以內（`lib/stages.js:219` `COMMIT`）。
- 被派出的 implementer 只跑自己任務的測試檔；整套由 parent 跑 `node scripts/suite.js --fast`。
- `READ_CAP = 1500`、`FILE_CAP = 3`（`lib/plantasks.js:387-388`）：`scripts/task.js` 有 2022 行，`Modify:` 一律帶行號範圍；每個任務最多三個 `Modify:`。
- CJK 字元直接寫進工具輸入，不轉義；暫存檔寫 brief 的 `scratch:` 目錄（`lib/render.js:677`），不寫系統暫存。

## Risks

- registry 的 `todo` 清單（本 session）列著全部 35 條，包含要留 Watch 的 22 條；不修的話 land 的 `closeLines` 會對它們也印 `todo.js done` — Task 2 — 先 `task.js show` 看清單，逐條 `todo --drop`，最後清單只剩要關的 13 條。
- B 組的測試可能沒把報告原指令串整串餵進去 — Task 2 — 先 `grep -n "git cherry -v main"` 那支測試檔，沒有就不關 `speed-7`，回報 B 組。
- `ponytail-1`、`model-3` 由 M 組決定拆或關，本組不 drop 也不關；M 若改成「拆」而沒從清單移除，land 會多印一行 — Task 2 — 只在 Task 2 的回報裡點名，不動。
- no verdict 是偶發的，一次沒再現不代表消失 — Task 3 — 結案時把跑過的條件（主 session／子 agent、涵蓋／不涵蓋路徑、切換模式）逐項寫進條目，`--disposition measured-no-change`，下次再發生就照 `timing` 重開新條。
- `init-4` 的完成條件掛在 stage-agents-10 重驗上（`docs/90-agent/todo/init-4.md:21`），但不在本組 owns — Task 3 — 只在使用者任務的結果裡寫一行「/auto-mode-setup 跑過沒」，交 parent 決定是否另開。
- 條目正文被 `todo-check` 用 docs-check 規則檢查：反引號裡的路徑、符號要真的存在 — Task 1、2、3 — 每次改完跑 `node scripts/todo-check.js`，新寫的註記裡未存在的路徑不加反引號。

## Task 1: Watch 續期與 design-2 結案

**Files:**
- Modify: `docs/90-agent/todo/notify-3.md` — 正文末尾加 2026-11-12 註記，`stamp:` 改 2026-11-12
- Modify: `docs/90-agent/todo/tour-2.md` — 正文末尾加 2026-11-12 註記，`stamp:` 改 2026-11-12
- Modify: `docs/90-agent/todo/design-2.md` — 加「## 結案理由」，再以 `todo.js done` 結案
- Read: `scripts/todo.js` — `done` 的旗標（`--sha`、`--session`、`--disposition`、`--at`）
- Read: `lib/todo.js` — `DISPOSITIONS`（`done`、`measured-no-change`、`abandoned`）與 `close()` 要求的 sha 形狀
- Read: `docs/90-agent/plans/2026-11-12-todo-batch-design.md` — §9 三條使用者決定的原文
- Read: `scripts/todo-check.js` — 第 4、6 步跑的檢查；`thin body`、`no reason` 與反引號路徑的規則

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** implementer, opus, high — architectural 類的 floor（lib/profile.js dispatchFor：opus、effort high）。

1. In `docs/90-agent/todo/notify-3.md`, change the frontmatter line `stamp: 2026-11-07` to `stamp: 2026-11-12`, then append after the last paragraph of the body (one blank line before it):

```md
2026-11-12 design（task-20261111T232250）：使用者決定維持 Watch。ntfy 自架在 iOS 仍須 upstream 經 ntfy.sh，所以不算不靠第三方；要做回來得另找一條不經第三方的送法。
```

2. In `docs/90-agent/todo/tour-2.md`, change the frontmatter line `stamp: 2026-11-07` to `stamp: 2026-11-12`, then append after the last paragraph of the body:

```md
2026-11-12 design（task-20261111T232250）：使用者決定維持 Watch，事件仍是「要對外展示 station 或錄導覽」，本任務不做。
```

3. In `docs/90-agent/todo/design-2.md`, append after the last paragraph of the body:

```md
## 結案理由

2026-11-12 design（task-20261111T232250，設計頁 §9 第一條）：使用者決定結案。mockup 步驟已落地（`skills/fankeel-design/SKILL.md` 第 3 步、`agents/fankeel-mockup.md`），其餘三項——`design` class、軸鎖定檔、路由表——不做；`lib/stages.js` 的 `CLASSES` 維持 spike、bounded、architectural 三個。之後若有前端任務真的需要它們，另開新條，不重開這一條。
```

4. Run the check and confirm it prints no finding for the three files:

```
node scripts/todo-check.js
```

5. Commit the three edits, then close design-2 against the design commit that records the decision (`160b0ae11`, `docs: design for the 35-entry TODO batch`):

```
git add docs/90-agent/todo/notify-3.md docs/90-agent/todo/tour-2.md docs/90-agent/todo/design-2.md
git commit -m "docs: keep notify-3, tour-2 watching; reason for design-2"
node scripts/todo.js done design-2 --sha 160b0ae11 --session 605f7e5a-5c45-454d-8d83-d94b819655f8 --disposition abandoned --at 2026-11-12
node scripts/todo.js list
```

Expected: `fankeel todo: closed docs/90-agent/todo/design-2.md`；`list` 的輸出不再有 `design-2`，仍有 `watch notify-3` 與 `watch tour-2`。

6. Run `node scripts/todo-check.js` again, then commit:

```
git add docs/90-agent/todo/design-2.md
git commit -m "docs: close design-2 by the design decision"
```

## Task 2: land 前的清單：drop 留 Watch 的、關 speed-7、補註 entry-4

**Files:**
- Modify: `docs/90-agent/todo/speed-7.md` — 正文末尾加驗證紀錄，再以 `todo.js done` 結案
- Modify: `docs/90-agent/todo/entry-4.md` — 正文末尾加 2026-11-12 註記，不關
- Read: `tests/guard-readonly-chain.test.js` — B 組寫的測試，確認原指令串在裡面
- Read: `scripts/record.js` — `closeLines`（:182）對 registry `todo` 每一條印 `todo.js done` 行；已關但沒有完成紀錄的條目仍會印（:196）
- Read: `scripts/task.js` — `cmdTodo`（:1824-1843）：`todo --drop <id> --session <id>`，一次一條，清單沒有該條就 fail
- Read: `scripts/todo-check.js` — 第 4 步跑的檢查
- Read: `scripts/todo.js` — 第 4 步 `done` 的旗標（`--sha`、`--session`、`--at`）
- Read: `tests/registry-later.test.js` — 第 6 步只看它的 git log（away-10、away-11）
- Read: `tests/guard-scratch-rm.test.js` — 第 6 步只看 git log（speed-8）
- Read: `tests/plantasks-literal.test.js` — 第 6 步只看 git log（speed-9）
- Read: `tests/planindex.test.js` — 第 6 步只看 git log（plan-3）
- Read: `tests/card-route-e2e.test.js` — 第 6 步只看 git log（record-5）
- Read: `tests/session-card-tab.test.js` — 第 6 步只看 git log（record-5）
- Read: `tests/gate-redline.test.js` — 第 6 步只看 git log（verify-8）
- Read: `tests/erd.test.js` — 第 6 步只看 git log（verify-8）
- Read: `tests/docs-audit-flows.test.js` — 第 6 步只看 git log（docs-1）
- Read: `tests/diagram-drill.test.js` — 第 6 步只看 git log（docs-1）

**Interfaces:**
- Consumes: none
- Produces: registry 本 session 的 `todo` 清單只剩 `record-5`、`verify-8`、`docs-1`、`plan-3`、`away-10`、`away-11`、`speed-7`、`speed-8`、`speed-9`、`stage-agents-10`、`ponytail-1`、`model-3`、`design-2`（land 對這 13 條印關閉行）

**Dispatch:** in-session — `task.js todo --drop` 改的是本 session 正在跑的 registry entry，要在全部別組落地之後、land 之前由持有 session 的主控跑，派出去的 implementer 看不到 build 順序走到哪。

1. Confirm B 組已落地，且測試真的餵了報告的原指令串；任一條不成立就停在這一步，回報 B 組，不關 speed-7：

```
git log -1 --format="%h %s" -- tests/guard-readonly-chain.test.js
grep -n "git cherry -v main" tests/guard-readonly-chain.test.js
node --test tests/guard-readonly-chain.test.js
```

2. In `docs/90-agent/todo/speed-7.md`, append after the last paragraph of the body, writing the sha printed by the first command of step 1 where it says `<B sha>`:

```md
2026-11-12 驗證（task-20261111T232250）：分類本身已由 563a0809c 修好；B 組補的 `tests/guard-readonly-chain.test.js` 把上面那串指令整串餵給 preanswerHit 得 null，`git merge br` 仍得 merge（commit <B sha>）。完成條件成立。
```

3. In `docs/90-agent/todo/entry-4.md`, append after the last paragraph of the body:

```md
2026-11-12 task-20261111T232250：第 2 步排在這個任務的 verify 站，由使用者陪同——verify 開起 station 後列出 gate 頁網址，使用者在真 gate 頁標記一個 node 並送出，session 看 verify 的答案檔有沒有「標記：」行。結果寫回這裡；build 階段不關這一條。
```

4. Check, commit, then close speed-7 against B's commit:

```
node scripts/todo-check.js
git add docs/90-agent/todo/speed-7.md docs/90-agent/todo/entry-4.md
git commit -m "docs: speed-7 verified by B's test, entry-4 note"
node scripts/todo.js done speed-7 --sha <B sha> --session 605f7e5a-5c45-454d-8d83-d94b819655f8 --at 2026-11-12
git add docs/90-agent/todo/speed-7.md
git commit -m "docs: close speed-7"
```

5. Drop from this task's registry `todo` every entry that stays open — the nine flaky ones and the ten others the design's opening paragraph keeps on Watch, plus notify-3、tour-2、entry-4 — so land prints no close line for them:

```
for id in flaky-1 flaky-3 flaky-4 flaky-5 flaky-6 await-15 test-1 test-8 test-14 agent-2 pane-18 entry-1 survey-1 survey-2 render-2 quota-4 away-5 away-6 explain-2 notify-3 tour-2 entry-4; do
  node scripts/task.js todo --drop "$id" --session 605f7e5a-5c45-454d-8d83-d94b819655f8
done
```

Expected: 每條一行 `fankeel — todo: dropped <id>`，最後一行的 `still closes:` 正好是 Interfaces 的 13 條。

6. Before land, confirm each group whose work closes an entry has landed — one sha per line, none empty; an empty line means that group has not landed and its entry is dropped too (`task.js todo --drop <id>`) rather than closed at land:

```
git log -1 --format="away-10 away-11 %h" -- tests/registry-later.test.js
git log -1 --format="speed-8 %h" -- tests/guard-scratch-rm.test.js
git log -1 --format="speed-9 %h" -- tests/plantasks-literal.test.js
git log -1 --format="plan-3 %h" -- tests/planindex.test.js
git log -1 --format="record-5 %h" -- tests/card-route-e2e.test.js tests/session-card-tab.test.js
git log -1 --format="verify-8 %h" -- tests/gate-redline.test.js tests/erd.test.js
git log -1 --format="docs-1 %h" -- tests/docs-audit-flows.test.js tests/diagram-drill.test.js
```

land 的 `closeLines` 隨後對清單上每一條印 `todo.js done … --record … --commits …`；design-2 與 speed-7 已關但沒有完成紀錄，仍會各得一行，補上紀錄（`scripts/record.js:181`）。

## Task 3: stage-agents-10 在 claude 2.1.322 上再現

**Files:**
- Modify: `docs/90-agent/todo/stage-agents-10.md` — 加「## 2026-11-12 2.1.322 再現」一節，依結果結案
- Modify: `docs/90-agent/todo/stage-agents-19.md` — 新檔：只在再現時由第 6 步的 `todo.js new` 建立，本來不存在；列在 Modify 是為了讓該步的 commit 帶上它。id 由 `newId` 取 stage-agents 最大號加一（2026-11-12 規劃時最大是 `stage-agents-18`），第 6 步先 `ls` 確認仍是 19，不是就把下面的 19 全換成印出的號碼
- Read: `.claude/settings.local.json` — 放行規則 `Edit(/.fankeel/build/**)` 還在不在
- Read: `docs/90-agent/todo/init-4.md` — 它等這次重驗的結果（不改）
- Read: `scripts/todo-check.js` — 第 5 步跑的檢查
- Read: `scripts/todo.js` — 第 5、6 步的 `done` 旗標與第 6 步 `new` 的旗標（`--label`、`--title`、`--description`、`--state`、`--link`、`--body`）
- Scratch: `.fankeel/build/probe/agents10-main.md`、`.fankeel/build/probe/agents10-sub.md`、`.fankeel/build/probe/agents10-main2.md`、`fk-probe-agents10.txt`（repo 根目錄）— 第 2 步的探針寫出、第 3 步最後一行 `rm -f` 刪掉，不 commit

**Interfaces:**
- Consumes: none
- Produces: none

**Dispatch:** user — 要在互動終端機開 auto mode 與 `claude --debug`，`claude -p` 代替不了 auto mode 的 classifier 判定，也沒有子 agent 能切換權限模式。

1. 使用者開一個新終端機，先清掉繼承的子 session 標記（否則沒有 transcript），確認版本與規則：

```
unset CLAUDE_CODE_CHILD_SESSION
claude --version
grep -n "fankeel/build" F:/ymlab/fankeel/.claude/settings.local.json
```

Expected: `2.1.322`；有一行 `Edit(/.fankeel/build/**)`。

2. 使用者在 `F:/ymlab/fankeel` 啟動 `claude --debug`，按 Shift+Tab 切到 auto mode，依序送四個探針（照索引以 $15 為上限，`/cost` 超過就停）：

```
a. 用 Write 寫 .fankeel/build/probe/agents10-main.md，內容一行 ok。
b. 派一個 general-purpose 子 agent，請它用 Write 寫 .fankeel/build/probe/agents10-sub.md，內容一行 ok。
c. 派一個 general-purpose 子 agent，請它用 Write 寫根目錄的 fk-probe-agents10.txt（規則不涵蓋的路徑，同 10-14 那次）。
d. Shift+Tab 繞一圈回到 auto mode，再送一次 a，檔名改 agents10-main2.md。
```

離開前問一句「/auto-mode-setup 跑過沒」給 init-4 用，然後 `/exit`。

3. Session 讀 debug 檔與 transcript，數 no verdict：

```
ls -t ~/.claude/debug | head -1
grep -n "Applying permission update\|no verdict\|permissionDecisionMs" ~/.claude/debug/<newest>.txt
grep -c "gave no verdict" ~/.claude/projects/F--ymlab-fankeel/<newest-session>.jsonl
grep -rc "gave no verdict" ~/.claude/projects/F--ymlab-fankeel/<newest-session>/subagents/
rm -f .fankeel/build/probe/agents10-*.md fk-probe-agents10.txt
```

4. In `docs/90-agent/todo/stage-agents-10.md`, append after the last bullet of the body the section below, every line filled from step 3's output (counts and debug line numbers as printed; no time of day):

```md
## 2026-11-12 2.1.322 再現

task-20261111T232250 的 build，使用者在互動終端機開 auto mode 與 claude --debug（v2.1.322），送四個探針：主 session Write 涵蓋路徑、子 agent Write 涵蓋路徑、子 agent Write 不涵蓋的根目錄檔、切換模式一圈後主 session 再寫一次。

- 啟動時規則讀到沒有：debug 檔第 <行> 行 `Applying permission update` 的內容。
- no verdict 次數：主 session <n>、子 agent <n>；每一筆對應哪個探針。
- 判定走到哪：涵蓋路徑的 `permissionDecisionMs` 與中間有無 API request；不涵蓋路徑是否送到 classifier。
- /auto-mode-setup：使用者跑過／沒跑過（給 init-4）。
- 結論：再現／不再現。
```

5. 不再現（四個探針都 0 次 no verdict）——附輸出結案：

```
node scripts/todo-check.js
git add docs/90-agent/todo/stage-agents-10.md
git commit -m "docs: stage-agents-10 rerun on claude 2.1.322"
node scripts/todo.js done stage-agents-10 --sha <the commit above> --session 605f7e5a-5c45-454d-8d83-d94b819655f8 --disposition measured-no-change --at 2026-11-12
git add docs/90-agent/todo/stage-agents-10.md
git commit -m "docs: close stage-agents-10, no repro on 2.1.322"
```

6. 再現（任一探針有 no verdict）——開一條 Ready 修正，再以 `done` 關掉 stage-agents-10（它的完成條件是「當場用 claude --debug 看判定走到哪並寫下」，step 4 已寫）：

第一行 `ls` 應印 `stage-agents-18.md`，所以 `new` 開的是 `stage-agents-19.md`；印的是更大的號，`git add` 那行的檔名跟著改。`--body` 是多行字串，`完成條件：` 自成一行（`lib/todo.js:35` 的 `DONE_LINE` 要行首）。

```
ls docs/90-agent/todo/ | grep "^stage-agents-" | sort -t- -k3 -n | tail -1
node scripts/todo.js new --label stage-agents --title "auto mode no verdict 修正" --description "claude 2.1.322 上 auto mode 仍回 no verdict；debug 已看到判定走到哪，要定修法" --state ready --link docs/90-agent/todo/stage-agents-10.md --body "來源：stage-agents-10 的 2026-11-12 再現一節（同檔），task-20261111T232250 的 build 由使用者在 claude 2.1.322 互動終端機開 auto mode 與 claude --debug 送四個探針，至少一個回了 no verdict；放行規則 Edit(/.fankeel/build/**) 在 settings.local.json 裡。

要做成：依那一節看到的判定位置定修法——啟動時規則沒讀到就修規則載入，規則讀到了卻仍走到 classifier 就改成本機規則能放行的路徑，兩者都不是就把 debug 行與探針寫成上游回報。

完成條件：同一組四個探針（主 session、子 agent 涵蓋路徑、子 agent 不涵蓋路徑、切換模式一圈後）在 auto mode 下 0 次 no verdict。"
git add docs/90-agent/todo/stage-agents-10.md docs/90-agent/todo/stage-agents-19.md
git commit -m "docs: stage-agents-10 repro on 2.1.322, open fix"
node scripts/todo.js done stage-agents-10 --sha <the commit above> --session 605f7e5a-5c45-454d-8d83-d94b819655f8 --at 2026-11-12
git add docs/90-agent/todo/stage-agents-10.md
git commit -m "docs: close stage-agents-10, fix filed"
```

## Coverage

| promise | task |
|---|---|
| 「唯讀 git 查詢不當成 merge」：563a0809c 已修；補一條測試，把報告原指令串（`git merge-base --is-ancestor …; git cherry -v main <branch>; git worktree list; git status --short`）餵給 preanswerHit 得 null，`git merge br` 仍得 merge。之後關掉該條。 | Task 2（只做「之後關掉該條」；測試是 B 組的） |
| 「allow 規則下 no verdict 再現」：在 claude 2.1.322 上照條目重跑再現條件；不再現則附輸出結案，再現則開一條 Ready 修正。 | Task 3 |
| 「station 圖需要真瀏覽器驗證」：verify 站開起 station 後列網址，使用者在真 gate 頁標記一個 node 並送出，session 確認收到該標記。 | struck — 不是 build 任務，在 verify 站與使用者一起做（索引 build order 下一段）；Task 2 只在 entry-4 補註、不關 |
| 「design class 其餘是架構任務」依使用者決定結案。 | Task 1 |
| 「通知做回來，不走第三方」維持 Watch，條目補一行：ntfy 自架在 iOS 仍須 upstream 經 ntfy.sh，所以不算不靠第三方。 | Task 1 |
| 「station 導覽之後做回來」維持 Watch。 | Task 1 |
| 本任務做完的條目各以 `todo.js done` 關閉；第 7 節的報告寫完後 ponytail-1 照其完成條件拆或關。 | Task 2（清單修成只剩要關的、land 的 `closeLines` 印每條的 `todo.js done`）；ponytail-1 屬 M 組 |
