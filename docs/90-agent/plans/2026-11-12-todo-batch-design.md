---
status: design-intent
task: task-20261111T232250
mockup: .fankeel/build/2026-11-12-todo-batch/mockup.html
---

# TODO 大批次：設計

本任務收 35 條 TODO。survey（docs/90-agent/records/task-20261111T232250/survey.md）判 9 條現在能做、7 條要使用者定、19 條觸發未到。design 站使用者的決定已併入下面各節；觸發未到的 19 條中，偶發紅九條與 agent-2、pane-18、entry-1、survey-1、survey-2、render-2、quota-4、away-5、away-6、explain-2 本任務不動，維持 Watch。

## 1. 交棒與排隊

- 「排隊上限與備註被擠掉」：`later:` 備註移出五筆 `notes`，改存 registry entry 的專屬欄 `later`（陣列，每筆 ≤120 字），不佔 notes 上限；交棒後的排隊清單不再在 `STOPPED_LIST_MAX`（lib/registry.js:912）截斷，收工清單列全部。
- 測試：排隊 21 筆與 verify 後再加 5 筆備註兩種情況，收工清單各列全部且 `later` 完整。
- 「drive 答交棒不交棒」：scripts/drive.js:199-206 在 station 答案是交棒標籤時呼叫 `registry.handover` 並寫預答，與互動路徑同一函式。
- 測試：tests/drive.test.js 加一例，答交棒後 registry 有 `handoverAt` 與 `preanswer`。

## 2. 守門分類

- 「唯讀 git 查詢不當成 merge」：563a0809c 已修；補一條測試，把報告原指令串（`git merge-base --is-ancestor …; git cherry -v main <branch>; git worktree list; git status --short`）餵給 preanswerHit 得 null，`git merge br` 仍得 merge。之後關掉該條。
- 「自己的暫存與 worktree 不等人」：implementer brief 規定暫存一律寫 brief 的 scratch 目錄；守門把 Windows 絕對路徑 `%TEMP%` 下、名稱帶本任務 scratch 前綴的 `rm` 視同 scratch。
- 測試：預答狀態下 scratch 內 `rm`（含 Windows 絕對路徑形式）與 agent worktree 內 `git reset --hard` 放行；主樹 `git reset --hard` 與 `git branch -D` 仍等人。

## 3. plan 的相依與分組

- 「Interfaces 字面值不造假相依」：lib/plantasks.js 比對 Consumes/Produces 時只取識別字或路徑形狀的反引號內容，略過 `''`、`null`、`true`、`false`、單字 shell 指令名。
- 測試：報告裡的兩段 Interfaces 文字建兩個 task，`conflict()` 回 null；共用 `gateErrors` 仍回 interface。
- 「plan 分組依大小切」，三條規則一起成立：
  - 全局觀點：plan index 先由主 session 寫一節「共用介面」，列每個跨組名字與產出它的組；planner 只照 index 寫，不自創跨組名字。
  - 不衝突：每組在 index 宣告它擁有的檔案，兩組擁有的檔案不得重疊；相依照 `depends on` 欄排。
  - 效率：一組最多 3 個任務，且預估行數最多 800；超過就依 spec 的編號段落再切，組數不設上限。
- 測試：`ledger.js lint` 對超過 3 任務的組、對兩組擁有同一檔、對 index 未列的跨組名字各報錯；用 task-20261111T131810 的 spec 重拆，A 組被切成至少三組。

## 4. 完結任務卡與可重開歷程

- 留存：換站時（scripts/task.js:1043）除報告外，一併提交該站的關卡回答檔；收工時補提交 land.md 與 context.md，都進 docs/90-agent/records/task-<started>/。
- 合成：`task.js land` 之後寫 card.md 並提交。卡片列要求、決定、拆出的任務數、每站一列（站名、日期、耗時、花費、報告連結）、攔截次數（lib/intercepts.js）、commit 清單、檔案樹。
- 時間只寫日期與每站耗時，不寫幾點幾分（使用者 2026-11-12 design 決定，延續 docs/03-decisions/2026-10-30-weekly-facets.md:23）。
- station 入口：session 頁（assets/station/session-page.js:235）加「任務卡」分頁，逐站可重開該站報告與回答；lib/gatepage.js 放行 records 底下該任務的 md。之後的 agent 從固定路徑 docs/90-agent/records/task-<started>/card.md 讀。
- 測試：一個從 survey 走到 land 的測試任務收工後，records 目錄有 card.md、每站報告與回答；card.md 不含 `HH:MM` 形狀的時刻；卡上的每站耗時加總等於卡頭的總耗時。

