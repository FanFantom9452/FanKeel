---
judged: 2026-11-11T14:31:23.594Z
model: fable 5.2
agent: fankeel-judge
task: "離開後工作流強化：攔截盤點與預答規則（away-9、gate-29）"
session: d3c73efb-00cc-47de-a80c-7fb2898fa905
stage: design
human: no
---

# 判官 brief：可追溯的任務歷程與收工的「完結任務卡」

## Question

# 判官 brief：可追溯的任務歷程與收工的「完結任務卡」

record: docs/90-agent/judgements/2026-11-11-intercept-ledger-flow.md（同一個 task 的第一份判決，本題是 design 站使用者追加的需求）
task: task-20261111T131810（離開後工作流強化：攔截盤點與預答規則）
spec 草稿: docs/90-agent/plans/2026-11-11-plan-handover-design.md（日誌 → 誤判 → plan 關卡交棒；使用者在 design 關卡選了 Stay in Design）

## Question

使用者在 design 關卡的原話（照錄）：

> 所有過程這些盡可能都留存下來 另外 每個 GATE 前面不是 都會寫個 MD 或是 STATION GATE 畫面會寫嗎 這些 可不可以事後都可以重新打開來看? 我希望可以還原整個流程 然後收工的時候 產生週報 簡單版本的任務卡 的感覺 就是這次任務 使用者要修甚麼 然後 AI 決定怎麼做 拆分多少任務 花費多少 完成甚麼 動到那些檔案 檔案 TREE 怎麼樣 類似 PR 的感覺 但不完全是這樣 類似 我離開 回來後還有地方可以 REVIEW 這樣 你看右邊 PANE 不是固定打開嗎 我就可以打開 THIS SESSION ON STATION 我就有個 PAGE 可以看到 完結任務卡之類的? 問判官怎麼樣設計這個好了 我要完整 可追朔 之後任務的AGENT 也可以回來看這個這樣 但是離開的工作流 一樣是 HOOK 那編都要記錄 不然每次誤攔截都沒有紀錄 你也不知道怎麼修正,加 station 攔截摘要

要判的：

1. **完結任務卡與歷程留存怎麼設計**：留存什麼（每站的 gate 報告與 json gate、使用者的答案與時間、判決、攔截日誌、花費、commit、動到的檔案與 tree）、留在哪（目前 `.fankeel/build/` 與 `.fankeel/bundles/` 都被 `.fankeel/.gitignore` 忽略，只在本機；月紀錄 `docs/90-agent/records/2026-11.md` 有提交但只有摘要）、何時產生（land 收工時？每站換站時增量？）、在哪看（station 的 This session 頁、右側 Pane 的連結、手機）、後續 agent 怎麼找到並讀（路徑慣例、`why.js`、`context.js`）。
2. **範圍**：這張卡與歷程是併進本 task（spec 加第四步），還是本 task 只加「station 攔截摘要」，卡片另開一個 task 走自己的 survey/design？判斷依據要寫明（共用的檔案、相依、一次 land 的大小）。
3. 使用者也要求加 station 攔截摘要（spec 原本標為不做）——這一點已定要做，判官只需說它與卡片的關係（例如卡片裡列本 task 的攔截）。

這是開放題：先把名詞換成動詞（留存→誰在何時寫、誰在何時讀），再從別的領域借一兩個做法當候選（說明借的是哪個做法，例如航空的 flight data recorder／事故調查報告、醫療的出院摘要、CI 的 build artifact 與 PR description），最後收斂成一個 `pick:`。

## Options

- **A. 併進本 task，land 時產卡**：spec 加第四步：land 收工時把每站 gate 報告、答案、判決連結、攔截、花費、commit、檔案 tree 寫成一份提交進 repo 的任務卡（md＋自足 html），station This session 頁顯示，後續 agent 從固定路徑讀。
- **B. 本 task 只加攔截摘要，卡片另開 task**：本 task 照 spec＋station 攔截摘要；完結任務卡與歷程留存另開一個 task（提出 TODO 條目與其完成條件）。
- **C. 換站時增量寫歷程，land 只負責合成**：每次換站（`task.js stage`）把該站 gate 報告與答案複製進一個提交路徑；land 時合成卡片。可併進本 task 或另開，判官定。
- 判官可提出別的組合。

