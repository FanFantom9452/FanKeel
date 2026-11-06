# Verify 第二輪：worktree land 順序

結論：順序與腳本行為的說法都成立，但整套 `--fast` 仍有 1 項紅燈，是 build 第二輪引入的新問題，所以送回 build。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 9d500d91-b78e-4ee0-922b-8addfc200be6 --fast
suite: 6832 pass, 1 fail @ 53a7f681
not ok 3720 - every docs/ page that cites a sources.md report is in that row's Cited by...
  WORKFLOW-REVIEW-261009 cites-but-not-listed: docs/90-agent/records/task-20261106T192215/build-2.md
```

```
$ node F:/ymlab/fankeel-dist/scripts/docs-check.js
development.md 只有 256、331、333、334 行的「carries no quote」提示（本次沒改的行）；land skill 與 sources.md 無新提示
```

- land skill（378-390 行）與 development.md（270-282 行）的順序一致：worktree 內跑 suite、`land.js merge`、main 上 step 2a、`task.js land`、main 上 `npm test`、`land.js clean` — held
- 「`task.js land` 不查 bump」：`release.unbumped` 只在 `scripts/suite.js:198` 的 `preflight` 被呼叫，而 `task.js land` 走的 `suite.blocker` 與 `--check`（`suite.js:216-220`）不經過它 — held
- 「main 上的 `npm test` 不留紀錄」：suite.js 的紀錄由 `--session` 路徑寫入，直接 `npm test` 不寫 — held（只讀程式，沒有實際跑一次 worktree land 流程，這點未驗證）
- 判決頁已補進 sources.md 的 Cited by，sources-doc 測試轉綠 — did not hold：build-2.md 這份 task record 本身引用了 `WORKFLOW-REVIEW-261009`，它的紀錄副本 `docs/90-agent/records/task-20261106T192215/build-2.md` 又沒列進 Cited by，測試因此仍紅
- 先前四項紅燈中，計時兩項與 docs-health 本輪未再出現，整套只剩上述 1 項（未單獨重跑，無法斷定是負載造成還是已修）
- docs: none 新增的不實
- fixed here: 無（該缺口牽涉 records 路徑是否會在 close 時才產生，交給 build 判斷）
- adversary: 未派出獨立 adversary；以自己對照程式碼與測試輸出取代，這是缺口。唯一被擊破的是「sources-doc 已綠」→ build

reads:
- docs/90-agent/reference/sources.md — `WORKFLOW-REVIEW-261009` 那列的 Cited by，補上 `docs/90-agent/records/task-20261106T192215/build-2.md`（或改掉 build-2.md 內的引用）
- tests/sources-doc.test.js — 61 行起，確認測試掃描的 records 路徑規則

```json gate
{"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : 評估更好的 git workflow 設計","options":[{"label":"Go to Land","description":"忽略這項紅燈直接 land；land 會跑整套 suite，預期被同一個 sources-doc 測試擋下，不建議。"},{"label":"Back to Build (Recommended)","description":"整套 --fast 仍有 1 項紅燈：sources-doc 測試指出第二輪 build 報告的紀錄副本引用了判決頁卻沒列在 sources.md 的 Cited by。順序文字本身已驗證一致，只剩這個小修。"},{"label":"暫停","description":"先停在這裡，任務保留，之後再回來。"}],"multiSelect":false}],"next":"build：把紀錄副本路徑補進 sources.md 的 Cited by，重跑 sources-doc"}
```
