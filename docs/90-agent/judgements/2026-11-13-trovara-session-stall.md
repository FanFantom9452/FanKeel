---
judged: 2026-11-13T08:03:47.596Z
model: fable 5.2
agent: fankeel-judge
task: "Trovara session 卡住與整機卡頓：判決歸檔"
session: 05164184-512d-4a6d-9fc0-f7f489c8ea08
stage: design
human: yes
---

# 86 — trovara-session-stall

## Question

# 86 — trovara-session-stall

html: yes

## Question

使用者說：Trovara 那個 session「每次做到一半都會卡住，然後讓整台電腦都很卡」。找出卡住與整機變慢的**真正原因**（附證據），並判斷：如果原因是 headless Chrome／Edge，改用 agent 專用的瀏覽器（使用者點名 Obscura，https://github.com/h4ckf0r0day/obscura）能不能讓 fankeel 在 Trovara 上的流程變快、變輕；如果原因不是瀏覽器，就直說不是，並指出是什麼。

## Background

- Trovara 位在 `F:\ymlab\SBIR\ProjectWorkspace\Trovara`（React/vite/vitest 前端 + Python 後端，pytest），fankeel 以 `F:\ymlab\SBIR\ProjectWorkspace` 為 registry root 跑任務（build/verify 站、render reviewer、`.fankeel/render.json` 在 `Trovara/.fankeel/`）。
- 這台機器：**128 個邏輯處理器、127 GB RAM**（controller 剛量，2026-11-13）。在 128 核的機器上「整台電腦卡」，單一 headless Chrome（200 MB 級）不太可能是主因——請驗證而不是假設。待查假設（都可能錯）：
  1. vitest／vite 預設 worker 數 = 核心數，或 pytest-xdist `-n auto`，在 128 核上開出上百個 worker；`dispatch.inflight: unlimited` 下多個 implementer/verifier 同時各跑一套。
  2. 殘留程序：2026-11-10 判決（`F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-10-agent-shell-residue.md`）量到 583 個 headless msedge（24 GB）來自 `render.js`；之後有修。要查修了之後 Trovara 的 session 裡是否仍殘留／仍重開大量瀏覽器（render.js 每個 role×page 開一個 browser？）。
  3. Claude Code 本身：transcript 6–12 MB、主對話 context 很大、compaction 卡住、背景 task 等待、`AskUserQuestion` 50 次、Workflow 7 次、280 個 subagent 檔——「卡住」可能是 session 在等（gate、背景任務、權限對話框）而非機器忙。
  4. Windows Defender 掃描 node_modules／暫存 profile 目錄、`%TEMP%` 下大量 `fankeel-render-*`。
- 現在（controller 量）：chrome 0 個、headless chrome 0 個、node 5、claude 14。所以現場證據要從 transcript 找。
- Obscura 自述（README）：Rust 寫的 headless 引擎，V8 跑 JS，支援 CDP，說可當 Puppeteer/Playwright 的 drop-in；30 MB vs 200 MB、page load 85 ms vs 500 ms、啟動 instant vs ~2s；「Native rendering is here. No Chromium required」可截圖、PDF。**注意**：它不是 Blink——fankeel 的 render reviewer 要的是與 mockup 像素對比、CSS layout 忠實的截圖（`.fankeel/render.json` 的 roles×pages、ready selector、字型載完＋連兩幀相同）。判斷時要評估它的版面渲染是否夠忠實、Windows 有沒有 binary、與 render.js 目前怎麼開瀏覽器（`--headless=new --screenshot` CLI 或 CDP）相不相容。讀者可用 `curl` 讀它的 README／docs／releases（唯讀，**不要下載執行 binary**）。

### why.js rows (controller ran `why.js headless render.js`)

- 2026-11-10 判決 `docs/90-agent/judgements/2026-11-10-agent-shell-residue.md` — 583 個 headless Edge 殘留，來源 render.js。
- `docs/90-agent/todo/render-gate.md:40` — render 等待流程：輪詢網址 → ready selector → 字型＋連兩幀相同，不用 networkidle。
- `docs/99-archive/2026-11-10-patrol-5-b-render.md:205` — render.js 用 `--headless=new --disable-gpu --screenshot=… --window-size=…`，逾時 120000 ms。
- Memory: `FANKEEL_BROWSER=chrome.exe` 全路徑；render.js 從 0.198.0 起不讀它。

## Paths to read

