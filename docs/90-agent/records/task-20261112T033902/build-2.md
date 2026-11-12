- skills/fankeel-survey/SKILL.md -1356 位元組 (27808→26452，上限 26600) — 刪重複敘述，`--neighbours`、`modules:` 範本、`--check-report` 都留著
- skills/fankeel-audit/SKILL.md -1191 (21404→20213，上限 20600) — 同上，`--miss` 規則留著
- skills/fankeel-design/SKILL.md -286 (18059→17773，上限 17900) — 刪一段通用建議；驗證時只看到 survey 超標，audit 與 design 也超標，一併修
- docs/90-agent/plans/2026-11-12-survey-module-miss-design.md +1/-1 — `judgement:` 移進內文；`slice` 改寫為在 lib/facts.js
- lib/render.js +1 — 註解改為 brief 內嵌這一站的 slice

done: 8 of 8 — 驗證退回的 4 項皆已修；選配的 carry.js hook 測試未做
docs-check: 未另跑；只動 .md 與一行註解
suite: `suite.js --fast` 7822 通過、1 失敗（既有的 todo-check「this project's own TODO.md is an index」，依指示不動）
未檢查：hooks/carry.js 的 `facts:` 行測試；FANKEEL_BROWSER 未設定

reads:
.fankeel/build/task-20261112T033902/suite.tap — 快速套件完整輸出
skills/fankeel-survey/SKILL.md — 刪減後確認三條規則仍在

```json gate
{"plain":{"done":"修好驗證退回的四項：survey、audit、design 三個 skill 縮到上限內，設計頁的 judgement 連結移到內文並更正 slice 的位置，render.js 註解更新。","result":"快速套件 7822 通過，只剩依指示保留的既有失敗（TODO.md 索引測試）。","decide":"是否進入 verify 重驗；選配的 carry.js hook 文字測試未做。","risk":"audit 與 design 也超標是本次才發現，已一併縮；carry.js 的 facts 行沒有測試；FANKEEL_BROWSER 未設。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : survey 漏模組，退回修正已完成，進入驗證？","options":[{"label":"Go to Verify (Recommended)","description":"三項退回修正與兩個額外超標的 skill 都已處理，快速套件只剩既有的一項失敗，交給 verify 重驗。"},{"label":"Stay in Build","description":"先補選配的 hooks/carry.js 測試（確認只帶 facts 路徑與數量，不帶事實內文），再重驗。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}]}],"next":"Build 退回修正完成，快速套件僅剩既有失敗；等待是否進入 Verify。"}
```
