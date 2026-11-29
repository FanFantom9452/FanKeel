---
status: design-intent
last_verified: 2026-11-29
source_of_truth: .fankeel/build/task-20261129T142248/design.md
---

# 盤點後交棒：分段注入、做完怎麼算、任務卡、land、ready 條目

## Approach

照 survey 的盤點（docs/90-agent/records/task-20261129T142248/survey.md）與使用者 2026-11-29 兩輪決定，一次交棒做完五組工作；任務卡照判決 docs/90-agent/judgements/2026-11-29-task-card-redesign.md（pick B）與草圖方向 A 改版。要使用者親手驗的項目不在範圍，列在最後。凡是需要使用者拍板的，一律寫進給使用者的清單，agent 不自己決定。

## 1. 分段注入

- R1 design.md 最後一個 `## Situation` 的 `mockup:` 行不是 `none` 時（`lib/situation.js` 已讀這行），`hooks/guard.js` 在派 `fankeel:fankeel-mockup` 前查本 session 的對話紀錄有沒有 Read `skills/fankeel-design/mockup.md`；沒有就拒絕，拒絕訊息點名該檔。驗收：新測試在「mockup: one、沒讀」時拒絕、讀過時放行、`mockup: none` 時不查。
- R2 付費跑 design 拆分前後 eval。使用者同意：本任務 design 第一輪 AskUserQuestion「design 拆分」題答「補讀檔檢查，再付費 eval」（約 4.35 美元，記在 design.md `## Decisions`）。量法照 docs/90-agent/reports/2026-11-04-skill-slim-eval-before.md:8（`node scripts/eval.js evals/<case> --model sonnet --runs 1 --max-budget-usd 1`），在拆前 commit（ba1f1fc92 的上一個）與 R1 落地後各跑一次；「通過數」取 eval.js 結尾的 pass／fail 計數。兩組數字用 `todo.js amend` 寫回「design 拆分｜沒量 eval」。
- R3 R2 拆後通過數不少於拆前，才把 plan、verify 站照 design 的方式各拆一個步驟檔；拆完 plan、verify 各再跑一次同量法 eval，任一站少於拆前就撤回那一站並寫原因。R2 拆後少於拆前：plan、verify 都不拆，「下一站拆分｜等 eval」寫原因關掉。
- R4 design 站每輪注入只給 design.md 目前所在段落的規則。段落以 design.md 已出現的標記判斷，依序：沒有 `confirmed:` → 情境段；有 `confirmed:` 沒有 `direction:`／`mockup: none|one` → 方向段；有方向沒有 `mockup-review.md` → 畫圖段；之後 → 審查段。每段的注入字數都在 `lib/stages.js` 現有每輪上限內（tests/inject-caps.test.js 釘的值），測試寫下每段比現在少幾字。
- R5 survey 規則改成 `Read the docs for this area; fill \`doc differs:\`.`，survey 輸出模板在 `planned, not built:` 後加 `doc differs: <doc path:line vs code path:line, or "none">`；tests/stages-branch.test.js 與 skills/registry.json 跟著改。驗收：`node --test tests/stages.test.js tests/stages-branch.test.js tests/inject-caps.test.js`。

## 2. 做完怎麼算

- R6 `todo.js done` 在條目的 `## 驗收` 有 `run:`／`measure:` 時，要附那條指令這次的輸出（`--ran <file>`），有 `user:` 時要附使用者確認的原話（`--user "<原話>"`）；只有 sha 就拒絕。docs/90-agent/reference/todo.md 同步。驗收：新測試三種情形各一案。
- R7 選取規則：`state: done`、done 日期 2026-10-29 以後、`## 驗收` 沒有 `run:`／`measure:`／`user:` 也沒有附輸出的條目，由腳本列出（清單寫進 `.fankeel/build/task-20261129T142248/sha-only.md`）。每條：本文點名的測試檔存在就重跑，過了把輸出附上；跑不過就 `todo.js reopen` 並寫失敗行；本文沒有可重跑的測試，列進給使用者的清單，不自己判過。
- R8 沒走到 land 的任務（2026-11-10 以後 `.fankeel/build` 有目錄、沒有 land 報告的）逐個對 `.fankeel/sessions` 與分支：分支已併進 main 只缺紀錄的，補 `land: not recorded` 卡（R13）；分支有沒併的 commit 的，列進給使用者的清單附 commit 數與分支名；其他一律列進清單。agent 不 clear 任何一個。

## 3. 任務卡

依賴：R13 先於 R9、R10、R11、R12；R6 先於 R10 的「有實跑」。

