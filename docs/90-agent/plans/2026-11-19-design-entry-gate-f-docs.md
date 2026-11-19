---
status: design-intent
task: task-20261119T094337
---

# design 畫面入口關卡 F docs Implementation Plan

**Goal:** a decision record names the three judgements and the user's three choices, and `docs/02-architecture/pipeline.md` and `docs/01-guide/design.md` draw design's front end as gate A, four sketches, gate B and one full mockup instead of "one page when `design.mockup` names a model".
**Architecture:** Three pages, one task each, no code. The decision record is new; the pipeline's `### design` diagram and the paragraph under it are rewritten in English; the guide's DESIGN diagram and step table are rewritten in Traditional Chinese by `fankeel:fankeel-writer`. Every behaviour named comes from the spec and the index's `## 共用介面` table, and each task's first step checks the code groups A to E landed against it.
**Tech Stack:** Markdown and mermaid `flowchart TD`; Node >=22.13 (`package.json` `engines`) for the doc tests and `lib/plain.js`.
**Spec:** [2026-11-19-design-entry-gate-design.md](2026-11-19-design-entry-gate-design.md)
**Planned at:** e2d4bfa37

## Global Constraints

- There is no `CLAUDE.md`; `CONTRIBUTING.md:8` says so and holds the conventions. Filing follows `.fankeel/docs.json`'s `audience` preset (`CONTRIBUTING.md:25`): `docs/01-guide` and `docs/02-architecture` are `reference` for humans, `docs/03-decisions` is `decision` for humans.
- Human pages are prose-checked by `proseFindings` (`lib/plain.js:136`): a sentence is at most 160 columns, a CJK character counting two (`MAX_SENTENCE_WIDTH`, `lib/plain.js:12`); sentences split at `。！？；|` and at `.!?;` before a space (`lib/plain.js:20`); code spans and link targets are not counted (`lib/plain.js:26-27`). A bare hex id of 7 to 40 characters is a finding unless it sits in a code span or after `session`/`commit` (`lib/plain.js:21-23,47-52`), and so is `Task <n>` (`lib/plain.js:22`). Stock openers such as 值得注意的是 are findings (`lib/plain.js:187`).
- A decision page dated on or after `2026-10-10` (`DECISION_RULE_FROM`, `lib/plain.js:16`) opens its first prose line with `一句話` and carries `## 決定`, `## 為什麼`, `## 放棄了什麼` (`lib/plain.js:17-18,119-130`); frontmatter is `status: decision` and `last_verified: <date>` (`tests/away-decision.test.js:13`, `docs/03-decisions/2026-11-18-station-rework.md:1-4`).
- `docs/02-architecture/pipeline.md`'s `### design` section must keep the anchor `the test that fails now and passes after` (`tests/pipeline-doc.test.js:21,56-62`), `flow before screens` and `` `data-roles` `` (`tests/users-doc.test.js:25-32`).
- The three architecture pages hold 18 `flow:hand` regions and 4 generated ones, every mermaid fence inside a region (`tests/docs-audit-flows.test.js:119-134`), and the per-page tally in the archived J plan is pinned (`tests/render-json-cells.test.js:97-109`): no task adds or removes a mermaid fence or a `<!-- flow:hand -->` marker.
- `docs/01-guide/design.md` keeps `## 0. INIT ` to `## 7. LAND ` headings and at least eight mermaid blocks (`tests/guide-design.test.js:10-16`), carries none of the strings in `BANNED` (`tests/guide-design.test.js:8-9,18-21`, among them `F:/`, `ymlab`, `FanFantom`), and keeps the SURVEY row 4 text pinned by `tests/context-slice-docs.test.js:21`.
- `fankeel:fankeel-writer` writes one page under `docs/01-guide/` or `README.md` and refuses any other target or more than one page (`agents/fankeel-writer.md:3`); it is a build-stage agent (`lib/stages.js:932`). `pipeline.md` and the decision page are therefore implementer work.
- The pipeline page is English and hard-wrapped near 80 columns; the guide and decision pages are Traditional Chinese.
- `docs/02-architecture/pipeline.md` is 1321 lines; this group owns lines 700-780 only (index row F). Lines outside that span are another task's or nobody's.
- Version numbers move only through `scripts/version.js` (`CONTRIBUTING.md:29`); this group bumps none — that happens on main after merge.
- A dispatched implementer runs only its own test command, never the full suite; the parent runs `suite.js --fast` before committing the group.

## Risks

