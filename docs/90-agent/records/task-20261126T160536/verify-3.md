# Verify 第三輪報告 · gate 圖真實測試四問題

結論：這輪修正可以出貨，建議進 audit。render reviewer 判 `ship`，快速測試的 4 個紅燈與上一輪相同、都不是這條分支造成；對手只擊破兩條低嚴重度的發現（一行 `console.error` 太吵、一則註解說過頭），不影響使用者看到的結果。使用者已說「標題可讀比較重要，照 86% 就好」，所以 412 寬起始 86% 加往右滑提示的取捨已被接受，不再是待決事項。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 960fee83-c9aa-4f7f-882d-da21686deba5 --fast --root F:/ymlab/fankeel
suite: 8020 pass, 4 fail @ e2abe704 — still red: tests/enforcement-handover.test.js, tests/skill-size.test.js, tests/source.test.js, tests/tmp.test.js
```

```
$ cd station-ui && npx vitest run
Test Files  1 failed | 49 passed (50)   Tests  1 failed | 1208 passed (1209)
FAIL src/components/Shell.test.tsx > the bar is 56px, and every control in it is a 44px target
```

- 4 個紅測試不是這條分支造成 — held。與第二輪完全相同；`fixture-start` 單獨重跑通過。
- vitest 的 `Shell.test.tsx` 一個失敗 — held 為既有問題：我在主工作區（`F:/ymlab/fankeel/station-ui`）同樣跑，同樣紅；這條分支沒改 `Shell`（`git diff --stat main...HEAD -- station-ui` 只有 Board、GatePage 與其測試、`board.ts`）。
- 起始縮放 `READ` 0.86（組名 12.04px）— held。對手沒擊破；build 已對它做突變、測試轉紅。
- `.bd-view` 的 `user-select: none` — held，對手沒擊破。
- `assets/station-v2/app.js`、`app.css` 含這次改動 — held，對手抽查確認。
- render 1600 寬與 412 寬 — held：render reviewer 回 `disposition: ship`、`quality: polish`；412 寬標題可讀、觸控提示一行、沒有重疊或溢出，1600 寬仍是滑鼠說法。
- 流程走查：F1「點組」沒有被驅動；F2、F3 沒有對應 verify/build 關卡的 fixture。這是覆蓋缺口，不是缺陷。
- security 透鏡 — 對手沒找到問題（0 件）。
- docs: none。`docs-check` 只列舊的 bare-code 項目（如 `docs/90-agent/todo/wait-2.md:21`），都不是這條分支造成。`tests/sources-doc.test.js` 紅，原因是別的任務的 `records/task-20261126T085711/card.md`。
- fixed here: 無（沒有派 fixer，沒有 commit file）。
- adversary: 1 個 sonnet，與 render reviewer 同一個 workflow，擊破兩條 → build（低），我已自己開檔核對，兩條都成立，都是低嚴重度：
  1. `lib/board.js:140` 的 `console.error('board: pele did not draw — …')` 在每次畫流程圖、每個 mermaid 檢視都會印，測試也會噴 stderr → build（低、可選）。
  2. `station-ui/src/components/Board.tsx:23` 的註解說窄螢幕換成往右滑提示是因為板子放不進框，但實際 520px 以下一律顯示「往右滑看更多」，小板子放得下時提示就不準（`Board.tsx:286`）→ build（低、可選）。
- 沒派第二位確認者，因為兩條我都已讀原始碼確認。

沒查到的事：shell 標頭的 tap 間距（a11y）沒有 base 可比；拖曳後選字只靠截圖判斷；`Shell.test.tsx` 的紅燈我只確認主工作區同樣紅，沒查它在主線何時開始紅。worktree 的 `station-ui/node_modules` 目錄連結已在收工清單。

範圍帳本：本輪是修正，沒有計畫帳本，沒有 `ledger.js ranges` 的列，所以沒有逐任務 verifier；對手與 render reviewer 讀的範圍是 `37131d35c~1..7b89cdb71`。

reads:
lib/board.js — 140 行 `console.error` 噪音（可選修）
station-ui/src/components/Board.tsx — 23 行註解與 286 行提示條件
station-ui/src/lib/board.ts — `READ` 0.86
.fankeel/build/task-20261126T160536/verify-3.md — 本報告

```json gate
{
  "plain": {
    "done": "我跑了快速測試（8020 過、4 失敗）、vitest、docs-check，並用 1 個 workflow 派了 1 個對手與 1 個 render reviewer，兩個都在 sonnet 上。",
    "result": "render reviewer 判 ship，412 寬標題 12px 可讀、提示一行；4 個紅測試與 vitest 的 Shell 失敗都不是這條分支造成；對手只擊破兩條低嚴重度的發現。",
    "decide": "你要決定現在進 audit，還是退回 build 修那兩條低嚴重度的發現（一行 console.error 太吵、一則註解說過頭）。",
    "risk": "shell 標頭的 tap 間距沒有 base 可比；拖曳選字只靠截圖；兩條低嚴重度發現不修就會帶進 audit。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : gate 圖真實測試四問題，render 判 ship，兩條低嚴重度發現要不要先修？",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit；412 寬 86% 加滑動提示你已接受，兩條低嚴重度發現（console.error 太吵、註解說過頭）留給 audit 一併看。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify，補看 Shell.test.tsx 在主線何時開始紅，或再拍一次 base 比對 tap 間距。"
        },
        {
          "label": "Back to Build",
          "description": "退回 build 修兩條低嚴重度發現，修完要再 verify 一輪；細節在報告的 adversary 一行。"
        },
        {
          "label": "暫停 Verify",
          "description": "先停在這裡，之後回來決定。"
        }
      ]
    }
  ],
  "next": "verify 第三輪完成，render 判 ship，兩條低嚴重度發現待你決定進 audit 或退回 build"
}
```
