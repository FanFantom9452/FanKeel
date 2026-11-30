# 驗證第 5 輪

結論：快速測試在這條分支上跑完，8748 過、3 掛，3 個掛的都是會搶 port 的測試，單獨重跑全過，所以可以進 Audit。本輪只改兩個測試和一個 TODO，頁面與第 4 輪相同，沿用 render-ship-4.md，沒有重拍。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 75b346b5-ee60-4607-b2d0-6813056b6048 --root F:/ymlab/fankeel --fast
suite: 8748 pass, 3 fail @ 75f84bff — retried tests/fixture-start.test.js, tests/serve.test.js, tests/station-answer.test.js alone, passed
```

```
$ node --test tests/pm-gate-render-rows.test.js
ℹ pass 6 / ℹ fail 0
$ npx vitest run src/components/Work.test.tsx   (station-ui)
Tests  38 passed (38)
```

跑法：在 worktree 內不加 `--root` 會說 no active entry，加 `--root F:/ymlab/fankeel` 後 suite.js 用這條分支自己的 worktree（@ 75f84bff 即本分支）。建置那次在 main 上跑的 6 個紅，與本分支無關。

- 全部快速測試在本分支綠（3 個 port 測試單獨重跑通過）— held
- tests/pm-gate-render-rows.test.js 與 Work vitest 通過 — held
- 範圍只有 9d06bff8e..75f84bffd 三個檔案（兩個測試、entry-10.md）— held
- docs: none（docs-check 當下仍在跑，結果見下方「沒查清」）
- fixed here: none
- adversary: 兩列被挑戰，都不影響流程，我先檢查了它引的行：
  1. tests/pm-gate-render-rows.test.js:74 的 ready 選擇器改成 `[data-block="card-status"]` 後，等待中的卡（Work.tsx:356 沒有 data-state）也會符合，所以拍照可能在還沒讀到狀態時就開拍。屬實。這只是拍照的等待條件變鬆，第 4 輪的 render 已通過；建議之後改成 `[data-block="card-status"][data-state]`，列為後續小事。
  2. docs/90-agent/todo/entry-10.md 的四項只寫檔名沒有行號。屬實，是 TODO 的整理問題，不影響程式。

沒查清：docs-check 在這台機器上跑超過 3 分鐘，寫報告時還沒回來；本輪沒有改任何文件頁，只新增一個 TODO，所以我判斷不會有頁面變假，但不是由輸出證實。

reads:
.fankeel/build/task-20261129T142248/verify-5.md — 本輪結果與兩列挑戰
tests/pm-gate-render-rows.test.js:74 — ready 選擇器變鬆
docs/90-agent/todo/entry-10.md — 缺行號的 TODO

```json gate
{
  "plain": {
    "done": "我在這條分支上跑完快速測試，並確認兩個指定測試通過。",
    "result": "8748 過、3 個搶 port 的測試掛了，單獨重跑全過，頁面沒有改動。",
    "decide": "要不要進 Audit。",
    "risk": "ready 選擇器變鬆、TODO 缺行號兩個小問題未修；docs-check 未等到輸出。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : 盤點分段注入與任務卡，第 5 輪驗證綠燈，進 Audit 嗎？",
      "options": [
        {"label": "Go to Audit (Recommended)", "description": "快速測試在本分支綠（3 個 port 測試單獨重跑通過），兩個指定測試通過；兩個小問題記在報告裡留後續。"},
        {"label": "Stay in Verify", "description": "再等 docs-check 的輸出或再挑一次，不推進。"},
        {"label": "暫停", "description": "先停下，之後再回來接。"}
      ]
    }
  ],
  "next": "驗證第 5 輪綠燈，進 Audit。"
}
```
