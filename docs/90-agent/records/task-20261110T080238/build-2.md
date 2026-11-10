# Build 第二輪 — task-20261110T080238

結論：verify 列的七項缺陷都已修並提交（分支 fk/cc362cec 現為 360e6e7a），但快速套件仍是 29 敗，我沒能證明這 29 敗與本分支無關，所以交回 verify 重驗。

- lib/docs.js +14/-0, scripts/docs-move.js, scripts/record.js, tests/archive-cited.test.js, tests/bucket-fallback.test.js, tests/docs-move.test.js — 紅燈的設定頁測試改比對新標籤；`normalise` 與 `nextTree` 保留 `completions`；`moveBucket` 不再匯出；retro、cross-bundle、ZIP 三個寫入端在 records 未宣告時印出「該加哪一列」（範圍 862fb19..48a796a）
- lib/docs.js, lib/detail.js, lib/profile.js, lib/render.js, scripts/context.js, scripts/suite.js, scripts/task.js, tests/project-roots-warn.test.js (new) — 新增 `warnOnce`（同一訊息每個行程只在 stderr 說一次），上述呼叫端全部傳入；hooks 與 lib/registry.js 不動（範圍 48a796a..216d217）
- skills/fankeel-land/SKILL.md, docs/02-architecture/pipeline.md, docs/90-agent/reference/documents.md, assets/station/settings-steps.js — 舊說法改為涵蓋 `cited` 與三個 `when` 條目，英文標籤跟上中文，預設完成頁不再寫成不存在的路徑（範圍 216d217..360e6e7）

**assets/station/settings-steps.js 有改（只改兩個英文字串）：離開 build 時需要再做一次 render 判決。**

done: 7 of 7 — verify 的缺陷清單逐項處理
docs-check: 本輪新增的 `gone` 已清掉；剩下的 gone 指向缺的 reports 與 99-archive（sparse checkout），另有 `documents.md:16` 指向 registry.md 的一個錨點，我沒追是否為本分支造成。

套件：`suite.js --fast` 7352 過 29 敗 @ 360e6e7a。新增 9 個測試都過；敗的名單裡 `every exported name is imported by something` 與其他幾項會在抵達檢查前就因缺 `docs/90-agent/reports` 的檔案而 ENOENT，無法用此樹證明 `moveBucket` 已清。上一輪是 28 加 1，這一輪修了那 1，數字仍是 29，代表有一項我沒找到的新敗或名單變動；單跑 tests/docs.test.js（含 trackedFiles 呼叫端那條）是過的。

沒有做的事：
- 三個實作者交的測試我沒看到它們在修改前變紅（他們自承只依讀碼寫 red-when）。
- `warnOnce` 沒有測試觸到 task.js 的 `valuesOfRecord`、`handsLines`、:1037、:1724 與 render.js 的 `projectRootOf`；這些只改了傳參。
- 這一輪沒派 per-task reviewer，也沒再派 render reviewer；缺陷來自 verify 已審過的清單，改動小，由 verify 再審。
- verify 第 6 項裡的 `lib/todo.js:176-179` 無聲退回預設頁與 `lib/stages.js:133-135` 註解，不在控制者給的七項內，沒動。

reads:
F:/ymlab/.fankeel/build/task-20261110T080238/suite.tap — 29 敗的名單，先分出哪一項是新的
tests/source.test.js — `every exported name` 在完整樹上對 `moveBucket` 的結果
lib/docs.js — `normalise` 與 `warnOnce`
scripts/record.js — 三個寫入端的 undeclaredLine
assets/station/settings-steps.js — 兩個英文字串，需要 render 判決
docs/90-agent/reference/documents.md — :16 的 registry.md 錨點 gone

```json gate
{
  "plain": {
    "done": "我派了三位 sonnet 實作者，把 verify 列的七項缺陷修好並已提交，分支現在在 commit 360e6e7a，並重跑了快速套件與 docs-check。",
    "result": "新增的 9 個測試都過，但快速套件仍是 29 敗，我沒能證明這些與本分支無關，也沒找出和上一輪名單的差異。",
    "decide": "是否回 verify 重驗：它會再跑一次套件、做 render 判決（因為 assets/station 又被改了兩個字串），並確認 29 敗的來源。",
    "risk": "三批新測試沒見過紅燈；warnOnce 有幾個呼叫點沒有測試；本輪沒有 reviewer；documents.md:16 的錨點 gone 沒追。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel-dist : 七項缺陷已修，是否回 verify 重驗？",
      "options": [
        {"label": "Go to Verify (Recommended)", "description": "回 verify：重跑套件與 docs-check，對 settings-steps.js 做 render 判決，並查清 29 敗裡有沒有新的一項。"},
        {"label": "Stay in Build", "description": "留在 build：先自己追 29 敗與上一輪名單的差異、補 warnOnce 未測的呼叫點，再回 verify。"},
        {"label": "暫停", "description": "先停在這裡，修正已提交在這個任務的分支上，尚未重驗。"}
      ]
    }
  ],
  "next": "build 第二輪完成：回 verify 重驗套件與 settings-steps 的 render 判決"
}
```
