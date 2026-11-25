---
status: design-intent
task: task-20261125T124742
date: 2026-11-25
---

# TODO 全表盤點 — group B pane Implementation Plan

**Goal:** a refused press on the Pane's remote chip says why on the chip for a few seconds (pane-30); the `pane-todo` render page shoots its remaining states plus one press-then-Esc step, with the reads fold head carrying its counts past a dotted leader (pane-33); and the TODO tab draws the survey's list at a terminal survey gate when `gate.station` is off and no survey-pending.json exists (pane-34).
**Architecture:** pane-30 adds a fourth chip state, `refused`, to `askSvg` (hooks/pane-svg.ts): the chip spans the ask row and shows the reason in GUARD; hooks/pane.ts `pressRemote` sets it on a refused `$.command.run` and clears it after `REMOTE_REFUSED_MS` or on the next press, the toast and the once-only debug log staying as they are. pane-33 extends the static page tests/pane-todo-press.test.js writes (four new frames, an empty-state file, one frame that answers a click and Escape), declares `states`, `act` and a 412 twin in .fankeel/render.json, and has paneParts draw the reads' `讀不到 · 不確定 · 略過` row as the count of the reads fold head, so hooks/pane-status.ts (group K's) is untouched. pane-34 changes only the reader: hooks/pane.ts `surveyOf` no longer returns null on "stage survey, no pending file" alone; it reads the newest survey report and treats it as still running only when the report has no ```` ```json gate ```` block or was written before this visit to survey began. hooks/gate.js is not touched: a survey-pending.json written with `gate.station` off would be read by lib/station.js:784, :1446 and scripts/station.js:1534 as a gate the station can answer, and nothing polls that answer (group A's finding).
**Tech Stack:** Node >= 22.13 (package.json `engines`), `node:test` + `node:assert/strict`, hooks are `.ts` loaded by Node's type stripping (tests import `hooks/<name>.ts` directly), no dependencies; scripts/render.js `--config` with lib/shots.js and lib/act.js step kinds.
**Spec:** [2026-11-25-todo-patrol-design.md](2026-11-25-todo-patrol-design.md)
**Planned at:** aceb1ea65

Index: [2026-11-25-todo-patrol-index.md](2026-11-25-todo-patrol-index.md), row B. This group exposes no name. It reads `since` from hooks/pane-status.ts (group K's) unchanged, as the 共用介面 row `since` (K → B) records — see [2026-11-25-todo-patrol-b-pane-notes.md](2026-11-25-todo-patrol-b-pane-notes.md).

## Global Constraints

- package.json declares no `dependencies` and no `devDependencies`: add none. `engines.node` is `>=22.13`.
- CONTRIBUTING.md:41 — no new file under `hooks/`. Every task edits existing hook files only.
- Hook files are TypeScript run by type stripping: erasable syntax only (type annotations, `type` aliases) — no `enum`, no `namespace`, no parameter properties. Two-space indent, no semicolons, as hooks/pane.ts and hooks/pane-svg.ts are written.
- Tests are CommonJS: `'use strict';`, `node:test`, `node:assert/strict`, four-space indent, hooks loaded with `import(pathToFileURL(path.join(__dirname, '..', 'hooks', name)).href)` (tests/pane-remote-press.test.js:13, tests/pane-todo-press.test.js:13, tests/pane-todo.test.js:12).
- hooks/pane.ts is 1512 lines, over `READ_CAP` (1500, lib/plantasks.js): it is listed as ranges.
- Every Pane word is a `Record<Lang, string>` with `zh`, `en` and `both` keys, as `REMOTE_BUSY` (hooks/pane.ts:1017-1021); hooks/pane-lang.ts is not this group's, so the chip's words live in hooks/pane.ts beside `REMOTE_BUSY`.
- The Pane is 41 cells, 328 px (hooks/pane-svg.ts:20-21 `CELL_PX = 8`, `paneW`); `px()` counts a wide character as one em and any other as 0.6 em (hooks/pane-svg.ts:28).
- `.fankeel/render.json` `states` keys are only `empty`, `loading`, `error` (lib/shots.js:50, :105-108); a url that is not http(s) resolves against `.fankeel/` (lib/shots.js:135-139); a state cell drops `act` (lib/shots.js:148). `act` step kinds: `click`, `expect`, `shot`, `wait`, `key` (`Escape` among lib/act.js:9 `KEYS`), `drag`, `type`.
- hooks/gate.js, lib/station.js and scripts/station.js are not this group's and are not changed: pane-34 is fixed on the Pane's read side only.
- An implementer runs only its own test files; the parent runs `node scripts/suite.js --fast` before committing the group.
- TODO entry files are not edited; pane-30, pane-33 and pane-34 close through `record.js write` at land (index line 56).

## Risks

- The refused chip covers the whole ask row, so the gate word and its press are hidden for `REMOTE_REFUSED_MS` (4 s) — Task 1 — the test asserts the gate hit is absent only while refused and back after the timer; the gate is still on the overview's gate block rows and in the alt.
- `$.clock.after` may throw on a host, which would leave the reason on the chip until the next press — Task 1 — the code catches it, and the next press clears the reason before it runs; written as a comment, not a second timer.
- tests/pane-svg-ask.test.js (not this group's file) pins `askSvg` for the four existing states — Task 1 — the `refused` branch returns before any existing path, so those states draw byte-for-byte as before; run that file once as a read-only check.
- The reads counts row is recognised by position (the row right after the `survey` fold head, with no press), as hooks/pane-status.ts:606-607 pushes it — Task 2 — the new test fails if the counts row is drawn twice or not at all; if group K moves that row, K's own tests meet it.
- A static page cannot answer a click on an Svg — Task 2 — the press frame lays a transparent `<button data-action="open-todo">` over each pick's hit rectangle from paneParts and a ten-line script flips the frame's `data-state`; the act step clicks the first such button, so it is the first pick by document order.
- pane-34: a survey rerun inside the same task leaves the last round's gated report as the newest file until the new one is written, and with no pending file that would draw the last round's list as this one's — Task 2 — `surveyOf` drops a report whose `mtimeMs` is before `since(entry, 'survey')`, the start of this visit to survey; the test has a gated report one millisecond older than the visit and asserts null. Where `since` is null (an entry with neither `moves` nor `clock.survey`) the gate block alone decides.
- pane-34: while survey runs, `surveyOf` now lists the task directory and stats the report each tick (250 ms) instead of returning at once; the parse is cached by `mtimeMs:size` as before, and `render` already lists the same directory for the pending file (hooks/pane.ts:1108), so the added cost is one listing — Task 2 — inside the 5 ms redraw budget the comment at hooks/pane.ts:831 names; not measured here.
- The entry's description of pane-33 also names 「survey-reads 沒引理由」; its 要做成 line does not, and hooks/pane-status.ts:608 already draws `<path> — <why>` per read (asserted at tests/pane-todo-press.test.js:176) — none of the tasks changes it.
- 完成條件 for pane-33 ends 「render.js --config 對 pane-todo 截出這四格與一個按下第一條再按 Esc 的步驟，render reviewer 回 ship」 and for pane-30 「在 Desktop 上…各記一次結果與 debug log」: the `render.js --config` shoot and the render reviewer's ship verdict are done at verify (the verify stage shoots every page render.json declares and dispatches the render reviewer), from the files and render.json pages Task 2 leaves; the Desktop presses are Task 3's (user). Coverage names both.

## Task 1: the remote chip says why a press was refused

TODO: docs/90-agent/todo/pane-30.md — read it to its last record first; its 完成條件 binds. The user chose, at the survey gate (.fankeel/build/task-20261125T124742/survey-answer.md:86): on a refused press the chip shows 「session 在跑，等它停下或打 /remote-control」 for a few seconds.

**Files:**
- Modify: `hooks/pane-svg.ts:785-840` — `AskIn` gains `'refused'` and `why`; `askBox` and `askSvg` draw the refused chip across the row
- Modify: `hooks/pane-svg.ts:1060-1114` — `paneParts` takes `more.remoteRefused` and lays the chip's hit across the row, no gate hit while refused
- Modify: `hooks/pane.ts:1011-1500` — `REMOTE_REFUSED_MS`, `REMOTE_BUSY_CHIP`, `REMOTE_NONE_CHIP`, `endRefused`; `pressRemote` sets and clears `state.remoteRefused`; `State` field and its initial value; the `paneParts` call passes it
- Read: `hooks/pane-lang.ts` — `Lang`, `say(lang, 'band.remote')`, `pend.remoteSay`
- Read: `tests/pane-svg-ask.test.js` — the existing askSvg assertions that must stay green
- Test: `tests/pane-remote-press.test.js`

**Interfaces:**
- Consumes: none
- Produces: `AskIn = { gate: { label: string; secs: number; whole?: number } | null; remote: 'on' | 'off' | 'unknown' | 'opening' | 'refused'; why?: string }`; `paneParts(..., more: { ...; remoteRefused?: string })`; `State.remoteRefused: { n: number; why: string } | null`; `REMOTE_REFUSED_MS = 4000`. Used only inside this group.

**Flows:** none — F1 is the TODO tab; the chip is on the overview.

**Dispatch:** implementer, opus — architectural floor.

1. Write the failing tests. In `tests/pane-remote-press.test.js`, append at the end of the file:

```js
// pane-30, the user's pick at the 2026-11-25 survey gate: a refused press says why on the chip itself for
// REMOTE_REFUSED_MS (4 s), the toast and the once-only debug log staying as they were.
const BUSY = /session 在跑，等它停下或打 \/remote-control/;

