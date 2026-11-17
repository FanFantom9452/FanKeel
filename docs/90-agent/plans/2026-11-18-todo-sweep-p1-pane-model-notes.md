# P1 pane-model — notes for the plan stage

1. **`AgentFile.wrote` is not in 共用介面.** 「transcript 最後寫入」是 `agentTree` 要的資料，但 `AgentFile`（`hooks/pane-agents.ts:13`）沒有這個欄位。P1 新增 `wrote?: number | null`（agent transcript `agent-<id>.jsonl` 的 `mtimeMs`）。P2 的 `hooks/pane.ts` `agentFiles`（`:496-503`）要從 `listed` 的 jsonl mtime 填它，並把 `Date.now()` 或同一個 `now` 當第四個參數傳給 `agentTree`；沒填之前沒有任何 agent 會被判成停住。建議把這一列加進索引的 `AgentNode.stalled` 那一列。

2. **停住的定義比 共用介面 多一條子孫條件.** 索引寫「`end === null` 且 transcript 最後寫入早於 `now - STALL_MS`」。TODO `pane-26` 寫「自己和所有子孫的 transcript 都超過門檻沒寫入」，而且 brain 在等子 agent 時自己不寫 transcript。P1 照 TODO：底下每個 agent 不是在門檻前就結束，就是自己也停住，才算停住。名字與型別沒變。

3. **門檻數字衝突.** `pane-26` 寫沿用 `lib/handoff.js:879` 的 `BUSY_MS`（11 分鐘），「不要用 10 分鐘，也不要再造第三個數字」。索引定 `STALL_MS = 600000`。P1 照索引寫；如果計畫站改成 11 分鐘，只要改 `lib/agentends.js` 和 `hooks/pane-agents.ts` 的兩個常數，以及 `tests/agentends-stalled.test.js` 裡的 `600000`。

4. **`StatusInput.remote` 留成可選.** 型別是 `remote?: boolean | null`：`null` 畫「遠端 不明」，沒給就不畫（終端與舊測試依賴這個行為）。P2 傳 `boolean | null` 就符合。

5. **終端仍畫待辦區塊.** 待辦只從 Desktop 分頁和總覽計數拿掉。`TODO_STATES`、`fold.todo`、`todo.*` 這些字留著，因為 `hooks/pane-svg.ts` 的待辦卡現在還在用它們；P2 拿掉待辦卡之後，如果終端也不要待辦區塊，要另外排一個任務。