- R9 卡頭第一行 `狀態：已收尾｜停在 <stage>｜收尾沒記錄`。已收尾＝registry 有 `land` 紀錄且 land.md 存在；收尾沒記錄＝走到 land 站但沒有 `land` 紀錄；其餘＝停在 `stage`。不是已收尾時下一行寫停下原因：`task.js down` 新增的 `--reason "<字>"`（目前沒有這個旗標），沒給印「沒寫原因」；再下一行是最後一題關卡與回答。舊卡頭的 `land: not recorded` 併進這一行。
- R10 `## 做到了沒` 節：每個 design.md 裡的 `- R<n>` 一列，狀態四種——有實跑（verify 證據表的 R 欄有它）、只有 commit（commit 的 `Fankeel-Req:` 有它，證據表沒有）、沒做、劃掉（design.md 寫成 `- ~~R<n> …~~ — <原因>`，照抄原因）。每列附證據連結（verify 報告或 sha）。沒有 R 的任務印「這個任務沒有列出承諾」。R6 之前完成的任務多半只會是「只有 commit」，照實印。
- R11 `## 還欠` 節：R10 裡不是「有實跑」也不是「劃掉」的項、還沒寫的站報告、停下原因；每項寫 `你` 或 `agent`，有關卡或 TODO 的附連結。
- R12 設計重來次數：先用 task-20261129T022603（有 design 站）試數「design 站裡選留下的回答」（`lib/gates.js` 的 `gatesFrom` 讀對話紀錄）；試數得出就用它，數不出就改數 registry `moves` 裡退回 design 的次數，並把 2026-11-25 判決的驗收句跟著改。只有路線有 design 才印。
- R13 `task.js down` 每次都寫卡（不再限定停在 land 站）；寫卡時把當下存在的 land.md 一起收進 records，land 列變連結。同一個任務連寫兩次卡，第二次 `persist` 回 unchanged（不再因耗時差一分鐘重 commit）。驗收：tests/down-card.test.js 的「down with a land record writes no card」「down off land writes no card」兩案改成反向斷言。
- R14 決定節補進 design 站的回答（現在 records 的卡沒有任何 `- design：` 列）。`## 做到了沒`、`## 還欠` 加進 SECTIONS（lib/taskcard.js:473），shown 都是 default；Commit 節 shown 改 folded（判決欄位表「改」第 2 列）。tests/task-card-schema.test.js、docs/90-agent/reference/task-card.md 的表、docs/02-architecture/users.md 的 Jobs（加第四件「事後確認」）四處一起改，reference/task-card.md:46 那句「在等 land-23」刪掉。
- R15 畫面照 mockup（`.fankeel/build/2026-11-29-task-card/mockup.html`，build 開始前複製到 `docs/90-agent/records/task-20261129T142248/` 一起 commit）改工作頁 `TaskCard`（station-ui/src/components/Work.tsx:309）；session 頁 `CardTab`（station-ui/src/components/Session.tsx:351）與 `lib/gatepage.js` 的 `parseCardMd` 讀得出兩個新節，舊卡讀出空的不壞。驗收：tests/gatepage-records.test.js 新案；render reviewer 在 `work-gate` 頁回 ship。使用者自己重拍不在這條。

## 4. land 與測試

- R16 `scripts/land.js` merge 在 worktree 檢查之後、全套測試之前，把「分支新增路徑 ∩ 主 checkout 未追蹤檔」移到 `.fankeel/build/<task>/moved-untracked/`，不刪，輸出列路徑；`scripts/task.js` foundRefusal 在任務有 worktree 時讀 worktree 的 TODO 編號。驗收：`node --test tests/land-untracked-clash.test.js`（新檔，兩案）。
- R17 land 測試落差，照 docs/90-agent/records/2026-11-28-land-test-gaps.md 的四個目標：(1) release 只跑 `git ls-files` 列出的測試，`scripts/residue.js` 把沒進 git 的測試檔列為缺陷；(2) verify 跑這次改動碰到的 `@slow` 測試；(3) verify 遇到不是本分支造成的紅，用 todo.js 開 TODO 指名弄紅的 commit，`station.js main-red` 與 station 狀態 JSON 給出 main 目前幾個紅（畫進 station 頁面併入 land 後另開的 station 任務，使用者 2026-11-29 選「另開任務」）；(4) audit 定期跑 test-audit.js 並抽樣 mutation。驗收：該紀錄 :41-44「落地了沒」欄沒有「沒有：」「一半：」，加條目上的 measure: 各行。

## 5. 其餘可交棒條目

