---
status: design-intent
task: task-20261127T011637
---

# Station v3: overview first, details one click away

Approach: build the redesigned Station first, as a second front end at `/v3` beside the current one, out of the five approved mockups. Its pages read new small endpoints and never the 12.9 MB `station-data.js`, and the user tunes them on live data as each page lands. After that, land the three flow pieces: staged design rules, a front-end guard that requires scenarios, and a generated page ↔ route ↔ test table.

Source of record: `.fankeel/build/task-20261127T011637/design-2.md`. It holds the scope (items 1–4, with item 4 「用前三件重做 Station」), the Situation (Q1–Q8, confirmed), ## Use, the flow table F1–F6, the data tables, ## 功能切割, the measured load, the user's feedback and ## 圖表規則.

## Approved mockups (user, 11-27)

| screen | file under `.fankeel/build/2026-11-27-station-redesign/` | answers |
|---|---|---|
| Home: 等你決定, 在跑 + 最近結束, quota bars, 30-day spend, 今日落地, 停了沒收 | `mockup.html?frame=home` | Q1, Q2, Q4 |
| Task page: route, inline gate, tabs 經過｜改的檔｜diff｜對話｜派工｜花費 | `mockup.html?frame=task` | Q3, Q5 |
| Task list: search, 全部｜在跑｜停了沒收｜已結束, 50 per page | `mockup.html?frame=list` | Q5 |
| 回顧・花費: one control row, splits 任務｜成分｜model｜session｜stage｜agent 類型, detail follows selection, day × stage heat grid | `mockup-F4.html` | Q6 |
| 回顧總覽: four big figures, 重點 as main body, weekly $/任務 bars | `mockup-F5.html` | Q7 |
| Pane overview, 328×512 | `mockup-F6.html` | Q8 |

The user's decisions, in their words:
- 「我不希望 主畫面需要上下SCROLL」: every screen fits 1440×900. Panels may scroll inside their own box.
- 「你又有點太專注在任務」: the home is an overview, and the task card is a detail.
- 「上個版本…根據 LOGO 配色…透過 TAB 設計切換」: keep the current tokens, gold accent and tab strips.
- 「沒有套用真實的資料」: real lengths, with a truncation rule for each field (in the mockups).
- 「額度表可以用 長條圖」 and 「近期花費表」: quota as bars, plus a 30-day spend chart on the home.
- No 3D charts: use top-N plus 其他, sparklines, heat grids, at most 5 colours.
- 「真的做 /v3」: build it for real and tune it there, with no throwaway prototype.
- 「阿我現在不能看 V3 馬上做調整嗎?」 (at the Design→Plan gate): `/v3` comes first, and the three flow pieces follow. This reverses design-2 scope item 4's 「用前三件重做 Station」.

## Files

### Piece 1: staged design rules (judgement 2026-11-24-workflow-users-first.md:171-177)

| file | change | dispatch |
|---|---|---|
| `skills/fankeel-design/SKILL.md` | step 3 「The mockup」 moves to a step file, leaving a one-line pointer (as `direction.md` did on 11-19) | implementer, opus |
| `skills/fankeel-design/mockup.md` (new) | the moved step, read only when the task has a screen | same task |
| `tests/skill-size.test.js` | lower the `fankeel-design` cap in the same change; text-asserting tests read the new file | same task |
| `skills/registry.json` | regenerated | same task |
| eval (the 11-05 slimming measure) | before and after; it stops here if worse | implementer, sonnet, runs the eval only |

### Piece 2: scenario-required guard (user chose 分大小)

| file | change | dispatch |
|---|---|---|
| `hooks/guard.js` | the check moves from mockup dispatch (:391) to editing front-end files (`station-ui/**`, render.json `src`). A new page or block is refused without a confirmed Situation and block table; a bug fix names its block and Q. | implementer, opus |
| `lib/situation.js` | a helper that answers "is this a new block" against the block table | same task |

### Piece 3: page ↔ route ↔ test table

