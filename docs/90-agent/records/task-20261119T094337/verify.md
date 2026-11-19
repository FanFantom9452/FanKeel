# Verify：design 畫面入口關卡

結論：改動的行為都對，可以進 audit；但 pipeline.md 的 mermaid 圖沒有畫出來看過，新的 design 入口流程也沒有實機走過，這兩項我明說沒驗。

我在 worktree（`F:/ymlab/fankeel/.fankeel/worktrees/69d3790a`，head ad360a964）裡跑 `npm run test:fast`。`suite.js --fast` 在 worktree 找不到這個 session 的登記，在主目錄跑又只會測到沒有這次改動的 main，所以改用 package.json 的 `test:fast` 直接跑。

```
$ npm run test:fast   (worktree, 完整 log: scratch/verify-suite.txt)
ℹ tests 7305 / ℹ pass 7298 / ℹ fail 1
✖ tests/fixture-start.test.js:9 a held port rejects well inside 60s  (44120ms)
$ node --test tests/fixture-start.test.js
ℹ pass 2 / ℹ fail 0
```

```
$ node -e entryProblem(...) 八個案例
無 mockup 行、mockup: none、sketches 無 direction、phone no 加手機框 → 各被拒；
sketch 首行、sketches 有 direction、one、phone 390 → null（放行）
$ node scripts/design-traits.js . | grep -c mobile-web  →  0     加 --phone → 1
```

```
$ node scripts/docs-check.js
本次改到的頁面沒有新發現（pipeline.md:90/1284/1286 "carries no quote"、舊頁的 gone 都是原有的）
```

- fast suite 全綠 — 沒有完全成立：7298 過、1 敗。敗的是 `fixture-start` 的計時測試，另有其他 session 同時在跑測試、CPU 吃緊，它花了 44 秒；單獨重跑 2 過 0 敗。這個測試與本次改動無關，但我沒有再整套重跑一次。
- guard 四種拒絕與放行 — held（直接呼叫 `entryProblem` 八個案例，加上測試檔 `tests/guard-entry-lines.test.js`、`tests/guard-situation.test.js`）。
- 手機只在 `--phone` 時載入 mobile-web — held（0 比 1）。
- `mobileDeclared` 回傳寬度或 null — held（本專案回 305，寬度 ≤ 480 的頁）。
- pipeline.md 關卡 A、草圖、關卡 B 的圖 — 沒有驗畫面。render.js 畫不出 markdown；我想用 Chrome 載入 mermaid 來畫，但交棒後「啟動程式」被擋，已排入收工清單。我只用肉眼逐條讀了連線：G0、GA、S、GB 都有定義，每個節點都接得上，沒有發現語法問題。
- 新 design 入口流程實機走一遍 — 沒做。
- ledger `ranges` — 索引計畫沒有自己的 ledger，所以沒有逐任務 verifier；全部在本 session 逐項驗證。
- docs: none（本次新造成的 false 沒有）
- fixed here: none，沒有派 fixer，沒有 verify-commit 檔
- adversary: 一位 `fankeel-reviewer`，回了 5 列（suite 說得太滿、`mockupOf` 對畸形行太寬、`PHONE_FRAME` 只認一句固定句子、guard 的 catch 靜默放行、sketch 首行可跳過關卡 B）。第二位 opus 審查者全部 DROPPED：決定記錄本來就放棄由 guard 驗使用者真的被問過，手機框的觸發句與 mockup agent 用的是同一句，catch 放行是原有設計，sketch 首行放行是設計要的。第一列是證據措辭問題，我已改成上面的寫法。沒有 `→ build` 的列。

lenses：silent-failure 與 comment 兩個被列出，adversary 的結論是 silent-failure 只有上述 catch 一項（被判為原有設計）、comment 無、security 0 項。

reads:
docs/02-architecture/pipeline.md — 第 722 行起的 mermaid 圖，審查時請能畫的人實際看一次
skills/fankeel-design/direction.md — 關卡 A、B 全文，audit 對照用
hooks/guard.js — 456 行附近的 try/catch 放行路徑
lib/situation.js — `mockupOf`、`PHONE_FRAME`，審查是否要收緊
.fankeel/build/task-20261119T094337/scratch/verify-suite.txt — 完整 suite log

```json gate
{
  "plain": {
    "done": "我在 worktree 跑了 fast suite、直接呼叫 guard 的判斷函式驗四種拒絕、查手機只在 --phone 時載入，並請兩位審查者挑毛病，沒有一列留下。",
    "result": "行為都對：suite 7298 過 1 敗，敗的計時測試單獨重跑就過；docs-check 沒有新發現。",
    "decide": "是否帶著兩項沒驗證的事進 audit。",
    "risk": "pipeline.md 的 mermaid 圖我只讀過語法、沒有畫出來看；新 design 入口流程沒有實機走過；fixture-start 計時測試整套跑時曾逾時。"
  },
  "questions": [
    {
      "header": "Verify→Audit",
      "question": "Verify -> Audit | fankeel : design 畫面入口關卡，帶著圖未畫出與流程未實走兩項進 audit 嗎？",
      "options": [
        {
          "label": "Go to Audit (Recommended)",
          "description": "進 audit：行為驗證都過，沒有被推翻的列。pipeline.md 圖與實機流程這兩項在報告裡寫明沒驗，audit 與收工清單會帶著。"
        },
        {
          "label": "Stay in Verify",
          "description": "留在 verify：你來解除啟動 Chrome 的限制，我再把 mermaid 圖畫出來看一次，再回來問。"
        },
        {
          "label": "暫停",
          "description": "先停在 verify，之後再回來；報告與證據都已存在 .fankeel/build/task-20261119T094337/。"
        }
      ]
    }
  ],
  "next": "verify 完成，進 audit；mermaid 圖未畫出、入口流程未實走"
}
```
