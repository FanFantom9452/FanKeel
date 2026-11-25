'use strict';
// scripts/mockup-match.js (mockup-2, design §8): the design-2 mockup's picks against this task's survey report:
// exit 1 naming the 24 picks that open nothing when line 1 carries no ids (as the real survey.md was written, before
// group A's id rule), and 0 with line 1 in group A's `<id> <title>` shape; a station gate page with one row missing
// its link exits 1 (docs/90-agent/todo/mockup-2.md:10).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { pathToFileURL } = require('node:url');
const tmp = require('./tmp.js');
const { blockOf, blockNames, rowsIn, compare } = require('../scripts/mockup-match.js');

const ROOT = path.join(__dirname, '..');
const CLI = path.join(ROOT, 'scripts', 'mockup-match.js');
const MAP = path.join(ROOT, '.fankeel', 'mockup-match.json');
const run = (args) => spawnSync(process.execPath, [CLI, '--map', MAP, ...args], { cwd: ROOT, encoding: 'utf8', windowsHide: true, timeout: 60000 });

// Group A's id-led copy of .fankeel/build/task-20261125T124742/survey.md: line 1 leads every item with its entry id.
const SURVEY = fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'pane-survey', 'task-20261125T124742-survey.md'), 'utf8');

// Line 1 as the real survey.md wrote it: each item's leading id taken off, the title alone.
function withoutIds(text) {
    return text.replace(/^- do now：(.*)$/m, (_, items) => '- do now：' + items.split('；').map((t) => t.replace(/^\S+ /, '')).join('；'));
}

// Frozen from the design-2 mockup's DOM after its script ran (mockup.html:292-296, rows from tRows at :282): the
// head, three sample picks, each a button data-action="open-todo", then the more-picks press. A <script> holding a
// block name in a string, as the mockup's own script does, must not count.
const MOCK_PANE = '<!doctype html><body><section data-block="todo-tab"><div class="svp" data-block="survey-picks" data-job="first">'
    + '<div class="hd static rail"><span class="hl">survey 挑的這輪任務</span><span class="hc">3 條</span></div><ol class="tl">'
    + '<li><button class="trow" type="button" data-action="open-todo" data-id="pane-35">Pane 本輪 TODO｜點不開</button></li>'
    + '<li><button class="trow" type="button" data-action="open-todo" data-id="survey-8">盤點 gate 只給 md 無頁</button></li>'
    + '<li><button class="trow" type="button" data-action="open-todo" data-id="pane-34">Pane TODO survey 開著卻空白</button></li>'
    + '</ol><div class="r more"><button class="press" type="button" data-action="more-picks">展開其餘 22 條</button></div></div></section>'
    + '<script>var s = \'<div data-block="survey-groups"><li><button data-action="open-group">\';</script></body>';

// The station gate page's gate-todos as GatePage.tsx:291-306 draws it: one <li> per TODO, a button data-action="todo-open".
const gate = (rows) => '<!doctype html><body><main data-block="gate-page"><section data-block="gate-todos"><h2>本輪盤點的 TODO</h2><ul>'
    + rows + '</ul></section></main></body>';
const gateRow = (i) => '<li><button type="button" data-action="todo-open" data-index="' + i + '" data-todo="x-' + i + '">x-' + i + '</button></li>';

function files(over) {
    const dir = tmp('fankeel-mockup-match-');
    const out = {};
    for (const [name, text] of Object.entries(over)) fs.writeFileSync((out[name] = path.join(dir, name + '.html')), text);
    return out;
}

test('the mockup picks against the survey with line 1 as written, no ids: exit 1, one line for each of the 24 picks that open nothing', () => {
    const f = files({ mock: MOCK_PANE, survey: withoutIds(SURVEY) });
    const r = run(['--pair', 'pane-todo', '--mockup', f.mock, '--survey', f.survey]);
    assert.equal(r.status, 1, r.stderr);
    const lines = r.stdout.trim().split('\n');
    assert.equal(lines.length, 24, r.stdout);
    const named = lines.map((l) => Number(/^survey-picks row (\d+): mockup pressable, real not$/.exec(l)[1]));
    // design-2 (pick 6, its title opens with a mention parseSurvey takes for an id), station-117, notify-3,
    // verify-11, pane-30 and pane-34: the six whose line-1 text finds a row.
    assert.deepEqual(Array.from({ length: 30 }, (_, i) => i + 1).filter((n) => !named.includes(n)), [6, 21, 27, 28, 29, 30]);
});

test('the same survey with line 1 in group A\'s `<id> <title>` shape: every pick opens, exit 0', () => {
    const f = files({ mock: MOCK_PANE, survey: SURVEY });
    const r = run(['--pair', 'pane-todo', '--mockup', f.mock, '--survey', f.survey]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /^mockup-match: pane-todo — ok, 1 blocks, every mockup pressable has a real one$/m);
});

test('a station gate page with one row missing its link: exit 1 naming that row', () => {
    const f = files({ mock: gate(gateRow(0) + gateRow(1) + gateRow(2)), real: gate(gateRow(0) + '<li><span>x-1</span></li>' + gateRow(2)) });
    const r = run(['--pair', 'f-gate-survey', '--mockup', f.mock, '--real', f.real]);
    assert.equal(r.status, 1, r.stderr);
    assert.equal(r.stdout, 'gate-todos row 2: mockup pressable, real not\n');
    const whole = files({ mock: gate(gateRow(0) + gateRow(1)), real: gate(gateRow(0) + gateRow(1) + gateRow(2)) });
    assert.equal(run(['--pair', 'f-gate-survey', '--mockup', whole.mock, '--real', whole.real]).status, 0);
});

