---
judged: 2026-11-09T21:32:48.126Z
model: fable
agent: fankeel-judge
task: "判斷：近期並行 session 互撞、變卡與自動通知缺口"
session: ff47dfbc-1d1b-4b32-9eea-4ad171b5b7c9
stage: survey
human: yes
---

# 1 — 近期並行 session 為什麼互撞、變卡，fankeel 該先補什麼（含自動通知）

## Question

# 1 — 近期並行 session 為什麼互撞、變卡，fankeel 該先補什麼（含自動通知）

html: yes

## Question

使用者近期同時開了十幾個 session，讓它們跑長時間的貼文／影片分析（`/fankeel-ask` 判官加大量 reader／researcher）。使用者的體感：過程中有互撞、每個 session 都跑得蠻卡，而且 fankeel 好像沒有自動通知的功能。

請回答：**這些卡頓與互撞的主因是什麼（要有證據），fankeel 應該先改哪一件事？通知要不要做、做成什麼樣？**

使用者原話：「有好幾個 session 是同時進行的，然後我讓他去做長時間的這種貼文分析任務，然後在過程中好像有一些互撞，然後導致每個 session 都跑起來都蠻卡的，然後我們的 skill 好像也沒有支援那種自動通知領域的功能。」

## Options（起點，可以推翻）

- A. 主因是資源或配額競爭（API 速率／用量限制、同時的 agent 數、`dispatch.inflight: unlimited`）→ 跨 session 的派工節流或排隊。
- B. 主因是 fankeel 自身開銷（每個 session 的 hook、監控站掃描 transcript、registry 讀寫）隨 session 數放大 → 降 hook／station 成本。
- C. 主因是共用 checkout 與共用檔案的衝突（同一個 main、`.fankeel/build/ask/` 編號、git 操作、judgement 表）→ 隔離或鎖。
- D. 主因在 fankeel 之外（Claude Desktop 本身、機器、Synology Drive 同步 F:\ 等）→ fankeel 只能偵測與提醒。
- E. 上述混合，但必須排出先後，指定第一件要做的事。

通知另外判斷：不做／只在監控站／本機 toast／手機推播（不經第三方，見下）。

## 背景（已查到，請驗證，不要直接相信）

證據的限制，先讀這段：

- 分析期間的多數 session 逐字稿已不存在。`C:\Users\user\.claude\projects\F--ymlab-fankeel\` 底下有 120 個 `<id>.desktop-released.json`（內容 `reason: "delete"`，例如 b59b82c1、24014473、080f4536、c472c2a7、fa5dc99d、45b83f76），對應的 `.jsonl` 已不在。先前的判決 `.fankeel/build/ask/1-deleted-desktop-session-answer.md` 談過這件事。
- 所以無法直接從逐字稿重建互撞。**推不出來的就寫推不出來，不要編。** 如果證據不足以分出主因，要明說，並指出要加什麼測量才分得出來。

還在的證據：

- `F:\ymlab\fankeel\.fankeel\sessions\*.json`：registry，每個 session 的 task、stage、時間、claims、notes。11-08～11-09 的「判斷：…」與「TODO 全表盤點」都在這裡，可以算出哪些時段重疊。
- `F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-0[89]-*.md`：frontmatter 有 judged 時間、session、model，內文有 delegated 欄（派了多少 reader）。
- `F:\ymlab\fankeel\.fankeel\build\ask\`：這批分析的 brief、answer、research、corpus 檔，以及檔案時間與編號（例如 70-research-5-fable-52-cache.md 的編號，看編號搶佔）。
- 仍在的逐字稿（同目錄）：74139e7c（1.7MB，11-10）、222acd71（11-08）、5d0f1b0f（4.6MB，11-07）、38b2fdf8、20dc4607、24cb0bb1 等；`F--ymlab-SBIR-ProjectWorkspace\` 的 f1eafdab、614f0280 是同期另一個專案的 session；`F--ymlab-fankeel--fankeel-build-task-20261108T191719\dbb1a3d7`。逐字稿內的 timestamp、API error、rate limit、compact、tool 耗時可以量。可用 `node F:/ymlab/fankeel-dist/scripts/conversation.js --session <id> --tools`，或直接讀 jsonl。
- `F:\ymlab\fankeel\.fankeel\bundles\`（11 個 gz）：用 `conversation.js --bundle` 讀。
- `F:/ymlab/fankeel-dist/scripts/limits-series.js`、`limits.js`、`spend.js`、`.fankeel/station/`：若有配額時序可對齊忙碌時段。
- 另外注意：`.fankeel/build/ask/measure-sessions.js`、判決 `2026-11-08-agent-fanout-worth.md`（同主題的前例）、`1-suite-parallel-brief.md`、`1-hook-volume-brief.md`。先看它們已經結論過什麼，不要重做。

可能的互撞點（請查實）：

- 記憶 `fankeel-shared-checkout-branches`：並行 session 共用一個 checkout，鄰居的 commit 會落到你的分支。git status 目前也有多個未追蹤的 judgement 檔沒人收。
- `docs/README.md` 的 `## Judgements` 表由 `judge.js record` 寫入，多 session 會同時改同一檔。
- `.fankeel/sessions/*.json` 與 guard（`hooks/guard.js`）的鄰居檢查成本。
- `task.js` profile `dispatch.inflight` 為 unlimited，註解寫它防的是「API 用量、主對話 context 與共用 checkout 的檔案衝突，不是 CPU」。
- 記憶 `child-session-marker-no-transcript`：`CLAUDE_CODE_CHILD_SESSION` 繼承時沒有逐字稿，本 session 的環境現在就有 `CLAUDE_CODE_CHILD_SESSION=1`。