## Background

- 每站 gate 報告寫在 `.fankeel/build/task-<started>/<stage>.md`，結尾是 `json gate` 區塊；使用者答案寫在 `<stage>-answer.md`；station 的 gate 頁讀它（docs/03-decisions/2026-10-18-plan-gate-page.md、2026-11-08-gate-board.md）。這些都在被忽略的 `.fankeel/build/` 底下。
- land 收工時有「匯出並回顧」：bundle 寫進 `.fankeel/bundles/*.jsonl.gz`（被忽略），retro agent 讀它。
- station 已有「任務卡」與「完成卡片」相關程式：`assets/station/dash.js`、`assets/station/projects-page.js`；決定頁 2026-10-21-station-remote.md、2026-10-30-weekly-facets.md。
- 週報：`skills/fankeel-weekly`，收集 fankeel 紀錄、session 紀錄與 git 歷史，產自足 HTML 存在 config dir。
- 判決 record 已會寫自足 HTML（`lib/judgepage.js`），station 有 `/station/page/<session>/<path>` 路由可開 repo 內檔案。
- 花費：registry 有 `burn`（每站 token）與 `waited`；`scripts/sessions.js`、quota 相關（docs/90-agent/reference/sources.md:94 `QUOTA-SHARE-MEASUREMENT-261107`）。
- 第一份判決指出：fankeel 專案有 120 個 session 的 transcript 已被 host 刪除，所以只靠 transcript 還原歷程不可靠——這也是使用者要「全部留存」的理由。
- 使用者的長期方向：fankeel 長成一整套工具，判斷傾向「交給外部工具」時要提出來。

## Paths to read

- assets/station/dash.js、assets/station/projects-page.js、assets/station/station.js（This session 頁與 page 路由）、lib/station.js
- scripts/task.js（cmdStage、land）、skills/fankeel-land/SKILL.md、scripts/record.js、scripts/conversation.js、lib/registry.js（burn、waited、gateClose）
- lib/judgepage.js、skills/fankeel-weekly/SKILL.md
- .fankeel/.gitignore、.fankeel/docs.json、docs/90-agent/records/2026-11.md（最後兩三筆的格式）
- docs/03-decisions/2026-10-18-plan-gate-page.md、2026-10-30-weekly-facets.md、2026-11-08-gate-board.md
- docs/90-agent/plans/2026-11-11-plan-handover-design.md（spec 草稿）
- 一個已完成 task 的 build 目錄當樣本：.fankeel/build/task-20261111T101035/

## What counts as an answer

- 一個 pick，說明哪個事實決定了它（例如被忽略的目錄、已有的卡片程式、檔案重疊）。
- 卡片的欄位清單（每欄的資料來源：哪個檔案或函式），與它在 station 上的入口。
- 留存的路徑與提交與否、大小上限的考量（gate 報告全文 vs 摘要）、後續 agent 的讀法。
- 若選另開 task：給出要新增的 TODO 條目標題、描述與「完成條件：」；並說本 task 的 spec 要加哪幾行（station 攔截摘要）。
- 若選併進：列要改的檔案與每項可失敗的測試敘述。

## Answer shape

七個欄位（`ask human:` 最後），再 `## 白話`（≤600 字，繁體中文），再 `## Summary`（任意長度）。

inflight: unlimited

## Answer

