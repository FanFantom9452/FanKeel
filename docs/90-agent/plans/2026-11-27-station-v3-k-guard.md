---
status: design-intent
---

# Station v3 group K — scenario-required front-end guard Implementation Plan

**Goal:** an Edit or Write of a front-end file inside a task is refused until design.md says why: a new page or block needs a confirmed `## Situation` and a block table, a fix to an existing block needs a `fix: <page>#<block> · Q<n>` line.
**Architecture:** `lib/situation.js` gains pure judges — which paths are front-end (`station-ui/**` plus render.json page `src`, less `untraced`), which `data-block` attributes an edit adds, whether design.md has a block table or a fix line, and the refusal text. `hooks/guard.js` gains `frontendSituationReason`, which reads render.json, the file on disk and this task's design.md and refuses on the judge's answer, in the `Edit`/`Write` path of `main()`. The fankeel-mockup dispatch check stays where it is: it stops a drawing before any code exists, and its tests (`tests/guard-situation.test.js`, `tests/guard-entry-lines.test.js`) belong to no group of this plan.
**Tech Stack:** Node ≥22.13, CommonJS, `node:test`, `path.posix.matchesGlob` (already used at lib/shots.js:185); no dependencies.
**Spec:** [2026-11-27-station-v3-design.md](2026-11-27-station-v3-design.md)
**Planned at:** cb1e47a67

## Global Constraints

- `package.json:8` — `"node": ">=22.13"`; `package.json` declares no dependencies: `node:` built-ins only.
- `package.json:11` — the suite is `node --test --test-timeout=300000 --test-force-exit --require ./tests/subprocess-timeout.js "tests/*.test.js"`. An implementer runs only `node --test tests/guard-frontend.test.js`; the parent runs `suite.js --fast` before committing the group.
- Files are `'use strict';` CommonJS with 4-space indentation, as `lib/situation.js` and `hooks/guard.js` are.
- `hooks/guard.js:4-12` — the hook exits 0 on every path and prints nothing unless it refuses; every new read sits in `try`/`catch`, and a failure lets the edit through (as `mockupSituationReason`, hooks/guard.js:475-496, does).
- `lib/situation.js:9` — the module is pure: the caller reads the files.
- Refusals start `fankeel: ` and are printed by `refuse()` from `lib/hook.js` (hooks/guard.js:23).
- `situationProblem`'s printed text does not change: `tests/guard-situation.test.js:52-53` matches `^fankeel: .*fankeel-mockup` and `before the situation is confirmed`, and `:72` matches ``no `confirmed:` line``.
- Hook tests spawn `hooks/guard.js` with `execFileSync(process.execPath, [HOOK], { input, env: { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp(...) } })` and make temp dirs with `tests/tmp.js`, as `tests/guard-situation.test.js:30-40` does.
- `.fankeel/render.json:66` — `"untraced": ["scripts/**", "lib/**", "hooks/**"]`, the globs of files that never draw a screen (lib/shots.js:16).

## Risks

- Another live task editing `station-ui/**` with no design is refused once this lands — Task 2 — the refusal names the one line that lets a bug fix through (`fix: <page>#<block> · Q<n> — …`), and Task 2 first runs the check against this task's own design-2.md, which must pass.
- `handoffPath(root, mine, 'design')` follows the session's design lap (design.md, design-2.md…) — Task 2 — its test uses lap 1, and the self-check reads design-2.md directly.
- A worktree session's file is relative to its checkout, not the registry root — Task 2 — `relPath` is tried against `registry.launchRoot(payload)` (CLAUDE_PROJECT_DIR) first, then the root.
- `hooks/**` is `untraced`, so the Pane files (§7) are not checked; shell writes (`sed -i`, a redirect) into `station-ui/` are not checked either — §9 names editing — Task 2 — none; recorded here as the limit.
- A `[data-block="…"]` selector in a test or stylesheet would read as a new block — Task 1 — the attribute pattern refuses a `[` before it, and only `.tsx .jsx .ts .js .mjs .html` files are scanned.

## Task 1: front-end judges in lib/situation.js

