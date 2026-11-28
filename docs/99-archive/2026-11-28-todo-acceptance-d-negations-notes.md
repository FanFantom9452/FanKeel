# D negations — notes for the plan stage

1. 設計 §5 的三條規則降不到「只剩真正的不採用行」。在 scratch 套上 plan 的實作量 inject-8 原文：
   - 2026-11-24-workflow-users-first：9 → 8，只少了 :214「別的領域」。剩 :19（「使用者說：「…」」）、:23 與 :150（「不要看的」，內容描述）、:31-35 中的 :33 :34 :35（使用者原文，但標題是 `### 使用者在這場對話說的（…原文）`，不是 `使用者原話` 段）、:121、:209（:209 是真正的「不採」）。
   - 2026-11-26-todo-skill-injection：21 → 10。剩 :54 :63（TODO 清單列）、:90 :91（What counts 段的指示）、:122 :135（ask human 選項列）、:162 :228 :238（Summary 正文）、:271（人類回答表格列，§5 規定表格照掃）。
   測試寫的是這兩份實測清單。要再往下降需要 §5 以外的規則（例如略過「原文」標題下的引文、略過 `option:`／`pro:` 列），本組沒加；要不要加由 plan 站或使用者決定。

2. 「略過使用者原話行」只用在整份讀入的上游（沒有 `from`/`to`）。`scripts/upstream.js sources` 把 TODO 的使用者原話以 `<file>:<from>-<to>` 交給 `negations`，tests/upstream.test.js:88、:240 要求那幾行照報；全面略過會打壞 handoff-upstream 冷讀，所以範圍上游照舊整段掃。`共用介面` 的 `negations` 列寫「略過使用者原話行與 `>` 引用列」，沒寫這個例外；簽名不變，E 組（只用 lint 結果）不受影響。

3. 已在 scratch 驗證：plan 的測試對 plan 的實作 7/7 綠；tests/upstream.test.js 對改過的 lib 32/32 綠。tests/todo-from.test.js 沒在改過的 lib 上跑（它經 scripts/todo.js 載入真的 lib），只 grep 過它的判決內容沒有「別」、`>`、使用者原話。