pick: B 的範圍、C 的做法 — 本 task 只加 station 攔截摘要（日誌每行多記一欄 task）；完結任務卡另開一個 task：沿用已有的換站提交，補上關卡回答檔與 land 報告，land 時合成一份提交進專案的 card.md。
why: 換站提交已經存在：`task.js stage` 把上一站報告遮罩後單獨提交到 `docs/90-agent/records/task-<started>/`（scripts/task.js:1043；69 個 task、363 檔在版控），C 的前半不必新做。
  任務卡也已存在（lib/taskcard.js:49），但它是即時算的本機快取、只給紀錄 14 天內的任務，沒有逐站連結、每站花費、commit、檔案樹、攔截；擴充它要自己的 survey。
  spec 已動約 27 個檔、三步依序驗收，全在 hook 這條線；卡片要動的 station、record、land 檔一個都不在 spec 裡，重疊只有 scripts/task.js 與 lib/registry.js。
  卡片的攔截欄要讀本 task 第一步才會有的日誌；排在本 task 之後，第一張卡正好拿本 task 當驗收樣本。
  一位讀者回報「換站不寫檔、不封存」，與 scripts/task.js:1043 不符，以該行與 git ls-files 為準。
would flip if: 使用者要這次收工就拿到卡片 → 改成本 task 加第四步，但只做「land 時合成 card.md 並提交」，station 上的入口仍另開。
  若 plan 站估出本 task 的三步其實很小（例如 8 個 task 以內、一組做完）→ 併進來的成本下降，可改 A。
unread: brief 具名的路徑都派了讀者，沒有漏。brief 沒具名、與題目相關而沒讀本體的：右側 Pane 印 session 連結的程式、lib/session-cost.js、lib/prices.js、lib/gatereport.js、hooks/leave.js（只看到 grep 的一行）、lib/timing.js。
delegated: assets/station/dash.js、assets/station/projects-page.js（sonnet）；assets/station/station.js、lib/station.js、scripts/station.js、lib/gatepage.js、assets/station/session-page.js（sonnet）；scripts/task.js、lib/registry.js、hooks/resume.js、lib/handoff.js（sonnet）；skills/fankeel-land/SKILL.md、scripts/record.js、scripts/conversation.js、docs/90-agent/records/2026-11.md、.fankeel/bundles（sonnet）；.fankeel/.gitignore、.fankeel/docs.json、.fankeel/build/task-20261111T101035/（sonnet）；docs/03-decisions/ 的 2026-10-18-plan-gate-page.md、2026-10-30-weekly-facets.md、2026-11-08-gate-board.md、2026-10-21-station-remote.md 與同資料夾的關鍵字搜尋（sonnet）；docs/90-agent/plans/2026-11-11-plan-handover-design.md、docs/90-agent/judgements/2026-11-11-intercept-ledger-flow.md、.fankeel/build/task-20261111T131810/design.md 與 survey.md（sonnet）；lib/judgepage.js、skills/fankeel-weekly/SKILL.md、scripts/why.js、scripts/context.js（sonnet）；docs/90-agent/todo/、docs/90-agent/reference/sources.md、scripts/sessions.js、docs/90-agent/reference/plain-language.md、scripts/todo.js（sonnet）
checklist: 1 dash.js 的任務卡 — answered；2 projects-page.js 的完成卡 — answered（沒有，只有計數）；3 This session 頁怎麼組 — answered（在 session-page.js，不在 station.js）；4 page 路由放行什麼 — answered（在 lib/gatepage.js，不在 lib/station.js）；5 換站與收工寫什麼、build 目錄留不留 — answered（讀者答錯一半，已用 scripts/task.js:1043 更正）；6 burn、waited、gateClose 留什麼 — answered；7 land 的步驟順序 — answered；8 月紀錄欄位與格式 — answered；9 bundle 內容與對 transcript 的依賴 — answered；10 忽略規則與 docs.json — answered；11 樣本 build 目錄的檔案與大小 — answered（整個 build/ 的總大小沒量到，du 逾時）；12 四份決定頁的限制 — answered；13 spec 的步驟、檔案、日誌格式、攔截摘要被排除的那行 — answered；14 judgepage 能否重用 — answered；15 weekly 收什麼 — answered；16 why.js 與 context.js 的讀法 — answered；17 TODO 格式與既有條目 — answered；18 transcript 被刪後還有沒有花費 — answered（部分：靠 registry 的 spend，沒實測）；19 白話規則 — answered；cold read: 未派（ask human 為 nothing，沒有題目可重述）
ask human: nothing