- A group landed a shape other than `## 共用介面` says (a different `mockup:` grammar, guard refusing a different set, no `--phone`, no `## Sketch reading`) — every task — step 1 of each greps `lib/situation.js` and `skills/fankeel-design/direction.md` (the two of those files `## 共用介面` names) and stops with the difference named, rather than documenting the index over the code.
- The decision page links the spec and index under `docs/90-agent/plans/`, which land archives to `docs/99-archive/` — the decision task — the links are written to where the files are now; `scripts/docs-moved.js` rewrites them when land moves the plans, as it did for `docs/03-decisions/2026-11-18-station-rework.md:10`.
- The decision page needs two rows in `docs/README.md` (the table and the list, as `tests/away-decision.test.js:22-25` checks for another page), and no group owns `docs/README.md` — the decision task — written to the notes file; the task does not touch the index.
- The writer rewrites the guide rows in its own words and drifts from a fact — the guide task — step 4 greps the page for the three headers, both line names and `direction sketch` being absent from the guide (it is an agent-facing prompt prefix), and the session reads the diff before committing.
- A long Chinese sentence in a table cell crosses 160 columns — the decision and guide tasks — each runs `proseFindings` on its page and expects `[]`.

## Task 1: decision record `docs/03-decisions/2026-11-19-design-entry-gate.md`

**Files:**
- Modify: `docs/03-decisions/2026-11-19-design-entry-gate.md` — new page: one sentence, 決定, 為什麼, 放棄了什麼
- Read: `docs/90-agent/plans/2026-11-19-design-entry-gate-design.md` — Situation, Approach, §1-§10, the facts the page states
- Read: `docs/90-agent/judgements/2026-11-19-design-diverge-first.md` — the first judgement and the user's answers at its end
- Read: `docs/90-agent/judgements/2026-11-19-design-entry-gate.md` — the second judgement and the user's answers
- Read: `docs/90-agent/judgements/2026-11-19-design-gate-wording.md` — the third judgement and the user's answer
- Read: `skills/fankeel-design/direction.md` — group D's gate wording, to confirm the headers and figures
- Read: `lib/situation.js` — group A's `entryLines`, to confirm the line grammar the guard reads
- Read: `hooks/guard.js` — group A's four refusals, as the page states them
- Read: `scripts/design-traits.js` — group B's `--phone` flag
- Read: `lib/shots.js` — group B's `mobileDeclared` width rule
- Read: `skills/fankeel-design/SKILL.md` — group D's phone sentence
- Read: `lib/plain.js` — `proseFindings`, the check run in step 4

**Interfaces:**
- Consumes: `mockup:` 行格式 from group D — `mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<寬度數字>> — 使用者：「<原話>」`, after `confirmed:` in the last `## Situation`
- Consumes: `direction:` 行格式 from group D — `direction: <字母> <名字>[，加 <字母> 的<哪一塊>] — 使用者：「…」（<草圖檔名>）`
- Produces: none

**Dispatch:** implementer, opus — architectural floor (dispatchFor)

1. Confirm the page does not exist yet and that what A, B and D landed matches what the page will say:

   ```sh
   test -f docs/03-decisions/2026-11-19-design-entry-gate.md && echo exists || echo missing
   grep -c "畫面草圖\|手機版\|草圖粗細\|挑方向" skills/fankeel-design/direction.md
   grep -En "entryLines|sketches|detail" lib/situation.js
   grep -n "direction sketch:" skills/fankeel-design/direction.md
   grep -n "also draw a phone frame" skills/fankeel-design/SKILL.md
   grep -n -- "--phone" scripts/design-traits.js
   grep -n "also draw a phone frame" hooks/guard.js
   grep -n "function mobileDeclared" lib/shots.js
   ```

   Expected: `missing`; the count is at least 4; situation.js has `entryLines` and reads `sketches` and `detail`; each of the last five greps prints at least one line. If any differs, stop and report which.

