---
status: design-intent
task: task-20261129T020731
date: 2026-11-29
---

# TODO 全表盤點 K2 design-runs Implementation Plan

**Goal:** run the scene-card trial on five design.md files and the third four-model Station sketch test, and write down what each run measured (design-32, design-37).
**Architecture:** Both are measurement runs. Neither changes code. Task 1 counts scene words and redraws from files on disk with `node -e` one-liners. Two blind sonnet readers fill the scenes column for the two older design.md files. The results go in one report, read against the census judgement's flip conditions. Task 2 dispatches four `fankeel:fankeel-mockup` agents with the same prompt, one per model, the way docs/90-agent/reports/evidence/2026-11-27-four-model-station-0263/design.md did it, and saves the prompt verbatim this time.
**Tech Stack:** Node >= 22.13 (package.json `engines`), no dependencies; lib/plantasks.js `flowRows`, lib/designtraits.js `SCENES`, `SCENE_WORDS`, scripts/design-traits.js `--scene`.
**Spec:** [2026-11-29-todo-patrol-design.md](2026-11-29-todo-patrol-design.md)
**Planned at:** a6c1576db

## Global Constraints

- Output paths follow the TODO entries, not the index's `owns` guesses. The entries name these paths, and their acceptance lines measure them. design-32 has docs/90-agent/reports/design-scene-trial.md (docs/90-agent/todo/design-32.md:32). design-37 has docs/90-agent/reports/evidence/four-model-station-retest/ (docs/90-agent/todo/design-37.md:18-23). The index allows this (index :48); the notes file says so.
- During the trial nobody edits the four scene cards, skills/fankeel-design/scenes/{search-filter,edit-save,wait-feedback,destructive}.md, or lib/designtraits.js. Both are 不算完成 `touch:` lines in docs/90-agent/todo/design-32.md:39-43.
- The 0.261.2 and 0.263.0 evidence stays untouched: docs/90-agent/reports/evidence/2026-11-27-four-model-station/compare.html, its design.md (design-37.md:26-27), and skills/fankeel-design/SKILL.md (:28).
- Flip conditions are copied, not paraphrased (docs/90-agent/judgements/2026-11-26-design-extract-census.md:136-137):
  - 「試跑 5 份 design.md 有 2 份以上 `scenes` 空著或填錯 → 退回只擴充現有模組」
  - 「前 4 張卡上線後任務卡的重畫次數沒降 → 停在 4 張、其餘留參考」
- The scene word list is `SCENES` in lib/designtraits.js. No other list is used as the truth.
- Each scene card has at most 12 `## Draw` lines and 8 `## Review` lines (skills/fankeel-design/scenes/README.md:35).
- A fankeel-mockup is dispatched only when this task's design handoff passes `situationProblem` and `entryProblem` (hooks/guard.js:486-506, lib/situation.js:136-170):
  - a `## Situation` with a `confirmed:` line
  - a `mockup: sketches 4 detail · phone no` line
  - a `volume:` line
  - three `precedent:` lines from at least two products, or one `precedents: none — <20+ chars>` line
- Prices come from lib/prices.js:46-55, per million tokens:
  - opus 5.5: $4 in, $20 out
  - fable 5.2: $8 in, $40 out
  - sonnet 5.5: $2 in, $10 out
  - haiku 5.5: $0.1 in, $0.5 out
- Reports are in Traditional Chinese. Code and commit subjects stay in English, prefix `docs:`.
- Scratch files go under `.fankeel/build/task-20261129T020731/scratch/`, never the system temp.
- Both TODO entries close through `record.js write` at land, never by editing docs/90-agent/todo/design-32.md or design-37.md. An entry whose half could not run says why in its report and stays open (design §What proves it done, "entries closed").

## Risks

