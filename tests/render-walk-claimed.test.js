'use strict';
// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §2 (design-19,
// 任務一): a render return is held to every flow the plan claims — one that
// walks F1 and leaves out a claimed F2 is refused, as a stuck one is.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { renderFileRefusal, walkedFlows } = require('../lib/shots.js');
const { execFileSync } = require('node:child_process');
const { ledgerPath } = require('../lib/ledger.js');
const tmp = require('./tmp.js');

// `ledger.js` reads the machine profile under the config directory: an empty one.
process.env.CLAUDE_CONFIG_DIR = tmp('fankeel-walk-claimed-cfg-');
delete process.env.CLAUDE_PROJECT_DIR;

const LEDGER = path.join(__dirname, '..', 'scripts', 'ledger.js');

const FIX = path.join(__dirname, 'fixtures', 'broken-flow');

function review(text) {
    const file = path.join(tmp('fankeel-walk-claimed-'), 'render-review.md');
    fs.writeFileSync(file, text);
    return file;
}

const SHIP_F1 = 'disposition: ship\nquality: ship\n\nwalk F1: ok\nkeep: 清單一進來就看得到\n';

test('only walk F1: ok, with F2 claimed, is refused though its head says ship', () => {
    const said = renderFileRefusal(review(SHIP_F1), ['F1', 'F2']);
    assert.match(said, /the plan claims F2 /);
    assert.doesNotMatch(said, /claims F1/);
    assert.match(said, /`walk F<n>: ok`/);
    assert.match(said, /render-review\.md/);
});

test('the same return passes with only F1 claimed, and with no claims as before', () => {
    const file = review(SHIP_F1);
    assert.equal(renderFileRefusal(file, ['F1']), null);
    assert.equal(renderFileRefusal(file, []), null);
    assert.equal(renderFileRefusal(file), null);
});

test('claims are case-folded, and the walked-through fixture passes F1 and F2', () => {
    assert.equal(renderFileRefusal(path.join(FIX, 'review-ok.md'), ['f1', 'F2']), null);
    assert.match(renderFileRefusal(path.join(FIX, 'review-ok.md'), ['F1', 'F2', 'f3']), /the plan claims F3 /);
});

test('a stuck walk is still refused as stuck, claims or not', () => {
    assert.match(renderFileRefusal(path.join(FIX, 'review-stuck.md'), ['F1', 'F2']), /the walk is stuck — stuck: F2 儲存/);
});

test('every claimed flow walked but the head not ship still fails on the head', () => {
    const said = renderFileRefusal(review('disposition: fix\nquality: polish\nwalk F1: ok\nwalk F2: ok\n'), ['F1', 'F2']);
    assert.match(said, /its first line is not `disposition: ship`/);
});

test('walkedFlows reads bare, listed and backticked walk lines, and nothing that is not ok', () => {
    const text = 'walk F1: ok\n- walk `F2`: ok\n* walk f3: OK\nwalk F4: stuck\npolish: walk F5: ok is quoted\n  walk F1: ok\n';
    assert.deepEqual(walkedFlows(text), ['F1', 'F2', 'F3']);
    assert.deepEqual(walkedFlows(''), []);
});

function git(dir, args) {
    execFileSync('git', args, { cwd: dir, stdio: ['ignore', 'ignore', 'ignore'] });
}
const head = (dir) => execFileSync('git', ['rev-parse', 'HEAD'], { cwd: dir, encoding: 'utf8' }).trim();

// A page repository with a plan p.md whose Task 1 claims F1 and Task 2 claims F2.
function planRepo() {
    const dir = tmp('fankeel-walk-claimed-repo-');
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
    fs.writeFileSync(path.join(dir, 'p.md'), [
        '# A plan', '',
        '## Task 1: the list', '', '**Files:**', '- Modify: `site/index.html`', '', '**Flows:** F1', '',
        '## Task 2: the save', '', '**Files:**', '- Modify: `site/index.html`', '', '**Flows:** F2', '',
    ].join('\n'));
    return { dir, range: base + '..' + head(dir) };
}

function ledgerRun(dir, args) {
    try {
        return { out: execFileSync(process.execPath, [LEDGER, '--plan', 'p.md', ...args], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }), code: 0 };
    } catch (e) {
        return { out: String(e.stdout || '') + String(e.stderr || ''), code: e.status };
    }
}

test('ledger.js complete --render refuses a return that leaves out the task\'s claimed flow, and records nothing', () => {
    const { dir, range } = planRepo();
    const { out, code } = ledgerRun(dir, ['--range', range, '--render', review(SHIP_F1), 'complete', '2', 'the save']);
    assert.equal(code, 1, out);
    assert.match(out, /the plan claims F2 /);
    assert.equal(fs.existsSync(ledgerPath(dir, 'p.md')), false, 'nothing was recorded');
});

test('ledger.js complete --render holds each task to its own flows only', () => {
    const { dir, range } = planRepo();
    const { out, code } = ledgerRun(dir, ['--range', range, '--render', review(SHIP_F1), 'complete', '1', 'the list']);
    assert.equal(code, 0, out);
    assert.match(fs.readFileSync(ledgerPath(dir, 'p.md'), 'utf8'), /^Task 1: complete \[[0-9a-f]+\.\.[0-9a-f]+\] — the list — render: /m);
    const other = planRepo();
    const both = ledgerRun(other.dir, ['--range', other.range, '--render', path.join(FIX, 'review-ok.md'), 'complete', '2', 'the save']);
    assert.equal(both.code, 0, both.out);
});

test('ledger.js fix --render with no --task is held to every task\'s flows, and with --task to that one\'s', () => {
    const { dir, range } = planRepo();
    const all = ledgerRun(dir, ['--range', range, '--render', review(SHIP_F1), 'fix', 'the save button']);
    assert.equal(all.code, 1, all.out);
    assert.match(all.out, /the plan claims F2 /);
    assert.equal(fs.existsSync(ledgerPath(dir, 'p.md')), false, 'nothing was recorded');
    const one = ledgerRun(dir, ['--range', range, '--task', '1', '--render', review(SHIP_F1), 'fix', 'the list row']);
    assert.equal(one.code, 0, one.out);
});

test('ledger.js complete --render with no plan file on disk claims no flow, as before', () => {
    const { dir, range } = planRepo();
    fs.rmSync(path.join(dir, 'p.md'));
    const { out, code } = ledgerRun(dir, ['--range', range, '--render', review(SHIP_F1), 'complete', '2', 'the save']);
    assert.equal(code, 0, out);
});
