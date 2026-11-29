# K2 design-runs — notes for the plan session

1. **The real output paths differ from the index's `owns` cell** (index :48 allows this). The TODO entries name these paths, and their acceptance lines measure them:
   - design-32: `docs/90-agent/reports/design-scene-trial.md` (design-32.md:32), not `design-scene-card-trial.md`.
   - design-37: the directory `docs/90-agent/reports/evidence/four-model-station-retest/`, holding prompt.md, sketch-F/O/S/H.html, compare.html and design.md (design-37.md:18-23). Not `docs/90-agent/reports/design-four-model-retest.md`.

   Please change K2's `owns` cell to these paths.

2. **`.fankeel/build/task-20261129T020731/design.md` needs to be in K2's `owns`.**
   - hooks/guard.js:486-506 refuses every `fankeel:fankeel-mockup` unless this task's design handoff has a confirmed `## Situation`, a `mockup:` line, a `volume:` line and precedent lines.
   - This route has no design stage, and the file does not exist at a6c1576db.
   - Plan Task 2 writes it. If the guard refuses that write during build, the fallback is to run design-37 as its own `/fankeel` task with a design stage, the way the 0.263.0 run went (task-20261127T011637).

3. **The redraw count is not on the task card, and no group owns the fix.**
   - lib/taskcard.js has no redraw row, and 0 card.md files under docs/90-agent/records/ print one. The 11-25 judgement's step ① (docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md:198-201) was never built. land-23 closed without it.
   - design-32.md:14 says 「沒有就先補」. Building it means changing lib/taskcard.js plus a test. lib/taskcard.js is in no row's `owns` (G1 only reads it).
   - The plan instead counts redraws from `.fankeel/sessions/*.json` `gates[]`, by counting `Stay in Design` and `留在 Design` answers. The report says the card half is undone.
   - The session decides: a new group, a new TODO, or leave it.

4. **design-32 will probably stay open.**
   - The second flip condition needs tasks with screens after the cards landed (b3ef33254, 11-28). Few or none exist yet.
   - The session records also show no design gates from 11-27 onward, because a session file keeps only its latest task.

5. **0.268.0 and 0.269.0 changed nothing in the design skill** beyond its version line (1fe53ce89, dcbf71424).
   - design-37 still has a valid trigger: since the 0.263.0 retest, precedents (60ed61541), the scene cards (b3ef33254) and rule write-backs landed.
   - The spec's wording, "after the 0.268.0 and 0.269.0 design skill changes", is not accurate. design.md says which commits actually changed the skill.