**Files:**
- Modify: `lib/situation.js` — `situationGap`, `targetsOf`, `frontendFile`, `newBlocks`, `hasBlockTable`, `fixLines`, `frontendProblem`; `situationProblem` built on `situationGap` with the same text
- Read: `.fankeel/render.json` — the `pages[].src` and `untraced` shape the fixture copies
- Read: `lib/shots.js` — `pagesTouched` (:181) matches src globs with `path.posix.matchesGlob`, the matcher reused here
- Test: `tests/guard-frontend.test.js`

**Interfaces:**
- Consumes: none
- Produces: `targetsOf(renderText: string) → { src: [string, string[]][], untraced: string[] } | null`; `frontendFile(rel: string, targets: object|null) → boolean`; `newBlocks(rel: string, before: string, after: string) → string[]`; `hasBlockTable(designText: string) → boolean`; `fixLines(designText: string) → { page: string, block: string, q: string }[]`; `frontendProblem(designText: string, edit: { rel: string, added: string[], design: string }) → string | null`, all exported from `lib/situation.js`

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Write the failing test. Create `tests/guard-frontend.test.js`:

In `tests/guard-frontend.test.js`, the whole file:

```js
'use strict';

// design §9 (task-20261127T011637), the user's 11-27 choice 分大小: an Edit or
// Write of a front-end file inside a task is held to design.md. A new page or
// block needs a confirmed `## Situation` and a block table; a fix to an
// existing block needs a `fix: <page>#<block> · Q<n>` line. lib/situation.js
// judges, hooks/guard.js refuses.
const test = require('node:test');
const assert = require('node:assert/strict');
const situation = require('../lib/situation.js');

const RENDER = {
    pages: [
        { name: 'v3-home', url: 'http://127.0.0.1:28888/v3#/', src: ['station-ui/src/v3/**', 'assets/station-v3/**', 'scripts/station.js'] },
        { name: 'weekly-report', url: 'http://127.0.0.1:28888/station/weekly/2026-10-27.html', src: ['lib/weekly-render.js', 'assets/weekly/report.css'] },
    ],
    untraced: ['scripts/**', 'lib/**', 'hooks/**'],
};
const CONFIRMED = '# design\n\n## Situation\n\nwho: guest\nQ1. 首頁：現在誰在等我？\nconfirmed: 使用者：「對」\n\n## Use\n';
const UNCONFIRMED = CONFIRMED.replace('confirmed: 使用者：「對」\n', '');
const TABLE = '\n## Blocks\n\n| 區塊 | Q | 層 |\n|---|---|---|\n| home-waiting | Q1 | 總覽 |\n';
const FIX = '# design\n\nfix: v3-home#home-waiting · Q1 — the wait reads 0 分 for a gate asked a second ago\n';
const HOME = 'station-ui/src/v3/home/Home.tsx';

test('targetsOf reads each page\'s src and the untraced globs, and null for a render.json that does not parse', () => {
    const t = situation.targetsOf(JSON.stringify(RENDER));
    assert.deepEqual(t.src[0], ['v3-home', ['station-ui/src/v3/**', 'assets/station-v3/**', 'scripts/station.js']]);
    assert.deepEqual(t.untraced, ['scripts/**', 'lib/**', 'hooks/**']);
    assert.equal(situation.targetsOf('{ not json'), null);
    assert.equal(situation.targetsOf('{"pages": 3}'), null);
});

test('frontendFile is station-ui/** or a page src, less what untraced names', () => {
    const t = situation.targetsOf(JSON.stringify(RENDER));
    assert.equal(situation.frontendFile(HOME, t), true);
    assert.equal(situation.frontendFile('station-ui/src/components/Now.tsx', null), true);
    assert.equal(situation.frontendFile('assets/weekly/report.css', t), true);
    assert.equal(situation.frontendFile('assets/station-v3/app.js', t), true);
    assert.equal(situation.frontendFile('scripts/station.js', t), false);
    assert.equal(situation.frontendFile('lib/weekly-render.js', t), false);
    assert.equal(situation.frontendFile('assets/weekly/report.css', null), false);
    assert.equal(situation.frontendFile('docs/README.md', t), false);
    assert.equal(situation.frontendFile('', t), false);
});