通知現況（請查實）：

- `F:/ymlab/fankeel-dist/docs/01-guide/station.md:72` 寫「監控站目前不推播通知：2026-10-26 拔掉了第三方推播服務，之後會改成不經第三方服務的做法再做回來」。所以使用者說的沒錯，或至少部分沒錯。
- `assets/station/float.js`、`assets/station/i18n.js` 有 notification 字樣，請確認實際做什麼。`scripts/phone.js`、`station.remote`（Tailscale）是現有的手機通道。
- 記憶 `fankeel-whole-suite-direction`：fankeel 長期要長成完整套件，判斷若想說「交給外部工具」要特別說明理由。

## 要讀的路徑

上面列的全部，加上：`F:/ymlab/fankeel-dist/hooks/`（各 hook 每回合做什麼）、`F:/ymlab/fankeel-dist/scripts/station.js`（掃描頻率與範圍）、`F:/ymlab/fankeel-dist/lib/` 中相關模組。

## 作答方式（開放式題目）

先把名詞換成動詞：不要問「session 有多少」「通知是什麼」，改問「什麼在等什麼」「誰搶誰」「使用者在等的時候靠什麼知道該回來」。再從別的領域借一兩個做法當候選並註明出處，例如作業系統的 admission control／排程、機場塔台的 slot 分配、餐廳的取餐呼叫器。借的是做法，不是角色扮演。最後仍收斂成單一 `pick:`。

## 什麼算答案

- 重建出至少一個實際的重疊時段：幾個 session 同時跑、各派多少 agent，以及那段時間有沒有可測的變慢、錯誤或衝突。
- 把「卡」拆開：每個候選原因給 有證據／證據不足／已排除，附路徑:行號或量到的數字。
- 列出實際發生的互撞，有檔案或 commit 為證；沒發生的寫沒發生。
- 一個 `pick:`：fankeel 先做的第一件事，範圍小到能單獨落地。
- 通知的明確決定：做或不做、哪種形式、什麼事件觸發，以及不靠第三方服務要怎麼做。
- 這個判斷被什麼量測推翻。

## 回答形式