## 白話

這次任務只多做一塊「攔截摘要」，完結任務卡另開一個任務做。
這像住院：護理紀錄每天都有人寫，出院那天醫師再寫一頁摘要；現在紀錄已經在寫，缺的是那一頁。
fankeel 每次換站都已經把那一站的報告提交進專案，69 個任務都有。
還沒留下來的是你在每道關卡的回答、收工那一站的報告，以及把全部串起來的那張卡。
這張卡要改 station 的頁面與收工流程，和這次要改的攔截規則幾乎不碰同一批檔案。
卡片上的「攔截」欄又要靠這次才會有的攔截日誌，所以這次先收工，下一個任務的第一張卡就拿這次當樣本。

## Summary

### 1. 先把名詞換成動詞：誰在什麼時候寫、誰在什麼時候讀

| 要留的東西 | 現在誰寫、何時寫 | 進版控了嗎 | 缺口 |
|---|---|---|---|
| 每站的 gate 報告 | 該站自己寫到 `.fankeel/build/task-<started>/<stage>.md`；換站時 `task.js stage` 呼叫 `fileStageReport` 遮罩後複製到 `docs/90-agent/records/task-<started>/` 並單獨提交（scripts/task.js:1043、scripts/record.js:671-694） | 有。69 個 task 目錄、363 個檔（我跑 `git ls-files` 的數字；讀者回報 71／365，差兩個目錄，沒追原因） | land.md 沒有「離開這一站」的動作，所以從來沒被提交；樣本 task 的 records 只有 survey、plan、build、verify 四份 |
| 使用者在關卡的回答 | hooks/resume.js:156 寫 `<stage>-answer.md`，內容是問題與 `answers` 的 JSON，沒有時間 | 沒有，留在被忽略的 build/ | 回答只在本機。registry 的 `gates` 要等 session 結束才由 hooks/leave.js:127 寫入（只看到 grep 的一行，本體沒讀），land 當下拿不到 |
| 判決 | `judge.js record` 寫 md 與自足 html 到 docs/90-agent/judgements/ | 有，md 與 html 都提交 | 任務卡上的判決只印檔名，沒有連結（assets/station/dash.js:181） |
| 攔截 | 現在沒有人寫。本 task 第一步要讓每個 hook 出口 append 一行到 `.fankeel/build/intercepts/<UTC 日期>.jsonl`（spec :18-20） | 不會進版控（build/ 被忽略） | 一行沒有 task 欄，只有 session；station 上看不到（spec :22 原本寫不做） |
| 花費與時間 | registry 每站有 `burn`（token 起訖）、`clock`、`waited`（lib/registry.js:646-662）；`spend` 要等 session 結束才寫（lib/registry.js:664-676）；land 時 `record.js write` 從 transcript 算一行花費，transcript 不在就印「對話紀錄找不到，金額沒算」 | 月紀錄那一行有 | 每站的金額在 land 當下還沒有，只有每站 token 與耗時 |
| commit、動到的檔案 | git。一般 commit 與合併都帶 `Fankeel-Task: task-<started>` trailer（lib/taskcard.js:18-23） | 有 | 沒有任何程式把它整理成清單或檔案樹；現有的卡只留 `diff --stat` 的最後一行（lib/taskcard.js:25） |

讀的那一邊：

