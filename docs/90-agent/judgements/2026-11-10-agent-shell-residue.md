---
judged: 2026-11-10T02:34:47.230Z
model: fable 5.2
agent: fankeel-judge
task: "agent 殘留程序：render.js 收尾與殘留清理工具"
session: ec953041-8ab2-4621-b01b-65402e1dd9ad
stage: design
human: no
---

# 71 — agent-shell-residue

## Question

# 71 — agent-shell-residue

html: yes

## Question

這台 Windows 機器上 AI agent session 留下大量殘留程序（shell、node、headless 瀏覽器），多到開工作管理員都卡。分析近期 50 個 session，找出殘留從哪裡來，並決定 fankeel 該用哪一種方式管理 agent 用的 shell／子程序，才能讓殘留不再累積、已有的殘留能被安全清掉。

## Measured on this machine just now (2026-11-10, controller, PowerShell Get-CimInstance)

- msedge.exe 583 個，working set 合計約 24.3 GB。**583 個全部**的 command line 帶 `--user-data-dir=%TEMP%\fankeel-render-XXXXXX`，即 fankeel 自己的 `scripts/render.js`（或其呼叫者）開的 headless Edge；沒有任何一個是使用者自己的 Edge。
  - 分屬 73 個不同的 render profile（每個約 8 個子程序），最舊的 08:46 啟動，仍活著。
  - `%TEMP%` 下 `fankeel-render-*` 目錄 217 個（暫存目錄也沒清）。
- bash.exe 76（46 個父程序是 bash、24 個父程序是 claude.exe）、node.exe 74、conhost.exe 67、git 22、claude.exe 17（各 30–660 MB）、cmd 17、tail 5。
- node 裡長活的：`@playwright/mcp` 兩組（00:00、07:56）、`tune.js serve` 4 個（port 7841–7844，00:35–01:00 起，兩個指向同一個 build 目錄）、`station.js serve`、typescript-language-server／tsserver。

## Options (open-ended — see instruction below)

- A. 修源頭：render.js（與其他會 spawn 瀏覽器／server 的 script：tune.js serve、station、suite 的 browser）保證收尾——try/finally 關 browser、process 樹 kill、用 Windows Job Object 或 `taskkill /T` 收子樹、暫存目錄刪除。
- B. 新增一個清理工具（例如 `scripts/reap.js` 或擴充既有的 `residue.js`／`tmp-clean.js`）：列出 agent 留下的程序（依 command line 簽名、父程序已死、所屬 session 已結束），預設只列、帶旗標才殺；可接到 SessionEnd／Stop hook 或監控站頁面一顆按鈕。
- C. 登記制：每個 script spawn 長活程序時把 pid＋session id 寫進 registry，session 結束（或 station 偵測到 session 不在）時收回。
- D. 只靠使用者手動（工作管理員／taskkill）——列出來當底線比較。
- 判官可再加。

**Open-ended instruction:** 先把名詞換成動詞（「殘留 shell」→ 誰 spawn、誰該等、誰該收），再從其他領域借一兩個做法當候選並講明借的是哪個實務（例如 Unix init/subreaper 收孤兒、systemd cgroup scope 隨 unit 一起收、CI runner 的 job 結束清 process tree、資料庫連線池的 lease/TTL）。借的是做法不是角色扮演。最後仍收斂到單一 `pick:`。

## Paths to read

- `F:\ymlab\fankeel-dist\scripts\render.js` — 瀏覽器怎麼開、怎麼關、錯誤／逾時路徑是否會跳過關閉；temp profile 誰刪。
- 誰呼叫 render.js：`fankeel-dist/agents/fankeel-render-reviewer.md`、`skills/fankeel-build`、`skills/fankeel-verify`、`scripts/suite.js`、`scripts/tune.js`、測試檔（`fankeel-dist/test/**` 有沒有測試在跑 render 卻不收）。
- `scripts/tune.js`（serve 有沒有閒置自結束）、`scripts/station.js serve`、`scripts/residue.js`、`scripts/tmp-clean.js`、`scripts/sessions.js`（已有的 session 存活判斷可重用）。
- `fankeel-dist/hooks/` — 有沒有 SessionEnd/Stop hook 可掛清理。
- 近期 50 個 session：`C:\Users\user\.claude\projects\F--ymlab-fankeel\*.jsonl` 依修改時間取最新 50 個（`scripts/conversation.js` 可讀），統計：Bash 的 `run_in_background` 次數、render.js／tune.js serve／playwright／`node --test` 呼叫次數、被中斷（timeout、使用者中斷、tool error）的 render 呼叫——用來對上 73 個孤兒 profile 從哪來。也看其他 project 目錄（`C:\Users\user\.claude\projects\*`）近期 session 是否也跑 render。
- 本機現況可用 PowerShell `Get-CimInstance Win32_Process` 再量（唯讀，**不要殺任何程序**）。

