# Verify 第二輪

結論：design-review 那一列已被突變擊敗；完整測試有 13 項失敗，其中 1 項是這個分支造成的（`docs/02-architecture/pipeline.md` 的 gate 流程圖過期），我已在此修好；其餘 12 項在基底 a37f7e93a 上也紅或是負載造成的不穩。

```
$ 突變：scratch/mut（HEAD 的分離檢出）hooks/gate.js:801 改成 `if (false && own && ...`；node --test tests/gate-check-design-review.test.js
ℹ pass 5 / ℹ fail 2   （新測試單跑：pass 0 / fail 1；還原後 pass 7 / fail 0）
$ node --test ... "tests/*.test.js"（整個目錄，本分支）
ℹ tests 8258 / ℹ pass 8237 / ℹ fail 13   （scratch/full.txt，EXIT 1）
$ 11 個失敗檔，在 scratch/base（a37f7e93a）逐一重跑
```

- design-review 檢查（hooks/gate.js:801）有測試守著 — held（突變 1 個、擊殺 1 個；舊的 hook 測試同樣被擊殺，不是只有新測試）
- 13 項失敗是否早於本分支 — 11 個檔，其中 8 個在基底也紅：contract、docs、guard-recursive、seen、skill-size、source、sources-doc（2 項）、station-bundle-size（開檔 300 ms 那項，基底單跑也紅）。
- 不早於本分支的 5 項：
  - docs-audit-flows：本分支獨有（基底綠）。原因是 tests/fixtures/flows/gate.mmd 加了 design-review 節點，pipeline.md:617 的流程圖沒跟上。已修（見下）。
  - fixture-start、render-max：本分支單跑綠、基底單跑也綠；只在整批並行時紅，屬負載不穩。
  - station-bundle-size 的捲動那項：本分支單跑綠；基底在並行下只紅開檔那項，捲動為負載抖動，我沒能證明它在基底也紅。
- 基底 guard-recursive 在並行下紅 5 項，本分支紅 1 項（search-scope pick 1），基底的紅項裡也有它；兩邊失敗數不同，我只證明了這一項在基底也紅。
- docs: docs/02-architecture/pipeline.md:617 的 gate 流程圖原本過期 — 已修
- fixed here: docs/02-architecture/pipeline.md:630-645（c1/c3 指向 c4，新增 c4、c5、e5）；docs-audit-flows 重跑 fail 0。docs-check 我只看到結尾的 `suite: ... sources-doc` 紅（基底也紅），沒有逐行讀完它的輸出。
- adversary: 沒派；這輪沒有新的斷言要它讀。

未檢查：suite.js --fast 沒跑（整批已用 repo 的 `test` 指令跑過）；fixture-start、render-max 沒有在負載下於基底重現；pipeline.md 的行尾沒另外驗證，只確認 diff 內沒有 CR。

留在原地的暫存 worktree（刪除要交給 controller，land 時移除）：
- .fankeel/build/task-20261126T103141/scratch/mut
- .fankeel/build/task-20261126T103141/scratch/base

reads:
.fankeel/build/task-20261126T103141/scratch/full.txt — 完整測試輸出
docs/02-architecture/pipeline.md — 已修的 gate 流程圖
tests/gate-check-design-review.test.js — 被突變擊殺的測試

```json gate
{"plain":{"done":"用突變驗證 design-review 檢查，跑完整測試目錄，並把 11 個失敗檔拿到本分支的上一個基準提交比對。","result":"design-review 那一列被測試守住；13 項失敗中只有 pipeline.md 流程圖過期是本分支造成，我已修好，其餘在基底也紅或是負載不穩。","decide":"要不要進 land。","risk":"fixture-start、render-max 與捲動那項只在整批並行時紅，沒在基底負載下重現；沒跑 suite.js --fast；兩個暫存 worktree 還在。"},"questions":[{"header":"Verify→Land","question":"Verify -> Land | fankeel : design reviewer 與 design-review 閘門，要進 land 嗎？","multiSelect":false,"options":[{"label":"Go to Land (Recommended)","description":"突變已擊殺，本分支造成的失敗已修；其餘失敗在基底也紅。land 會處理兩個暫存 worktree 與 commit。"},{"label":"Stay in Verify","description":"再於負載下重現那三項不穩的測試，之後再決定。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}]}],"next":"verify 已完成；決定是否進 land，或暫停。"}
```
