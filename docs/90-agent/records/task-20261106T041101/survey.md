fankeel map — .fankeel/map.md：1694 份 markdown，5 份 planned not built，442 份 retired，263 份 undeclared（HEAD 481a829b3）。
fankeel survey — 3550 檔，詞：entrypoint、claude_config_dir、remote、desktop、account；source: git；skipped: 1 超過大小上限、1531 無副檔名對應規則。

結論：站台目前「CLI 與 Desktop 的同機 session 都掃得到且分得出來」，但「只掃一個 config dir」，所以跨帳號（另一個 CLAUDE_CONFIG_DIR）的 session 只有在它剛好寫進同一個專案 registry 時才看得到；站台沒有「帳號切換」或「兩個帳號並列」的顯示；手機網頁與 remote 只看站台這一台機器（加配對的其他電腦），不看 claude.ai 的雲端 session。

- lib/live.js:27-29 — liveConfigDir() 只回傳 CLAUDE_CONFIG_DIR 或 ~/.claude，一個目錄。
- lib/live.js:86-118 — 讀 `<configDir>/sessions/<pid>.json`，取 entrypoint（claude-desktop 或 cli）、name、status、bridge（bridgeSessionId 非空代表 Remote Control 已接上）；Desktop 與 CLI 都用同一份檔，所以都偵測得到。
- lib/station.js:163-176 — discover() 的來源只有三條：該 configDir 的 badge leads、該 configDir 正在跑的 sessions、該 configDir 的 fankeel/roots.json；沒有第二個 config dir 的來源。
- lib/station.js:703-710 — 沒登錄的執行中 session（例如沒跑過 /fankeel 的 Desktop 分頁）只從這一個 configDir 取。
- lib/station.js:533-534 — 例外：registry 裡的 session 若記了自己的 data.configDir，就用它那個 config dir 判斷是否還在跑，所以另一帳號的 session 只要寫進同一個專案 registry，仍可被看到。
- scripts/station.js:330 — 站台啟動時 configDir = opts.configDir || liveConfigDir()，沒有多目錄選項。
- assets/station/live-page.js:242、assets/station/mobile.js:455 — 只把 entrypoint 譯成「Desktop」「CLI」標籤；沒有 mobile／remote-control 類別，bridge 只是一個旗標（lib/mobile.js:100-108 rcLive 列出已接 Remote Control 的 session）。
- hooks/pane-limits.ts:60-68、hooks/pane.ts:115-128 — 帳號身分取自該 session 的 config dir 下 .claude.json 的 oauthAccount.accountUuid（沒有 email）；每次額度讀數都記下帳號。
- lib/quota.js:164-190、lib/station.js:929-943 — 花費頁依帳號 uuid 把額度與花費分帳號，所以「兩個帳號的額度」在花費頁已能並列（docs/01-guide/station.md:29）；名稱用 station.accounts 設定（docs/01-guide/profile.md:49）。
- lib/mobile.js:239、lib/rcseen.js:31 — 手機與 remote 的列只有 machine（主機名稱）、entrypoint、cwd，沒有 account 欄；多帳號只能靠花費頁。
- lib/remote.js:63-92、lib/peers.js:22 — remote 是 tailscale serve 加配對碼，看的是站台本身與「配對的其他電腦」，不接 claude.ai 帳號。