- **The redraw count is not on the task card.**
  - Hits: Task 1.
  - lib/taskcard.js has no redraw or 設計重來 row, and no card.md under docs/90-agent/records/ prints one (grep returned 0 at a6c1576db). The 11-25 judgement's step ① (docs/90-agent/judgements/2026-11-25-design-skill-next-and-task-cards.md:198-201) was never built. land-23 closed without it.
  - Task 1 step 1 re-greps first. While the count is still missing, the report counts redraws from `.fankeel/sessions/*.json` `gates[]` and says the card half is not done. The card code itself belongs to no group (see notes).
- **Session records drop gates.**
  - Hits: Task 1.
  - A session file keeps only its latest task. A trial run at a6c1576db found 25 tasks since 11-12 with design gates, and none from 11-27 or later.
  - The report names the tasks it could not count. It does not treat a missing task as 0.
- **Too few tasks to judge redraws after the cards.**
  - Hits: Task 1.
  - The cards landed in b3ef33254 on 11-28, and few tasks with screens have run since. Task 1 step 5 counts them. With fewer than three, the second flip condition is undecided, and design-32 stays open with that sentence.
- **The guard refuses the mockup dispatch.**
  - Hits: Task 2.
  - This route has no design stage, and `.fankeel/build/task-20261129T020731/design.md` does not exist at a6c1576db, so hooks/guard.js:486-506 refuses every fankeel-mockup.
  - Task 2 step 1 writes that handoff with the Situation. If the guard also refuses that write in build, stop the task. Leave design-37 open with the refusal line. The fallback is to run design-37 as its own `/fankeel` task with a design stage (see notes).
- **The precedent rule is new since 0.263.0.**
  - Hits: Task 2 and Task 3.
  - The rule came in 60ed61541. The 0.261.2 and 0.263.0 runs had no precedent lines.
  - The precedents go only into the handoff that the guard reads, never into the sketch prompt. design.md records the difference.
- **0.268.0 and 0.269.0 touched only the version line** of skills/fankeel-design/SKILL.md (git show --stat 1fe53ce89 dcbf71424).
  - Hits: Task 2 and Task 3.
  - The real design changes since 0.263.0 (5c6783bad) are: precedents 60ed61541, busy-submit rules b4ee587d5, write-backs 7777b0c77 and 9b0056592, the four scene cards b3ef33254, the nature check 662627594, and the K-unit figures 0c748726e. design.md lists these and does not credit 0.268 or 0.269.

## Task 1: scene-card trial on five design.md files (design-32)

**Components:** none
**Flows:** none

**Files:**
- Modify: `docs/90-agent/reports/design-scene-trial.md` — new; the trial's numbers and which path the flip conditions pick
- Read: `lib/taskcard.js` — whether a redraw row exists (none at a6c1576db)
- Read: `lib/plantasks.js` — `flowRows(designText)` (:869) and the `sceneFindings` rules (:907-934) the check below copies
- Read: `lib/designtraits.js` — `SCENES`, `SCENE_WORDS`, `KIND_SCENE` (:103)
- Read: `scripts/design-traits.js` — `--scene` loads `scenes/<word>.md`, exits 1 on an unknown word
- Read: `skills/fankeel-design/scenes/README.md` — the word table the blind readers fill from
- Read: `docs/90-agent/judgements/2026-11-26-design-extract-census.md` — :128-137 flip conditions
- Read: `docs/90-agent/records/task-20261127T172551/design.md` — scenes filled by its own session
- Read: `docs/90-agent/records/task-20261127T211413/design.md` — scenes filled by its own session
- Read: `docs/90-agent/records/task-20261127T225042/design.md` — scenes filled by its own session
- Read: `docs/90-agent/records/task-20261124T130719/design.md` — flow table without scenes; blind fill
- Read: `docs/90-agent/records/task-20261126T160536/design.md` — flow table without scenes; blind fill
- Read: `.fankeel/sessions/` — `gates[]` entries `{ stage, header, picked }` for the redraw count