- 使用者回來時：station 的 This session 頁在完成紀錄下面已經畫一張小卡（assets/station/dash.js:170-192）。分頁只有「經過、派工、對話」，關卡連結只在這一站正在等回答時才出現（assets/station/session-page.js:218-227）。gate 頁只讀目前這一站的報告，過去的站打不開（讀者引 lib/gatereport.js:325-327，我沒開）。
- page 路由 `/station/page/<session>/<path>`：只放行 html、css、圖片與字型，沒有 .md；`.fankeel/build/` 底下任何一種都放行；build 以外只放行 css 與「judgements 目錄下的 html」（lib/gatepage.js:14-18、38-43）。所以 records 底下的報告現在從 station 開不了。
- 之後的 agent：`why.js <詞>` 會搜 records，命中帶 trailer 的 commit 時列尾印 `→ docs/90-agent/records/task-<id>/`（docs/03-decisions/2026-11-10-why-and-followup.md:16）；`record.js show <task 或 session id>` 印現有的卡（scripts/record.js:696-704）。

brief 有兩處與程式不符：page 路由在 scripts/station.js 與 lib/gatepage.js，不在 lib/station.js；This session 頁在 assets/station/session-page.js。brief 說「只有月紀錄有提交」也不對，逐站報告早就提交了。

### 2. 從別的領域借的三個做法

- 飛航記錄器與事故調查報告：記錄器在事情發生當下連續寫，不做判斷，寫壞了也不影響飛行；報告是事後從記錄合成的，不另存一份事實。對應到這裡：攔截日誌與換站提交是記錄器（spec :20 已寫「日誌永不改變決定」）；任務卡是報告，只引用記錄，不自己再存一份。
- 出院摘要：病歷很厚，出院時醫師寫一頁給下一位醫師，固定欄位，每一欄指回病歷的哪一頁。對應：卡片一頁、固定欄位、每欄連回原始頁；下一個 agent 先讀卡，要細節再點進去。
- PR 描述與 CI 的 build artifact：PR 描述留在歷史裡，artifact 有保存期限且不進 repo。對應：卡片與逐站報告進專案（一個 task 約 30 KB）；transcript 的包留本機（現有 16 包共約 98 MB，最大 16.6 MB，照 docs/03-decisions/2026-10-20-retro-bundle.md:16 的 2 MB 規則）。

三個做法都指向同一個形狀：記錄在發生當下寫，摘要在結束時合成。選項 C 就是這個形狀，而它的前半已經在跑。這裡沒有把事情交給外部工具：等同 PR 描述的東西做在 fankeel 自己裡面，符合「fankeel 長成一整套」的方向。

### 3. 範圍為什麼是另開 task

- 大小：spec 三步已列約 27 個檔（13 個程式檔、1 個 skill、6 個測試、5 份文件，另有數量沒數的 `task.js stage` fixture，spec :60），而且「後一件用前一件的產物驗收」（spec :14）。
- 檔案重疊：spec 沒有碰任何 station 檔、scripts/record.js、skills/fankeel-land、lib/taskcard.js。卡片要動的正是這些。兩邊都會動的只有 scripts/task.js（spec 在 cmdStage 加換站順序檢查；卡片在同一個函式的 :1043 多提交回答檔，並在 cmdLand 加提交）與 lib/registry.js。
- 相依方向：卡片的攔截欄讀 lib/intercepts.js（本 task 第一步新增）。反過來本 task 不需要卡片。
- 已有的東西比 brief 以為的多：換站提交、任務卡、`record.js show`、cards 快取。卡片 task 要先盤清楚哪些既有決定要翻，例如卡只給 14 天（lib/taskcard.js:96-101）、cards/ 被忽略（.fankeel/.gitignore:13）。
- 使用者這次最急的是「每次誤攔截都沒有紀錄」。這一項本 task 加上攔截摘要就滿足，不必等卡片。
- 沒找到「一次 land 多大要拆」的成文規則（讀者 grep 了 design、plan、land 三個 skill，沒有命中），所以這是依上面四點的判斷，不是照規則。

### 4. 本 task 的 spec 要加的行（station 攔截摘要）

改第 1 節：

