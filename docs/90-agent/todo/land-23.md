---
label: land
title: 任務卡｜格式、架構圖、分層
description: 現在：card.md 固定組六節（要求、決定、各站、攔截、Commit、檔案），只在 task.js land 時寫，漏寫 8 張。缺什麼：沒有宣告的格式、沒有圖、沒有「這次到底改了什麼、怎麼證明對」，關卡問答與攔截計數佔大半篇幅。不補會怎樣：卡片讀起來像流水帳，事後還原不了決定與證據，也比不了任務之間。
state: done
link: lib/taskcard.js
group: 任務卡重設計
timing: after: board 存資料、Mermaid 顯示（task-20261125T045906）落地
done:
  at: 2026-11-28
  sha: 1c35b67a6
  disposition: done
  session: 35d7b50a-c1fe-43a6-89aa-d06dd6699b12
---

來源：使用者 2026-11-25 原話——「我現在希望這個任務卡可以像……board 和 mermaid 的 這個每個 gate 都會有一個流程架構圖那種東西 應該說我們這個任務卡 似乎是需要指定一個什麼格式 因為我不希望這個任務卡太少 token 它可能可以 define 一個東西 然後看說它可能不用每個都顯示……之前應該有一些分析是專門在做那個 人家去怎麼做 review code 那個東西它怎麼去驗證那個 2000 個 pull request 這件事情 你要不要也去參考看看」。判決 docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md 第一節（漏寫位置 scripts/task.js:1736-1760、scripts/land.js:296）與第六節①（設計重來次數上卡）。現在的卡由 lib/taskcard.js:294-311 組成，範例 docs/90-agent/records/task-20261124T130719/card.md。

要做（design 站先和使用者討論，先畫方向再問）：
1. 定一份卡片 schema（例如 docs/90-agent/reference/task-card.md 或 lib/taskcard.js 旁的欄位表）：每個欄位寫誰產生、何時、必填與否、預設顯示或摺疊。卡片寫得完整（不省 token），station 與 HTML 依 schema 決定首屏顯示哪幾節、其餘展開才看。
2. 卡片帶圖：直接引用 task 的 .board，用 docs/90-agent/plans/2026-11-25-board-mermaid-design.md 的 renderSvg 畫成「這次改了哪些塊」（＋～－），點塊看 files、why、change；不另做圖格式。
3. 借審查實務的「每個變更都要附證據、依風險分級」：讀 docs/90-agent/judgements/2026-10-29-anthropic-review-practice.md（pre-PR 機器檢查、依風險路由人審、one-way door）、docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md（單人每月 3,000 PR 的金字塔、任務交件聯鎖）、docs/90-agent/judgements/2026-11-02-pstack-video-summary.md（2,500 PR）——使用者說的「驗證 2000 個 PR」是哪一份要先跟使用者確認。卡片候選欄位：風險等級、驗證證據（哪些測試、突變殺率、render 判定、reviewer 退回次數）、設計重來次數、還沒驗的。
4. 修漏寫：`task.js down` 發現任務「在 land 站」、路線含 land 卻沒有 land 欄位時，現在只印 `land: not recorded`；寫卡呼叫端 `cmdLand` 的註解是「Said, never blocking」，`land.js:296` 在沒有 land 記錄時直接返回。改成 down 的 unlanded 分支也寫卡（標 land 未記錄），並放寬 land.js:296 的提早返回；仍是說一聲、不擋收工。
5. 舊卡不回補格式；38 張舊卡照舊能讀（lib/gatepage.js:233 的 reader 要相容）。

不做（判決已排除）：
- 不從這條加規則到 design 規則模組——判決說「先別加規則」，設計重來次數只上卡，不變成新規則。
- 判決表裡「看別人怎麼做 | **沒有** | 設計資料夾 grep 無命中」那一列（同類產品先例）是另一步，不併進任務卡這條；它在 situation.js 的檢查「只改既有畫面裡的區塊」時不要求，也不是本條要動的。
- design-lint 的失敗制不用動。
- 讀上游倉庫不整個 clone，用 curl 或 gh api 指定 sha 讀檔。

完成條件：schema 檔存在且有測試逐欄檢查；新 land 的卡有圖、有證據節、有設計重來次數，station 首屏只顯示 schema 標為預設的節；down 結束的任務也有卡；使用者在一張真卡上核可過格式。

2026-11-25 2026-11-25 使用者答：「驗證 2000 個 PR」指的是 docs/90-agent/judgements/2026-11-15-all-code-is-slop-pyramid.md（Lauren Tan 金字塔）；開工時機選「等 board 圖落地再開」，design 站先畫卡片樣子再問。

2026-11-26 2026-11-26 TODO 全表盤點 land：格式表（docs/90-agent/reference/task-card.md，有測試對 lib/taskcard.js）與 down／land clean 在沒有 land 紀錄時也寫卡（標 land: not recorded）已做完，commit 0d660d71e、6a29a5121、3b1027570。這條只剩四件：架構圖、依風險分級的證據段、design 重做幾次、使用者核可一張真的卡；完成條件改為這四件都做完，時機不變（等架構圖那個任務）。

## 完成紀錄

你在 design 選了改動地圖：任務卡帶 blocks，station v3 任務頁畫成可點的架構圖。 詳見 [任務紀錄](../records/2026-11.md#r-2026-11-27-35d7b50a)

- commit 5fedc2601
- commit 1c35b67a6
- commit 100395ab9
- commit 7b0ac06d1
