fankeel map — 1729 markdown files, 5 planned, not built, 445 retired, 290 undeclared (snapshot of HEAD 9a8bb6274).

survey.js accountof stale sessions: 3576 files, source git; skipped: 1 over the size cap, 1539 with no pattern for their extension. Relevant declarations: `lib/live.js:95 runningSessions`, `lib/live.js:192 accountOf`, `lib/registry.js:968 isStale`.

結論：兩個問題都是真的，而且都能在 `lib/station.js` 與 `lib/live.js` 內修。第一個（帳號被改標）有現成的先例可循；第二個（CLI 2.1.319 只寫 `.key`）目前**找不到** pid 與 session id 之間的對應，所以需要設計階段決定怎麼取得。

- lib/station.js:511-516 — `accountFor(dir,row)`：只有 Desktop 的 `hostSessionId` 命中才用 Desktop 的帳號，其餘一律 `live.accountOf(dir)`，也就是「現在」登入的帳號。非執行中的列在 584 行傳入 `null`，所以全部被標成目前登入者。
- lib/live.js:192-205 — `accountOf` 讀 `<dir>/.claude.json`（預設目錄再讀 `~/.claude.json`）的 `oauthAccount.accountUuid`；沒有歷史記憶。
- lib/rcseen.js:33 — 先例：`accountId: r.accountId || (had && had.accountId)`，保留第一次見到的帳號。但 rcseen 只存遠端控制的最近 48 小時，不是登記簿。
- lib/registry.js:463 `touch` / 408 `update` — 登記簿項目（`.fankeel/sessions/<id>.json`）沒有 `account` 欄位（已查 e2564c5c 的鍵：task、project、configDir、version 等，無 account）。可在 `touch`（hook 每次 prompt 呼叫）寫入第一次見到的 `accountId` 並不覆蓋，`gather`（station.js:584）改成「登記簿已存帳號 > Desktop > 現在登入者」。
- lib/live.js:95-123 — `runningSessions` 只認 `sessions/*.json`，且需 `sessionId` 與存活的 `pid`；`.key` 檔被略過。這就是 CLI 2.1.319 的那個 session 不在 `ids` 裡。
- lib/station.js:539-541, 583-584, 614 — `running = ids.has(sessionId)`；`state = active ? (running ? 'live' : 'stale') : 'down'`。所以 `runningSessions` 找不到就是「可能已停止」。`unknown` 只在整個目錄讀不到時才成立。
- 實測 `~/.claude/sessions/`：`18296.<hash>.key` 只含 `peerToken`、`procStartFt`、`pidDomain`，**沒有 sessionId、cwd、pid 以外的欄位**（名稱本身帶 pid）。pid 18296 確實在跑（tasklist 顯示 claude.exe，命令列 `C:\Users\user\.local\bin\claude.exe`）。另外三個 pid（45388、49332、64900）有 `.json` 與 `.key`，Desktop 版 2.1.317 的 `.json` 內有 sessionId、cwd、hostSessionId。
- 逐字稿：`~/.claude/projects/F--ymlab-SBIR-ProjectWorkspace/e2564c5c-…/` 下只有 `subagents/` 與 `tool-results/`，沒有 `e2564c5c….jsonl`，我只查了這個專案目錄與 `~/.claude` 下的相符檔名；曾對整個磁碟 find 但逾時，未完成，所以「別處沒有」未證實。`~/.claude/session-env/e2564c5c-…/` 有 `sessionstart-hook-1.sh`，那是 hook 環境，不含 pid。
- 登記簿沒有任何 pid 欄位（lib/registry.js 只在暫存檔名用 `process.pid`）。唯一同時知道 session id 與 pid 的是 session 內的環境變數 `CLAUDE_CODE_SESSION_ID` 與 `CLAUDE_PID`（lib/live.js:165-176 `envSession` 已用它們），hook 與 `task.js` 在 session 內執行時可讀到，所以 `touch` 可以把 `claudePid`（加上 `.key` 的 `procStartFt` 以防 pid 被重用）寫進登記簿。這是我認為的可行做法，但 hook 是否真的收到 `CLAUDE_PID`、在 2.1.319 是否仍有，我沒有驗證。
- 修法一（帳號）觸及：lib/registry.js（`touch` 寫 `account`）、lib/station.js:511-516, 584, 761（讀取順序）、可能 lib/live.js。附近測試：tests/station-accounts.test.js（第 89、97 行已測「未被列出的 Desktop 分頁」與「Desktop 帳號優先」，要加「停止的列保留當時帳號」）、tests/live-fields.test.js、tests/rcseen.test.js。
- 修法二（存活）觸及：lib/live.js `runningSessions`（新增第二來源：`<pid>.<hash>.key` 加上登記簿的 pid 對應）、lib/station.js:539-541 與 179、hooks/touch.js 或 lib/registry.js `touch`（寫 pid）。附近測試：tests/live.test.js（第 49-146 行 pid 存活與跳過規則）、tests/station-live.test.js、tests/station-stale.test.js 名稱雖像，實際測的是 station 程式碼更新換手（與 `stale` 狀態無關）；`stale` 狀態的測試要另找 tests/station-live-gone.test.js、tests/station-unregistered.test.js。
- 費用 $0：因為沒有逐字稿，`detail.transcriptOf` 找不到檔案（lib/detail.js:841），用量為空。這是 CLI 2.1.319 的轉錄位置問題，與存活判定是兩件事；我沒有找到它改寫到哪裡。可能是 Claude Code 把逐字稿換了格式或位置，需要使用者或設計階段進一步確認。

