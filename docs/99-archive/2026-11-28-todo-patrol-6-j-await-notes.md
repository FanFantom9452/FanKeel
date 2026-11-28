# J await — notes

## 後續 TODO：Pane stalled 的 pane.ts 接線（Coverage 已標 struck）

index 的 `## 共用介面` 把 `hooks/pane.ts`、`hooks/mod.ts` 列成 A 產出、J 只讀，接線記成 J 的後續 TODO，不改 A 的檔。所以 J 的計畫不 Modify `hooks/pane.ts`，Coverage 裡「Pane 對同一情境顯示 stalled」的 pane.ts 接線那一列標成 struck。

J 的 Task 1 在 `hooks/pane-agents.ts` 交出：

- `agentUnsent(text: string): boolean`
- `AgentFile.unsent?: boolean | null`；`agentTree` 對 `unsent === true` 給 `end: null`，安靜滿 `STALL_MS` 就 `stalled: true`

後續 TODO 要做的（A 落地之後，在 A 改完的 `hooks/pane.ts` 上；行號以計畫寫成時 6e48f8f3a 為準，A 改完後可能位移，範圍在 `hooks/pane.ts:640-670`）：

- `hooks/pane.ts:650` `const value: Spent = { tokens: agentTokens(text), started: agentStart(text), spend: agentSpend(text), ran: agentRan(text) }` 加 `unsent: agentUnsent(text)`；`Spent` 型別同步加 `unsent` 欄位；`./pane-agents.ts` 的 import 加 `agentUnsent`
- `hooks/pane.ts:662-665` 解構出 `unsent`，放進 `out.push({ …, wrote, unsent })`

沒接線之前，`tests/pane-agents.test.js` 的新測試會過，但實際 Pane 不會把這種 brain 畫成 stalled；await-30 只有 await.js 那半在本輪完成。

## lint 剩下的

`flow F1`、`flow F2` 是 design.md 的畫面流程，屬 A、B 組。