test('pane-30: a refused press draws the reason on the chip, and 4 s later the chip reads its state again', async (t) => {
    const { send, chip, chipSvg, afters } = await rig(t, () => { throw new Error('turn is waiting'); });
    const c = await chip();
    assert.doesNotMatch(await chipSvg(), BUSY, 'at rest the chip reads its state');
    await send(c);
    assert.match(await chipSvg(), BUSY, 'the refused press shows its reason on the chip');
    const later = afters.filter((a) => a.ms === 4000);
    assert.equal(later.length, 1, 'one 4 s timer for the reason');
    later[0].fn();
    assert.doesNotMatch(await chipSvg(), BUSY, 'after 4 s the chip reads its state again');
});

test('pane-30: a host with no command.run draws 請打 /remote-control on the chip', async (t) => {
    const { $, send, chip, chipSvg } = await rig(t);
    delete $.command.run;
    const c = await chip();
    await send(c);
    assert.match(await chipSvg(), /這裡不能代打，請打 \/remote-control/);
});

test('pane-30: a press while the reason shows runs again; the earlier press\'s timer leaves the later reason', async (t) => {
    const { send, chip, chipSvg, runs, afters } = await rig(t, () => { throw new Error('turn is waiting'); });
    const c = await chip();
    await send(c);
    await send(c);
    assert.equal(runs.length, 2, 'the reason does not hold the chip');
    const later = afters.filter((a) => a.ms === 4000);
    assert.equal(later.length, 2);
    later[0].fn();
    assert.match(await chipSvg(), BUSY, 'the first press\'s timer leaves the second press\'s reason');
    later[1].fn();
    assert.doesNotMatch(await chipSvg(), BUSY);
});

test('pane-30: a run that goes through draws no reason and sets no 4 s timer', async (t) => {
    const { send, chip, chipSvg, afters } = await rig(t);
    const c = await chip();
    await send(c);
    assert.doesNotMatch(await chipSvg(), BUSY);
    assert.deepEqual(afters.filter((a) => a.ms === 4000), []);
});

