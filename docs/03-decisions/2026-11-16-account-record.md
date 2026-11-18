---
status: decision
last_verified: 2026-11-16
---

# 記下 session 真正在用的帳號（11-16）

一句話：當前帳號先讀 Desktop 設的 `CLAUDE_CODE_ACCOUNT_UUID`，沒有才讀 `.claude.json`；5h/7d 讀數與 registry 都記下它，跟 CLI 登入帳號不同時另記 `login`；花費頁在重置時間旁顯示 uuid，暱稱一次全站通用。

> 2026-11-18 補記：entry-7（`docs/90-agent/todo/entry-7.md`，選項 b）取代本頁關於 `login` 的三處（一句話、決定第二條、放棄了什麼第二條）。`login` 寫了沒人讀，limits 讀數與 `lib/live.js` sightOf 都已不再寫它；讀數只帶 `account`（`hooks/pane.ts` rowAccount）。下文保留原決定的原文。

來由：分析這週額度用得快不快時，limits 讀數的 `account` 讀自 `.claude.json`。那是這台機器最後一次 CLI 登入，不是 session 真正跑的帳號。所以週四共用帳號和週五自己的帳號混在一起，結論不可靠。設計見 `.fankeel/build/task-20261116T014749/design.md`，計畫見 [account-record plan](../99-archive/2026-11-16-account-record.md)。

## 決定

- 當前帳號的讀法：`CLAUDE_CODE_ACCOUNT_UUID` → Desktop 分頁查 `desktop.accountOfHost` → 設定目錄的 `.claude.json`；`lib/live.js` sightOf 與 `hooks/pane.ts` accountFor 用同一順序。讀不到就留空，其他欄位照寫。
- `.claude.json` 的帳號跟當前帳號不同時記成 `login`，相同或讀不到不寫。
- registry 的 `account` 仍是首見帳號、不覆寫；另加 `accounts: [[時間, uuid], …]`，帳號變了才追加，最多 10 筆。
- `lib/quota.js` accountsOf 每個重置鍵多回傳 `uuids`；花費頁帳號行下方顯示「週五 12:00 重置」與帳號 uuid 前 8 碼。
- 暱稱：花費頁只用重置鍵查名；存檔時寫重置鍵，uuid 前 8 碼鍵只寫給只屬於一個重置的 uuid，所以進行中頁與手機的標記不改程式就用同一個名字。

## 為什麼

- 環境變數是 Desktop 告訴 session 的帳號，比機器層的 `.claude.json` 準；CLI 沒有這個變數，只好退回 `.claude.json`。
- 舊讀數有標錯帳號的，同一個 uuid 會出現在兩個重置時間底下；若花費頁用 uuid 鍵補查，替一個帳號取名會連另一個一起改，所以只用重置鍵查。

## 放棄了什麼

- 沒有讓 `lib/station.js` 的進行中卡片也讀環境變數與 `accounts` 歷史：station 看不到 session 的環境變數，要另做設計（TODO：進行中帳號與花費頁可能不同）。
- `login` 只記不讀，還沒有頁面顯示它（TODO：login 寫了沒人讀）。
- 進行中頁的暱稱標記只有 jsdom 測試佐證，沒有真實畫面。
