# plan — why.js 與 ask 分支外追問

docs/90-agent/plans/2026-11-10-why-and-followup.md — 3 tasks

1. why.js — lib/docsearch.js, scripts/why.js, tests/why.test.js
2. ask 分支外的追問與 judge.js followup — lib/askhuman.js, scripts/judge.js, tests/askhuman.test.js, tests/judge-followup.test.js
3. skills 用上 why.js 與 followup — skills/fankeel-ask/SKILL.md, skills/fankeel-survey/SKILL.md, tests/why-skills.test.js

constraints: 8 lines, from package.json, scripts/judge.js:24-40, tests/tmp.js, docs/90-agent/reference/station.md:1456 與 profile 的 commit.format
lint: fankeel ledger — lint: clean
reviewer: 3 lines — 1 fixed（Task 3 多列的兩個 Read 刪掉）；2 不算缺漏（只跑不改的測試檔，照 plan skill 不列進 Files）
groups: 一組，三個 implementer（sonnet）在同一個回應派出；Task 3 的 Consumes 提到 Task 1、2，但它只改文字，不依賴它們的程式碼
intends: none（沒有鄰居 session 的檔案重疊）

```json gate
{
  "plain": {
    "done": "我把 design 拆成 3 個 task 寫進計畫，每個 task 帶完整程式碼與測試；lint 乾淨，派 1 位 reviewer 查過，修掉 1 處 Files 不一致。",
    "result": "三個 task 的檔案互不重疊，所以 build 會在同一個回應派 3 位 sonnet implementer。",
    "decide": "是否同意這份計畫開始 build。",
    "risk": "計畫裡的程式碼還沒跑過；四詞重放與 5 秒要到 verify 才實測。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : why.js 與追問的 3 個 task，開始 build 嗎？",
      "options": [
        {
          "label": "Go to Build (Recommended)",
          "description": "照 docs/90-agent/plans/2026-11-10-why-and-followup.md 派 3 位 sonnet implementer，逐 task 審查後提交。"
        },
        {
          "label": "Stay in Plan",
          "description": "要改 task 的切法或內容（例如 Task 3 等 Task 1、2 做完再派）。"
        },
        {
          "label": "暫停",
          "description": "先停在 plan；計畫檔保留，之後從 build 接續。"
        }
      ],
      "multiSelect": false
    }
  ]
}
```