- :18 的欄位加 `task`，值是 `task-<started>`，沒有進行中的 task 時是空字串。之後的卡片才能只取一個 task 的攔截，不必回頭改日誌格式。
- :21 的彙總邏輯放進 lib/intercepts.js 的一支 `summary(root, {since, session, task})`，`sessions.js --intercepts` 加 `--session <id>` 與 `--task <id>` 篩選。station 與 CLI 用同一支。
- 刪掉 :22「不做：station 頁面上的攔截摘要」，換成：
  - lib/station.js 的 session model 加 `intercepts: {total, byRule: [{hook, rule, n, decisions}], recent: [最多 10 條]}`，只讀這個 session 從開始到最後更新那幾天的日誌檔，不掃整個資料夾。
  - 首頁的 `gateSummary`（lib/station.js:866）加一列當日攔截總數。
  - This session 頁的「經過」分頁加一塊 `data-block="intercepts"`：總數、依 hook 與 rule 的表、最近 10 條的指令摘要與結果；零筆印「沒有攔截」。
  - 沒有日誌檔或讀檔失敗時 model 給 `{total: 0}`，頁面照常。

成功條件加：

- tests/station-intercepts.test.js：日誌三行分屬兩個 session，被問的那個 session 的 `intercepts.total` 是 2，`byRule` 的次數相加等於 2。
- 同一檔：沒有日誌檔時 `total` 是 0、不丟例外，頁面 HTML 有 `data-block="intercepts"` 與「沒有攔截」。
- tests/intercepts.test.js 加一條：每行的 `task` 等於該 session 的 `task-<started>`；沒有 task 時是空字串。
- 產物檢查：station 上該 session 的總數等於 `sessions.js --intercepts --session <id>` 的總數。

新增的檔約 5 個：lib/station.js、assets/station/session-page.js、assets/station 的文字表與樣式、一個測試檔。這一塊動到頁面，design 站要補它的 mockup（我沒讀 design skill 確認這條規定）。

### 5. 攔截摘要與卡片的關係

兩者讀同一支 `summary()`。摘要是進行中 session 的即時畫面；卡片在 land 時把同一份彙總凍結寫進 card.md。要凍結的原因是原始日誌在被忽略的 build/ 底下，換一台機器就沒有了。卡片只放彙總與前 20 條摘要，原始行留本機。

### 6. 卡片的設計（給新 task 當起點）

留存路徑與提交：

- `docs/90-agent/records/task-<started>/` 繼續當一個 task 的資料夾。換站時在同一個 commit 多帶 `<stage>-answer.md`（同樣遮罩）。收工時補提交 land.md 與 context.md（最多 40 條，scripts/context.js 的上限）。
- 同一個資料夾新增 card.md，提交。它是唯一的事實來源，agent 讀它。
- html 不提交：判決頁的 html 是 md 的 1.7 到 2.6 倍（24 KB 對 53 KB、19 KB 對 33 KB），而卡片可以隨時從 md 重產。land 時用 `lib/judgepage.js` 的 `pageOf`（沒有問題區塊時就是「標題加整份 markdown」的通用頁，lib/judgepage.js:267-284）產一份 card.html 放在 `.fankeel/build/task-<started>/`，現有的 page 路由本來就放行這個位置，不用改白名單。換機器沒有 build 目錄時，station 從 card.md 現產。
- 合成的時機：合併的 sha 與 land 關卡的回答要到 `task.js land`（scripts/task.js:1722 起）才有，所以合成放在那之後，照 `fileStageReport` 的方式單獨提交。land skill 的步驟順序（紀錄在第 2 步、關卡在 :272、合併在第 6、7 步）要在新 task 的 design 站排定。
- 大小上限：卡片只放摘要與連結，不貼報告全文。檔案樹超過 60 列就把深層折成「某資料夾 N 個檔」。樣本 task 的 gate 檔合計 29,489 位元組，其中回答 6,137。
- 提交的卡只寫日期與時長，不寫幾點幾分：使用者先前不希望別人看到自己的工作時段（docs/03-decisions/2026-10-30-weekly-facets.md:23）。幾點幾分留在本機 station 的畫面。這一條請新 task 的 design 站向使用者確認。

欄位與來源：

