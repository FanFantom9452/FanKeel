# Group F home — notes for the plan stage

The earlier questions are settled in the index's `## 共用介面`: `postForm` and the nonce meta tag, Shell wrapping the pages, the export style, the units of `stopped.oldestMs` and `days[].day`, and `hhmm`. They are dropped here.

1. **`useGateDrawer` location not checked against E2's plan.** The index names it in the `Shell.tsx` row, so F imports it from `../Shell`. `2026-11-27-station-v3-e2-shell.md` did not exist when F was revised. Only the older `2026-11-27-station-v3-e-shell.md` existed, and it has no `useGateDrawer`. If E2 exports it from another file, F's Task 2 import changes. The plan's Risks list this.
2. **清掉 has no hold or undo.** v2 holds it for 5 s with an undo toast (`station-ui/src/components/Work.tsx:102-110`). v3 has no toast, so F's 清掉 posts on click. If a hold is wanted, it needs a toast or an undo surface from E2.