test('pane-30: askSvg refused spans the row, hides the gate and cuts a long reason with its <title>', async () => {
    const s = await load('pane-svg');
    const zh = s.askSvg({ gate: { label: '等你回答', secs: 30 }, remote: 'refused', why: 'session 在跑，等它停下或打 /remote-control' }, 328);
    assert.match(zh, BUSY);
    assert.doesNotMatch(zh, /等你回答/, 'the gate word gives the row to the reason');
    assert.match(zh, /<rect x="0.5" y="4.5" width="327"/, 'the chip spans the row');
    const long = s.askSvg({ gate: null, remote: 'refused', why: 'x'.repeat(80) }, 328);
    assert.match(long, /<title>x{80}<\/title>/, 'a cut reason keeps its whole text in <title>');
    const rest = s.askSvg({ gate: null, remote: 'off' }, 328);
    assert.doesNotMatch(rest, /<rect x="0.5" y="4.5" width="327"/, 'the other states keep the chip at the right end');
});
```

2. Run it and watch it fail:

```
node --test tests/pane-remote-press.test.js
```

Expected: the five new `pane-30:` tests fail (no reason on the chip, no 4000 ms timer, `askSvg` has no `refused` branch); the earlier tests pass.

3. Write the drawing. In `hooks/pane-svg.ts`, replace the `export type AskIn` line and the `askBox` function below it (lines 791-798) with:

```ts
// pane-30: `refused` is a press $.command.run refused (hooks/pane.ts pressRemote): for REMOTE_REFUSED_MS the chip
// spans the row and `why` says what to do, in GUARD; the gate word gives the row up meanwhile.
export type AskIn = { gate: { label: string; secs: number; whole?: number } | null; remote: 'on' | 'off' | 'unknown' | 'opening' | 'refused'; why?: string }
const ASK_H = 2 * ROW_PX
// The chip's place at the right end of `w` px and its state's word; refused, the whole row and the reason.
function askBox(a: AskIn, w: number, lang?: Lang): { chipX: number; chipW: number; word: string } {
  if (a.remote === 'refused') return { chipX: 0, chipW: w, word: fitPx(a.why ?? '', w - 32) }
  const word = a.remote === 'opening' ? say(lang, 'foot.opening') : a.remote === 'unknown' ? say(lang, 'band.remoteUnknown') : say(lang, a.remote === 'on' ? 'pend.on' : 'pend.off')
  const chipW = 8 + 16 + px(say(lang, 'band.remote')) + 6 + 6 + 4 + px(word) + 8
  return { chipX: w - chipW, chipW, word }
}
```

4. In `hooks/pane-svg.ts`, inside `export function askSvg`, right after its `const { chipX, chipW, word } = askBox(a, w, lang)` line, insert:

```ts
  if (a.remote === 'refused') {
    const rs = stateOf(mark, 'remote', 0)
    const dy = lift(rs)
    let r = `<rect x="0.5" y="${4.5 + dy}" width="${r1(chipW - 1)}" height="23" rx="3.5" fill="${WHERE}" fill-opacity="${tintOf(rs, 0)}" stroke="${GUARD}" stroke-width="1"/>`
    r += icon('remote', chipX + 8, 10 + dy, GUARD, 12)
    r += text(chipX + 24, 20.5 + dy, word, { fill: GUARD, title: a.why })
    return svgDoc(w, ASK_H, r)
  }
```

5. In `hooks/pane-svg.ts` `paneParts`, extend the `more` parameter type (line 1062) with `remoteRefused?: string`, and replace the `const a: AskIn` line (line 1106) with:

```ts
    const a: AskIn = more.remoteOpening ? { gate: g, remote: 'opening' } : more.remoteRefused ? { gate: g, remote: 'refused', why: more.remoteRefused } : { gate: g, remote: input.remote === true ? 'on' : input.remote === false ? 'off' : 'unknown' }
```

In `hooks/pane-svg.ts`, the `if (g) hits.push` gate hit line (line 1111) becomes:

```ts
    if (g && a.remote !== 'refused') hits.push({ x: 0, y: 0, w: box.chipX - 8, h: ASK_H, act: jumpAct('gate', input.id), name: g.secs >= 0 ? say(lang, 'pend.gateSay', { w: g.label, n: g.secs }) : g.label })
```

Also add to the comment above `paneParts` (line 1060-1061): `more.remoteRefused is the reason a refused press shows on the chip (pane-30).`

6. Write the press side. In `hooks/pane.ts`, below `const REMOTE_NONE` (line 1026), add:

```ts
// pane-30, the user's pick (survey 2026-11-25): the reason is drawn on the chip itself for REMOTE_REFUSED_MS, the
// toast above being one a Desktop surface may not show. The chip has no room for 遠端沒打開：, so these are shorter.
const REMOTE_REFUSED_MS = 4000
const REMOTE_BUSY_CHIP: Record<Lang, string> = {
  zh: 'session 在跑，等它停下或打 /remote-control',
  en: 'Busy: wait, or type /remote-control',
  both: 'session 在跑，等它停下或打 /remote-control',
}
const REMOTE_NONE_CHIP: Record<Lang, string> = {
  zh: '這裡不能代打，請打 /remote-control',
  en: 'Cannot run here: type /remote-control',
  both: '這裡不能代打，請打 /remote-control',
}
```

7. In `hooks/pane.ts`, replace the `async function pressRemote` and `function endRemote` pair (lines 1027-1060) with:

```ts
async function pressRemote($: EngineInterface, state: State): Promise<void> {
  if (state.remoteOpening) return
  state.remoteSeq += 1
  const n = state.remoteSeq
  state.remoteOpening = n
  // A press clears the last refusal's reason: this run gets its own.
  state.remoteRefused = null
  $.ui.invalidate('ui.render')
  try {
    $.clock.after(OPENING_MS, () => endRemote($, state, n))
  } catch {
    // A timer the host would not set: the finally below still ends it.
  }
  try {
    await $.command.run({ command: REMOTE_COMMAND })
    state.logged.remoteRun = ''
  } catch (err) {
    // Rejected inside a hook the turn waits on; a TypeError means this host has no command.run.
    const none = err instanceof TypeError
    logOnce($, state.logged, 'remoteRun', `fankeel pane: Remote Control not opened, ${String(err)}`)
    const lang = state.seen.lang
    state.remoteRefused = { n, why: (none ? REMOTE_NONE_CHIP : REMOTE_BUSY_CHIP)[lang] ?? REMOTE_BUSY_CHIP.zh }
    try {
      $.clock.after(REMOTE_REFUSED_MS, () => endRefused($, state, n))
    } catch {
      // A timer the host would not set: the reason stays until the next press clears it.
    }
    try {
      $.ui.toast((none ? REMOTE_NONE : REMOTE_BUSY)[lang] ?? REMOTE_BUSY.zh)
    } catch {
      // A surface with no toast: the chip and the debug log line above say it.
    }
  } finally {
    endRemote($, state, n)
  }
}