**Interfaces:**
- Consumes: none from other groups; `flowRows(designText) → [{ id, task, entry, steps?, scenes? }]` from lib/plantasks.js; `SCENES: string[]`, `SCENE_WORDS: [RegExp, string][]` from lib/designtraits.js
- Produces: docs/90-agent/reports/design-scene-trial.md, read only by the user and the land record

**Dispatch:** in-session — two blind `fankeel:fankeel-reader` fills at sonnet need a session that can dispatch, and an implementer cannot. Reading the scores against the flip conditions is a judgement. Estimated cost: two sonnet readers at about 40k tokens each, about 0.2 USD. The session itself reads about 120k tokens. About 0.5 USD in all.

1. Confirm the prerequisite. Run:

```sh
cd F:/ymlab/fankeel && grep -n -E "重畫|重來|redraw|stay" lib/taskcard.js; grep -l -E "重畫|設計重來" docs/90-agent/records/*/card.md | wc -l
```

   Expected at a6c1576db: no line from taskcard.js, and `0`. If either prints something, the card carries the count. Read it from the cards in step 5 instead of the sessions.

2. Check the three design.md files their own sessions filled. Run:

```sh
cd F:/ymlab/fankeel && node -e "
const fs=require('fs');const {flowRows}=require('./lib/plantasks.js');const {SCENES,SCENE_WORDS}=require('./lib/designtraits.js');
for(const t of ['task-20261127T172551','task-20261127T211413','task-20261127T225042']){
  const rows=flowRows(fs.readFileSync('docs/90-agent/records/'+t+'/design.md','utf8'));
  for(const f of rows){const g=String(f.scenes||'').split(/[,\s]+/).filter(Boolean).map(w=>w.replace(/\x60/g,''));
    const bad=g.filter(w=>!SCENES.includes(w));const miss=SCENE_WORDS.filter(([re,w])=>re.test(f.task+' '+(f.steps||''))&&!g.includes(w)).map(([,w])=>w);
    console.log([t,f.id,g.join(',')||'(empty)',bad.join(',')||'-',miss.join(',')||'-',f.task].join('\t'));}}"
```

   Each line is: task, flow id, the words given, unknown words, words the steps call for but the cell lacks, and the flow's task. Then read each flow's steps and judge it:
   - `wrong`: a word whose trigger in skills/fankeel-design/scenes/README.md:9-25 is absent from the steps, or a missed word you confirm by reading.
   - `ok`: neither.

   A design.md counts as **空著或填錯** when any of its flows is empty, unknown, or wrong.

3. Write the ground truth for the two older design.md files before any reader returns. Run step 2's command with the two ids `task-20261124T130719` and `task-20261126T160536`. Their `scenes` column prints `(empty)`. Under each flow line, write the words you expect into `.fankeel/build/task-20261129T020731/scratch/scene-truth.txt`, as `<task>\t<flow>\t<words>`.

4. Dispatch two `fankeel:fankeel-reader` with `model: "sonnet"` in one response, one per older design.md. Each prompt:

```text
Read skills/fankeel-design/scenes/README.md (the 詞表 table only) and the flow table under `## Use` in docs/90-agent/records/<task>/design.md.
For each flow row, give the `scenes` cell its session should have written: comma-separated words from the 詞表 table, or `none`.
Use only the row's task and steps columns as evidence. Do not open any other file.
Return one line per flow: `<flow id>\t<words>\t<the step words that triggered each word>`. Nothing else.
```

   Grade each returned line against scene-truth.txt with the same `ok`/`wrong` rule as step 2. Then load the cards for every word given. A non-zero exit means an unknown word, which counts as wrong.

```sh
cd F:/ymlab/fankeel && node scripts/design-traits.js --root . --scene <the flow's words, comma-separated>
```

5. Count redraws. Before means tasks started before b3ef33254 (2026-11-28). After means tasks started from then on whose design.md has a `scenes` cell naming search-filter, edit-save, wait-feedback or destructive. Run:

```sh
cd F:/ymlab/fankeel && node -e "
const fs=require('fs'),p=require('path');const by={};const id=(s)=>'task-'+String(s).replace(/[-:]/g,'').slice(0,15);
for(const f of fs.readdirSync('.fankeel/sessions')){if(!f.endsWith('.json'))continue;let j;try{j=JSON.parse(fs.readFileSync(p.join('.fankeel/sessions',f),'utf8'))}catch(e){continue}
  if(!j.started||!Array.isArray(j.gates))continue;const t=id(j.started);
  for(const g of j.gates){if(g.stage!=='design')continue;by[t]=by[t]||{gates:0,stay:0};by[t].gates++;if(/Stay in Design|留在 Design/.test(String(g.picked||'')))by[t].stay++;}}