判官的七個欄位，`ask human:` 最後，接 `## 白話`（600 字內，繁體中文），接 `## Summary`（繁體中文，可以長，含時間軸或對照表；可用 ```chartroom fence 畫重疊時段）。

## Answer

pick: E — 卡的主因在現存證據裡指認不出來（API 限速、檔案互撞、分支互撞三者查無；fankeel 自身每回合開銷有確定會放大的機制但沒有任何耗時紀錄）；第一件事：gate 通知——把 registry gateAt 由空變有的事件接進監控站既有的瀏覽器 Notification 路徑（桌面站與手機 /m 同一條、走 Tailscale、不經第三方），第二件才是 hook 計時一行紀錄。
why: 重疊時段重建：11-09 07:16→07:53 本地時間同時活躍 session 從 2 升到 8（79968ebf、45b83f76、4df33301、080f4536、c472c2a7、fa5dc99d、b59b82c1、24014473），07:27–08:27 一小時內落檔 10 份判決、約 80 個 reader；但跨越該時段的唯一存活逐字稿（SBIR 614f0280）0 筆 API error／429／529，7d 配額 45%→47%、181 列無一 ≥95%、5h 全 null → A 的 API 面排除；唯一有紀錄的撞是 bae6cf91 11-08 撞到客戶端「同時 20 個 subagent」上限（sessions/bae6cf91…json:227）。
檔案與 git：docs/README.md 無衝突標記、無掉列，只有 7 列與 5 對 .md/.html 沒人 commit；reflog 10-16 後無 checkout 切換、11-10 01:53–02:21 以 35 次 cherry-pick 落地；ask 編號重複是 SKILL.md:52「within this task 從 1 數」的設計 → C 排除（judge.js:93-107 無鎖 read-modify-write 是潛在風險、未發作）。
fankeel 自身：inject.js:246 每個 prompt（含每次 subagent 回傳觸發）readActive 讀專案下全部 543 個 sessions/*.json，再在 5 秒 hook 內寫監控站頁（lib/station.js:519-525 每個變動 session 約 0.5 s、靠 detailBudgetMs 截斷），每個 reader 的每次 tool call 又 spawn Pre/Post budget.js；機制隨 session×agent 放大是確定的，耗時卻一筆都沒量 → B 證據不足。
分析期間 21 個 session 的逐字稿被 Desktop 刪（desktop-released reason=delete：11-08 6、11-09 9、11-10 6），機器與 Desktop 負載無從量 → D 證據不足；B 與 D 分不開，所以不能先改「加速」；而「等的時候靠什麼知道該回來」是確定的缺口：station.md:72 自 10-26 拔 ntfy 後 gate 不推播，事件（hooks/gate.js:231 gateAt）與通道（float.js:396-404 Notification、/m、Tailscale）都已存在只缺接線——餐廳取餐呼叫器：廚房快不快還沒查清，先讓人不用一桌桌巡。
would flip if: hook 計時上線後 inject.js 在 8 個 session 並跑時中位 ≥2 s 或常撞 5 s timeout → 第一件事改成 inject.js 只讀 active 條目、station write 移出 hook（B 先）；5h 配額補上後尖峰 ≥90%，或下次同規模並跑的逐字稿出現 429/529/overloaded → A，做跨 session 派工排隊（塔台 slot）。
unread: 11-06 以前的 8 個 bundle；subagents/ 子逐字稿（只計數未掃）；lib/station.js gather 與 lib/detail.js 全文；assets/station/mobile.js 內部（/m 是否已畫 gate 提示）；measure-sessions.js 未執行（DIR 寫死 C:/Users/Owner）；.fankeel/station/station-data.js（7.58 MB）；judgements 2026-10-16-pane-station-link 等 4 篇桌面 UI 判決；lib/quota.js 為何 five 全 null。
delegated: sonnet — F:\ymlab\fankeel\.fankeel\sessions\*.json（543 檔，node 解析）；sonnet — docs/90-agent/judgements/2026-11-0[89]-*.md ×20、.fankeel/build/ask/ 目錄列表、measure-sessions.js、F:/ymlab/fankeel-dist/skills/fankeel-ask/SKILL.md；sonnet — judgements 2026-11-08-agent-fanout-worth、2026-11-03-suite-parallel、2026-11-06-hook-volume、2026-10-12-deleted-desktop-session、2026-10-18-plan-parallelism、2026-11-01-shared-session-state、2026-11-06-controller-vs-brain、2026-10-26-station-desktop-rc-sessions、.fankeel/build/ask/1-suite-parallel-brief、1-hook-volume-brief、1-hook-volume-research-userpromptsubmit、1-deleted-desktop-session-answer；opus — C:\Users\user\.claude\projects\F--ymlab-fankeel\ 74139e7c、222acd71、5d0f1b0f、38b2fdf8、20dc4607、24cb0bb1 .jsonl（串流統計）與 *.desktop-released.json；sonnet — F--ymlab-SBIR-ProjectWorkspace\ f1eafdab、614f0280，F--ymlab-fankeel--fankeel-build-task-20261108T191719\dbb1a3d7，.fankeel/bundles/*.gz（11 個列出、3 個分析）；sonnet — scripts/limits-series.js、limits.js、spend.js、lib/quota.js、.fankeel/build/limits/*.jsonl、.fankeel/station/；sonnet — hooks/*.js、.claude-plugin/plugin.json、scripts/station.js、lib/registry.js、lib/live.js、lib/context.js、lib/station.js、assets/station/station.js、mobile.js（輪詢常數）、task.js profile show；sonnet — F:\ymlab\fankeel git log/reflog/branch/status/diff、docs/README.md Judgements 段、scripts/judge.js、lib/suitelock.js、lib/agentends.js、memory fankeel-shared-checkout-branches.md、child-session-marker-no-transcript.md；sonnet — docs/01-guide/station.md、assets/station/float.js、i18n.js、station.js、scripts/phone.js、lib/station.js gateSummary、lib/remote.js、hooks/gate.js、git log 10-20..10-30（ntfy 移除 commit）、memory fankeel-whole-suite-direction.md
checklist: 1 registry 重疊時段 — answered（峰值 8，11-09 07:53）；2 判決 judged 時間／session／delegated 數 — answered（20 份、約 145 reader）；3 ask 目錄編號與 mtime、measure-sessions.js — answered（編號無程式配、重複屬設計）；4 前例判決結論 — answered；5 存活逐字稿錯誤／停頓／agent 數 — answered，但覆蓋 11-09 尖峰的只有 SBIR 614f0280；6 其他專案逐字稿與 bundle — answered（3/11 bundle）；7 配額時序 — answered 一半（7d 有、5h 全 null）；8 hooks／station 每回合成本 — answered 機制、未 answered 耗時（沒有量測）；9 README 表／git／ask 編號／inflight／記憶 — answered；10 通知現況與通道 — answered
ask human:
  - q: 你在等 session 的時候，監控站頁或手機 /m 的分頁通常是開著的嗎？
    option: 開著（桌面或手機其一） (assumed)
      pro: 既有 Notification 路徑接上 gate 事件就能用，零新依賴、不經第三方。
      con: 分頁一關就收不到，瀏覽器提醒只在分頁隱藏時發。
    option: 不開，只盯 Desktop 視窗 → pick 改為 hooks/gate.js 經 PowerShell 發 Windows 原生 toast（仍不經第三方）
      pro: 不必開任何頁，gate 一開桌面右下角就跳。
      con: 只在這台電腦上有效，離開座位就沒用。
    option: 常不在電腦前，要手機收 → pick 改為 /m 加 PWA manifest 與 Notification，走 Tailscale，並明說 iOS 要加到主畫面
      pro: 離座也收得到，仍不經第三方。
      con: 手機瀏覽器要留在前景或已安裝成 PWA，否則收不到；真正的背景推播一定要第三方推送服務。
    reason: 分頁是否開著只出現在使用者自己的螢幕上，監控站不記錄存取、hook 也不知道有沒有人在看。
  - q: 你說的「卡」是哪一種？
    option: 打字、切分頁、捲動本身就慢（Desktop 介面卡） → pick 的第二步改為每分鐘一行機器負載取樣（CPU、記憶體、node 行程數）而非 hook 計時，並優先查 Desktop 與 Synology 同步
      pro: 直接對準 D，hook 計時對介面卡頓沒有解釋力。
      con: 若其實是 hook 拖慢，要晚一步才發現。
    option: 介面正常，但等 agent 回來、等下一步出現很久 (assumed)
      pro: hook 計時加 5h 配額讀數就能分出 B 與 A。
      con: 若根本是 Desktop 本身慢，計時只會顯示 hook 也慢，分不出因果。
    option: 兩者都有 → 兩種量測一起加
      pro: 一次補齊。
      con: 超過「一件事」的範圍。
    reason: 當時十幾個 session 的逐字稿已被 Desktop 刪掉，而介面延遲本來就不會寫進逐字稿，只有使用者看到。
  - q: 11-09 早上同時在跑的五個 land session（79968ebf、4df33301、080f4536、c472c2a7、24014473），有沒有跑完整測試套件（約 7 分鐘、63 個 worker）？
    option: 有，而且不只一個 → pick 加一條前置：lib/suite.js 在偵測到其他活躍 session 時把 worker 數減半，排在通知之前
      pro: 63 個 worker 佔滿 64 執行緒會讓所有 session 的 5 秒 hook 逾時，一條機制就解釋「每個都卡」。
      con: 只在 land 真的跑全套時成立，分析類任務多半只跑 version.js 與 todo-check.js。
    option: 沒有，或只跑 version.js 與 todo-check.js (assumed)
      pro: 符合「docs-only 不跑全套」的記憶，也符合這批是分析任務。
      con: 若記錯，最大的單一嫌疑就被放過。
    reason: suite 鎖檔在暫存目錄、用完即刪；逐字稿已刪；git 能看出有沒有改程式碼，看不出有沒有跑測試。

## 白話

先做「session 等你時會叫你」的提醒，不經任何第三方服務；至於「為什麼卡」，現有紀錄查不出主因，先補計時，再決定怎麼加速。
查過的證據：那段時間最多 8 個 session 同時跑、一小時派了約 80 個讀檔助手，但留下來的對話紀錄沒有任何一筆 API 錯誤或限速，週額度只用到一半；檔案和 git 也沒有真的撞壞過東西。麻煩在於當時那十幾個 session 的紀錄已被 Desktop 刪掉，fankeel 自己每回合的手續又從沒記過花幾秒，所以「是 fankeel 拖慢、還是電腦或 Desktop 本身慢」分不開。
就像餐廳出餐慢，原因還沒查清楚之前，先發取餐呼叫器，你不必一桌一桌巡。
做法：session 停下來等你回答的那一刻，監控站頁和手機頁用瀏覽器內建的提醒跳出來，走你自己的 Tailscale，不用任何推播服務；代價是分頁得開著。
第二步讓每個 hook 記下自己花了幾秒、當時幾個 session 在跑，下次再開十幾個時就分得出誰在拖。

## Summary

### 0. 證據的邊界（先講不能講的）

- `C:\Users\user\.claude\projects\F--ymlab-fankeel\` 有 120 個 `*.desktop-released.json`，`reason` 全是 `delete`；mtime 落在 11-08 的 6 個、11-09 的 9 個、11-10 的 6 個。brief 點名的 b59b82c1、24014473、080f4536、c472c2a7、fa5dc99d、45b83f76 全在 11-09 的 8 個並跑 session 之列，它們的 `.jsonl` 都不在了。
- 存活逐字稿對 11-08～11-10 的覆蓋：fankeel 專案只有 222acd71（11-08 05:51–06:19）與 74139e7c（11-10 04:48–05:16），合計約 56 分鐘，11-09 整天為零。跨越 11-09 07:xx 尖峰的只有別的專案的 SBIR 614f0280（11-08 02:34Z～11-09 15:19Z）。
- 所以「哪個 session 在哪一秒等了什麼」重建不出來；下面能講的是：誰同時在跑、派了多少、以及在同時段**沒有**出現什麼。

### 1. 重疊時段重建（本地時間 +08）

來源：`F:\ymlab\fankeel\.fankeel\sessions\*.json`（543 檔，11-08 起跑 8 個、11-09 起跑 12 個；`usage.subagents.agents` 是累計派出數，無同時峰值欄位；17 個有欄位的 session 兩天合計 515 個 subagent）。判決時間來自 `docs/90-agent/judgements/2026-11-0[89]-*.md` 第 2 行 `judged:`（UTC，下表已換本地）。

```chartroom
{"type":"board","title":"2026-11-09 06:27–08:30（本地）同時活躍的 session、派出的 reader、7d 配額"}
{"type":"row","cells":["時刻","同時活躍","新加入的 session（累計 agent 數）","這段落檔的判決（reader 數）","7d 配額"]}
{"type":"row","cells":["06:27","2","79968ebf land TODO 盤點（40）","—","41%"]}
{"type":"row","cells":["07:16–07:30","2→7","45b83f76 DB 視覺化（13）、4df33301 academic-humanizer（23）、080f4536 uxerflow（54）、c472c2a7 janm_ux（46）、fa5dc99d tester-army（19）、b59b82c1 ux_snacks（19）","07:27 academic-humanizer 6、07:29 db-design 9","45%"]}
{"type":"row","cells":["07:30–07:53","7","—","07:36 janm 6、07:38 tester-army 7、07:39 uxerflow-ux 10、07:41 ux-snacks-deep 10","45%"]}
{"type":"row","cells":["07:53","8（峰值）","24014473 ux_dose（無欄位）","—","47%"]}
{"type":"row","cells":["08:07–08:27","8","—","08:07 uxerflow-frontend 10、08:08 fewer-dev-tools 7、08:08 ux-snacks-design 6、08:27 ux-dose 9","47%"]}
{"type":"row","cells":["同時段其他紀錄","","ask 目錄該小時 15 個檔（全期最忙）；git 11-09 07:xx 約 14 commits；SBIR 614f0280 同時活躍：0 API error","合計 10 份判決、約 80 個 reader","181 列無一 ≥95%；5h 全 null"]}
```

- 8 個同時活躍從 07:53 持續到 17:30；17:33–17:37 再回到 8（8ad9b25d 加入）；17:57 後降到 5、4、3、2，到 11-10 00:14。長時段多半含閒置（例如 45b83f76 最後更新 07:37、結束 17:30）。
- 11-08 的峰值只有 3（10:38–10:56、11:30–12:09、20:51–23:28）。但 bae6cf91（01:55–07:07，累計 123 個 agent）留下唯一一筆派工互撞註記：`sessions/bae6cf91-edfe-4e07-926c-1fffcee10540.json:227`「D1 撞同時 20 個 subagent 上限沒跑，空出後重送」——撞的是客戶端的同時 subagent 上限，不是 API。
- 兩天 20 份判決共派約 145 個 reader／researcher（11-08 約 111、11-09 約 34；opus 約 28、其餘 sonnet），單份最多 17（dsh-superagent）。
- 同時段可測的變慢、錯誤、衝突：**沒有**。614f0280 在 11-08 19:55Z～11-09 00:00Z 活躍（正是 07:xx 本地尖峰），`isApiErrorMessage` 0、`compact_boundary` 1（11-09 10:55Z，尖峰之後）、最大間隔都是人閒置；它整段唯一的 API error 是 11-08 12:12Z 的 403 `oauth_org_not_allowed`（`614f0280…jsonl:1352`，閒置 8 小時後第一個請求被拒，與並行無關）。

### 2. 把「卡」拆開

| 候選 | 判定 | 證據 |
|---|---|---|
| A-1 API 限速／用量 | 傾向排除（hard limit）；5h 不可知 | 6 個 fankeel 逐字稿 + 3 個 bundle + 3 個他專案逐字稿：`rate_limit`、`overloaded`、`api_error`、`isApiErrorMessage:true` 除上述 403 外全為 0；`429`/`529` 子字串命中皆為雜湊、檔案數（`222acd71…jsonl:72`「bench/ 429 files」）。7d 配額 11-08 00Z 22% → 11-09 21Z 53%（`.fankeel/build/limits/*.jsonl`，經 `limits-series.js:26`），無列 ≥95%；但 11-08/09 的 181 列 `five` 全 null，5h 視窗沒記到。 |
| A-2 客戶端同時 subagent 上限 | 有證據（1 例，11-08，單 session） | `sessions/bae6cf91…json:227`。profile `dispatch.inflight = unlimited`（`task.js profile show`，描述寫擋的是「API 用量、主對話 context 與共用 checkout 的檔案衝突，不是 CPU」）；`hooks/dispatch-gate.js:4` 註解仍寫「default eight」。 |
| B fankeel 自身開銷 | 證據不足（機制確定、耗時未量） | `hooks/inject.js:246` 每個 UserPromptSubmit 跑 `registry.readActive` → `lib/registry.js:170-205` readdir + readFile 專案下**全部** sessions/*.json（現 543 檔）；`:256-259` 每個鄰居做 live 與 clash 比對；`:319`、`:370` 各讀一次自身逐字稿尾 512 KB（`lib/context.js:36`）；`:161` 在 5 秒 hook 內寫監控站頁，`lib/station.js:519-525` 每個變動 session 約 0.5 s、以 `detailBudgetMs` 截斷。hook-volume 判決量到 UserPromptSubmit 的 80% 是 subagent 回傳或 task-notification 觸發，所以兩天 515+145 次 agent 回傳 ≈ 同數量的 inject.js 全掃。`hooks/budget.js:107-115` 每個 subagent 的每次 tool call Pre/Post 各 spawn 一個 node 並開子逐字稿。`hooks/guard.js:280` readActive + `:287` readLive 只在 Edit/Write、guard 開、有鄰居時跑；`guard.js:150-154` 2026-08-30 量過 3 條目時 1.7→6 ms，543 條目未量。監控站：無 fs.watch、無背景 setInterval；由頁面輪詢驅動（`assets/station/station.js:1758` 3 s、mobile 5 s），`scripts/station.js:463-468` 2 s 內共用一次 gather，變動的 active 逐字稿重新解析。**沒有任何一筆 inject.js 或 gather 的實測耗時。** |
| C-1 共用 checkout／git | 已排除（本窗口未發生） | reflog 10-16 17:26 後無 `checkout: moving` 行；11-10 01:53–02:21 約 35 個 `cherry-pick:` 把 `fk/74139e7c`（另一 worktree）落到 main；`docs/README.md` 無 `<<<<<<<` 標記。記憶 `fankeel-shared-checkout-branches` 描述的是 2026-10-16 那次。 |
| C-2 README Judgements 表 | 已排除（潛在風險未發作） | `scripts/judge.js:93-107` `indexRow` 是 `readFileSync` → 字串插列 → `writeFileSync`，無鎖、無 temp+rename；803–960 行無重複列、無掉列。目前未 commit 的 7 列與 5 對未追蹤 `.md/.html` 是 `judge.js record` 寫完沒人 commit（`judge.js:181` 只寫檔，無 git 步驟）——session 被刪在 land 之前，是「沒人收」不是「撞」。 |
| C-3 ask 編號 | 已排除（設計如此） | `skills/fankeel-ask/SKILL.md:51-52`「`<n>` counting from 1 within this task」，無程式配號、無鎖；11-09 07:24–07:31 四個 session 同時用 `1-`、07:53–07:55 三個用 `2-`，同時又有 67/68；`70-research-5-fable-52-cache.md` 與 70-brief 同題無衝突。副作用只是 README 列名「1 — @uxerflow」「1 — @ux_snacks」分不清。 |
| C-4 suite 機器鎖 | 證據不足 | `lib/suitelock.js:24` 一次只允許一個 suite；suite-parallel 判決量到 63 worker／64 執行緒、負載下測試慢 5 倍。11-09 五個 land session 有無跑全套，無檔可證（見 ask human 第 3 題）。 |
| D fankeel 之外 | 證據不足 | Desktop 刪了當期 21 個 session 的逐字稿；機器 CPU／記憶體／Synology 同步無任何取樣。222acd71 的 env 印出 `CLAUDE_CODE_CHILD_SESSION=1`（`222acd71…jsonl:90`）卻有逐字稿，記憶 `child-session-marker-no-transcript` 講的是終端機啟動的 `claude`，兩者不衝突但該記憶的適用範圍要收窄。 |

結論：能量到的地方（API 錯誤、配額、檔案、git）都沒有撞；量不到的地方（hook 耗時、Desktop／機器負載）正好是 B 與 D。所以這次無法指認主因，也不該先改加速的那一邊。

### 3. 實際發生的互撞（有檔為證）與沒發生的

發生：
1. bae6cf91 撞客戶端 20 個同時 subagent 上限（`sessions/bae6cf91…json:227`）。
2. 5 對判決檔 + 7 列 README 沒人 commit（`git status`；`docs/README.md | 7 +++++++`），因為 session 在 land 前被 Desktop 刪掉。
3. 614f0280 一次 403 `oauth_org_not_allowed`（`…jsonl:1352`），閒置 8 小時後，與並行無關。

沒發生：README 表掉列或衝突標記；分支互收 commit；ask 檔互相覆寫；任何 429/529/overloaded；任何 hook 逾時的紀錄（也沒有地方會記）。

### 4. 前例已結論、本判決不重做

- `2026-11-08-agent-fanout-worth.md:65-70`：維持 inflight unlimited；主對話單回應最多派 6、brain 內 10；reader 41 份只 $3.4；flip 條件之一是「guard=deny 的檔案互撞在 ≥2 個任務出現」——本判決查無任何 guard=deny，條件未達。
- `2026-11-03-suite-parallel.md:62-68`：suite 一 worker 一 CPU、機器鎖、負載下慢 5 倍。
- `2026-11-06-hook-volume.md:70-76`：inject.js 依觸發來源給 stub；80% 觸發是機器事件。該判決量的是字元數，不是秒數。
- `2026-10-12-deleted-desktop-session.md:86`：Desktop 刪除不碰 registry，leave.js 只在 SessionEnd 跑，沒有東西監看刪除——這解釋了為何本批逐字稿全沒了而 registry 還在。

### 5. 借的做法與它們各自對應的候選

- **TCP 壅塞控制（AIMD, Jacobson 1988）**：只有看到丟包才縮窗。對應 A 的「跨 session 派工節流」——現在沒看到丟包（0 筆限速、配額 53%），所以不縮；`dispatch.inflight` 維持前例結論。唯一該補的是把客戶端 20 個同時 subagent 的硬上限寫進 dispatch-gate 的註解與 brief（A-2）。
- **機場 slot 協調（IATA Worldwide Slot Guidelines，Level 3 機場）**：先宣告跑道容量，再分 slot；容量不明時不分配。對應「先量再排」——hook 計時與 5h 配額讀數就是跑道容量，沒有它任何排隊規則都是猜。
- **餐廳取餐呼叫器（1990 年代起的 restaurant pager）**：不改廚房，先讓顧客離開櫃台。對應 gate 通知：事件已有（`hooks/gate.js:231` `registry.gateOpen` 記 `gateAt`；`lib/station.js:881-905` `gateSummary` 已彙整 pending gates），通道已有（`assets/station/float.js:396-404` `tuneNotify` 用 `new w.Notification` 但只對 tune 事件、只在 `doc.hidden`；`assets/station/station.js:1421` 已會 `requestPermission`；`station.remote` 用 `tailscale serve` 給 tailnet 內 HTTPS、`/m` 手機頁、QR 配對在 `scripts/station.js:948-976`、`lib/remote.js`）。三者皆在，只缺「gateAt 由 null 變數字 → 一則 Notification」這條線。

### 6. 通知的明確決定

- **做。**
- **觸發**：任一 session 的 `gateAt` 從空變有（AskUserQuestion 開啟）。先只做這一個事件；stage 結束、任務落地、session 出錯列為後續。
- **形式**：監控站頁與手機 `/m` 共用 `float.js` 既有 Notification 路徑，文字 = session 標題 + stage + 問題前幾字；維持「分頁隱藏才發」的既有行為；通知面板（`float.js:159-172`）同列一筆。
- **不經第三方**：Tailscale serve 提供 secure context，瀏覽器 Notification API 本地發，不用 ntfy（10-26 已拔：`9513160fc`、`a233443d7` 刪 `lib/notify.js`）也不用 Web Push（Web Push 必經 FCM／Mozilla autopush／APNs，就是第三方）。
- **限制要寫進 station.md:72 的下一版**：分頁要開著；iOS 要加到主畫面才有 Notification；關掉瀏覽器收不到。若使用者回答「不開分頁」，改由 `hooks/gate.js` 經 PowerShell 發 Windows 原生 toast，同樣不經第三方（見 ask human 第 1 題）。
- 與記憶 `fankeel-whole-suite-direction` 一致：這不是「交給外部工具」，是把已拔掉的功能用自己的通道接回來。

### 7. 第二步要加的量測（決定下次能不能分出 B／D／A）

1. **hook 計時**：每個 hook 結束時 append 一行 `{at, session, hook, ms, activeSessions, registryEntries}` 到 `.fankeel/build/timing/<date>.jsonl`（與 `.fankeel/build/limits` 同寫法）；`stop.js` 摘要 >2 s 的次數。這一條直接量 B。
2. **5h 配額**：查 `lib/quota.js` 為何 11-08/09 的 `five` 全 null 並補上；這一條量 A-1。
3. **同時 subagent 峰值**：registry 的 `usage.subagents` 只有累計，加一個 `peakConcurrent`；這一條量 A-2。
4. **Desktop 刪除時留尾**：偵測到 `desktop-released.json` 出現時，把該 session 逐字稿最後 512 KB 快照進 bundle——否則下次同樣查不出來（deleted-desktop-session 判決的延伸）。
5. 若使用者回答介面本身卡：每分鐘一行 CPU／記憶體／node 行程數取樣，量 D。

### 8. 抽查結果（每個 reader 一處）

- `sessions/bae6cf91…json:227` 確有「D1 撞同時 20 個 subagent 上限沒跑，空出後重送」。
- `skills/fankeel-ask/SKILL.md:51-52` 確為「`<n>` counting from 1 within this task」。
- `2026-11-08-agent-fanout-worth.md:65-70` pick A、flip 條件含 guard=deny ≥2 任務，與 reader 所述一致。
- `222acd71…jsonl:90` 確有 `CLAUDE_CODE_CHILD_SESSION=1`。
- `614f0280…jsonl:1352` 確有 `apiErrorStatus":403`。
- `scripts/limits-series.js:4-12, 26` 確讀 `.fankeel/build/limits`。
- `hooks/guard.js:275-292` 確為 guardMode → readActive → readLive 的順序，且在無鄰居時提前返回。
- `scripts/judge.js:93-107` 確為無鎖 read-modify-write。
- `assets/station/float.js:396-404` 確為 tune 事件 + `doc.hidden` + `Notification.permission==='granted'` 才發。
- `docs/01-guide/station.md:72` 原句與 brief 引述一致。
- 另核 `hooks/gate.js:231` `registry.gateOpen` 與 `scripts/station.js:152-155`「walk 10.7 秒會卡住 prompt、只從 main() 跑」、`lib/station.js:519-525` 0.5 s／session 與 detailBudgetMs。
- 沒有一處與 reader 所述不符。

### 9. 已寫入 context.md（task-20261109T211811）

七條：尖峰時段 0 API error；7d 配額 22→53%、5h 全 null；bae6cf91 20 上限註記；judge.js:107 無鎖 RMW；Notification 只對 tune、gateAt 已在 gate.js:231；inject.js 每 prompt 讀全部 543 registry 檔；ask 編號無程式配號。

### 10. 本判決說不出口的

- inject.js、gather、budget.js 在 8 個 session 並跑時各花幾秒——沒有任何紀錄，也沒有現場可重現。
- 被刪的 21 個 session 內部發生過什麼。
- 5h 配額在尖峰時的值。
- `/m` 現在有沒有畫出 pending gate（mobile.js 未讀）。
- 11-09 五個 land session 有沒有跑全套 suite。

## 人類的回答

answered: 2026-11-09T21:35:02.315Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你在等 session 的時候，監控站頁或手機 /m 的分頁通常是開著的嗎？ | 開著（桌面或手機其一） | 開著（桌面或手機其一） | 照 pick: |
| 你說的「卡」是哪一種？ | 介面正常，但等 agent 回來、等下一步出現很久 | 介面上是正常的我只是說今天同時有 5 個 session 然後一次開 5 個 FanKeel 任務的時候 然後他們會因為撞到互相需要修改的檔案 然後就卡住他就停下來就說欸等 其他鄰居做完之後他才繼續做 但是其他鄰居做完之後卻沒有回來通知或甚至 或甚至是說 而某一個是完全卡住的這樣子 所以導致我們原本設計的那個全部都要 而自動化但現在卻不能全部自動化了 | 分支外 |
| 11-09 早上同時在跑的五個 land session（79968ebf、4df33301、080f4536、c472c2a7、24014473），有沒有跑完整測試套件（約 7 分鐘、63 個 worker）？ | 沒有，或只跑 version.js 與 todo-check.js | 有，而且不只一個 | pick 加一條前置：lib/suite.js 在偵測到其他活躍 session 時把 worker 數減半，排在通知之前 |
decision: 分支外 — 第二次 /fankeel-ask 帶 --record F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-09-parallel-session-contention.md

