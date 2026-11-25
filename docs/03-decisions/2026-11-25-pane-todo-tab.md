---
status: decision
last_verified: 2026-11-25
---

# Pane 的 notes 分頁換成 TODO 分頁；流程表入口要寫 render.json 頁名（11-25）

一句話：Pane 原本的 notes 分頁改成 TODO 分頁，最上面最大的一塊是 survey 這次挑出來要做的任務，按一條看全文，再按「‹ 回到 TODO 清單」或 Esc 返回；plan lint 另外要求 design 流程表的入口畫面寫成 render.json 的頁名或 `new:<名字>`。

設計在 [../90-agent/records/task-20261125T080438/design-2.md](../90-agent/records/task-20261125T080438/design-2.md)。計畫索引在 [../99-archive/2026-11-25-pane-todo-flow-entry-index.md](../99-archive/2026-11-25-pane-todo-flow-entry-index.md)。判決在 [../90-agent/judgements/2026-11-25-flow-entry-route-pane-survey.md](../90-agent/judgements/2026-11-25-flow-entry-route-pane-survey.md)。使用者看過的稿是 `.fankeel/build/2026-11-25-pane-survey/mockup.html`。

## 決定

- Pane 的分頁 `notes` 換成 `todo`。TODO 分頁讀這個任務最新的 `survey-<n>.md`（`hooks/pane-survey.ts` 的 `surveyName`、`parseSurvey`）。
- 分頁由上到下：survey 的 do now 任務（最大塊，每條 id、標題、理由，可以按）；接著依結論分組 要你決定 · 等 · 保留，各組顯示件數，按了才展開；一行「結論 · class → 下一站」；最後是讀過的檔，預設折起來。
- 按一條任務，畫面換成 `docs/90-agent/todo/<id>.md` 的全文（`parseTodoEntry`：標題、說明、狀態、完成條件、內文）。按「‹ 回到 TODO 清單」或 Esc 回到原本的位置。還沒有 survey 報告時顯示「survey 讀取中…」。
- 原本 notes 的內容搬到 tasks 分頁的最下面。
- plan lint（`lib/plantasks.js`）：flow table 的 `entry screen` 必須以反引號包住的 `.fankeel/render.json` `pages[].name` 或 `new:<名字>` 開頭。找不到的頁名，錯誤訊息會列出最接近的五個。`new:<名字>` 必須有一個 plan task 的 `Modify:` 是 `.fankeel/render.json`。專案沒有 render.json 時不檢查。
- `.fankeel/render.json` 登記了 `pane-todo` 頁。這一頁由 `tests/pane-todo-press.test.js` 產生，跑過那個測試之後才能截圖。

## 為什麼

- 使用者說：「我要知道當下 SURVEY 拿了那些任務要出來做，然後讀取甚麼檔案這些是其次」。所以 do now 放在最大塊，讀過的檔折起來放最後。
- 第一輪的四張方向草圖都放在 tasks 分頁裡，使用者看完說都不對，接著提議「把 NOTES 畫面改掉，改成 TODO LIST，專門的」，才有了獨立的分頁。
- 在稿上留的修改是「每個東西點進去可以顯示完整的這個任務，然後看完返回」，所以加了全文檢視和返回。
- 流程表的入口原本是自由文字，verify 沒辦法把它對到一個能截圖的頁面。改成頁名之後，render reviewer 可以直接照名字拍。

## 放棄了什麼

- 把 survey 區塊塞進 tasks 分頁的做法（草圖 A–D）。
- 舊紀錄裡 68 列用自由文字寫的入口不回頭修，因為 lint 只在 plan gate 查當下這份 plan。
- 這次沒做：mockup 其餘的畫面、`--act` 步驟、讀檔標題的點線，都留給 TODO「Pane TODO｜其餘畫面沒畫」。Pane 也還沒在 live 引擎上跑過，只有 render reviewer 對產生出來的頁截圖。