- Trovara session transcripts（最新在前；讀用 `node F:\ymlab\fankeel-dist\scripts\conversation.js` 或直接 grep jsonl）：
  `C:\Users\user\.claude\projects\F--ymlab-SBIR-ProjectWorkspace\`
  - `54c9a49d-7ad5-4487-aaa0-25a428b247c2.jsonl`（6.8 MB，今天 15:24 仍在寫，最新）
  - `ba3ce0db-…jsonl`、`8708f4c6-…jsonl`、`0d828dae-…jsonl`、`0a472fe9-…jsonl`、`bba37f1f-…jsonl`（12.8 MB，138 次提到 chrome）
  - 每個 session 同名目錄下 `subagents/agent-*.jsonl`（54c9a49d 有 280 個）
  要找：使用者抱怨卡住／很慢的時間點（「卡」「慢」「當掉」「沒反應」「中斷」），那之前幾分鐘跑了什麼命令（vitest、pytest、render.js、vite dev server、playwright、suite），命令的時間差（timestamp 間隔異常長的 tool call）、timeout、`run_in_background`、同一回應並行幾個 Agent、compaction 事件。
- `F:\ymlab\fankeel-dist\scripts\render.js` — 開幾個瀏覽器、每頁一個還是共用、收尾。
- `F:\ymlab\SBIR\ProjectWorkspace\Trovara\` 的 `vite.config.*`／`vitest.config.*`（`pool`、`maxWorkers`/`threads`）、`package.json` scripts、`pytest.ini`/`pyproject.toml`（`-n auto`？）、`Trovara/.fankeel/render.json`（roles×pages 數量）。
- `F:\ymlab\SBIR\ProjectWorkspace\.fankeel\` 的 profile（`dispatch.inflight` 等）。
- 本機現況可再量（PowerShell `Get-CimInstance Win32_Process`、`Get-Counter`），**唯讀，不要殺任何程序**。

## Options (open-ended — see instruction below)

- A. 瀏覽器是主因 → 換 Obscura（或其他 agent 瀏覽器，如 Lightpanda）給 render.js。
- B. 瀏覽器是主因但問題在用法 → 修 render.js：一個 browser 共用多頁（CDP/Playwright 一個 context 開多 tab）、並行上限、收尾，Chromium 照用。
- C. 主因是測試 runner 的 worker 數（vitest/pytest 在 128 核上爆開）→ 在 Trovara 設上限，及／或 fankeel 派 implementer/verifier 時帶 worker 上限。
- D. 主因是 Claude Code/session 本身（context 大、compaction、等待、並行 agent 數）→ 對應調整（compact.at、inflight 上限、站 agent）。
- 判官可再加，可組合但要有先後。

**Open-ended instruction:** 先把名詞換成動詞（「卡住」→ 誰在等誰、誰在吃 CPU／RAM／磁碟 IO、誰沒收尾），再從其他領域借一兩個做法當候選並講明借的是哪個實務（例如 CI runner 的 concurrency/resource class、build system 的 jobserver（make -j 共享 token）、OS 的 cgroup CPU quota）。最後仍收斂到一個 `pick:`。

## What counts as an answer

- 「卡住」與「整機卡」各自的主因，附 transcript 證據（session id、時間戳、命令、耗時）與 path:line；若兩者是不同原因要分開講。
- 明確回答：是不是 headless Chrome 的問題（是／部分／不是，附數字）。
- Obscura 評估：能不能用在 fankeel 的 render reviewer（截圖忠實度、Windows 支援、與 render.js 介面相容、成熟度），能加快多少（引用其 README 數字並標明是自述未驗證）；不適合的話，有沒有更合適的替代（含「Chromium 照用但改用法」）。
- 單一 pick ＋為什麼勝過其他；現在使用者能馬上做的緩解（一兩條指令或設定）。
- 依 fankeel 發佈規則屬 patch（bug fix）還是 minor（feature），以及改在 fankeel 還是 Trovara。

## Answer shape

Seven fields as the judge agent defines, `ask human:` last, then `## 白話`（≤600 字），then `## Summary`。Summary 放一張「候選原因 × 證據 × CPU/RAM 量級 × 是否成立」表，和一張「Chromium 現用法 / Chromium 改用法 / Obscura」比較表；可附一個 ```chartroom 圖畫出卡住當下的等待鏈。

## Answer

