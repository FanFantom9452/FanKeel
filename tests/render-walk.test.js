'use strict';
// docs/99-archive/2026-11-14-todo-sweep-index.md §7 (design-17): the
// render reviewer walks every row of design.md's flow table, and a return
// with a `stuck:` line is refused by `ledger.js complete --render` whatever
// its first line says, and so is `task.js stage --render` on the no-plan
// route. tests/fixtures/broken-flow/ is the seeded page.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');
const { stuckLines, renderFileRefusal } = require('../lib/shots.js');
const { ledgerPath } = require('../lib/ledger.js');
const registry = require('../lib/registry.js');
const { A, run, atBuild } = require('./task-render-gate-shared.js');
const { findBrowser } = require('../scripts/render.js');
const tmp = require('./tmp.js');
const { designSkillText } = require('./design-skill-text.js');

const ROOT = path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures', 'broken-flow');
const LEDGER = path.join(ROOT, 'scripts', 'ledger.js');
const RENDER = path.join(ROOT, 'scripts', 'render.js');
const flat = (...p) => fs.readFileSync(path.join(ROOT, ...p), 'utf8').replace(/\s+/g, ' ');

// `groups` reads the machine profile under the config directory: an empty one.
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-walk-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

function git(dir, args) {
    execFileSync('git', args, { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] });
}
const head = (dir) => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();

// A repository whose render.json names site/** as page `home`, with the
// seeded page committed over a base, so the range reaches `home`.
function pageRepo() {
    const dir = tmp('fankeel-walk-');
    git(dir, ['init', '-q']);
    git(dir, ['config', 'user.email', 'test@example.invalid']);
    git(dir, ['config', 'user.name', 'test']);
    git(dir, ['config', 'commit.gpgsign', 'false']);
    fs.mkdirSync(path.join(dir, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.fankeel', 'render.json'), JSON.stringify({
        pages: [{ name: 'home', url: 'site/index.html', src: ['site/**'] }],
        roles: [{ name: 'guest' }],
    }));
    fs.writeFileSync(path.join(dir, 'base.txt'), 'base\n');
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'base']);
    const base = head(dir);
    fs.mkdirSync(path.join(dir, 'site'));
    fs.copyFileSync(path.join(FIX, 'index.html'), path.join(dir, 'site', 'index.html'));
    git(dir, ['add', '-A']);
    git(dir, ['commit', '-qm', 'the list page']);
    return { dir, range: base + '..' + head(dir) };
}

function complete(dir, range, render) {
    const args = [LEDGER, '--plan', 'p.md', '--range', range, '--render', render, 'complete', '1', 'the list page'];
    try {
        return { out: execFileSync(process.execPath, args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || '') + String(e.stderr || ''), code: e.status };
    }
}

test('stuckLines finds every stuck: line, bare or listed, and nothing else', () => {
    const text = 'disposition: fix\nquality: polish\nwalk F1: ok\n  stuck: F2 儲存 — 沒有新的一列\n- stuck: F3 返回 — 沒有返回鈕\npolish: stuck: is quoted here\nkeep: x\n';
    assert.deepEqual(stuckLines(text), ['stuck: F2 儲存 — 沒有新的一列', '- stuck: F3 返回 — 沒有返回鈕']);
    assert.deepEqual(stuckLines('disposition: ship\nquality: ship\nwalk F1: ok\n'), []);
    assert.deepEqual(stuckLines(''), []);
});

test('renderFileRefusal refuses the seeded stuck return though its head says ship, and passes the walked-through one', () => {
    const said = renderFileRefusal(path.join(FIX, 'review-stuck.md'));
    assert.match(said, /the walk is stuck — stuck: F2 儲存/);
    assert.match(said, /review-stuck\.md/);
    assert.equal(renderFileRefusal(path.join(FIX, 'review-ok.md')), null);
});

test('ledger.js complete --render refuses the seeded broken flow and records nothing', () => {
    const { dir, range } = pageRepo();
    const { out, code } = complete(dir, range, path.join(FIX, 'review-stuck.md'));
    assert.equal(code, 1, out);
    assert.match(out, /stuck: F2 儲存/);
    assert.equal(fs.existsSync(ledgerPath(dir, 'p.md')), false, 'nothing was recorded');
});