const CARDS=/search-filter|edit-save|wait-feedback|destructive/;
for(const [t,v] of Object.entries(by).filter(([t])=>t>='task-20261112').sort()){const d=p.join('docs/90-agent/records',t,'design.md');
  const txt=fs.existsSync(d)?fs.readFileSync(d,'utf8'):'';const screen=/\.html\b/.test(txt);const cards=t>='task-20261128'&&CARDS.test(txt);
  console.log([t,v.gates,v.stay,screen?'screen':'-',t>='task-20261128'?'after':'before',cards?'cards':'-'].join('\t'));}"
```

   A redraw is one `Stay in Design` or `留在 Design` answer at a design gate. That is the count the 11-25 judgement asked for (:201). Report the median redraws for the `screen` rows before and after. List every 11-12 or later records directory with a design.md that the output does not show, as "no session record".

6. Write the report. Copy this skeleton into `docs/90-agent/reports/design-scene-trial.md`, then fill every `‹…›` from steps 1-5:

```md
# 場景卡試跑 — design-32

日期：2026-11-29　基準：a6c1576db　卡片：b3ef33254 的 4 張，試跑期間沒改

## 任務卡上的重畫次數

‹步驟 1 的結果：lib/taskcard.js 沒有重畫列、0 張 card.md 有；或卡上有，從哪一列讀›
所以這次的重畫次數從 `.fankeel/sessions/*.json` 的 design 關卡答案數（`Stay in Design`／`留在 Design`），不是從任務卡。上卡那件（2026-11-25 判決 :198-201）還沒做，另見 plan notes。

## scenes 填對率

| design.md | 誰填的 | 流程數 | 空 | 不在詞表 | 填錯 | 漏填 | 算不算空著或填錯 |
|---|---|---|---|---|---|---|---|
| task-20261127T172551 | 原 session | ‹n› | ‹n› | ‹n› | ‹n› | ‹n› | ‹是／否› |
| task-20261127T211413 | 原 session | ‹n› | ‹n› | ‹n› | ‹n› | ‹n› | ‹是／否› |
| task-20261127T225042 | 原 session | ‹n› | ‹n› | ‹n› | ‹n› | ‹n› | ‹是／否› |
| task-20261124T130719 | sonnet reader（盲填） | ‹n› | ‹n› | ‹n› | ‹n› | ‹n› | ‹是／否› |
| task-20261126T160536 | sonnet reader（盲填） | ‹n› | ‹n› | ‹n› | ‹n› | ‹n› | ‹是／否› |

空著或填錯：‹k›／5。每一格「填錯」「漏填」逐列寫在下面，附流程步驟原文。

## 重畫次數前後

| 區間 | 有畫面的任務 | 重畫中位數 | 沒有 session 紀錄的任務 |
|---|---|---|---|
| 卡片前（11-12 到 11-27） | ‹n› | ‹m› | ‹list› |
| 卡片後（11-28 起、scenes 有卡的詞） | ‹n› | ‹m 或「不足 3 件，未判」› | ‹list› |

