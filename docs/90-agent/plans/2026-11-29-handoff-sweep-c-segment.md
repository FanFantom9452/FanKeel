---
status: design-intent
last_verified: 2026-11-29
task: task-20261129T142248
---

# 盤點後交棒 C 組：survey `doc differs:` 與 design 分段注入 Implementation Plan

**Goal:** survey 的讀文件規則改成一個可檢查的模板格子，design 站每輪只注入 design.md 目前所在段落的規則。
**Architecture:** survey 換一句規則、模板多一行，`skills/registry.json` 重新產生，`tests/render.test.js` 找規則的開頭與 `enforcement.md` 的 survey.3 列跟著改。design 在 `lib/stages.js` 新增 `designSegment(text, reviewExists)`，用 `lib/situation.js` 已有的解析判斷段落，`rulesFor` 在 `subs.designSegment` 是四段之一時只留那段的規則；`lib/render.js` 的 `subsFor` 在 design 站有 root 時讀 design.md 與旁邊的 mockup-review.md，把段落放進 subs，所以真的每輪注入只給一段。沒有 root（registry、inject-caps）時不傳段落，行為與 registry 的 design 數字都不動。
**Tech Stack:** Node >=22.13（package.json `engines`），`node:test` 與 `node:assert/strict`，沒有任何 dependency。
**Spec:** [2026-11-29-handoff-sweep-design.md](2026-11-29-handoff-sweep-design.md)
**Planned at:** 8c5cc0390

## Global Constraints

- 不加 dependency、不在 `hooks/` 加新檔（CONTRIBUTING.md:41）。
- `lib/stages.js`、`lib/render.js` 縮排四格；新測試檔照 tests/stages-branch.test.js 用四格，`'use strict';` 開頭；`tests/render.test.js` 用兩格，照原檔。
- 每輪注入分三段上限：`HEADER_CAP` 360、`ALWAYS_CAP` 880、`STAGE_CAP` 1750，`BLOCK_CAP` 2990（tests/inject-caps.test.js:29-35）。超過就砍規則，不准調高上限（tests/inject-caps.test.js:56-58）。
- `skills/registry.json` 是產生出來的：`node scripts/stage-registry.js` 重寫，tests/stage-registry.test.js:21-26 逐字比對。
- survey 規則數維持 7（tests/stages-branch.test.js:44）。
- design 的 `rules[0]` 逐字是 ``'`## Situation` confirmed, then the approach; wait for a yes.'``（tests/stages.test.js:415），`byName('design').rules` 這個陣列本身不改。
- 每條 design 規則開頭仍要被 tests/stages.test.js:80-90、:682-704、:765-793 與 tests/design-user-map.test.js:29 讀到：分段只在 `rulesFor` 拿到 `subs.designSegment` 時生效。
- `enforcement.md` 每列第二格逐字是規則前五個字、去掉 `` ` * | ``（tests/enforcement.test.js:20、:48）；第三格是 `none — prose only` 或存在的路徑（:61）。
- commit：`type: what changed` 60 字內；每項一條 `- <what changed> — <module>`；一段（lib/stages.js:218 `COMMIT`）。
- 實作者只跑自己的測試指令，不跑全套。
- `docs/90-agent/todo/inject-11.md`（survey 沒有模板格子）是 R5 的 TODO，照 index 規則留到 land 再關，兩個 task 都不動它。

## Risks

- survey 的 own 部分 1664 位元組，新模板行加約 60、規則少 6，估 1718，離 `STAGE_CAP` 1750 只剩 32 — Task 1 — 先跑 tests/inject-caps.test.js 看 diagnostic 的 survey own 數字，超過就縮新模板行的括號內字（不能動上限）。
- `mockup: none` 的任務永遠不會有 mockup-review.md，會一直停在畫圖段 — Task 2 — 畫圖段因此帶齊收尾要的規則（proves done、map、plan 路線、Output），只比審查段多 mockup 那條，不會漏掉收尾規則。
- `blockSizes(profile, root)`（lib/render.js:927）用 root 量各站，scripts/input-check.js:189 與 scripts/task.js:1746 印出的 design 數字會變成情境段（沒有 design.md）的大小，比今天小 — Task 3 — 只是報表數字變小，不碰上限；report 裡照實寫。
- `skills/fankeel-survey/SKILL.md` 現在 27079 位元組，`tests/skill-size.test.js:21` 的 cap 是 27100；Task 2 加的模板行 58 位元組，變 27137，超過 37 — Task 2 — cap 檔是 B 組的，C 不改它也不砍別的句子；cap 由 plan 站記在 `.fankeel/build/task-20261129T142248/plan-fixes.md`，build 收尾、verify 前調到 27200。Task 2 第 7 步的 skill-size 在那之前會紅：只有 fankeel-survey 一列紅就算預期，照實回報，不改 cap。
- 有 root 的 design 站測試（tests/brief.test.js:949、tests/gate.test.js 的 design seed）現在拿到情境段 — Task 3 — DESIGN_TO_BUILD 與 skill 指標每段都帶，:949 照過；Task 3 第 4 步跑 tests/brief.test.js、tests/render.test.js、tests/gate.test.js 確認。

## Task 1: survey 的 `doc differs:` 規則與模板行

**Covers:** R5
**Components:** none
**Files:**
- Modify: `lib/stages.js` — survey 第 4 條規則（:228）換字；survey 模板在 `planned, not built:` 後加一行（:240）
- Modify: `skills/registry.json` — `node scripts/stage-registry.js` 重新產生，survey 的 `prompt_bytes`／`prompt_parts` 跟著變
- Modify: `docs/90-agent/reference/enforcement.md` — survey.3 列（:33）換開頭與說明
- Test: `tests/stages-branch.test.js`
- Test: `tests/render.test.js` — :827、:944、:966 找 survey 規則的開頭換成新字
- Read: `lib/stage-registry.js` — `buildRegistry(root)`，測試拿它和 committed 檔比
- Read: `scripts/stage-registry.js` — 重寫 registry 的指令
- Read: `tests/inject-caps.test.js` — 上限與 diagnostic
- Read: `tests/enforcement.test.js` — 列的格式（:20、:48、:61）
- Read: `lib/render.js` — `STAGE_CAP`

**Interfaces:**
- Consumes: none
- Produces: survey 規則字串 ``'Read the docs for this area; fill `doc differs:`.'``；survey 模板行 `doc differs: <doc path:line vs code path:line, or "none">`，緊接在 `planned, not built: <pages or "none">` 之後

**Dispatch:** implementer, sonnet — 計畫附了全部的碼，抄寫加跑測試。

1. Write the failing test. In `tests/stages-branch.test.js`, replace the last test (lines 42-51, `survey paid for the line inside its own rules: …`) with these two:

```js
// R5 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §1): the survey
// rule names a template slot, and the slot sits right under `planned, not built:`.
test('survey reads the area\'s docs into a `doc differs:` slot under planned, not built', () => {
    const rules = byName('survey').rules;
    assert.equal(rules.length, 7);
    assert.ok(rules.includes('Read the docs for this area; fill `doc differs:`.'));
    assert.ok(!rules.some((r) => r.startsWith('Read whatever documents')), 'the old wording is still there beside the new one');
    assert.ok(rules.some((r) => r.startsWith('Scope from the tree before the first term. Capped scan: `--all`; truncated: `--root`;')));
    const lines = templateFor('survey').split('\n');
    const at = lines.indexOf('doc differs: <doc path:line vs code path:line, or "none">');
    assert.ok(at !== -1, 'the survey template has no doc differs: line');
    assert.equal(lines[at - 1], 'planned, not built: <pages or "none">');
});

