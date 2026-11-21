# Verify 報告：TODO 全表盤點

結論：fast suite 是紅的（10 項失敗），所以不能進 Land，要回 Build。I 組、render 審查、9 個舊頁刪除都沒做，這裡列為缺口，不算通過。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session feff56b7-4bed-4cdb-9176-2857e1ecd490 --fast
suite: 7429 pass, 10 fail @ 1456b0b1 — still red: tests/contract.test.js, tests/docs.test.js, tests/pane.test.js, tests/seen.test.js, tests/skills-cli.test.js, tests/source.test.js, tests/station-doc.test.js, tests/todo-gap-wording-b.test.js, tests/todo-skill-wording-a.test.js
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
  bare-code: docs/90-agent/todo/wait-2.md:21  "930c6db1" stands where its name should be  [todo]
```
（docs-check 只印出最後幾行，我只看了尾端這一筆，沒有看完整份輸出。）

- 7 條 TODO 已關、25 個 task 已 commit — 沒重新核對每條，只確認工作樹裡沒有未 commit 的原始碼改動（git status 只剩 profile、證據檔與 todo 檔）。
- 套件全綠 — did not hold：10 項失敗，suite.tap 裡的名稱包含「the index says as many pages as docs/ has」、「station.md describes the four-page layout and no longer the classic look」、「every exported name is imported by something」、「this repository's own tree passes its own gate」、「TikTok rows … tiktok-sources.md is gone」、「skills/fankeel-build/SKILL.md:663 states 對象｜狀態…」、「the TODO head counts what lib/todo.js counts」、「the lifetime table names every ignored path」、「no frontmatter key nothing reads carries a repository path」。其中幾項疑似與工作樹的未追蹤檔（tiktok-sources.md、plan-5.md、station-ui-14.md）或 neighbour 的改動有關，我沒逐項分辨哪些是本任務造成。
- 9 個舊頁刪除 — did not hold：`station-ui/src/components/` 裡 Projects、Sessions、Settings 的 .tsx、.css、.test.tsx 都還在，原因是刪檔被 hook 擋下，已開 plan-5。
- I 組（搬 Projects.css 規則、刪沒人用的 export） — 沒做，缺口。
- render 審查（B、C、D、E、K、F task 1） — 沒拍，缺口；啟動 station 被擋，所以畫面沒有實機證據。
- ledger 範圍 — a、f、g、h 組的 `ranges` 都說列之間不重疊；f 組兩列範圍有一列是單一 commit（`69d67510e8..69d67510e8`），沒再細驗。
- 逐 task verifier 與 adversary — 沒派。因為套件已紅、缺口已明，再派只會證明同一件事；若回 Build 修好後再驗，再派。
- docs: 套件失敗列出 station.md 的四頁描述與 docs 索引頁數測試，build 報告也說 station.md 約 36 筆行號位移；這些屬 skills 與 code 範圍的測試，歸 Build，沒在這裡改。
- fixed here: none（沒有 fixer，沒有 verify-commit 檔）
- adversary: 沒派；沒有被它推翻的項目，但這代表「沒檢查」，不代表通過。

reads:
.fankeel/build/task-20261120T223132/suite.tap — 10 個失敗測試的名稱與訊息
docs/90-agent/todo/plan-5.md — 刪檔被擋的原因與要做的修法
docs/90-agent/plans/2026-11-21-todo-patrol-i-dead-code.md — 還沒做的 I 組
.fankeel/build/task-20261120T223132/build.md — 上一階段報告與缺口清單

```json gate
{
  "plain": {
    "done": "我跑了 fast suite 與 docs-check，核對了工作樹和舊頁檔案是否還在。",
    "result": "suite 有 10 項失敗，舊頁 9 個檔還在，I 組與 render 審查沒做。",
    "decide": "要回 Build 修紅的測試，還是接受缺口直接進 Land。",
    "risk": "因為沒派 verifier 與 adversary，也沒看畫面，B、C、D、E、K 的畫面完全沒有實機證據。"
  },
  "questions": [
    {
      "header": "Verify→Land",
      "question": "Verify -> Land | fankeel : TODO 全表盤點，suite 紅 10 項、I 組與 render 審查未做，要怎麼走？",
      "options": [
        {"label": "Back to Build (Recommended)", "description": "套件紅 10 項，直接 Land 會帶紅進主線；回 build 修測試並補 I 組。"},
        {"label": "Stay in Verify", "description": "留在 verify，等你解除刪檔與啟動 station 的限制後補拍畫面再驗。"},
        {"label": "Go to Land", "description": "忽略紅燈直接收工；舊頁刪除、I 組、render 審查全進收工清單，land 會跑整份套件並可能在那裡被擋。"},
        {"label": "暫停", "description": "先停在 verify，等你解除刪檔與啟動 station 的限制或決定怎麼處理紅燈。"}
      ]
    }
  ],
  "next": "回 Build 修 10 項紅測試，I 組與 render 審查仍是缺口"
}
```
