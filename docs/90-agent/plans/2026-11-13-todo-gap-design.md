---
status: design-intent
task: task-20261113T004522
mockup: .fankeel/build/2026-11-13-todo-gap/mockup.html
---

# TODO 條目讓人看懂缺口：標題「對象｜狀態」，敘述三段式

使用者讀 TODO 看不懂。標題太短又用程式名詞，description 是寫給 agent 的技術紀錄。2026-11-13 使用者選定：標題寫成「對象｜狀態」（維持 28 欄），敘述用三段式「現在／缺什麼／不補會怎樣」，約 80–150 字，程式名詞後面接白話。

做法：三段式寫進現有的 `description`，同一行帶三個標記，不加新欄位。`description` 本來就由 `lib/todo.js` 寫成一行，station 面板與 `todo.js list` 也都已經讀它；長度在 2026-11-10（todo-8）已經沒有上限。讀的那一端依標記拆成三行顯示。

## 1. 格式

- `description` 寫成 `現在：<…> 缺什麼：<…> 不補會怎樣：<…>`，三個標記照這個順序各出現一次，每段至少一句。
- 標題寫成 `<對象>｜<狀態>`，全形直線，28 欄上限不變（`MAX_TITLE_WIDTH`，lib/todo.js:108）。
- 本文（來源、要做、完成條件：）不變。

## 2. 寫入與檢查

- `lib/todo.js` 匯出 `gapOf(description)`：依三個標記拆成 `{ now, gap, cost }`，任何一個標記缺少就回 `null`。
- `todo.js new` 對每一種 state 都拒絕 `gapOf` 回 `null` 的 description，訊息列出缺哪個標記；標題沒有 `｜` 也拒絕。
- `todo-check.js` 對未完成的條目：description 缺標記、或標題缺 `｜`，報 error。37 條改寫完才開這條檢查，所以改寫和這條檢查放在同一次 land。

## 3. 顯示

- station TODO 面板（assets/station/project-page.js，`data-block="project-lists"`）：`gapOf` 有值時，標題下顯示三行 `todo-gap`（標記淡色，不補會怎樣的內文加粗），沒有值時照舊顯示一行 description。版面照 mockup.html，手機寬度下 label 移到標題上方。
- orient 的 `todo:` 區塊：「待決定」那幾行改成顯示 `[id] title`，跟 Ready 一致，不再截 description。
- `todo.js list` 照舊印 description（一行）。

## 4. 規則與文件

- docs/90-agent/reference/todo.md:29-51 改寫 title 與 description 的定義。
- 重複寫法規則的技能檔一起改：skills/fankeel/SKILL.md（Task memory 那一列）、fankeel-land、fankeel-audit、fankeel-build、fankeel-init、fankeel-retro-all。

## 5. 改寫 37 條

- docs/90-agent/todo/ 下 37 條未完成的條目，標題與 description 全部照 §1 重寫；直接改檔，不加 `edit` 指令。
- 改寫只動 title 與 description，本文和其他欄位不動。

## 成功標準

- 新測試（tests/todo-gap.test.js）：`gapOf` 對三種缺標記的輸入回 `null`、對完整輸入回三段；`todo.js new` 拒絕缺標記的 description。現在會失敗，做完會通過。
- `node scripts/todo-check.js` 在 37 條改寫後 0 error；改寫前開這條檢查會報 37 個 error。
- station 面板上，一條改寫後的條目顯示三行，一條沒有標記的條目顯示一行，同一份 station 資料畫出的兩種行數要和 `gapOf` 的結果一致。
