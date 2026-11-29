# build — 第二批每輪注入縮減（模糊原則）

- lib/stages.js −7/+1 — 刪 ALWAYS[2] 後半句與 design、build、verify、land、survey 各一句；design 模板在檔案表後加 `costliest:` 行；survey 讀文件那句照判決留著
- lib/gatereport.js +1 — design KEYS 加 `costliest`
- tests/stages.test.js、stages-branch.test.js、gatereport.test.js、pipeline-doc.test.js — 釘死被刪句子的測試改寫，新增「五句不在、`costliest:` 在模板且排在 `proves it done:` 前」的斷言
- docs/90-agent/reference/enforcement.md — 刪五列、重編號，C11–C14 的 `lib/stages.js:<n>` 引用跟著移位
- docs/02-architecture/pipeline.md、skills/fankeel{,-design,-build,-land,-plan,-survey,-verify}/SKILL.md、skills/registry.json、improvement-brief.md、inject-segment-measure.md、claude-cookbook.md、sources.md — 副本、Not a defect 列與行號引用同步

done: 1 of 1 — 無 plan，design 檔案表所有列由一個 implementer（sonnet）做完，一個 reviewer 審過，兩個 commit（6046601d6..733c1999f 與 ..55da3cc5）
docs-check: 9 條 `moved` 留下（profile-keys.md、registry.md、subagents.md、model-3.md 的 `lib/stages.js:<n>` 引用），其中 profile-keys 在本次之前就已偏移；未再動，因為偏移量遠大於刪掉的 6 行
task-check: none（無 plan，沒有 task tier 可跑）
listed: none
reads:
lib/stages.js — 看刪句與 `costliest:` 模板行落在哪
docs/90-agent/reports/eval-before-cut-2.json — 前基線，after eval 要與它 compare
docs/90-agent/judgements/2026-11-29-inject-vague-design-cut.md — costliest 行的依據

## 過程與沒做到的

- 審查回報兩項：（一）sources.md 列出的 survey.md 紀錄在這個分支底下不存在，`sources-doc` 測試紅；（二）enforcement.md 四個行號沒移。（二）已修並重跑 enforcement 與 stages 測試，112 項全綠。（一）我裁定保留：該紀錄在 main 已有（d45058955），本分支基底較舊，合併後即綠；快速套件目前唯一紅的就是這項。
- 沒做：after eval（`eval-after-cut-2.json`）要由 controller 跑 `eval.js --all --model sonnet --runs 3` 再 `compare`；reviewer 的突變也因唯讀沒有實際跑，只靠讀碼對應。
- eval 沒有題目對應這七句，所以「同樣或更好」證明不了刪後沒變差。

```json gate
{
  "plain": {
    "done": "我刪了五句模糊的注入規則，把 design 那句換成輸出格式裡的 costliest: 一行，survey 讀文件那句留著，並同步改了測試、文件副本和行號。",
    "result": "相關測試 112 項全綠；快速套件只剩一項紅，是 main 上已有、本分支基底還沒有的 survey 紀錄，合併後會綠。",
    "decide": "你要決定是否進 verify，並由 controller 先跑 after eval 與 before 對比。",
    "risk": "after eval 還沒跑，也沒有題目測這七句；審查者的突變只靠讀碼對應，沒有實際執行；docs-check 還留 9 條 lib/stages.js 行號偏移。"
  },
  "questions": [
    {
      "header": "Build→Verify",
      "question": "Build -> Verify | fankeel : 注入縮減已改完，先跑 after eval 再進 verify 嗎？",
      "multiSelect": false,
      "options": [
        { "label": "Go to Verify (Recommended)", "description": "進 verify；請 controller 先跑 eval.js 產生 eval-after-cut-2.json 並與 before compare，verify 再檢查全套測試與突變。" },
        { "label": "Stay in Build", "description": "待決：九條 docs-check 行號偏移要不要這次就修；目前留著，因為多數在本次之前就偏了。" },
        { "label": "暫停 Build", "description": "先停；程式已 commit，after eval 尚未跑。" }
      ]
    }
  ],
  "next": "Build 完成：待跑 after eval 與 compare，再進 Verify。"
}
```