pick: 不是瀏覽器，不換 Obscura（Chromium 照用）。選「C＋D 的全機版」，依序：第一步＝把一直變動的資料夾移出 NAS 即時同步；第二步＝fankeel 出 patch（render 審查員帶 render.js 絕對路徑、suite 減半改看全機的 session、逾時的 hook 也留紀錄）；第三步＝fankeel 出 minor（全機「重工作」名額＋卡頓紀錄器）；Trovara 只補 vitest 上限一行。
why: 瀏覽器量級太小：現場 0 個，當天最多量到 chrome＋msedge 共 27 個（含使用者自己的 Chrome）；render.js 逐格依序、同時只活一棵（scripts/render.js:283、:295）；583 個殘留已在 11-10 修掉，已裝的 0.218.0 內含。
整機卡的窗口（11-13 06:09–06:26 UTC）沒有任何 agent 重命令在跑，`ls | grep` 卻要 140.9 秒、上限 5 秒的 hook 124 秒才收掉（54c9a49d 主檔 :2577、:2613）；正常開一個程序 25–52 ms；無低記憶體事件、NVMe 佇列 0 → 卡的是開檔／開程序，不是 CPU、RAM、磁碟。
量得到兩個「全機共用、沒人管」的洞：Synology Drive 即時同步整個 F:\ymlab（近閒置時仍 114% 單核、記憶體 866→2,444 MB）；fankeel 全套件的減半只算同專案 session（lib/suite.js:70-76、:82-86），看不到 Trovara → 63 並行，撞上時 2,282 秒（平常 295–371 秒）、368 個 ETIMEDOUT。
「卡住」另有 fankeel 自己的錯：render 審查員只拿到相對路徑（agents/fankeel-render-reviewer.md:40、:45），三個審查員同一秒 `find /`，最長掃 1 小時 59 分；主線等一個審查員 49.5 分。
抽查兩處不符：a6484d78:116 是 vitest 指令列，Duration 行在結果列我未另開；reader 說「沒設鍵就不減半」與 lib/suite.js:82-86 不符（有鄰居就減半，但鄰居只算同專案）。06:09 窗口的觸發者沒有留下紀錄，同步程式是嫌疑不是定罪。
would flip if: 同步移開後仍整機卡，且卡住當下的程序快照指向單一程序吃滿（例如 Docker 的 vmmemWSL 或防毒 MsMpEng）→ 第一步改成限制該程序（.wslconfig／Defender 例外）。
有 Obscura 對 Chrome 的逐像素比對證明一致、且截圖本身成為瓶頸 → 才重評換瀏覽器。
unread: brief 點名的都由 reader 讀過。讀不到或未開的：fankeel session 8c79fa61 與 Jussay-ASR 529b3329 的 transcript 已被刪除；Obscura 的 docs 目錄與 issues 第 2 頁以後；`F:\ymlab\SBIR\ProjectWorkspace\.fankeel\` 沒有 profile 檔（profile 在 Trovara\.fankeel\profile.json，已讀）；54c9a49d 的 tool-results 目錄只做關鍵字搜尋。
delegated: opus — `C:\Users\user\.claude\projects\F--ymlab-SBIR-ProjectWorkspace\54c9a49d-7ad5-4487-aaa0-25a428b247c2.jsonl`；opus — 同名目錄 `subagents\agent-*.jsonl`（144 個 jsonl＋144 個 meta，不是 280 個 agent）；sonnet — `bba37f1f-….jsonl` 與其 subagents（136 檔）；sonnet — `ba3ce0db`、`8708f4c6`、`0d828dae`、`0a472fe9` 主檔與 subagents；sonnet — `F:\ymlab\fankeel-dist\scripts\render.js`、`lib\browser.js`、`lib\pageload.js`、`lib\reap.js`、`lib\stable.js`、`agents\fankeel-render-reviewer.md`、`F:\ymlab\fankeel\docs\90-agent\judgements\2026-11-10-agent-shell-residue.md`、`docs\90-agent\todo\render-gate.md`、`docs\99-archive\2026-11-10-patrol-5-b-render.md`、git log、`installed_plugins.json`；sonnet — Trovara `frontend\package.json`、`frontend\vite.config.ts`、`frontend\playwright.config.ts`、`backend\pyproject.toml`、`services\*\pyproject.toml`、`docker-compose.yml`、`backend\tests\conftest.py`（前 120 行）、`.fankeel\render.json`、`.fankeel\profile.json`、ProjectWorkspace 的 `.fankeel\` 與 `.claude\settings.json`；sonnet — 本機唯讀量測（程序、記憶體、%TEMP%、磁碟、Defender、事件記錄）；sonnet（researcher）— Obscura／Lightpanda／Chrome 文件 18 頁 → `F:\ymlab\fankeel\.fankeel\build\ask\86-obscura-research.md`；opus — 窗口內其他 session 的殘存紀錄（station cache 8c79fa61、兩份 `build\timing\2026-11-13.jsonl`、worktree 的 `suite.json`／`queued.sh`、`land.md`、git reflog）；sonnet — `fankeel-dist\package.json`、`scripts\suite.js`、`lib\suite.js`、`lib\suitelock.js`、`tests\`（計數）、`tests\tmp.js`、`.claude-plugin\plugin.json`（hooks）、`lib\hook.js`、`lib\timing.js`、`scripts\reap.js`、`hooks\leave.js`、`scripts\tmp-clean.js`、`docs\01-guide\development.md`、`F:\ymlab\launch-video\tests\`；sonnet — ask human 區塊的冷讀。
checklist: 1 主檔時間線（誰等誰）— answered；2 subagents 的重命令與並行 — answered；3 bba37f1f 的 chrome 提及 — answered（138 對不上：實為 1,123 次，多半是 Claude-in-Chrome 工具清單）；4 四個舊 session 的共同模式 — answered（沒有抱怨字眼，共同點是 shell 掛住被移到背景）；5 render.js 開法與收尾 — answered；6 11-10 殘留修正與已安裝版本 — answered；7 render-gate.md:40／patrol:205 兩句 — answered（第二句只對單頁 CLI 路徑成立）；8 Trovara 測試設定 — answered；9 render.json 格數 — answered（19 格）；10 profile — answered（無 dispatch.inflight、無 compact.at）；11 本機現況 — answered（卡住當下的量測不存在，重開機洗掉了）；12 Obscura — answered；13（追加）窗口內別的 session 在跑什麼 — 部分（A 窗口＝fankeel 全套件；B 窗口觸發者沒找到）；14（追加）suite 並行與 hook 開程序成本 — answered；15（追加）NAS 同步範圍 — answered（同步整個 F:\ymlab；窗口當下的 log 已被輪替掉）；cold read: 通過
ask human:
  - q: 你的 NAS 同步程式（Synology Drive，會把電腦上的資料夾即時備份到你的網路硬碟）現在同步的是整個 F:\ymlab，連 AI 工作時每小時會改寫上千個檔案的資料夾也在內（版本紀錄資料夾 .git、套件資料夾 node_modules、fankeel 的工作暫存 .fankeel\build、AI 的工作副本 .claude\worktrees）。這幾個一直在變動的資料夾，可以不要即時同步嗎？
    option: 只把這幾個一直變動的資料夾排除，文件和程式碼照常同步 (assumed)
      pro: 文件和程式碼仍會備份到網路硬碟，同步程式不再整天追著 AI 產生的暫時檔跑，你可以直接看卡頓有沒有跟著消失。
      con: 這幾個資料夾在網路硬碟上不會再有備份，版本紀錄要靠你平常已經在做的「推送到遠端」來保存。
    option: 設定不動，AI 工作時把整個同步暫停，做完再手動恢復 → 第一步改成「開工前按暫停、收工後按恢復」，其餘步驟不變
      pro: 不用改任何同步設定，按一下就能試出卡頓是不是同步程式造成的。
      con: 每次都要記得暫停和恢復；忘記恢復的那段時間，所有檔案都沒有備份。
    option: 同步完全維持現狀 → 只做 fankeel 這邊的修改（限制同時跑的測試數量、加上卡頓紀錄），頭號嫌疑不排除
      pro: 備份方式完全不變，你什麼都不用做。
      con: 同步程式照樣會佔滿一顆處理器、鎖住正在被改的檔案；下次再卡住，還是分不出是不是它造成的。
    reason: 這個同步是你自己安排的備份方式，哪些資料夾一定要留在網路硬碟上只有你知道；從檔案和指令查得到它正在同步什麼，查不到你需不需要它。

## 白話

結論：卡住不是瀏覽器害的，不用換 Obscura；先把 NAS 同步從 AI 的工作資料夾移開，再讓 fankeel 管住全機同時開工的數量。
打個比方：廚房有 128 個爐子，可是食材只有一個冰箱，還有人整天開著冰箱門盤點。爐子再多，大家都在等冰箱。
出事那 16 分鐘，連「列出資料夾」這種平常不到一秒的小事都要兩三分鐘，而當時沒有任何測試或截圖在跑；當天最多只量到 27 個瀏覽器程序，也沒有記憶體用完的紀錄。
抓得到的嫌疑有兩個：NAS 同步程式盯著整個 F:\ymlab，電腦沒事做時也吃滿一顆處理器；fankeel 自己的全套測試一次開 63 份，而且看不到隔壁 Trovara 正在忙。真正按下扳機的那一個沒留下紀錄，所以要先裝紀錄器。
另外有一次，負責比對截圖的 AI 找不到截圖工具，把整顆硬碟翻了兩小時，這是 fankeel 的錯，會修。
Obscura 畫出來的畫面不保證和 Chrome 一樣，拿來對設計稿會失準；就算它的宣傳數字全對，每輪最多省一分鐘左右。

## Summary

### 一、先把名詞換成動詞

「卡住」拆開是五種等待，全部有紀錄：

- **主線在等背景 agent。** 主線每回合最多派 1 個 Agent，全部走背景加 `await.js`，所以主線本身從不被擋；24 段超過 3 分鐘的空檔都是在等背景 agent 回來，多數 4–20 分。最長一段是等 render 審查員 a39e98eb：04:41:28 → 05:31:00 UTC，共 49.5 分（主檔 :2518 → :2549）。
- **主線在等人。** AskUserQuestion 43 次，共 2,096 秒（34.9 分），最長一次 423 秒；另有兩段 34.0 分與 37.6 分是沒有任何東西在跑、純等使用者（主檔 :2205→:2206、:2568→:2569）。
- **審查員在等自己下的全碟搜尋。** 01:49:03 UTC 三個 render 審查員同一秒各下一個 `find /` 找 render.js。a6837a8c:29 那個到 03:48:12 才結束（:102），1 小時 59 分；af07979d:31 跑了 28.7 分。
- **agent 在等不會結束的 shell。** 舊 session 裡 `python3 - <<'EOF' … || python - <<'EOF2'` 掛住不退：8708f4c6 的 abc6b245:31 掛了 56,577 秒（約 15.7 小時），ba3ce0db 3,173 秒，0d828dae 1,283 秒。agent 自己下的 `pkill` 兩次被權限分類器擋下。
- **每個工具呼叫在等 hook。** 06:09–06:25 UTC 之間，上限 5 秒的 PreToolUse hook 實際 41–124 秒才被收掉（主檔 :2578、:2586、:2613）。

「整機卡」拆開是：開一個程序、開一個檔要等十幾秒到兩分鐘。我現在量的正常值是 `cmd /c exit` 25 ms、`node -e 0` 52 ms、`git --version` 48 ms；卡住時同一類動作慢了幾百到幾千倍。CPU、RAM、磁碟在卡住當下都沒有人量，重開機之後也量不到了。

等待鏈（chartroom 的邊格式我沒有驗證，不冒險放 fence，用文字）：

```text
使用者（遠端桌面）→ Claude 主線 → hook（每次開一個 node）→ 讀寫專案裡的 .fankeel 檔 → 被擋住（誰擋的：未證實）
Claude 主線 → await.js → render 審查員 → render.js → headless Edge → 15 秒內沒開出 DevTools 埠 ← 同時 fankeel 全套件 63 並行
render 審查員 → find / → 兩顆 4 TB 磁碟的整棵目錄樹
```

### 二、11-13 那天的時間線（UTC，本機時間加 8 小時）

| 時間 | 發生什麼 | 出處 |
|---|---|---|
| 01:49:03–03:48:12 | 三個審查員各下 `find /`，最長 1h59m | a6837a8c:29、:102 |
| 02:53–02:58 | Trovara vitest 全量 3 次，每次約 24 秒 | a6484d78:75、:95、:116 |
| 04:41:40 | 4 個 PreToolUse:Agent hook 各約 11.9 秒（上限 5 秒）；Stop hook 53.6 秒（上限 30 秒） | 主檔 :2526–:2534 |
| 04:45:53–04:58:22 | 一趟 `render.js --config` 約 750 秒（平常中位約 17 秒） | a39e98eb:45 |
| 04:53:34–05:31:36 | fankeel 另一個 session 的全套件：2,282 秒、8,005 過、368 敗 | worktree `suite.json`:295-296、:670；`land.md`:10 |
| 05:05–05:14 | 「the browser opened no DevTools port within 15 s」三次 | a39e98eb:129、:132、:165 |
| 05:07:59 | `tasklist \| grep chrome\|msedge \| wc -l` = 27；這個指令自己花了 2 分 32 秒才回 | a39e98eb:139 → :142 |
| 05:32:38–05:38:21 | fankeel 全套件重跑：344 秒，正常 | worktree `suite.json`:727 |
| 05:38–06:09 | 兩個 session 都閒著，沒有任何命令 | 主檔 :2568→:2569；station cache |
| 06:09:10 | 使用者問「ql3j06xk跑完了沒」（這個 ID 在任何紀錄裡都找不到來源） | 主檔 :2569、:2654 |
| 06:10–06:25 | `ls \| grep` 140.9 秒、`grep -l; find` 111.9 秒、`git log; git status` 148.0 秒、ToolSearch 197.3 秒、`cat \| sed` 173.7 秒 | 主檔 :2577、:2583、:2603、:2612、:2639 |
| 06:13:48 | 使用者：「先暫停 幫我看看現在到底是怎樣 怎麼全部都卡住?」 | 主檔 :2596 |
| 06:25:01 | 使用者：「怎麼跑這麼久」 | 主檔 :2646 |
| 06:25:46 | fankeel session 才又開了一次全套件（背景），沒跑完 | timing log L9999；%TEMP% 殘留 318 個目錄 |
| 06:30:26 | 使用者從開始功能表按重新啟動（System 記錄 1074）；06:34:46 開機 | 我查的事件記錄 |
| 06:40–06:53 | 重開機後刻意兩邊一起跑：全套件 308 秒、295 秒，正常 | worktree `suite.json`:790、:846；主檔 :2678 |

兩件事要分開看。A 窗口（04:41–05:31）有明確的對撞：fankeel 全套件 63 並行，加上 Trovara 的 render 審查員。B 窗口（06:09–06:26）沒有：唯一活著的 subagent 在 05:31:00 就結束了（我自己掃過 subagent 檔的首末時間戳），fankeel 那邊 05:38 之後也閒著。重開機後用同樣組合重跑，並沒有重現。所以「兩個一起跑」是條件之一，不是全部；還有一個會隨開機時間累積、或這些紀錄看不到的東西。上一次開機是 11-11 07:33（本機時間），到出事時已連續跑了約 55 小時。

### 三、候選原因 × 證據 × 量級 × 是否成立

| 候選原因 | 證據 | CPU／RAM 量級 | 成立？ |
|---|---|---|---|
| headless Chrome／Edge 數量或殘留 | 現場 0 個；最多量到 27 個（含使用者自己的 Chrome）；render.js 逐格依序（:283）、每格最多 2 次啟動（:295）；尖峰是 3 個 render.js 同時（01:51）；11-10 的 583 個／24.3 GB 已修，0.218.0 內含 | 最多 3 棵 × 約 8 程序 × 約 42 MB ≈ 1 GB，不到 3 核 | 不成立。它是受害者：15 秒內開不出埠 |
| Trovara 的 vitest／pytest worker 爆開 | vitest 沒設任何上限（`frontend\vite.config.ts`:52-54）；node 在這台只看到 64 核；全量 7 次，階段時間合計是實際時間的 49.6–52.2 倍；pytest 沒有 xdist，單程序 | 約 50–63 個 worker × 約 24 秒；RAM 未量 | 部分。短暫尖峰，不是主因 |
| fankeel 自己的全套件（另一個 session） | `node --test` 沒帶並行數；減半只算同專案的 session（`lib\suite.js`:70-76、:82-86）；997 個測試檔、子程序數千次；A 窗口 2,282 秒對平常 295–371 秒；套件在跑的時段，hook 自身工作時間出現 2–8 秒（平常 2 ms） | 63 個測試檔同時，各自再開 git／node／PowerShell／Edge；CPU 未量 | 成立，是已確認的加害者之一；但不是唯一條件 |
| Claude Code／session 本身 | context 中位 205,590、最大 316,472 tokens；compaction 2 次，各約 60 秒；API 錯誤 0；主線每回合最多 1 個 Agent | 單一程序約 0.4–0.8 GB | 「卡住」的一部分成立（等 agent、等人）；「整機卡」不成立 |
| render 審查員找不到 render.js | agent 檔只寫 `node scripts/render.js`（`agents\fankeel-render-reviewer.md`:40、:45），派工的 skill 也沒給外掛位置 | 每個 `find /` 一顆核心加整碟目錄走訪 | 「卡住」成立，是 fankeel 的錯 |
| 掛住的 `python3 -` | 15.7 小時、53 分、21 分三例 | 幾乎不吃資源 | 「卡住」成立（每次先白等 120–180 秒）；整機不成立 |
| Defender 排程掃描 | 上次快速掃描 11/11 13:21；排程每天 02:00；窗口內只有 13:40:19 一次同秒開始又停止的掃描 | — | 不成立。即時防護是開的，例外清單要管理員權限才讀得到，放大效果未證實 |
| RAM／磁碟用完 | 14 天內沒有低虛擬記憶體事件（2004）；現況可用 92 GB、commit 24%；兩顆 NVMe、佇列 0 | — | 不成立 |
| NAS 同步程式盯著整個 F:\ymlab | 同步紀錄庫 `history.sqlite` 裡 `F:\ymlab\fankeel` 開頭的路徑 81,467 筆、`F:\ymlab\SBIR` 72,921 筆；`cloud-drive-daemon` 在機器近乎閒置時 114% 單核，記憶體約 20 分鐘內 866→2,444 MB；log 每 10–20 秒寫滿一個 5 MB 檔，內容是 `/SBIR/ProjectWorkspace/…`、`/Python/plane/node_modules…` 的事件與「Unlocking all locks locally under path」 | 1 顆核心常駐；另有一個身分不明的 `dllhost` 93%、Zed 32% | 頭號嫌疑，未定罪。機制吻合（鎖檔、開檔被擋），但 log 只留約 12 分鐘，B 窗口當下的已被輪替掉 |
| Docker／WSL | 沒有 `.wslconfig`，Docker 看得到 128 核、62.45 GiB；現況 `trovara-frontend` 78% CPU、173 個 pid（vite 每 300 ms 輪詢，`vite.config.ts`:32），其餘容器閒置 | 常駐不到 1 核；vmmemWSL 約 17 GB | 未證實，目前只是背景負載 |

與「檔案被擋」相符的旁證，全來自舊 session：使用者兩次手動刪 `index.lock`（主檔 :706、:1386）；`.git\index` 長度變 0（0a472fe9 :1260–:1281）；一次 `git grep` 3,751 秒、一次 grep 1,534 秒（0d828dae）；11-10 兩段 34–47 分鐘的全體靜默，其中一個只印 `suite: --session <id> is required.` 的指令 18:06:56 下、18:54:04 才回（bba37f1f 的 aabe3386:480 → :482）。

還有一件只有使用者能補的背景：應用程式事件記錄顯示 13:56–14:28（本機時間）之間，Chrome Remote Desktop 的連線斷了又連、三次被拒。使用者當時是遠端在看，所以他眼中的「整台很卡」可能疊了遠端畫面的延遲；不過上面那些秒數是機器自己記的，與遠端無關。

### 四、是不是 headless Chrome 的問題：不是

- 數量：現場 0；當天最多 27 個（chrome 與 msedge 合計，含使用者自己的瀏覽器）；11-10 那次是 583 個。
- 用法：`--config` 一格一格依序跑，同時只有一棵瀏覽器樹。Trovara 的 render.json 是 19 格（guest 14＋operator 5），一趟 19–38 次啟動；一次審查大約 4–5 趟。
- 殘留：以 profile 目錄找出整棵樹再殺（`scripts\render.js`:189-199），11-10 修的，已安裝版本位元組相同。還沒收的是磁碟上的 116 個 `fankeel-render-*` 目錄（3.4 GB），因為清舊目錄的 `staleDirs` 只有手動的 `scripts\reap.js` 會呼叫。
- brief 裡兩句要更正：render.js 現在仍然最先讀 `FANKEEL_BROWSER`（`lib\browser.js`:37），0.198.0 起忽略的是 `--session`；Windows 預設順序是 Edge 在 Chrome 前面（`lib\browser.js`:44-45）。另外 `--headless=new --screenshot` 那組旗標只用在單頁 CLI 路徑，`--config` 走的是 CDP（`scripts\render.js`:178-181）。

### 五、Chromium 現用法／Chromium 改用法／Obscura

| | Chromium 現用法 | Chromium 改用法 | Obscura |
|---|---|---|---|
| 版面引擎 | Blink，與 mockup 同一顆 | Blink | 自家引擎，不是 Blink |
| 截圖忠實度 | 基準本身 | 相同；若改用 `chrome-headless-shell`，官方沒保證與 new headless 像素一致，app 與 mockup 必須用同一個 binary | 沒有任何與 Chrome 的像素比對；自述「long-tail CSS…platform font rasterization may differ from Chromium」；完整 WPT 67.6%；filter／backdrop-filter／mix-blend-mode 無作用（issue #1545） |
| Windows | Edge／Chrome 已裝 | 同左；`chrome-headless-shell` 有 win64（Chrome for Testing 157.0.8103.78） | 有 `obscura-x86_64-windows.zip`（v0.2.6，2026-10-31） |
| 與 render.js 的介面 | CDP：`--remote-debugging-port=0`＋DevToolsActivePort，每格一個瀏覽器 | 一個瀏覽器共用，每格開新的隔離分頁；要改 `runAct` 與 guest 的拋棄式 profile | 自己的 CLI（`fetch --screenshot`、`serve`）與 CDP server；不吃 `--window-size`、`--headless=new`；README 的 CDP 清單沒有 `Emulation.setDeviceMetricsOverride`；DevToolsActivePort 握手、`Browser.close`、`Page.addScriptToEvaluateOnNewDocument` 未確認 |
| 快多少 | — | 每趟省 18–37 次啟動 | 自述、未驗證：30 MB 對 200+ MB、85 ms 對約 500 ms、啟動 Instant 對約 2 秒；它自己的 benchmark 是冷啟動 81 ms／30 MB 對 Chrome 815 ms／190 MB，並承認那是 Chrome 的最差情況；98 個真實頁面中位數反而較慢（5.2 秒對 2.1 秒） |
| 成熟度 | — | — | 2026-04-13 建立、個人帳號、0.x、約兩週一版；主打 AI 爬蟲與 stealth |
| 對這次卡頓 | 不是原因 | 沒幫助，之後再做 | 沒幫助 |

就算 Obscura 的數字全對：每次啟動省約 0.7–2 秒，乘上每趟 19–38 次，是 14–76 秒；同時只活一棵，記憶體省約 160 MB，而這台有 127 GB。這次的損失是卡 16 分鐘、等 49.5 分鐘、掃 2 小時。結論是「還不適合」。Lightpanda 沒有圖形渲染也沒有原生 Windows 版，更不適用。若日後要讓截圖變輕，方向是 Chromium 照用、一個瀏覽器共用多格；那是新功能，屬 minor，不在這次範圍。

### 六、為什麼是這個 pick，以及借了哪些做法

A（換瀏覽器）與 B（改 render.js 的開法）都在處理一個量級約 1 GB 的東西。C 的原始版本（限 Trovara 的 worker）只處理 24 秒的尖峰。D 的原始版本（context、compaction）解釋得了等待，解釋不了 `ls` 要兩分鐘。剩下能同時解釋「卡住」與「整機卡」的，是全機共用的東西沒有人管：檔案樹被同步程式即時盯著，而且各專案的 session 互相看不見。

借來的做法：

- **make 的 jobserver**：`make -j N` 把 N 個名額放進一條共用管線，所有子 make 要先拿到名額才能開工。fankeel 已經有一把全機鎖 `fankeel-suite.lock`（`lib\suitelock.js`:24），而且 Trovara 的測試本來就包在 `suite.js --session … --command "…pytest…"` 裡。把一把鎖升成 N 個名額，render.js 的 `--config` 也去拿。
- **CI runner 的 concurrency group／resource class**：同一組同時只跑幾個，每個工作自己宣告多重。全套件算重、`--config` 截圖算中、單檔測試算輕。
- **飛航紀錄器，或 Linux 的 PSI 壓力指標**：不看 CPU 百分比，看「工作被擋了多久」。這次最大的缺口就是卡住當下沒有任何量測。讓常駐的 `station.js serve` 每 30 秒開一個空程序量延遲（正常 25 ms），超過 2 秒就把當下的程序清單寫檔。現有的 hook 計時幫不上忙：它不含開程序的時間，逾時的 hook 也不寫列（`lib\hook.js`:45-46）。
- **OS 的 cgroup CPU quota**：Windows 上對應的是 `.wslconfig` 的 processors／memory 上限。列為備案，因為目前沒有證據指向 WSL。

卡頓紀錄器與全機名額都放進 fankeel 本體，不交給外部監控工具，這與「fankeel 長成一整套」的方向一致。

### 七、改在哪裡、算 patch 還是 minor

| 改什麼 | 在哪裡 | 類別 |
|---|---|---|
| render 審查員的派工帶上 render.js 絕對路徑 | fankeel（agent 檔與 build／verify 的 skill） | patch（bug fix） |
| suite 減半時把別的專案的活 session 也算進去；大核心數機器給預設上限 | fankeel（`lib\suite.js`） | patch |
| 逾時的 hook 也留一筆計時；舊的 `fankeel-render-*` 目錄自動清 | fankeel | patch |
| 全機重工作名額；卡頓紀錄器 | fankeel | minor（feature） |
| `test: { maxWorkers: 16 }` | Trovara `frontend\vite.config.ts` | 不屬 fankeel 發版 |
| 同步排除；選配的 `.wslconfig` | 使用者的機器設定 | 不屬發版 |

### 八、使用者現在就能做的

1. 在 Synology Drive 用戶端把 `.git`、`node_modules`、`.fankeel\build`、`.claude\worktrees`、`.venv*` 排除；或 AI 工作時先按暫停同步。這同時是實驗：卡頓若跟著消失，嫌疑就坐實。
2. fankeel 全套件先手動限流：在 `F:\ymlab\fankeel\.fankeel\suite.json` 加 `"concurrency": 16`，或每次帶 `--concurrency 16`（`scripts\suite.js`:29-31）。
3. 清暫存：`node scripts/reap.js` 先看清單，加 `--kill` 才真的刪那 116 個目錄；`npm run clean -- --apply` 清其他 `fankeel-*`。%TEMP% 現有 47,203 筆，其中約 25,000 筆是 launch-video 測試留下的 `lv-*`（它的測試不刪自己的目錄）。
4. 下次卡住時，重開機之前先存一份程序快照；這是唯一補得上缺口的證據：
   `Get-Process | Sort-Object CPU -Descending | Select-Object -First 25 Name,Id,CPU,@{n='MB';e={[int]($_.WorkingSet64/1MB)}} | Out-File $env:USERPROFILE\stall.txt`

### 九、抽查結果與沒做的事

- 相符：主檔 :2596、:2613、:2678；a6837a8c:29 與 :102；a39e98eb:139 → :142；bba37f1f 的 aabe3386:480 → :482；8708f4c6 的 abc6b245:31；`scripts\render.js`:178-181、:283、:295；`frontend\vite.config.ts`:32、:52-54；`land.md`:10；worktree `suite.json`:295-296、:670；研究檔第 1、4、7 列；本機重量 node 看到 64 核、116 個 render 目錄、%TEMP% 47,203 筆。
- 不符：a6484d78:116 是指令列，不是 Duration 輸出行；「沒設鍵就不減半」的推論與 `lib\suite.js`:82-86 不符，實際缺口是 `aliveOthers` 只讀同一個 registry（:70-76）。
- 我自己量、不是 reader 回報的：事件記錄（1074 重啟、Defender、遠端桌面）、各程序 8 秒 CPU 取樣、`docker stats`、開程序基準、同步程式的紀錄庫與 log。`dllhost` 那個 AppID `{DFB65C4C-B34F-435D-AFE9-A86218684AA8}` 在登錄檔裡沒有名稱，身分未解。
- 沒寫 context.md：dispatch 沒給 session id，且交代全程唯讀（一個 reader 嘗試執行 `context.js add` 也被擋下）。值得由 controller 補上的五條：suite 減半只看同專案（`lib\suite.js`:70-86）；render 審查員沒有 render.js 絕對路徑（`agents\fankeel-render-reviewer.md`:40）；hook 計時檔在 `<專案>\.fankeel\build\timing\<UTC 日期>.jsonl`，不含啟動時間；node 在這台只看到 64 核；Synology Drive 同步整個 `F:\ymlab`。

相關檔案：
- `F:\ymlab\fankeel\.fankeel\build\ask\86-trovara-session-stall-brief.md`
- `F:\ymlab\fankeel\.fankeel\build\ask\86-obscura-research.md`
- `C:\Users\user\.claude\projects\F--ymlab-SBIR-ProjectWorkspace\54c9a49d-7ad5-4487-aaa0-25a428b247c2.jsonl`
- `F:\ymlab\fankeel-dist\scripts\render.js`
- `F:\ymlab\fankeel-dist\lib\suite.js`
- `F:\ymlab\fankeel-dist\scripts\suite.js`
- `F:\ymlab\fankeel-dist\agents\fankeel-render-reviewer.md`
- `F:\ymlab\SBIR\ProjectWorkspace\Trovara\frontend\vite.config.ts`
- `F:\ymlab\SBIR\ProjectWorkspace\Trovara\.fankeel\render.json`
- `F:\ymlab\fankeel\.claude\worktrees\nice-mendeleev-75b07b\.fankeel\build\task-20261113T012037\suite.json`
- `F:\ymlab\fankeel\docs\90-agent\records\task-20261113T012037\land.md`
- `F:\ymlab\SBIR\ProjectWorkspace\.fankeel\build\timing\2026-11-13.jsonl`
- `C:\Users\user\AppData\Local\SynologyDrive\log\daemon.log`

## 人類的回答

answered: 2026-11-13T08:05:27.852Z

| 題目 | 判官假設 | 回答 | 分支 |
|---|---|---|---|
| 你的 NAS 同步程式（Synology Drive，會把電腦上的資料夾即時備份到你的網路硬碟）現在同步的是整個 F:\ymlab，連 AI 工作時每小時會改寫上千個檔案的資料夾也在內（版本紀錄資料夾 .git、套件資料夾 node_modules、fankeel 的工作暫存 .fankeel\build、AI 的工作副本 .claude\worktrees）。這幾個一直在變動的資料夾，可以不要即時同步嗎？ | 只把這幾個一直變動的資料夾排除，文件和程式碼照常同步 | 只把這幾個一直變動的資料夾排除，文件和程式碼照常同步 | 照 pick: |
decision: 照 pick:

