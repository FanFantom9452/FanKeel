**Unit:** all the per-prompt caps count JS string `.length` (UTF-16 code units), not bytes or tokens. The plugin root is counted as if it were 59 characters long (`lib/render.js:842-848`).

| Cap (a size must be strictly below it, except `budget`) | Where |
|---|---|
| Full block: 2640; survey 2720; land 2670 | `tests/render.test.js:582` |
| Fully populated worst case: 3400 | `tests/render.test.js:528` |
| Controlled block, `render` and `renderResume`: 2400 (build with a running-agent mark: 2542) | `tests/render.test.js:802,806,826,856` |
| Init block: 1400 (with the input line: 2400) | `tests/render.test.js:607,619,629,636,746,765` |
| Design with handoff and verify with security.local: 2640; bounded design with mockup: `BLOCK_CAP` | `tests/render.test.js:942,956,971` |
| `BLOCK_CAP = 2640` | `lib/render.js:843` |
| Separate `budget`: UTF-8 **bytes** of the raw rules, `<=` allowed | `tests/stages.test.js:1263` |

Of your line hints, 20-30 is a fixture comment and 420 isn't a cap; the init cap near 603 is at line 607.

**Command:** run from `F:/ymlab/fankeel` as inline `node -e`, with no temp file. It required `lib/render.js` and `lib/stages.js` and used the fixture and four profiles from the per-stage test, keeping the largest result per stage. The controlled profile "C" is profile #1 plus `stage.agents` set to all stages, with `root:'/r'`. It called `render`, `renderMachine`, `renderResume` and `blockSizes`, splitting output by line with the output shape as one block. The full script is in the tool call above. A second one-liner took `Buffer.byteLength(s.rules.join('\n'))` over `STAGES`.

Headroom below is cap minus size, so only headroom−1 characters can be added.

| Stage | Full / cap / headroom | Slim (`renderMachine`) | Controlled full / 2400 / headroom | Rule bytes / budget |
|---|---|---|---|---|
| survey | 2708 / 2720 / 12 | 1359 | 2204 / 196 | 695 / 2820 |
| design | 2611 / 2640 / 29 | 1226 | 2071 / 329 | 708 / 2790 |
| plan | 2610 / 2640 / 30 | 1218 | 2054 / 346 | 980 / 2760 |
| build | 2613 / 2640 / 27 | 1363 | 2196 / 204 | 900 / 2760 |
| verify | 2523 / 2640 / 117 | 1226 | 2061 / 339 | 814 / 2790 |
| audit | 2617 / 2640 / 23 | 1100 | 1938 / 462 | 497 / 2790 |
| land | 2661 / 2670 / 9 | 1069 | 1905 / 495 | 681 / 2900 |

- **Slim variant:** it exists only for controlled stages (`lib/render.js:209-227`), and I found no cap assertion for it.
- **`renderResume` under C:** survey to land measured 2538, 2405, 2388, 2530, 2395, 2272, 2239. Some exceed 2400, but this isn't a test failure: C has profile `sources`, which I infer adds the `profile:` line (`lib/render.js:513-514`). The test's profile has none (`tests/render.test.js:811-826`).
- **Raw `blockSizes` (`lib/render.js:853`), survey to land:**
  - No profile: 2708, 2451, 2610, 2613, 2523, 2617, 2533.
  - Profile #1: 2708, 2611, 2610, 2613, 2523, 2617, 2661.
  - C: 2204, 2071, 2054, 2196, 2061, 1938, 1905.
- **Over `BLOCK_CAP`:** with profile #1, survey (2708) and land (2661) exceed 2640. `scripts/task.js:1626` treats `>=2640` as over, while the tests allow these two more room (`tests/render.test.js:582`, `tests/profile.test.js:559-560`).

**Three largest full-block entries** (A0 is the first shared rule, `lib/stages.js:125`; "gate plain" is `lib/plain.js:217`):

| Stage (`lib/stages.js`) | Largest three |
|---|---|
| survey | shape 587 (`:236`), A0 397, scoping rule 250 (`:231`) |
| design | shape 428 (`:277`), A0 395, gate plain 221 |
| plan | A0 433, Dispatch-line rule 222 (`:299`), gate plain 221 |
| build | A0 397, shape 313 (`:329`), gate plain 221 |
| verify | A0 396, shape 291 (`:357`), adversary rule 232 (`:349`) |
| audit | shape 687 (`:383`), A0 395, gate plain 221 |
| land | A0 379, shape 314 (`:429`), gate plain 221 |

