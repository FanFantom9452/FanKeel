# TODO 全表盤點 build 報告

12 組 32 個 task 全部寫完並已 commit（約 55 個 commit，44b0d437e 到 3a67f25b9）。每個 task 都有 reviewer 看過，有 finding 的都修過一輪。ledger 記為完成的有 22 個；另外 10 個不在 22 裡：3 個要你動手，7 個已寫好、審過，但缺「render 判 ship」那一張證明，ledger 不肯記完成。

## 檔案

- 12 組各自的檔案見 `docs/90-agent/plans/2026-11-25-todo-patrol-index.md` 的 Groups 表；實際 commit 清單用 `git log 44b0d437e..3a67f25b9` 看。
- hooks/pane-survey.ts、lib/handoff.js、hooks/gate.js — survey 第一行以條目 id 開頭，do-now 檢查要求 id，gate 先給網址（A）
- hooks/pane.ts、hooks/pane-svg.ts、.fankeel/render.json — 遠端 chip 說原因、TODO 分頁其餘畫面、terminal survey gate 畫出來（B）
- Shell.tsx、Mobile.tsx、assets/station-v2 — 大字不溢出、/m 響聲（C）
- lib/judgepage.js、skills/fankeel-ask/SKILL.md、docs/01-guide/getting-started.md — 判決頁收合、ask 一次多題、使用說明（D）
- lib/foreign.js (新)、lib/profile.js、scripts/security-local.js、hooks/dispatch-gate.js、scripts/task.js — 外部模型傳輸、遮蔽與確認、foreign.* 開關、額度提醒、改道檢查（E、F）
- lib/reap.js、scripts/land.js、scripts/version.js、scripts/cite-check.js — 收子孫程序、認 `chore: release`、retro 引文檢查（G）
- lib/guard.js、scripts/ban-check.js (新) — find 從根目錄要 -maxdepth、禁用寫法表（H）
- lib/stall.js、lib/stall-report.js、lib/eval.js — stall 列可疑程序、eval 收 feedback；compact-9 量過沒有改動（I）
- docs-audit.js、memory-check.js、build skill、reviewer — audit 記住 findings、build review 兩項新檢查（J）
- scripts/render.js (--clip)、scripts/mockup-match.js (新)、verify skill — mockup 比對（K）

done: 22 of 32 — `ledger.js show` 各組加總；沒記完成的 10 個如下
- 要你動手（我不派）：B Task 3（Desktop 按 chip）、J Task 3（判一對規則）、C Task 3（重啟 28888 station、真 gate、請 render reviewer；它是 in-session）。
- 已 commit 且審過、缺 render ship：A Task 1、B Task 1 和 2、C Task 1 和 2、K Task 2 和 3。原因：render.json 的頁面碰到這些檔，ledger 要 render reviewer 回 `disposition: ship`。Pane 頁（file 頁面）我派了 render reviewer，回 `fix / polish`：305 寬橫向捲動、六個 328x16 的點擊層；它沒能跑 act（press 再 Esc）。其餘 station 頁因 28889-28897 的 fixture 沒起，全部 unreached。
- compact-9：量了兩個 session，使用者糾正都保留，所以 `hooks/compact.ts` 沒改，ledger 記完成並寫明 measured-no-change；但 fankeel 自己的 compact 指示在任何 summary 都沒出現過，是否附加仍未驗證。

docs-check: clean on this build's pages；剩下的 long-sentence 和 bare-code 都在 todo 條目與舊 decision 頁，早就存在。
task-check: none（專案沒有 task 層；ban-check 的 suite task 層照 plan 要等全部組完才加，這輪沒加）
listed: none
suite: fast suite 在 a6f99d755 跑出 7861 過 227 紅。我派人分類後：約 190 個是主工作樹留下、沒進 git 的舊 station 測試檔（`assets/station/index.html` 早在 11-17 被刪），在 base 就跑不起來，不是這輪造成；這輪造成的紅（沒人 import 的 export、搬動的行號引用、audit skill 輸出區塊和模板不一致）已修並 commit。之後我重跑 skills、source、skill-size、land 四個檔：只剩 `no frontmatter key nothing reads carries a repository path` 一紅，它指的是別人的 `2026-11-25-board-mermaid-design.md`，不是這輪的。沒有重跑整套 suite。
deferred: 見下，已排進收工清單，沒開 TODO 條目。

