# Build 補測試：design-review 閘門的 in-session 路徑

- tests/gate-check-design-review.test.js +16/-0 — 新增一個 hook 層級測試：profile 的 `stage.agents` 為 `build,verify`（沒有 design），主 session 自己打 design 閘門；design.md 少了 `- design-review:` 行時被拒，補上後放行。

done: 1 of 1 — 驗證退回的唯一一列
docs-check: 未跑（只改了一個測試檔）
task-check: none
listed: none

突變證明：把 hooks/gate.js 的 `own && gated && mine.stage === 'design' ...` 那個檢查改成 `false && ...` 後，新測試轉紅（原有的 hook 測試也轉紅），還原後 7 個測試全綠。hooks/gate.js 已還原，`git status` 只剩測試檔。

補充：verify 說原有測試只走 :838 路徑，但我實測把 :801 的檢查拿掉，原有的 hook 測試本來就會紅；新測試是照 verify 的要求明確寫出 `stage.agents` 不含 design 的情形。沒動 stash 的 "dr-base" 項目。沒跑 fast suite。

reads:
tests/gate-check-design-review.test.js — 新舊 hook 測試

```json gate
{"plain":{"done":"在 tests/gate-check-design-review.test.js 新增一個 hook 測試，涵蓋 stage.agents 不含 design 時的 design-review 檢查。","result":"新測試與原有 hook 測試在移除 hooks/gate.js 的該檢查後都轉紅，還原後 7 個測試全綠。","decide":"是否回 verify 重驗這一列。","risk":"沒跑完整的 fast suite；verify 所說原測試走 :838 路徑，我實測並不成立，可能是它的突變方式不同。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : design reviewer 與 design-review 閘門，要回 verify 重驗嗎？","multiSelect":false,"options":[{"label":"Go to Verify (Recommended)","description":"測試已補且突變證明轉紅，回 verify 重驗被擊敗的那一列。"},{"label":"Stay in Build","description":"先在 build 多跑 fast suite 再決定。"},{"label":"暫停","description":"先停在這裡，之後再繼續。"}]}],"next":"build 已補測試，等你決定是否回 verify；或暫停。"}
```
