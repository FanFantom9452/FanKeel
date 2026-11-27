# Group J notes — files §8 needs that J's owns does not hold

Measured 11-27 on two `git archive` copies of cb1e47a67 in the task scratch. Copy jA was left as it was. Copy jB had step 3 moved into `skills/fankeel-design/mockup.md`. I ran every test file that names `SKILL.md`, `skills/` or `profile-keys` (149 files) in both copies. Tests that failed only in jB:

| test file | failing tests | why |
|---|---|---|
| tests/agents.test.js | 2 (mockup agent pinned to opus…; checks its page at the served url…) | reads step-3 text from SKILL.md |
| tests/design-direction.test.js | 1 (a sketch prompt leaves rules/mobile-web.md out…) | same |
| tests/design-guide.test.js | 2 (gate A through direction.md…; reads the guide first…) | same |
| tests/design-nature-skills.test.js | 1 | same |
| tests/design-rules.test.js | 1 (CJK type wins) | same |
| tests/design-screen-jobs-docs.test.js | 1 | same |
| tests/design-skill-inject.test.js | 2 (reads design.skill…; line 165 names design.skill) | text, and a hard-coded line 165 |
| tests/design-traits-phone.test.js | 1 | same |
| tests/design-traits-saas.test.js | 1 | same |
| tests/design-use-block.test.js | 4 | same |
| tests/design-user-map.test.js | 4 | same, and one order check (flow before screens sits in step 3) |
| tests/design-widths.test.js | 1 | same |
| tests/fanout-text.test.js | 1 | same |
| tests/render-design-review.test.js | 2 | same |
| tests/render-walk.test.js | 1 | same |
| tests/situation.test.js | 1 | same |
| tests/tune-overlay.test.js | 2 (assistant and items; how to read an item's marks) | same |
| tests/profile-design-phone.test.js | 1 | finds the 關卡 A 題 2 line in SKILL.md and expects profile-keys.md to cite `SKILL.md:<n>` |
| tests/hook-reads-profile.test.js | 1 | `docs/90-agent/reference/profile-keys.md:30-31` cites `SKILL.md:165`, `:166` and `:182`, which move |

That is 19 test files and 1 doc. `skills/registry.json` does not change (I regenerated it in both copies, and the output is the same). Every other test in the 149 files had the same result in both copies.

## Resolved (11-27 fix round)

- The 16 text-only files are groups J0a and J0b, which land before J (index `build order:`). The blocked-prerequisite stop is gone from J.
- J's owns now holds `docs/90-agent/reference/profile-keys.md` and the three cite tests. J is three tasks: Task 1 makes `design-skill-inject` and `profile-design-phone` find their line in SKILL.md or mockup.md (green before and after the move), Task 2 moves step 3, repoints the cites by matching line text and lowers the cap, Task 3 regenerates the registry and runs the eval.
- Checked on a `git archive` copy of cb1e47a67 with J0a's `designSkillText` copied in. Task 1's new tests passed before the move (11 of 11). The old tests failed after it (3). After Task 2's script (cites `SKILL.md:165/166/182` became `mockup.md:81/82/98`), the new tests, `hook-reads-profile` and `skill-size` with the pin test and cap 12600 all passed (14 of 14). I did not run the 16 J0a/J0b files on that copy, because their swaps are not built yet.

## For the session: index Coverage numbering

Splitting the old Task 1 shifted J's task numbers. The index `## Coverage` rows still say "J Task 1" for the move and "J Task 2" for the registry and the eval. Now the move is J Task 2 (with Task 1 for the cite tests), and the registry and eval are J Task 3. The row "SKILL.md is under the new cap…" now reads J Task 2, J Task 3. I left the index unchanged.

## Not checked

- Whether `claude -p` under `scripts/eval.js` really loads `fankeel:fankeel-design` through the Skill tool when the prompt names it. The scratch cases include a control grader (`loads-design`), but I did not run them, because that spends money.
- The cost of the eval: two 14-case runs at about $1.40 each (11-05 figure), plus two single cases and any reruns, so roughly $3–5.