| 欄 | 來源 |
|---|---|
| 任務標題、id、日期 | registry 的 `task`、`started`（lib/taskcard.js:57） |
| 使用者要修什麼 | 月紀錄那筆的「要求」（registry 的 `record.fields.ask`，scripts/record.js:224） |
| AI 決定怎麼做 | 紀錄的「為什麼這樣做」；design.md 的 gate 區塊 `plain.decide`；判決清單附連結（`judgementsOf`，lib/taskcard.js:29-39） |
| 拆成多少任務 | records 裡的 plan.md 的 task 數與組數（解析程式沒讀，待新 task 的 survey 確認） |
| 逐站一列 | registry 的 `route`、`moves`、`clock`、`waited`、`burn`（lib/registry.js:646-662）；每列連到該站報告與回答 |
| 每道關卡的問題與選了什麼 | `<stage>-answer.md` 的 `questions` 與 `answers` |
| 花費 | 紀錄的花費行（scripts/record.js:104-107）加每站 token；每站金額等 session 結束後 `spendOf` 才有（lib/registry.js:673） |
| 完成什麼、驗過什麼、還剩什麼 | 紀錄的三個欄位；suite 結果（lib/taskcard.js:64） |
| commit | `git log --grep "Fankeel-Task: task-<started>"`，與 `mergeOf` 同一把鑰匙（lib/taskcard.js:20-23） |
| 動到的檔案與樹 | 合併 commit 的 `git diff --name-status`；沒有合併時用同一個 grep 的 `--name-only`。現在沒有任何樹狀產生程式 |
| 攔截 | `summary()` 以 task 篩選；加上 `stoppedOf`（lib/taskcard.js:61） |
| 殘留 | `leftoverOf`（lib/taskcard.js:41-46） |

做法是擴充 `cardOf`，再加一支把卡轉成 markdown 的函式，station 與 CLI 仍讀同一份（lib/taskcard.js:2-4 的原則）。

station 上的入口：

- This session 頁：完成紀錄下面那張小卡擴成整張，逐站一列可點。分頁列加「任務卡」連結，進行中的 task 也顯示到目前為止的部分。
- 逐站重開：gate 頁接受一個站名，先讀本機 build 的報告與回答，沒有就讀 records 的副本。這樣 transcript 被刪掉、或換一台機器，都打得開。
- 手機：`/m` 的「完成」分頁（docs/03-decisions/2026-10-21-station-remote.md:19）每筆連到同一頁。
- 右側 Pane：印 session 連結的程式我沒讀，新 task 的 survey 要找出位置再加一條。

之後的 agent 怎麼讀：

- 固定路徑 `docs/90-agent/records/task-<started>/card.md`。
- `why.js <詞>` 已經會搜 records 並指到這個資料夾，不用改。
- `record.js show <id>` 多印卡片路徑。
- 月紀錄那筆加一行任務卡連結；週報讀月紀錄（讀者引 lib/weekly-collect.js:90），連結就跟著進週報。

### 7. 要新增的 TODO 條目

用 `todo.js new`，建議 `--label record`、`--state ready`。還不存在的檔名不要加反引號，否則 docs-check 會刪掉條目（scripts/todo.js:62-67，讀者引）。

- 標題：完結任務卡：每個任務留一份可重開的歷程
- 描述：收工時把每站報告、關卡回答、判決、攔截、花費、commit 與檔案樹合成一張提交進專案的任務卡，station 可逐站重開，之後的 agent 從固定路徑讀
- 內文：
  - 來源：本判決；使用者原話「我希望可以還原整個流程…收工的時候產生…簡單版本的任務卡…類似 PR 的感覺…我離開回來後還有地方可以 REVIEW…之後任務的 AGENT 也可以回來看」。
  - 前置：攔截日誌那個任務先收工（卡片的攔截欄讀它的日誌）。
  - 現況：換站時報告已提交到 records；回答檔、land 報告、context 沒提交；現有小卡是本機快取、只給 14 天、沒有逐站連結。
  - 要做：上面第 6 節的四塊（留存、合成、station 入口、讀法）。
  - 要問使用者：提交的卡要不要寫幾點幾分。
  - 完成條件：一個從 survey 走到 land 的任務收工後，docs/90-agent/records/task-<started>/ 底下有 card.md、每一站的報告與回答；卡片列出要求、決定、拆出的任務數、每站耗時與 token、commit、檔案樹、本任務的攔截彙總，每一欄各有一條測試；station 的 This session 頁能從卡片點開每一站當時的關卡畫面，transcript 被刪掉的任務也打得開；`record.js show` 印出卡片路徑。

