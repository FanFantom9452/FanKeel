# Verify：design reviewer 與 design gate 的 design-review 行

結論：新檢查在 scripts/gate-check.js 和 lib/stagegate.js 兩處有測試擋住，但 hooks/gate.js:801 這一處沒有任何測試，需要回 build 補一個測試。

```
$ node F:/ymlab/fankeel-dist/scripts/suite.js --session 39a69293-168e-4765-85bd-ae574352efd6   （在主 checkout 跑，@1be0837e）
suite: 8254 pass, 8 fail … still red: contract, docs, guard-recursive, seen, shots-origins, sources-doc, station-doc
```

這次 suite 因為登記根目錄在主 checkout，跑的不是本分支（dc6079492）。所以我另外在本分支 worktree 跑了相關的 13 個測試檔：

```
$ node --test tests/contract.test.js tests/docs.test.js tests/guard-recursive.test.js tests/seen.test.js tests/shots-origins.test.js tests/sources-doc.test.js tests/station-doc.test.js tests/gate-check-design-review.test.js tests/gate.test.js tests/gate-report.test.js tests/stagegate-errors.test.js tests/gate-batch.test.js tests/stages.test.js
ℹ pass 312
ℹ fail 6
```

```
$ 變異：刪 scripts/gate-check.js:43 → node --test tests/gate-check-design-review.test.js
before pass 6 fail 0 → mutated pass 4 fail 2；git diff 還原後為空
$ 變異：刪 lib/stagegate.js:111 → 同一測試
before pass 6 fail 0 → mutated pass 5 fail 1；git diff 還原後為空
```

- design gate 沒有 design-review 行就被擋 — gate-check.js:43 與 stagegate.js:111 held（變異都被測試殺掉）；hooks/gate.js:801 did not hold（沒有測試，變異未做）。
- 6 個失敗與本變更無關 — 未能完全證實：失敗的是頁數計數（docs/README.md 寫 39 頁、實際 40 頁）、sources.md、seen.md、memory-check.js 行號漂移、`rg foo .` 守衛，本變更都沒改這些檔；但我沒有在 a37f7e93a 基線上跑一次對照，shots-origins 與 station-doc 的失敗細節也沒打開。
- docs: docs-check 沒有印出會壞的引用；contract/docs 測試的失敗來自上述既有問題，不是本變更造成的頁面。
- fixed here: none
- adversary: hooks/gate.js:801 的 `own`（stage agent 自己跑 design）分支沒有測試，tests/gate-check-design-review.test.js:68-80 的 hook 測試走的是 :838 的 gateErrors，刪掉 :801 測試仍全綠 → build

未能檢查：主 checkout 的 suite 不是本分支；沒做 hooks/gate.js:801 的變異；沒有基線對照。

reads:
hooks/gate.js — 801 附近的 own 分支，需要新測試
tests/gate-check-design-review.test.js — 現有 hook 測試只走 :838
lib/stagegate.js — 111 行的 design 分支

```json gate
{"plain":{"done":"我在本分支跑了 13 個相關測試檔，刪掉兩處新檢查各做一次變異，並派了一位對抗審查員檢查證據。","result":"gate-check.js:43 與 stagegate.js:111 被測試殺掉；hooks/gate.js:801 沒有測試，刪掉它測試仍全綠。","decide":"要不要回 build 補 hooks/gate.js:801 的測試，還是帶著這個缺口進 land。","risk":"完整 suite 因登記根目錄在主 checkout，跑的不是本分支；6 個失敗看起來與本變更無關，但沒有基線對照。"},"questions":[{"header":"Verify→Build","question":"Verify -> Build | fankeel : design reviewer 與 design-review 閘門，要回 build 補 hooks/gate.js 的測試嗎？","multiSelect":false,"options":[{"label":"Back to Build (Recommended)","description":"補一個 stage agent 自己跑 design 的測試，讓 hooks/gate.js:801 刪掉就會變紅；這是對抗審查員唯一推翻的一列。"},{"label":"Stay in Verify","description":"再多跑一輪，例如在 commit a37f7e93a 基線上跑那 6 個失敗測試，確認它們本來就紅。"},{"label":"Go to Land","description":"帶著 hooks/gate.js:801 沒有測試的缺口直接收尾；另一處 gateErrors 仍會擋住，所以功能上不會漏，但這一處日後被改壞不會有人發現。"},{"label":"暫停","description":"先停在這裡，之後再決定。"}]}],"next":"verify 完成，hooks/gate.js:801 缺測試；選 Back to Build 補測試。"}
```
