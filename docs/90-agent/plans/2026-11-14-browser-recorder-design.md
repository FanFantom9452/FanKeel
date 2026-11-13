---
status: design-intent
task: task-20261113T140853
source: `docs/90-agent/judgements/2026-11-13-playwright-alternatives.md`
---

# 背景瀏覽器紀錄器 — design

使用者在卡住時看過上百個背景 msedge／chrome，但沒有任何紀錄留下來（判決 2026-11-13-playwright-alternatives 的 ask human 第 1 題）。這個功能讓 fankeel 自己每分鐘記一筆本機的瀏覽器程序快照，並分出每一顆是哪個工具開的；下次再卡住時，`browsers.js show` 就能指出元兇。全部由 fankeel 自己寫：只讀本機作業系統的程序表，不連瀏覽器的除錯埠、不打網路、不靠任何外部服務。

## 1. 取樣

- `lib/reap.js` 的 `processes()` 多回 `ppid` 與 `ws`（working set，位元組）兩欄：PowerShell 投影加上 `ParentProcessId`、`WorkingSetSize`；非 Windows 的 `ps` 加上 `ppid=,rss=`。reap 的既有行為與預設名單不變。
- 紀錄器自己帶名單：`msedge.exe`、`chrome.exe`、`chrome-headless-shell.exe`、`obscura.exe`。
- 根程序是命令列沒有 `--type=` 的那一顆。子程序沿 `ppid` 往上找，歸到它的根；找不到根的子程序歸到 `orphan`。

## 2. 分工具

- 每個根依命令列裡的 `--user-data-dir` 分類，規則照下表的順序比對，第一條吻合的算數。原因是 Edge 會自我重啟、父程序不可靠（`lib/reap.js`:2-6），所以只看命令列：

  | 規則 | 工具 |
  |---|---|
  | `fankeel-render-` | `fankeel-render` |
  | `playwright_chromiumdev_profile-` | `playwright-test` |
  | `mcp-chrome`、`ms-playwright-mcp`、`playwright-mcp` | `playwright-mcp` |
  | `agent-browser` | `agent-browser` |
  | 其餘帶 `--headless` | `headless-other` |
  | 其餘 | `windowed`（使用者自己開的；只計數） |

- 每個根同時記下父程序的名稱與命令列前 200 字，當作 `headless-other` 歸屬的旁證。

## 3. 寫紀錄

- 每筆紀錄是一行 JSON，寫到 `localDir('browsers')/<YYYY-MM-DD>.jsonl`，不寫進任何專案資料夾，避免觸發 NAS 同步（`docs/90-agent/todo/stall-1.md`:4）。
- **統一位置。** 新增 `lib/localdir.js` 的 `localDir(...sub)`，它是 fankeel 寫「只屬於這台機器的資料」的唯一入口：
  - 預設和 Claude 放在同一個地方：`<Claude 設定目錄>/fankeel/`。Claude 設定目錄是 `CLAUDE_CONFIG_DIR`，沒設時是 `~/.claude`（`lib/registry.js`:141-145 的 `configDirOf`），所以 Claude 搬家時，這個預設會跟著搬。這台機器上它是 `C:\Users\user\.claude\fankeel\`，機器層 profile、`roots.json`、監控站和週報本來就放在這裡。
  - 使用者可以自己指定：機器層 profile 鍵 `local.dir`（只讀機器層，像 `station.accounts`），用 `task.js profile set local.dir <path> --default` 設定。設了之後，所有用到 `localDir` 的功能會一起搬。
  - `browsers.js show` 第一行印出目前的位置，以及它是從哪裡來的（`local.dir` 或 Claude 設定目錄）。
  - 之後若照 stall-1 的設計（`.fankeel/build/task-20261113T080342/design.md`）把計時檔、pane 檔搬出專案，也要走同一個 `localDir`，不另開位置。這一版不搬它們。
- 每筆紀錄的內容是 `{ts, total, byTool: {<tool>: {roots, procs, mb}}}`。headless 程序總數達 40 個以上時，再加一欄 `roots: [{tool, pid, ageMin, procs, mb, dir, parent}]`，用來找元兇。
- 超過 14 天的檔案在寫入時順手刪掉。
- 取樣失敗（PowerShell 逾時或結束碼非 0）時寫一筆 `{ts, error}`，不拋例外。

## 4. 定時

- `scripts/station.js` 的 serve 每 60 秒呼叫一次取樣。取樣用非同步子程序，不擋住 serve 的請求。
- 取樣也可以手動跑一次：`node scripts/browsers.js record`。

## 5. 讀紀錄

- `node scripts/browsers.js show [--since 2h]` 印出每 10 分鐘一列的表，欄位是時間、各工具的 procs／MB、總數，最後印峰值那一筆的 `roots` 清單。
- 沒有任何紀錄時，印出紀錄目錄的路徑，並說明 station serve 沒在跑就不會有紀錄。

## 不做

- 不殺程序（reap 已在做）、不在監控站加畫面、不改 render.js。
