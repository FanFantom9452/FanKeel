# D shell-cleanup — notes for the plan stage

Things station-ui-19 needs that row D's `owns` cell does not cover. Because of them, Task 3 does not close station-ui-19; it closes docs-21 only.

1. `station-ui/src/components/PageTaps.test.ts` reads `Sessions.css` and `Projects.css` from disk (`:24`, `:35`). Its two describes test nothing else. Deleting either CSS file turns this test red. Add `PageTaps.test.ts` to D's owns and Task 3 can `Delete:` it together with `station-ui/src/components/Sessions.css` and `station-ui/src/components/Projects.css`. Until then the two CSS files stay. Once Sessions.tsx and Projects.tsx are gone nothing imports them, so they are not in app.js.
2. The unused exports that station-ui-19's 要做成 lists sit in files no row owns, or that E owns:
   - `station-ui/src/components/Mobile.tsx`: `answersOf` (:62), `stageMedians` (:241-263), `stopSession` (:351), and the `codeIn` and `sayRefusal` re-exports (:236, :238). No row owns this file; C owns `MobileSession.tsx`, not `Mobile.tsx`.
   - `station-ui/src/lib/spend.ts:166`: `typesOf`, `topOf`, `Top`, `dailyOf`. No row owns this file.
   - `station-ui/src/lib/layout.ts:76`: `saveUi`. E owns this file.
   - Not checked: once Sessions.tsx is deleted, some exports of `station-ui/src/lib/sessions.ts` (`view`, `PER`, `quotaParts`, ...) may lose their last importer. No row owns this file.
   Closing station-ui-19 needs one owner for all of these: either D gets these files, or a new small group does. That owner closes station-ui-19 after `app.js` is rebuilt (F) and shows it got smaller.
3. station-ui-18's acceptance also wants render.json's `f-plan` cell to shoot a drawn page. The URL needs no change: `/f/<id>/plan` redirects to `#/s/<id>/plan` (`scripts/station.js:965-966`), and after D Task 1 that URL draws the task card. F owns the shot itself (the station-ui-12 reshoot). F may also want that cell's `src` list to name `station-ui/src/components/Work.tsx` instead of `GatePage.tsx` and `Docs.tsx` (`.fankeel/render.json:34-35`).
4. `lib/station.js:1182` has a comment that names `Projects.tsx rowsOf`, which D Task 3 deletes. B owns `lib/station.js`. It is a stale comment and does not break anything.