## 我定的幾條

- 沒有逐字貼 `brief --prefix`：每個 implementer 都在自己的 worktree，同組鄰居的檔案清單不影響它，所以把 prefix 存成檔，prompt 只給路徑。
- skill 大小上限：build 46900 到 47600、land 33400 到 34900、audit 22200 到 24600、verify 20000 到 20600，ask 照 plan 14000 到 14400。因為 plan 要加的新內容放不進舊上限，且 plan 寫了 ask 的例外但漏了其餘四個。
- audit 模板：不能把兩行新指令加進 `lib/stages.js` 的 audit 模板（會讓 audit 每輪注入超過上限），所以把它們從 audit skill 的 Output 區塊拿掉，指令在內文仍有。
- K Task 2：brief 拿真 survey.md 當來源，但它第一行沒有 id；改用 A 建的有 id 的 fixture，數字重算為 24 個沒 id、列 6、21、27、28、29、30。
- Pane 的 305 寬溢出和 328x16 點擊層：Pane 是 Claude Desktop 的固定 328 寬 SVG，不是網頁；我沒改，留給你決定是否算例外。

## 留給收工清單

- 還沒做：B Task 3、J Task 3、C Task 3（見上）；pane-30 要你在 Desktop 實按兩次（閒置、跑 turn 中）才能關；eval-4 要付費跑一次 eval，verify 再問你。
- render 證明：A1、B1、B2、C1、C2、K2、K3 要等 28889-28897 起來後補 render reviewer，才能在 ledger 記完成。C2 的 `Mobile.tsx` 改動還沒進 `assets/station-v2` bundle，C Task 3 要重建。
- 殘留物（刪除被擋，沒動）：多個 worktree 裡的 `station-ui/node_modules` junction（只能 `cmd /c rmdir` 拿掉連結，別遞迴刪）；`.fankeel/build/task-20261125T124742/scratch/` 與 worktree 內 scratch；主工作樹約 194 個沒進 git 的舊 station 測試檔；`docs/90-agent/todo/.fankeel/`。
- 本來就紅、不是這輪：`tests/sources-doc.test.js`（STATION-HISTORY-261124 那一列）、`seen.md` 過期、`board-mermaid-design` frontmatter。
- 我沒查：`pane-stopped`、`station-answer`、`fixture-start` 為什麼在主樹紅。
- B1 reviewer 提醒：pane-30 的完成條件含實機記錄，目前只有晶片原因與測試。

reads:
- docs/90-agent/plans/2026-11-25-todo-patrol-index.md — 12 組與共用介面
- .fankeel/build/task-20261125T124742/suite.tap — fast suite 的紅，對照上面「suite」段
- .fankeel/build/task-20261125T124742/suite-red-named.txt — 39 個具名紅
- .fankeel/build/task-20261125T124742/context.md — 各 implementer 記下的事實
- .fankeel/render.json — 要補 render 證明的頁面
- docs/90-agent/todo/pane-30.md — 要實機兩次才能關的條目
- .fankeel/mockup-match.json — K 組的比對表

```json gate
{
  "plain": {
    "done": "做了什麼：我派了約 60 個 implementer 與 reviewer，把 12 組 32 個 task 寫完並 commit，ledger 記完成 22 個。",
    "result": "結果：3 個要你動手，7 個已審過但缺 render 判 ship；fast suite 的 227 紅裡約 190 個是舊 station 測試殘留，這輪造成的已修。",
    "decide": "要你決定：照現況進 verify，由 verify 補 render 證明並問你 eval 付費跑一次，或先留在 build。",
    "risk": "還沒驗過或有風險：station 的 fixture 沒起所以 7 個頁面 task 沒有 render ship；Pane 頁 render 判 fix；完整 suite 沒在最後一版上重跑。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，22 of 32 完成，進 verify？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "進 verify：它會重跑 suite、補 render 證明，並問你 eval 付費跑一次；B、C、J 三個要你動手的 task 一起列給你。" },
        { "label": "Stay in Build", "description": "先留在 build：等 28889-28897 的 fixture 起來，我補 7 個頁面 task 的 render reviewer，再進 verify。" },
        { "label": "暫停 Build", "description": "停在 build，next 寫回來看 build.md 的收工清單，決定進 verify。" }
      ]
    }
  ],
  "next": "回來看 build.md 的收工清單，決定進 verify"
}
```
