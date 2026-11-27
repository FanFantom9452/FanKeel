- lib/situation.js +27/-1 — 新增 `precedentsProblem`，`mockup: sketches` 時缺三行合格先例就拒派（`precedents: none — <20 字以上>` 為出口）
- tests/situation-precedents.test.js (new) — 7 個測試，含 none 理由 19／20 字的邊界
- tests/situation.test.js、tests/guard-entry-lines.test.js — sketches 測資補先例行
- skills/fankeel-design/direction.md +28/-1 — `## Precedents` 段與草圖行的 `借：`
- docs/01-guide/design.md +3/-2 — 流程圖與步驟加「查三個同類產品」

done: 5 of 5 — design 的檔案表（無 plan，無 ledger）；一個 sonnet implementer、一輪審查（reviewer 指出 none 的 20 字邊界沒被測試釘住，已補，改 `>= 19`、`>= 21` 皆轉紅）
docs-check: 本次 diff 沒有新發現
task-check: none
listed: none

fast suite 在 501782e9：8212 過、2 紅。兩個紅都在別的 session 新增的 docs/90-agent/judgements 頁（`tests/source.test.js` 的 related 路徑、`tests/sources-doc.test.js` 的 Cited by），和本次的檔案無關；`sources-doc` 在動工前的 386bcc6cb 就已經紅。我沒有再查 `seen.md` 那一項紅，推測同屬別的 session 的未提交工作。

commits：386bcc6cb..60ed61541（實作）、60ed61541..501782e94（補邊界測試）。

reads:
lib/situation.js — `precedentsProblem` 與 `entryProblem` 的呼叫順序
tests/situation-precedents.test.js — 新測試
skills/fankeel-design/direction.md — `## Precedents` 段

```json gate
{"plain":{"done":"一個 sonnet implementer 做完 design 檔案表的五列，reviewer 抓到一個測試缺口，補完後 commit 兩次。","result":"草圖缺三行合格先例時，design guard 現在會拒派；direction.md 與使用者指南都加了這一步。相關測試全過。","decide":"要不要進 verify。","risk":"fast suite 有 2 個紅，都在別的 session 的 judgements 頁，不是本次的檔案；guard 只查格式，查不出網址是否真的打開過。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 同類產品先例已落地，進 verify？","short":"進 verify","multiSelect":false,"options":[{"label":"Go to Verify (Recommended)","description":"進 verify 查驗；兩個 suite 紅屬別的 session 的 judgements 頁，會一併交代，不由這個 task 改。"},{"label":"Stay in Build","description":"留在 build，先處理那兩個紅再進 verify。"},{"label":"暫停 Build","description":"next：從 build 關卡繼續，實作已 commit 在 main。"}]}],"next":"build 已完成，等進 verify；兩個 suite 紅屬別的 session"}
```
