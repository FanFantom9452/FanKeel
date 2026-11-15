---
status: design-intent
last_verified: 2026-11-15
source_of_truth: scripts/stall.js, lib/stall.js, lib/stall-watch.js, skills/fankeel-stall/SKILL.md, scripts/land.js
---

# 卡頓取證：看門狗快照與 /fankeel-stall

一句話：用一支跨平台的 `scripts/stall.js` 每 10 分鐘拍一張輕量快照、保留 48 小時，排程用各作業系統自己的使用者層級排程器裝上，使用者卡頓時從 Remote Control 打 `/fankeel-stall`（或直接說「幫我查卡頓」）就會比對快照、排出元凶、把報告送到手機，而且只提議、不動手。

來源：task-20261115T004953 的 spike（`.fankeel/build/task-20261115T004953/survey.md`、`scratch/snapshot.ps1`）與 task-20261115T015517 的 survey。使用者要求 Windows、macOS、Linux 三個平台都要能用。

## 1. 快照：`stall.js snap`

- 一次快照寫一行 JSON 到 `localDir('stall')/<YYYY-MM-DD>.jsonl`（`lib/localdir.js:21`，和 `browsers.js` 的紀錄同一個位置規則）。
- 欄位：`at`、`platform`、`uptimeS`、`cpu`（全機 CPU %，用 `os.cpus()` 隔 2 秒取兩次相減，三平台同一套）、`mem`（`os.freemem()`／`os.totalmem()`）、`top`（CPU 差量最高的 10 個程序：pid、ppid、name、cpu %、記憶體、啟動時間、指令列截到 200 字）、`fankeel`（見第 3 節）、`gitMs`（在 repo 裡跑一次 `git status --porcelain` 花的毫秒，逾時 30 秒記成 `null` 並標 `gitTimeout: true`）、`netMs`（TCP 連 `1.1.1.1:443` 的毫秒）、`remote`（見第 4 節）。
- 每程序 CPU 差量：Windows 用 `Get-Process` 的 `CPU` 秒數隔 2 秒取兩次；macOS／Linux 用 `ps -A -o pid=,ppid=,time=,rss=,etime=,args=` 取兩次，`time` 換算成秒相減。兩邊都不需要管理員。
- `cpu ≥ 85`、`gitTimeout`、或 `netMs > 2000` 時，該筆標 `alert: true`，`top` 改存 25 個。
- 每次寫入後刪掉 48 小時以前的檔案；目錄超過 20 MB 時從最舊的刪起。
- 一次快照在平靜時 5 秒內跑完；任何一個子項失敗只把該欄記成 `null` 加一個 `errors` 字串，不讓整筆失敗。

## 2. 看門狗：`stall.js watch install|uninstall|status`

- 只裝在目前使用者底下，不需要管理員，也不需要 Claude 或 station 開著。
- Windows：`schtasks /Create /SC MINUTE /MO 10 /TN fankeel-stall /TR "<node> <plugin>/scripts/stall.js snap"`，以目前使用者、登入時執行，視窗隱藏。
- macOS：寫 `~/Library/LaunchAgents/dev.fankeel.stall.plist`，`StartInterval 600`，再 `launchctl bootstrap gui/<uid>`。
- Linux：寫 `~/.config/systemd/user/fankeel-stall.service` 和 `.timer`（`OnUnitActiveSec=10min`），`systemctl --user enable --now`；沒有 systemd 的機器改加一行 crontab（`*/10 * * * *`）。
- `--dry-run` 只印出要執行的指令與要寫的檔案內容，不動系統；測試用它驗三個平台。
- `status` 印出：裝了沒、用哪個排程器、最後一筆快照的時間；超過 30 分鐘沒有新快照就印 `stale`。
- `uninstall` 移除排程與排程檔，快照紀錄留著。
- 裝與移除都由使用者自己下指令；fankeel 不在任何 hook 或 init 裡自動安裝。

## 3. fankeel 自己留下的東西

