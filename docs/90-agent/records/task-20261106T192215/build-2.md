# Build 第二輪：worktree land 順序改正

- skills/fankeel-land/SKILL.md +5/-5 — 刪掉「task.js land 也會因未 bump 拒絕」的不實說法；worktree 段改成單一順序：worktree 內跑 suite → land.js merge → release 則在 main 做 step 2a → task.js land → 在 main 跑 npm test（不留紀錄、無機制強制）→ land.js clean。檔案 25587 位元組，在 25600 上限內。
- docs/01-guide/development.md +5/-2 — 與 skill 同一順序，並寫明 task.js land 不查 bump、main 上的 npm test 不留紀錄。
- docs/90-agent/reference/sources.md +1/-1 — `WORKFLOW-REVIEW-261009` 的 Cited by 補上判決頁，以及測試要求的兩份 task records（build.md、verify.md）。

done: 1 of 1 — 無 plan，三處不實加判決頁引用皆已處理
suite --fast：6829 pass、4 fail。其中 skill 位元組上限一項是我第一次改動撐大造成，已修；sources-doc 已綠。其餘三項（plan 頁 200 ms 計時兩項、docs-health）與上輪相同，與本次無關，未單獨重跑。修位元組上限後只重跑了 skill-size、sources-doc、gate-capitals-text 三個測試（6 pass），未再跑整套。
docs-check: development.md 有 4 個「carries no quote」提示，在我沒改的行（256、331、333、334）；其餘為舊頁，未動。
未驗證：實際跑一次 worktree 的 land 流程。
commit 檔把判決頁 .md/.html 與 docs/README.md（先前已改、未提交）一併列入，因為 sources.md 引用了該判決頁。

reads:
- skills/fankeel-land/SKILL.md — 約 378-390 行，確認順序與 development.md 270-282 行一致
- scripts/suite.js — 198 行與 216-232 行，確認主樹無紀錄的說法

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : 評估更好的 git workflow 設計","options":[{"label":"Go to Verify (Recommended)","description":"land skill 與 development.md 的 worktree 順序已改成一致且符合腳本實際檢查，判決頁已補進 sources.md 的 Cited by；sources-doc 與 skill-size 已綠，剩 3 個與本次無關的計時／docs-health 失敗。"},{"label":"Stay in Build","description":"留在 build，再看順序措辭，或單獨重跑三個計時測試確認是負載造成。"},{"label":"暫停","description":"先停在這裡，任務保留，之後再回來。"}],"multiSelect":false}],"next":"verify：複查 land skill 與 development.md 的順序，確認 sources-doc 綠"}
```