### 8. 抽查結果

每位讀者抽一處，我自己開的行：

- assets/station/dash.js:170-192：小卡的七列與讀者說的一致。
- lib/gatepage.js:14-18、38-43：白名單與「build 以外只放行 judgements 的 html」一致。
- scripts/task.js:940-1043：讀者說 cmdStage「只有一次 registry.update、不寫檔、不封存」。:948-982 確實如此，但 :1038-1043 之後呼叫 `fileStageReport`，讀者沒讀到那裡。這一點讀者答錯，已更正。
- scripts/record.js:662-704：`fileStageReport` 遮罩、複製、`git commit -o` 單獨提交，與另一位讀者說的一致。
- `git ls-files`：樣本 task 在 records 有四份報告；本 task 已有 survey.md。
- docs/03-decisions/2026-11-02-ci-tiers.md:19：「換站時 `task.js stage` 把上一站的報告提交到 records」，一致。
- spec :10-61：三步、日誌欄位、:22 的「不做」，一致。
- lib/judgepage.js:265-298：`pageOf` 沒有問題區塊時是通用頁，一致。
- docs/90-agent/todo/station-74.md:1-24：已完成，欄位與完成條件一致。
- lib/registry.js:640-676：`burnOf`、`clockOf`（毫秒）、`waitedOf`、`spendOf` 一致。
- lib/station.js:866 有 `gateSummary`，:677 接 `taskcard.cardFor`。

### 9. 沒驗證的

- 每站金額在 transcript 被刪後是否真的算得出來：只讀到 `spendOf` 的註解，沒實測。
- land 當下 transcript 一定還在：推論（session 還活著），沒查。
- plan 的 task 數怎麼解析、Pane 的連結在哪：沒讀。
- 換站提交失敗的比例：`fileStageReport` 失敗只印一行不擋換站（scripts/record.js:668-669），records 裡缺站的情況沒統計。
- 整個 `.fankeel/build/` 的大小：讀者的 du 逾時兩次，沒有數字；384 個 task 目錄。
- 卡片 html 的實際大小：沒有樣本，上面的倍數取自判決頁。

### 10. 已寫進 context.md 的四條（12 到 15）

- 換站提交已存在、哪些檔沒提交 — scripts/task.js:1043
- 現有任務卡的欄位、快取位置與 14 天 — lib/taskcard.js:49
- page 路由的白名單 — lib/gatepage.js:42
- 本判決的結論 — docs/90-agent/plans/2026-11-11-plan-handover-design.md:22

相關檔案（絕對路徑）：
F:\ymlab\fankeel\scripts\task.js
F:\ymlab\fankeel\scripts\record.js
F:\ymlab\fankeel\lib\taskcard.js
F:\ymlab\fankeel\lib\gatepage.js
F:\ymlab\fankeel\lib\judgepage.js
F:\ymlab\fankeel\lib\registry.js
F:\ymlab\fankeel\lib\station.js
F:\ymlab\fankeel\assets\station\dash.js
F:\ymlab\fankeel\assets\station\session-page.js
F:\ymlab\fankeel\skills\fankeel-land\SKILL.md
F:\ymlab\fankeel\docs\90-agent\plans\2026-11-11-plan-handover-design.md
F:\ymlab\fankeel\docs\90-agent\records\task-20261111T101035\
F:\ymlab\fankeel\.fankeel\build\task-20261111T131810\context.md