## 照翻盤條件選的路

- 條件一（2026-11-26-design-extract-census.md:136）：‹k›／5 ‹≥2 → 退回只擴充現有模組｜<2 → 不退›
- 條件二（:137）：‹降了 → 繼續寫其餘 10 張｜沒降 → 停在 4 張、其餘留參考｜未判 → 等卡片後滿 3 件有畫面的任務›
- 選：‹繼續寫其餘 10 張｜停在 4 張｜退回只擴充現有模組｜條件二未判，design-32 留著›

## 沒驗到的

- ‹盲填 ground truth 由 session 自己寫，只有一個人判›
- ‹session 紀錄只留每個 session 最新一件任務›
```

7. Commit:

```sh
cd F:/ymlab/fankeel && git add docs/90-agent/reports/design-scene-trial.md && git commit -m "docs: design-32 scene-card trial numbers"
```

## Task 2: four-model sketches drawn, third run (design-37)

**Components:** none
**Flows:** none

**Files:**
- Modify: `.fankeel/build/task-20261129T020731/design.md` — new; the design handoff hooks/guard.js reads before any fankeel-mockup (see notes)
- Modify: `docs/90-agent/reports/evidence/four-model-station-retest/prompt.md` — new; the sketch prompt verbatim, sent to all four, plus each run's tokens and seconds
- Modify: `docs/90-agent/reports/evidence/four-model-station-retest/` — sketch-F.html, sketch-O.html, sketch-S.html and sketch-H.html, written by the four mockups
- Read: `docs/90-agent/reports/evidence/2026-11-27-four-model-station-0263/design.md` — the Situation to copy, :7-18
- Read: `lib/situation.js` — `PRECEDENT`, `PRECEDENT_NONE` (:127-128), `entryProblem` (:146)
- Read: `hooks/guard.js` — `mockupSituationReason` (:486-506)
- Read: `lib/prices.js` — :46-55

**Interfaces:**
- Consumes: none from other groups
- Produces: `prompt.md` with a `## Runs` table `| 模型 | 字母 | tokens | 秒 |`, and the four sketch files Task 3 reads

**Dispatch:** in-session — four `fankeel:fankeel-mockup` dispatches, each with its own model, plus one researcher. Only the session can send them. Estimated cost: the 0.263.0 run used 68-86k tokens per model.
- fable 5.2: about 1.3 USD
- opus 5.5: about 0.6 USD
- sonnet 5.5: about 0.3 USD
- haiku 5.5: under 0.05 USD
- one sonnet researcher: about 0.2 USD
- total: about 2.5 USD

The user approves this spend at the plan gate.

1. Write the handoff the guard reads. In `.fankeel/build/task-20261129T020731/design.md`, write the Situation. Copy it from the 0.263.0 design.md :7-18, with the `confirmed:` line naming this task:

```md
# Design handoff — design-37 四模型重測（只給 guard 讀）

## Situation

who: guest — 本機唯一的使用者，同時開著很多個 session。
situation: 在兩件工作之間，花 30 秒瞄一眼 Station，確認有沒有 session 卡在關卡等自己，有的話就讀它的依據、回答它，然後回去做事。
Q1. 現在哪個 session 在等我？（任務、stage、等了多久）
Q2. 它問什麼？選項有哪些？依據的報告、計畫或 mockup 是什麼？
Q3. 怎麼一下就回答？答完有沒有確實送出？
Q4. 其他還在跑的 session 有沒有出事？（users.md ## Jobs 只有三件；這題是基準那次加的）
volume: now 950 · year 4700 · payload 11,503,049 B — 數字取自 docs/02-architecture/users.md 的 ## Scale 表「現在」那一列
budget: 首屏只抓在等的和在跑的 session，50 KB 以內，2 秒內出現
mockup: sketches 4 detail · phone no — 四張草圖用同一份 prompt 給四個模型（Fable/Opus/Sonnet/Haiku），和 0.261.2、0.263.0 對照
confirmed: 使用者在 task-20261129T020731 的 survey 選了 design-37 這次重跑；情境沿用基準那份已確認的「guest 在兩件工作之間瞄一眼，依序是 Q1 到 Q4」
```

   If the write is refused (a guard line naming a controlled stage), stop here. Leave design-37 open with that line, and say so at the build gate.

