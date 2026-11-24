# N hands — notes for the index owner

1. `docs/90-agent/todo/station-103.md` is in M's owns, but N's Task 3 closes it with
   `scripts/todo.js done station-103` after the three phone steps. The index's `## 共用介面` has a
   row for it (M amends, N closes), and the plan lists it under `Modify:` on that basis. N's owns
   cell still does not name it; add it there too (M runs first, N waits on M, so the two do not
   overlap in time) if the lint is to see it as N's.

2. Task 1 and Task 2 run `scripts/archive.js` on the l-bundle and k-ready plan pairs, which
   `git mv`s each file into the archive bucket and rewrites `status:`. All four are in N's owns.
   Task 1 lists its two under `Modify:` (pane-21 plus two = FILE_CAP 3). Task 2 already has two
   `Modify:` TODO files, so the k-ready pair would make four, over FILE_CAP (3,
   `lib/plantasks.js:446`); they stay `Read:` with the wording "scripts/archive.js 搬移並改 status，
   不手改；歸屬見 index N owns".

3. The old k-ready Task 3 step 6 inserted a toast sentence into `docs/02-architecture/users.md`
   after line 38 (the remote chip sentence). station-ui-21's completion condition only asks for the
   toast text to be recorded, so N records it with `todo.js done --record` and does not touch
   users.md (B1 owns it). If that sentence is still wanted, it belongs to B1.

4. Task 1 step 7 may run `scripts/todo.js new --label pane …` once per problem the user sees in
   steps 4-6. Each call creates a new `docs/90-agent/todo/pane-<n>.md` whose number todo.js picks,
   so the path cannot be named at plan time and is in no row's owns. The plan notes it on the
   `Read: scripts/todo.js` line. If the index wants it owned, add `docs/90-agent/todo/pane-*.md`
   (new files only) to N's owns.