2. Write the page. Create `docs/03-decisions/2026-11-19-design-entry-gate.md` with:

   ```md
   ---
   status: decision
   last_verified: 2026-11-19
   ---

   # design 畫面入口關卡：畫之前問三題、四張草圖、挑方向（11-19）

   一句話：每件會動到畫面的工作，design 在情境確認後、寫做法前固定問關卡 A 三題（畫面草圖、手機版、草圖粗細）；選了發散就先畫四張只排版的草圖，再問關卡 B 挑方向。答案寫成 `mockup:` 與 `direction:` 兩行，由 guard 把關。

   設計見 [design](../90-agent/plans/2026-11-19-design-entry-gate-design.md)，計畫索引見 [index](../90-agent/plans/2026-11-19-design-entry-gate-index.md)。三份判決依序是 [先發散](../90-agent/judgements/2026-11-19-design-diverge-first.md)、[入口關卡](../90-agent/judgements/2026-11-19-design-entry-gate.md)、[關卡定稿](../90-agent/judgements/2026-11-19-design-gate-wording.md)。

   ## 決定

   - 關卡 A：每個任務的 design 站問一次，在 `confirmed:` 寫下之後、寫做法之前，一次 AskUserQuestion 問三題。情境確認那一問還沒送出時，可以一起送。
   - 題 1 `畫面草圖`：先看四個方向（約 31 萬 token）、直接畫一張（約 18 到 29 萬 token）、這次不畫。
   - 題 2 `手機版`：只畫桌面、加畫手機版。任務本身就是手機畫面時不問這一題。
   - 題 3 `草圖粗細`：只看排版（每張約 7 到 8 萬 token）、多一個主要操作畫面。題 1 沒選發散時，這一題的答案不採用。
   - AI 只決定哪一項排第一、標 `(Recommended)`。新畫面、增刪或搬動區塊、改導覽、分不清時，建議先看四個方向。
   - 只改既有區塊內部時建議直接畫一張；只改文字、顏色、數值時建議這次不畫。
   - 四張草圖：最後一張 `維持現狀`（新畫面則 `照既有畫面`），另外三張各繞著不同一類東西組織。
   - 草圖只排版、靜態、不派 review、不進 tune，只讀版面層的規則；清單在 `skills/fankeel-design/direction.md` 的 `## Sketch reading`。
   - 關卡 B：一題 `挑方向`，四個選項就是四張草圖。都不對、混搭、加畫，寫在 Other（自由答案）。
   - 都不對就回情境重新確認，並重問題 1，最多再畫一輪。挑定後照那一張畫完整一張 mockup，review 與 tune 照舊。
   - 答案寫在 design.md 最後一個 `## Situation` 的 `confirmed:` 之後：`mockup: <none|one|sketches 4 <layout|detail>> · phone <no|寬度> — 使用者：「…」`。
   - 挑定方向後再寫一行：`direction: <字母> <名字> — 使用者：「…」（<草圖檔名>）`。
   - guard 擋四種派工：沒有 `mockup:` 一行、`mockup: none`、選了草圖卻派一般 mockup 又沒有 `direction:`、`phone no` 卻要畫手機框。
   - 手機一律由題 2 決定；任務本身是手機畫面時不問，直接寫 `phone <寬度>`。`.fankeel/render.json` 的窄頁只提供手機框的寬度：最窄且不超過 480 的那一頁，沒有就 390。
   - mobile-web 規則只在 `mockup:` 行寫 `phone <寬度>` 時載入（選了加畫手機版，或任務本身是手機畫面），由 session 對 `scripts/design-traits.js` 傳 `--phone`。`design.phone` 只決定題 2 哪一項排第一。
   - `design.mockup: auto` 照樣問關卡，只保留「答完不再多問、畫完自動開頁面」。`false` 不問也不畫。不加新的 profile 鍵。
   - 關卡的字句、建議規則與花費數字放在 `skills/fankeel-design/direction.md`；`skills/fankeel-design/SKILL.md` 只留一句指過去。

   ## 為什麼

   - 11-19 桌面監控站重設計（session `271dac13`）的情境已經確認，畫面仍一路只畫一種排法。
   - 那一次在方向被整張否定之前，十次 mockup 派工用了約 207 萬 token。11-18 加的情境擋點擋不住方向畫錯。
   - 第一份判決建議由 AI 判斷方向沒定才問，小改不問。使用者否決了這一點：只要動到畫面就先問，要不要發散由自己選，並提醒 token 花費。
   - 一個使用者專案在 render.json 加了 412 寬的頁，只是為了檢查跑版；fankeel 卻當成專案宣告了手機，沒問就畫了手機框。
   - 同樣的窄頁在 fankeel 自己的 render.json 是真的手機頁。同一個訊號在不同專案意思不同，所以手機只能每次問。
   - 張數：第二份判決問幾張，使用者選了四張、其中一張保留現狀，和他看過的那一輪四張草圖一樣多。
   - 粗細：第三份判決建議看完草圖再問夠不夠細。使用者選了畫之前另開一題，所以關卡 A 是三題，關卡 B 只問挑哪一張。
   - 花費數字只來自 session `271dac13` 一次，所以一律寫「約」；照新流程第一次跑完後重量。

   ## 放棄了什麼

   - 由 AI 判斷方向沒定才問、小改不問（第一份判決的建議）：使用者不要 AI 替他決定問不問。
   - 小改時把關卡縮成一題：等於把「AI 判斷要不要問」放回來。
   - 三張草圖：使用者選了四張。
   - 看完草圖才問粗細（第三份判決的建議）：使用者選了畫之前就問。
   - 把細的草圖併進題 1 的選項：還沒看到圖，就得在四個選項裡決定粗細。
   - 在 render.json 的頁上加標記，分辨手機頁與檢查頁：每個專案都得回頭標舊頁，不如直接問。
   - 替設計指南與十個規則模組的每條規則標階段：沒有量測依據，這次只分草圖與完整圖兩層。
   - guard 確認真的問過：`mockup:` 一行由 AI 寫，guard 驗不到。接下來十件前端任務若有一份 design.md 沒有這一行，再改由 hook 記錄答案。
   ```

3. Check the shape the decision tests read on other pages:

   ```sh
   grep -c "^## 決定$\|^## 為什麼$\|^## 放棄了什麼$" docs/03-decisions/2026-11-19-design-entry-gate.md
   grep -n "^一句話：" docs/03-decisions/2026-11-19-design-entry-gate.md
   ```

   Expected: `3`, and one line.

4. Run the prose check and the docs checker on the page:

   ```sh
   node -e "const p=require('./lib/plain.js');const r='docs/03-decisions/2026-11-19-design-entry-gate.md';console.log(JSON.stringify(p.proseFindings(r,require('fs').readFileSync(r,'utf8'),'decision','human')))"
   node --test tests/plain.test.js tests/docs.test.js
   node scripts/docs-check.js
   ```

   Expected: `[]`; both test files pass; `docs-check.js` names nothing in `docs/03-decisions/2026-11-19-design-entry-gate.md`. A `long-sentence` finding is fixed by splitting that sentence at a comma into two, not by dropping a fact.

5. Commit:

   ```sh
   git add docs/03-decisions/2026-11-19-design-entry-gate.md
   git commit -m "docs: design entry gate decision record"
   ```

## Task 2: `pipeline.md` draws gate A, the sketches and gate B

**Files:**
- Modify: `docs/02-architecture/pipeline.md:700-780` — the `### design` mermaid fence (721-749 at e2d4bfa37) and the paragraph under it (756-762)
- Read: `docs/90-agent/plans/2026-11-19-design-entry-gate-index.md` — the `## 共用介面` shapes
- Read: `lib/situation.js` — group A's `entryLines`, the grammar the guard reads
- Read: `hooks/guard.js` — group A's four refusals
- Read: `scripts/design-traits.js` — group B's `--phone` flag
- Read: `lib/shots.js` — group B's `mobileDeclared` width rule
- Read: `skills/fankeel-design/SKILL.md` — group D's phone sentence
- Read: `skills/fankeel-design/direction.md` — group D's `## Sketch reading` and gate wording
- Read: `lib/plain.js` — `proseFindings`, run in step 5

