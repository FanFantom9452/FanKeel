# Group F memory — notes for the plan session

1. **`.fankeel/audit.json` needs to be in F's `owns`.** Task 3 step 5 marks the pairs judged with `memory-check.js --judged`, which writes the `judged` array of `.fankeel/audit.json` (`scripts/memory-check.js:226-236`; tracked in git). The file is in no row's `owns`, so the plan names it only in the command step, not under `Modify:`. Add it to row F, or say which group owns it.

2. **compact-9 departs from §6's either/or. Raise it at the gate.** §6 says: add retain lines only if the measured summary dropped a user correction, otherwise close as measured with no change. I probed at plan time (2026-11-26) with a read-only script over all 99 compaction summaries in `C:/Users/user/.claude/projects/F--ymlab-fankeel/*.jsonl`:
   - Every one has `trigger: auto` at 266k–320k tokens, which is below `MAIN_AT` 350000.
   - Every one has Claude Code's built-in `4. Errors and fixes:` and `6. All user messages:` sections, so the built-in prompt does keep user corrections.
   - None holds a line of `instructionsFor`.

   So no summary on disk is known to come from the hook's `$.session.compact({ instructions })`. Whether those instructions are added to the built-in prompt or replace it is still unmeasured, and that is the premise compact-9.md:17 flags. Task 1 adds the three lines either way: they cost nothing if added, and they are the only guard if they replace. If the user wants the strict reading of §6, drop Task 1 steps 2-5 and close compact-9 as `measured-no-change` with the step 1 record.

3. **Pair `284f688613` needs the user's word.** This is `skills/fankeel-design/SKILL.md:72` × `agents/fankeel-implementer.md:51`, the "need not exist / already in this repository" ladder. dedup-1.md:29 says a person has to confirm it is deliberate. Put it to the user at the plan gate. Task 3 step 5 judges it only on a yes. Otherwise it stays listed and land says so.

4. **No skill text is edited, although `skills/fankeel/SKILL.md` and `skills/fankeel-survey/SKILL.md` are owned.** Pair `7de0ffeeee` (the Class/Route table) is a deliberate copy: `tests/route.test.js:246-282` says so and holds all three copies to `lib/stages.js` `CLASSES`. It is judged, not merged. Both files appear only as `Read:`.

5. **Five of the 19 pairs are resolved in code, not judged.** They are import blocks (`require`/`import`), and Task 2 makes `paragraphs()` skip those lines. That leaves 14 to judge (13 plus `284f688613`).