## 5. schema 紅線、diff 與 ERD

- 設定：`.fankeel/profile` 新鍵 `schema.snapshot: <path>`；未設則整個功能靜默。
- lib/schema-redline.js：讀 `git show <base>:<path>` 與工作樹檔，解析 JSON Lines 快照（一行一欄），算出新增、刪除、修改的表與欄；快照比最新 migration 舊時標「落後」。全程不開資料庫連線。
- verify gate：lib/gatereport.js 在 verify 時加 `parts.redline`；assets/station/gate-tab.js 的 gateVerify 在 claims 與 kv 之間加一段紅線表。
- ERD：board 加 `table` 形狀（標題列加欄位列）與接到欄位的邊；同一份 git 快照生成 ERD，一次一個 schema，附切換器，被改的表高亮。大 schema（80 表）要在 A* `maxExpand` 內排得出來，排不出時退成無連線的表格格線並標示。
- 測試：一個 fixture 快照改一欄、加一表，gate 報告列出兩項；快照落後 fixture 標「落後」；80 表 fixture 在時間上限內產出 SVG；整段測試程序沒有任何 socket 連線到資料庫埠。

## 6. 流程圖由腳本生成並防漂移

- lib/flows.js 從程式資料生成四張 mermaid：各 class 的 stage 路線（lib/stages.js 的 `FULL_ROUTE`、`CLASSES`）、hook 觸發順序（.claude-plugin/plugin.json，陣列序即觸發序）、每站派的 agent（agents/*.md 與 stage 規則）、gate 檢查流程（lib/stagegate.js 的 `gateErrors`）。
- scripts/flows.js gen 把生成結果寫進文件頁的 `<!-- flow:<name> -->` 與 `<!-- /flow -->` 之間，嵌在 docs/02-architecture/pipeline.md 等現有頁原位。
- 現有 19 個手畫 mermaid：能由上面四張取代的換掉，概念圖加 `<!-- flow:hand -->` 標記保留。
- 防漂移：scripts/docs-audit.js 在 diagramsIn（:376）旁加一項：重生成後與標記區比對，不一致即 defect。
- station 鑽入：沿用 vendored pele 與 assets/station/diagram.js，點路線圖的一站展開該站 hook 與 agent 子圖，附麵包屑；不新增依賴。
- 測試：改 `CLASSES` 的一個 route 後 docs-audit 報 defect，`flows.js gen` 後轉綠；四張圖各有一條快照測試。

## 7. 兩項付費實驗

- 「Ponytail 5.3.2 比較與借鏡」候選 4：scripts/bench.js 新增「有規則 / 無規則」一組 arm（無規則 = 不載入 fankeel plugin），沿用 bench/ 現有題目（add-feature、fix-bug、review-planted），每臂交替跑；量 LOC、tokens、花費、wall time、隱藏檢查通過率。只參考 Ponytail 設計，不執行其 Python。
- 「brain 該用 opus 還是 sonnet」：同一份計畫同一組 task、同一 base sha，兩臂只差 `agent.fankeel-brain.model`，每臂至少三次交替；量主控來回次數、brain 連子 agent 花費、wall time、reviewer 缺陷與 fixer 次數、verify 退回列。
- 兩項各用 `--cap 15` 設花費上限，合計 $30（使用者 2026-11-12 design 決定）；到上限即停，報告寫明停在第幾輪。
- 產出：各一份報告進 docs/90-agent/reports/，附原始 runs.jsonl 與 HEAD；model-3 據此在 docs/90-agent/reference/model-choice.md 寫下結論。

## 8. 再現與真瀏覽器驗證

- 「allow 規則下 no verdict 再現」：在 claude 2.1.322 上照條目重跑再現條件；不再現則附輸出結案，再現則開一條 Ready 修正。
- 「station 圖需要真瀏覽器驗證」：verify 站開起 station 後列網址，使用者在真 gate 頁標記一個 node 並送出，session 確認收到該標記。

## 9. TODO 收尾

- 「design class 其餘是架構任務」依使用者決定結案。
- 「通知做回來，不走第三方」維持 Watch，條目補一行：ntfy 自架在 iOS 仍須 upstream 經 ntfy.sh，所以不算不靠第三方。
- 「station 導覽之後做回來」維持 Watch。
- 本任務做完的條目各以 `todo.js done` 關閉；第 7 節的報告寫完後 ponytail-1 照其完成條件拆或關。
