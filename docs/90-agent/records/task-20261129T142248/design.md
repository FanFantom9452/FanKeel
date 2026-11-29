# design — 盤點後交棒：分段注入、做完怎麼算、任務卡、land、ready 條目

## Situation

畫面：gate 頁與 session 頁上的任務卡（card.md，lib/gatepage.js 讀），電腦與手機都看。

誰在什麼時候打開：使用者本人（唯一的使用者），在一個任務收工、或交棒離開回來之後，想確認「我要的東西到底做完了沒」。背景是使用者覺得近一個月很多功能做一半、只留模糊定義（2026-11-29 原話）。

Q1. 這個任務現在算什麼：做完收尾、停在某一站（為什麼停），還是收尾沒記錄？
Q2. 我原本要的是什麼？
Q3. 我要的每一項做到了沒，憑什麼？（有實跑／只有 commit／沒做／劃掉）
Q4. 還欠什麼，下一步是我決定還是 agent 補？
Q5. 中間繞了幾圈：退回幾次、設計重來幾次、我在關卡選過什麼？
Q6. 花了多少時間和 token，動了哪些 commit 和檔案？（摺起來）

來源：docs/90-agent/judgements/2026-11-29-task-card-redesign.md 第二節。

volume: now 417 · year 417 · payload 17660 B — 最長清單是最大一張卡 task-20261116T163417/card.md 的 417 行（多為摺起來的檔案樹，wc -l）；一張卡不隨時間變長，所以 year 同 now；payload 取同一張的 bytes（wc -c）
budget: 首屏 Q1–Q4 不捲動就看得到，卡片 payload 不超過 64 KB

confirmed: 對，照這個畫——收工或交棒回來後在 gate／session 頁確認我要的做完了沒；第一屏 Q1–Q4，Q5、Q6 摺起來（2026-11-29 AskUserQuestion）
mockup: sketches 4 layout · phone no — 使用者：「先看四個方向；只畫桌面；只看排版」
precedent: GitHub PR 合併區 — https://github.blog/changelog/2025-03-04-improved-pull-request-merge-experience-is-now-generally-available/ — 看得到：頁首一句整體能不能合併，下面逐項檢查，失敗項排最前 — 不同：我們逐項對的是使用者原本的要求，每項附證據連結與誰要動
precedent: Bitbucket 合併檢查 — https://confluence.atlassian.com/bitbucketserver0718/checks-for-merging-pull-requests-1097182780.html — 看得到：整體狀態加逐項檢查（核准、建置、未完成工作項） — 不同：我們多「還欠」與「只有 commit」這一級
example: Task List Completed — https://github.com/stilliard/github-task-list-completed — 看得到：描述裡的 checkbox 全勾前整體是 pending，N/A 項可略過 — 不同：我們每項有四種狀態與證據連結
example: Rootly 事故後報告（只借結構） — https://rootly.com/incident-postmortems/action-items — 看得到：每項有負責人、完成條件、狀態，不修的記為接受風險 — 不同：我們頁首就有整體狀態

A 承諾逐列 — 繞著每個承諾（R 項）組織；進出：一列點開看證據與還欠；第一眼最大：做到了沒清單；借：GitHub PR 合併區
B 狀態三欄 — 繞著狀態（有實跑／只有 commit／沒做）組織；進出：頁首狀態橫幅加三欄，點欄看該欄的項；第一眼最大：狀態橫幅與三個計數；借：Task List Completed
C 下一步為主 — 繞著使用者要做的動作（要你決定／要你驗／agent 補）組織；進出：每個動作一鍵直達關卡或條目；第一眼最大：還欠清單；借：不借
D 維持現狀 — 現在的任務卡分頁（要求、決定、每站表、commit），把狀態列、做到了沒、還欠插在要求之後
direction: A 承諾逐列 — 使用者：「A 承諾逐列 (Recommended)」（.fankeel/build/2026-11-29-task-card/sketch-A.html）

## Loading

一張卡是一個靜態 card.md，gate／session 頁整檔讀（lib/gatepage.js parseCardMd），最大 17,660 B，遠低於 500 KB，不分頁。超過 200 列的只有摺起來的「檔案」與「Commit」兩節：首屏只畫狀態、要求、做到了沒、還欠四節，摺起來的節點開才展開，不另發請求。API 不變：沿用現有讀 card.md 的路由。

## Use

- When 一個任務收工或交棒回來後, 使用者 wants to 確認我要的每一項做到了沒、憑什麼, so that 知道能不能放心收掉、還欠誰動手。

| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when | scenes |
|---|---|---|---|---|---|---|---|---|
| F1 | 使用者 | 打開一個任務的任務卡，看每個承諾做到了沒 | 工作頁選 session → 任務卡分頁 | `work-gate` 站台工作頁（任務卡分頁） | 任務卡分頁（重排） | 做到了沒 | 第一屏看得到狀態列與每個承諾的狀態，點一列展開證據 | none |
| F2 | 使用者 | 看還欠什麼、誰要動，點進去處理 | 任務卡 → 還欠一項 → 開關卡或 TODO | `work-gate` 站台工作頁（任務卡分頁） | 任務卡分頁（重排） | 還欠 | 點一項就到它的關卡或 TODO 條目（`data-action`） | none |

| 區塊 | answers |
|---|---|
| card-status | Q1 |
| card-ask | Q2 |
| card-promises | Q3 |
| card-owed | Q4 |
| card-laps | Q5 |
| card-spend | Q6 |

| field | typical | extreme (longest, most digits) | 0 / 1 / many rows |
|---|---|---|---|
| 狀態列 | 停在 verify：使用者暫停，等 Pane 實機驗收 | 收尾沒記錄（原因 120 字） | — |
| 承諾 R 列 | R3 每輪注入依段落給，只有 commit 733c199 | R21 一行 100 字、證據 3 個連結 | 0：「這個任務沒有列出承諾」／1／21 |
| 還欠 | 你：到 design 關卡決定 R5 | agent：補 R4 驗收（TODO 連結） | 0：「沒有還欠」／1／8 |
| 繞幾圈 | 退回 1 次 · 設計重來 2 次 · 關卡 5 次 | 退回 6 · 重來 9 · 關卡 31 | — |
| 花費 | 3h40m · 120k tok · 6 commit · 25 檔 | 11h17m · 3,916k tok · 84 commit · 417 檔 | — |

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
- R17 land 測試落差，照 docs/90-agent/records/2026-11-28-land-test-gaps.md 的四個目標：(1) release 只跑 `git ls-files` 列出的測試，`scripts/residue.js` 把沒進 git 的測試檔列為缺陷；(2) verify 跑這次改動碰到的 `@slow` 測試；(3) verify 遇到不是本分支造成的紅，用 todo.js 開 TODO 指名弄紅的 commit，station 顯示 main 目前幾個紅；(4) audit 定期跑 test-audit.js 並抽樣 mutation。驗收：該紀錄 :41-44「落地了沒」欄沒有「沒有：」「一半：」，加條目上的 measure: 各行。

## 5. 其餘可交棒條目

- R18 PM 頁：先「全文沒渲染表格」（抽出 renderer），再「舊首頁閘門頁到不了」；其餘「詳情頭行多分隔點」「任務表列沒有時間」「缺數和詳情不同」「程式跳轉捲整頁」「Escape 連關更多選單」照各條目的驗收；「四個分頁沒有數量」已有 1065eb90b 與 shell-counts.test.tsx，跑過測試後關。
- R19 Pane 總覽顯示 build 計畫任務完成數 done/total 與每個任務的耗時：scripts/ledger.js 記每個任務開始與結束時間，hooks/pane-status.ts 總覽畫出來，hooks/pane.ts 沒有 ledger 時也畫 0/N。驗收：`node --test tests/pane-build-progress.test.js`（新檔）。
- R20 `.fankeel/render.json` 的 `pane-todo` 與 `pane-todo-412` 加一個豁免欄，寫明 328 寬的 terminal-pane SVG 是終端畫面、固定寬，reflow 305、tap-target 328x16、stress overflow 三項不算；tests/pane-todo-press.test.js 的頁上註明。驗收：render reviewer 對這兩頁回 ship。
- R21 其餘釘版本的句子：hooks/agent-end.js:45、hooks/title.js:6、hooks/pane-agents.ts:7、docs/90-agent/reference/registry.md:942、docs/90-agent/reference/subagents.md:379、:691、:710、:719、:729、:1009。版本取 `claude --version`（先清掉 CLAUDE_CODE_CHILD_SESSION），逐句重量，寫上版本與日期；被推翻的改寫成新行為。
- R22 場景卡試跑（R12 之後）：條件照 docs/90-agent/todo/design-32.md 與 docs/90-agent/judgements/2026-11-26-design-extract-census.md:128 起。取 2026-11-24 以後有畫面的最近 5 份 design.md；5 份裡 2 份以上 `scenes` 空著或填錯 → 退回只擴充現有模組；重畫次數沒降 → 停在 4 張；兩條都沒觸發 → 繼續寫其餘 10 張。結果寫 docs/90-agent/reports/design-scene-trial.md。

## 給使用者的清單

R7 沒有可重跑測試的條目、R8 有沒併 commit 或判不出的任務、R3／R22 的結論，build 結束時列在一頁，land 時給使用者。

## 不在這次範圍（要使用者親手驗）

Pane 總覽改版沒先給人看、Pane 尺規、盤點 gate 只給 md、gate 標記未實測、suite 對照組跳過算通過、station 新 bundle／盤點五頁面／Now 選項重拍、designmotionhq 畫面、設計來源候選、四模型草圖重測。

## 依據