**Controlled largest three** (print path `lib/stages.js:935` / await `:878` / third):
- survey 352 / 297 / survey links 281 (`:896`). For the others, the third is the stage-move rule, 259 (`:937`).
- design 352 / 297; plan 350 / 295; build 351 / 296.
- verify 352 / 297; audit 378 / 296; land 350 / 295.

**Identical in all seven full blocks: 666**
- Rules: background 87, say-what-you-did 194 and CJK 114 (`lib/stages.js:126-128`), plus gate plain 221.
- The `stage rules:` heading is 12.
- `touched:` is 38, but it matches only because the fixture's claims do (`lib/render.js:335`). Real fixed overhead is therefore **628**.

**Identical in all seven controlled blocks: 562**
- TODO rule 115 (`lib/stages.js:924`), stage-move rule 259 (`:937`), output shape 68 (`:940`) and heading 12: **454** fixed.
- The other 108 is `touched:` 38 and the `<plugin>` line 70.

| Full stage | Fixed 628, share of total | A0 (mostly shared; next-stage label varies) | Stage rules + shape | Header and plugin lines | Newlines |
|---|---|---|---|---|---|
| survey | 23.2% | 397 | 1339 | 323 | 21 |
| design | 24.1% | 395 | 1315 | 253 | 20 |
| plan | 24.1% | 433 | 1213 | 316 | 20 |
| build | 24.0% | 397 | 1251 | 317 | 20 |
| verify | 24.9% | 396 | 1160 | 318 | 21 |
| audit | 24.0% | 395 | 1252 | 322 | 20 |
| land | 23.6% | 379 | 1309 | 321 | 24 |

**Sent every turn but only sometimes relevant.** All rules print at `lib/render.js:263` and shapes at `:265-268`; the paths below are where the text lives, in `lib/stages.js`. The "applies when" calls are my reading of the wording.
- **Frontend only:** the design mockup rule, 159 (`:275`). It depends only on `design.mockup`, plus the controlled-design filter at `:653`. I saw no frontend check there or in `mockupClause` (`lib/profile.js:956-964`). The survey `scale:` shape line (`:248`) also appears with no screen and asks for "none".
- **Only in the fankeel repo:** survey, 56 (`:228`) and audit, 59 (`:377`).
- **Only with a plan:** the build ledger rule, 201 (`:321`), and land's decision-record rule, 176 (`:425-427`; the profile picks the variant, not whether a plan exists).
- **Only when its event happens:**
  - Verify's "half-built or docs-only" rule, 76 (`:346`).
  - Audit's fortnightly pass, 140 (`:376`).
  - Survey's capped, truncated or no-match handling, 250 (`:231`).
- **Workflow:** `:231`, `:349` and `:378` mention a workflow in every full block. The last two say "where the host opens it"; none is gated on `dispatch.workflow`.
- **Away or handover:** land's `還剩什麼: 收工清單`, 25 (`:415`), is tied to a list I take to come from those modes. I saw no standalone away rule in the blocks.
- **Stage agents:** controlled-only rules are correctly left out of full blocks. Inside controlled blocks these still print before their event:
  - TODO (`:924`) and build groups (`:931`).
  - Commit (`:932`) and survey links (`:936`; included only when linked).
  - Stage move (`:937`) and answer relay (`:938`).
  - The slim variant drops TODO, dispatch, stage move and answer relay (`lib/render.js:207,217`).
- **Gate only:** gate plain, 221 (`lib/plain.js:217`), matters only at a gate.
- **Already conditional:** the `<plugin>` line (`lib/render.js:260`) and `touched:` (`:335`).

The working tree already had many modified and untracked files, and I wrote nothing to it. A status check limited to `lib`, `hooks/inject.js` and the render and stages tests printed no changes.

could not check: I ran no tests; I didn't measure the 3400 worst case, init, running-agent-mark, bounded-route or `security.local` variants; real sessions add lines this fixture lacks (notes, other sessions, context, gate links), and I didn't compare against a live injection.