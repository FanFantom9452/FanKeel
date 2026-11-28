---
status: current
last_verified: 2026-11-24
source_of_truth: docs/99-archive/2026-11-19-design-entry-gate-design.md §1-§4, from the three 2026-11-19 judgements (design-diverge-first, design-entry-gate, design-gate-wording)
---

# Direction: gate A, the four sketches, gate B

Read this when design judges the task to be front-end work. The gate strings are
Traditional Chinese; speaking another language to the user, translate them and keep the
option order, the numbers and `(Recommended)`. `(Recommended)` goes after the label of
option one, and the option this page says goes first is option one, always.

## Gate A: before anything is drawn

When: once a task, in design, after `confirmed:` is written and before the approach. If the
Situation confirmation has not gone out yet, send it and these questions in one
AskUserQuestion, four questions at most. A task that is itself a phone screen skips
question 2. `design.mockup: false` asks nothing and draws nothing. `design.mockup: auto`
asks this gate all the same; it only means nothing more is asked once it is answered, and
the page opens in the browser once drawn.

Question 1
- header: `畫面草圖`
- question: `<專案> : <任務>，這次會動到畫面（<哪個畫面>，<改什麼>，屬於<新畫面／重排版面／區塊內部修改／只改文字顏色數值>）。動工前要先畫圖嗎？`

| label | description |
|---|---|
| `先看四個方向` | 約 310K token；四張只排版草圖，一張保留現狀，不派 review；挑一張或混搭後再畫完整一張，另計。 |
| `直接畫一張` | 約 180K 到 290K token；畫完派 review，方向錯要整張重畫。 |
| `這次不畫` | 不花畫圖 token，只用文字寫做法。 |

Question 2
- header: `手機版`
- question: `這次的圖要不要加畫手機寬度？`

| label | description |
|---|---|
| `只畫桌面` | build 仍在 412 寬檢查跑版，那是檢查，不代表要做手機版。 |
| `加畫手機版` | 完整那張多畫一個 <寬度> 寬的手機畫面，草圖不加畫；token 增加多少還沒量過。 |

`<寬度>` is the phone width below, written as a number.

Question 3
- header: `草圖粗細`
- question: `如果選了先看四個方向，草圖要多細？`

| label | description |
|---|---|
| `只看排版` | 每張約 70K 到 80K token；只畫第一個畫面，最快定方向。題 1 沒選先看四個方向時，這題不採用。 |
| `多一個主要操作畫面` | 每張多畫點進去做主要那件事的畫面；四張估計約 620K token，還沒量過。題 1 沒選先看四個方向時，這題不採用。 |

Which option goes first

| this change | question 1, option one |
|---|---|
| a screen that does not exist yet; blocks added, removed or moved; navigation changed; the largest block replaced; the user asked for several options; or you cannot tell this row from the next | `先看四個方向` |
| everything stays inside existing blocks, positions and navigation untouched | `直接畫一張` |
| only words, colours, sizes, or behaviour that leaves the screen as it is | `這次不畫` |

Question 2: `加畫手機版` first when `design.phone` is `true` (`node <plugin>/scripts/task.js
profile show`) or the user map has `kind: phone-home`; otherwise `只畫桌面`. A narrow page in
`.fankeel/render.json` answers nothing: build shoots it as a check. Question 3: `只看排版`
first, unless the user said the sketches should be finer.

Away: take option one of every question and end the line below with `離開中，照建議`.

## Volume, budget and Loading

The 11-19 design wrote 12 rows for a first screen that carried 10 MB every 3 s; nothing asked how much data the screen holds. So before gate A goes out, above `confirmed:` in the last `## Situation`, the session writes two lines:

- `volume: now <rows> · year <rows> · payload <n> <B|KB|MB> — <how each number was measured>`
- `budget: <首屏預算的一句話>`

`now` and `year` count the rows of the largest list the screen holds, today and a year from now; `payload` is the bytes the first screen fetches before it shows anything, uncompressed. 1 KB is 1024 B. The numbers come from the `## Scale` table of `docs/02-architecture/users.md`, the row of the screen this task changes. A screen the table does not list is measured: count the rows on disk or in the station's data, fetch the first screen's route and take its bytes. The user is asked only for a number nothing can measure, and then inside the Situation confirmation, not as a question of its own: the confirmation shows both lines, so the user confirms the numbers with the situation.

Over 200 rows (now or in a year) or over 500 KB, design.md carries a `## Loading` section before the mockup: how the data is split (pages, a cursor, one block at a time), what the first screen fetches and how many bytes, and the API shape — the route, its parameters, what one response holds. `budget:` is one bare line directly under `## Situation` — not bold, not under another heading — and is what that task's plan tests: the plan task that owns it writes ``**Budget:** `<test file>` ``, that file is one of the task's `Test:` files, and it loads the largest volume and asserts the first-screen payload, and the time where it can be measured.

`lib/situation.js` `entryProblem` refuses a `fankeel:fankeel-mockup` dispatch, sketches included, while the last `## Situation` has no well-formed `volume:` line, or while it is over the threshold and design.md has no `## Loading`; the refusal states this rule.

