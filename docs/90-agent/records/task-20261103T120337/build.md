# Build 收尾報告：前端設計 角色分畫面少點擊

七個任務全部完成並各自審查過；收尾時跑了快速測試、整支分支審查與 docs-check，並修了它們找出的問題。

- skills/fankeel-design/SKILL.md、design-guide.md、agents/fankeel-mockup.md — 設計先畫角色流程；新增 Operate 規則；mockup 標 data-roles 並畫極端資料；使用者在設計關卡選重構規模（refine／重排畫面／換 shell 或導覽），流程表多一欄畫面異動。
- lib/layout.js、scripts/render.js — render.js --layout 量測溢出；收尾修正：垂直方向的省略號不再掩蓋截斷，只有 line-clamp 才算，並取消不必要的匯出。
- lib/stages.js、skills/registry.json、docs/90-agent/reference/enforcement.md — survey 規則縮短以符合提示字數上限，註冊表重新產生。
- skills/fankeel-build、fankeel-verify SKILL.md — render reviewer 的派工句子補上 users.md；docs-moved 修正被行號位移影響的引用。
- 測試：新增 y 軸省略號與 line-clamp、render reviewer 整句釘住、設計規模與 shell 句子的測試。

done: 7 of 7 — ledger；收尾修正另記為 fix 輪（0fcbdb27..ededf6f6、ededf6f6..b73e96f3）。
docs-check: 已用 docs-moved 修掉 29 處，本次範圍內無剩餘；剩下的 gone／moved 都是本次之前就存在的歷史引用（guard.js、registry.js、tour-record.js、rationale.md、model-3.md）。
快速測試：最後一輪 6256 通過、2 失敗；其中 registry.json 已在之後重新產生並提交（該測試單獨跑通過）。尚未再跑一次完整快速測試確認。

未解決（請決定）：測試「the index says as many pages as docs/ has」仍紅。原因是本次新增了 docs/02-architecture/users.md，docs/README.md 的頁數句要改成「Twenty-nine pages」類的說法。我沒改它，因為 docs/README.md 目前還帶著鄰近 session 未提交的索引列，由我提交會把它們一併帶進去。請在 verify 或 land 前順手修。

未檢查：整支分支審查者沒有實際跑測試或瀏覽器；--layout 的真實頁面截圖由 @slow 測試覆蓋，快速測試不含。收尾修正的各輪沒有再派第二位審查者，只有我讀 diff 與實作者跑測試。

reads:
docs/90-agent/plans/2026-11-03-saas-user-map-design.md — 規格與完成標準，verify 要逐項對照
skills/fankeel-design/SKILL.md — 使用者地圖、規模選擇與流程表的最終文字
lib/layout.js — 溢出量測與 y 軸截斷判定
agents/fankeel-render-reviewer.md — 讀 data-roles 與 layout 的規則
docs/README.md — 頁數句尚未更新

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 前端設計：角色分畫面少點擊","options":[{"label":"Go to Verify (Recommended)","description":"七個任務與收尾修正都已提交；進入 verify 對照規格完成標準，並順手修 docs/README.md 的頁數句（目前頁數測試仍紅）。"},{"label":"Stay in Build","description":"先修 docs/README.md 頁數句並再跑一次完整快速測試，確認沒有殘留失敗，再進 verify。"},{"label":"暫停","description":"停在這裡，之後再回來；ledger 已記錄 7 of 7 與各輪修正。"}]}],"next":"Verify：對照規格完成標準，並修 docs/README.md 頁數句"}
```
