# H2 shell — notes for the plan session

1. **Real test paths.** The row's `owns` names `station-ui/src/v3/pm/Shell.test.tsx`, and no file by that name exists. The shell's test file is `station-ui/src/v3/pm/shell.test.tsx`, in lower case. Both TODO entries list it under `skip:`, so a change there does not count. Their `## 驗收` lines name new files instead, and the plan uses those under `Test:`:
   - `station-ui/src/v3/pm/escape-layers.test.tsx` (station-ui-30)
   - `station-ui/src/v3/pm/shell-counts.test.tsx` (station-ui-33)

   Add both to H2's `owns`. `ledger.js lint` does not flag either file, because no row owns it.

2. **station-ui/src/v3/pm/api.ts is in no row.** station-ui-33's `## 要做的` asks for `counts` on the response type there. Task 2 widens the type locally in Shell.tsx (`type Counted = TasksPage & { counts?: … }`) so H2 stays inside its own files. If api.ts should carry the field instead, add api.ts to H2's `owns` and move the type there. It is one line.

3. **station-ui/src/v3/pm/Tasks.tsx needs no change.** station-ui-30's second bullet is already true: Tasks.tsx:115 closes only when `!e.defaultPrevented`. The Shell side makes the order irrelevant with a capture listener, so Tasks.tsx is only `Read:`.

4. **station-ui-28 has no form to change. This needs a decision from the user.** No component in station-ui posts to `/todo`. The 記成 TODO form lived in the old station pages, which a76361f4f removed on 2026-11-17. Only its CSS is left, at assets/station/station.css:653. 27ad60586 changed the server (`addTodoFile`, scripts/station.js:412-437), not a form. The server half is already done: a refusal returns `'entry lint — ' + said.join('\n')`, every line. Task 3 pins that.

   The entry's other half has nowhere to land:
   - an empty form whose body field holds the three headings;
   - the refusal lines shown on that form.

   So the entry cannot close at land. It needs either a new 記成 TODO surface in station-ui (a design question, outside this group), or a ruling that the server half is enough.

   The entry's own `## 驗收` is `run: node --test tests/station-todo-form.test.js`, and Task 3 satisfies it. Its 要做的 bullets for scripts/station.js and station-ui/src are still unmet: the first is already true, and the second has no surface.

5. **The committed v3 bundle is in no row.** assets/station-v3/ holds the committed build (tests/station-v3-budget.test.js:40). Earlier UI fixes rebuilt it in the same commit (for example 978824d4d). H1 and H2 both change station-ui/src/v3/pm, and neither owns the bundle. Run `cd station-ui && npm run build` once, after both land, as a land step, or give the bundle to whichever of the two lands last.

6. **The acceptance commands as the entries write them do not run.** station-ui-30 and station-ui-33 write `npx vitest run station-ui/src/v3/pm/<file>` from the repository root. There is no vitest config at the root. The plan uses `cd station-ui && npx vitest run src/v3/pm/<file>`. I did not run either form, so this is unverified. If the root form fails, the entries' `run:` lines need amending before `todo.js done`.

7. **counts keys are unverified.** G2's plan was not on disk when this was written. Task 2 step 3 reads G2's builder and stops if the keys are not `projects`, `reqs`, `commits` and `evidence`.
