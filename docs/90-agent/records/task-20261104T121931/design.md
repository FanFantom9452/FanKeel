先補 gate-shape、handoff 兩個 eval 並存基準，再把十份樣板收成 `lib/stages.js` 的 `PLUGIN_PATH` 由 `lib/render.js` 渲染，最後把主 skill 與 stage skill 的敘事、量測、rationale 搬進 `docs/90-agent/reference/`，降位元組上限後重跑 eval 比對。

| file | change | dispatch |
|---|---|---|
| evals/gate-shape/、evals/handoff/ | 新案例，graders 用 tool_used＋input_match | implementer, opus |
| docs/90-agent/reports/2026-11-04-skill-slim-eval-{before,after}.{json,md} | 14 案 sonnet 各一次，每次 ≤ $1 | in-session — 一個指令迴圈，pipe 只留結果行 |
| lib/stages.js、lib/render.js、scripts/skills-check.js、tests/skills-cli.test.js、tests/brief.test.js | `PLUGIN_PATH` 單一來源；檢查改為「SKILL.md 不得含」 | implementer, opus |
| skills/fankeel-*/SKILL.md（design 除外，最後做） | 刪樣板與 context.js add 段，量測搬 reference | implementer, opus |
| skills/fankeel/SKILL.md、reference/{registry,documents,subagents}.md | 只留程序、gate、不變量、安全邊界 | implementer, opus |
| skills/*/rationale.md → reference/rationale-*.md、tests/skills.test.js、pipeline.md:1123 | 搬檔並改耦合 | implementer, opus |
| tests/skill-size.test.js | fankeel 66800→30000，其餘降到實測 | in-session — 一次編輯 |

proves it done: skill-size 的 `fankeel ≤ 30000` 現在失敗（66,714 B），完成後通過；skills-check 的「零樣板」現在失敗（10 份），完成後通過；前後 eval 無案例由通過轉失敗；`npm test` 全綠。
against the map: docs/02-architecture/pipeline.md:1123 連結 audit rationale，要改；其餘無衝突。
unverified: 一次完整 eval 的實際花費。
spec: docs/90-agent/plans/2026-11-04-skill-slim-design.md

```json gate
{"questions":[{"header":"Design→Plan","question":"Design -> Plan | fankeel : skill 文字瘦身，主 SKILL.md 只留程序與 gate","options":[{"label":"Go to Plan (Recommended)","description":"核准這個方案：先補 eval 並存基準，樣板收成 lib/stages.js 的 PLUGIN_PATH 由 render.js 渲染，再把敘事與 rationale 搬進 reference，主 skill 上限降到 30000。spec 在 docs/90-agent/plans/2026-11-04-skill-slim-design.md。"},{"label":"Stay in Design","description":"沒有未決的決定了：brain.md build 專段已決定不納入、記成 TODO。選這項代表你還有別的要改。"},{"label":"暫停","description":"先停在 design，next 設為「Go to Plan：依 skill-slim-design.md 拆任務」。"}],"multiSelect":false}],"next":"Go to Plan：依 skill-slim-design.md 拆任務"}
```