test('survey\'s committed prompt bytes are the regenerated ones, and its own part fits STAGE_CAP', () => {
    const { buildRegistry } = require('../lib/stage-registry.js');
    const { STAGE_CAP } = require('../lib/render.js');
    const now = buildRegistry(ROOT).stages.find((s) => s.name === 'survey');
    const was = JSON.parse(fs.readFileSync(path.join(ROOT, 'skills', 'registry.json'), 'utf8')).stages.find((s) => s.name === 'survey');
    assert.equal(now.prompt_bytes, was.prompt_bytes, 'survey bytes moved; run node scripts/stage-registry.js');
    assert.deepEqual(now.prompt_parts, was.prompt_parts);
    assert.ok(now.prompt_parts.own <= STAGE_CAP, 'survey own part is ' + now.prompt_parts.own + ' of ' + STAGE_CAP);
});
```

2. Run it and watch the first test fail on the `includes` line:

```
node --test tests/stages-branch.test.js
```

3. Write the implementation. In `lib/stages.js`, in the `survey` entry of `STAGES`, replace the rule at line 228:

```js
            'Read the docs for this area; fill `doc differs:`.',
```

   In `lib/stages.js`, in the same entry's `template`, directly after `'planned, not built: <pages or "none">',` (line 240), add:

```js
            'doc differs: <doc path:line vs code path:line, or "none">',
```

4. In `tests/render.test.js`, the three lookups at lines 827, 944 and 966 each read `byName('survey').rules.find((r) => r.startsWith('Read whatever documents'))`; after step 3 they find `undefined` and :972's `a.includes(readRule)` fails. Replace each of the three lines with:

```js
  const readRule = byName('survey').rules.find((r) => r.startsWith('Read the docs for this area'));
```

5. In `docs/90-agent/reference/enforcement.md`, replace line 33 (the `survey.3` row) with this row — the second cell is the new rule's first five words as tests/enforcement.test.js:20 cuts them:

```
| survey.3 | Read the docs for this | none — prose only | none | The `doc differs:` line sits in the survey template, right under `planned, not built:` (`templateFor('survey')` in lib/stages.js); nothing checks it was filled or that the paths in it exist. |
```

6. Regenerate the registry, then run the stage tests:

```
node scripts/stage-registry.js
node --test tests/stages.test.js tests/stages-branch.test.js tests/inject-caps.test.js tests/stage-registry.test.js tests/render.test.js tests/enforcement.test.js
```

   All pass. Read the `survey` diagnostic line of tests/inject-caps.test.js: `own` must be at most 1750; put the number in your report.

7. Commit `lib/stages.js`, `skills/registry.json`, `tests/stages-branch.test.js`, `tests/render.test.js`, `docs/90-agent/reference/enforcement.md`:

```
feat: survey fills a doc differs: slot

- survey rule names the doc differs: template slot — lib/stages.js
- registry regenerated for survey's new bytes — skills/registry.json
- test pins the rule and the slot under planned, not built — tests/stages-branch.test.js
- survey rule lookups use the new opening — tests/render.test.js
- survey.3 row opens with the new rule — docs/90-agent/reference/enforcement.md
```

## Task 2: design 分段——`designSegment` 與 `rulesFor` 只留該段規則

**Covers:** R4
**Components:** none
**Files:**
- Modify: `lib/stages.js` — 在 `rulesFor`（:631）前加 `DESIGN_SEGMENTS`、`DESIGN_SEGMENT_RULES`、`designSegment`；`rulesFor` 讀 `subs.designSegment`；`module.exports`（:968）加三個名字
- Modify: `skills/fankeel-survey/SKILL.md` — `## Output` 模板（:471）在 `planned, not built:` 後加 Task 1 的 `doc differs:` 行；放這裡因為 Task 1 已有 3 個 Modify（FILE_CAP）
- Modify: `skills/registry.json` — 改了 SKILL.md 後 `node scripts/stage-registry.js` 重跑；有變才進 commit
- Test: `tests/inject-segment.test.js`
- Test: `tests/stage-registry.test.js`
- Test: `tests/skill-size.test.js` — `'fankeel-survey': 27100`（:21）
- Read: `lib/situation.js` — `situationProblem(text)`（:38）與 `entryLines(text)`（:73）判斷 `confirmed:`、`mockup:`、`direction:`
- Read: `lib/render.js` — `render`、`blockParts`、`STAGE_CAP`，測試量 own 部分
- Read: `lib/profile.js` — `mockupClause(values)`，量測時代入的 subs
- Read: `tests/inject-caps.test.js` — 照它的 `PROFILES` 與樣本 entry 量最壞情形

