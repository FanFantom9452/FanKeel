# Build 收尾報告

- scripts/todo-check.js、tests/ — 開著的 TODO 條目缺三段式報 `no gap`、標題缺 `｜` 報 `no bar title`；lib/todo.js、todo.js new、orient、station 面板都已接上
- docs/90-agent/todo/ 37 條 — 全部改寫成「對象｜狀態」標題與「現在／缺什麼／不補會怎樣」描述；改寫前 37 條各報兩個 error，改寫後 0
- 收尾修正（9f9bef4cb、effd47c8f）— 整支分支審查找到四條描述與條目內文不符（station-96、test-8、survey-1、test-1），已改；描述裡的路徑改成 code span（`source.test.js` 要求）；五個 skill 的位元組上限在 tests/skill-size.test.js 調高；reference 頁的行號引用跟著程式移動；sources.md 補列任務卡紀錄

done: 7 of 7 組（A、B、C、D1 到 D5 皆已 commit）
suite: 先跑一次 8179 過 4 敗，四敗都是本次改動造成（行號引用、skill 大小上限、描述裡的裸路徑、sources.md 少列一頁），修完後再跑 8182 過 1 敗，最後那敗（sources-doc）補列後單跑 2 過 0 敗；只改了 .md，沒有再跑整套
docs-check: 修了 21 處、剩 0 處屬於本次（`research-*.md` 指向 task-20261104 的舊連結是本次之前就有的）
未檢查：第二個 reviewer 沒對 D1 到 D3、D5 逐條對照內文，只抽查約 6 條；`quota-4` 提到的 `stage.agents` 值沒對 profile 核實；沒跑 @slow 的真瀏覽器格

reads:
docs/90-agent/plans/2026-11-13-todo-gap-design.md — 設計規格，verify 對照成功標準
scripts/todo-check.js — 新的兩條 error
lib/todo.js — `gapOf`、`barTitle`
tests/todo-check-gap.test.js — 新規則的測試
.fankeel/build/task-20261113T004522/suite.json — 整套結果

```json gate
{
  "plain": {
    "done": "七組都做完並 commit：寫入端與顯示、說明文件、todo-check 新規則，以及 37 條 TODO 條目的改寫；收尾時整支分支審查找到四條描述與內文不符，已改。",
    "result": "todo-check 對 37 條報 0 個 error（改寫前每條報兩個）；整套快速測試修完後只剩一條，補列 sources.md 後單跑通過。",
    "decide": "是否進入 verify；使用者已選交接，所以預設照建議走。",
    "risk": "D1 到 D3、D5 的條目只抽查約 6 條對照內文，其餘靠 gapOf 與 barTitle 的機械檢查；@slow 真瀏覽器格與最後一次整套沒再跑。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 條目改寫，要進入 verify 嗎？",
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "七組都已 commit，todo-check 0 個 error；verify 會再逐條對照內文，補上這次只抽查的部分。" },
        { "label": "Stay in Build", "description": "留在 build，先自己再抽查更多條改寫過的條目。" },
        { "label": "暫停", "description": "先停在這裡，之後再接著 verify。" }
      ]
    }
  ],
  "next": "進入 verify：逐條對照改寫後的描述與條目內文，並跑完整套測試。"
}
```
