---
status: design-intent
task: task-20261127T011637
---

# Station v3: overview first, details one click away

Approach: build the redesigned Station first, as a second front end at `/v3` beside the current one, out of the five approved mockups. Its pages read new small endpoints and never the 12.9 MB `station-data.js`, and the user tunes them on live data as each page lands. After that, land the three flow pieces: staged design rules, a front-end guard that requires scenarios, and a generated page ↔ route ↔ test table.

Source of record: `.fankeel/build/task-20261127T011637/design-2.md`. It holds the Situation (Q1–Q8, confirmed), ## Use, the flow table F1–F6, the data tables, ## 功能切割, the measured load, the user's feedback and ## 圖表規則.

## Approved mockups (user, 11-27)

| screen | file under `.fankeel/build/2026-11-27-station-redesign/` | answers |
|---|---|---|
| Home | `mockup.html?frame=home` | Q1, Q2, Q4 |
| Task page | `mockup.html?frame=task` | Q3, Q5 |
| Task list | `mockup.html?frame=list` | Q5 |
| 回顧・花費 | `mockup-F4.html` | Q6 |
| 回顧總覽 | `mockup-F5.html` | Q7 |
| Pane overview, 328×512 | `mockup-F6.html` | Q8 |

The user's decisions, in their words:

- 「我不希望 主畫面需要上下SCROLL」: every screen fits 1440×900; panels may scroll inside their own box.
- 「你又有點太專注在任務」: the home is an overview, and the task card is a detail.
- 「上個版本…根據 LOGO 配色…透過 TAB 設計切換」: keep the current tokens, gold accent and tab strips.
- 「沒有套用真實的資料」: real lengths, with a truncation rule for each field, as written in the mockups.
- 「額度表可以用 長條圖」 and 「近期花費表」: quota as bars, plus a 30-day spend chart on the home.
- No 3D charts: use top-N plus 其他, sparklines, heat grids, and at most 5 colours.
- 「真的做 /v3」, then 「阿我現在不能看 V3 馬上做調整嗎?」: `/v3` is built first and tuned on live data, and the three flow pieces follow. This reverses design-2 scope item 4's 「用前三件重做 Station」.

## 1. v3 data

- New module `lib/station-v3.js` turns the server's shared model (`sharedModel()`, which reuses `rowMemo`) into the small payloads below. Its pages never get the full model.
- `nowOf(model, nowMs)` returns the home payload:
  - the waiting gates in full
  - the running rows
  - the 5 most recent ended rows
  - counts over every session
  - quota per account and window
  - today, week and 30 days of spend by day, kind and model
  - landed today
  - the stopped count with its oldest
- `sessionsOf(model, query)` pages every session 50 at a time. It filters by `state` and searches task name, session id and project.
- `spendOf(model, query)` sums 7, 30 or 90 days of `days[]` rows by task, kind, model, session, stage or agent type. It returns the top rows plus 其他, a 30-day sparkline per row, and the detail of the selected row: daily, kinds, models, agents, and the day × stage heat grid.
- `cardOf(root, id, opts)` builds one task card from `focusOf` (lib/station.js:1436), which reads one entry, its plans and its handoff without a full gather. It adds the memo row's spend.
- `tabOf(root, id, tab, opts)` loads one tab on open: files, diff, chat, dispatch or spend.
- `gateOf(root, id, opts)` returns the gate's question, its options with their descriptions, the plain lines, the basis links and the last answer.

## 2. v3 routes

- `scripts/station.js` serves `/station/v3/now.json`, `/station/v3/sessions`, `/station/v3/spend`, `/station/v3/s/<id>/card`, `/station/v3/s/<id>/gate` and `/station/v3/s/<id>/tab/<tab>`. Each one sends an `ETag`, and a request whose `If-None-Match` matches gets 304 with an empty body.
- v2's `/station/spend?from=&to=&top=` (scripts/station.js:872, used by Spend.tsx:329) and `/station/station-data.js` stay unchanged.
- `/v3` serves `assets/station-v3/index.html`, and `STATIC_V3` serves its assets the way `STATIC_V2` does (:97). A tailnet request without a paired device goes to `/m`, as `/v2` does.
- Answers reuse `POST /answer` (:1547) unchanged.

## 3. v3 build and shell

- `station-ui/vite.config.ts` gains a second lib-mode build into `assets/station-v3/`, with its own outDir, so v2's `emptyOutDir` leaves it alone. The bundle is committed.
- `station-ui/src/v3/` has its own entry and its own fetch layer, `api.ts`, which keeps an ETag per path and polls every 3 s. It imports neither `lib/poll.js`, which polls station-data.js (:33), nor `lib/spend.ts`'s `factsOf`, which reads data.sessions (:89).
- The shell has three top tabs, 首頁｜任務｜回顧. The bell shows the waiting count and opens a gate drawer. ⌘K searches tasks and files, and it replaces the old Files page. It uses the current `app.css` and `review.css` tokens.

## 4. v3 home and task list

- The home matches `mockup.html?frame=home`:
  - 等你決定: the longest-waiting gate open, answerable inline
  - 在跑: running rows only, plus 最近結束
  - quota bars
  - 30-day spend bars with a hover split
  - 今日落地
  - 停了沒收 with 清掉