**Interfaces:**
- Consumes: `mockup:` 行格式 from group D — `mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<寬度數字>> — 使用者：「<原話>」`
- Consumes: `direction:` 行格式 from group D — `direction: <字母> <名字>[，加 <字母> 的<哪一塊>] — 使用者：「…」（<草圖檔名>）`
- Produces: none

**Dispatch:** implementer, opus — architectural floor (dispatchFor)

1. Confirm the old text is where this task expects it and what the other groups landed:

   ```sh
   grep -c "design.mockup names a model" docs/02-architecture/pipeline.md
   grep -c "^The diamond before step 3 is a profile key" docs/02-architecture/pipeline.md
   grep -n "^## Sketch reading" skills/fankeel-design/direction.md
   grep -En "entryLines|sketches|detail" lib/situation.js
   grep -n "direction sketch:" skills/fankeel-design/direction.md
   grep -n "also draw a phone frame" skills/fankeel-design/SKILL.md
   grep -n -- "--phone" scripts/design-traits.js
   grep -n "also draw a phone frame" hooks/guard.js
   grep -n "function mobileDeclared" lib/shots.js
   ```

   Expected: `1`, `1`, one heading line, `entryLines` found, and each of the last five greps prints at least one line. If any differs, stop and report which.

2. Write the new diagram. In `docs/02-architecture/pipeline.md`, under `### design`, replace the lines between that section's ` ```mermaid ` line and its closing ` ``` ` (keep both fence lines and the `<!-- flow:hand -->` / `<!-- /flow -->` markers) with:

   ```mermaid
   flowchart TD
       A["<b>1 · one question at a time</b><br/>purpose, constraints, success criteria;<br/>a screen gets its Situation confirmed first"]
       A0{"several independent<br/>subsystems in the ask?"}
       A1["say so first. Decompose, and give<br/>each piece its own cycle"]
       G0{"design.mockup is not false,<br/>and this task touches a screen?"}
       GA["<b>gate A · three questions, one ask</b><br/>畫面草圖 · 手機版 · 草圖粗細<br/><i>the answers become the mockup: line</i>"]
       S["<b>four direction sketches</b><br/>layout only, static, no reviewer;<br/>the last keeps the current structure"]
       GB["<b>gate B · 挑方向</b><br/>none fits, a mix or one more screen go in Other<br/><i>the pick becomes the direction: line</i>"]
       B["<b>2 · one approach</b><br/>trade-offs, lead with it and say why<br/><i>no abstraction for single-use code,<br/>no error handling for impossible states</i>"]
       B0{"mockup: one,<br/>or a direction picked?"}
       B1["<b>3 · the mockup</b><br/>one full page, reviewed and tuned,<br/>under .fankeel/build/, at the date-topic stem the ledger takes later<br/><i>the gate approves the page, not the paragraph</i>"]
       C["<b>4 · the success criterion</b><br/>the test that fails now and passes<br/>after. 'Make it work' is not one"]
       D["<b>5 · check against the map</b><br/>does this contradict a page<br/>the map lists as current?"]
       E["<b>6 · present in sections</b><br/>architecture, components, data flow,<br/>errors, testing — approve each"]
       F{"class?"}
       J["design happens in chat.<br/>No spec file, no plan file."]
       G["<b>7 · the spec</b><br/>&lt;plan bucket&gt;/&lt;date&gt;-&lt;topic&gt;-design.md<br/><i>docs.json role: plan; docs/plans/ where none is declared</i><br/>status: design-intent, committed"]
       H["<b>8 · self-review</b><br/>placeholders · internal consistency ·<br/>scope · ambiguity · against the project"]
       I["a person reads it, and you wait"]

       A --> A0
       A0 -- yes --> A1
       A0 -- no --> G0
       G0 -- no --> B
       G0 -- yes --> GA
       GA -- sketches --> S
       S --> GB
       GB -- none fits --> A
       GB -- picked --> B
       GA -- one or none --> B
       B --> B0
       B0 -- no --> C
       B0 -- yes --> B1
       B1 --> C
       C --> D --> E --> F
       F -- "bounded" --> J
       F -- "architectural" --> G
       G --> H
       H --> I
   ```

