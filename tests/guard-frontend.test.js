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