**Interfaces:**
- Consumes: Task 1 的 survey 模板行 `doc differs: <doc path:line vs code path:line, or "none">`；`lib/situation.js` 的 `situationProblem(designText) → string | null`、`entryLines(designText) → { mockup: { kind: 'none'|'one'|'sketches', … } | null, direction: string | null }`
- Produces: `designSegment(designText: string|null, reviewExists: boolean) → 'situation'|'direction'|'drawing'|'review'`；`DESIGN_SEGMENTS: string[]`；`DESIGN_SEGMENT_RULES: { [segment]: { rules: string[] /* rule-opening prefixes */, mockup: boolean } }`；`rulesFor(stage, subs, values)` 在 `stage` 為 design 且 `subs.designSegment` 是四段之一時只回該段規則，其餘一律照舊

**Dispatch:** implementer, sonnet — 計畫附了全部的碼，抄寫加跑測試。

1. Write the failing test. Create `tests/inject-segment.test.js`:

```js
'use strict';

// R4 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §1): design
// injects only the rules of the segment design.md has reached. The segment is
// read off the markers lib/situation.js already parses: no `confirmed:` →
// situation; `confirmed:` and neither `direction:` nor `mockup: none|one` →
// direction; a direction and no mockup-review.md → drawing; after that →
// review. Each segment's own part is measured the way tests/inject-caps.test.js
// measures the whole stage, and the bytes each one saves against today are
// pinned below.

const test = require('node:test');
const assert = require('node:assert/strict');

const { rulesFor, byName, designSegment, DESIGN_SEGMENTS, DESIGN_SEGMENT_RULES, FULL_ROUTE } = require('../lib/stages.js');
const { render, blockParts, STAGE_CAP } = require('../lib/render.js');
const profileLib = require('../lib/profile.js');

const NOW = Date.parse('2026-08-21T12:00:00.000Z');
const PROFILES = [true, false, 'cited'].flatMap((archive) => [false, 'opus'].map((mockup) => ({
    values: { 'land.integration': 'merge', 'land.push': false, 'land.archivePlan': archive, guard: 'ask', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'design.mockup': mockup },
    sources: {}, unreadable: [],
})));
const MINE = {
    sessionId: 'aaaaaaaa-0000-4000-8000-000000000001',
    data: { task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage: 'design', class: 'architectural', route: FULL_ROUTE.slice(), active: true, started: new Date(NOW - 2 * 3600e3).toISOString(), updated: new Date(NOW - 60e3).toISOString() },
};

const SITUATION = ['# design', '', '## Situation', '', 'who: the PM', 'Q1 what is late'].join('\n');
const CONFIRMED = SITUATION + '\nconfirmed: yes, that is it';
const SKETCHES = CONFIRMED + '\nmockup: sketches 4 layout · phone no — 使用者：「先看四個方向」';
const DIRECTION = SKETCHES + '\ndirection: A list — 使用者：「A」（sketch-A.html）';
const ONE = CONFIRMED + '\nmockup: one · phone no — 使用者：「直接畫一張」';
const NONE = CONFIRMED + '\nmockup: none — 使用者：「這次不畫」';

test('designSegment reads the segment off design.md\'s markers, in order', () => {
    assert.deepEqual(DESIGN_SEGMENTS, ['situation', 'direction', 'drawing', 'review']);
    assert.equal(designSegment(null, false), 'situation', 'no design.md yet');
    assert.equal(designSegment('# design\n', false), 'situation', 'no ## Situation');
    assert.equal(designSegment(SITUATION, false), 'situation', 'no confirmed:');
    assert.equal(designSegment(CONFIRMED, false), 'direction');
    assert.equal(designSegment(SKETCHES, false), 'direction', 'sketches drawn, no direction: picked yet');
    assert.equal(designSegment(DIRECTION, false), 'drawing');
    assert.equal(designSegment(ONE, false), 'drawing');
    assert.equal(designSegment(NONE, false), 'drawing');
    assert.equal(designSegment(DIRECTION, true), 'review');
    assert.equal(designSegment(NONE, true), 'review');
    assert.equal(designSegment(SITUATION, true), 'situation', 'a review file does not skip an unconfirmed situation');
});

const ON = { 'design.mockup': 'opus' };
const at = (segment) => rulesFor('design', { designSegment: segment }, ON);
const has = (rules, opening) => rules.some((r) => r.startsWith(opening));

test('each segment carries its own rules and not the others\'', () => {
    assert.ok(has(at('situation'), '`## Situation` confirmed'));
    assert.ok(!has(at('situation'), 'Output:'));
    assert.ok(!has(at('situation'), 'Mockup first'));
    assert.ok(has(at('direction'), 'Mockup first'));
    assert.ok(!has(at('direction'), '`## Situation` confirmed'));
    assert.ok(!has(at('direction'), 'Name what would prove it done'));
    assert.ok(has(at('drawing'), 'Mockup first'));
    assert.ok(has(at('drawing'), 'Output:'));
    assert.ok(has(at('review'), 'Output:'));
    assert.ok(has(at('review'), 'Check the approach against'));
    assert.ok(!has(at('review'), 'Mockup first'));
    for (const segment of DESIGN_SEGMENTS) assert.ok(has(at(segment), 'Read the fankeel-design skill on entry:'), segment + ' lost the skill pointer');
});