test('newBlocks names a data-block attribute the file did not have, and never a selector', () => {
    assert.deepEqual(situation.newBlocks(HOME, '', '<section data-block="home-waiting"><div data-block={"home-row"} /></section>'), ['home-waiting', 'home-row']);
    assert.deepEqual(situation.newBlocks(HOME, '<section data-block="home-waiting">', '<section data-block="home-waiting" className="x">'), []);
    assert.deepEqual(situation.newBlocks('station-ui/src/v3/home/home.test.tsx', '', 'q(\'[data-block="home-waiting"]\')'), []);
    assert.deepEqual(situation.newBlocks('station-ui/src/v3/shell.css', '', '.x { --a: 1 } /* data-block="x" */'), []);
    assert.deepEqual(situation.newBlocks(HOME, '', undefined), []);
});

test('hasBlockTable wants a header whose first cell is 區塊 or block, its rule row and one row', () => {
    assert.equal(situation.hasBlockTable(CONFIRMED + TABLE), true);
    assert.equal(situation.hasBlockTable('| 區塊（現在在哪） | 情況 | 層 | 提案 |\n|---|---|---|---|\n| 等你決定的關卡 | S1 | 總覽 | 留在首頁 |\n'), true);
    assert.equal(situation.hasBlockTable('| Block | Q |\n|:--|--:|\n| a | Q1 |\n'), true);
    assert.equal(situation.hasBlockTable('| 區塊 | Q |\n|---|---|\n'), false);
    assert.equal(situation.hasBlockTable('| 區塊 | Q |\n| a | Q1 |\n'), false);
    assert.equal(situation.hasBlockTable('| field | typical |\n|---|---|\n| 任務名 | x |\n'), false);
});

test('fixLines reads `fix: <page>#<block> · Q<n> — <what>`, and nothing short of it', () => {
    assert.deepEqual(situation.fixLines(FIX), [{ page: 'v3-home', block: 'home-waiting', q: 'Q1' }]);
    assert.deepEqual(situation.fixLines('fix: v3-home#home-waiting ・ Q12 — the katakana dot is the same mark'), [{ page: 'v3-home', block: 'home-waiting', q: 'Q12' }]);
    assert.deepEqual(situation.fixLines('fix: v3-home#home-waiting — no question'), []);
    assert.deepEqual(situation.fixLines('fix: home-waiting · Q1 — no page'), []);
    assert.deepEqual(situation.fixLines('fix: v3-home#home-waiting · Q1'), []);
});

test('frontendProblem: a new block wants a confirmed Situation and a block table', () => {
    const edit = { rel: HOME, added: ['home-spend'], design: 'design.md' };
    assert.equal(situation.frontendProblem(CONFIRMED + TABLE, edit), null);
    assert.match(situation.frontendProblem('', edit), /^fankeel: station-ui\/src\/v3\/home\/Home\.tsx adds `home-spend` — a new page or block/);
    assert.match(situation.frontendProblem('', edit), /no `## Situation` section/);
    assert.match(situation.frontendProblem(CONFIRMED, edit), /no block table/);
    assert.match(situation.frontendProblem(UNCONFIRMED + TABLE, edit), /no `confirmed:` line/);
    assert.match(situation.frontendProblem(FIX, edit), /a new page or block/);
});