| file | change | dispatch |
|---|---|---|
| `scripts/blocks.js` (new) | builds the table from page `data-block`, `fetch('/station/…')` and test `// covers: <page>#<block>`; `--affected <page>` lists the tests guarding removed or renamed blocks | implementer, sonnet |
| `skills/fankeel-verify/SKILL.md` | verify runs `blocks.js --affected` on changed pages | same task |

### Piece 4: Station v3 (first)

| file | change | dispatch |
|---|---|---|
| `lib/station.js` | extends the existing `rowMemo` (:390-405, :712; keyed on entry file, transcript and liveness) with all-session counts, and persists it across restarts | implementer, opus |
| `scripts/station.js` | new paths, so v2's `/station/spend?from=&to=&top=` (:872, used by Spend.tsx:329) stays as it is: `/station/v3/now.json` (waiting and running rows, counts, quota, today/week/30-day spend); `/station/v3/sessions?cursor=&limit=50&q=&state=`; `/station/v3/s/<id>/card` (tabs load on open, built from `serializeDetail`/`focusOf` without a full gather); `/station/v3/s/<id>/gate` (question, options, basis first section, typed answer and receipt); `/station/v3/spend?days=&by=task|kind|model|session|stage|agent&account=&row=`; ETag/304 on all of them; serve `/v3` plus `STATIC_V3` like :97 | implementer, opus |
| `station-ui/vite.config.ts` | a second lib-mode build into `assets/station-v3/` (its own outDir, so v2's `emptyOutDir` does not wipe it) | implementer, sonnet |
| `assets/station-v3/` | the committed bundle | built, committed with the pages |
| `station-ui/src/v3/` | shell (three tabs 首頁｜任務｜回顧, bell with count opening GateDrawer, ⌘K that also opens files as the old Files page did), Home, Task, TaskList, Gate page, ReviewOverview, Spend. It imports neither `lib/poll.js` (it polls station-data.js, :33) nor `lib/spend.ts` `factsOf` (reads data.sessions, :89); it has its own fetch of the v3 paths. | implementer, sonnet per page, the mockup as its brief |
| `hooks/pane-status.ts`, `hooks/pane.ts`, `hooks/pane-svg.ts` | overview first row: gate countdown, terminal wait, or 不需要你. Terminal wait is keyed on `gateAt` (gateClose deletes it, lib/registry.js:802), not `gateAsked`. | implementer, sonnet |
| `.fankeel/render.json` | v3-home, v3-task, v3-list, v3-gate, v3-review, v3-spend, plus extreme states | with each page |

Order: v3 endpoints → home → task, list and gate page → 回顧 → Pane, with the user tuning each page on `/v3` as it lands. Then piece 1 → 2 → 3. Piece 3's table is generated from the v3 pages that already exist. `/` and `/v2` stay untouched until the user switches.

Cut, with reasons:
- The Pane's other five tabs keep today's look. The TODO 「Pane TODO｜其餘畫面沒畫」 stays open.
- The 週報, 文件健康 and 探索 detail pages keep today's pages until they are tuned.
- The phone page `/m` is unchanged.

proves it done:
- **Home network log:** opening `/v3` on this machine (987 sessions) makes no `station-data.js` request, and the home's requests total ≤50 KB. Shown in render.js's network log. Today `/` fetches 12,864,473 B per poll.
- **Unchanged poll:** a second poll with nothing changed gets 304 with an empty body.
- **Card and list:** opening a task card and the list's first page each load ≤100 KB.
- **Render review:** every v3 page against its mockup at 1440×900 has no page scroll.
- **Piece 1:** SKILL.md under the new cap; a design task with no screen does not read `mockup.md`; the eval is not worse.
- **Piece 2:** editing `station-ui/src/v3/` before a confirmed Situation is refused, and the test fails today.
- **Piece 3:** removing a `data-block` makes `blocks.js --affected` name the test that covers it.

against the map: `.fankeel/map.md` station rows (station.js, station-ui) and the design skill row. The new route and paths do not conflict with `/`, `/v2` or `/m`.

unverified: whether `serializeDetail`/`focusOf` can build one card without the full gather; to be checked first in plan.