```text
volume: now 950 · year 4,700 · payload 11,503,049 B — sessions in /station/station-data.js; year from 310 started in the last 30 days; bytes by curl
budget: 首屏 1000 ms 內畫出等你的列，payload 不超過 500 KB
```

## Precedents

After gate A answers `先看四個方向` and before the four sketches are dispatched, the session dispatches one `fankeel:fankeel-researcher` to look at three comparable products. Its brief carries the wording rules:

- Search one kind of screen at a time.
- At most three conditions, each taken from the requirement; no brand words, no adjectives.
- A product from another field is marked `只借結構`.
- Only a page that was really opened counts.
- If nothing is found, say so.

The result goes under `mockup:` in the last `## Situation` as lines of four segments, split by ` — `:

- `precedent: <產品> — <https url> — 看得到：<what the screen shows> — 不同：<how ours differs>` — two or more products do it this way.
- `example: …` — same format, one product does it.
- `precedents: none — <what was searched and why nothing was found>` — at least 20 characters; the deliberate way out, and the sketches still go.

At least three well-formed lines, at least one `precedent:`, at least two distinct products. A line saying 多數 app, 大多數, 研究顯示, most apps or research shows does not count.

```text
precedent: Linear — https://linear.app/docs/inbox — 看得到：收件匣依急迫度排序，一列一件事 — 不同：我們多一欄額度
precedent: Todoist — https://todoist.com/help/articles/introduction-to-today — 看得到：今天頁只列今天 — 不同：我們不分專案
example: Things — https://culturedcode.com/things/ — 看得到：今日清單分上午晚上 — 不同：我們有多個任務並行
```

`lib/situation.js` `entryProblem` refuses every mockup dispatch while `mockup:` is sketches and the lines are missing; the refusal states this rule.

## The lines the answers become

Under `confirmed:` in the last `## Situation` of design.md:

`mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<width>> — 使用者：「<the options picked, or their words>」`

- Question 1: `這次不畫` is `none`, `直接畫一張` is `one`, `先看四個方向` is `sketches 4`.
- Question 3, written only after `sketches 4`: `只看排版` is `layout`, `多一個主要操作畫面` is `detail`.
- Question 2: `只畫桌面` is `phone no`; `加畫手機版` is `phone <width>`, and design-traits.js
  then runs with `--phone`. A phone-screen task writes `phone <width>` without asking.
- The width is the narrowest `.fankeel/render.json` page of 480 or less, else 390:
  `node -e "console.log(require('<plugin>/lib/shots.js').mobileDeclared('.') ?? 390)"`.

Once a sketch is picked, one more line under it:

`direction: <letter> <name>[，加 <letter> 的<哪一塊>] — 使用者：「…」（<sketch file>）`

```text
mockup: sketches 4 layout · phone no — 使用者：「先看四個方向；只畫桌面；只看排版」
mockup: sketches 4 detail · phone 390 — 使用者：「先看四個方向；加畫手機版；多一個主要操作畫面」
mockup: one · phone no — 使用者：「直接畫一張；只畫桌面」
mockup: none · phone no — 使用者：「這次不畫；只畫桌面」 離開中，照建議
direction: B 工作台為主，加 A 的「現在」首頁 — 使用者：「B，首頁用 A 的」（sketch-B.html）
```

## The four sketches

Write four lines before dispatching, and print the same lines above gate B:
`<letter> <name> — 繞著<什麼>組織；進出：<怎麼切換>；第一眼最大：<哪一塊>；借：<產品>` or `；借：不借`.
Of A, B and C at least two borrow from a precedent and at least one does not; D does not write `借：`.

1. Letter D keeps the current structure: the same navigation, the same blocks in the same
   places, with this task's change put in. Name it `維持現狀`. A screen that does not exist
   yet follows the skeleton of the project's nearest existing screen; name it `照既有畫面`.
2. A, B and C each organise the screen around a different kind of thing: a moment or step,
   an object (a record, a file, a session), a state (waiting, running, done), an action the
   user takes, or an arrangement the user makes. No two share a kind.
3. Any two of the four differ in at least two of: what the screen is organised around, how
   the user moves in and out, the largest block on the first screen. Check this on the four
   lines and replace a line that fails before anything is drawn.
4. Colour, typeface, radius, density and wording alone are not differences.
5. A name is the organising idea in two to six characters (`時刻四頁`, `對話為主`), never a
   quality word (`簡潔版`).

One `fankeel:fankeel-mockup` per sketch, all four dispatched in one response. The prompt:

```text
direction sketch: <letter> <name> — <繞著什麼組織>
grain: <layout|detail>
<the Situation's Q rows, verbatim>
<the four lines above>
write: .fankeel/build/<date>-<topic>/sketch-<letter>.html
<design-traits.js's module paths>
```

The session leaves `rules/mobile-web.md` out of a sketch prompt's paths unless the task is itself a
phone screen: `--phone` follows the `mockup:` line, and the mockup agent reads that path as a phone task.
`grain:` copies the `mockup:` line's word; `layout` draws the first screen only, `detail`
adds one screen: the one the user reaches by doing the Situation's first job. No `## Use`
block. Every sketch: static (no script), the project's width and stylesheet, the same
Situation data, no empty, loading or error state, no `data-block`, no phone frame unless the
task is a phone screen. Lint and one render shot; no reviewer, no tune. It reads only what
`## Sketch reading` names.

