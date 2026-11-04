docs/90-agent/plans/2026-11-04-skill-slim.md — 15 tasks（commit f341afee）

1. eval 案例 gate-shape 與 handoff — evals/gate-shape/、evals/handoff/
2. before 基準 — docs/90-agent/reports/2026-11-04-skill-slim-eval-before.{json,md}（in-session）
3. PLUGIN_PATH 單一來源 — lib/stages.js、lib/render.js、skills/fankeel/SKILL.md（## Script paths）
4. 瘦身 ask、init、retro-all
5. audit 瘦身＋rationale 搬 reference
6. build 瘦身＋rationale 搬 reference
7. plan 瘦身＋rationale 搬 reference
8. 舊 rationale 連結改過去、測試收緊
9. survey、verify 瘦身，量測搬 subagents.md
10. 主 skill 敘事抄進 reference（等 task-20261104T110310）
11. 主 skill 刪到 30000 以下（同上）
12. land 瘦身（同上）
13. design 瘦身（等 task-20261104T110354）
14. skills-check 禁止樣板、byte 上限降到實測、完整 npm test
15. after 基準與比對（in-session）

constraints: 14 lines, from map.md
lint: fankeel ledger — lint: clean
reviewer: 6 gaps, fixed
intends: warn — 提煉 71 個設計 skill（@ build）也寫 skills/fankeel-design/SKILL.md，Task 13 第一步等它 land

```json gate
{"questions":[{"header":"Plan→Build","question":"Plan -> Build | fankeel : skill 文字瘦身，主 SKILL.md 只留程序與 gate","options":[{"label":"Go to Build (Recommended)","description":"核准這 15 個 task 並開始 build：eval 與基準先做，Task 10-13 遇到上游未 land 就以 BLOCKED 停下。Task 3 會暫時把主 skill 上限提到 67100，Task 14 再降到 30000。"},{"label":"Stay in Plan","description":"沒有未決的決定了：PLUGIN_PATH 落點已由你選定，reviewer 的 6 處都已修正。選這項代表你還有別的要改。"},{"label":"暫停","description":"先停在 plan，next 設為「Go to Build：從 Task 1 eval 案例開始」。"}],"multiSelect":false}],"next":"Go to Build：從 Task 1 eval 案例開始"}
```
