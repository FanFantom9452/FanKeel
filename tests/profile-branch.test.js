'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

test('parseBranchLimit takes <days>d,<commits>, both at least 1, nothing else', () => {
    assert.deepEqual(profile.parseBranchLimit('3d,100'), { days: 3, commits: 100 });
    assert.deepEqual(profile.parseBranchLimit('14d,1'), { days: 14, commits: 1 });
    for (const bad of ['0d,100', '3d,0', '3d', '3,100', '3d,100 ', ' 3d,100', 'd,1', '3d;100', '3D,100', '', null]) {
        assert.equal(profile.parseBranchLimit(bad), null, String(bad));
    }
});

test('parseBranchTheme reads <branch>@<YYYY-MM-DD> pairs, real dates only', () => {
    assert.deepEqual(profile.parseBranchTheme(null), []);
    assert.deepEqual(profile.parseBranchTheme(''), []);
    assert.deepEqual(profile.parseBranchTheme('feat/role-workbench@2026-11-30'), [{ branch: 'feat/role-workbench', due: '2026-11-30' }]);
    assert.deepEqual(profile.parseBranchTheme('a@2026-01-31,b/c@2028-02-29'), [
        { branch: 'a', due: '2026-01-31' },
        { branch: 'b/c', due: '2028-02-29' },
    ]);
    for (const bad of ['feat x@2026-11-30', 'a@b@2026-11-30', 'a@2026-02-30', 'a@2027-02-29', 'a@2026-13-01', 'a@26-11-30', 'a', '@2026-11-30', 'a@2026-11-30,', 'a@2026-11-30,b']) {
        assert.equal(profile.parseBranchTheme(bad), null, bad);
    }
});

test('profile set refuses what the parsers refuse and stores the normalized string', () => {
    assert.deepEqual(profile.parseValue('branch.limit', ' 007d,100 '), { value: '7d,100' });
    assert.equal(typeof profile.parseValue('branch.limit', '0d,1').error, 'string');
    assert.deepEqual(profile.parseValue('branch.theme', 'feat/x@2026-11-30, feat/y@2026-12-01'), { value: 'feat/x@2026-11-30,feat/y@2026-12-01' });
    assert.equal(typeof profile.parseValue('branch.theme', 'feat/x@2026-02-30').error, 'string');
    const d = tmp('fankeel-profile-branch-');
    assert.equal(profile.write(profile.projectFile(d), 'branch.limit', 'soon').ok, false);
    assert.equal(profile.write(profile.projectFile(d), 'branch.theme', 'x@someday').ok, false);
    assert.equal(profile.write(profile.projectFile(d), 'branch.limit', '5d,50').ok, true);
    assert.equal(profile.write(profile.projectFile(d), 'branch.theme', 'feat/x@2026-11-30').ok, true);
    const got = profile.read(d, null);
    assert.deepEqual(profile.parseBranchLimit(got.values['branch.limit']), { days: 5, commits: 50 });
    assert.deepEqual(profile.parseBranchTheme(got.values['branch.theme']), [{ branch: 'feat/x', due: '2026-11-30' }]);
});

test('branch.limit defaults to 3d,100 and branch.theme to unset; both are free text, off the wizard', () => {
    const got = profile.read(tmp('fankeel-profile-branch-'), null);
    assert.equal(got.values['branch.limit'], '3d,100');
    assert.equal(got.sources['branch.limit'], 'builtin');
    assert.equal(got.values['branch.theme'] ?? null, null);
    for (const k of ['branch.limit', 'branch.theme']) {
        const spec = profile.KEYS[k];
        assert.deepEqual(spec.values, [], k);
        assert.ok(spec.free && spec.desc && !spec.desc.includes('\n'), k);
        assert.equal(Object.keys(profile.WIZARD_KEYS).includes(k), false, k);
    }
    assert.equal(profile.KEYS['branch.limit'].free, '`<天>d,<筆>`，例如 `3d,100`，先到先算');
    assert.equal(profile.KEYS['branch.theme'].free, '逗號分隔的 `<分支>@<YYYY-MM-DD>`，例如 `feat/role-workbench@2026-11-30`');
});

// docs/90-agent/plans/2026-11-16-branch-gap-design.md §3: `stay` — left on the
// branch — is what happened, like `direct`, not an answer land.integration holds.
test('suggest leaves stay land records out of land.integration, like direct', () => {
    const d = tmp('fankeel-profile-branch-');
    const g = (...a) => execFileSync('git', a, { cwd: d, stdio: 'ignore' });
    g('init', '-q', '-b', 'main');
    g('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'init');
    const sessions = path.join(d, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    const write = (n, integration) => fs.writeFileSync(path.join(sessions, '11111111-0000-4000-8000-00000000000' + n + '.json'), JSON.stringify({
        task: 't', active: false, started: new Date().toISOString(), updated: new Date().toISOString(),
        land: { integration, at: new Date().toISOString() },
    }));
    for (const n of [1, 2, 3]) write(n, 'stay');
    const three = profile.suggest(d, d);
    assert.equal(three.values['land.integration'], undefined);
    assert.equal(three.evidence.some((e) => e.startsWith('land records:')), false);
    for (const n of [4, 5, 6]) write(n, 'keep');
    const six = profile.suggest(d, d);
    assert.equal(six.values['land.integration'], 'keep');
    assert.ok(six.evidence.includes('land records: 3 keep'), six.evidence.join(' | '));
});

// docs/90-agent/plans/2026-11-16-branch-gap-design.md §3 第六點: off the base
// branch with no worktree the profile's land answer does not stand — land asks.
test('landClause with a land answer still asks off the base branch with no worktree', () => {
    assert.equal(profile.landClause({ 'land.integration': 'merge', 'land.push': false }),
        'profile: land merge, no push — do that, say so, skip the menu, except off the base branch with no worktree: ask');
    assert.equal(profile.landClause({ 'land.push': true }),
        'profile: land push — do that, say so, skip the menu, except off the base branch with no worktree: ask');
    assert.equal(profile.landClause({}), 'no land answer in the profile: open the menu');
    assert.equal(profile.landClause(null), 'no land answer in the profile: open the menu');
});