test('every design rule belongs to at least one segment', () => {
    for (const rule of byName('design').rules) {
        assert.ok(DESIGN_SEGMENTS.some((s) => DESIGN_SEGMENT_RULES[s].rules.some((p) => rule.startsWith(p))), 'no segment carries: ' + rule);
    }
    assert.ok(DESIGN_SEGMENTS.some((s) => DESIGN_SEGMENT_RULES[s].mockup), 'no segment carries the mockup rule');
});

test('no segment, an unknown one, or another stage: the rules as they were', () => {
    const full = rulesFor('design', {}, ON);
    for (const rule of byName('design').rules) assert.ok(full.includes(rule), rule);
    assert.deepEqual(rulesFor('design', { designSegment: 'nonsense' }, ON), full);
    assert.deepEqual(rulesFor('design', { designSegment: 'constructor' }, ON), full);
    assert.deepEqual(rulesFor('plan', { designSegment: 'situation' }, ON), rulesFor('plan', {}, ON));
});

test('the build handoff rule rides every segment, so a controlled build still gets its file', () => {
    const subs = (segment) => ({ next: 'build', designHandoff: '.fankeel/build/task-x/design.md', designSegment: segment });
    for (const segment of DESIGN_SEGMENTS) {
        assert.ok(rulesFor('design', subs(segment), { 'stage.agents': ['build'] }).some((r) => r.startsWith('Before the gate, Write the approved output shape')), segment);
    }
});

// Today's design own part, worst over PROFILES, minus the rule lines a segment
// drops — each one `  - <rule>\n` in the block, which the loop checks is there.
const FEWER = { situation: 659, direction: 562, drawing: 65, review: 227 };

test('every segment\'s own part fits STAGE_CAP and is smaller than today\'s, by the pinned bytes', (t) => {
    let today = 0;
    const worst = {};
    for (const profile of PROFILES) {
        const out = render({ mine: MINE, others: [], now: NOW, profile });
        const own = blockParts(out).own;
        today = Math.max(today, own);
        const lines = out.split('\n');
        const subs = { next: 'plan', designMockupClause: profileLib.mockupClause(profile.values) };
        const full = rulesFor('design', subs, profile.values);
        for (const segment of DESIGN_SEGMENTS) {
            const kept = rulesFor('design', Object.assign({ designSegment: segment }, subs), profile.values);
            const dropped = full.filter((r) => !kept.includes(r));
            for (const r of dropped) assert.ok(lines.includes('  - ' + r), 'not a line of the block: ' + r);
            const size = own - dropped.reduce((n, r) => n + Buffer.byteLength('  - ' + r + '\n', 'utf8'), 0);
            worst[segment] = Math.max(worst[segment] || 0, size);
        }
    }
    for (const segment of DESIGN_SEGMENTS) {
        t.diagnostic('design ' + segment.padEnd(9) + 'own ' + worst[segment] + '/' + STAGE_CAP + ', ' + (today - worst[segment]) + ' fewer than today\'s ' + today);
        assert.ok(worst[segment] <= STAGE_CAP, 'design ' + segment + ' own part is ' + worst[segment] + ' of ' + STAGE_CAP);
        assert.ok(worst[segment] < today, 'design ' + segment + ' is no smaller than the whole stage');
        assert.equal(today - worst[segment], FEWER[segment], 'design ' + segment + ' saves ' + (today - worst[segment]) + ' bytes; update FEWER only alongside the rule change that moved it');
    }
});

