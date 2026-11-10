---
status: current
last_verified: 2026-11-10
---

# TODO 全表盤點 11-10 — plan 索引

**Spec:** [../records/task-20261109T235742/survey.md](../records/task-20261109T235742/survey.md)

盤點的 do now 加上使用者在 survey gate 的四個答案，分成八組。照 fankeel-plan 的拆組規則，每組各寫一份一般 plan。使用者在 survey gate 的答案如下：
- 8 條 do now 全部進 plan，另外加一項「TODO 檢查調整」。
- 全部預答的誤判，和自訂預答攔截規則併成一批做。
- gate 頁要列 AI 決策，plan、verify、audit 三站都做。
- 突變檢驗擴大抽樣。

| group | plan file | spec sections | files | interface it exposes | depends on |
|---|---|---|---|---|---|
| A 預答攔截 | [2026-11-10-patrol-a-guard.md](2026-11-10-patrol-a-guard.md) | Ready「自訂預答攔截規則」；Needs a decision「全部預答效果分析」 | `lib/guard.js` 及其測試 | profile 鍵：使用者自訂的放行／攔截規則（名稱由 A 組 plan 定，寫在它的 Interfaces） | none |
| B station 與 gate 頁 | [2026-11-10-patrol-b-station.md](2026-11-10-patrol-b-station.md) | Ready「stage agent 報告寫錯樹」「真頁面 305px 橫向捲動未量」「其他讀不到文案與弱色」；Needs a decision「每站 gate 要看得到 AI 決策」 | `hooks/gate.js`、`lib/gatereport.js`、`assets/station/gate-tab.js`、`assets/station/weekly-page.css` 及其測試 | gate 報告的決策欄：plan、verify、audit 三站都有內容 | none |
| C hook 計時 | [2026-11-10-patrol-c-timing.md](2026-11-10-patrol-c-timing.md) | Ready「hook 每次記下花了幾秒」 | `.fankeel/build/timing` 的寫入處與讀取處 | timing 紀錄的檔案格式，由 C 組 plan 定 | none |
| D suite 減半 | [2026-11-10-patrol-d-suite.md](2026-11-10-patrol-d-suite.md) | Ready「別人在跑時 suite 減半 worker」 | `lib/suite.js` 及其測試 | none | none |
| E 標題測試 | [2026-11-10-patrol-e-title.md](2026-11-10-patrol-e-title.md) | Ready「標題版本測試補陷阱」 | `tests/title.test.js` | none | none |
| G TODO 檢查調整與 URL 獨立一行 | [2026-11-10-patrol-g-todo.md](2026-11-10-patrol-g-todo.md) | 「使用者問：TODO 現在是誰寫的」的建議一至四；「本輪新增：URL 緊貼全形標點會壞掉」 | `lib/todo.js`、`scripts/todo-check.js`、寫 TODO 的 skill 步驟、`lib/stages.js` 的 INIT／LINK_RULE、`skills/fankeel/SKILL.md`，及其測試 | `todo.js new` 對 ready／decision 要求 body 含「完成條件：」 | none |
| H 突變擴大抽樣 | [2026-11-10-patrol-h-mutation.md](2026-11-10-patrol-h-mutation.md) | Needs a decision「抽樣突變檢驗測試是否有意義」 | 抽樣腳本與報告 | none | none |

build order: A, B, C, D, E, G, H 互不共用檔，可以並行。原本的 F 組（URL 獨立一行）和 G 組都要改 `lib/stages.js`、`tests/stages.test.js`、`skills/fankeel/SKILL.md`，所以照拆組規則併進 G 組，成為 G 的 Task 6–7。