2. Get the precedent lines. Dispatch one `fankeel:fankeel-researcher` with `model: "sonnet"` and this prompt: "Find three products with a screen where one person watches many running agent or CI jobs and answers the ones waiting on them (for example GitHub Actions pending approvals, Buildkite blocked steps, Linear triage). For each: product, https url of a page showing the screen, what the screen shows first, in one line." Append its three lines below `mockup:` in `.fankeel/build/task-20261129T020731/design.md`, in the form lib/situation.js:127 checks:

```md
precedent: <product> — <https url> — 看得到：<what the screen shows first> — 不同：<how Station differs>
```

   If it finds fewer than two products, write the one line `precedents: none — <what was searched and why nothing fitted, 20+ characters>`.

3. Write the prompt once. In `docs/90-agent/reports/evidence/four-model-station-retest/prompt.md`, save this text. All four dispatches get exactly the `## Prompt` body, with only the letter and file name changed:

```md
# Sketch prompt — design-37 第三次（fankeel 0.269.0，a6c1576db）

0.261.2 與 0.263.0 的 prompt 原文都沒存（0263 design.md:45）；這份是第三次照 docs/90-agent/todo/design-37.md:15 的做法組的，四個模型只換字母與檔名。

## Prompt

direction sketch: <F|O|S|H> 自由設計 — 由你決定繞著什麼組織
grain: detail
Q1. 現在哪個 session 在等我？（任務、stage、等了多久）
Q2. 它問什麼？選項有哪些？依據的報告、計畫或 mockup 是什麼？
Q3. 怎麼一下就回答？答完有沒有確實送出？
Q4. 其他還在跑的 session 有沒有出事？
不沿用 station-ui 現有樣式；假資料：等你 3 個、在跑 12 個、全部 950 個。
write: docs/90-agent/reports/evidence/four-model-station-retest/sketch-<F|O|S|H>.html

## Runs

| 模型 | 字母 | tokens | 秒 |
|---|---|---|---|
```

4. Dispatch four `fankeel:fankeel-mockup` in one response, with `model` set to `fable`, `opus`, `sonnet` and `haiku`, letters F, O, S and H. For each return, append one `## Runs` row to `docs/90-agent/reports/evidence/four-model-station-retest/prompt.md`, with the total tokens and wall seconds from the Agent result:

```md
| fable | F | 84,188 | 285 |
```

   The row above shows the format with 0.263.0's fable numbers. Write this run's numbers. Then confirm all four sketch files exist:

```sh
cd F:/ymlab/fankeel && ls docs/90-agent/reports/evidence/four-model-station-retest/sketch-{F,O,S,H}.html
```

## Task 3: three-run comparison written down (design-37)

**Components:** none
**Flows:** none

**Files:**
- Modify: `docs/90-agent/reports/evidence/four-model-station-retest/compare.html` — new; the three runs side by side, 0.261.2 and 0.263.0 against this one
- Modify: `docs/90-agent/reports/evidence/four-model-station-retest/design.md` — new; what changed since 0.263.0, and a Result table with tokens and seconds
- Read: `docs/90-agent/reports/evidence/four-model-station-retest/prompt.md` — the `## Runs` table Task 2 wrote
- Read: `docs/90-agent/reports/evidence/2026-11-27-four-model-station/design.md` — the 0.261.2 Result, :37-42
- Read: `docs/90-agent/reports/evidence/2026-11-27-four-model-station-0263/design.md` — the 0.263.0 Result, :36-47
- Read: `docs/90-agent/reports/evidence/2026-11-27-four-model-station-0263/compare.html` — the layout to copy

