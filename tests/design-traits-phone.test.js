'use strict';
// design-entry-gate §6 and Success 2 (docs/99-archive/2026-11-19-design-entry-gate-design.md):
// mobile-web loads only when the session passes --phone, its record of the
// user's answer to 關卡 A 題 2. A narrow render.json page (Trovara: one wide
// page and a 412 twin) and design.phone no longer answer for the user;
// design.phone only picks which option of that question is recommended.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { traits } = require('../lib/designtraits.js');
const { designSkillText } = require('./design-skill-text.js');

const ROOT = path.join(__dirname, '..');
const SCRIPT = path.join(ROOT, 'scripts', 'design-traits.js');
const ALWAYS = ['universal', 'a11y', 'data-extremes'];

function project(files) {
    const dir = tmp('traits-phone-');
    for (const [rel, body] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
        fs.writeFileSync(path.join(dir, rel), body);
    }
    return dir;
}
const trovara = JSON.stringify({
    pages: [
        { name: 'home', url: 'http://127.0.0.1:9/', viewport: '1600,1000' },
        { name: 'home-412', url: 'http://127.0.0.1:9/', viewport: '412,900' },
    ],
    roles: [{ name: 'guest' }],
});
const key = (v) => JSON.stringify({ 'design.phone': v });
const names = (list) => list.map((t) => t.name);
// Run from an empty directory: from the repository, whose own users.md loads
// operate, a script that ignored --root would still print what the test expects.
const elsewhere = tmp('traits-cwd-');
const run = (args) => execFileSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', cwd: elsewhere }).trim().split('\n').map((l) => l.split('\t'));

test('a wide page plus a 412 twin, design.phone unset, no --phone: no mobile-web', () => {
    const dir = project({ '.fankeel/render.json': trovara });
    assert.deepEqual(names(traits(dir, {})), ALWAYS);
    assert.deepEqual(run(['--root', dir]).map((l) => l[0]), ALWAYS);
});

test('the same project with --phone lists mobile-web, its module path and --phone as the reason', () => {
    const dir = project({ '.fankeel/render.json': trovara });
    const got = traits(dir, { phone: true });
    assert.deepEqual(names(got), ['mobile-web', ...ALWAYS]);
    assert.equal(got[0].why, '--phone');
    const lines = run(['--root', dir, '--phone']);
    assert.deepEqual(lines.map((l) => l[0]), ['mobile-web', ...ALWAYS]);
    assert.match(lines[0][1], /rules[\\/]mobile-web\.md$/);
    assert.equal(lines[0][2], '--phone');
});

test('design.phone true or false loads nothing by itself; --phone loads mobile-web under either', () => {
    for (const v of [true, false]) {
        const dir = project({ '.fankeel/profile.json': key(v) });
        assert.deepEqual(names(traits(dir, {})), ALWAYS, 'design.phone ' + v);
        assert.deepEqual(names(traits(dir, { phone: true })), ['mobile-web', ...ALWAYS], 'design.phone ' + v + ' with --phone');
    }
});

test('--root and --project both name the project directory', () => {
    const dir = project({ 'docs/01-guide/users.md': '# users\n' });
    assert.deepEqual(run(['--root', dir]).map((l) => l[0]), ['operate', ...ALWAYS]);
    assert.deepEqual(run(['--project', dir]).map((l) => l[0]), ['operate', ...ALWAYS]);
});

test('lib/designtraits.js no longer requires shots.js or profile.js', () => {
    const src = fs.readFileSync(path.join(ROOT, 'lib', 'designtraits.js'), 'utf8');
    assert.doesNotMatch(src, /require\('\.\/shots\.js'\)/);
    assert.doesNotMatch(src, /require\('\.\/profile\.js'\)/);
});

test('the design skill settles the phone at 關卡 A 題 2, with design.phone on that line, and passes --phone', () => {
    const text = designSkillText(ROOT);
    const at = text.split(/\r?\n/).filter((l) => l.includes('關卡 A 題 2'));
    assert.equal(at.length, 1, 'exactly one line names 關卡 A 題 2');
    assert.match(at[0], /`design\.phone`/);
    assert.match(text, /--phone/);
});