// Ends press `n`'s 開啟中… on the remote chip, unless a later press is the one showing.
function endRemote($: EngineInterface, state: State, n: number): void {
  if (state.remoteOpening !== n) return
  state.remoteOpening = 0
  $.ui.invalidate('ui.render')
}

// pane-30: ends press `n`'s reason on the chip, unless a later press is the one showing.
function endRefused($: EngineInterface, state: State, n: number): void {
  if (state.remoteRefused?.n !== n) return
  state.remoteRefused = null
  $.ui.invalidate('ui.render')
}
```

8. In `hooks/pane.ts`, inside `type State`, after `remoteSeq: number` (line 1244), add the field below; in the initial state (line 1326) add `remoteRefused: null` after `remoteSeq: 0`; in the `paneParts` call (line 1496) add `remoteRefused: state.remoteRefused?.why` after `remoteOpening: state.remoteOpening > 0`:

```ts
  // pane-30: the reason the last refused press shows on the chip, and that press's number; null for none. Memory only.
  remoteRefused: { n: number; why: string } | null
```

9. Run it and watch it pass:

```
node --test tests/pane-remote-press.test.js
node --test tests/pane-svg-ask.test.js
```

Expected: every test passes in both files; the second file is unchanged and is run only to show the four existing chip states draw as before.

10. Commit: `fix(pane): remote chip shows why a press was refused (pane-30)`.

## Task 2: the TODO tab — its other states shot, a press-then-Esc step, and a terminal survey gate drawn

TODO: docs/90-agent/todo/pane-33.md and docs/90-agent/todo/pane-34.md — read each to its last record first; their 要做成 and 完成條件 bind. pane-33: render.json gets pane-todo `states` and `act`; the page gets extreme, 412, empty and the tasks tab's notes; the reads fold head gets its dotted leader with the counts moved onto it. pane-34 (pane-34.md:9-10): a survey report that carries a `json gate` block is drawn even with no pending file; one with only its `workflow:` line is still survey running; tests/pane-todo.test.js gets the case 「gate.station off、stage survey、無 pending 檔、survey 報告有 json gate 區塊，TODO 分頁有畫出清單；只有 workflow: 行時仍回 null」.

**Files:**
- Modify: `hooks/pane-svg.ts:1229-1248` — the `survey` branch of `paneParts` draws the reads fold head with the counts row as its count
- Modify: `hooks/pane.ts:1-856` — line 3, the hooks/pane-status.ts value import, also takes `since` as `stageSince`; at :820-856 `GATED`, and `surveyOf` exported, reads the report whatever the stage, and returns null at stage survey with no pending file only for a report without a gate block or older than this visit
- Modify: `.fankeel/render.json` — `pane-todo` gains `states` and `act`; a `pane-todo-412` page beside it
- Read: `hooks/pane-status.ts` — `statusRows`; `since` at :59-68; the reads head and counts rows at :602-608; `entry.notes` drawn in the tasks tab at :1029-1031, :1047
- Read: `hooks/pane-survey.ts` — `parseSurvey`, `surveyName` at :21, `parseTodoEntry`, the `Survey` shape at :9-17, `GATE_BLOCK` at :90
- Read: `lib/shots.js` — `states` keys and how a file url and a state cell resolve (:50, :105-110, :135-154)
- Read: `lib/act.js` — step kinds and `KEYS` (:9-59)
- Read: `tests/pane-todo-svg.test.js` — run in step 9 as a read-only check that the TODO drawings are unchanged
- Read: `tests/pane-survey.test.js` — run in step 9 as a read-only check that `parseSurvey` is unchanged
- Test: `tests/pane-todo-press.test.js`
- Test: `tests/pane-todo.test.js`
- Produced: `.fankeel/build/pane-todo/index.html`, `.fankeel/build/pane-todo/empty.html` — written by the step 9 run of tests/pane-todo-press.test.js under the git-ignored build directory; generated, not committed, read by verify's `render.js --config`

**Interfaces:**
- Consumes: `since(entry: Entry, stage: string): number | null` from hooks/pane-status.ts:59, read unchanged (not in the index's 共用介面; see the notes file). Task 1's `paneParts` `more.remoteRefused` is not used here.
- Produces: `export async function surveyOf($: EngineInterface, dir: string | null, entry: Entry, pending: Pending | null, cache: Cache, logged: Logged): Promise<Survey | null>` — signature unchanged, now exported for the test; its cache value for a report path becomes `{ survey: Survey; gated: boolean }`. The files `.fankeel/build/pane-todo/index.html` and `.fankeel/build/pane-todo/empty.html`, written by the test; render.json pages `pane-todo` (with `states.empty`, `act`) and `pane-todo-412`, used by verify's render reviewer.

**Flows:** F1 — the press frame walks it on the static page: one press on the first pick shows its detail, Esc returns. pane-34 is the entry to F1 at a terminal survey gate: without it the tab draws 「survey 讀取中…」 and F1 has nothing to press.

**Dispatch:** implementer, opus — architectural floor.

1. Write the failing tests. In `tests/pane-todo-press.test.js`, after the `budget: the largest TODO tab draws` test (after line 135), add:

```js
// pane-33: the reads' 讀不到 · 不確定 · 略過 row rides on the reads fold head's right end, past its dotted leader,
// instead of a row of its own under it.
test('pane-33: the reads fold head carries the counts past a dotted leader, and they are drawn nowhere else', async () => {
    const m = await hook('pane-status.ts');
    const s = await hook('pane-svg.ts');
    const p = await hook('pane.ts');
    const sv = await hook('pane-survey.ts');
    const input = base({ survey: p.surveyNext(sv.parseSurvey(REPORT), entry.route) });
    const parts = s.paneParts(input, m.statusRows(input), { client: true });
    const head = parts.find((x) => x.id === 'fold-survey');
    assert.ok(head && 'source' in head, 'the reads head is a drawing with its own hit layer');
    assert.ok(head.source.includes('讀不到 1 · 不確定 0 · 略過 3'), 'the counts are on the head');
    assert.match(head.source, /stroke-dasharray="1 3"/, 'a dotted leader runs to them');
    assert.ok(head.alt.includes('讀不到 1 · 不確定 0 · 略過 3'), 'the alt still says them');
    assert.deepEqual(head.hits.map((h) => h.act), [{ press: 'fold', fold: 'survey' }]);
    const elsewhere = parts.filter((x) => x !== head && ('source' in x ? x.source.includes('略過 3') : x.rows.some((r) => r.segs.some((g) => g.text.includes('略過 3')))));
    assert.deepEqual(elsewhere.map((x) => x.id ?? 'rows'), [], 'not drawn again under the head');
});
```

2. In `tests/pane-todo-press.test.js`, replace the block from the `// The page .fankeel/render.json shoots as` comment through the closing `});` of the `writes the pane-todo page render.json names` test (lines 137-180) with:

```js
// The page .fankeel/render.json shoots as `pane-todo` (the flow table's `new:pane-todo`): the Pane is drawn inside
// Claude Code and served nowhere, so this writes the TODO tab's drawings, as paneParts makes them, into a static page.
// pane-33 adds the extreme, empty and tasks-notes frames, a 412 twin in render.json, an empty-state file, and one
// frame that answers a press on a pick and Esc, so render.json's `act` walks F1 on it.
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const EMPTY = { picks: [], groups: [], conclusion: '這輪沒有要做的 TODO。', cls: 'bounded', next: 'design', reads: [], counts: { notFound: 0, unknown: 0, skipped: 0 } };
const long = (n, v) => Array.from({ length: n }, (_, i) => T('row-' + (i + 1), '很長的標題'.repeat(12), '很長的理由'.repeat(16), v));
const EXTREME = { picks: long(12, 'now'), groups: [{ name: 'Needs a decision', rows: long(128, 'ask') }, { name: 'Blocked', rows: long(305, 'wait') }, { name: 'Watch', rows: long(512, 'keep') }], conclusion: '結論'.repeat(60), cls: 'architectural', next: 'design', reads: Array.from({ length: 8 }, (_, i) => ({ path: 'docs/90-agent/judgements/' + i + '.md', why: '原因'.repeat(20) })), counts: { notFound: 12, unknown: 34, skipped: 56 } };
const NOTES = Object.assign({}, entry, { notes: ['先關做完的', '盤點結果在 survey-1.md', 'pane-30 要在 Desktop 上按'] });
const CSS = 'body{margin:0;padding:16px;background:#1f1e1d;color:#e4e4e4;font:12px ui-monospace,Consolas,monospace;display:flex;gap:24px;flex-wrap:wrap}' +
    '.pane{width:100%;max-width:328px}pre{margin:0;white-space:pre;color:#8a8a8a}figure{margin:0}figcaption{color:#8a8a8a;margin-bottom:8px}div>svg{display:block;max-width:100%;height:auto}' +
    '.hit{position:relative}.hit button{position:absolute;background:transparent;border:0;padding:0;cursor:pointer}' +
    '[data-state="list"] .open,[data-state="open"] .list{display:none}';
// The press frame: its list answers a click on a pick's button, the document answers Escape.
const SCRIPT = '<script>(function(){var f=document.querySelector(\'[data-block="pane-todo-press"]\');' +
    'f.addEventListener("click",function(e){if(e.target.closest(\'[data-action="open-todo"]\'))f.dataset.state="open";});' +
    'document.addEventListener("keydown",function(e){if(e.key==="Escape")f.dataset.state="list";});})();</script>';

async function pageParts() {
    const m = await hook('pane-status.ts');
    const s = await hook('pane-svg.ts');
    const p = await hook('pane.ts');
    const sv = await hook('pane-survey.ts');
    const survey = p.surveyNext(sv.parseSurvey(REPORT), entry.route);
    const pre = (x) => '<pre>' + x.rows.map((r) => esc(r.segs.map((g) => g.text).join(''))).join('\n') + '</pre>';
    // One frame's pane: the tab bar, then each part — a drawing, or the rows paneParts left as text. `buttons` lays a
    // transparent open-todo button over each pick's hit in the `survey` drawing.
    const pane = (over, buttons) => {
        const input = base(Object.assign({ survey, lang: 'zh' }, over));
        const tabs = s.tabsSvg(input.tab, 41, 'zh', undefined, s.tabCounts(input));
        const body = s.paneParts(input, m.statusRows(input), { client: true }).map((x) => {
            if (!('source' in x)) return pre(x);
            const hits = buttons && x.id === 'survey' ? (x.hits || []).filter((h) => h.act.press === 'open-todo') : [];
            if (!hits.length) return '<div>' + x.source + '</div>';
            return '<div class="hit">' + x.source + hits.map((h) => '<button type="button" data-action="open-todo" data-id="' + esc(h.act.id) + '" aria-label="' + esc(h.name) + '" style="left:' + h.x + 'px;top:' + h.y + 'px;width:' + h.w + 'px;height:' + h.h + 'px"></button>').join('') + '</div>';
        }).join('');
        return '<div class="pane">' + tabs.source + body + '</div>';
    };
    const frame = (name, over, extra = '') => '<figure data-block="' + name + '"' + extra + '><figcaption>' + name + '</figcaption>' + pane(over) + '</figure>';
    const opened = { todoOpen: { id: 'todo-12', entry: sv.parseTodoEntry('todo-12', T12) }, todoCur: 'todo-12' };
    const press = '<figure data-block="pane-todo-press" data-state="list"><figcaption>pane-todo-press</figcaption>' +
        '<div class="list">' + pane({}, true) + '</div><div class="open">' + pane(opened) + '</div></figure>';
    const doc = (title, frames) => '<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><title>' + title + '</title><style>' + CSS + '</style></head>' +
        '<body><main data-block="pane-todo">' + frames + '</main>' + (frames.includes('pane-todo-press') ? SCRIPT : '') + '</body></html>';
    const html = doc('Pane TODO 分頁',
        frame('pane-todo-loading', { survey: null }) +
        frame('pane-todo-list', {}) +
        frame('pane-todo-reads', { folded: { survey: true } }) +
        frame('pane-todo-detail', opened) +
        frame('pane-todo-groups', { survey: p.surveyNext(sv.parseSurvey(THREE), entry.route) }) +
        frame('pane-todo-empty', { survey: EMPTY }) +
        frame('pane-todo-notes', { tab: 'tasks', entry: NOTES }) +
        press +
        frame('pane-todo-extreme', { survey: EXTREME }));
    const empty = doc('Pane TODO 分頁 — 空', frame('pane-todo-empty', { survey: EMPTY }));
    return { html, empty };
}

test('writes the pane-todo page render.json names: the list, a TODO opened from it, survey reading, and pane-33\'s frames', async () => {
    const { html, empty } = await pageParts();
    const root = path.join(__dirname, '..');
    const conf = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    const page = conf.pages.find((x) => x.name === 'pane-todo');
    assert.ok(page, 'render.json has a pane-todo page');
    assert.equal(page.url, 'build/pane-todo/index.html');
    // lib/shots.js cells(): a url that is not http(s) is a path against the render.json directory.
    const file = path.resolve(path.join(root, '.fankeel'), page.url);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    assert.ok(page.states && page.states.empty, 'pane-todo declares its empty state');
    fs.writeFileSync(path.resolve(path.join(root, '.fankeel'), page.states.empty), empty);
    assert.match(fs.readFileSync(file, 'utf8'), /survey 挑的這輪任務/);
    assert.match(html, /survey 讀取中…/);
    assert.ok(html.indexOf('data-block="pane-todo-loading"') < html.indexOf('data-block="pane-todo-detail"'), 'the loading frame is above the tall frames');
    const reads = html.slice(html.indexOf('data-block="pane-todo-reads"'));
    assert.ok(reads.includes('lib/todo.js — STATES 與 done 的寫法') && reads.includes('scripts/todo-check.js — 哪條檢查擋'), 'the reads fold is open, its rows listed with their reasons');
    assert.ok(html.includes('.pane{width:100%;max-width:328px}') && html.includes('max-width:100%;height:auto'), 'the pane and its drawings yield to a narrow viewport');
    for (const chip of ['要你決定 2', '等 1', '保留 1']) assert.ok(html.includes(chip), chip + ' on the page');
    assert.match(html, /‹ 回到 TODO 清單/);
    for (const name of ['pane-todo-empty', 'pane-todo-notes', 'pane-todo-press', 'pane-todo-extreme']) assert.ok(html.includes('data-block="' + name + '"'), name + ' frame on the page');
    assert.ok(empty.includes('data-block="pane-todo"') && empty.includes('data-block="pane-todo-empty"') && empty.includes('<svg'), 'the empty-state file has the ready selector\'s svg');
    const notes = html.slice(html.indexOf('data-block="pane-todo-notes"'), html.indexOf('data-block="pane-todo-press"'));
    assert.ok(notes.includes('pane-30 要在 Desktop 上按'), 'the tasks tab shows the notes at its bottom');
    const pressed = html.slice(html.indexOf('data-block="pane-todo-press"'), html.indexOf('data-block="pane-todo-extreme"'));
    assert.match(pressed, /<button type="button" data-action="open-todo" data-id="todo-12"/, 'the first button is the first pick');
    assert.ok(pressed.includes('完成條件：12 條都關掉'), 'the open half holds the first pick\'s detail');
    assert.match(html, /e\.key==="Escape"/);
});

test('pane-33: render.json shoots pane-todo at 412, its empty state, and one press on the first pick then Esc', async () => {
    const root = path.join(__dirname, '..');
    const conf = JSON.parse(fs.readFileSync(path.join(root, '.fankeel', 'render.json'), 'utf8'));
    const page = conf.pages.find((x) => x.name === 'pane-todo');
    const twin = conf.pages.find((x) => x.name === 'pane-todo-412');
    assert.ok(twin, 'a 412 twin');
    assert.deepEqual([twin.url, twin.viewport, twin.ready], [page.url, '412,900', page.ready]);
    assert.deepEqual(twin.src, page.src);
    assert.deepEqual(page.states, { empty: 'build/pane-todo/empty.html' });
    const { parseSteps } = require('../lib/act.js');
    const steps = parseSteps(JSON.stringify(page.act));
    assert.deepEqual(steps.map((x) => x.kind), ['click', 'expect', 'shot', 'key', 'expect', 'wait']);
    assert.equal(steps[0].sel, '[data-block="pane-todo-press"] button[data-action="open-todo"]');
    assert.equal(steps[1].sel, '[data-block="pane-todo-press"][data-state="open"]');
    assert.equal(steps[3].key, 'Escape');
    assert.equal(steps[4].sel, '[data-block="pane-todo-press"][data-state="list"]');
    const { parseTargets, cells } = require('../lib/shots.js');
    const got = cells(parseTargets(JSON.stringify(conf)), path.join(root, '.fankeel')).map((c) => c.page);
    for (const name of ['pane-todo', 'pane-todo__empty', 'pane-todo-412']) assert.ok(got.includes(name), name + ' is a cell');
});
```