planned, not built: none relevant (5 design-intent pages, none about accounts or liveness)
not found: 2.1.319 的逐字稿位置；`.key` 內沒有 sessionId
unknown: hook 在 2.1.319 是否有 CLAUDE_PID。已再查（使用者選 Stay in Survey）：在 ~/.claude、AppData/Local、AppData/Roaming、~/.local、~/.config 下以檔名搜尋該 session id，以及在 ~/.claude 的 json/jsonl 內搜尋內文，皆無任何結果（含 history.jsonl），所以逐字稿不在使用者目錄任何已知位置；整碟 find 未做。結論：此版 CLI 要嘛還沒寫逐字稿（可能延後到結束才寫），要嘛寫到我們沒掃的位置，$0 的成因無法從磁碟確認，設計階段應把「無逐字稿」當成常態處理，並仍由 pid 判定存活。
skipped: 1539 個無宣告樣式的檔案（多為 markdown、json、css），與本題無關；過大檔 1 個未開
users: none — 本任務是站台後端邏輯，無新的使用者角色
class: bounded — 兩處都是既有流程（gather 的帳號與存活判定）內的範圍性修改，沒有新子系統
route: unchanged

reads:
lib/station.js:505-590 — accountFor 與 running/stale 判定的全部呼叫點
lib/live.js:95-123, 165-205 — runningSessions、envSession、accountOf
lib/registry.js:408-520 — update 與 touch，新增 account 與 pid 欄位的位置
lib/rcseen.js:20-45 — 保留第一次帳號的先例
tests/station-accounts.test.js — 帳號測試的樣板與假目錄做法
tests/live.test.js:49-146 — 存活判定測試的樣板

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : 站台帳號修正與 CLI 2.1.319 存活判定","options":[{"label":"Go to Design (Recommended)","description":"接受 bounded 分類：帳號由登記簿保留第一次見到的帳號，存活判定由 hook 在登記簿記下 claudePid 並配合 .key 檔判斷。設計階段需決定 pid 寫入方式，並確認 hook 是否拿得到 CLAUDE_PID。"},{"label":"Stay in Survey","description":"已再查一次仍找不到逐字稿；再停留的意義不大。"},{"label":"暫停","description":"先停在這裡，之後再繼續這個任務。"}],"multiSelect":false}],"next":"design: 帳號寫入登記簿、存活改用 pid 記錄加 .key 檔"}
```
