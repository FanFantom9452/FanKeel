# Verify 第二輪：gate 一次寫對（修正 eaa5d5856 之後）

結論：修正回合的兩個缺口已補上，快速套件只剩兩個已知、與本任務無關的紅燈，可以進 Audit。

```
$ node scripts/suite.js --session 8c79fa61-daeb-4298-8c0c-b01a6bbff8cb --fast --root F:/ymlab/fankeel --tree <worktree>
suite: 8170 pass, 2 fail @ eaa5d585
$ node --test tests/gate-mend.test.js
ℹ pass 3 / ℹ fail 0
$ node .fankeel/build/task-20261113T012037/scratch/e2e.js
PASS a、b、c、d、e（全部）
```

- hooks/gate.js 會比對貼上 plain 行的受控副本，且 Back to 的 gate 也走 fixGate — 成立（3 個測試經真實 hook 通過，e2e 通過）。
- 兩個紅燈皆已知而非本任務造成：`tests/fixture-start.test.js` 的 "a held port rejects" 是負載下的偶發失敗，單獨跑會過；`tests/sources-doc.test.js` 失敗是因為分支基底早於 main 3154e14a3，該提交已修，合併 main 後於 land 重跑。兩者皆確認，未修。
- 第 2 列（相似措辭的另一個問題被取代）與第 4 列（首次通過率偏差）依指示不重開。
- docs: 無。docs-check 的輸出只有與本變更無關的舊連結與舊行號（todo 頁的 research-*.md、model-3.md:12、away-stops.md 無引文行）。
- fixed here: 無（未派 fixer，無 commit 檔）。
- adversary: 派了 1 次 fankeel-reviewer，無 Security 發現，推翻的列：nothing（以下兩點皆不退回 build）
  - `tests/gate-mend.test.js:72-82` 的第二個測試是「改過標籤仍不匹配」的負向守門，修正前的程式碼大概也會通過，所以三個測試中只有兩個是紅轉綠的回歸測試。這是設計上的守門，不是缺口，不退回 build。
  - e2e 沒有「Back to 加貼上的 plain 行」這個組合，該組合只有單元測試覆蓋。可接受，不退回 build。
  - 它沒能實際對舊程式碼執行紅綠，這點我也沒補做（未派 mutator）。

預先回答：計畫 gate 已選「全部走 Recommended」，本階段無需提問。待收工清單：0.218.0 版本升級在 main 合併後做；合併 main 後重跑 sources-doc 測試；push 與合併未做。

reads:
docs/90-agent/plans/2026-11-13-gate-first-try-design.md — 設計與取捨
.fankeel/build/task-20261113T012037/build-2.md — 修正回合報告
hooks/gate.js — 606 行附近的比對與 fixGate
docs/90-agent/todo/gate-first-try-rate.md — 偏差說明

```json gate
{"plain":{"done":"重跑快速套件、gate-mend 測試與 e2e 驅動，並請一位 adversary 讀證據。","result":"8170 通過、2 失敗，兩者皆為已知與本任務無關；gate-mend 3 個測試與 e2e 全過。","decide":"是否進入 Audit。","risk":"gate-mend 的第二個測試只是負向守門，且 Back to 加貼上 plain 行只有單元測試，沒有 e2e；舊程式碼的紅綠未實際重跑。"},"questions":[{"header":"Verify→Audit","question":"Verify -> Audit | fankeel : gate 一次寫對，驗證通過，是否進入 Audit？","multiSelect":false,"options":[{"label":"Go to Audit (Recommended)","description":"進入 Audit。套件只剩兩個已知失敗，修正回合的兩個缺口已有測試覆蓋。"},{"label":"Stay in Verify","description":"留在 Verify，例如補跑對舊程式碼的紅綠變異測試；代價是多一輪 mutator。"},{"label":"暫停","description":"先停在這裡，之後再繼續；目前沒有未提交的修改。"}]}],"next":"Verify 通過，等使用者決定進入 Audit、留在 Verify 或暫停。"}
```
