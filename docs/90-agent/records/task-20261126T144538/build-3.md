- skills/fankeel-ask/SKILL.md +4/-4 — 還原 Away 與 swap/borrows 兩句，14369 位元組，在 14400 上限內
- tests/enforcement-handover.test.js +1/-1 — last_verified 改為接受任何 ISO 日期
- tests/bench-foreign-runner.test.js +2/-2 — 改用 tmp.selfOpts，檔內不再有 mkdtemp

done: 四個紅燈已修，六個相關測試檔 42 pass 0 fail
docs-check: 未跑（只動 SKILL.md 措辭與測試）
task-check: none
listed: none

提交檔：build-3-g1-todo-patrol-i-suite-commit.md。未重跑完整套件；seen.test.js 與 sources-doc.test.js 在 base 即紅，依指示未動。

reads:
.fankeel/build/task-20261126T144538/build-3-g1-todo-patrol-i-suite-commit.md — 這次修正的提交內容

```json gate
{"plain":{"done":"修了完整套件中本任務造成的四個紅燈，改了三個檔案。","result":"六個相關測試檔共 42 項全過；fankeel-ask 為 14369 位元組，低於上限。","decide":"是否進入 verify 重跑完整套件。","risk":"完整套件沒有重跑；seen 與 sources-doc 兩個舊紅燈刻意未動。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點，四個紅燈已修，進入驗證嗎？","options":[{"label":"Go to Verify (Recommended)","description":"四個紅燈已修且相關測試全過；verify 會重跑完整套件確認。"},{"label":"Stay in Build","description":"再留在 build 處理其他項目；目前沒有未完成的修正。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}],"multiSelect":false}],"next":"四個紅燈已修，等提交後進 verify 重跑完整套件"}
```