- The task list matches `mockup.html?frame=list`: a search box, 全部｜在跑｜停了沒收｜已結束 tabs, 50 rows per page, and the next page loaded on scroll.
- Neither page scrolls at 1440×900.

## 5. v3 task page and gate page

- The task page matches `mockup.html?frame=task`: the six-stage route with time and cost, the inline gate, and the tabs 經過｜改的檔｜diff｜對話｜派工｜花費. Each tab loads on open and scrolls inside its own box.
- The gate page shows the question, options, plain lines, basis, typed answer, send, and the receipt of 已送出 and its time. It posts to `/answer`.

## 6. v3 回顧

- 回顧總覽 matches `mockup-F5.html`:
  - four large figures: 落地, 額度, 文件健康, 花費
  - a smaller row of the other KPIs
  - 重點 as the main body
  - weekly $/任務 bars
- It reads the existing `/station/review.json` and `/station/docs-health`.
- 回顧・花費 matches `mockup-F4.html`:
  - one control row: range, 依什麼分 and 帳號
  - a table with sparklines, where the model view folds the five prices into one expandable 單價 cell
  - a detail panel that follows the selected row
- The sub-tabs 週報, 文件健康 and 探索 link to today's pages.

## 7. Pane overview

- The overview's first row is one of three: the gate countdown with ›, the terminal wait 已等 N 分 ›, or 不需要你.
- The terminal wait is keyed on `gateAt`. gateClose deletes it (lib/registry.js:802), so the row clears.
- The rows below it show the task, the stage dots, what it is doing now, spend, the TODO summary and the foot, at 328×512 with no scroll. This matches `mockup-F6.html`.

## 8. Staged design rules

- `skills/fankeel-design/SKILL.md` step 3, 「The mockup」, moves into `skills/fankeel-design/mockup.md`, leaving a one-line pointer. `tests/skill-size.test.js` lowers the `fankeel-design` cap in the same change, and the tests that assert skill text read the new file. This follows judgement 2026-11-24-workflow-users-first.md:171-177.
- `skills/registry.json` is regenerated.
- The 11-05 slimming eval runs before and after the change. If it scores worse, the change stops and the result is recorded.

## 9. Scenario-required front-end guard

- `hooks/guard.js` moves the Situation check from mockup dispatch (:391) to editing front-end files (`station-ui/**`, render.json `src`). A new page or block is refused until a confirmed Situation and block table exist.
- A bug fix to an existing block passes when the task's design names the block and its Q.

## 10. Page ↔ route ↔ test table

- `scripts/blocks.js` builds the table from three sources: page `data-block`, component `fetch('/station/…')`, and a test-file `// covers: <page>#<block>` header.
- `blocks.js --affected <page>` lists the tests that guard a removed or renamed block.
- `skills/fankeel-verify/SKILL.md` runs it on changed pages.

## Files

| file | change |
|---|---|
| `lib/station-v3.js` | §1 payload builders |
| `scripts/station.js` | §2 routes, ETag, `/v3` |
| `station-ui/vite.config.ts` | §3 second build |
| `station-ui/src/v3/` | §3–§6 shell and pages |
| `assets/station-v3/` | §3 committed bundle |
| `.fankeel/render.json` | v3-home, v3-task, v3-list, v3-gate, v3-review, v3-spend |
| `hooks/pane-status.ts`, `hooks/pane.ts`, `hooks/pane-svg.ts` | §7 |
| `skills/fankeel-design/SKILL.md`, `skills/fankeel-design/mockup.md`, `tests/skill-size.test.js`, `skills/registry.json` | §8 |
| `hooks/guard.js`, `lib/situation.js` | §9 |
| `scripts/blocks.js`, `skills/fankeel-verify/SKILL.md` | §10 |

Cut, with reasons:

- Persisting `rowMemo` across restarts is cut. The cold gather is 1.83 s once per server start, not once per poll.
- The Pane's other five tabs keep today's look. The TODO 「Pane TODO｜其餘畫面沒畫」 stays open.
- 週報, 文件健康 and 探索 keep today's pages until they are tuned.
- The phone page `/m` is unchanged.

## What proves it done

| check | how |
|---|---|
| The `/v3` home makes no `station-data.js` request and its requests total ≤50 KB with 987 sessions; `/` fetches 12,864,473 B per poll today | the network log from render.js, recorded at verify |
| A poll with nothing changed gets 304 with an empty body | a test on each `/station/v3/*` route |
| A task card and the list's first page each load ≤100 KB | the same network log |
| Every v3 page at 1440×900 has no page scroll | the render review against each mockup |
| SKILL.md is under the new cap, a screenless design task does not read `mockup.md`, and the eval is not worse | the skill-size test, a transcript check, the eval |
| Editing `station-ui/src/v3/` with no confirmed Situation is refused | a guard test that fails today |
| Removing a `data-block` makes `blocks.js --affected` name the test that covers it | a blocks test |

against the map: `.fankeel/map.md` station rows (station.js, station-ui) and the design skill row. The new route and paths do not conflict with `/`, `/v2` or `/m`.

unverified: the tab payloads for diff and chat read the transcript. Their size on a long task (4,000 messages) is not measured; the plan's tab task measures it first.