## Sketch reading

A sketch decides where things sit, so it reads only the rules about arrangement. A module
row applies only when design-traits.js listed that module for the task.

| 來源 | 讀哪一節 |
|---|---|
| `design-guide.md` | `## Direction` |
| `design-guide.md` | `## Operate`, when the prompt carries a user map; not its line on longest and shortest values and 0, 1 and many rows |
| `design-guide.md` | `## Space and layout`: grouping and cards, row rules, Grid or flex, full-width blocks, each multi-column block's narrow fallback |
| `rules/screen-jobs.md` | `## Draw`, the arrangement each job asks for, without its `data-*` marks |
| `rules/operate.md` | `## Draw`: the KPI row, then charts, then a table; one answering figure 1.3 times its siblings; 4 options, one primary button and 5 top-level items at most; more than 3 secondary actions folded into a menu |
| `rules/landing.md` | `## Draw`, all but its motion line and its boldness line |
| `rules/app.md` | `## Draw` above `### Native conventions`: the bottom bar, the main action in thumb reach, sheet or dialog, one question per onboarding screen |
| `rules/saas.md` | `### Navigation shell`, when the sketch draws the shell: sidebar or top bar by item count, two levels, breadcrumbs, the search box in the top bar |
| `rules/mobile-web.md` | only when the task is itself a phone screen: `## Draw`'s bottom bar of two to five items, thumb-reach actions, the sidebar fold, tables into cards, KPI tiles two across, full-width charts |

Not read for a sketch: the guide's Type, Colour, Motion and Never; `rules/universal.md`,
`rules/a11y.md`, `rules/data-extremes.md`, `rules/motion.md`; `catalog/include.json`; any
design skill. The sketch takes the project's stylesheet as it stands; those rules are the
full mockup's.

## Gate B: after the sketches return

Print this above the question, every url on a line of its own:

```text
四張方向草圖畫好了，每張只畫<第一個畫面｜第一個畫面加主要操作畫面>，沒有 review。
A <名字> — 繞著<什麼>組織
<網址>
B <名字> — 繞著<什麼>組織
<網址>
C <名字> — 繞著<什麼>組織
<網址>
D 維持現狀 — 現在的版面加上這次的改動
<網址>
```

One AskUserQuestion, one question.

- header: `挑方向`
- question: `<專案> : <任務>，四張草圖要往哪一張走？都不對、要混搭、或想再加畫，寫在 Other。`
- Options: the four sketches, each with a preview. Option one is the sketch whose first
  screen lets the person in `## Situation` do the first thing they came for in the fewest
  steps; `維持現狀` is option one only when no new sketch beats it on that. The rest follow
  in letter order.

| label | description |
|---|---|
| `<letter> <name>` | 繞著<什麼>組織；一打開先看到<哪一塊>，<主要操作>要<幾>步。放棄了<什麼>。 |
| `<letter> 維持現狀` | 版面照現在的不動，只放進這次的改動；最省工，<現在版面的哪個問題>還在。 |

Filled in, every description and gate A's question 1 stay within 100 characters: cut the slot text, not the sentence.

What the answer does
- A sketch: write `direction:`, then draw one full mockup; its prompt carries the
  `direction:` line verbatim and the sketch's path. Reviewers and the tune loop are the
  full mockup's, unchanged.
- Other, a mix: write it into `direction:` and draw as above.
- Other, draw more: only the one or two sketches named get one more screen, the main
  operation, still with no reviewer. Say first that it is about 70K 到 80K token a sketch.
  Each prompt is the sketch's own with `grain: detail` and `add to: <that sketch's path>`
  after its first line. Then ask gate B again.
- Other, none fits: go back to the Situation, and write the reconfirmed one as a new
  `## Situation` at the end of design.md, with a fresh `mockup:` line under its `confirmed:`
  that copies the earlier `phone` part. Send its confirmation and gate A question 1 in
  one call, saying first that one more round of four is about 310K token; question 2 is
  not asked again. After a second none-fits no sketches are drawn: question 1 keeps only
  `直接畫一張` and `這次不畫`.
- Ask again only when the work would go past what was agreed; ask only the question that changed.

## Figures

From session 271dac13, 2026-11-19, one project; always written with 約 and in K (thousands of tokens, `約 80K token`), never 萬. Measure again after
the first run under this page and replace them.

| what | tokens |
|---|---|
| one sketch | 約 71,605 to 84,614; four came to 約 310,102, on sketches that carried scripts; a static layout-only sketch is unmeasured and should be lower |
| one full mockup dispatch | 約 177,656 to 288,475 |
| one single-block tune | 約 111,176 to 180,529 |
| one screen added to a sketch | unmeasured; the gate says 約 70K 到 80K on the guess that it costs one sketch dispatch |
| four sketches of two screens | unmeasured; estimated 約 620K |
| a phone frame on the full mockup | unmeasured |