## What counts as an answer

- 指出 583 個 Edge 的主要來源（哪個 script、哪條程式路徑沒收、被哪種呼叫方式觸發——例如 Bash tool timeout 殺了 node 但沒殺它的 Edge 子樹），附 path:line。
- bash／node／conhost 殘留的來源分類（background task、tune serve、MCP、LSP、正常存活）——哪些是殘留、哪些是正常。
- 單一 pick（可組合，但要有先後）＋為什麼勝過其他選項；給出現在就能安全清掉現有殘留的做法（指令或步驟，只針對 fankeel-render 簽名等可確定的目標）。
- 依 fankeel 的發佈規則這屬 bug fix（patch）還是 feature（minor）。

## Answer shape

Seven fields as the judge agent defines, `ask human:` last, then `## 白話` (≤600 字), then `## Summary`。Summary 裡放一張來源 × 數量 × 記憶體 × 是否殘留的比較表；可附一個 ```chartroom 圖畫出 spawn→收回 的責任鏈。

## Answer

pick: A 先、B 後，C 不做，D 只當今天的一次性清理 — 先修 `scripts/render.js` 的收尾（patch），再加一支「預設只列、依 `fankeel-render-` 簽名收」的清理工具，掛在 render 開頭與 SessionEnd（minor）。
why: 583 個 Edge 全部來自 render.js 的 DevTools 路徑（`render.js:397-398`）。73 個根程序都帶 render.js 沒傳的 `--edge-skip-compat-layer-relaunch`、父程序全死：Edge 自己重開了一份，`child.kill()`（`render.js:481`）只殺到原本那個 pid。
  對得上兩次呼叫：session d5f2863c（Claude Desktop）的 render-reviewer 在 08:45:42 與 08:54:13 沒設 `FANKEEL_BROWSER` 跑 `--config --layout --a11y`，共留下 73 個。同時段用 Chrome 跑的、CLI session 用 Edge 跑的，都是 0 個。
  所以不是「逾時殺 node」造成的：Bash tool 逾時只把指令移到背景，Chrome 的 render 被 `timeout 580` 砍掉後也沒留。源頭不修，清理工具每 24 分鐘要收 73 個，而且那些 render 本身多半也是失敗的。
  B 仍要做：node 被硬殺時任何 JS 收尾都跑不到，另有現存 583 個程序與 220 個暫存目錄；現有的 `tmp-clean.js` 不看程序就刪（`tmp-clean.js:28-31`）。
  C 不做：指令列裡唯一的 `--user-data-dir` 已經是登記，記 pid 反而會記到重開前那個錯的。D 撐不住這個速度。
would flip if: build 階段實測「spawn 時拿掉 `__COMPAT_LAYER` 或自帶 `--edge-skip-compat-layer-relaunch`」擋不住 Edge 重開 → A 仍先做，但只靠「依 profile 簽名殺」；若 CLI session 也量到非重開造成的大量殘留 → 改 B 先。
  之後若出現指令列沒有唯一標記的長活子程序 → 才需要 C。
unread: `skills/fankeel-build`、`skills/fankeel-verify` 只 grep 未整讀；`hooks/leave.js`、`stop.js`、`agent-end.js` 本體未讀（只 grep 過 kill／rmSync／tmpdir，無命中）；`lib/probes/*.js` 有無時限未查；`tests/nightly/*` 未查；`%TEMP%` 下 `fankeel-render-*` 總大小未量（掃描超過 300 秒放棄）；`scripts/conversation.js` 沒用到（直接解析 JSONL）。
delegated: `scripts/render.js` 全檔、`tests/tmp.js`、`lib/pageload.js`（grep）、全 repo 的 `fankeel-render-` 與 spawn grep — opus
  `agents/fankeel-render-reviewer.md`、`agents/fankeel-mockup.md`、`skills/fankeel-build/SKILL.md`、`skills/fankeel-verify/SKILL.md`、`scripts/suite.js`、`lib/suite.js`、`lib/browser.js`、`package.json`、`tests/subprocess-timeout.js`、`tests/render-*.test.js`、`tests/station-*.js`、`tests/helpers/station-flow.js` — sonnet
  `scripts/tune.js`、`scripts/station.js`、`lib/serve.js`、`skills/fankeel-station/SKILL.md`、`hooks/inject.js` — sonnet
  `scripts/residue.js`、`scripts/tmp-clean.js`、`scripts/sessions.js`、`lib/live.js`、`.claude-plugin/plugin.json`、`hooks/hooks.json`、`lib/suitelock.js`、patrol 計畫與 `docs/90-agent/todo`（grep）— sonnet
  `C:\Users\user\.claude\projects\F--ymlab-fankeel` 最新 50 個 session 加 2131 個 subagent transcript — sonnet
  `C:\Users\user\.claude\projects\*` 其他 project — sonnet
  本機程序（`Get-CimInstance Win32_Process`，5 次快照）— opus
  網路研究，寫入 `F:\ymlab\fankeel\.fankeel\build\ask\71-agent-shell-residue-research.md` — sonnet（researcher）
checklist: 1 render.js 怎麼開／關／誰刪 profile — answered
  2 render 的呼叫者與測試收不收 — answered
  3 tune serve／station serve 會不會自己結束 — answered
  4 現有清理腳本、存活判斷、hook、發佈規則、patrol 計畫 — answered（發佈規則在 repo 沒有成文，只在使用者記憶檔與 todo 的用例裡）
  5 近期 50 個 session 統計 — answered
  6 其他 project 是否也跑 render — answered
  7 本機程序父子關係 — answered（暫存目錄大小未量）
  8 網路：libuv job、Playwright／Puppeteer／chrome-launcher／CI runner 的做法 — answered；「pipe 關閉 Edge 就自己退出」未證實
ask human: nothing

## 白話

先把開瀏覽器的那支截圖程式修好，讓它自己把瀏覽器關乾淨，再補一支「只列不殺、確認後才清」的清理工具；登記簿不用做。
這像請工讀生開燈拍照、拍完關燈：他關的是自己按的那顆開關，但 Edge 在 Claude 桌面版的環境下會自己換一盞燈再亮一次，原本那顆開關早就沒作用，所以每拍一張就留一盞燈。今天 08:46 到 09:10 兩次截圖就這樣留下 73 個瀏覽器、583 個程序、約 23 GB，全部是這個來源；用 Chrome 拍的、或從終端機版 Claude 拍的，一個都沒留。
其他看起來很多的 bash、node 大多還有人在用：正在跑的測試、每個對話各一組的外掛服務。真正多出來的只有重複開的幾個預覽伺服器和兩個測試用小伺服器。
修源頭算 bug 修正（patch），清理工具算新功能（minor）。現有的 583 個可以用下方 Summary 的三步指令清掉：只認 fankeel-render 這個記號、而且開了超過 15 分鐘的才動。

## Summary

### 1. 結論與證據鏈：583 個 Edge 從哪來

**哪個 script、哪條路徑。** 只有 `scripts/render.js` 會建 `fankeel-render-` profile，共兩處：`render.js:384`（DevTools 路徑）與 `render.js:536`（預設單頁路徑）。存活的 73 個根程序指令列是 `--headless=new --disable-gpu --no-first-run --remote-debugging-port=0 --user-data-dir=…\fankeel-render-XXXXXX --window-size=1600,1000 --edge-skip-compat-layer-relaunch about:blank`，對應 `render.js:397-398` 的 spawn，也就是 `runAct`（`--config` 每格、`--act`、`--layout` 等）。

**為什麼沒收掉。**
- 73 個根程序全部帶 `--edge-skip-compat-layer-relaunch`，而 `render.js:397-398` 沒有傳這個旗標。指令列是建立程序時給的，所以這 73 個不是 node 直接 spawn 的那個 msedge，而是 Edge 自己重開的第二份。
- 收尾在 `render.js:478-489`：`ws.close()`、`child.kill()`、最多等 5 秒、`rmSync(profileDir)`。`child.kill()` 只打 node 手上那個 pid（重開前的那份），重開後的瀏覽器不受影響。沒有 CDP `Browser.close`，沒有依 profile 找程序，也沒有任何 `process.on` 訊號處理。
- `--config` 每格最多試 2 次，每次各開一個瀏覽器（`render.js:220-222`），所以一格最多漏 2 個。
- 觸發條件（推論，未實測）：我自己的環境量到 `__COMPAT_LAYER=DetectorsAppHealth`、entrypoint 是 `claude-desktop`。Claude 桌面版帶出來的 session 會把這個環境變數傳給 Edge，Edge 因此重開。CLI session 沒有這個現象：10:23 一個 CLI session 的 render，其 Edge 根程序的父程序就是 `node …render.js`，10:27 已正常關閉。

**被哪種呼叫觸發。** 兩個視窗對得上（時間為本地 UTC+8）：

| 呼叫（session d5f2863c，Claude Desktop，fankeel-render-reviewer） | 瀏覽器 | 結果 | 同時段新增的 Edge 根程序 |
|---|---|---|---|
| 08:45:42–08:54:04 `timeout 500 node scripts/render.js --config .fankeel/render.json --layout --a11y` | Edge（沒設 `FANKEEL_BROWSER`） | 被 `timeout 500` 砍掉，無輸出 | 08:45–08:55 共 39 個 |
| 08:54:13 起 `node scripts/render.js --config … --layout --a11y; echo exit=$?` | Edge | 540 秒後「moved to the background」，繼續跑 | 08:55–09:15 共 34 個（最新 09:10:28） |
| 08:44:06–08:53:48、09:06:27–09:16:18 `export FANKEEL_BROWSER=…chrome.exe && timeout 580/590 node scripts/render.js --config …` | Chrome | 被 `timeout` 砍掉 | 0 個（10:31 量到 chrome 的 `fankeel-render-` 程序為 0） |
| 同時段 SBIR 專案兩個 CLI session 的 render（Edge） | Edge | 正常 | 0 個 |

39 + 34 = 73，與現場根程序數相同。Edge 預設被選到是因為 `lib/browser.js:44-45` 在 Windows 把 Edge 排在 Chrome 前面；`agents/fankeel-render-reviewer.md:40` 的指令沒有提 `FANKEEL_BROWSER`。使用者記憶裡「suite 要給 Chrome 完整路徑，否則會失敗」很可能是同一個毛病的另一面。

**不是什麼。**
- 不是 Bash tool 逾時殺 node：逾時的結果是「Command did not complete within its 600s timeout and was moved to the background」（`…\d5f2863c-…\subagents\agent-ab75b486bc9035479.jsonl:27`），node 繼續跑。
- 不是「node 被硬殺就會留瀏覽器」：兩次 Chrome 的 render 被 `timeout 580/590` 砍掉，留下 0 個。
- 不是測試 suite：10:14–10:17 與 10:31 各有一輪 suite 在跑，用的是 Chrome，跑完沒有留下瀏覽器。

**暫存目錄。** `%TEMP%` 下 `fankeel-render-*` 共 220 個，145 個沒有活的瀏覽器在用，最舊 2026-10-15。`render.js:489` 在瀏覽器還活著時刪目錄會失敗；預設路徑 `render.js:541` 沒有重試。部分 6 碼目錄是 `tests/render-cli.test.js:75` 的測試夾具。

### 2. 來源 × 數量 × 記憶體 × 是否殘留

數字取自 10:16–10:31 的幾次快照；suite 正在跑時 node／git／bash 會暫時變多。

| 來源 | 數量 | 記憶體 | 是否殘留 |
|---|---|---|---|
| msedge，`fankeel-render-` profile（73 組） | 583 | 23.4 GB | 是，全部；全部開了超過 15 分鐘 |
| `%TEMP%\fankeel-render-*` 目錄 | 220（145 個無活瀏覽器） | 未量 | 是 |
| chrome，`fankeel-render-` profile | 0 | 0 | 否 |
| 使用者自己的 Edge | 0 | 0 | — |
| node `tune.js serve` | 5（port 7841–7844 加一個 09:15 起的） | 292 MB | 部分：兩組各指向同一目錄，重複的 2 個是殘留；其餘活著但沒有任何東西會收 |
| node `station.js serve` | 2 | 1061 MB | 否：一個是設計上 detached 的常駐站，一個是 suite 的夾具（`--idle 2`） |
| node `@playwright/mcp` 與其 cmd 包裝 | 12 + 12 | 879 MB | 否：每個活著的 session 一組 |
| node tsserver／typescript-language-server／typingsInstaller | 8 | 約 1.2 GB | 否 |
| node `--test`（suite 進行中） | 64（10:16） | 4.8 GB | 否，暫時性；跑完 node 總數降到 37 |
| 測試夾具 `focus-station.js`（09:25）、`mobile-station.js`（10:10） | 2 個 node 加孤兒 bash 鏈 | 小 | 是：父 shell 已死的背景伺服器 |
| bash | 86–91 | 約 740 MB | 84 個往上追得到活的 claude.exe；7 個在孤兒鏈，是殘留 |
| conhost | 84–88 | 約 650 MB | 跟著父程序走；父已死的 2 個 |
| git | 平時 4，suite 中 50–60 | — | 否，暫時性 |
| cmd | 15–17 | 107 MB | 否（MCP／LSP 包裝） |
| tail | 3–4 | 21 MB | 2 個父已死（管線殘端） |
| claude.exe | 17 | 4.4 GB | 否：2 個 CLI session、桌面版主程式與 10 個子程序、4 個桌面版內的 claude-code |

記憶體上，Edge 一項就佔了可回收量的絕大部分；其餘殘留合計不到 1 GB。

### 3. 把名詞換成動詞：誰開、誰該等、誰該收

- **render.js 開瀏覽器** → 該由 render.js 自己等它退出、自己收。現在它收的是 pid，不是「用這個 profile 的所有程序」，所以對象錯了。
- **render-reviewer／mockup 等 agent 開 render.js** → 它們不等（逾時就移到背景或用 `timeout N` 砍掉），也不收。agent 檔沒有任何收尾指示。
- **tune.js serve 由 agent 在背景開** → 沒有人等，也沒有人收：無閒置結束（`tune.js:169-321` 無任何 timer 或 handler）、無 `stop` 子命令（`tune.js:584`）、`serve.json` 後開的蓋掉先開的（`tune.js:317`），同目錄可重複開。28 次呼叫全是背景，從未被停過。
- **station.js serve** → 自己管自己：同 configDir 會加入既有的（`station.js:351-355`），有 `--idle` 但預設關（`station.js:118`）。
- **session 結束時** → 沒有人收。SessionEnd hook 存在（`.claude-plugin/plugin.json:224-229` 跑 `hooks/leave.js`），但不做程序或暫存清理。

### 4. 從別處借的做法

- **瀏覽器啟動器的慣例（Playwright、Puppeteer、chrome-launcher）**：先禮後兵——先 `Browser.close` 並限時等待，再 `taskkill /pid N /T /F`；掛 `exit` 與 SIGINT／SIGTERM；刪 profile 要重試（chrome-launcher 用 maxRetries 10、retryDelay 250）。三者在 Windows 都不設 `detached`。借給 A。
- **Jenkins ProcessTreeKiller**：不沿父子關係找，而是給程序打標記、依標記殺，因為中間一個程序死掉父子鏈就斷——正是這次 Edge 重開的情況。render 的 `--user-data-dir=…\fankeel-render-XXXXXX` 就是現成的標記。借給 A 的收尾與 B 的清理工具，也是不做 C 的理由。
- **連線池的租約／TTL**：借給 tune serve——閒置多久自己退出，同目錄已有活的就沿用或拒絕。
- libuv 的 job object 幫不上：它只綁 node 直接 spawn 的那一個程序，重開後的 Edge 不在裡面。

### 5. 為什麼是 A 先、B 後

**A（patch）要改的地方，都在 `scripts/render.js`：**
1. 不讓 Edge 重開：spawn 時從子程序環境拿掉 `__COMPAT_LAYER`，或對 msedge 自帶 `--edge-skip-compat-layer-relaunch`（`render.js:397-398`）。需在本機實測，尚未證實有效。
2. 收尾改成對 profile 而不是對 pid（`render.js:478-489`）：連得上就先 CDP `Browser.close`，限時等待；之後凡指令列還帶這個 `profileDir` 的程序一律殺掉；最後才 `rmSync`，重試次數加大。預設路徑 `render.js:541` 同樣加重試。
3. 補時限：`spawnSync` 兩處沒有 `timeout`（`render.js:164`、`:167`），`cdp.send` 與 `fetch` 也沒有；`runConfig(args)` 沒有 `.catch`（`render.js:511`）。有了整體時限，呼叫端就不必再包 `timeout 500`。
4. 加 `exit`／SIGINT／SIGTERM 的同步收尾。
5. 加一條測試：在帶 `__COMPAT_LAYER` 的環境用 Edge 跑完 `--config` 後，沒有任何程序還帶該 profile。現有測試沒有一條檢查這件事。

**B（minor）：** 擴充 `scripts/tmp-clean.js`（已是 `npm run clean`）或新增 `scripts/reap.js`。預設只列，帶旗標才殺。目標是指令列帶 `fankeel-render-XXXXXX` 且開了超過 N 分鐘的瀏覽器程序，殺完再刪沒人用的目錄。判斷用「年齡」不用「父程序已死」，因為重開後父程序本來就是死的。掛兩處：render.js 開頭順手掃一次，以及 SessionEnd 的 `leave.js`。tune serve 的閒置結束與同目錄防重複可以一起做，存活判斷可重用 `lib/live.js` 的 `running(pid)`。

**為什麼不是別的順序：**
- 只做 B：源頭還在，每跑一輪 `--config` 就再漏幾十個，而且那些 render 多半本身就是失敗的（推論：兩次 Edge 的 run 都撞到 500 秒以上的時限）。
- C：pid 登記會記到重開前的那個 pid，等於記錯；pid 還會被重用（`lib/live.js:36-40` 自己有註明這個弱點）。tune serve 已經有 `serve.json`，修它的覆寫問題即可。
- D：24 分鐘 73 個瀏覽器、23 GB，手動跟不上。

**發佈：** A 是 bug 修正，升 patch；B（含 tune serve 的閒置結束）是新功能，升 minor。兩者一起出就是一次 minor。這條規則在 repo 裡沒有成文，只在使用者記憶檔與 `docs/90-agent/todo/fix-1.md:14`、`notify-1.md:15` 的用例裡。

### 6. 現在就能清掉現有殘留的做法

我沒有執行任何清理。以下 PowerShell 的篩選條件就是我 10:31 量到 583 個的那個條件（msedge、指令列含 `fankeel-render-`、開了超過 15 分鐘）。請在沒有 suite 或 render 正在跑的時候執行。

```powershell
# 1. 只列，不殺；預期 msedge 583
$cut = (Get-Date).AddMinutes(-15)
$t = Get-CimInstance Win32_Process -Filter "Name='msedge.exe' OR Name='chrome.exe'" |
  Where-Object { $_.CommandLine -match 'fankeel-render-' -and $_.CreationDate -lt $cut }
$t | Group-Object Name | Select-Object Name, Count

# 2. 數字對了才殺
$t | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }

# 3. 清暫存 profile：只清 6 碼結尾、15 分鐘沒動過的
Get-ChildItem $env:TEMP -Directory -Filter 'fankeel-render-*' |
  Where-Object { $_.Name -match '^fankeel-render-[A-Za-z0-9]{6}$' -and $_.LastWriteTime -lt $cut } |
  Remove-Item -Recurse -Force -ErrorAction SilentlyContinue
```

- 不要用 `npm run clean`（`tmp-clean.js`）代替第 3 步：它會刪 `%TEMP%` 下所有 `fankeel-` 開頭的目錄，不檢查有沒有程序在用（`tmp-clean.js:14`、`:28-31`）。
- 修好之前的臨時做法：桌面版 session 跑 render 一律先 `export FANKEEL_BROWSER` 指到 chrome.exe。
- tune serve 重複的兩個（pid 44736、42632，快照當時的值）與兩個測試夾具伺服器不在上面的指令範圍內，要另外確認後再處理。

### 7. 各 reader 的發現與抽查

- **render.js（opus）**：spawn、收尾、無訊號處理、無整體時限、`--config` 每格兩次。抽查 `render.js:384-398`、`:478-489`、`:220-222`、`:277-288` 都相符。它推論「node 被外部殺掉最可能是 73 個的來源」以及「`child.kill()` 只殺主程序、子程序留下」——與實測不符，真正原因是 Edge 重開，見第 1 節。
- **呼叫者與測試（sonnet）**：agent 檔無 timeout 也無收尾；測試以 `spawnSync(…, {timeout})` 跑 render，沒有一條會殺瀏覽器。抽查 `package.json:11` 相符。它推論 Bash tool 逾時會殺 node，實際是移到背景。
- **tune／station（sonnet）**：抽查 `tune.js:314-317` 相符。
- **清理腳本與 hook（sonnet）**：`residue.js` 只管檔案、worktree、分支；`sessions.js` 不是存活判斷，存活在 `lib/live.js`；patrol 計畫沒有一份處理程序清理。抽查 `tmp-clean.js:14-42`、`plugin.json:224-229` 相符。
- **50 個 session（sonnet）**：shell 呼叫 37,492 次，背景 1,378 次（前十名全是 `await.js --session`）。render.js 1,298 次（背景 0；ok 1209、error 57、含逾時字樣 32），發出者以 fankeel-mockup 949、render-reviewer 207 為主。`tune.js serve` 28 次全是背景；`node --test` 5,031 次；`suite.js` 599 次。抽查逾時訊息那一行相符。
- **其他 project（sonnet）**：只有 `F--ymlab-SBIR-ProjectWorkspace` 跑 render，今天 161 次，都是 CLI session。我自己重算的原始行數較多（234），因為 hook 改寫過的指令會在 transcript 出現兩次；時段分佈一致。
- **本機程序（opus）**：我重量一次，583 個 msedge、73 個根程序、23.4 GB、父程序全死、非 fankeel 的 msedge 為 0，與它相符。它的報告裡 chrome 的 `fankeel-render-` 程序前後寫了 27 個與 3 個兩個數字，我 10:31 量到 0。
- **網路研究（sonnet）**：檔案在 `F:\ymlab\fankeel\.fankeel\build\ask\71-agent-shell-residue-research.md`。我看了來源表與分析，但沒有工具重開那些網址，所以來源內容本身未複核。「pipe 關閉 Edge 就退出」它自己標為未證實。

### 8. 沒做到或要留意的

- Edge 重開的觸發條件（`__COMPAT_LAYER`）是推論：依據是旗標名稱、我環境裡的變數值、以及「桌面版會漏、CLI 不漏」的對照。沒有實際開一個 Edge 驗證，因為那會產生需要我去殺的程序。
- 「每格都失敗」是由數量與耗時推回來的，沒有看到那兩次 run 的輸出。
- 沒有畫 chartroom 圖：我沒有讀 `lib/chartroom/` 的行格式，不想交一個可能畫壞的圖。責任鏈以第 3 節文字代替。
- 沒有寫 context.md：派工沒有給 session id。值得之後記下的兩條是「Edge 在 Claude 桌面版環境會重開，`child.kill()` 殺不到（`render.js:481`）」與「Bash tool 逾時是移到背景，不是殺掉」。
- 派工時 hook 改寫了 Agent 呼叫的輸入（description 加前綴、`subagent_type` 改成 `fankeel-reader`），我依指示用改寫後的輸入重發了一次。
- 我在時間窗統計時的輸出被 harness 存到 `C:\Users\user\.claude\projects\F--ymlab-fankeel\ec953041-8ab2-4621-b01b-65402e1dd9ad\tool-results\bivbqlsxh.txt`，第 1 節的逐筆呼叫都在裡面。

### 相關路徑

- `F:\ymlab\fankeel-dist\scripts\render.js`（與 `F:\ymlab\fankeel\scripts\render.js` 內容相同）
- `F:\ymlab\fankeel-dist\lib\browser.js`
- `F:\ymlab\fankeel-dist\scripts\tune.js`、`F:\ymlab\fankeel-dist\scripts\station.js`
- `F:\ymlab\fankeel-dist\scripts\tmp-clean.js`、`F:\ymlab\fankeel-dist\lib\live.js`
- `F:\ymlab\fankeel-dist\.claude-plugin\plugin.json`、`F:\ymlab\fankeel-dist\hooks\leave.js`
- `F:\ymlab\fankeel-dist\agents\fankeel-render-reviewer.md`
- `F:\ymlab\fankeel\.fankeel\build\ask\71-agent-shell-residue-research.md`
