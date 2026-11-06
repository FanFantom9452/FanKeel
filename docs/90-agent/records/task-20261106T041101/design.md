站台改成多來源掃描：讀 Desktop 的 `claude-code-sessions/<accountUuid>/` 與 `station.configDirs` 列的額外 config dir，每列 session 帶 `account`（Desktop 由 `hostSessionId` 對檔，CLI 由該 config dir 的 `.claude.json` `oauthAccount.accountUuid`），live／手機／remote 顯示帳號徽章與兩帳號以上才出現的帳號篩選。

| file | change | dispatch |
|---|---|---|
| lib/desktop.js（新） | 讀 `%LOCALAPPDATA%/Claude-Data/claude_*/claude-code-sessions`，回 `local_<id>` → `{account, title, cwd, lastActivityAt}` | implementer, sonnet |
| lib/live.js | `runningSessions` 保留 `hostSessionId`；新增 `accountOf(configDir)` | implementer, sonnet |
| lib/station.js | `discover`／`idsIn`（163、703）對 `[configDir, ...station.configDirs]` 各跑一次，每列補 `account` | implementer, sonnet |
| lib/mobile.js | `unregModel` 與列模型加 `account` | implementer, sonnet |
| lib/quota.js／profile | `station.accounts` 另接受 `<uuid前8碼>=名稱` 鍵（現只認 7d 重置時間，days-page.js:226） | implementer, sonnet |
| assets/station/live-page.js、mobile.js、css | 徽章與篩選，照 mockup | implementer, sonnet |
| docs/01-guide/profile.md、station.md | `station.configDirs`、帳號鍵 | implementer, sonnet |

proves it done: 新測試以兩個假 config dir（uuid A、B）加一個假 Desktop 目錄（帳號 C 的 `local_x.json`，其 `hostSessionId` 對上 A 目錄的 running 檔）建站台 model，斷言三列都在且 `account` 各為 A／B／C — 現在 B 不在、`account` 欄不存在，故失敗。
against the map: lib/station.js、assets/station/ 兩列；docs/90-agent/reference/station.md 的來源段落需改寫，無衝突
unverified: 第二帳號（1e4feb89）跑起來時是否也寫 `~/.claude/sessions/<pid>.json`；本機現無它的 running session
spec: .fankeel/build/2026-11-06-station-accounts/mockup.html（http://127.0.0.1:7819/.fankeel/build/2026-11-06-station-accounts/mockup.html，`?state=extreme` 極端資料）

mockup 審查（4 個 reviewer，皆只讀原始碼未渲染），未過共 12 項：
- operate：篩選 padding 12px 不在刻度（live-account-filter、m-account-filter）；狀態不全（live 缺 error、`.lnk` 缺 active/disabled；手機 chip 缺 hover/disabled/loading/error）；篩選後空分組連標題一起隱藏（live-unreg、list-unregistered）
- mobile-web：「看全部帳號」缺 `:active`（兩處）；mockup 手機框 412px 加 260px 左距在 390px 寬橫捲（app，屬 mockup 外框）
- data-extremes：手機徽章 7.5em 截尾只有 `title`，觸控看不到全名（m-account-badge）；`.m-acf-none` 實體 margin、帳號名無 `dir="auto"`（m-account-filter）
- a11y：選中的帳號 seg 按鈕焦點環對比 2.8:1／1.7:1 不足 3:1（live-account-filter）

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : 站台多帳號掃描與徽章","options":[{"label":"Go to Plan (Recommended)","description":"核准這個做法與 mockup 頁：多來源掃描（Desktop 帳號目錄＋station.configDirs）加帳號徽章與篩選；12 項審查缺失寫進 plan 由 build 修。"},{"label":"Stay in Design","description":"待決：12 項審查缺失要不要先送 tune loop 改 mockup，再過這一關。"},{"label":"暫停","description":"next 設為：design 待核准，mockup 在 .fankeel/build/2026-11-06-station-accounts/。"}],"multiSelect":false}]}
```
