# J gate-todos — notes for the plan stage

1. **Component path is as the index says.** The gate page component really is `station-ui/src/components/GatePage.tsx`. It also registers the 工作 › Gate tab (`registerWorkTab`, :529), so both the full page `#/s/<id>/gate` and the Work tab get the list.

2. **`GatePage.css` is not in J's owns.** The new block's styles are Tailwind utility classes in the TSX, not new `gp-*` rules. If tune wants real CSS classes such as mockup-F2's `.mk-todo`, add `station-ui/src/components/GatePage.css` to J's owns cell. No other group lists it.

3. **The URL half of §12 lives in `lib/stages.js` only, and that sets its limits.** A controlled survey gets only await.js's desk `page:` line (`scripts/await.js:351`). `lib/render.js:393-398` drops `gateLinks` on purpose for controlled stages, and `tests/gate-links.test.js:48-49` pins that. Neither file is J's.
   - Task 1 adds a controller rule. It builds `phone: <station: line's phone url>#/s/<id>/gate` from the `station:` line the controller already has (`lib/render.js:463-465`). When no `page:` line came back, it prints both lines: `gate page: <station: url>f/<id>/gate`, then that `phone:` line.
   - The rule is 227 characters because of the cap. Measured at plan time on the `tests/render.test.js:817` fixture, the controlled survey block is 2110 from renderResume without the rule and 2392 with it, against a cap of 2400. From render it is 1922 without and 2204 with. The earlier 269-character wording would have measured 2434 from renderResume.
   - If the plan stage would rather have `lib/render.js` print `gateLinks` for a controlled survey, that is a change to `lib/render.js` and `tests/gate-links.test.js`. Both would need adding to J's owns.
   - Not checked: why the Trovara survey printed only the md path. It may have been a station that was not running, not a missing rule.

4. **Two paths need adding to J's owns cell: `tests/render.test.js` and `skills/registry.json`.** Task 1 adds the `scale:` line after `users:` in the survey stage template (`lib/stages.js:247`), word for word group C's `## Output` line. Measured with every profile `tests/render.test.js` and `lib/stage-registry.js` use, the line pushes two numbers over their caps:
   - The survey plain injection goes from 2648 to 2708 characters. Its cap at `tests/render.test.js:581` is 2660; Task 1 raises it to 2720.
   - The survey registry `prompt_bytes` goes from 2748 to 2810. The budget at `lib/stages.js:235` is 2760; Task 1 raises it to 2820.
   - `skills/registry.json` then has to be regenerated with `node scripts/stage-registry.js`. `tests/stage-registry.test.js:21` fails on a stale copy.
   - No other group's owns lists either file.
   - Cutting words from the template instead was not enough. The only line no test pins is the second `- path:line — what is there` example, which saves 28 characters, and 49 are needed.

5. **`tests/stages.test.js:67` and `tests/stages-branch.test.js:37-38` do not need changes.** They pin the `unknown:` and `branch:` lines, and `branch:` sitting above `class:`; the new line leaves all of that as it is. `tests/stages-branch.test.js:42-51` compares survey's bytes against `skills/registry.json`, so it passes once the registry is regenerated.

6. **The live check in §12's 驗收 is not a build task.** "實跑一次盤點的 survey gate，確認 gate 前印出了網址" needs a real patrol session with the station serving. J has no `**Dispatch:** user` task for it. Verify should do it, or N if the plan stage puts it there.
   - Task 3 step 10 still closes survey-8 after the commit, as the index tells every task to.
   - If survey-8 should stay open until the live run, move that `todo.js done` to whoever runs it.

7. **The phone `/m` gate is H's GateSheet, not GatePage.** The `phone:` link opens `m#/s/<id>/gate`, and that page does not show this TODO list. §12 asks for the list on the "station gate 頁" only. If the phone should list the round's TODOs too, that is H's `MobileSession.tsx`.

8. **`TodoPanel`'s position label.** The panel says "<狀態名> 第 n / 56 條". The n counts the whole gate list in gate order, not rows within that state. `TodoPanel.tsx` is not J's, so it is left as is for tune.