3. In `tests/pane-todo.test.js`, append at the end of the file (pane-34's 完成條件, pane-34.md:10):

```js
// pane-34: with gate.station off (the builtin, lib/profile.js:55) hooks/gate.js writes no survey-pending.json, so a
// terminal survey gate is told by the report itself, its ```json gate block. A report with only its `workflow:` line
// (agents/fankeel-brain.md:144) is survey still running; a gated one written before this visit to survey began is the
// last round's.
const DIR = 'F:/repo/.fankeel/build/task-1';
const BEGAN = NOW - 60000;
const GATED = [
    '47 條 TODO 裡 12 條已做完未關，先在 design 決定合併規則。',
    '',
    '- do now：盤點｜已做完未關',
    '',
    '## Ready',
    '',
    '- todo-12 盤點｜已做完未關 — lib/todo.js:35 的 done 行都在 — do now（12 條 done 未關）',
    '',
    'class: bounded — 一個既有流程加一塊。',
    'route: unchanged',
    '',
    '```json gate',
    '{ "questions": [{ "question": "這輪要做哪幾條 TODO？" }] }',
    '```',
].join('\n');
const disk = (text, at) => ({
    fs: {
        exists: async (p) => p === DIR,
        list: async () => [{ name: 'survey-1.md', mtimeMs: at, size: text.length }],
        read: async () => text,
    },
    ui: { log: () => {} },
});
const surveying = Object.assign({}, entry, { moves: [['survey', BEGAN]] });
const read = async (text, at) => {
    const p = await hook('pane.ts');
    return p.surveyOf(disk(text, at), DIR, surveying, null, new Map(), { survey: '' });
};

test('pane-34: gate.station off, stage survey, no pending file — a report with its json gate block draws the list', async () => {
    const m = await hook('pane-status.ts');
    const got = await read(GATED, NOW);
    assert.ok(got, 'the gated report is read with no pending file');
    assert.deepEqual(got.picks.map((x) => x.id), ['todo-12']);
    assert.equal(got.next, 'design', 'route: unchanged takes the station after survey');
    const rows = words(status(m, { entry: surveying, survey: got }), 'survey');
    assert.equal(rows[0], '▌survey 挑的這輪任務 1 條');
    assert.equal(rows[1], '○ todo-12 盤點｜已做完未關');
});

test('pane-34: a report with only its workflow: line, or a gated one from before this survey began, is still survey running', async () => {
    const m = await hook('pane-status.ts');
    assert.equal(await read('workflow: .fankeel/build/task-1/wf-survey.json\n', NOW), null, 'the workflow: line alone');
    assert.equal(await read(GATED, BEGAN - 1), null, 'the last round\'s gated report');
    assert.deepEqual(words(status(m, { entry: surveying, survey: null }), 'survey'), ['▌survey 讀取中…']);
});
```

4. Run them and watch them fail:

```
node --test tests/pane-todo-press.test.js
node --test tests/pane-todo.test.js
```

Expected: in the first file, `pane-33: the reads fold head carries the counts` fails (the counts are a row under the head), `writes the pane-todo page` fails at `pane-todo declares its empty state`, and `pane-33: render.json shoots` fails at `a 412 twin`. If `parseTargets` or `cells` is not exported from lib/shots.js, read its `module.exports` line and use the exported names; do not edit lib/shots.js. In the second file both `pane-34:` tests fail with `p.surveyOf is not a function` (it is not exported); every earlier test passes.

5. Write the render.json side. In `.fankeel/render.json`, replace the `{ "name": "pane-todo", ... }` entry of `pages` (line 30) with these two lines:

```json
    { "name": "pane-todo", "url": "build/pane-todo/index.html", "src": ["hooks/pane-status.ts", "hooks/pane-svg.ts", "hooks/pane-lang.ts", "hooks/pane.ts", "hooks/pane-survey.ts", "tests/pane-todo-press.test.js"],  "ready": "[data-block=\"pane-todo\"] svg", "states": { "empty": "build/pane-todo/empty.html" }, "act": [{ "click": "[data-block=\"pane-todo-press\"] button[data-action=\"open-todo\"]" }, { "expect": "[data-block=\"pane-todo-press\"][data-state=\"open\"]", "within": 2000 }, { "shot": "open" }, { "key": "Escape" }, { "expect": "[data-block=\"pane-todo-press\"][data-state=\"list\"]", "within": 2000 }, { "wait": 200 }] },
    { "name": "pane-todo-412", "url": "build/pane-todo/index.html", "src": ["hooks/pane-status.ts", "hooks/pane-svg.ts", "hooks/pane-lang.ts", "hooks/pane.ts", "hooks/pane-survey.ts", "tests/pane-todo-press.test.js"],  "viewport": "412,900", "ready": "[data-block=\"pane-todo\"] svg" },
```

6. Write the drawing. In `hooks/pane-svg.ts` `paneParts`, in the `else if (name === 'survey' && client)` branch, replace the `for (const r of rest) { ... }` loop (lines 1241-1246) with:

```ts
      // pane-33: the reads' 讀不到 · 不確定 · 略過 row (hooks/pane-status.ts surveyBlock pushes it right after the
      // reads' fold head, with no press) is drawn as that head's count, past its dotted leader, not as a row under it.
      const readsHead = (r: Row, next: Row | undefined): boolean => {
        if (r.segs[1]?.fold !== 'survey' || !next || next.segs.some((g) => g.press)) return false
        const hd = headOf(r, false, lang)
        if (!hd) return false
        hd.count = next.segs.slice(1).map((g) => g.text).join('').trim()
        const hit: Hit = { x: 0, y: 0, w: paneW(cols), h: HEAD_H, act: { press: 'fold', fold: 'survey' }, name: altOf([r.segs]) }
        draw(headSvg(hd, cols, stateOf(more.mark, 'fold-survey', 0)), [r, next], { id: 'fold-survey', cells: HEAD_ROWS, hits: [hit] })
        return true
      }
      for (let i = 0; i < rest.length; i++) {
        const r = rest[i]
        if (r.segs[1]?.press === 'fold' && r.segs[1]?.fold) {
          flush()
          if (readsHead(r, rest[i + 1])) i++
          else if (!head(r, false)) keep([r])
        } else run.push(r)
      }
```

7. Write the survey read (pane-34). In `hooks/pane.ts`, the value import from hooks/pane-status.ts (line 3) becomes:

```ts
import { statusRows, ledgerDoneIds, planTasks, awaySince, picksFrom, since as stageSince } from './pane-status.ts'
```

8. In `hooks/pane.ts`, replace the comment above `surveyOf` and the whole `async function surveyOf` (lines 830-854) with:

```ts
// pane-34: a survey report that has closed its round carries a ```json gate block (lib/gatereport.js GATE_BLOCK,
// hooks/pane-survey.ts:90); one holding only its `workflow: <path>` line (agents/fankeel-brain.md:144) is survey running.
const GATED = /^`{3}json gate\r?$/m

// design-2 §2: the newest survey-<n>.md of the task directory, parsed again only when its stamp moved (the redraw
// budget is 5 ms). null while survey runs, so the last round's list is never drawn as this one's: the stage is survey
// with no gate out, and the newest report has no gate block or was written before this visit to survey began. A
// pending file alone does not say a gate is out — hooks/gate.js writes survey-pending.json only when gate.station is
// seconds (pane-34), so a terminal gate is told by the report's own gate block. Also null where no report is there.
export async function surveyOf($: EngineInterface, dir: string | null, entry: Entry, pending: Pending | null, cache: Cache, logged: Logged): Promise<Survey | null> {
  if (!dir) return null
  try {
    if (!(await $.fs.exists(dir))) return null
    const files = await $.fs.list(dir)
    const name = surveyName(files.map((f) => f.name))
    const f = name ? files.find((x) => x.name === name) : undefined
    if (!name || !f) return null
    const path = `${dir}/${name}`
    const stamp = `${f.mtimeMs}:${f.size}`
    let hit = cache.get(path)
    if (!hit || hit.stamp !== stamp) {
      const text = String(await $.fs.read(path))
      hit = { stamp, value: { survey: parseSurvey(text), gated: GATED.test(text) } }
      cache.set(path, hit)
    }
    logged.survey = ''
    const got = hit.value as { survey: Survey; gated: boolean }
    if (entry.stage === 'survey' && !pending) {
      // A rerun's new report is not written yet: the newest is the last round's, older than this visit.
      const began = stageSince(entry, 'survey')
      if (!got.gated || (began !== null && f.mtimeMs < began)) return null
    }
    return surveyNext(got.survey, Array.isArray(entry.route) ? entry.route.map(String) : [])
  } catch (err) {
    logOnce($, logged, 'survey', `fankeel pane: survey report unreadable, ${String(err)}`)
    return null
  }
}
```

9. Run them and watch them pass, then write the page and check it renders:

```
node --test tests/pane-todo-press.test.js
node --test tests/pane-todo.test.js
node --test tests/pane-todo-svg.test.js tests/pane-survey.test.js
```

Expected: every test passes; the third line's files are not this group's and are run only to show the TODO drawings and `parseSurvey` are unchanged. The first run leaves `.fankeel/build/pane-todo/index.html` and `.fankeel/build/pane-todo/empty.html` on disk, uncommitted, for verify's `render.js --config` shots; this task does not shoot them — verify shoots them and gets the render reviewer's ship.

10. Commit: `feat(pane): pane-todo page shoots its other states and a press-then-Esc step; TODO tab draws a terminal survey gate (pane-33, pane-34)`.

## Task 3: press the remote chip on Desktop, idle and mid-turn

TODO: docs/90-agent/todo/pane-30.md 完成條件 — 「在 Desktop 上分別於 session 閒置與跑 turn 時按 chip，各記一次結果與 debug log」. Runs after Tasks 1 and 2 are committed and the plugin is updated into Desktop.

**Files:**
- Read: `hooks/pane.ts` — `pressRemote`, the `fankeel pane: Remote Control not opened` debug log line
- Read: `docs/90-agent/todo/pane-30.md` — the 完成條件 the two presses answer

**Interfaces:**
- Consumes: Task 1's refused chip (`askSvg` `remote: 'refused'`)
- Produces: two recorded results, written into pane-30's record through `record.js write` at land

**Flows:** none.

**Dispatch:** user — the presses are on Claude Desktop's Pane with the user's hands; no subagent can press a Desktop chip or run a turn alongside it.

1. With the session idle, press the 遠端 chip on the Pane's overview. Say what happened (Remote Control opened, its link shown, or a reason on the chip) and paste the debug log lines starting `fankeel pane:` from that minute.
2. Start a turn that runs for at least ten seconds (for example ask for a long read), and while it runs press the chip. Say whether the chip showed 「session 在跑，等它停下或打 /remote-control」 for about four seconds, and paste the debug log line `fankeel pane: Remote Control not opened, …` if one appeared.
3. The session holding build writes both results into pane-30's record at land, with the date.

## Coverage

| promise | task |
|---|---|
| pane-34 「Pane TODO survey 開著卻空白」: hooks/pane.ts `surveyOf` draws the newest survey report that carries a `json gate` block when no survey-pending.json exists; hooks/gate.js is unchanged, because a pending file written with `gate.station` off would show the station a gate nothing polls. | Task 2 (pane-34.md:9-10 binds; a gated report older than this visit to survey is dropped as the last round) |
| pane-33 「Pane TODO 其餘畫面沒畫」: .fankeel/render.json declares the pane-todo states, so the render reviewer shoots them. | Task 2 (page frames, render.json `states`/`act`/412 twin, the reads fold head); verify (`render.js --config` shoots pane-todo's four frames and the press-then-Esc step, and the render reviewer returns ship) |
| pane-30 「Pane 遠端 chip 沒反應」: a refused press draws 「session 在跑，等它停下或打 /remote-control」 on the chip for a few seconds (hooks/pane.ts:1044, hooks/pane-svg.ts). | Task 1; Task 3 (Desktop presses) |
| Upstream binds: each plan task's brief names its TODO file and every judgement line this spec cites for it | Task 1, Task 2, Task 3 (each opens with its `TODO:` line; pane-30 also cites survey-answer.md:86) |
