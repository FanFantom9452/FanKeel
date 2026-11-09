- lib/title.js +24/-6 — versionFor 只採與目前 session 同一個 Claude Code build 的 `agent-*.prefix.json`（`state.buildVersion` 對 transcript 的 `version`），沒有就只寫別名
- scripts/judge.js +16/-2 — `--transcript` 時 `model:` 與索引列取 transcript 的 `message.model`（如 `fable 5.2`），讀不到才用 `--model`
- lib/prices.js +5/-1 — 新增 `claude-fable-5-2`：8／40／0.2／10／16
- docs/90-agent/reference/subagents.md +5/-4 — 成本句改 5.2，標題版本來源同步
- tests/title.test.js、tests/prices.test.js、tests/judge.test.js、tests/spend.test.js — 新增跨 build、跨家族、5.2 價格、判官真版本案例；spend 的家族估價預期從 10 改為 8（因為最新的 fable 列變成 5.2）

done: 5 of 5 — 無 plan，依設計的檔案表；實作由本 brain 在 worktree 直接完成，未派 implementer，也未派 reviewer
docs-check: clean（本次改動的頁面沒有新發現；其餘為既有的 todo 連結）
suite: fast 7303 pass、2 fail；其中 spend 估價測試已修（單測 15 pass），另一個 `sources-doc`（TODO-PATROL-261109 引用兩頁未列入 Cited by）與本次改動無關，是既有紅燈
deferred: 判決紀錄 fable-52-opus-nerf 的歸檔——檔案是 main 樹裡未追蹤的 `docs/90-agent/judgements/2026-11-09-fable-52-opus-nerf.md/.html`，不在 worktree，需由 controller 在 main 提交；我另留了暫存檔 `.fankeel/fix-title-tmp.js`（因刪除被安全檢查擋下），請人工刪除

reads:
F:/ymlab/fankeel/.fankeel/worktrees/74139e7c/lib/title.js — versionFor 與 sessionBuild
F:/ymlab/fankeel/.fankeel/worktrees/74139e7c/scripts/judge.js — modelFromTranscript
F:/ymlab/fankeel/.fankeel/worktrees/74139e7c/tests/title.test.js — 新增的同 build／跨 build 案例

```json gate
{"plain":{"done":"標題改讀同 build 的 prefix.json 真版本，判決紀錄改寫 transcript 的真版本，價格表加入 Fable 5.2，相關文件與測試已更新並提交。","result":"快速測試 7303 通過；兩個失敗中，spend 估價測試已改正，另一個 sources-doc 是與本次無關的既有紅燈。","decide":"是否進入 verify，並決定如何處理 fable-52-opus-nerf 判決檔的歸檔。","risk":"我沒有派 reviewer 審這次改動；判決檔仍在 main 樹未追蹤；暫存檔 .fankeel/fix-title-tmp.js 待人工刪除；同 build 內別名不換版是推論。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 模型真版本已實作並提交，進入 verify？","multiSelect":false,"options":[{"label":"Go to Verify (Recommended)","description":"進 verify 驗證三項證明（標題不顯示過期版本、判官寫 fable 5.2、rateFor 精確命中 5.2），並請 reviewer 補審。"},{"label":"Stay in Build","description":"留在 build，先補派 reviewer 審這次改動，或先把判決檔歸檔提交。"},{"label":"暫停","description":"next 設為：build 已完成，等確認後進 verify。"}]}],"next":"確認後進 verify：驗證標題真版本、judge 真版本、5.2 價格"}
```
