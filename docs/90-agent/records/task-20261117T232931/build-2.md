# Build 補修：守衛回歸

- lib/guard.js +4/-2 — `searchOf` 改在去引號前過濾重導向，`grep -rn "<div" ~/.claude/` 不再被當成重導向放過
- hooks/guard.js +2/-1 — `await.js --resume` 是查詢而非第二個 await，不再被「already awaiting」擋下
- tests/guard-recursive.test.js +12 — 四種引號樣式與真重導向各一例
- tests/guard-await.test.js +6 — `--resume` 經 hook 放行，普通 await 仍被擋

done: 補修 1 of 1（無計畫帳本，依 verify 報告）
docs-check: 未跑（只改程式與測試）
task-check: none
listed: none

實作者一位（sonnet，worktree）；我讀過 diff，重跑 `node --test tests/guard-*.test.js`：pass 236、fail 0。兩個新測試實作者各以變異驗證會變紅。完整 fast suite 我沒有跑，留給 verify。

hooks/pane-svg.ts:927-931：診斷是真的，但屬於 `.claude-plugin/types/tsconfig.json`（noUncheckedIndexedAccess）下該檔共 43 處同型診斷之一，執行時索引都來自同一陣列，沒有錯誤行為。只修這五行會不一致，所以沒改，列為延後項。
deferred: pane-svg.ts 型別診斷 — 43 處，尚未建 TODO 條目

實作者遺留 scratch/mut-gr.js（被交棒掛鎖擋下無法刪），我在主樹沒找到該檔。

reads:
tests/guard-recursive.test.js — 新的引號樣式測試
tests/guard-await.test.js — `--resume` 測試
lib/guard.js — searchOf 1205-1217 行

```json gate
{"plain":{"done":"實作者修了守衛的引號重導向回歸，並讓 await.js --resume 通過 hook，補了兩個測試。","result":"tests/guard-*.test.js 236 通過、0 失敗。","decide":"是否進 Verify 重新驗證。","risk":"完整 fast suite 與 docs-check 沒跑；pane-svg.ts 的 43 處型別診斷未處理。"},"questions":[{"header":"Build→Verify","question":"Build -> Verify | fankeel : TODO 全表盤點，守衛回歸已修，進 Verify？","multiSelect":false,"options":[{"label":"Go to Verify (Recommended)","description":"守衛修正與測試已就緒，由 verify 重跑 fast suite 並確認回歸消失。"},{"label":"Stay in Build","description":"留在 build 繼續處理，例如 pane-svg.ts 的型別診斷。"},{"label":"暫停","description":"先停在這裡，之後再回來。"}]}],"next":"守衛回歸已修，等你決定進 Verify 或暫停"}
```
