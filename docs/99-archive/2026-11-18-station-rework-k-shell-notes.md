# K shell — notes for the plan session

1. ~~**Cycle K ↔ L.**~~ Resolved: the index build order runs K Tasks 1–2, then L, M and O, then K Task 3. Task 3 step 0 checks that `Now.tsx` exists and that `List.tsx` and `Project.tsx` no longer export `List` and `Project`.
2. ~~**`station-ui/src/App.test.tsx` has no owner.**~~ Resolved: K owns it. Task 3 moves it to the new keys, mocks `Now` instead of `Home`/`Live`/`List`/`Project`/`Weekly`, and maps the REACH rows to F1–F10.
3. ~~**`station-ui/src/lib/model.js` `PAGES` has no owner.**~~ Resolved: K owns `PAGES`. It is now the five nav pages plus 設定.
4. **Shapes K adds within its own files that other groups may use.** These are not in 共用介面, and nothing requires them.
   - `hrefOf` also takes the old keys (`'home' | 'live' | 'list' | 'project' | 'weekly'`, a type that is not exported) and writes the new address. GatePage, List, Project, Projects, Session, Sessions, Spend and Weekly keep compiling until their groups move them. This is a superset of the 共用介面 signature `hrefOf(page: PageKey, ...)`.
   - ~~Where the weekly issue goes.~~ Resolved: it is `query.until` (共用介面 `parseRoute` row).
   - The CSS layout classes `sd-kpis` (a row of four tiles) and `sd-cards` (a grid of two equal columns) are in `index.css`. `SegTabs` draws `sd-seg`, which is hidden above 640px.
   - ~~`AskBanner` block name.~~ Resolved: `data-block="ask"` is in 共用介面.
5. **Shell props shrink.** The open-sessions list leaves the side nav (design §1, one full version per page), and `running` and `onOpenGate` leave `Shell` `Props`. Only `App.tsx` (K) and `Shell.test.tsx` (K) pass them, apart from the untracked `render-main.tsx` (item 9).
6. ~~**`tests/station-v2-model.test.js:164-167` has no owner.**~~ Resolved: K owns it, and Task 3 step 1 (o) changes the hrefs in the same commit as `PAGES`.
7. ~~**Two held-gate sets.**~~ Resolved: `App.tsx` drops its own `held` state and uses L's store. ~~The 共用介面 row named `Now.tsx` and a bare id.~~ Resolved: the row now names `GateDrawer.tsx`, `holdGate(key)`, `releaseGate` and `heldKey`.
8. **REACH and the bundle test in `App.test.tsx`** render real pages. They pass only once M (`clear-stale`, `compare`), O (`open-todo`), Q (`reply`) and V (rebuilt `assets/station-v2/app.js`) have landed. Task 3 only requires the routing and hold describes to pass.
9. **`station-ui/src/render-main.tsx` is untracked and has no owner.** It imports `Home` and `Live`, which Task 3 deletes, along with `List`, `Project`, `Weekly` and the old `Shell` props. `tsc --noEmit` stays red on it. Task 3 tolerates that and does not touch the file. V already tolerates it too. Whoever keeps the harness should delete it or move it to `Now` (the same point is in the L and V notes).
10. **Index row 47 (`AskBanner` `KpiTile` … `SegTabs`) has a cell break in the wrong place.** The `SegTabs` text sits after the row's closing `|`, so a table reader drops it. The index lint does not flag it. K follows the text as written.
