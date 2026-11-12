# 建置收尾：TODO 全表盤點（七組）

- docs/90-agent/reference/subagents.md +1/-1 — lib/guard.js 引用移到 :995（docs-moved 確認行確實移動）
- docs/README.md +1/-1 — 頁數寫成 Thirty-six，與 docs/ 實際頁數一致
- tests/station-serve-docs-settings.test.js +2/-2 — docs-health 多了 flows 儲存格（docs-16），測試期望改為七格
- 以上三個檔案在 `build-commit.md` 等控制端提交；tests/skill-size.test.js 刻意不提交。

done: 七組（E、A、C、F、G、B、D）皆已回報；索引計畫本身沒有 ledger，各組計畫各有自己的 ledger。
docs-check: 1 gone 留下，其餘無需修
deferred: 見下方未驗證清單

## 套件測試

在 e6c1f1f52 加上工作樹上未提交的 skill-size 上限（4700→5300）跑 `suite.js --fast`：8126 通過、3 失敗。三個失敗的原因都不是環境問題，也不是沒查：

1. 「the index says as many pages as docs/ has」：本次建置造成。away-stops.md（away-12）新增了一頁，README 卻仍寫 Thirty-five。已修為 Thirty-six，重跑通過。
2. 「docs-health lists the project with six cells」：本次建置造成。commit 6a2380fd6（docs-16）加了 flows 儲存格，測試仍期望六格。已改為七格，重跑通過。
3. 「a held port rejects well inside 60s」：不是本次建置造成。單獨重跑 tests/fixture-start.test.js 通過（1.2 秒）；全套件並行時碰到被佔用的埠（28888 目前有站在監聽），屬負載下的不穩。

不含未提交上限時的 skill-size：HEAD 上 `skills/fankeel-retro-all/SKILL.md` 為 5242 位元組，超過 4700 的上限，所以 skill-size 會失敗。這是 group C 的改寫造成，上限調整是使用者的決定，已排入收工清單，我沒有提交。

group C 當時列的另外兩項：todo-skill-wording-b 已由 163f28c9e 修好，本次套件通過。

## docs-check

沒有 `moved` 以外需要 fixer 的發現。唯一的 `gone`：docs/90-agent/plans/2026-11-13-patrol-e-away.md:818 連到 90-agent/reference/enforcement.md。該檔存在於 docs/90-agent/reference/，是計畫頁裡引用 docs/README.md 列文字的相對連結寫法，屬 plan 頁，依規則記為判定、不改。另有 78 條無引文行號提示，非本次建置。

## 未驗證清單

- 使用者已離開，啟動程式被拒：fixture（28890）與站（28888）都沒有啟動。render 判定仍開著：group G 的 task 1、2；group B 的 task 1、3（ledger 拒絕 `complete`）；group D 新增的四個 render.json 儲存格。
- 各組預測的 mutation 都沒有實際執行，多個新測試從未看過紅。
- group G 可能留下三個 render.js 背景程序，我沒有查證也沒有終止。
- 本次未派整枝審查（whole-branch review）：各組已逐任務審過，我只跑套件與 docs-check。
- 剛修的兩處測試只重跑了 contract 與 station-serve-docs-settings（24 通過），沒有再跑全套件。

reads:
.fankeel/build/task-20261112T194201/build-g6-2026-11-13-patrol-b-station.md — B 組 render 判定待補的任務
.fankeel/build/task-20261112T194201/build-g5.md — G 組 render 與背景程序
.fankeel/build/task-20261112T194201/build-g7.md — D 組四個 render.json 儲存格
.fankeel/build/task-20261112T194201/suite.json — 套件結果

```json gate
{
  "plain": {
    "done": "七組建置全部回報；我跑了快速套件和 docs-check，修了兩個本次造成的測試失敗（README 頁數、docs-health 格數）並整理出 guard.js 引用修正。",
    "result": "套件剩一個負載下的埠測試不穩（單獨跑通過），skill-size 在 HEAD 上因 retro-all 超過 4700 而失敗，上限調整留待使用者決定。",
    "decide": "是否進入 Verify；skill-size 上限 5300 的提交由使用者在收工清單決定。",
    "risk": "因為使用者離開、程式不能啟動，所以 G 組的兩項頁面任務、B 組的兩項站頁任務與 D 組四個 render 儲存格沒有 render 判定；各組預測的 mutation 未跑，多個新測試未見紅；G 組可能留有 render.js 背景程序。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : TODO 全表盤點，建置收尾完成，進入驗證嗎？",
      "options": [
        {
          "label": "Go to Verify (Recommended)",
          "description": "進入驗證：七組已建置、套件只剩一個負載下不穩的埠測試與待決的 skill-size 上限；render 判定與 mutation 留給驗證與收工清單。"
        },
        {
          "label": "Stay in Build",
          "description": "留在建置：先補 render 判定或重跑全套件，但目前不能啟動站與 fixture，補不了。"
        },
        {
          "label": "暫停",
          "description": "暫停：保留現狀，之後再繼續。"
        }
      ]
    }
  ],
  "next": "Build 收尾完成，三個檔案已提交，等待進入 Verify"
}
```
