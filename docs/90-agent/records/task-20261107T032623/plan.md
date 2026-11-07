# TODO 全表盤點 — plan

docs/90-agent/plans/2026-11-07-patrol-2-index.md — 9 組，41 tasks

1. A guard 放行（2）— lib/guard.js, tests/guard-gitverb.test.js, tests/guard-split.test.js, tests/guard-mktemp.test.js
2. B await parked（5）— lib/shells.js, lib/handoff.js, scripts/await.js, hooks/agent-end.js
3. C brain build 段（3）— lib/render.js, agents/fankeel-brain.md, tests/brief*.test.js
4. D 手機頁與監控站 UI 守則（5）— docs/90-agent/reference/ui-guide.md, assets/station/mobile.*, station.css
5. E eval 回歸閘門（5）— lib/eval.js, scripts/eval.js, docs/90-agent/reports/eval-baseline.json
6. F suite 基準與並行（10）— lib/suite.js, scripts/suite.js, .fankeel/suite.json, 最長測試檔拆分
7. G station 花費與計時測試（7）— lib/live.js, lib/detail.js, lib/registry.js, tests/timing.js
8. H away 離開時間（1）— lib/registry.js:802-813, tests/away-leave.test.js
9. I TODO 整理（3）— docs/90-agent/todo/ 六條

build order: A–F、I 並行；H 先、G 後（共用 lib/registry.js）
user tasks: D5 手機畫面裁決；E3、E4 跑 eval 花額度（約 $4.5）；G7 真機 CLI 2.1.319 確認花費
constraints: 7–15 lines per plan, from map.md / CLAUDE.md / CONTRIBUTING.md / package.json
lint: clean ×9
reviewer: 9 reviewers；A、B、I clean；C 3、D 3、E 1、F 3、G 2、H 2 gaps, fixed（「新檔應標 Create:」4 條不算：plantasks.js:322-324 新檔照例列 Modify:）
intends: 九份皆無 warn

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : TODO 全表盤點 — 9 份 plan、41 個 task，要開工嗎？","multiSelect":false,"options":[{"label":"Go to Build (Recommended)","description":"核准索引 2026-11-07-patrol-2-index.md 的九份 plan：實作者全用 sonnet，H 先 G 後；F 把 drift 與 ab-build-verify 的長 run 移到 nightly tier 以達 90 秒上限；4 個 user task（手機裁決、eval 花額度約 $4.5、真機 2.1.319）放各組最後由你做。"},{"label":"Stay in Plan","description":"F 用 nightly tier 解單檔 90 秒，而不是把 drift 與 ab-build-verify 本身變快；若你要後者，留下來改 F。"},{"label":"暫停","description":"先停在這裡；next 設為「plan 已過 lint 與 reviewer，待核准後進 build」。"}]}]}
```