test('a block that is only inside the mockup\'s script, or a mockup source file, is not in the mockup: exit 2', () => {
    const f = files({ mock: '<!doctype html><body><script>var s = \'<div data-block="survey-picks"><li><button data-action="open-todo">\';</script></body>', survey: SURVEY });
    const r = run(['--pair', 'pane-todo', '--mockup', f.mock, '--survey', f.survey]);
    assert.equal(r.status, 2, r.stdout);
    assert.match(r.stderr, /^mockup-match: survey-picks: not in the mockup/);
    assert.equal(run(['--pair', 'nope', '--mockup', f.mock]).status, 2);
});

test('a block that is only inside an HTML comment is not in the mockup: exit 2', () => {
    const f = files({ mock: '<!doctype html><body><!-- <div data-block="survey-picks"><li><button data-action="open-todo">x</button></li></div> --></body>', survey: SURVEY });
    const r = run(['--pair', 'pane-todo', '--mockup', f.mock, '--survey', f.survey]);
    assert.equal(r.status, 2, r.stdout);
    assert.match(r.stderr, /^mockup-match: survey-picks: not in the mockup/);
});

test('a data-block name inside an HTML comment is not a block name: no not-in-map line for it', () => {
    const mock = gate(gateRow(0)).replace('</main>', '<!-- <aside data-block="commented-out"></aside> --></main>');
    assert.deepEqual(blockNames(mock), ['gate-page', 'gate-todos']);
    const f = files({ mock, real: gate(gateRow(0)) });
    const r = run(['--pair', 'f-gate-survey', '--mockup', f.mock, '--real', f.real]);
    assert.equal(r.status, 0, r.stdout + r.stderr);
});

test('a mockup data-block the map does not name: exit 1, one `<block>: not in map` line, even when every mapped block matches', () => {
    const mock = gate(gateRow(0)).replace('</main>', '<aside data-block="stray-panel"><button data-action="x">x</button></aside></main>');
    assert.deepEqual(blockNames(mock + '<script>var s = \'<p data-block="in-script">\';</script>'), ['gate-page', 'gate-todos', 'stray-panel']);
    const f = files({ mock, real: gate(gateRow(0)) });
    const r = run(['--pair', 'f-gate-survey', '--mockup', f.mock, '--real', f.real]);
    assert.equal(r.status, 1, r.stderr);
    assert.equal(r.stdout, 'stray-panel: not in map\n');
});

test('compare: a list holds every real row to the mockup\'s; a fixed block also counts rows; a real side with none is a count gap', () => {
    const P = { pressable: true };
    const N = { pressable: false };
    assert.deepEqual(compare('b', [P], [P, N, P], true), ['b row 2: mockup pressable, real not']);
    assert.deepEqual(compare('b', [P, P], [], true), ['b: mockup 2 rows, real 0']);
    assert.deepEqual(compare('b', [P, N], [P, N, N], false), ['b: mockup 2 rows, real 3']);
    assert.deepEqual(compare('b', [N, P], [N, N], false), ['b row 2: mockup pressable, real not']);
    assert.deepEqual(compare('b', [], [], true), []);
});

test('blockOf and rowsIn: the first block outside scripts, its outermost rows, pressable by data-action or data-open', () => {
    const html = '<script>"<div data-block=\\"x\\"></div>"</script><div data-block="x"><ul><li><a data-open="1">a</a><ul><li>in</li></ul></li><li>b</li></ul></div>';
    const block = blockOf(html, 'x');
    assert.ok(block.startsWith('<div data-block="x">'));
    assert.deepEqual(rowsIn(block, 'li'), [{ pressable: true }, { pressable: false }]);
    assert.equal(blockOf(html, 'y'), null);
});

test('pickRows: a pick with an id presses open-todo on its title and its reason; one without has no press', async () => {
    const m = await import(pathToFileURL(path.join(ROOT, 'hooks', 'pane-status.ts')).href);
    const survey = { picks: [{ id: 'pane-35', title: 'Pane 本輪 TODO', why: '點不開', verdict: 'now' }, { id: null, title: '沒有 id', why: '', verdict: 'now' }],
        groups: [], conclusion: '', cls: '', next: '', reads: [], counts: { notFound: 0, unknown: 0, skipped: 0 } };
    const rows = m.pickRows(survey, 40);
    assert.equal(rows.length, 2);
    assert.equal(rows[0].length, 2);
    for (const r of rows[0]) assert.ok(r.segs.some((s) => s.press === 'open-todo' && s.arg === 'pane-35'));
    assert.ok(!rows[1].some((r) => r.segs.some((s) => s.press)));
});

test('verify and the render reviewer both run mockup-match beside the shots, and a gap is never ship', () => {
    const verify = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-verify', 'SKILL.md'), 'utf8');
    const reviewer = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-render-reviewer.md'), 'utf8');
    for (const [name, text] of [['verify', verify], ['reviewer', reviewer]]) {
        assert.match(text, /scripts\/mockup-match\.js --pair <name> --mockup /, name);
        assert.match(text, /--survey/, name);
        assert.ok(text.includes('A non-zero mockup-match exit is never `ship`.'), name);
    }
    assert.match(reviewer, /^## Mockup match$/m);
    assert.match(reviewer, /`Bash` is here for `node\s+scripts\/render\.js` and `node scripts\/mockup-match\.js`/);
});