Not supported today：多個 config dir 同時掃描；Desktop app 自己的 session 儲存位置（grep 找不到 APPDATA、local-agent、claude.ai 之類的讀取，只靠 CLI 寫的 sessions/*.json 的 entrypoint）；claude.ai 手機／雲端 session；remote 與手機頁的帳號欄位或篩選。

What it would take（估計，未實作）：(1) 站台設定 `station.configDirs` 清單，discover 與 idsIn 對每個目錄各跑一次（lib/station.js:163、703），roots.json 與 serve.json 仍留在主目錄；(2) 每個 session 列加 account 欄（沿用 .claude.json 的 uuid 與 station.accounts 命名），手機、remote、live 頁顯示徽章；(3) 若要 Desktop 專用儲存或雲端 session，需另查 Desktop 的檔案格式，這次沒有查，無法確認。

planned, not built: 5 份 design-intent 頁（未逐一開啟，與本題無關連的 station-remote 已完成）
補查結果（使用者要求查 Desktop 儲存位置，已在這台機器上實際打開）：
- Desktop 自己的 session 清單在 %LOCALAPPDATA%Claude-Dataclaude_pzs8sxrjxfjjcclaude-code-sessions<accountUuid><orgUuid>local_<id>.json（我列目錄看到）。這台機器上有兩個帳號目錄：904971ae-…（95 個檔）與 1e4feb89-…（21 個檔），各自底下有兩個 org 目錄。
- 904971ae-… 等於 ~/.claude.json 的 oauthAccount.accountUuid（CLI 目前登入的帳號）；1e4feb89-… 是同一個 Desktop 另登入的帳號，它的 session 不會出現在 CLI 的 ~/.claude 之外的任何站台來源。
- 每個 local_*.json 有 cliSessionId（對應 ~/.claude/projects 的 transcript id）、cwd、title、model、createdAt、lastActivityAt、isArchived、bridgeSessionIds、remoteControlUserEnabled。這些是我用 node 列出的欄位名，不是格式承諾。
- 正在跑的 Desktop session 也寫 ~/.claude/sessions/<pid>.json，含 entrypoint: claude-desktop、hostSessionId: local_<id>、pidDomain（我讀了兩個）。hostSessionId 就是接上 Desktop 檔案的鑰匙。
- 站台程式（lib、scripts、hooks）完全沒有讀 claude-code-sessions 這個目錄（grep 無結果）；所以兩個帳號的 Desktop 歷史清單與標題目前都看不到。
- 另一個 CLAUDE_CONFIG_DIR 的 CLI 帳號在這台機器上沒有（只有 ~/.claude）；跨帳號 CLI 沒法在本機實測。
- claude.ai 雲端／手機 session：Desktop 檔案裡只有 bridgeSessionIds，本機沒有雲端 session 清單；要不要接需另查官方介面，未驗證。

not found: CLAUDE_CONFIG_DIR 多目錄清單、APPDATA／local-agent／claude.ai 讀取、mobile entrypoint
unknown: claude.ai 雲端／手機 session 能否讀（未驗證）；使用者的「跨帳號 CLI」是否真的用另一個 CLAUDE_CONFIG_DIR（本機沒有，未測）
skipped: 1531 檔無對應規則多為 .md／json 設定，與題目無關；沒有派 reader，因為 grep 已定位答案
users: none — 本題只問站台偵測範圍，未改使用者角色頁
class: architectural — 多目錄掃描改的是 discover 與每個頁面依賴的 model 形狀
route: unchanged

reads:
lib/station.js — discover() 與 idsIn 是多 config dir 的改動點（163、474、703）
lib/live.js — runningSessions 與 liveConfigDir，entrypoint 與 bridge 欄位
lib/quota.js — 帳號分組，花費頁已有的多帳號顯示
lib/mobile.js — 手機頁／remote 列的欄位，要加 account 的地方
scripts/station.js — 站台啟動選項（330）

```json gate
{"questions":[{"header":"Survey→Build","question":"Survey -> Build | fankeel : 站台 CLI／Desktop／跨帳號偵測","options":[{"label":"Go to Build (Recommended)","description":"接受 architectural 分級：Desktop 有兩個帳號目錄 claude-code-sessions/<accountUuid>/ 可讀，站台尚未讀；要做的是多來源掃描（含這個目錄與多 config dir）加每列帳號徽章。"},{"label":"Stay in Survey","description":"再查 claude.ai 雲端／手機 session 是否有可讀的本機或官方介面；本機目前沒有雲端清單。"},{"label":"暫停","description":"只要答案：兩個帳號的 Desktop 資料都在，但站台目前讀不到，不往下做。"}],"multiSelect":false}],"next":"確認要讀 Desktop 兩帳號目錄並加帳號欄後進 Build"}
```
