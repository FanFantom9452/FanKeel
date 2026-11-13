---
status: decision
last_verified: 2026-11-10
---

# 「當初為什麼」改由 why.js 查，判官回答落在分支外時由使用者選重問（11-10）

一句話：`scripts/why.js` 不派模型，掃現行與歷史文件、ask 的 brief 與 `git log`，最新在前一筆一行；判官問題的回答不在選項裡時，`judge.js answered` 印兩題追問，使用者選「帶我的回答重問判官」，主控就自己寫第二份 brief、再呼叫一次 fankeel-ask。

計畫見 [plan](../99-archive/2026-11-10-why-and-followup.md)，判決見 [sdlc-lectures-vs-fankeel](../90-agent/judgements/2026-11-10-sdlc-lectures-vs-fankeel.md) 與第二輪 [sdlc-lectures-rejudge](../90-agent/judgements/2026-11-10-sdlc-lectures-rejudge.md)。

## 決定

- `node scripts/why.js <詞或路徑>... [--limit 20] [--project <dir>]`：每個詞都要出現在頁的路徑或內文才算命中，寫成連結的詞改用 `lib/seen.js` 的 key 比對，同一來源怎麼寫都命中同幾頁；每筆印 `path:line`、命中行與上下各一行，日期新到舊；頁的 frontmatter 有 `superseded_by:` 時，該列尾加 `（已被 <新檔名> 修正）`。
- 掃的範圍：`lib/docsearch.js` 的 `pagesOf(dir, roles)` 加開 archive、plan、report、todo；另讀 `.fankeel/build/ask/*-brief.md`。station 呼叫不帶 roles，仍只搜 reference 與 decision。
- commit 帶 `Fankeel-Task:` 且任務紀錄目錄存在時，列尾加 `→ docs/90-agent/records/task-<id>/`；TODO 頁有完成 commit 時加 `→ <sha>`。
- 超過 512 KB 或讀不到的頁列在 `沒掃的：` 一行，結尾另印 `沒掃的：聊天裡的決定`。
- `lib/askhuman.js` 的 `OUTSIDE_DECISION` 改為 `分支外 — 照 questions: 追問`；`followupOf` 回兩題：`判官 追問`（重問、照原 pick 做、先不做）與 `判官 補充`（沒有要補充、我要補充）。
- `judge.js followup` 把兩題的回答寫成判決檔的 `## 追問` 段，印 `decision:`；`pendingFor` 認得等追問的判決，所以 `hooks/gate.js` 的原文檢查不必改就涵蓋追問。
- fankeel-ask 寫 brief 前先跑 `why.js`；fankeel-survey 的 history lens 也讓 reader 跑它。

## 為什麼

使用者說自己翻不到當初為什麼這樣做，每次都靠 fankeel-ask 派判官去找，一次就是一個判官加一群 reader。答案大多在已提交的文件、ask 的 brief 和 commit 訊息裡，用字串掃一遍就找得到。驗收在本 repo 實跑 `pane-12`、`update_plan`、`pstack`、`karpathy` 四個詞，三個詞的答案頁進了前 20 筆，每次都在 5 秒內跑完。

分支外的回答原本只能等使用者自己再打一次 `/fankeel-ask`。改成用 AskUserQuestion 問，選項逐字經過 gate 的原文檢查，主控照選到的那一項做，不會自己決定要不要重問。

## 放棄了什麼

- 監控站上的「為什麼」畫面：使用者選「叫 session 查就好」，查詢留在指令列。
- 預設不掃現行文件、加旗標才掃：會漏掉現行頁上的答案；代價是常見詞的前幾筆可能被現行頁和這次任務自己的計畫頁佔滿（karpathy 的答案頁排在第 26 筆）。
- 依檔案逐一跑 git 取日期：每頁一次 git 會超過 5 秒，改用檔名、frontmatter，最後才用 mtime。
