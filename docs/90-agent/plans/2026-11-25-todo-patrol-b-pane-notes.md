# group B pane — notes for the plan stage

1. **pane-34 follows the reworded spec line** (2026-11-25-todo-patrol-design.md:40): hooks/pane.ts `surveyOf` reads the report; hooks/gate.js is not touched (group A found a pending file written with `gate.station` off is read by lib/station.js:784, :1446 and scripts/station.js:1534 as a gate nothing polls). Added beyond the line: a gated report older than `since(entry, 'survey')` is dropped, so a rerun does not draw the last round.

2. **A name read from group K not in 共用介面.** Task 2 imports `since(entry: Entry, stage: string): number | null` (hooks/pane-status.ts:59-68) unchanged, to drop a gated report older than this visit to survey (a rerun's last round). K owns hooks/pane-status.ts; its plan should keep `since`'s name, signature and meaning. Suggested 共用介面 row: `since` | K | B | `since(entry, stage): number \| null` in hooks/pane-status.ts, read unchanged.

3. **Not checked.** That `entry.moves[i][1]` and a host `$.fs.list` `mtimeMs` are both epoch milliseconds on Claude Desktop: the plan assumes both, as hooks/pane-status.ts compares `since` to `now`. If `since` were in another unit, the rerun guard would drop or keep wrongly; the gate-block check would still hold.
