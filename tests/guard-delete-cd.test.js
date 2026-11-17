'use strict';
// guard-delete-1: the deletions approved at the handover gate
// (preanswer.deletes) are relative to where the shell runs. Trovara's land on
// 2026-11-16 ran `cd <workspace root> && cd <repo> && rm <listed path>` and was
// queued, because any cd took the whole list away (lib/guard.js preanswerHit).
// Leading plain `cd … &&` links are now followed: landing back in that
// directory, or under it, keeps the list; landing anywhere else, or a cd the
// text cannot place, keeps the stop, queued after the handover.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const tmp = require('./tmp.js');
const registry = require('../lib/registry.js');
const { preanswerHit, preanswerStop, HANDOVER_PREFIX } = require('../lib/guard.js');

const MINE = 'aaaaaaaa-0000-4000-8000-000000000001';
const PRE = { answers: { verify: 'Land' }, stops: ['push', 'delete', 'merge', 'launch'], at: 1 };
const HANDED = '2026-11-16T00:00:00.000Z';
const LISTED = ['frontend/tests/e2e/zz-tmp-cleanup.spec.ts', 'frontend/tests/e2e/decision-overview-matrix.spec.ts'];
const handed = (deletes) => ({ handoverAt: HANDED, preanswer: Object.assign({}, PRE, { deletes }) });
const REPO = 'F:/ws/Trovara';

test('the Trovara commands run: cd to the workspace root, cd into the repo, rm a listed path', () => {
    const data = handed(LISTED);
    assert.equal(preanswerHit(data, 'cd F:/ws && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts', REPO), null);
    assert.equal(preanswerHit(data, 'cd F:/ws && cd Trovara && rm -f frontend/tests/e2e/decision-overview-matrix.spec.ts', REPO), null);
    assert.equal(preanswerHit(data, 'cd /f/ws && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts', REPO), null, 'the Git Bash drive form');
    assert.equal(preanswerHit(data, 'cd .. && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts', REPO), null);
    assert.equal(preanswerHit(data, 'cd "F:/ws/Trovara" && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts', REPO), null);
});

test('landing under the shell directory reads the listed path from there', () => {
    const data = handed(LISTED);
    assert.equal(preanswerHit(data, 'cd frontend && rm tests/e2e/zz-tmp-cleanup.spec.ts', REPO), null);
    assert.equal(preanswerHit(data, 'cd F:/ws && cd Trovara/frontend/tests && rm e2e/zz-tmp-cleanup.spec.ts', REPO), null);
    assert.equal(preanswerHit(data, 'cd frontend && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts', REPO), 'delete', 'that names frontend/frontend/…');
});

test('a path off the list, or a cd landing elsewhere, still stops and is queued after the handover', () => {
    const data = handed(LISTED);
    for (const c of [
        'cd F:/ws && cd Trovara && rm frontend/tests/e2e/other.spec.ts',
        'cd F:/ws && cd Other && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts',
        'cd F:/ws && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts',
        'cd F:/ws && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts frontend/x.ts',
        'cd F:/ws && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts && cd ..',
        'cd - && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts',
        'cd $HOME && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts',
        'cd F:/ws; cd Trovara; rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts',
        'rm frontend/x.ts && cd frontend && rm tests/e2e/zz-tmp-cleanup.spec.ts',
    ]) {
        assert.equal(preanswerHit(data, c, REPO), 'delete', c);
        const why = preanswerStop(data, c, REPO);
        assert.ok(why && why.startsWith(HANDOVER_PREFIX), c + ': ' + why);
    }
});

test('before the handover the list excuses nothing, cd or not', () => {
    const bare = { preanswer: Object.assign({}, PRE, { deletes: LISTED }) };
    assert.equal(preanswerHit(bare, 'cd F:/ws && cd Trovara && rm frontend/tests/e2e/zz-tmp-cleanup.spec.ts', REPO), 'delete');
});

function seed(over) {
    const root = tmp('fankeel-guard-delete-cd-');
    const dir = path.join(root, '.fankeel', 'sessions');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, MINE + '.json'), JSON.stringify(Object.assign({
        task: 't', stage: 'land', active: true, started: '2026-09-19T09:30:12.345Z',
        updated: new Date().toISOString(), configDir: tmp('fankeel-cfg-'),
    }, over)) + '\n');
    return root;
}
const guard = (root, command) => execFileSync(process.execPath, [path.join(__dirname, '..', 'hooks', 'guard.js')], {
    input: JSON.stringify({ session_id: MINE, cwd: root, tool_name: 'Bash', tool_input: { command } }), encoding: 'utf8',
    env: Object.assign({}, process.env, { CLAUDE_PROJECT_DIR: root }),
});
const stopped = (root) => registry.stoppedOf(registry.readSession(root, MINE));

test('through the hook: the listed rm after two cds stops nothing, an unlisted one is queued @slow', () => {
    const root = seed(handed(['old.js']));
    const up = path.dirname(root).replace(/\\/g, '/');
    const name = path.basename(root);
    guard(root, 'cd ' + up + ' && cd ' + name + ' && rm old.js');
    assert.equal(stopped(root).length, 0);
    guard(root, 'cd ' + up + ' && cd ' + name + ' && rm other.js');
    const s = stopped(root);
    assert.equal(s.length, 1);
    assert.equal(s[0].queued, true);
});
