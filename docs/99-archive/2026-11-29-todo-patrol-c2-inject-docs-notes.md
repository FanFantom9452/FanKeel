# C2 inject-docs — notes for the plan session

1. **`tests/input-check.test.js` is in no row's owns.** C's Task 1 turns :133 red by moving `BLOCK_CAP` 2640 → 2990. C2's Task 1 turns :133 and :135 red again by changing `chars` → `bytes`.
   - Suggestion: put the file in row C's owns, using the both-labels patterns in C's notes item 9. tests/inject-docs.test.js then pins the exact `bytes` label.
   - If row C2 takes the file instead, its Task 1 would set :133 to `cap 2,990 bytes` and :135 to `' bytes'`. C's Task 1 would still leave it red until C2 lands.
2. `scripts/task.js:1647-1652` is left alone, as asked. Row B owns it.
   - Its line `'room under ' + BLOCK_CAP + ': '` already reads `room under 2990` once C lands. The numbers it prints are bytes, from `blockSizes`, but no unit is named.
   - If B wants the unit, it would print `room under 2990 bytes:`. tests/profile.test.js:555, :556 and :571 (row C) match `room under 2990: `, so C's regexes would need to change in the same step.
3. `skills/fankeel/SKILL.md:279` never said 2400. It said `its byte budget`, which went stale when C removed the per-stage budgets. Task 2 rewrites it to the three caps.
   - The fankeel skill has 31 bytes of room under tests/skill-size.test.js:19. The rewrite adds 20 bytes.
4. HEAD moved to 6d40a4888 while this was written. The line numbers here were read at that commit. Row C's plan says a6c1576db.