```

2. Run it and watch it fail on the missing export:

```
node --test tests/inject-segment.test.js
```

3. Write the implementation. In `lib/stages.js`, directly above `function rulesFor(stage, subs, values) {` (line 631), add:

```js
// R4 (docs/90-agent/plans/2026-11-29-handoff-sweep-design.md §1): design
// injects only the rules of the segment design.md has reached. The segment
// comes off the markers lib/situation.js already parses for hooks/guard.js —
// no `confirmed:` in the last `## Situation` → situation; `confirmed:` and
// neither `direction:` nor `mockup: none|one` → direction; a direction and no
// mockup-review.md beside design.md → drawing; then review. A segment names
// its rules by their openings, so `byName('design').rules` stays the one
// list, and with no `subs.designSegment` rulesFor gives every rule as before.
// `mockup: none` never gets a review file, so drawing carries everything the
// gate needs too; it differs from review only by the mockup rule.
// DESIGN_TO_BUILD rides every segment: it is said only when build is
// controlled, and the build brain reads the file it names.
const DESIGN_SEGMENTS = ['situation', 'direction', 'drawing', 'review'];
const DESIGN_APPROACH = ['Name what would prove it done', 'Check the approach against', 'Two or more rows', 'Read the fankeel-design skill', 'Output:'];
const DESIGN_SEGMENT_RULES = {
    situation: { rules: ['`## Situation` confirmed', 'Read the fankeel-design skill'], mockup: false },
    direction: { rules: ['Read the fankeel-design skill'], mockup: true },
    drawing: { rules: DESIGN_APPROACH, mockup: true },
    review: { rules: DESIGN_APPROACH, mockup: false },
};
function designSegment(designText, reviewExists) {
    const situation = require('./situation.js');
    if (situation.situationProblem(designText)) return 'situation';
    const { mockup, direction } = situation.entryLines(designText);
    if (!direction && !(mockup && (mockup.kind === 'none' || mockup.kind === 'one'))) return 'direction';
    return reviewExists ? 'review' : 'drawing';
}
function segmentOf(found, subs) {
    if (!found || found.name !== 'design' || !subs) return null;
    const name = subs.designSegment;
    return typeof name === 'string' && DESIGN_SEGMENTS.includes(name) ? DESIGN_SEGMENT_RULES[name] : null;
}
```

4. In `lib/stages.js`, in `rulesFor`, replace the line

```js
    const all = ALWAYS.concat(on(ALWAYS_WHEN), found ? found.rules.concat(on(found.when), toBuild) : []);
```

   with, in `lib/stages.js`:

```js
    const seg = segmentOf(found, subs);
    const own = found ? (seg ? found.rules.filter((r) => seg.rules.some((p) => r.startsWith(p))) : found.rules) : [];
    const when = found && (!seg || seg.mockup) ? on(found.when) : [];
    const all = ALWAYS.concat(on(ALWAYS_WHEN), found ? own.concat(when, toBuild) : []);
```

5. In `lib/stages.js`, in `module.exports` (line 968), add `designSegment, DESIGN_SEGMENTS, DESIGN_SEGMENT_RULES,` after `rulesFor,`:

```js
module.exports = { gateReportRule, GATE_SHORT_RULE, preanswerRule, handoverNextLabel, handoverLabels, handoverDeletes, awayRule,PREANSWER_RECOMMENDED,LIST_RULE, ALWAYS, ALWAYS_WHEN, PLUGIN_PATH, holds, INIT, INIT_TEMPLATE, initRules, STAGES, NAMES, TOKENS, SCRIPT_TOKENS, RENDER_TOKENS, FULL_ROUTE, CLASSES, ASK, byName, nextStage, normaliseRoute, positionIn, routeForClass, classForRoute, rulesFor, designSegment, DESIGN_SEGMENTS, DESIGN_SEGMENT_RULES, templateFor, controlFor, controlling, linked, agentsFor };
```

6. Run it and watch it pass, with the suites that pin today's design rules:

```
node --test tests/inject-segment.test.js tests/stages.test.js tests/stages-branch.test.js tests/inject-caps.test.js tests/stage-registry.test.js tests/situation.test.js tests/design-user-map.test.js
```

   The four `design <segment>` diagnostics print own bytes and how many fewer than today; put them in your report. `skills/registry.json` does not change: the registry renders with no root, so no segment is passed.

7. `skills/fankeel-survey/SKILL.md` carries its own copy of the survey Output template; bring it in line with Task 1's `templateFor('survey')`. In `skills/fankeel-survey/SKILL.md`, in `## Output`, the fence lines 471-472 read today:

```
planned, not built: <pages or "none">
not found: <unmatched terms>
```

   Replace them with:

```
planned, not built: <pages or "none">
doc differs: <doc path:line vs code path:line, or "none">
not found: <unmatched terms>
```

   Then regenerate the registry and run the skill tests:

```
node scripts/stage-registry.js
node --test tests/stage-registry.test.js tests/skill-size.test.js
```

   `stage-registry` passes. `skill-size` fails with `fankeel-survey is 27137 bytes, cap 27100` until B raises that cap (Risks); do not raise it here and do not cut another sentence — report the line. Run `git status --short skills/registry.json`: the registry reads only the `**Done when**` sentence from SKILL.md, so it should not change; if it does, it goes in the commit.

8. Commit `lib/stages.js`, `tests/inject-segment.test.js`, `skills/fankeel-survey/SKILL.md`, and `skills/registry.json` if step 7 changed it:

```
feat: design rules split into four segments

- designSegment reads design.md's markers; rulesFor keeps one segment — lib/stages.js
- test pins each segment's rules and the bytes it saves — tests/inject-segment.test.js
- survey Output template gains the doc differs: line — skills/fankeel-survey/SKILL.md
```

## Task 3: 每輪注入傳段落——`subsFor` 讀 design.md

**Covers:** R4
**Components:** none
**Files:**
- Modify: `lib/render.js` — :19 的 require 加 `designSegment`；`subsFor`（:185-197）在 design 站有 root 時讀 design.md 傳 `subs.designSegment`
- Test: `tests/inject-segment.test.js` — 檔尾加一案，走 render 而不只 rulesFor
- Read: `lib/handoff.js` — `handoffPath(root, data, stage)`，測試用它找 design.md 的位置
- Read: `tests/brief.test.js` — :949 有 root 的 design 站 render 範例

**Interfaces:**
- Consumes: Task 2 的 `designSegment(designText, reviewExists)` 與 `rulesFor` 吃 `subs.designSegment`；`lib/handoff.js` 的 `handoffPath(root, data, 'design') → string`
- Produces: `subsFor(data, profile, root)` 在 design 站且有 root 時多給 `subs.designSegment`；沒有 root 時 subs 不變

**Dispatch:** implementer, sonnet — 計畫附了全部的碼，抄寫加跑測試。

1. Write the failing test. In `tests/inject-segment.test.js`, add after the `'use strict';` requires block (below `const profileLib = require('../lib/profile.js');`):

```js
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { handoffPath } = require('../lib/handoff.js');
```

   and at the end of `tests/inject-segment.test.js`:

```js
// The per-turn injection: render with a root reads the task's design.md and
// the mockup-review.md beside it, and the block carries that segment's rules.
test('render with a root injects the segment design.md has reached', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fankeel-segment-'));
    try {
        const data = Object.assign({}, MINE.data, { moves: [['survey', 1], ['design', 2]] });
        const file = handoffPath(root, data, 'design');
        fs.mkdirSync(path.dirname(file), { recursive: true });
        const block = () => render({ mine: { sessionId: MINE.sessionId, data }, others: [], now: NOW, root, profile: PROFILES[1] });
        const line = (out, opening) => out.split('\n').some((l) => l.startsWith('  - ' + opening));

        let out = block();
        assert.ok(line(out, '`## Situation` confirmed'), 'no design.md: the situation rule');
        assert.ok(!line(out, 'Output: the approach'), 'no design.md: no Output rule yet');

        fs.writeFileSync(file, SITUATION);
        out = block();
        assert.ok(line(out, '`## Situation` confirmed'));
        assert.ok(!line(out, 'Mockup first'));

        fs.writeFileSync(file, CONFIRMED);
        out = block();
        assert.ok(line(out, 'Mockup first'), 'confirmed: the direction segment');
        assert.ok(!line(out, '`## Situation` confirmed'));
        assert.ok(!line(out, 'Output: the approach'));

        fs.writeFileSync(file, NONE);
        out = block();
        assert.ok(line(out, 'Output: the approach'), 'mockup: none: the drawing segment carries the gate rules');
        assert.ok(line(out, 'Mockup first'));

        fs.writeFileSync(path.join(path.dirname(file), 'mockup-review.md'), 'ship\n');
        out = block();
        assert.ok(line(out, 'Output: the approach'), 'review file: the review segment');
        assert.ok(line(out, 'Check the approach against'));
        assert.ok(!line(out, 'Mockup first'));
        assert.ok(blockParts(out).own <= STAGE_CAP);
    } finally {
        fs.rmSync(root, { recursive: true, force: true });
    }
});
```

   Run it and watch the last test fail on `no design.md: no Output rule yet` (render passes no segment yet, so every rule rides):

```
node --test tests/inject-segment.test.js
```

2. Write the implementation. In `lib/render.js`, replace the require at line 19 with:

```js
const { rulesFor, designSegment, templateFor, initRules, INIT_TEMPLATE, normaliseRoute, positionIn, nextStage, FULL_ROUTE, CLASSES, controlFor, controlling, linked, agentsFor, PLUGIN_PATH, handoverLabels, handoverNextLabel } = require('./stages.js');
```

   In `lib/render.js`, in `subsFor`, replace line 194 (`    if (file) subs.designHandoff = posix(path.relative(baseFor(root, data), file));`) with:

```js
    // R4: the segment design.md has reached, read off the file itself and the
    // mockup-review.md beside it, so each turn carries that segment's rules
    // only. No root (the registry, the cap tests) → no segment → every rule.
    if (file) {
        subs.designHandoff = posix(path.relative(baseFor(root, data), file));
        let text = null;
        try { text = fs.readFileSync(file, 'utf8'); } catch (e) { text = null; }
        subs.designSegment = designSegment(text, fs.existsSync(path.join(path.dirname(file), 'mockup-review.md')));
    }
```

3. Run it and watch it pass, with the cap and registry suites:

```
node --test tests/inject-segment.test.js tests/inject-caps.test.js tests/stage-registry.test.js
```

4. Run the suites that render a design stage with a root (see Risks):

```
node --test tests/render.test.js tests/brief.test.js tests/gate.test.js
```

   All pass. A failure here is a test that rendered design with a root and expected a rule outside the situation segment: report its name and the rule; do not edit that file.

5. Commit `lib/render.js`, `tests/inject-segment.test.js`:

```
feat: each turn injects design.md's segment

- subsFor passes the segment of the task's design.md — lib/render.js
- test drives render with a root through all four segments — tests/inject-segment.test.js
```

## Coverage

| R | promise | task |
|---|---|---|
| R4 | design 站每輪注入只給 design.md 目前所在段落的規則。段落以 design.md 已出現的標記判斷 | Task 2, Task 3 |
| R5 | survey 規則改成 `Read the docs for this area; fill \`doc differs:\`.`，survey 輸出模板在 `planned, not built:` 後加 `doc differs:` | Task 1, Task 2 |