- 盤點：docs/90-agent/records/task-20261129T142248/survey.md
- 任務卡判決：docs/90-agent/judgements/2026-11-29-task-card-redesign.md
- 草圖方向：A 承諾逐列（.fankeel/build/2026-11-29-task-card/sketch-A.html，R15 開工前複製進 records）

## Decisions

- design 拆分：補讀檔檢查，再付費 eval（約 4.35 美元）— 使用者：「補讀檔檢查，再付費 eval」
- 每輪依段落給：做，先做 design 站 — 使用者：「做，先做 design 站 (Recommended)」
- 任務卡：問判官 — 使用者：「全部問判官 要怎麼設計可以改進 更好 然後幫到使用者了解」→ docs/90-agent/judgements/2026-11-29-task-card-redesign.md
- survey 模板：現在改 — 使用者：「現在改 (Recommended)」
- 做完怎麼算：強制附證據，舊的補驗 — 使用者：「強制附證據，舊的補驗 (Recommended)」
- 停在半路的任務：先查再分類 — 使用者：「先查再分類 (Recommended)」
- land 撞名：自動移開，不刪 — 使用者：「自動移開，不刪 (Recommended)」
- Pane TODO 終端圖：記成豁免 — 使用者：「記成豁免 (Recommended)」

## Design review

- R2 同意記在哪、通過數怎麼量 → fixed
- R3 plan、verify 拆後沒自己的 eval → fixed（各再跑一次，少於拆前撤回）
- R1/R4 畫面判定、段落標記、上限沒定義 → fixed
- R7/R8 清單與誰拍板 → fixed（腳本選取規則；agent 不 clear，進使用者清單）
- R9/R13 依賴與 --reason → fixed
- R10 劃掉標記、R6 前條目 → fixed
- R12/R14 邊界與翻盤 → fixed
- R14 Commit 摺疊出處與 schema 測試 → fixed（判決欄位表有；四處同步含測試）
- R15 CardTab、gatepage、草圖未 commit、與重拍排除矛盾 → fixed
- R16/R17 R17 五項沒寫 → fixed（照紀錄四個目標寫出）
- R19/R20/R21 沒有可觀察結果 → fixed
- R22 翻盤條件出處與 5 份取法 → fixed
- design-review: 12 items, 12 fixed

## Gate

spec: docs/90-agent/plans/2026-11-29-handoff-sweep-design.md（worktree fk/75b346b5，8c5cc0390）；畫面：.fankeel/build/2026-11-29-task-card/mockup.html、compare.html
quality: polish — .fankeel/build/task-20261129T142248/mockup-review.md（render reviewer disposition ship；2 stuck、4 polish 已修）
mockup 留著沒改的檢查：card-laps／card-spend 不在第一屏（照 Situation 摺起來）；極端 21 項時 card-owed 落到第一屏下；card-promises 比 card-status 大（照流程表）；card-promises 的「沒做」用紅色；亮色主題對比沒用工具量
- design-review: 12 items, 12 fixed
upstream: none — upstream.js sources 印 none
against the map: .fankeel/map.md 沒有頁和這份衝突；改動的現行頁 docs/90-agent/reference/task-card.md、reference/todo.md、docs/02-architecture/users.md 由 R6、R14 同步
read at design: station-ui/src/components/Work.tsx
read at design: station-ui/src/components/Session.tsx
read at design: docs/90-agent/todo/pane-38.md

```json gate
{
  "plain": {
    "done": "我照你兩輪的決定和判官的判決，寫好 22 項交棒承諾，畫了任務卡新版和新舊並排頁。",
    "result": "設計審查挑出 12 處寫不清楚的地方，都改好了；任務卡新版的畫面審查回 ship。",
    "decide": "你要決定這 22 項和任務卡新版是不是你要的，同意就進 plan 拆成任務，之後可以交棒讓我做完。",
    "risk": "付費 eval 約 4.35 美元還沒跑；只附 sha 的舊條目全庫粗算約 680 條，重驗會花不少時間；草圖的點擊沒有實際按過。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "short": "22 項與新卡",
      "question": "Design -> Plan | fankeel : 盤點後交棒，接受這 22 項和任務卡新版嗎？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "接受設計檔 R1–R22 與任務卡 A 版（mockup.html，判決 2026-11-29-task-card-redesign.md）；plan 拆成任務，之後可交棒做完。"
        },
        {
          "label": "Stay in Design",
          "description": "某一項或任務卡某一塊要改：說哪一項，或在 mockup 頁用工具列點那一塊留言，我改完再問一次。"
        },
        {
          "label": "暫停",
          "description": "設計留在 design.md 與 spec 檔，next 設成「回來從 design 關卡接著問，22 項與任務卡 A 版待確認」。"
        }
      ]
    }
  ],
  "next": "回來從 design 關卡接著問，22 項與任務卡 A 版待確認"
}
```
