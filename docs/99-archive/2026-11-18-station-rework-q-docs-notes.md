# Q docs — notes for the index

1. ~~**K `parseRoute`, old weekly link.**~~ Resolved: 共用介面 `parseRoute` row now puts the date in `query.until`. Q's `weeklyUntil` still also reads `parts`, harmless.
2. ~~**K `ToolCard` `more`.**~~ Resolved: 共用介面 says `more` is the 看全部› href.
3. **`Weekly` stays exported.** It now only wraps `WeeklyPane`. K's `App.tsx` can drop `weekly: Weekly` once `PageKey` loses `weekly`. `station-ui/src/render-main.tsx` (untracked) imports `Docs` and `Weekly` and still compiles.
4. ~~**`station-ui/src/App.test.tsx` is in no group's owns cell.**~~ Resolved: K's owns cell now lists it.
5. **K `SegTabs` markup.** Q Task 3 uses `SegTabs` for `docs-subtabs` and `weekly-subtabs`. Its tests look for `<button>` elements inside the `data-block` and match on `textContent` starting with the label (a trailing count number is stripped). If K renders the tabs as something other than `<button>`, or puts the count before the label, Q's two phone tests need a matching change. Q's phone CSS uses `max-width: 640px` to match `SegTabs`.