test('frontendProblem: an edit that adds no block passes on a fix line or a full design', () => {
    const edit = { rel: HOME, added: [], design: 'design.md' };
    assert.equal(situation.frontendProblem(FIX, edit), null);
    assert.equal(situation.frontendProblem(CONFIRMED + TABLE, edit), null);
    const h = situation.frontendProblem('# design\n', edit);
    assert.match(h, /^fankeel: station-ui\/src\/v3\/home\/Home\.tsx is a front-end file/);
    assert.match(h, /`fix: <render\.json page>#<data-block> · Q<n> — <what is broken>`/);
    assert.match(situation.frontendProblem(CONFIRMED, edit), /`fix:/);
});

test('situationProblem keeps its words for the mockup refusal', () => {
    assert.match(situation.situationProblem(''), /^fankeel: design\.md has no `## Situation` section, so nobody has said who opens this screen\. Before the mockup/);
    assert.match(situation.situationProblem(UNCONFIRMED), /^fankeel: design\.md's `## Situation` has no `confirmed:` line, so the user has not confirmed it\. Before the mockup/);
    assert.equal(situation.situationProblem(CONFIRMED), null);
});
```

2. Run it and watch it fail: `node --test tests/guard-frontend.test.js` — `situation.targetsOf is not a function`.

3. Write the implementation. In `lib/situation.js`, directly under `'use strict';` at line 1, add:

In `lib/situation.js`, after line 1:

```js

const path = require('node:path');
```

4. In `lib/situation.js`, replace `situationProblem` (lines 28-33) with:

In `lib/situation.js`, lines 28-33 become:

```js
// The first sentence of situationProblem, shared with frontendProblem below.
function situationGap(designText) {
    const lines = situationLines(designText);
    if (!lines) return 'design.md has no `## Situation` section, so nobody has said who opens this screen.';
    if (!lines.some((l) => l.trim().startsWith('confirmed:'))) return 'design.md\'s `## Situation` has no `confirmed:` line, so the user has not confirmed it.';
    return null;
}

function situationProblem(designText) {
    const gap = situationGap(designText);
    return gap ? 'fankeel: ' + gap + ASK : null;
}
```

5. In `lib/situation.js`, above `module.exports` (line 139), add:

In `lib/situation.js`, before `module.exports`:

```js
// design §9 (task-20261127T011637) and the user's 11-27 choice 分大小: an Edit
// or Write of a front-end file inside a task is held to design.md, as the
// mockup dispatch is above. A front-end file is `station-ui/**` or a
// render.json page's `src`, less the `untraced` globs of files that never draw
// a screen (lib/shots.js). A `data-block="…"` attribute — not a
// `[data-block="…"]` selector — in a markup or script file names a block; one
// the file did not have makes the edit a new page or block, which needs a
// confirmed `## Situation` and a block table. Any other edit is a fix, and a
// `fix: <page>#<block> · Q<n> — <what>` line in design.md lets it through.
const BLOCK_ATTR = /(?<!\[)\bdata-block=\{?["'`]([A-Za-z0-9_-]+)["'`]/g;
const MARKUP = /\.(?:tsx|jsx|ts|js|mjs|html)$/;
const BLOCK_HEAD = /^\|\s*(?:區塊|block)/i;
const RULE_ROW = /^\|(?:\s*:?-+:?\s*\|)+\s*$/;
const FIX = /^fix:\s*([A-Za-z0-9_.-]+)#([A-Za-z0-9_-]+)\s*[·・]\s*(Q\d+)(?![A-Za-z0-9])\s*—\s*\S/;
const NO_TABLE = 'design.md has no block table — a markdown table whose first header cell is `區塊` or `block`.';
const NEW_RULE = ' Before front-end code for a new page or block, design.md needs a confirmed `## Situation` (who, the situation, Q1, Q2…, `confirmed:`)'
    + ' and a block table, one row per block naming the Q it answers. Ask the user for what is missing (AskUserQuestion), write it into design.md, then edit.';
const FIX_RULE = ' For a bug fix to an existing block, write `fix: <render.json page>#<data-block> · Q<n> — <what is broken>` in design.md:'
    + ' the block it changes and the Situation question that block answers. For a new page or block, write the confirmed `## Situation` and the block table instead.';

function targetsOf(renderText) {
    let conf;
    try { conf = JSON.parse(String(renderText || '')); } catch (e) { return null; }
    if (!conf || !Array.isArray(conf.pages)) return null;
    const strings = (a) => (Array.isArray(a) ? a.filter((g) => typeof g === 'string' && g) : []);
    return {
        src: conf.pages.filter((p) => p && typeof p.name === 'string').map((p) => [p.name, strings(p.src)]),
        untraced: strings(conf.untraced),
    };
}

function frontendFile(rel, targets) {
    const f = String(rel || '').replace(/\\/g, '/');
    if (!f) return false;
    const hit = (g) => path.posix.matchesGlob(f, g);
    if (targets && targets.untraced.some(hit)) return false;
    if (f.startsWith('station-ui/')) return true;
    return Boolean(targets) && targets.src.some(([, globs]) => globs.some(hit));
}

function blocksIn(text) {
    const out = [];
    for (const m of String(text || '').matchAll(BLOCK_ATTR)) if (!out.includes(m[1])) out.push(m[1]);
    return out;
}

function newBlocks(rel, before, after) {
    if (!MARKUP.test(String(rel || ''))) return [];
    const had = blocksIn(before);
    return blocksIn(after).filter((b) => !had.includes(b));
}

function hasBlockTable(designText) {
    const lines = String(designText || '').split(/\r?\n/).map((l) => l.trim());
    return lines.some((l, i) => BLOCK_HEAD.test(l) && RULE_ROW.test(lines[i + 1] || '') && /^\|/.test(lines[i + 2] || ''));
}

function fixLines(designText) {
    return String(designText || '').split(/\r?\n/)
        .map((l) => FIX.exec(l.trim()))
        .filter(Boolean)
        .map((m) => ({ page: m[1], block: m[2], q: m[3] }));
}

function frontendProblem(designText, edit) {
    const e = edit || {};
    const rel = e.rel || 'this file';
    const where = e.design || 'design.md';
    const added = Array.isArray(e.added) ? e.added : [];
    const gap = situationGap(designText);
    const table = hasBlockTable(designText);
    if (!gap && table) return null;
    if (added.length) {
        const missing = [gap, table ? null : NO_TABLE].filter(Boolean).join(' ');
        return 'fankeel: ' + rel + ' adds ' + added.map((b) => '`' + b + '`').join(', ') + ' — a new page or block — and '
            + where + ' is not ready for one: ' + missing + NEW_RULE;
    }
    if (fixLines(designText).length) return null;
    return 'fankeel: ' + rel + ' is a front-end file, and ' + where
        + ' neither names the block this edit fixes nor has a confirmed `## Situation` with a block table.' + FIX_RULE;
}
```

6. In `lib/situation.js`, replace the `module.exports` line (line 139) with:

In `lib/situation.js`, the last line becomes:

```js
module.exports = { situationProblem, situationQuestions, entryLines, entryProblem, volumeOf, targetsOf, frontendFile, newBlocks, hasBlockTable, fixLines, frontendProblem };
```

7. Run it and watch it pass: `node --test tests/guard-frontend.test.js`, then `node --test tests/guard-situation.test.js tests/guard-entry-lines.test.js` — both still green, since `situationProblem`'s text is unchanged.

8. Commit:

```sh
git add lib/situation.js tests/guard-frontend.test.js
git commit -m "feat(situation): judges for front-end edits — new block vs fix line"
```

## Task 2: guard.js refuses a front-end edit design.md does not cover

**Files:**
- Modify: `hooks/guard.js` — `frontendSituationReason`, and its call in `main()` after the `preanswerFileStop` block
- Read: `lib/situation.js` — `targetsOf`, `frontendFile`, `newBlocks`, `frontendProblem` from Task 1
- Read: `lib/guard.js` — `relPath` (:67) and `targetOf` (:84), already imported at hooks/guard.js:18
- Read: `lib/handoff.js` — `handoffPath` (:162) and `withCheckout` (:33), already imported at hooks/guard.js:22
- Read: `lib/registry.js` — `launchRoot` (:77), CLAUDE_PROJECT_DIR else cwd
- Read: `.fankeel/render.json` — the live page `src` lists the check reads; group M adds the v3 pages
- Read: `tests/guard-situation.test.js` — the spawn harness copied below
- Test: `tests/guard-frontend.test.js`

**Interfaces:**
- Consumes: `targetsOf(renderText: string) → { src: [string, string[]][], untraced: string[] } | null`; `frontendFile(rel: string, targets: object|null) → boolean`; `newBlocks(rel: string, before: string, after: string) → string[]`; `frontendProblem(designText: string, edit: { rel: string, added: string[], design: string }) → string | null` (Task 1)
- Produces: `frontendSituationReason(root: string, mine: object, payload: object) → string | null` in `hooks/guard.js`, module-private

**Dispatch:** implementer, sonnet — the plan carries the code; transcription plus tests.

1. Check first that this task's own design passes, so the front-end groups of this plan are not refused by the rule they ship under:

```
node -e "const s=require('./lib/situation.js');const t=require('fs').readFileSync('.fankeel/build/task-20261127T011637/design-2.md','utf8');console.log(s.frontendProblem(t,{rel:'station-ui/src/v3/home/Home.tsx',added:['home-waiting'],design:'design-2.md'}))"
```

It prints `null` (design-2.md has `confirmed:` at :108 and the `| 區塊 | 情況 | 層 | 提案 |` table at :87). Anything else: stop and report it.

2. Write the failing test. At the end of `tests/guard-frontend.test.js`, add:

In `tests/guard-frontend.test.js`, appended after the last test:

```js

// hooks/guard.js: the same judges, through the hook. The payload is a
// subagent's (agent_id set), as a build implementer's is, so the
// controlled-stage refusal for the controller's own writes does not answer first.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');

const HOOK = path.join(__dirname, '..', 'hooks', 'guard.js');
const SID = 'aaaaaaaa-0000-4000-8000-0000000000f9';
const STARTED = '2026-11-27T09:00:00.000Z';
const SPEND = 'station-ui/src/v3/home/Spend.tsx';

function project(design, task = 'x') {
    const root = tmp('fankeel-guard-frontend-');
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify({
        task, claims: [], stage: 'build', active: true, started: STARTED, updated: STARTED,
    }));
    fs.writeFileSync(path.join(root, '.fankeel', 'render.json'), JSON.stringify(RENDER));
    const dir = path.join(root, '.fankeel', 'build', 'task-20261127T090000');
    fs.mkdirSync(dir, { recursive: true });
    if (design !== null) fs.writeFileSync(path.join(dir, 'design.md'), design);
    fs.mkdirSync(path.join(root, 'station-ui', 'src', 'v3', 'home'), { recursive: true });
    fs.writeFileSync(path.join(root, HOME), '<section data-block="home-waiting">\n</section>\n');
    return root;
}

function write(root, tool, rel, input) {
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({
            session_id: SID, cwd: root, tool_name: tool,
            agent_id: 'agt_k1', agent_type: 'fankeel:fankeel-implementer',
            tool_input: Object.assign({ file_path: path.join(root, rel) }, input),
        }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-frontend-cfg-') }),
    });
    return out ? JSON.parse(out).hookSpecificOutput : null;
}

const NEW_PAGE = { content: '<section data-block="home-spend"></section>\n' };
const ADD_ROW = { old_string: '</section>', new_string: '<div data-block="home-row" /></section>' };
const TOUCH = { old_string: '<section data-block="home-waiting">', new_string: '<section data-block="home-waiting" aria-busy="false">' };

test('a Write of a new v3 page with no design.md is refused — the case nothing stopped before §9', () => {
    const h = write(project(null), 'Write', SPEND, NEW_PAGE);
    assert.ok(h && h.permissionDecision === 'deny');
    assert.match(h.permissionDecisionReason, /^fankeel: station-ui\/src\/v3\/home\/Spend\.tsx adds `home-spend` — a new page or block/);
    assert.match(h.permissionDecisionReason, /task-20261127T090000[\\/]design\.md/);
});

test('a confirmed ## Situation and a block table let a new page and a new block through', () => {
    const root = project(CONFIRMED + TABLE);
    assert.equal(write(root, 'Write', SPEND, NEW_PAGE), null);
    assert.equal(write(root, 'Edit', HOME, ADD_ROW), null);
});

test('a confirmed ## Situation with no block table still refuses a new block', () => {
    const h = write(project(CONFIRMED), 'Edit', HOME, ADD_ROW);
    assert.equal(h.permissionDecision, 'deny');
    assert.match(h.permissionDecisionReason, /no block table/);
});

test('an Edit inside an existing block passes on a fix line, and is refused with none', () => {
    assert.equal(write(project(FIX), 'Edit', HOME, TOUCH), null);
    const h = write(project('# design\n'), 'Edit', HOME, TOUCH);
    assert.equal(h.permissionDecision, 'deny');
    assert.match(h.permissionDecisionReason, /is a front-end file/);
    assert.match(h.permissionDecisionReason, /`fix: <render\.json page>#<data-block>/);
});

test('a fix line does not cover an Edit that adds a block', () => {
    const h = write(project(FIX), 'Edit', HOME, ADD_ROW);
    assert.equal(h.permissionDecision, 'deny');
    assert.match(h.permissionDecisionReason, /adds `home-row`/);
});

test('a render.json src file counts; untraced and other paths do not', () => {
    const root = project(null);
    const swap = { old_string: 'a', new_string: 'b' };
    assert.equal(write(root, 'Edit', 'assets/weekly/report.css', swap).permissionDecision, 'deny');
    assert.equal(write(root, 'Edit', 'scripts/station.js', swap), null);
    assert.equal(write(root, 'Edit', 'lib/weekly-render.js', swap), null);
    assert.equal(write(root, 'Write', 'docs/notes.md', { content: 'data-block="x"' }), null);
});

test('a session with no task is not asked', () => {
    assert.equal(write(project(null, ''), 'Write', SPEND, NEW_PAGE), null);
});
```

3. Run it and watch it fail: `node --test tests/guard-frontend.test.js` — the first new test gets `null` where it wants a deny.

4. Write the call. In `hooks/guard.js`, in `main()`, after the `preanswerFileStop` block (the `if (payload.tool_name === 'Write' || payload.tool_name === 'Edit') { … }` that ends at line 368) and before the `// A fourth matcher, \`Agent|Task\`` comment, add:

In `hooks/guard.js`, between lines 368 and 370:

```js

    // Design §9 (task-20261127T011637): a front-end file inside a task waits
    // on design.md — frontendSituationReason below. After the controlled-stage
    // deny and the pre-answer ask, which beat it as they beat the collision guard.
    if (payload.tool_name === 'Write' || payload.tool_name === 'Edit') {
        const reason = frontendSituationReason(root, mine, payload);
        if (reason) {
            refuse(reason);
            return;
        }
    }
```

5. Write the function. In `hooks/guard.js`, after `mockupSituationReason` (ends at line 496) and before `run(main);`, add:

In `hooks/guard.js`, before the closing comment and `run(main);`:

```js

// Design §9 (task-20261127T011637), the user's 11-27 choice 分大小: an Edit or
// Write of a front-end file — `station-ui/**`, or a render.json page's `src`
// that `untraced` does not name — inside a task is held to this task's
// design.md, as lib/situation.js frontendProblem judges it. An edit that adds
// a `data-block` the file did not have is a new page or block and needs a
// confirmed `## Situation` and a block table; any other needs only a
// `fix: <page>#<block> · Q<n>` line. The path is tried against the launch
// directory first, so a worktree session's file reads as its checkout's.
// A session with no task, or a module that will not load, lets the edit through.
function frontendSituationReason(root, mine, payload) {
    if (!mine || typeof mine.task !== 'string' || !mine.task) return null;
    const file = targetOf(payload);
    if (!file) return null;
    let situation;
    try { situation = require('../lib/situation.js'); } catch (e) { return null; }
    const launch = registry.launchRoot(payload);
    let base = null;
    let rel = null;
    for (const dir of [launch, root]) {
        rel = relPath(dir, file);
        if (rel) { base = dir; break; }
    }
    if (!rel) return null;
    let targets = null;
    try {
        targets = situation.targetsOf(fs.readFileSync(path.join(base, '.fankeel', 'render.json'), 'utf8'));
    } catch (e) { targets = null; }
    if (!situation.frontendFile(rel, targets)) return null;
    const input = payload.tool_input || {};
    let before = '';
    try { before = fs.readFileSync(path.resolve(base, file), 'utf8'); } catch (e) { before = ''; }
    const after = payload.tool_name === 'Write' ? input.content : input.new_string;
    let design = null;
    let text = '';
    try {
        design = handoffPath(root, withCheckout(root, mine, launch), 'design');
        text = design ? fs.readFileSync(design, 'utf8') : '';
    } catch (e) { text = ''; }
    try {
        return situation.frontendProblem(text, { rel, added: situation.newBlocks(rel, before, after), design: design || 'design.md' });
    } catch (e) { return null; }
}
```

6. Run it and watch it pass: `node --test tests/guard-frontend.test.js`, then `node --test tests/guard-situation.test.js tests/guard-entry-lines.test.js tests/guard-handoff-write.test.js` — the neighbouring Edit/Write paths still answer as before.

7. Commit:

```sh
git add hooks/guard.js tests/guard-frontend.test.js
git commit -m "feat(guard): refuse a front-end edit until design.md covers it (§9)"
```

## Coverage

| promise | task |
|---|---|
| `hooks/guard.js` moves the Situation check from mockup dispatch (:391) to editing front-end files (`station-ui/**`, render.json `src`). A new page or block is refused until a confirmed Situation and block table exist. | Task 1 (judges), Task 2 (guard call); the mockup dispatch check is kept, not removed — it stops a drawing before code, and its tests are in files no group owns |
| A bug fix to an existing block passes when the task's design names the block and its Q. | Task 1 (`fixLines`, `frontendProblem`), Task 2 (hook test) |
| Editing `station-ui/src/v3/` with no confirmed Situation is refused | Task 2 — `a Write of a new v3 page with no design.md is refused`, null on HEAD before this change |
