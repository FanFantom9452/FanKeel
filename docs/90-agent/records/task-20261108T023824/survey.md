map: 1843 markdown files, 13 planned, not built, 476 retired, 333 undeclared (HEAD 9f2854dd9)
scanner (`survey.js pane version statusline`): 3828 files; name matches hooks/pane*.ts, assets/station/spend-panel.js, docs/90-agent/reference/statusline.md; 66 declarations by name, 508 more inside matching files.

結論：pane 目前完全不顯示 fankeel 版本；版本號有現成來源，改動面小。

- hooks/pane.ts:12 — pane 是 Claude Code 的 mod（PANE='fankeel'），PLACES=['terminal','desktop']，CLI 與 desktop 共用同一份繪製，所以只要改一處就兩邊都有。
- hooks/pane-band.ts:130,141 — 輸入框上方兩列 band；第一列 head 為 `▌FANKEEL <STAGE>` ＋進度點，沒有版本。
- hooks/pane-status.ts:464 — Pane 本體 `statusRows`；無任務時只有 `status.empty` / `status.start` 兩行加 station 列，也沒有版本。
- hooks/pane-svg.ts — band 的 SVG 版本（bandRow1Svg/bandRow2Svg），若 head 加字要兩處同步。
- lib/badge.js:76 — CLI statusline 的 `fankeel.lead` 欄位 LEAD_KEYS 為 word/step/steps/title/where/guard/others/root，沒有 version；TokenBar 渲染這些欄位。
- scripts/task.js:55,661 — `pluginVersion()` 讀 plugin 根的 package.json；`task.js start` 把它存進 registry entry 的 `version`（任務開始時的快照，plugin 更新後不會變）。
- lib/station.js:928,1104 與 assets/station/station.js:1715 — station 頁已顯示 `fankeel x.y.z`（來源 package.json）；這是唯一已顯示版本的地方。
- .claude-plugin/plugin.json 與 package.json 皆為 0.180.1；~/.claude/plugins/installed_plugins.json:57 的 installPath 末段也是 0.180.1。`scripts/version.js` 讓 18 處保持一致（docs/01-guide/development.md:246）。
- docs/90-agent/reference/statusline.md — 描述 badge 與 lead 行，更新時要補版本欄。

planned, not built: 13 頁 design-intent，與 pane 版本無關（pane-1..19 為已完成的 todo 紀錄）
not found: 無；「pane」「version」「statusline」皆有命中
CLI 與 Desktop 的差異（補查）：
- docs/03-decisions/2026-10-12-fankeel-panel.md:28,41 — Desktop 讀的是「安裝時的快照」（plugins/cache/fankeel/fankeel/<版本>/），不是工作目錄；要先 `claude plugin update fankeel@fankeel` 並開新 session 才載入新版，沒有自動化。所以 Desktop 上跑的版本 = installed_plugins.json 的那一筆，與 repo 的 package.json 可以不同。
- ~/.claude/plugins/installed_plugins.json:54-60 — fankeel@fankeel 的 installPath 與 version 都是 0.180.1；cache 目錄下並存 0.100.0 至 0.180.1 多個舊版（已實查 ls），所以不能掃 cache 目錄取最新，要照 installPath 或讀 mod 自己所在目錄。
- hooks/compact.ts:176 — mod 已經用 `$.plugin.root` 取得「正在執行的那份 plugin」的根目錄（CLI 與 Desktop 各自載入哪份，它就指哪份）；pane 讀 `$.plugin.root + '/package.json'` 即可，不必掃 cache 或讀 installed_plugins.json。這是目前最好的讀法。
- hooks/mod.ts 與 pane.ts 是隨 plugin 被載入的 mod；沒找到 CLI 載入路徑的文件。docs/03-decisions/2026-10-03-mod-route.md:17 只說 mod 需啟用才載入。CLI 若以 `--plugin-dir` 或從 repo 開發目錄跑，載入的是工作目錄而非快照，兩邊版本可能不同。
- scripts/task.js:55 的 pluginVersion() 讀 `scripts/..` 的 package.json（hook 腳本所在的 plugin 根），會跟著實際執行的那份走，這點在兩邊都對；但 entry.version 只在 `task.js start` 寫一次，長 session 中途 plugin 更新後會過時，不能當「當前版本」。
- CLI statusline 靠 TokenBar 畫 lead 檔（lib/badge.js），Desktop 不經 TokenBar，只靠 pane mod；所以 CLI 的 band/Pane 與 statusline 是兩條獨立路徑，version 要兩條都加（lead 加 version 欄、TokenBar 要認得新欄位，TokenBar 在別的 repo，未查）。
unknown: 未實機驗證：一，`$.plugin.root` 在 CLI 與 Desktop 兩邊是否都指向實際載入的目錄（只見 compact.ts:176 一處使用，型別檔 claude-code.d.ts 不在本機，未能核對）；二，`$.fs.read` 能否讀該目錄的 package.json（pane 只讀過 ~/.claude 與專案路徑）；三，TokenBar 是否忽略 lead 的未知欄位。三件留給 design 的探針，不需再讀碼。
skipped: 1 個超過大小上限、1626 個副檔名無宣告樣式（多為 md/json/html 文件）— 與 pane 繪製無關，未開啟。
users: none — 改動在 pane mod 與 statusline lead，不是專案頁面
considerations: stops=none; away=n; neighbours=none
class: bounded — 流程（band、lead、station 版本）都已存在，只是加一個欄位
route: unchanged

reads:
hooks/pane-band.ts — band 第一列 head（:141）加版本字樣的位置
hooks/pane-status.ts — statusRows（:464）的 head 列與無任務列
hooks/pane.ts — Seen 型別（:30 起）；$.fs 讀檔方式（:86,:140）判斷能否讀 package.json
docs/03-decisions/2026-10-12-fankeel-panel.md — Desktop 讀安裝快照的實測
hooks/pane-svg.ts — band 的 SVG 對應繪製
lib/badge.js — LEAD_KEYS（:76）加 version 欄，給 CLI statusline
scripts/task.js — pluginVersion()（:55）與寫入 lead 的位置
docs/90-agent/reference/statusline.md — 要同步的文件

```json gate
{"questions":[{"header":"→Design","question":"Survey -> Design | fankeel : pane 顯示當前 fankeel 版本","options":[{"label":"Go to Design (Recommended)","description":"接受 bounded 分類。design 決定顯示位置（band、Pane、statusline lead）與讀法：以 `$.plugin.root` 下的 package.json 為準，不用任務快照，並以探針確認 CLI 與 Desktop 都讀得到。"},{"label":"Stay in Survey","description":"本輪已補查 `$.plugin.root` 的用法，survey 能讀的都讀完了，剩下的只有實機能答。選這項請在回覆裡寫還想查什麼（例如在 Desktop 實測 $.plugin.root），我再補查一輪。"},{"label":"暫停","description":"停在 survey，不進下一階段，之後用 /fankeel 繼續。"}]}],"next":"Design：決定 pane band、Pane 與 statusline lead 顯示版本的位置，並以探針驗證 CLI 與 Desktop 讀法"}
```