3. Write the paragraph. In `docs/02-architecture/pipeline.md`, replace the paragraph that begins

   ```text
   The diamond before step 3 is a profile key. `design.mockup` — `false` by
   ```

   and ends

   ```text
   text at all, so a project with no frontend pays nothing for it.
   ```

   with, in `docs/02-architecture/pipeline.md`:

   ```md
   The diamond before gate A is a profile key and a judgement.
   `design.mockup` — `false` by default — switches the branch off: no
   question, no sketch, no mockup. Left `false`, the rule holds no text at
   all, so a project with no frontend pays nothing for it. Any other value
   turns it on. A model name is the model the sketches and the mockup run
   at. `auto` keeps two things, no further question once the gate is
   answered and the page opening by itself, and since 2026-11-19 it no
   longer skips the gate. Whether the task touches a screen is the
   session's call, said aloud so the user can overturn it.

   Gate A goes out once a task, after `confirmed:` is written and before the
   approach. It is three questions in one `AskUserQuestion`: `畫面草圖`
   (four directions first, one full page, or none), `手機版` (desktop only,
   or a phone frame too) and `草圖粗細` (layout only, or one more screen for
   the main operation). The session decides only which option goes first
   and carries `(Recommended)`. The wording, that order and the token
   figures live in `skills/fankeel-design/direction.md`. The answers become
   one line under `confirmed:` in the last `## Situation` of `design.md`,
   for example `mockup: sketches 4 layout · phone no — 使用者：「先看四個方向」`.

   Four directions sends four `fankeel:fankeel-mockup` in one response, each
   prompt opening `direction sketch: <letter> <name> — <what it is organised
   around>`. A sketch reads only the layout layer that `## Sketch reading`
   in `direction.md` lists. It draws the first screen, static, runs lint and
   one render shot, and gets no reviewer and no tune. Three of the four are
   organised around different things; the last keeps the current structure.
   Gate B then asks one question, `挑方向`, with the four sketches as its
   options. None fits, a mix, or one more screen go in Other; none fits goes
   back to the Situation, once. The pick becomes a `direction:` line under
   `mockup:`, and the full mockup is drawn from it, reviewed and tuned as
   before.

   `hooks/guard.js` holds the session to those lines. Once the Situation is
   confirmed, a `fankeel:fankeel-mockup` dispatch is refused in four cases.
   There is no `mockup:` line. The line says `none`. It says `sketches`, and
   the prompt neither opens `direction sketch:` nor has a `direction:` line
   behind it. It says `phone no`, and the prompt asks to `also draw a phone
   frame`. Both lines are read from the last `## Situation`.

   A phone frame is the user's answer, not the project's. A page 480 wide or
   narrower in `.fankeel/render.json` once counted as the project declaring
   a phone, and nobody was asked. It now supplies only the frame's width:
   the narrowest such page, or 390. `scripts/design-traits.js --phone` loads
   the mobile-web module once the `mockup:` line says `phone <width>` (the
   user picked `加畫手機版`, or the task is itself a phone screen), and
   `design.phone` decides only which of the two goes first. Why the gate is
   asked every time is in
   [the 11-19 decision](../03-decisions/2026-11-19-design-entry-gate.md).
   ```

4. Confirm the old wording is gone and the pinned phrases stayed:

   ```sh
   grep -c "design.mockup names a model\|The diamond before step 3" docs/02-architecture/pipeline.md
   grep -c "the test that fails now and passes\|flow before screens\|data-roles" docs/02-architecture/pipeline.md
   grep -c "^<!-- flow:hand -->" docs/02-architecture/pipeline.md
   ```

   Expected: `0`; at least `3`; the same count as `git show HEAD:docs/02-architecture/pipeline.md | grep -c "^<!-- flow:hand -->"` prints.

5. Run the tests that read this page, the prose check and the docs checker:

   ```sh
   node --test tests/pipeline-doc.test.js tests/users-doc.test.js tests/docs-audit-flows.test.js tests/render-json-cells.test.js tests/render.test.js tests/inflight-text.test.js tests/route.test.js tests/docs-audit.test.js
   node -e "const p=require('./lib/plain.js');const r='docs/02-architecture/pipeline.md';console.log(JSON.stringify(p.proseFindings(r,require('fs').readFileSync(r,'utf8'),'reference','human')))"
   node scripts/docs-check.js
   ```

   Expected: every test passes; `[]`; `docs-check.js` names nothing in `pipeline.md`. The link to the decision page resolves only once Task 1's file exists; run after it.

6. Commit:

   ```sh
   git add docs/02-architecture/pipeline.md
   git commit -m "docs: pipeline design section draws the entry gate"
   ```

## Task 3: the guide's DESIGN section asks the gate before the mockup

**Files:**
- Modify: `docs/01-guide/design.md` — frontmatter, the `## 2. DESIGN` mermaid fence (lines 82-94 at e2d4bfa37), the step table rows 1-7 (99-105) and one sentence added after the 白板任務 paragraph's last sentence
- Read: `agents/fankeel-writer.md` — what the writer takes and refuses
- Read: `skills/fankeel-design/direction.md` — group D's gate wording, the writer's facts
- Read: `lib/plain.js` — `proseFindings`, run in step 4

