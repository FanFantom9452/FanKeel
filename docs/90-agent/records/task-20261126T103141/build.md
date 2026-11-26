- lib/stagegate.js +15/-1 — `designReviewLine`、`gateErrors` 在 design 缺 `- design-review:` 行時推 `at: design-review`
- scripts/gate-check.js +3/-1、hooks/gate.js +5/-1 — 兩條路缺行都拒絕
- lib/flows.js、tests/fixtures/flows/gate.mmd — 兩格新檢查，圖已重生
- skills/fankeel-design/SKILL.md、agents/fankeel-reviewer.md、docs/90-agent/reference/enforcement.md — 第 8 步改派審查者、`## Design text` 段、design.5 列
- lib/stages.js、skills/registry.json、docs/02-architecture/pipeline.md、四個測試 — 審查者發現的舊「自審」字樣已改
- tests/gate-check-design-review.test.js (new) — 缺行、空行、有行、verify 不要求、hook 主 session 路徑

done: 1 of 1 — design 檔案表（無 plan）
docs-check: 未跑
task-check: none
listed: none
審查：一位 fankeel-reviewer 回 3 項；兩項（pipeline.md 與 lib/stages.js 舊字樣）已修，第三項（SKILL.md 第 8 步編號 1、5、6、7 有缺號）我裁定保留，因為改號要動 `6. **Use**` 的測試。
未驗證：指定的閘門測試共 369 項通過；全套 `node --test tests/*.test.js` 的輸出是空的，所以我不能說全套綠。審查者在沙盒裡沒能實際跑變異，只用讀的追過。
殘留：實作者暫存的 stash 項目 3940ceb3a16ec245f895debc2643e4517c1e5805（"dr-base"）還在共用的 stash 清單，需要之後清掉。

reads:
lib/stagegate.js — designReviewLine 與 gateErrors
hooks/gate.js — 主 session 路徑的 design-review problem
tests/gate-check-design-review.test.js — 新測試

```json gate
{"plain": {"done": "我派實作者做完檔案表，派一位審查者看過，並照它的兩項意見修了舊的「自審」字樣。", "result": "design 報告少了 `- design-review:` 行，gate-check.js 與 hooks/gate.js 都會拒絕；指定的 369 項閘門測試全過。", "decide": "你要決定是否進 verify。", "risk": "全套測試輸出是空的，所以沒驗證；變異沒實跑；另有一個實作者暫存的 stash 項目還在共用清單。"}, "questions": [{"header": "Build→Verify", "question": "Build -> Verify | fankeel : design reviewer for fankeel-design step 8，進 verify 嗎？", "options": [{"label": "Go to Verify (Recommended)", "description": "進 verify，由它重跑全套測試並做變異檢查；不刪任何檔。"}, {"label": "Stay in Build", "description": "留在 build，例如先把 SKILL.md 第 8 步的缺號重新編號。"}, {"label": "暫停 Build", "description": "先停在這裡，之後從 verify 接續。"}]}], "next": "從 verify 接續：重跑全套測試與變異檢查。"}
```
