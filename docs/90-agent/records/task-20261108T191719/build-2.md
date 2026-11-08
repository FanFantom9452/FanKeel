# build 重做：任務 4 長路徑失敗

- lib/render.js +1/-1 — `cutTask` 的「這刀有沒有縮短」判斷改用 `sizeAtReference(note)`，與上一行的 `keep` 計算一致

根因：`cutTask` 算出 `keep` 時用的是參考根（59 字元）量的 note，但守衛 `keep + note.length >= task.length` 用的是原始長度。note 內含 `PLUGIN_ROOT`，在 130 字元的副本根上多出約 70 字元，守衛誤以為「切了也沒變短」就放棄，任務行完整保留，brief 停在 9533。`sizeAtReference` 本身沒有錯，brief 內其他部分都被它正確抵銷（比對兩個根的輸出，唯一差別就是任務行有沒有被切）。

驗證：在 `git clone` 出的 131 字元路徑副本（是真正的 git checkout，HEAD e0ae5edb6）先重現 `plan brain brief is 9533 chars`；套用修正後同一副本 `tests/brief.test.js` 與 `tests/brief-task-cut.test.js` 為 86 pass / 0 fail，主目錄同為 86 / 0，`tests/render.test.js` 加 `brief-*` 共 97 / 0。上限與測試都沒改。副本與暫存傾印已刪除。

done: 6 of 6 — ledger（本次為對任務 4 的修正，未新增任務）
docs-check: 未跑（只改一行程式碼，無文件變動）；完整 fast suite 未重跑，只跑了上列 brief 與 render 測試

reads:
lib/render.js — 859-870 行 `cutTask`，修正所在
tests/brief.test.js — 1107-1116 行，長路徑測試

```json gate
{"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 盤點第二輪，長路徑失敗已修，要進 verify 嗎？","options":[{"label":"Go to Verify (Recommended)","description":"長路徑 git 副本上 brief 測試由紅轉綠（86/86），主目錄也 86/86；只改 lib/render.js 一行，verify 可重跑副本確認 TODO 的 done-condition。"},{"label":"Stay in Build","description":"再留在 build：例如先跑完整 fast suite，因為這次只跑了 brief 與 render 測試。"},{"label":"暫停","description":"停在這裡；修正在 lib/render.js 工作樹中，尚待 controller 依 commit 檔提交。"}]}],"next":"build 完成：cutTask 守衛已修，長路徑副本測試轉綠，等你決定進 verify"}
```