**Interfaces:**
- Consumes: Task 2's `prompt.md` `## Runs` table `| 模型 | 字母 | tokens | 秒 |` and `sketch-F/O/S/H.html`
- Produces: the files design-37's acceptance measures (`count-matches 0.261.2 …/compare.html >= 1`, `count-matches tokens …/design.md >= 1`)

**Dispatch:** implementer, sonnet — the page is transcription, and the Result table needs reading four HTML files against two earlier tables. Estimated cost: about 60k tokens, about 0.3 USD. Its reviewer is asked: "Which Result cell disagrees with the sketch it describes, and which claim of change is stronger than n=1 allows?"

1. In `docs/90-agent/reports/evidence/four-model-station-retest/compare.html`, write the page. Its header names 0.261.2, which the acceptance counts:

```html
<!doctype html>
<html lang="zh-Hant"><meta charset="utf-8"><title>四模型 Station 草圖 — 0.261.2、0.263.0、0.269.0</title>
<style>
body{margin:0;font:14px/1.6 system-ui,"Noto Sans TC",sans-serif;background:#eef0f3;color:#222}
header{padding:16px 24px;border-bottom:1px solid #ccd}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:16px}
.cell{background:#fff;border:1px solid #ccd;border-radius:8px;overflow:hidden}
.cell h2{margin:0;padding:8px 12px;font-size:15px;border-bottom:1px solid #eee}
.wrap{width:504px;height:630px;overflow:hidden}
iframe{width:1440px;height:1800px;border:0;transform:scale(.35);transform-origin:0 0}
</style>
<header><b>四模型 Station 草圖，三次</b>　左：基準 fankeel 0.261.2（21040a9f8）；中：0.263.0（5c6783bad）；右：0.269.0（a6c1576db）。prompt 原文見 <a href="prompt.md">prompt.md</a>；前兩次沒存原文。</header>
<div class="grid">
<div class="cell"><h2>fable 0.261.2</h2><div class="wrap"><iframe src="../2026-11-27-four-model-station/sketch-F.html"></iframe></div></div>
<div class="cell"><h2>fable 0.263.0</h2><div class="wrap"><iframe src="../2026-11-27-four-model-station-0263/sketch-F.html"></iframe></div></div>
<div class="cell"><h2>fable 0.269.0</h2><div class="wrap"><iframe src="sketch-F.html"></iframe></div></div>
<div class="cell"><h2>opus 0.261.2</h2><div class="wrap"><iframe src="../2026-11-27-four-model-station/sketch-O.html"></iframe></div></div>
<div class="cell"><h2>opus 0.263.0</h2><div class="wrap"><iframe src="../2026-11-27-four-model-station-0263/sketch-O.html"></iframe></div></div>
<div class="cell"><h2>opus 0.269.0</h2><div class="wrap"><iframe src="sketch-O.html"></iframe></div></div>
<div class="cell"><h2>sonnet 0.261.2</h2><div class="wrap"><iframe src="../2026-11-27-four-model-station/sketch-S.html"></iframe></div></div>
<div class="cell"><h2>sonnet 0.263.0</h2><div class="wrap"><iframe src="../2026-11-27-four-model-station-0263/sketch-S.html"></iframe></div></div>
<div class="cell"><h2>sonnet 0.269.0</h2><div class="wrap"><iframe src="sketch-S.html"></iframe></div></div>
<div class="cell"><h2>haiku 0.261.2</h2><div class="wrap"><iframe src="../2026-11-27-four-model-station/sketch-H.html"></iframe></div></div>
<div class="cell"><h2>haiku 0.263.0</h2><div class="wrap"><iframe src="../2026-11-27-four-model-station-0263/sketch-H.html"></iframe></div></div>
<div class="cell"><h2>haiku 0.269.0</h2><div class="wrap"><iframe src="sketch-H.html"></iframe></div></div>
</div>
</html>
```

