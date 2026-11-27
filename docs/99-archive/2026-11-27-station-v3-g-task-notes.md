# Group G (task) — notes for the plan session

Names and shapes this plan needs that `## 共用介面` does not settle, plus mockup pieces the shared shapes cannot carry. Settled on 11-27 and dropped from here: Shell placement (pages never render `Shell`), the gate endpoint with no gate (200 `null`), `postAnswer(gate, answers)` carrying `root`, page root blocks, `// covers:` headers, fixtures per group.

## Questions for other groups

- **E1, `route.ts` query.** G navigates the tabs with `goV3('task', id, new URLSearchParams({ tab, f }))` and reads `query.get('tab')` and `query.get('f')`. This assumes `useV3Route().query` is the hash's `?…` part (`#/task/<id>?tab=diff&f=<path>`).
- **E1, the 404 text.** `usePoll` returns only the error text. G reads a 404 as `/404|no such session/`, because `getJson` throws the body's `error` line. If E1 changes that text or exposes the status, G's two checks follow it.
- **A and C, gates with more than one question.** `GateSummary` carries one `question`. `POST /answer` refuses a partial answer with 400 `answers every question asked — <n> asked, <m> answered` (`scripts/station.js:1547`). G shows that text in the refusal receipt, but such a gate cannot be answered from v3. Either `gateSummaryOf` gains `questions[]`, or such a gate is flagged so the page can say so.
- **F, keeping the receipt.** An answered gate (`lastAnswer.at > askedAt`) or a `null` gate renders the receipt, never the form (decided 11-27). `GateAnswer.tsx` exports `answered(g: GateSummary): boolean` and `receiptOf(g: GateSummary|null, id: string): { what: string, at: number }|null` (from `lastAnswer`, else this page's `lastSent(id)`), which the task and gate pages use. They are not in `共用介面`. If F wants the same rule on the home, add a row: `receiptOf` | G | F | `receiptOf(g, id) → { what: string, at: number }|null` and `answered(g) → boolean` in `station-ui/src/v3/task/GateAnswer.tsx`.

## Mockup pieces the shared shapes do not carry (left out of G, not invented)

- 經過 has a 改的檔 column per stage, but `Card.stages[]` has no per-stage file count, so G's trail drops that column.
- 改的檔 has a 哪一站改的 column, but the `TabPayload` files items are `{ path, adds, dels }` only.
- 派工 has 結果 and 用時 columns, and indents sub-agents. The `TabPayload` dispatch items are `{ agent, model, at, usd, desc }`, so G shows 開始, agent, 模型, 做什麼 and 花費.
- diff has 載入前面 N 行 per file. The diff tab is one text capped at 200 KB, so G shows the whole capped text and a note when it was cut.
- 對話 has 載入較早的 N 則. The chat tab returns the last 300 messages, so G says so when `truncated` is set.
- The receipt has 5 秒內可復原. The `GateAnswer` row says send via `postAnswer`, with no hold, so G sends at once and has no undo. Adding undo needs a hold in front of `postAnswer`, like v2's `sendHeld` in `station-ui/src/lib/answer.js:77`.
- 花費's 依模型 table has no unit-price column. C asks `/spend` with `by: 'session'`, and B sets `prices` only for `by: 'model'`, so the column would always be empty (dropped 11-27).
- 花費's note splits spend by task name (「這個 session 先做…$8.83」). `SpendPayload` has no per-task split for one session, so G links to 回顧・花費 instead.

## Size

- About 798 code lines in fences after the 11-27 review fix (cap 800). The answered-gate test and `answered`/`receiptOf` were paid for by the dropped price column and by folding the formatter and `tabKeyOf` asserts into array asserts. One more line needs a trim elsewhere.

## Lint lines left

- `design file table names station-ui/src/v3/, which no task modifies or tests`: every G path sits under it, but the entry is the whole directory, which E, F, G and H share. G cannot clear it alone.
- Every other line is a promise or file of another group's section.
