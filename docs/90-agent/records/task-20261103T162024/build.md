- agents/fankeel-researcher.md (new) — researcher agent，.claude-plugin/plugin.json 登記
- lib/stages.js +4/-1、agents/fankeel-brain.md、agents/fankeel-judge.md — survey、design、judge 可派 researcher
- skills/fankeel-survey/SKILL.md、skills/fankeel-design/SKILL.md — 寫明何時派
- docs/90-agent/reference/subagents.md、what-runs.md、model-choice.md、todo/model-4.md — 十六個 agent；fast 條目以 abandoned 結案
- lib/prices.js、tests/prices.test.js — Sonnet 5.5 cache read 改為 $0.10（使用者決定併入，commit 8d9ea8f4）
- docs/90-agent/judgements/（兩份判斷）、docs/README.md — 判斷紀錄與索引（commit 45b07d15）

done: 5 of 5 — ledger；另加的價格修正在計畫外，以 sonnet implementer 做、未入帳本
docs-check: 修了 1 處（subagents.md 的 stages.js:772 改 773，另兩句過時敘述補上 researcher），剩 10 處皆早於本次 build（在 BASE 就已斷）
deferred: 真實研究一次要等發版後在 verify 跑

整枝 review 找到 subagents.md 兩處過時句子，已由 fixer 修正。fast suite 結果 6262 通過、2 失敗（focus-board 的「a board added after…」與 serve 的「a process that probes a station…」）；兩者與本次改動無關，單獨重跑 focus-board、serve、prices 共 33 通過、0 失敗，判定為平行 session 干擾，不是本次的缺陷。價格修正是在 suite 啟動後才 commit，prices 測試已單獨重跑通過。

reads:
docs/90-agent/plans/2026-11-04-researcher-agent.md — 計畫的 Coverage 註明真實研究要在 verify 跑
agents/fankeel-researcher.md — verify 要實際派它一次
docs/90-agent/judgements/2026-11-03-station-prices.md — 價格修正的依據與沒能核對之處

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點","options":[{"label":"Go to Verify (Recommended)","description":"5 個 task 全部完成並 review，另併入 Sonnet 5.5 價格修正；fast suite 兩個失敗與本次無關（單獨重跑全過）。verify 要實際派 researcher 跑一次研究。"},{"label":"Stay in Build","description":"沒有待決問題；若要先把那兩個不穩的測試查清楚，可留在 build。"},{"label":"暫停","description":"next 設為：build 已完成，從 verify 開始，實際派 researcher 一次並重跑 suite。"}],"multiSelect":false}],"next":"verify：實際派 researcher 一次，重跑 suite 確認兩個不穩的測試"}
```
