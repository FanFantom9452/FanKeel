# D design-rules — notes for the plan session

Revised after the index gave D `tests/design-rules.test.js`, `docs/90-agent/reference/ui-guide.md` and `docs/90-agent/reference/design-sources/designmotionhq-precise.md`.

1. Done in the plan now: `designmotionhq` is in `TAGS` (Task 1), every touched line ends `[<original tag>] [designmotionhq]` as nine-contrary :72 orders it; ui-guide.md:276 gets the FAQ note before `來源：` (Task 1); designmotionhq-precise.md lists all 41 「更精確」 rows with 已收進 path:line / 排除 / 未收 and a reason, checked row for row by `tests/design-rules-contrary.test.js` (Task 3).

2. Did not fit — two write-backs deferred. The work needs eleven `Modify:` files (data-extremes, saas, a11y, operate, motion, mobile-web, landing, design-guide, mockup.md, ui-guide.md, designmotionhq-precise.md) against 3 tasks × `FILE_CAP` 3 = 9 (`TASK_CAP` 3, lib/planindex.js; `FILE_CAP`, lib/plantasks.js:464). The two smallest, one line each, are left out: a11y.md:13 (p-46#2, focus ring about 2px outside with `outline-offset`, extract :473) and motion.md:26 (p-62#1, accordion `grid-template-rows` 0fr→1fr, extract :459). Both are marked 「未收」 with the reason in designmotionhq-precise.md and in `DEFERRED`. Ask: file a follow-up TODO for them (exact lines are in the previous plan revision: `[designmotionhq]` before `[addy-a11y]`/`[emil]`, now to be written `[addy-a11y] [designmotionhq]` / `[emil] [designmotionhq]`), or give the two to another group with free slots. Moving them later means moving the two rows from `DEFERRED` to `PRECISE` (with lines 13 and 26) and from 未收 to 已收進 in the page.

3. `docs/90-agent/todo/design-23.md` and `design-24.md` — design-35's 完成條件 wants one line in each body pointing at docs/90-agent/judgements/2026-11-26-nine-contrary-rules.md. These are TODO files; do it with `scripts/todo.js` at land.

4. Scope of design-27 in D: only the 41 「更精確」 rows under 「放回現有模組」 (docs/90-agent/judgements/2026-11-26-designmotionhq-extract.md:417-498). The 精 rows inside the scene sections (:197-415) go to the scene cards (group E, design-24; user answer 1). The 15 rows with only an id (:508) need C's 補讀 (design-29). design-27 stays open until E, C and the two deferred rows are recorded.

5. `docs/90-agent/reference/design-sources/designmotionhq-precise.md` sits inside C's owned directory (index row C owns `docs/90-agent/reference/design-sources/`); the index lint gives the file to D as the more specific owner. Nothing links to the page yet; C's `design-sources.md` designmotionhq row is the natural place for the link (C's file, not D's).

6. `skills/registry.json` (index 共用介面, D → E): the generator reads SKILL.md and the rendered stage prompts (lib/stage-registry.js:55-87), not mockup.md. Task 3 runs `node scripts/stage-registry.js` and checks with `git diff --exit-code` that the file did not change, and lists it under `Read:`.

7. ui-guide.md's `last_verified` (2026-11-07) is left as is: the edit adds one note to one line and does not re-verify the page.
