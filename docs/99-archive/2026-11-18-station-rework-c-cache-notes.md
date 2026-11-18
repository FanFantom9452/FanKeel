# C cache — notes for the index owner

1. **The controller rule in `lib/render.js` is not changed.** cache-2's TODO names it, but the controller's rule text lives in `lib/stages.js` (`AWAIT_RULE`, `controlRules`), and `renderMachine`'s build block measures 1355 at the reference root against the 1400 `tests/render-machine.test.js:42` asserts — 45 characters, too few for a rule naming `await.js --resume`. Neither file is in any group's `owns`. As cache-1 did (`docs/99-archive/2026-11-18-todo-patrol-d-stages-notes.md` point 4), the instruction rides on `scripts/await.js`'s printed lines: a `resume:` line on a workflow hand-over and a `wake:` line on `handoff`/`returned`. What `lib/render.js` changes is the stage agent's brief (Task 2).

2. **The largest measured cause is not routable from this group's files.** `rewrite-cause: 等子 agent` (5/7 bundles, `docs/90-agent/records/2026-11.md:2374`) is a brain that ends its turn `waiting` on its own subagents; the harness wakes it per child (`lib/children.js:52-59`, the hand-back held by `hooks/budget.js`), and no controller line comes before that wake. Only the fan-outs that already go through the controller as a Workflow (`dispatch.workflow` on for survey/verify/audit and the judge's readers; a build `groups` row of three or more) are covered, by Task 1's workflow `resume:` line. Closing the rest needs a decision outside `scripts/await.js` and `lib/render.js` — e.g. brains handing back before a long wait and `lib/handoff.js` watching the children for the controller — and a TODO for it should be filed at land.

3. **The judge's `Workflow returned:`** (`lib/render.js` judge brief, `scripts/fanout.js ask`) has no in-flight mark and no await, so `--resume` cannot read its idle time; not covered.

4. **完成條件** (`conversation.js --rewrites` reads 0 for 等子 agent and 等背景指令) can only be read on a real session after landing.

5. **Taken in this revision:** group I notes item 1 (`RETURN_RULES[2]` skipped for `fankeel-mockup` at `lib/render.js:988`) is now Task 2 step 3, tested in `tests/await-idle-return.test.js`. Items 1-4 above stay open; none is resolved by it.