- R18 PM 頁：先「全文沒渲染表格」（抽出 renderer），再「舊首頁閘門頁到不了」；其餘「詳情頭行多分隔點」「任務表列沒有時間」「缺數和詳情不同」「程式跳轉捲整頁」「Escape 連關更多選單」照各條目的驗收；「四個分頁沒有數量」已有 1065eb90b 與 shell-counts.test.tsx，跑過測試後關。
- R19 Pane 顯示 build 計畫任務完成數 done/total 與每個任務的耗時：done/total 與沒有 ledger 時的 0/N 已在 main（hooks/pane-svg.ts:1055-1077、hooks/pane.ts:342-374）；這次 scripts/ledger.js 記每個任務開始與結束時間，hooks/pane-status.ts 在 tasks 分頁每列畫出分鐘數。總覽畫面不改（改版要先給使用者看，列進給使用者的清單）。驗收：`node --test tests/pane-build-progress.test.js`（新檔）。
- R20 `.fankeel/render.json` 的 `pane-todo` 與 `pane-todo-412` 加一個豁免欄，寫明 328 寬的 terminal-pane SVG 是終端畫面、固定寬，reflow 305、tap-target 328x16、stress overflow 三項不算；tests/pane-todo-press.test.js 的頁上註明。驗收：render reviewer 對這兩頁回 ship。
- R21 其餘釘版本的句子：hooks/agent-end.js:45、hooks/title.js:6、hooks/pane-agents.ts:7、docs/90-agent/reference/registry.md:942、docs/90-agent/reference/subagents.md:379、:691、:710、:719、:729、:1009。版本取 `claude --version`（先清掉 CLAUDE_CODE_CHILD_SESSION），逐句重量，寫上版本與日期；被推翻的改寫成新行為。
- R22 場景卡試跑（R12 之後）：條件照 docs/90-agent/todo/design-32.md 與 docs/90-agent/judgements/2026-11-26-design-extract-census.md:128 起。取 2026-11-24 以後有畫面的最近 5 份 design.md；5 份裡 2 份以上 `scenes` 空著或填錯 → 退回只擴充現有模組；重畫次數沒降 → 停在 4 張；兩條都沒觸發 → 繼續寫其餘 10 張。結果寫 docs/90-agent/reports/design-scene-trial.md。

## 6. 關卡留存

- R23 每一題關卡都留著給使用者看：`lib/handoff.js` 的 `writeAnswer`（:961）改成同一站每答一題就追加一段（題目、選項、選了什麼、答題時間、誰答的），不再覆寫；land 時 records 收到的 `<stage>-answer.md` 因此有該站每一題。gate 頁（`/f/<id>/gate` 導到的 `station-ui/src/components/GatePage.tsx`）在目前這題下方列出本任務過去所有關卡，依時間由新到舊，每列：站、題目、你選的選項（交棒代答標明）、該站報告連結。驗收：新測試同一站答兩題後答案檔有兩段；元件測試有三筆過去關卡時列出三列且最新在上。

## 7. 原始碼註解斷鏈

- R24 照 docs/90-agent/todo/audit-16.md 新增 `scripts/comment-refs.js`：從 .py、.ts、.tsx、.js 的註解抽出 repo 內路徑、ADR 編號、`path:line` 指標，回報目標不存在與行號超出檔尾的；外部 URL 不查；行內豁免標記放過刻意的歷史引用；只回報，不改檔。重述型註解不列（使用者 2026-11-29：「不列，只掃指標」）。跑的時機照耗時定（使用者：「照耗時定」）：拿 Trovara（F:/ymlab/SBIR/ProjectWorkspace）量，2 秒內併進 `scripts/docs-check.js` 每次 land 前跑，超過就只在 `scripts/docs-audit.js` 的定期 sweep 跑，量到的秒數寫進 `.fankeel/build/task-20261129T142248/comment-refs-timing.md`，land 時 `todo.js amend` 寫回條目。`agents/fankeel-implementer.md` 第 88 行旁補「改到含指標的註解時順手修斷鏈」。驗收：`node --test tests/comment-refs.test.js`（不存在的 ADR 被回報、存在的檔不報、豁免標記不報）；對 Trovara 跑出 `backend/src/modules/auth/service.py:213` 的 ADR-0021，總數與 127 行同量級；使用者原話「同意，範圍我定」當 `--user`。

## 給使用者的清單

R7 沒有可重跑測試的條目、R8 有沒併 commit 或判不出的任務、R3／R22 的結論，build 結束時列在一頁，land 時給使用者。

## 不在這次範圍（要使用者親手驗）

Pane 總覽改版沒先給人看、Pane 尺規、盤點 gate 只給 md、gate 標記未實測、suite 對照組跳過算通過、station 新 bundle／盤點五頁面／Now 選項重拍、designmotionhq 畫面、設計來源候選、四模型草圖重測。

## 依據

- 盤點：docs/90-agent/records/task-20261129T142248/survey.md
- 任務卡判決：docs/90-agent/judgements/2026-11-29-task-card-redesign.md
- 草圖方向：A 承諾逐列（.fankeel/build/2026-11-29-task-card/sketch-A.html，R15 開工前複製進 records）
