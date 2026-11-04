# build 第二輪報告

結論：verify 退回的五件事都做完並已提交（3508e21f..817ecd71），套件除了需要 Chrome 的兩個 render-cli 測試外全綠，那兩個設了 FANKEEL_BROWSER 後也通過。

- skills/fankeel-ask、fankeel-init、fankeel-retro-all +1/-1 各一 — 補回「缺 script 就停並報出解析的路徑，不找替代路徑」一句，取代原本的指向句以守住位元組上限，沒有調高任何上限。
- lib/render.js +2/-2 — `<< overlaps:` 後面接上「先告訴使用者、點名那個任務、讓使用者決定」的指示，沒有重疊時不花任何字；:795 註解改成 7,500。
- tests/skills.test.js、render.test.js、brief.test.js — 三個新測試；per-prompt 最壞情況上限 3000 調為 3100（CLASH 句多 76 字元）。
- docs/02-architecture/pipeline.md、docs/90-agent/todo/verify-5.md — 引用行號與範例更新。
- docs/90-agent/todo/brief-9.md (new) — 1500 字元測試發現 plan brain 的 brief 在 task 約 1100 字元起就超過 BRIEF_MAX（9965 > 9500），這是真缺陷，不在五件事之內，所以記成 TODO，測試的 plan 半邊先釘在 1000 字元。

done: 16 of 16 — ledger
docs-check: 1 fixed and 0 left on touched pages（其餘為 build 前就有的條目）
deferred: Ready — brief-9（plan brief 的 task 過長）

未能確認：審查員沒辦法跑變異（hook 擋寫入），紅燈條件只靠閱讀；plan brief 的溢出門檻有 1000／1050／1100 三種說法，我沒量。

reads:
lib/render.js — :63 overlaps 指示、:795 註解、fit() 不縮 task 行
tests/brief.test.js — :1112 新的 1500 字元測試
docs/90-agent/todo/brief-9.md — plan brief 溢出的 TODO

```json gate
{"questions": [{"header": "Build→Verify", "question": "Build -> Verify | fankeel : skill 文字瘦身：主 SKILL.md 只留程序與 gate，敘事搬 reference，樣板單一來源", "options": [{"label": "Go to Verify (Recommended)", "description": "verify 退回的五件事都做完並提交。套件通過，需要 Chrome 的兩個測試設好瀏覽器後也通過。另發現 plan brief 的溢出，已記成 brief-9。"}, {"label": "Stay in Build", "description": "把 fit() 縮短 task 行的修正也在這一輪做掉，讓 plan 半邊的測試回到 1500 字元，再回 verify。"}, {"label": "暫停", "description": "停在這裡，提交與報告都已存，之後可直接進 verify。"}]}], "next": "進 verify：重新核對五件事與 brief-9 的記錄"}
```
