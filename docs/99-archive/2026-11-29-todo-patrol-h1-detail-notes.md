# H1 detail — notes for the plan session

1. **Paths outside the row's `owns`.** The TODO entries' acceptance lines name new files, and no other group lists any of them. Index line 48 allows naming them: "a planner that finds a file elsewhere names the real path". The plan writes:
   - `station-ui/src/v3/pm/Detail-head.test.tsx`, `station-ui/src/v3/pm/jump.test.tsx`, `station-ui/src/v3/pm/report-table.test.tsx`. These are the `run:` lines of station-122, station-ui-29 and station-ui-32. Detail.test.tsx is `skip:` in all three, so it cannot close them.
   - `.fankeel/render.json`. It adds f-gate-wide-v3 and f-gate-wide-v3-412. It also moves `pm-detail-rep`'s expect off `pre`, because without that change the row breaks.
   - `tests/pm-gate-render-rows.test.js`. This is a `run:` line of station-ui-32.
   Please add these to H1's `owns` cell in the index.

2. **Renderer choice.** It differs from what station-ui-32's 要做的 says. The TODO asks to extract v3 GatePage's html renderer. But v3 GatePage only injects server html from `lib/mdhtml.js reportHtml` (station-ui/src/v3/task/GatePage.tsx:33). The PM report route returns text only: `reportOf`, lib/station-v3-tasks.js:272-287, which is G2's file and has no row in 共用介面. So H1 reuses the client-side `reportBlocks` (station-ui/src/lib/mreport.ts:64), the same parser the phone gate report uses to draw its tables. It renders React elements and injects no html. If the session wants server html instead, it can add a 共用介面 row: G2's `reportOf` body gains `html: string | null` = `reportHtml(text).html`. Task 2 would then render that the way v3 GatePage does.

3. **Bundle rebuild.** Neither H1 nor H2 owns `assets/station-v3/`, and both change v3 sources. Run `npm --prefix station-ui run build` once, after both land and before render review. The render rows f-gate-wide-v3 and -412 read the built bundle.

4. **Acceptance commands.** The three TODO entries write `npx vitest run station-ui/src/v3/pm/<file>` from the repo root. The vitest config, with jsdom and the setup file, lives in station-ui/vite.config.ts, and the root has none. So the working command is `npm --prefix station-ui exec vitest run src/v3/pm/<file>`. Use that form when `record.js write` closes them at land.

5. **Style.** The table wrapper's overflow and the report body's max-height are inline styles in Detail.tsx, because pm.css is not in H1's row. Moving them into pm.css is cosmetic and can wait.