- `snap` 的 `fankeel` 欄列出指令列帶 fankeel 外掛路徑或任一 registry 根目錄的 node 程序，依腳本分類：`station`、`tune serve`、`fixture`、`await`、`suite`、其他；每類記數量與最老的啟動時間。用 `lib/reap.js` 的 `processes()` 與 `carrying()`，不另寫列程序的程式。
- 也記 `.claude/worktrees/agent-*` 與 `fankeel-ab-pin`／`fankeel-base` 暫存 worktree 的個數：前者沿用 `scripts/residue.js` 的找法，後者讀 `git worktree list --porcelain` 裡落在系統暫存目錄的那幾個（residue.js 目前不找它們）。
- `scripts/land.js clean` 多關一類：指令列帶本任務 build 目錄的 `tune.js serve`。共用的 station 照舊不碰（`docs/03-decisions/2026-11-11-land-close-residue.md`）；從外掛路徑啟動、land 原本連 `left` 都不印的 node 程序，改印成 `left`。

## 4. 遠端桌面的連線類型

- Windows：讀 Chromoting 事件紀錄最新一筆的 `connection=` 值（`relay`／`direct`／`stun`），以及 `remoting_network` 是否連著 3478 埠。
- macOS／Linux：只看有沒有 `remoting_host`／`chrome-remote-desktop` 程序，連線類型記 `null`（這兩個平台沒有同等的事件紀錄）。
- RustDesk、RDP（`TermService` 的連線）只記有沒有連線中，不判斷品質。

## 5. 報告：`stall.js report [--since 2h]`

- 讀時間範圍內的快照，找出 `alert` 那幾筆，和同一台機器最近 24 小時 `cpu` 中位數最低的那一筆（平靜基線）比較。
- 依序列出：卡頓當下 CPU 差量比基線多最多的程序；fankeel 自己留下的東西（數量比基線多的類別）；git 是否逾時；網路延遲；遠端桌面是否走 relay。
- 報告頭的全機 CPU 與記憶體數字，必須和它引用那筆快照的 `cpu`、`mem` 欄一致。
- 報告最後一段是「建議」，每條寫清楚要動哪個程序或設定、會有什麼影響；不執行任何一條。
- 輸出寫成 `localDir('stall')/report-<time>.md` 並印出路徑；沒有任何快照時印出 `watch status` 的結果與安裝指令。

## 6. Skill：`skills/fankeel-stall/SKILL.md`

- 不加 `disable-model-invocation`：Remote Control 從手機打的 `/fankeel-stall` 可能以純文字送到模型，而「幫我查卡頓」「電腦好卡」這類話也要能叫到它。
- 步驟：先跑 `stall.js snap` 拍當下一張，再跑 `stall.js report --since 2h`；派一個 `fankeel:fankeel-reader`（sonnet）讀報告與 alert 快照，回傳三個最可能的元凶與各自的證據行；session 把報告檔用 `SendUserFile` 送出，聊天裡只寫元凶三行與建議。
- 看門狗沒裝或 `stale` 時，第一行就說出來，並附上該平台的安裝指令。
- 任何結束程序、暫停同步、改設定的動作，都要使用者在對話裡明確說好才做，而且一次一個。

## 7. 文件

- `docs/01-guide/stall.md`：給人看的頁面，寫怎麼裝看門狗（三個平台各一段）、怎麼從手機叫 `/fankeel-stall`、報告怎麼讀。
- `skills/fankeel-land/SKILL.md` 的 **Processes.** 段補上 `tune.js serve` 那一類。

## 完成條件

- `tests/stall-snap.test.js`：用假的程序列表與時間，`snap` 寫出含上述欄位的一行 JSON；48 小時前的檔被刪；git 逾時時該筆 `alert: true`。現在因為 `scripts/stall.js` 不存在而紅。
- `tests/stall-watch.test.js`：`watch install --dry-run` 在 `FANKEEL_STALL_PLATFORM=win32|darwin|linux` 下各印出第 2 節的指令與檔案內容；沒有 systemd 時印 crontab 行。
- `tests/stall-report.test.js`：兩筆假快照（基線與 alert）下，CPU 差量最大的程序排第一，fankeel 類別另列；報告頭 CPU、記憶體數字等於該 alert 快照的欄位。
- `tests/land-clean-procs.test.js` 加一條：指令列帶本任務 build 目錄的 `tune.js serve` 被關，只帶外掛路徑的 station 印 `left … (shared station)` 而不被關。
- `skills-check.js` 通過，`fankeel-stall` 沒有 `disable-model-invocation`。

## 沒驗過

- Remote Control 從手機打 `/fankeel-stall` 會當成 skill 還是純文字，官方文件沒寫；第 6 節讓兩種情形都叫得到。
- macOS 的 launchd 與 Linux 的 systemd／crontab 只用 `--dry-run` 驗內容，這台 Windows 沒有辦法實機裝。
