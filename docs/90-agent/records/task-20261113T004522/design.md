# design — TODO 條目讓人看懂缺口

三段式寫進現有的 `description` 一行，帶「現在：／缺什麼：／不補會怎樣：」三個標記；標題寫成「對象｜狀態」。`lib/todo.js` 的新函式 `gapOf` 拆這三段，寫入端和 todo-check 都檢查，station 面板顯示成三行，37 條一起改寫。

| file | change | dispatch |
|---|---|---|
| lib/todo.js, tests/todo-gap.test.js | 新增 `gapOf`；`add()` 拒絕缺標記或缺「｜」的條目；先寫會失敗的測試 | implementer, sonnet |
| scripts/todo-check.js | 未完成條目缺標記或缺「｜」報 error | implementer, sonnet |
| assets/station/project-page.js, project-page.css | 有 `gapOf` 就顯示三行 `todo-gap`，照示意頁；沒有就照舊一行 | implementer, sonnet |
| scripts/orient.js | 「待決定」那幾行改成顯示 `[id] title` | implementer, sonnet |
| docs/90-agent/reference/todo.md 與 6 份 skill | 改寫 title、description 的寫法規則 | implementer, sonnet |
| docs/90-agent/todo/*.md（37 條） | 標題、description 全部照新格式重寫，分批 | implementer, sonnet |

proves it done: tests/todo-gap.test.js 現在失敗（沒有 `gapOf`），做完通過；todo-check 在 37 條改寫後 0 error；同一份 station 資料，改寫過的條目畫三行、沒改寫的畫一行，行數與 `gapOf` 結果一致。
against the map: docs/90-agent/reference/todo.md:29-51 把 description 定義為「一行白話」，這次改寫它；其他頁沒有衝突。
unverified: assets/station-v2/app.js 是壓縮檔，沒確認它是否也畫 TODO 面板、要不要跟著重建。
spec: docs/90-agent/plans/2026-11-13-todo-gap-design.md（worktree，尚未 commit）；mockup: .fankeel/build/2026-11-13-todo-gap/mockup.html
quality: polish — .fankeel/build/task-20261113T004522/mockup-review.md（已修一輪：標記對比、條件行分開、手機 label 同行）

審查員找到、但不在這次範圍的現有問題：tabs 與「最近落地」連結的觸控尺寸（小於 44px）、hover 沒放進 media query、間距不在 4/8 刻度上（project-page.css:50-73）。

```json gate
{
  "plain": {
    "done": "我畫了 TODO 面板的示意頁，派了 5 位審查員看過，並照渲染審查的意見修了一輪。",
    "result": "三段式寫進原本的 description 一行，面板依標記拆成三行顯示，不用加新欄位；37 條和檢查一起上線。",
    "decide": "要不要照這個做法和示意頁進 plan，把工作分成幾批。",
    "risk": "station-v2 的壓縮檔有沒有也畫 TODO 面板我沒確認；示意頁只看了暗色主題。"
  },
  "questions": [
    {
      "header": "Design→Plan",
      "question": "Design -> Plan | fankeel : TODO 條目改寫，照這個做法和示意頁進 plan？",
      "multiSelect": false,
      "options": [
        {
          "label": "Go to Plan (Recommended)",
          "description": "核可：三段式寫進 description 一行，面板照 mockup.html 顯示三行；spec 在 2026-11-13-todo-gap-design.md。"
        },
        {
          "label": "Stay in Design",
          "description": "要不要順便修審查員找到的現有問題：tabs 和連結觸控尺寸小於 44px、hover 沒放進 media query。"
        },
        {
          "label": "暫停",
          "description": "先停在這裡。next 設成：回來後在 design 關卡決定要不要進 plan，示意頁和 spec 都已寫好。"
        }
      ]
    }
  ],
  "next": "回來後在 design 關卡決定要不要進 plan，示意頁和 spec 都已寫好。"
}
```