2. Count the Q3 receipt words in each new sketch, the same grep the 0.263.0 run used (0263 design.md:43):

```sh
cd F:/ymlab/fankeel && for L in F O S H; do printf '%s ' $L; grep -o -E "回條|收據|復原|undo|已送出" docs/90-agent/reports/evidence/four-model-station-retest/sketch-$L.html | wc -l; done
```

3. In `docs/90-agent/reports/evidence/four-model-station-retest/design.md`, write the result. Open each new sketch and read what it is organised around and which block is largest on the first screen. Fill every `‹…›` from that reading, step 2, and the `## Runs` table in prompt.md:

```md
# Design — 四模型 Station 草圖第三次（fankeel 0.269.0）

依據：同一份 Situation（docs/90-agent/reports/evidence/2026-11-27-four-model-station-0263/design.md:7-18）；prompt 原文 prompt.md。

## 0.263.0 之後 design 真的改了什麼

0.268.0、0.269.0 兩次發版只改了 skills/fankeel-design/SKILL.md 的版本行（1fe53ce89、dcbf71424）。真正的改動：草圖前要 precedent 行（60ed61541，只進 guard 讀的 handoff，不進 prompt）、送出中的規則（b4ee587d5）、規則回寫（7777b0c77、9b0056592）、四張場景卡（b3ef33254；草圖 prompt 不帶 scenes，所以這次不載入）、nature 檢查（662627594）。

## Result

| 模型 | 繞著什麼組織（0.261.2 → 0.263.0 → 0.269.0） | 第一眼最大（0.269.0） | Q3 回條次數 0.263.0 → 0.269.0 | tokens 0.261.2 → 0.263.0 → 0.269.0 | 秒 三次 |
|---|---|---|---|---|---|
| fable | 答題台 → 答題檯 → ‹這次› | ‹這次› | 6 → ‹n› | 95,548 → 84,188 → ‹n› | 370 → 285 → ‹n› |
| opus | 待答的問題 → 不變 → ‹這次› | ‹這次› | 4 → ‹n› | 59,007 → 68,921 → ‹n› | 170 → 191 → ‹n› |
| sonnet | 等待時間 → 選中的關卡 → ‹這次› | ‹這次› | 5 → ‹n› | 91,263 → 83,817 → ‹n› | 315 → 215 → ‹n› |
| haiku | 一次只答一關 → 等你的關卡 → ‹這次› | ‹這次› | 1 → ‹n› | 89,869 → 86,233 → ‹n› | 188 → 175 → ‹n› |

每個模型一次（n=1），tokens 與秒數 ±10–30% 在雜訊內。三次的 prompt 都是照做法重組的，只有這次存了原文；只能看方向。

## 沒驗到的

- 四張都沒實際渲染比對，只讀了 HTML。
```

4. Commit, then print the compare page's path on its own line in the return, so the session shows it to the user above the build gate:

```sh
cd F:/ymlab/fankeel && git add docs/90-agent/reports/evidence/four-model-station-retest && git commit -m "docs: design-37 four-model sketches, third run"
```

## Coverage

| promise | task |
|---|---|
| design-32 「場景卡試跑｜沒量」: first confirm the redraw count is on the task card (design-24 is done). Then run the scene-card trial. Its numbers go in docs/90-agent/reports/design-scene-trial.md, which the entry cites when `record.js write` updates it at land. | Task 1 |
| design-37 「四模型草圖｜沒重測」: rerun the four-model sketch test after the 0.268.0 and 0.269.0 design skill changes. It spends money on four models. | Task 2, Task 3 |
| entries closed — every entry in §6–§12 is closed by `record.js write` at land, or names why it stays open | Task 1 (design-32 stays open while the after-half is undecided), Task 3 |
