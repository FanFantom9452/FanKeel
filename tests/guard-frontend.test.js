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

test('fixLines refuses a question id with a trailing letter', () => {
    assert.deepEqual(situation.fixLines('fix: a#b · Q1x — y'), []);
});

test('fixLines refuses a dash with no reason after it', () => {
    assert.deepEqual(situation.fixLines('fix: a#b · Q1 —'), []);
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

function write(root, tool, rel, input, launch = root) {
    const out = execFileSync(process.execPath, [HOOK], {
        input: JSON.stringify({
            session_id: SID, cwd: launch, tool_name: tool,
            agent_id: 'agt_k1', agent_type: 'fankeel:fankeel-implementer',
            tool_input: Object.assign({ file_path: path.join(root, rel) }, input),
        }),
        encoding: 'utf8',
        env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: launch, CLAUDE_CONFIG_DIR: tmp('fankeel-guard-frontend-cfg-') }),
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

// A worktree session opens inside the main checkout: launch is a directory
// under root, and the registry is found by walking up from it.
function worktree(root) {
    const wt = path.join(root, 'wt');
    fs.mkdirSync(path.join(wt, 'assets', 'weekly'), { recursive: true });
    return wt;
}

test('a file under root but not under the launch directory is still judged, through root', () => {
    const root = project('# design\n');
    const h = write(root, 'Edit', HOME, TOUCH, worktree(root));
    assert.equal(h.permissionDecision, 'deny');
    assert.match(h.permissionDecisionReason, /is a front-end file/);
});

test('a render.json that only the launch directory holds is the one read', () => {
    const root = project('# design\n');
    fs.unlinkSync(path.join(root, '.fankeel', 'render.json'));
    const wt = worktree(root);
    const swap = { old_string: 'a', new_string: 'b' };
    const css = path.join('wt', 'assets', 'weekly', 'report.css');
    assert.equal(write(root, 'Edit', css, swap, wt), null);
    fs.mkdirSync(path.join(wt, '.fankeel'));
    fs.writeFileSync(path.join(wt, '.fankeel', 'render.json'), JSON.stringify(RENDER));
    assert.equal(write(root, 'Edit', css, swap, wt).permissionDecision, 'deny');
});

test('a session with no task is not asked', () => {
    assert.equal(write(project(null, ''), 'Write', SPEND, NEW_PAGE), null);
});