**Interfaces:**
- Consumes: `mockup:` 行格式 from group D — `mockup: <none|one|sketches 4 <layout|detail>> · phone <no|<寬度數字>> — 使用者：「<原話>」`
- Consumes: `direction:` 行格式 from group D — `direction: <字母> <名字>[，加 <字母> 的<哪一塊>] — 使用者：「…」（<草圖檔名>）`
- Produces: none

**Dispatch:** in-session — a guide page is written by `fankeel:fankeel-writer` (one page under `docs/01-guide/`, `agents/fankeel-writer.md:3`); the session sends one writer, on sonnet as its file pins, with this task's text as its facts and the task's `context.md`, and reads its diff before committing.

1. Confirm the old row and the facts the writer gets:

   ```sh
   grep -c "| 3. mockup（只限前端） |" docs/01-guide/design.md
   grep -n "畫面草圖\|手機版\|草圖粗細\|挑方向" skills/fankeel-design/direction.md
   ```

   Expected: `1`; the four headers each on a line. If direction.md lacks one, stop and report it.

2. Dispatch the writer with the prompt: `Page: docs/01-guide/design.md. Session <id>. Rewrite only the ## 2. DESIGN section: its mermaid fence, its step table and one sentence of the 白板任務 paragraph, to the text in Task 3 of docs/90-agent/plans/2026-11-19-design-entry-gate-f-docs.md; keep every other section, the <!-- flow:hand --> markers and the fence count as they are; set last_verified to 2026-11-19 and add skills/fankeel-design/direction.md and hooks/guard.js to source_of_truth.` The target text follows.

   The diagram, replacing the lines between the DESIGN section's ` ```mermaid ` and its closing ` ``` ` in `docs/01-guide/design.md`:

   ```mermaid
   flowchart TD
       A["一次問一題<br/>目的 · 限制 · 成功標準<br/>有畫面先寫情境，確認了才往下"] --> C{"會出現在畫面上？<br/>（說出判斷，可推翻）"}
       C -- 會 --> GA["關卡 A：一次問三題<br/>畫面草圖 · 手機版 · 草圖粗細<br/>答案寫成 mockup: 一行"]
       C -- 不會 --> B["一個做法 + 取捨<br/>不需要？已經有？標準庫？平台？依賴？<br/>都沒有才寫最少的程式"]
       GA -- 先看四個方向 --> S["四張草圖（fankeel-mockup）<br/>只排版 · 靜態 · 不派 review<br/>最後一張維持現狀"]
       S --> GB["關卡 B：挑方向<br/>都不對 · 混搭 · 加畫寫在 Other<br/>挑定寫成 direction: 一行"]
       GB -- 都不對 --> A
       GB -- 挑定 --> B
       GA -- 直接畫一張或這次不畫 --> B
       B --> M{"要畫完整一張？<br/>（直接畫一張，或已挑定方向）"}
       M -- 要 --> D["fankeel-mockup<br/>用專案自己的 CSS 畫完整一張<br/>畫完派 review"]
       M -- 不要 --> E
       D --> E["檔案表<br/>每檔改什麼 · 誰做 · 哪個模型"]
       E --> F["對照 .fankeel/map.md<br/>碰到哪頁文件、有無矛盾"]
       F --> K{"architectural？"}
       K -- 是 --> H["寫 spec 進計畫目錄"]
       K -- 否 --> I["只在對話裡講"]
       H --> J["關卡：選項一核准的是具名的做法"]
       I --> J
   ```

   The step table, replacing rows `| 1. 一次問一題 |` through `| 7. 關卡 |` in `docs/01-guide/design.md` (the header row and `|---|---|---|` stay):

   ```md
   | 1. 一次問一題 | 目的、限制、成功標準；能給選項就給選項。若有畫面，第一題先問誰會打開它、在什麼情境下打開，寫成 `## Situation` 並請使用者確認 | 需求釐清、確認過的情境 |
   | 2. 畫面關卡（只限前端） | 先說出「會不會上畫面」的判斷。會的話，在情境確認後、寫做法前送關卡 A，一次問三題。題 1 畫面草圖：先看四個方向、直接畫一張、這次不畫。題 2 手機版：只畫桌面、加畫手機版。題 3 草圖粗細：只看排版、多一個主要操作畫面。AI 只決定哪一項排第一，答案寫成 `mockup:` 一行。`design.mockup` 是 `false` 時不問也不畫 | `mockup:` 一行 |
   | 3. 四張草圖與挑方向 | 選了先看四個方向，就在同一則回應派四個 `fankeel-mockup`，各畫一張只排版的靜態草圖，最後一張維持現狀，不派 review。草圖回來後送關卡 B 挑方向；都不對、混搭或加畫寫在 Other。都不對就回情境重新確認，最多再畫一輪。挑定的那張寫成 `direction:` 一行 | 四張草圖、`direction:` 一行 |
   | 4. 一個做法 | 只提一個、附取捨；依序問：不需要？專案已有？標準庫？平台？現有依賴？都沒有才寫最少的程式。四張草圖是問題，不是第二個做法 | 一句話的做法 |
   | 5. mockup（只限前端） | 選了直接畫一張，或已挑定方向，就派 `fankeel-mockup` 用專案 CSS 畫完整一張，關卡核准的是這一頁。手機框只在 `mockup:` 行寫 `phone <寬度>` 時才畫（題 2 選了加畫手機版，或任務本身是手機畫面），寬度取 `.fankeel/render.json` 最窄且不超過 480 的頁，沒有就 390。mockup 回來後再派 `fankeel-render-reviewer` 看它，回傳存成 `mockup-review.md`，其 `quality:` 一行帶進關卡。設計有畫面時，design.md 開頭要有 `## Use` 區塊，每個畫面一行，格式為 `When <situation>, <who> wants to <verb>, so that <outcome>`。派工的 session 把這個區塊原文交給 `fankeel-mockup`；提示若沒帶它，mockup 只會回一行要求補上，不畫任何東西 | mockup.html |
   | 6. 檔案表與對照地圖 | 每個檔案改什麼、交給誰（implementer＋模型，或在 session 裡做並說理由）；再查 `.fankeel/map.md`：碰到哪頁、有無矛盾 | file 表、against the map |
   | 7. spec 與關卡 | architectural 寫進計畫目錄，bounded 只在對話裡。關卡選項一核准的是寫明內容的做法，不只是「進下一站」 | spec 檔、核准的設計 |
   ```

   In the 白板任務 paragraph of `docs/01-guide/design.md`, after the sentence ending `判斷不畫 mockup（畫面上只多一條連結）。`, add:

   ```md
   照 11-19 起的流程，這種情形仍會送關卡 A，建議項是「這次不畫」。
   ```

3. Read the writer's diff. It touches only the DESIGN section and the frontmatter; the four headers, `mockup:` and `direction:` each appear; `direction sketch` does not (it is a prompt prefix for the agent, not for the reader):

   ```sh
   git diff --stat -- docs/01-guide/design.md
   grep -c "畫面草圖\|手機版\|草圖粗細\|挑方向" docs/01-guide/design.md
   grep -c "mockup:\|direction:" docs/01-guide/design.md
   grep -c "direction sketch" docs/01-guide/design.md
   ```

   Expected: one file changed; at least `4`; at least `2`; `0`.

4. Run the tests that read this page, the prose check and the docs checker:

   ```sh
   node --test tests/guide-design.test.js tests/context-slice-docs.test.js tests/docs-audit-flows.test.js tests/render-json-cells.test.js tests/readme-short.test.js
   node -e "const p=require('./lib/plain.js');const r='docs/01-guide/design.md';console.log(JSON.stringify(p.proseFindings(r,require('fs').readFileSync(r,'utf8'),'reference','human')))"
   node scripts/docs-check.js
   ```

   Expected: every test passes; `[]`; `docs-check.js` names nothing in `docs/01-guide/design.md`.

5. Commit:

   ```sh
   git add docs/01-guide/design.md
   git commit -m "docs: guide design section asks the entry gate before the mockup"
   ```

## Coverage

| promise | task |
|---|---|
| `docs/03-decisions/2026-11-19-design-entry-gate.md`：記下三份判決與使用者的三個選擇。 | Task 1 |
| 跟著改：`docs/01-guide/design.md:85,:101`、`docs/01-guide/profile.md:45,:47`、`docs/02-architecture/pipeline.md:726-760`。 | Task 2 (pipeline.md), Task 3 (design.md); `docs/01-guide/profile.md` is group C's |
| 三份判決（現在只在主 checkout、未 commit）一起 commit 進來。 | struck — done in commit `e2d4bfa37` before this plan |
| 不改 `skills/fankeel-build/SKILL.md:401-406` 的 412 檢查。 | struck — §10 不做, no group in the index owns it; nothing to build, and Task 2 says the narrow page is a check |
| 不改 `lib/stages.js` 的規則列（區塊約 2636/2640）。 | struck — §10 不做, no group in the index owns it; nothing to build |
| 不改 Trovara 的 render.json 或 profile（使用者的專案）。 | struck — §10 不做, no group in the index owns it; nothing to build |
| 不替 guide 與十個模組的每條規則標階段；只分草圖／完整圖兩層。 | struck — §10 不做; Task 1 records it under 放棄了什麼 |
| guard 不驗「真的問過」（`mockup:` 由 AI 寫）；留給成功判準 4 決定要不要改由 hook 記錄。 | struck — §10 不做; Task 1 records it under 放棄了什麼 |
