docs/90-agent/plans/2026-11-12-survey-module-miss.md — 7 tasks

1. context.md 行蓋站名，`slice` 依站與檔案挑行 — lib/facts.js, scripts/context.js, tests/context-slice.test.js, tests/context-md.test.js
2. 三個注入點改用 `slice` — lib/render.js:815-905, scripts/ledger.js:479-523, tests/context-slice-inject.test.js
3. `survey.js --neighbours` 與 `--check-report` 查 `modules:` — scripts/survey.js, tests/survey-neighbours.test.js
4. `survey.js --miss` 量漏（第 1 步先查 claims 有沒有記到 implementer 改的檔） — scripts/survey.js, tests/survey-miss.test.js
5. survey 改派 opus、指標列、預算測試七站 — lib/stages.js, tests/stages.test.js, tests/survey-user-map.test.js
6. 三份技能 — skills/fankeel-survey、fankeel-audit、fankeel-design 的 SKILL.md, tests/survey-module-miss-skills.test.js
7. 文件 — docs/90-agent/reference/subagents.md:615-860, docs/01-guide/design.md, tests/context-slice-docs.test.js

constraints: 13 lines, from map.md, package.json, CONTRIBUTING.md 與測試
lint: fankeel ledger — lint: clean
reviewer: 3 gaps, 2 fixed（「三個注入點」那個任務的 require 移進 Modify 範圍；「survey 改派 opus」那個任務改寫 tests/stages.test.js:1037 寫死只有 design、plan 用 opus 的測試）；第 3 個留著並標成部分涵蓋：gate 本身擋下缺列的報告沒有任務

和設計不同的三處，都是量過之後才改的。第一，`slice` 放在新檔 `lib/facts.js`，因為 CONTRIBUTING.md:20 規定 lib/ 不可以 require scripts/。第二，`modules:` 列的格式寫在 survey 技能裡，不寫進 lib/stages.js 的模板，因為 survey 的注入區塊已經 2648/2640，測試只容許超出 30。第三，`--check-report` 現在沒有任何 gate 會呼叫它，所以改成由 survey 技能要 survey brain 寫 gate 前自己跑。

鄰居警告：skills/fankeel-design/SKILL.md 和 docs/01-guide/design.md 也被「主控模型評估：Opus 5.5 改 Fable 5.2 Medium」那個任務改著（它在 land）；skills/fankeel-survey/SKILL.md 也被「TODO 大批次 35 條」那個任務改著（它在 verify）。

commit: 計畫檔已提交，範圍 7b5b3535d..65c8298eb。

reads:
docs/90-agent/plans/2026-11-12-survey-module-miss.md — 計畫本身，每個任務附程式碼
docs/90-agent/plans/2026-11-12-survey-module-miss-design.md — 設計
lib/render.js — :827 pushContext、:891 fit
scripts/survey.js — :508 parseArgs、:569 affectedReport、:609 checkReportText
hooks/touch.js — claims 怎麼記下來，量漏那個任務第 1 步要查

```json gate
{
  "plain": {
    "done": "我把設計拆成 7 個任務，寫進計畫檔並已提交，每個任務都附了要寫的程式碼和測試；lint 結果乾淨，審查員找到 3 處問題，我修了 2 處。",
    "result": "計畫在 docs/90-agent/plans/2026-11-12-survey-module-miss.md，7 個任務都派 opus implementer。有 3 處和設計不同：slice 放進新檔 lib/facts.js；modules: 格式寫在 survey 技能裡；check-report 改由 survey brain 自己跑。",
    "decide": "要不要照這份計畫進入 build。",
    "risk": "派出去的 implementer 改的檔有沒有全記進 claims，要等 build 做到量漏那個任務才查得到；gate 本身不會擋下缺 modules: 列的報告；另外有兩個鄰居任務也在改 survey 與 design 的技能。"
  },
  "questions": [
    {
      "header": "Plan→Build",
      "question": "Plan -> Build | fankeel : survey 漏模組三步加 opus，照這份 7 個任務的計畫進 build？",
      "options": [
        {
          "label": "Go to Build — 交棒，之後全部走 Recommended (Recommended)",
          "description": "build 照計畫派 7 個 opus implementer，之後每一站都自動選 Recommended，不再停下來問你；每個 commit 只帶這個任務的檔。"
        },
        {
          "label": "Go to Build — 每站照問",
          "description": "一樣照計畫進 build，但之後每一站的 gate 都停下來問你。"
        },
        {
          "label": "Stay in Plan",
          "description": "計畫有地方要改，例如要把 check-report 接進 gate、或 modules: 改進模板，用 Other 說要改哪裡。"
        },
        {
          "label": "暫停 Plan",
          "description": "先停在 plan，計畫檔已經寫好並提交，之後再繼續。"
        }
      ],
      "multiSelect": false
    }
  ],
  "next": "照 survey 漏模組的 7 個任務計畫進 build，先做站名戳記、鄰居清單、opus 派遣與技能四件"
}
```