test('ledger.js complete --render records the same page once every flow walks', () => {
    const { dir, range } = pageRepo();
    const { out, code } = complete(dir, range, path.join(FIX, 'review-ok.md'));
    assert.equal(code, 0, out);
    assert.match(fs.readFileSync(ledgerPath(dir, 'p.md'), 'utf8'), /^Task 1: complete \[[0-9a-f]+\.\.[0-9a-f]+\] — the list page — render: /m);
});

test('task.js stage --render refuses the seeded broken flow with no plan, and the task stays at build', () => {
    const dir = atBuild('build,verify', ['site/index.html']);
    const stuck = run(dir, ['stage', 'verify', '--render', path.join(FIX, 'review-stuck.md'), '--session', A]);
    assert.equal(stuck.code, 1, stuck.out);
    assert.match(stuck.out, /the walk is stuck — stuck: F2 儲存/);
    assert.equal(registry.readSession(dir, A).stage, 'build');
    const ok = run(dir, ['stage', 'verify', '--render', path.join(FIX, 'review-ok.md'), '--session', A]);
    assert.equal(ok.code, 0, ok.out);
    assert.equal(registry.readSession(dir, A).stage, 'verify');
});

test('the seeded design.md carries the shared flow table, F1 and F2', () => {
    const text = fs.readFileSync(path.join(FIX, 'design.md'), 'utf8');
    assert.ok(text.includes('| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when |'));
    assert.match(text, /^\| F1 \|/m);
    assert.match(text, /^\| F2 \|/m);
});

test('in a browser, F1 walks and F2 sticks at its expect step @slow', { skip: findBrowser() ? false : 'no Chromium-family browser on this machine' }, () => {
    const page = path.join(FIX, 'index.html');
    const shoot = (flow) => spawnSync(process.execPath, [RENDER, page, '--act', path.join(FIX, flow + '.act.json'), '--out', path.join(tmp('fankeel-walk-shot-'), flow), '--size', '800,600'],
        { encoding: 'utf8', windowsHide: true, timeout: 90000 });
    const one = shoot('F1');
    assert.equal(one.status, 0, one.stderr);
    const two = shoot('F2');
    assert.notEqual(two.status, 0, 'the seeded break let F2 through');
    assert.match(two.stderr, /step 4 \(expect #items \.item\)/);
});

test('the render reviewer walks every flow row, answers each, and a stuck: walk is a fix', () => {
    const agent = flat('agents', 'fankeel-render-reviewer.md');
    assert.ok(agent.includes('`walk F<n>: ok`'));
    assert.ok(agent.includes('`stuck: F<n> <the step> — <what you saw>`'));
    assert.ok(agent.includes('| can go back or cancel |'));
    assert.ok(agent.includes('or any walk ended in a `stuck:` line'));
    assert.ok(agent.includes('**Taste is a note.**'));
    assert.ok(agent.includes('Tab to it, Enter or Space to press it, Escape to leave'));
    assert.ok(agent.includes('names one thing two ways'));
    assert.ok(agent.includes('The brief also names design.md.'));
});

test('design numbers the flow table with done when, draws a first piece before the rest, and reviews with design.md', () => {
    const d = designSkillText(ROOT).replace(/\s+/g, ' ');
    assert.ok(d.includes('`| # | role | most frequent task | steps | entry screen | screens on the flow (new / merged / removed) | largest block | done when | scenes |`'));
    assert.ok(d.includes('numbered `F1`, `F2`… in `#`'));
    assert.ok(d.includes('not only each role\'s most frequent one'));
    assert.ok(d.includes('**First piece, then the rest.**'));
    assert.ok(d.includes('`mockup-F<n>.html`'));
    assert.ok(d.includes('with design.md\'s path, so it walks every flow row'));
    assert.ok(d.includes('every flow row `F<n>` has its `walk F<n>: ok` or `stuck:` line in mockup-review.md'));
});

test('build hands the render reviewer design.md and refuses a stuck walk; verify gives every flow a row', () => {
    const b = flat('skills', 'fankeel-build', 'SKILL.md');
    assert.ok(b.includes('design.md, whose flow table it walks row by row (with no plan too)'));
    assert.ok(b.includes('whose first line is `disposition: ship` and which has no `stuck:` line'));
    const v = flat('skills', 'fankeel-verify', 'SKILL.md');
    assert.ok(v.includes('where the task has one, design.md, and `.fankeel/render.json`'));
    assert.ok(v.includes('one row per flow in design.md\'s flow table'));
    assert.ok(v.includes('a `stuck:` row is a defeated row'));
});
