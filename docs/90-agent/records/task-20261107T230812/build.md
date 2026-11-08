# Build：TODO 全表盤點 11-08 (2)——完成，只剩 D 組要使用者實測一步

- A 組（gate 頁與手機答題單）6/6：進了 main，兩次 render 審查 `ship / ship`。
- B 組（board）9/9：進了 main，經過五輪 render 審查，最後 `ship / ship`。過程中修掉了：總覽字太小（現在 80% 起手）、手機工具列被切、「›」徽章在選取工具按不下去、類別圖示壓住標籤、徽章蓋住圖示、縮放條蓋住圖。
- C 組（skill 瘦身）2/2：`CAPS.fankeel` 降到 38000。
- D 組 4/5：第 5 項是 statusLine 實測，使用者說留到最後，步驟在下面。
- E 組 9/9：照使用者的規則只切「單獨跑也超過 90 秒」的檔，也就是四個 `bench-role-*`（切成 3、2、2、3 份）和 `task-render-gate`（切成 2 份）；`serve.test.js` 的 3 秒檢查改成相對裸 node 行程。其餘「只在整套裡超過 90 秒」的檔沒拆，已在 `test-19` 逐檔寫明是負載造成的，附秒數。

整套跑了三次（711、841、810 秒，旁邊有 39 到 86 個其他 node 行程），每次 5 到 6 個紅，換一批、單獨重跑全綠，都是負載造成的逾時；沒有一個追到這個 build 的改動。「4 分鐘內、三次連綠」的目標沒有達成，`test-19` 因此維持開著並改寫了「剩下的」；這是記在 ledger 的一條 ruling，不是通過。`tests/brief.test.js` 在 main 上全綠（83 過），之前看到的 9503 字是 worktree 路徑較長造成的，不是內容問題。

這個 build 自己弄紅的 23 個測試已修（gate 題幹規則的 fixture 與文件引文、規則長度預算、registry.json、gate-tab、兩個 TODO 的描述、sources.md 兩列）。`docs-check` 在本輪範圍的 station.md 引文已修，剩下的是這個 build 以前就有的長句與 bare-code 項。

還沒做、留給 verify：
- 手機「細節」按鈕的 click 分支（`assets/station/mobile.js` 約 2227 行）沒有 click 測試，也沒在真瀏覽器按過；請 verify 真的按一次。fixture 的 gate 選項沒有說明文字，`.gc` 談話卡表單也沒 fixture，兩者都沒拍到。
- 手機 80% 總覽圖右側節點要平移才看得到，審查認為可加一行提示；這是 polish，尚未排進 TODO。
- 整套在負載下不穩（上面三次的紅都不同），`test-19` 在追。

hands: 5

D 組任務 5 要使用者在新終端機自己跑的步驟（只在 hook 記錄報告 `## 判定` 最後一行是 `statusline 待量：見下一節。` 時才需要；請 controller 先確認）：
1. 準備探針：`D=$(mktemp -d) && DW=$(cygpath -m "$D")`，在 `$D/dump.js` 寫入讀 stdin 並把 `context_window`、`model`、`transcript_path` 追加進 `status.jsonl` 的小腳本，並在 `$D/settings.json` 寫入 `{"statusLine":{"type":"command","command":"node $DW/dump.js $DW/status.jsonl"}}`（完整腳本見 `docs/90-agent/plans/2026-11-08-patrol2-d-docs.md` 的任務 5 步驟 2）。
2. 在新終端機執行：`cd $DW && env -u CLAUDE_CODE_CHILD_SESSION claude --model haiku --settings $DW/settings.json`。
3. 送 `say ok`，等回覆，再送 `now name three colours, one word each`，等回覆，輸入 `/exit`，告訴 controller「done」。
4. controller 讀 `status.jsonl` 與它指到的 transcript，把結果追加進 `docs/90-agent/reports/2026-11-08-hook-usage-payload.md`，改寫 `結論：` 行，並用 `todo.js done` 關掉 `station-81`。

done: 31 of 31 — 五份 ledger 為 A 6/6、B 9/9、C 2/2、D 4/5（另 1 項是 `user` 任務）、E 9/9
docs-check: 本輪範圍已清，剩下是更早就有的長句與 bare-code
deferred: 手機總覽「還有更多」提示——polish，未建 TODO

reads:
- .fankeel/build/task-20261107T230812/render-b.txt — B 組最後的 render 結論
- docs/90-agent/todo/test-19.md — 三次整套的數字與負載造成的慢檔清單
- assets/station/mobile.js — 約 2227 行手機「細節」按鈕的 click 分支，請真的按一次
- docs/90-agent/plans/2026-11-08-patrol2-d-docs.md — 任務 5 的探針步驟全文

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點 11-08 (2)，進驗證前要先做 statusLine 實測嗎？","options":[{"label":"Go to Verify (Recommended)","description":"31 個任務除了要你實測的那一項都在 main 上；verify 會再按一次手機「細節」按鈕，statusLine 實測留到驗證後或之後的 session 再做。"},{"label":"Stay in Build","description":"先照上面的步驟在新終端機跑 statusLine 探針，回報 done 後我把結果寫進報告並關掉 statusLine 用量那條 TODO，再進 verify。"},{"label":"Back to Plan","description":"如果要重新處理整套「4 分鐘內三次連綠」的目標，就回 plan 重寫 E 組；目前「整套變快」那條 TODO 開著，紅都是負載造成的逾時。"},{"label":"暫停","description":"停在這裡，所有提交與 ledger 都保留，之後從 verify 或 statusLine 實測接著做。"}],"multiSelect":false}],"next":"進 verify；statusLine 實測與手機細節按鈕的真點擊待做"}
```
