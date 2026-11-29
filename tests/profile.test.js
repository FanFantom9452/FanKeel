'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');
const repos = require('./helpers/repo.js');

const dir = () => tmp('fankeel-profile-');

test('project beats machine beats builtin, per key', () => {
    const d = dir();
    const cfg = path.join(d, 'cfg');
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(profile.projectFile(d), JSON.stringify({ 'land.push': false }));
    fs.writeFileSync(profile.machineFile(cfg), JSON.stringify({ 'land.push': true, 'land.integration': 'merge', guard: 'deny' }));
    const { values, sources, unreadable } = profile.read(d, cfg);
    assert.equal(values['land.push'], false);
    assert.equal(sources['land.push'], 'project');
    assert.equal(values['land.integration'], 'merge');
    assert.equal(sources['land.integration'], 'machine');
    assert.equal(values.guard, 'deny');
    assert.equal(values['judge.model'], 'fable');
    assert.equal(sources['judge.model'], 'builtin');
    assert.equal(values['land.archivePlan'], undefined);
    assert.deepEqual(unreadable, []);
});

test('a leading UTF-8 BOM does not make the file unreadable', () => {
    const d = dir();
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    fs.writeFileSync(profile.projectFile(d), '﻿' + JSON.stringify({ guard: 'deny' }));
    const { values, unreadable } = profile.read(d, null);
    assert.equal(values.guard, 'deny');
    assert.deepEqual(unreadable, []);
});

test('no files at all is the builtins, and a file that does not parse is named', () => {
    const d = dir();
    const none = profile.read(d, path.join(d, 'cfg'));
    assert.equal(none.values.guard, 'ask');
    assert.equal(none.values['land.integration'], undefined);
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    fs.writeFileSync(profile.projectFile(d), '{ not json');
    const bad = profile.read(d, null);
    assert.deepEqual(bad.unreadable, [profile.projectFile(d)]);
    assert.equal(bad.values.guard, 'ask');
});

test('write refuses an unknown key and an unknown value, and merges into the file', () => {
    const d = dir();
    const file = profile.projectFile(d);
    assert.equal(profile.write(file, 'colour', 'blue').ok, false);
    assert.match(profile.write(file, 'guard', 'maybe').reason, /guard is one of/);
    assert.equal(profile.write(file, 'land.push', 'false').ok, true);
    assert.equal(profile.write(file, 'guard', 'deny').ok, true);
    assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { 'land.push': false, guard: 'deny' });
});

test('suggest reads three local merges and no remote as merge, no push, and writes nothing @slow', () => {
    const d = dir();
    const g = (...a) => execFileSync('git', a, { cwd: d, stdio: 'ignore' });
    repos.init(d, { commit: 'init' });
    for (let i = 0; i < 3; i++) {
        g('checkout', '-q', '-b', 'f' + i);
        g('-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '--allow-empty', '-m', 'work ' + i);
        g('checkout', '-q', 'main');
        g('-c', 'user.name=t', '-c', 'user.email=t@t', 'merge', '-q', '--no-ff', '-m', 'merge: f' + i, 'f' + i);
    }
    const out = profile.suggest(d);
    assert.equal(out.values['land.integration'], 'merge');
    assert.equal(out.values['land.push'], false);
    assert.match(out.evidence[0], /3 local, 0 pull request/);
    assert.equal(fs.existsSync(profile.projectFile(d)), false);
});

test('the two injected strings', () => {
    assert.match(profile.landClause({}), /no land answer/);
    assert.equal(profile.landClause({ 'land.integration': 'merge', 'land.push': false }),
        'profile: land merge, no push — do that, say so, skip the menu, except off the base branch with no worktree: ask');
    const s = profile.summary({ 'land.integration': 'merge', 'land.push': false, guard: 'ask', 'judge.model': 'opus' },
        { 'land.integration': 'project', 'land.push': 'project', guard: 'builtin', 'judge.model': 'machine' });
    assert.equal(s, 'land merge, no push · judge.model opus (machine)');
    assert.equal(profile.summary({ guard: 'ask' }, { guard: 'builtin' }), '');
});

test('judge.enabled is gone; judge.model stays', () => {
    const { values } = profile.read(dir(), null);
    assert.equal(values['judge.enabled'], undefined);
    assert.equal(values['judge.model'], 'fable');
});

test('design.mockup is both the switch and the model', () => {
    const d = dir();
    const cfg = path.join(d, 'cfg');
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    // The builtin is the off position, and it survives read() as a boolean.
    const off = profile.read(d, cfg);
    assert.equal(off.values['design.mockup'], false);
    assert.equal(off.sources['design.mockup'], 'builtin');
    // A model name is the on position, and it is the value the rule names.
    fs.writeFileSync(profile.projectFile(d), JSON.stringify({ 'design.mockup': 'opus' }));
    const on = profile.read(d, cfg);
    assert.equal(on.values['design.mockup'], 'opus');
    assert.equal(on.sources['design.mockup'], 'project');
    // Anything outside the four is refused, not silently taken.
    fs.writeFileSync(profile.projectFile(d), JSON.stringify({ 'design.mockup': 'off' }));
    assert.equal(profile.read(d, cfg).values['design.mockup'], false);
});

test('summary names design.mockup once somebody sets it', () => {
    const values = { 'design.mockup': 'opus' };
    const sources = { 'design.mockup': 'project' };
    assert.match(profile.summary(values, sources), /design\.mockup opus/);
    assert.equal(profile.summary({ 'design.mockup': false }, { 'design.mockup': 'builtin' }), '');
});

test('design.skill is one of the six design skills; unset carries no source', () => {
    const d = dir();
    const cfg = path.join(d, 'cfg');
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    // builtin is null: unset is absent from both values and sources, not a fourth state.
    const off = profile.read(d, cfg);
    assert.equal(off.values['design.skill'], undefined);
    assert.equal(off.sources['design.skill'], undefined);
    fs.writeFileSync(profile.projectFile(d), JSON.stringify({ 'design.skill': 'frontend-design:frontend-design' }));
    const on = profile.read(d, cfg);
    assert.deepEqual(on.values['design.skill'], ['frontend-design:frontend-design']);
    assert.equal(on.sources['design.skill'], 'project');
    // Anything outside the six is refused, not silently taken.
    fs.writeFileSync(profile.projectFile(d), JSON.stringify({ 'design.skill': 'made-up:skill' }));
    assert.equal(profile.read(d, cfg).values['design.skill'], undefined);
});

test('summary names design.skill once somebody sets it', () => {
    const values = { 'design.skill': 'impeccable:impeccable' };
    const sources = { 'design.skill': 'project' };
    assert.match(profile.summary(values, sources), /design\.skill impeccable:impeccable/);
    assert.equal(profile.summary({}, {}), '');
});

test('mockupClause reads as the rule did before design.skill existed, unset; names the skill, set', () => {
    assert.equal(profile.mockupClause({}),
        'under `.fankeel/build/`, path on `spec:` — the gate approves the page, not the paragraph.');
    assert.equal(profile.mockupClause({ 'design.skill': 'impeccable:impeccable' }),
        'naming `impeccable:impeccable`, under `.fankeel/build/`, path on `spec:`.');
});

test('mockupClause set branch still carries the build path and names the skill', () => {
    const set = profile.mockupClause({ 'design.skill': 'impeccable:impeccable' });
    assert.match(set, /`\.fankeel\/build\/`/, 'the set branch dropped the output location the unset branch keeps');
    assert.match(set, /impeccable:impeccable/, 'the set branch must still name the picked skill');
});

test('class.default is a class name, and stays out of summary', () => {
    const d = dir();
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    fs.writeFileSync(profile.projectFile(d), JSON.stringify({ 'class.default': 'bounded' }));
    const { values, sources } = profile.read(d, null);
    assert.equal(values['class.default'], 'bounded');
    assert.equal(sources['class.default'], 'project');
    assert.equal(profile.write(profile.projectFile(d), 'class.default', 'orbital').ok, false);
    assert.equal(profile.summary(values, sources).includes('class.default'), false);
});

test('suggest also counts this registry\'s own land records for the same project', () => {
    const d = dir();
    const g = (...a) => execFileSync('git', a, { cwd: d, stdio: 'ignore' });
    repos.init(d, { commit: 'init' });
    const sessions = path.join(d, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    const write = (id, integration) => fs.writeFileSync(path.join(sessions, id + '.json'), JSON.stringify({
        task: 't', active: false, started: new Date().toISOString(), updated: new Date().toISOString(),
        land: { integration, at: new Date().toISOString() },
    }));
    write('11111111-0000-4000-8000-000000000001', 'pr');
    write('11111111-0000-4000-8000-000000000002', 'pr');
    write('11111111-0000-4000-8000-000000000003', 'pr');
    const out = profile.suggest(d, d);
    assert.equal(out.values['land.integration'], 'pr');
    assert.ok(out.evidence.some((e) => e.startsWith('land records:') && /3 pr/.test(e)));
});

// docs/90-agent/plans/2026-10-10-workflow-gaps-design.md §5: `direct` is what
// happened, not an answer land.integration can hold.
test('suggest leaves direct land records out of land.integration @slow', () => {
    const d = dir();
    const g = (...a) => execFileSync('git', a, { cwd: d, stdio: 'ignore' });
    repos.init(d, { commit: 'init' });
    const sessions = path.join(d, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    const write = (n, integration) => fs.writeFileSync(path.join(sessions, '11111111-0000-4000-8000-00000000000' + n + '.json'), JSON.stringify({
        task: 't', active: false, started: new Date().toISOString(), updated: new Date().toISOString(),
        land: { integration, at: new Date().toISOString() },
    }));
    for (const n of [1, 2, 3]) write(n, 'direct');
    const three = profile.suggest(d, d);
    assert.equal(three.values['land.integration'], undefined);
    assert.equal(three.evidence.some((e) => e.startsWith('land records:')), false);
    for (const n of [4, 5]) write(n, 'keep');
    assert.equal(profile.suggest(d, d).values['land.integration'], undefined, 'two keeps beside three directs are still two');
    write(6, 'keep');
    const six = profile.suggest(d, d);
    assert.equal(six.values['land.integration'], 'keep');
    assert.ok(six.evidence.includes('land records: 3 keep'), six.evidence.join(' | '));
});

test('suggest with no second argument behaves exactly as before', () => {
    const d = dir();
    const out = profile.suggest(d);
    assert.equal(out.evidence[0], 'not a git repository, or git is not on PATH');
});

test('station.hide refuses an illegal value and accepts true', () => {
    const d = dir();
    const file = profile.projectFile(d);
    assert.equal(profile.write(file, 'station.hide', 'maybe').ok, false);
    assert.equal(profile.write(file, 'station.hide', 'true').ok, true);
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8'))['station.hide'], true);
});

// `stage.agents` used to be a plain boolean; it is an array of controlled
// stage names now, so its builtin off position is `[]` rather than `false`,
// and `true` still normalizes to `['survey']` — every doc and the A/B mean
// survey by `true`, so that backward-compatible reading has to survive.
test('stage.agents is [] unless a profile turns it on; true still means survey alone', () => {
    const projectRoot = tmp('fankeel-profile-agents-');
    const cfg = tmp('fankeel-profile-cfg-');
    assert.deepEqual(profile.read(projectRoot, cfg).values['stage.agents'], []);
    fs.mkdirSync(path.join(projectRoot, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(projectRoot, '.fankeel', 'profile.json'), JSON.stringify({ 'stage.agents': 'true' }));
    assert.deepEqual(profile.read(projectRoot, cfg).values['stage.agents'], ['survey']);
});

// The row this task adds: `all`, and a comma list of stages normalized to
// `lib/stages.js`'s own order regardless of what order or how many repeats
// arrived, so two profiles naming the same set always compare equal.
test('stage.agents accepts a comma list of stages, normalized to canonical order and deduped', () => {
    const d = dir();
    const file = profile.projectFile(d);
    const out = profile.write(file, 'stage.agents', 'verify,survey,build,survey');
    assert.equal(out.ok, true);
    assert.deepEqual(out.value, ['survey', 'build', 'verify']);
    assert.deepEqual(profile.read(d, null).values['stage.agents'], ['survey', 'build', 'verify']);
});

test('stage.agents all is every canonical stage, reused from lib/stages.js rather than retyped', () => {
    const { FULL_ROUTE } = require('../lib/stages.js');
    const d = dir();
    const out = profile.write(profile.projectFile(d), 'stage.agents', 'all');
    assert.equal(out.ok, true);
    assert.deepEqual(out.value, FULL_ROUTE);
});

test('stage.agents rejects an unknown stage name in the same error shape as any other bad value', () => {
    const d = dir();
    // The exact shape every other bad value in this file returns —
    // `key + ' is one of: ' + values.join(', ')`, which the `guard` test a
    // few lines up pins with `/guard is one of/` — not a message naming the
    // bad token, which none of this file's other refusals do either.
    const EXPECTED = 'stage.agents is one of: false, true, all, or a comma-separated list of: survey, design, plan, build, verify, audit, land';
    const unknown = profile.write(profile.projectFile(d), 'stage.agents', 'survey,orbital');
    assert.equal(unknown.ok, false);
    assert.equal(unknown.reason, EXPECTED);

    // A comma list with nothing left after trimming empty pieces shares the
    // same refusal rather than a shape of its own.
    const empty = profile.write(profile.projectFile(d), 'stage.agents', ',,,');
    assert.equal(empty.ok, false);
    assert.equal(empty.reason, EXPECTED);
});

test('dispatch.floor and judge.model accept haiku as a cheap judge', () => {
    assert.equal(profile.write(profile.projectFile(dir()), 'dispatch.floor', 'haiku').ok, true);
    assert.equal(profile.write(profile.projectFile(dir()), 'judge.model', 'haiku').ok, true);
});

test('parseValue is exported, and false/true are the array stage.agents means them as', () => {
    assert.deepEqual(profile.parseValue('stage.agents', 'false').value, []);
    assert.deepEqual(profile.parseValue('stage.agents', 'true').value, ['survey']);
});

test('every key carries a one-line description', () => {
    for (const [key, spec] of Object.entries(profile.KEYS)) {
        assert.equal(typeof spec.desc, 'string', key);
        assert.ok(spec.desc.length > 0 && !spec.desc.includes('\n'), key + ' needs a one-line desc');
    }
});

test('model.lang is one line of free text, kept as written, and not a wizard key', () => {
    assert.equal(profile.parseValue('model.lang', ' 繁體中文 ').value, '繁體中文');
    assert.ok(profile.parseValue('model.lang', '').error);
    assert.ok(profile.parseValue('model.lang', 'a\nb').error);
    assert.equal(profile.KEYS['model.lang'].values.length, 0);
    assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, 'model.lang'), false);
    assert.equal(Object.prototype.hasOwnProperty.call(profile.KEYS, 'language'), false);
});

test('profile set language is refused, naming model.lang', () => {
    const out = profile.write(profile.projectFile(dir()), 'language', '繁體中文');
    assert.equal(out.ok, false);
    assert.match(out.reason, /model\.lang/);
});

test('a file that still says language is read as model.lang, and model.lang wins where a file has both', () => {
    const d = dir();
    const cfg = path.join(d, 'cfg');
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(cfg, 'fankeel'), { recursive: true });
    fs.writeFileSync(profile.machineFile(cfg), JSON.stringify({ language: 'English' }));
    let got = profile.read(d, cfg);
    assert.equal(got.values['model.lang'], 'English');
    assert.equal(got.sources['model.lang'], 'machine');
    assert.equal(got.values.language, undefined);
    fs.writeFileSync(profile.projectFile(d), JSON.stringify({ language: '繁體中文', 'model.lang': '日本語' }));
    got = profile.read(d, cfg);
    assert.equal(got.values['model.lang'], '日本語');
    assert.equal(got.sources['model.lang'], 'project');
});

test('ui.lang is zh or en, unset by default, and a wizard key', () => {
    assert.deepEqual(profile.KEYS['ui.lang'].values, ['zh', 'en']);
    assert.equal(profile.KEYS['ui.lang'].builtin, null);
    assert.equal(profile.parseValue('ui.lang', 'EN').value, 'en');
    assert.ok(profile.parseValue('ui.lang', 'fr').error);
    assert.ok(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, 'ui.lang'));
    const cfg = path.join(dir(), 'cfg');
    assert.equal(profile.read(null, cfg).values['ui.lang'], undefined);
    assert.equal(profile.write(profile.machineFile(cfg), 'ui.lang', 'en').ok, true);
    assert.equal(profile.read(null, cfg).values['ui.lang'], 'en');
});

test('pane.lang is zh, en or both, unset by default, machine file only', () => {
    assert.deepEqual(profile.KEYS['pane.lang'].values, ['zh', 'en', 'both']);
    assert.equal(profile.KEYS['pane.lang'].builtin, null);
    assert.equal(profile.parseValue('pane.lang', 'BOTH').value, 'both');
    assert.ok(profile.parseValue('pane.lang', 'fr').error);
    const d = dir();
    const cfg = path.join(d, 'cfg');
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    fs.writeFileSync(profile.projectFile(d), JSON.stringify({ 'pane.lang': 'en' }));
    assert.equal(profile.read(d, cfg).values['pane.lang'], undefined);
    assert.equal(profile.write(profile.projectFile(d), 'pane.lang', 'en').ok, false);
    assert.equal(profile.write(profile.machineFile(cfg), 'pane.lang', 'both').ok, true);
    assert.equal(profile.read(d, cfg).values['pane.lang'], 'both');
});

test('ui.lang in a project file is ignored: only the machine file sets it', () => {
    const d = dir();
    const cfg = path.join(d, 'cfg');
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    fs.writeFileSync(profile.projectFile(d), JSON.stringify({ 'ui.lang': 'en' }));
    assert.equal(profile.read(d, cfg).values['ui.lang'], undefined);
    assert.equal(profile.write(profile.machineFile(cfg), 'ui.lang', 'zh').ok, true);
    const got = profile.read(d, cfg);
    assert.equal(got.values['ui.lang'], 'zh');
    assert.equal(got.sources['ui.lang'], 'machine');
});

test('a preset only sets keys that exist, to values the table accepts', () => {
    assert.deepEqual(Object.keys(profile.PRESETS), ['manual', 'balanced', 'lean']);
    for (const [id, preset] of Object.entries(profile.PRESETS)) {
        assert.ok(preset.label && preset.blurb, id + ' needs a label and a blurb');
        for (const [key, value] of Object.entries(preset.set)) {
            assert.ok(profile.KEYS[key], id + ' sets an unknown key: ' + key);
            if (value !== null) assert.ok(!profile.parseValue(key, value).error, id + ' sets ' + key + ' to a value the table refuses: ' + value);
        }
    }
});

test('unset removes one key from one file and leaves the rest', () => {
    const file = path.join(dir(), 'profile.json');
    profile.write(file, 'land.push', 'false');
    profile.write(file, 'guard', 'deny');
    assert.equal(profile.unset(file, 'land.push').ok, true);
    assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { guard: 'deny' });
    assert.equal(profile.unset(file, 'class.default').ok, true, 'a key that is not there is not an error');
    assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), { guard: 'deny' });
});

test('unset never creates a file, refuses an unknown key, and names a file that does not parse', () => {
    const file = path.join(dir(), 'profile.json');
    assert.equal(profile.unset(file, 'land.push').ok, true);
    assert.equal(fs.existsSync(file), false);
    assert.equal(profile.unset(file, 'nope').ok, false);
    fs.writeFileSync(file, '{ not json');
    assert.equal(profile.unset(file, 'land.push').ok, false);
});

test('display is the one text a value prints as', () => {
    assert.equal(profile.display(undefined), '(ask)');
    assert.equal(profile.display([]), 'false');
    assert.equal(profile.display(['survey', 'build', 'verify']), 'survey,build,verify');
    assert.equal(profile.display(false), 'false');
    assert.equal(profile.display('merge'), 'merge');
});

test('showLines pads each column to its longest cell and ends every line with the description', () => {
    const lines = profile.showLines({ 'stage.agents': ['survey', 'build', 'verify'], guard: 'ask' }, { 'stage.agents': 'project', guard: 'builtin' });
    const keys = Object.keys(profile.KEYS);
    assert.equal(lines.length, keys.length);
    const agents = lines[keys.indexOf('stage.agents')];
    const wideKey = Math.max(...keys.map((k) => k.length));
    assert.ok(agents.startsWith('  ' + 'stage.agents'.padEnd(wideKey) + '  survey,build,verify  project  '), 'each column is as wide as its longest cell: ' + JSON.stringify(agents));
    assert.ok(agents.endsWith(profile.KEYS['stage.agents'].desc));
    const starts = new Set(lines.map((l, i) => l.length - profile.KEYS[keys[i]].desc.length));
    assert.equal(starts.size, 1, 'every description starts in the same column');
});

test('the three presets set exactly what the design says, and null is what clears', () => {
    assert.deepEqual(profile.PRESETS.manual.set, {
        'land.integration': null, 'land.push': null, 'land.archivePlan': null, 'class.default': null, guard: 'ask', 'stage.agents': 'false',
    });
    const habit = { 'land.integration': 'merge', 'land.push': 'false', 'land.archivePlan': 'true', guard: 'ask' };
    assert.deepEqual(profile.PRESETS.balanced.set, Object.assign({}, habit, { 'stage.agents': 'survey,build,verify', 'compact.at': '350000' }));
    assert.deepEqual(profile.PRESETS.lean.set, Object.assign({}, habit, { 'stage.agents': 'all', 'compact.at': '350000' }));
    assert.equal('compact.at' in profile.PRESETS.manual.set, false, 'manual leaves compact.at to the init question');
    assert.equal('class.default' in profile.PRESETS.balanced.set, false, 'balanced leaves class.default untouched');
});

test('profileFor reads the project the session names, else the registry root', () => {
    const d = dir();
    const cfg = path.join(d, 'cfg');
    fs.mkdirSync(path.join(d, 'app', '.fankeel'), { recursive: true });
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    fs.writeFileSync(profile.projectFile(path.join(d, 'app')), JSON.stringify({ guard: 'deny' }));
    fs.writeFileSync(profile.projectFile(d), JSON.stringify({ guard: 'off' }));
    assert.equal(profile.profileFor(d, { project: 'app', configDir: cfg }).values.guard, 'deny');
    assert.equal(profile.profileFor(d, { configDir: cfg }).values.guard, 'off');
    assert.equal(profile.profileFor(d, { project: 'gone', configDir: cfg }).values.guard, 'off', 'a project directory that is not there falls back to the root');
    assert.throws(() => profile.profileFor(d, { configDir: 123 }), 'a configDir that is not a string still throws, for the hook to catch');
});

test('gate.station is off or whole seconds from 1 to 600, off by default', () => {
    assert.deepEqual(profile.parseValue('gate.station', 'off'), { value: 'off' });
    assert.deepEqual(profile.parseValue('gate.station', '60'), { value: 60 });
    assert.deepEqual(profile.parseValue('gate.station', 90), { value: 90 });
    for (const bad of ['0', '601', '1.5', 'soon']) {
        assert.match(profile.parseValue('gate.station', bad).error, /gate\.station is off or a number of seconds from 1 to 600/, bad);
    }
    const d = dir();
    assert.equal(profile.read(d, null).values['gate.station'], 'off');
    assert.equal(profile.read(d, null).sources['gate.station'], 'builtin');
});

test('station.link is false or a stage list in canonical order, every hand-off stage by default, and not a wizard key', () => {
    assert.deepEqual(profile.parseValue('station.link', 'land, survey ,plan,plan').value, ['survey', 'plan', 'land']);
    assert.deepEqual(profile.parseValue('station.link', 'false').value, []);
    assert.deepEqual(profile.parseValue('station.link', '').value, []);
    assert.match(profile.parseValue('station.link', 'survey,deploy').error, /^station\.link is false or a comma-separated list of: survey, design, plan, build, verify, audit, land$/);
    const root = tmp('fankeel-link-');
    const { values, sources } = profile.read(root, null);
    assert.deepEqual(values['station.link'], ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land']);
    assert.equal(sources['station.link'], 'builtin');
    assert.equal(profile.display(values['station.link']), 'survey,design,plan,build,verify,audit,land');
    assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, 'station.link'), false);
});

test('dispatch.inflight is a whole number from 1 to 20 or unlimited, 8 by default', () => {
    for (const ok of [1, '6', 20]) assert.deepEqual(profile.parseValue('dispatch.inflight', ok), { value: Number(ok) }, String(ok));
    assert.deepEqual(profile.parseValue('dispatch.inflight', 'unlimited'), { value: 'unlimited' });
    for (const bad of ['0', '21', 'x', '1.5', 'Unlimited']) assert.match(profile.parseValue('dispatch.inflight', bad).error, /dispatch.inflight is a whole number from 1 to 20, or unlimited/, bad);
    assert.equal(profile.inflightOf({}), 8);
    assert.equal(profile.inflightOf({ 'dispatch.inflight': 4 }), 4);
    assert.equal(profile.inflightOf({ 'dispatch.inflight': 'unlimited' }), 19);
    assert.equal(profile.inflightOf({ 'dispatch.inflight': 20 }), 19);
    assert.equal(profile.inflightOf({ 'dispatch.inflight': '20' }), 19);
    const prior = process.env.CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS;
    process.env.CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS = '30';
    try {
        assert.equal(profile.inflightOf({ 'dispatch.inflight': 'unlimited' }), 29);
        assert.equal(profile.inflightOf({ 'dispatch.inflight': 4 }), 4);
    } finally {
        if (prior === undefined) delete process.env.CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS; else process.env.CLAUDE_CODE_MAX_CONCURRENT_SUBAGENTS = prior;
    }
    assert.equal(profile.read(dir(), null).values['dispatch.inflight'], 8);
    assert.ok(profile.WIZARD_KEYS['dispatch.inflight'], 'the wizard still gets the key, as a slider');
});

test('a project profile dispatch.inflight of unlimited reads as unlimited', () => {
    const d = dir();
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    fs.writeFileSync(path.join(d, '.fankeel', 'profile.json'), JSON.stringify({ 'dispatch.inflight': 'unlimited' }));
    assert.equal(profile.read(d, null).values['dispatch.inflight'], 'unlimited');
});

test('a project profile dispatch.inflight, string or number, reads as the number', () => {
    for (const v of ['6', 6]) {
        const d = dir();
        fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
        fs.writeFileSync(path.join(d, '.fankeel', 'profile.json'), JSON.stringify({ 'dispatch.inflight': v }));
        assert.equal(profile.read(d, null).values['dispatch.inflight'], 6, JSON.stringify(v));
    }
});

test('compact.at is 350000, 450000, 600000, 1000000 or off, 350000 by default', () => {
    for (const ok of ['350000', '450000', '600000', '1000000', 'off']) assert.deepEqual(profile.parseValue('compact.at', ok), { value: ok }, ok);
    for (const bad of ['0', '400000', 'on', '']) assert.match(profile.parseValue('compact.at', bad).error, /compact\.at is one of/, bad);
    const r = profile.read(dir(), null);
    assert.equal(r.values['compact.at'], '350000');
    assert.equal(r.sources['compact.at'], 'builtin');
});

test('prompt.all and prompt.<stage> take one line of free text, 1 to 200 characters, case kept', () => {
    const { FULL_ROUTE } = require('../lib/stages.js');
    assert.deepEqual(Object.keys(profile.KEYS).filter((k) => k.startsWith('prompt.')), ['prompt.all', ...FULL_ROUTE.map((s) => 'prompt.' + s)]);
    assert.equal(profile.parseValue('prompt.all', '  Use British spelling  ').value, 'Use British spelling');
    assert.equal(profile.parseValue('prompt.verify', '用繁體中文回答').value, '用繁體中文回答');
    assert.equal(profile.parseValue('prompt.all', 'x'.repeat(200)).value.length, 200);
    for (const bad of ['', '   ', 'two\nlines', 'x'.repeat(201)]) {
        assert.ok(profile.parseValue('prompt.all', bad).error, JSON.stringify(bad.slice(0, 20)));
    }
    const d = dir();
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    profile.write(profile.projectFile(d), 'prompt.verify', 'Run the suite first');
    assert.equal(profile.read(d, null).values['prompt.verify'], 'Run the suite first');
});

test('the station wizard gets every key that offers a choice: not the prompts, not security.local', () => {
    const wizard = Object.keys(profile.WIZARD_KEYS);
    assert.ok(!wizard.some((k) => k.startsWith('prompt.')));
    assert.ok(!wizard.includes('security.local'));
    // `prose.style` and `ui.files.mode` offer a choice but are added
    // after the literal, off the wizard: `task.js profile set` prints what
    // prose.style's rules cost, and the station picks ui.files.mode itself.
    assert.deepEqual(wizard, Object.keys(profile.KEYS).filter((k) => (profile.KEYS[k].values.length > 0 || profile.KEYS[k].slider) && !['prose.style', 'ui.files.mode', 'foreign.mode', 'foreign.via'].includes(k)));
});

// docs/plans/2026-09-24-todo-clear.md, "起草時查到": the printed N is
// estimateTokens of the line as injected, newline and `  - ` included, and the
// whole block grows by N or N-1 — estimateTokens rounds each call's ASCII up
// to a quarter, so two calls on overlapping text can differ by one.
test('profile set prompt.* prints what the line costs a turn and each stage\'s room under the cap', () => {
    const { estimateTokens } = require('../scripts/input-check.js');
    const { render } = require('../lib/render.js');
    const d = dir();
    const cfg = path.join(d, 'cfg');
    const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
    const run = (...args) => execFileSync(process.execPath, [TASK, ...args, '--root', d, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
    const sentence = '用繁體中文回答';
    const out = run('profile', 'set', 'prompt.all', sentence);
    const n = Number(/^\+~(\d+) tok\/輪/m.exec(out)[1]);
    assert.equal(n, estimateTokens('\n  - ' + sentence), 'the printed figure is estimateTokens of the injected line');
    const mine = { sessionId: 'aaaaaaaa-0000-4000-8000-000000000001', data: { task: 't', stage: 'survey', active: true } };
    const at = (values) => render({ mine, others: [], now: Date.now(), profile: { values, sources: {}, unreadable: [] } });
    const grew = estimateTokens(at({ 'prompt.all': sentence })) - estimateTokens(at({}));
    assert.ok(grew === n || grew === n - 1, 'the block grew by ' + grew + ' tok against ' + n + ' printed');
    const roomLine = /^room under 2990: (.*)$/m.exec(out)[1];
    assert.match(out, /^room under 2990: survey -?\d+ · design -?\d+ · plan -?\d+ · build -?\d+ · verify -?\d+ · audit -?\d+ · land -?\d+$/m);
    const room = Object.fromEntries(roomLine.split(' · ').map((p) => p.split(' ')).map(([s, r]) => [s, Number(r)]));
    for (const s of ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land']) {
        // survey floor -90: raised by the considerations row (11-06 patrol), then the scale: template line (11-24, -80 measured; user-approved) dates from the 2640-character cap; BLOCK_CAP in lib/render.js is 2990 bytes now, the sum of the three parts
        assert.ok(room[s] > (s === 'survey' ? -90 : 0), s + ' stays under the cap: ' + roomLine);
    }
    assert.equal(run('profile', 'set', 'guard', 'deny').trim().split('\n').length, 1, 'a key that is not a prompt prints the one line it always did');
});

test('profile set prompt.all names every stage it pushes over the cap, and still writes it', () => {
    const d = dir();
    const cfg = path.join(d, 'cfg');
    const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
    // One sentence is capped at 200 characters and every stage now keeps more than
    // that under the cap, so the stage is first given its own 200-character sentence.
    const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg });
    execFileSync(process.execPath, [TASK, 'profile', 'set', 'prompt.survey', 'y'.repeat(200), '--root', d, '--claude-dir', cfg], { encoding: 'utf8', env });
    const out = execFileSync(process.execPath, [TASK, 'profile', 'set', 'prompt.all', 'x'.repeat(200), '--root', d, '--claude-dir', cfg], { encoding: 'utf8', env });
    const room = /^room under 2990: (.*)$/m.exec(out)[1].split(' · ').map((p) => p.split(' '));
    const over = room.filter(([, r]) => Number(r) <= 0).map(([s]) => s);
    assert.ok(over.length > 0, 'two 200-character sentences on the stage with the least room: ' + out);
    assert.match(out, new RegExp('^over the cap: ' + over.join(', ') + ' — set anyway', 'm'));
    assert.equal(JSON.parse(fs.readFileSync(profile.projectFile(d), 'utf8'))['prompt.all'], 'x'.repeat(200));
});

// docs/plans/2026-09-26-three-ready.md Task 2: an ollama model name, or false.
test('security.local takes an ollama model name or false, and profile set accepts qwen3:14b', () => {
    assert.equal(profile.parseValue('security.local', ' qwen3:14b ').value, 'qwen3:14b');
    assert.equal(profile.parseValue('security.local', 'library/llama3.1:8b-instruct-q4_K_M').value, 'library/llama3.1:8b-instruct-q4_K_M');
    assert.equal(profile.parseValue('security.local', 'false').value, false);
    for (const bad of ['', 'two words', '-rm', 'a;b', 'x'.repeat(101)]) {
        assert.ok(profile.parseValue('security.local', bad).error, JSON.stringify(bad.slice(0, 20)));
    }
    const d = dir();
    const cfg = path.join(d, 'cfg');
    const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
    const out = execFileSync(process.execPath, [TASK, 'profile', 'set', 'security.local', 'qwen3:14b', '--root', d, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
    assert.match(out, /security\.local = qwen3:14b/);
    assert.equal(profile.read(d, null).values['security.local'], 'qwen3:14b');
    assert.equal(profile.read(dir(), null).values['security.local'], undefined, 'unset by default');
});

// docs/plans/2026-09-26-ready-five-design.md §3: both refused before this.
test('design.mockup takes auto, and design.skill takes a list — a string still reads as a list of one', () => {
    assert.deepEqual(profile.parseValue('design.mockup', 'auto'), { value: 'auto' });
    assert.deepEqual(profile.parseValue('design.skill', ['impeccable:impeccable', 'frontend-design:frontend-design']),
        { value: ['frontend-design:frontend-design', 'impeccable:impeccable'] });
    assert.deepEqual(profile.parseValue('design.skill', 'impeccable:impeccable'), { value: ['impeccable:impeccable'] });
    assert.deepEqual(profile.parseValue('design.skill', 'impeccable:impeccable,taste-skill:soft-skill'),
        { value: ['taste-skill:soft-skill', 'impeccable:impeccable'] });
    assert.match(profile.parseValue('design.skill', ['impeccable:impeccable', 'nope:nope']).error, /^design\.skill is one or more of: /);
    assert.match(profile.parseValue('design.skill', []).error, /^design\.skill is one or more of: /);
    const d = dir();
    const cfg = path.join(d, 'cfg');
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    fs.writeFileSync(profile.projectFile(d), JSON.stringify({ 'design.mockup': 'auto', 'design.skill': ['impeccable:impeccable', 'frontend-design:frontend-design'] }));
    const got = profile.read(d, cfg);
    assert.equal(got.values['design.mockup'], 'auto');
    assert.deepEqual(got.values['design.skill'], ['frontend-design:frontend-design', 'impeccable:impeccable']);
});

// docs/99-archive/2026-11-19-design-entry-gate-design.md §7: auto still
// asks gate A; it only skips the questions after it and opens the page.
test('the mockup clause names every listed skill, and auto still goes through gate A before it opens the page', () => {
    assert.equal(profile.mockupClause({ 'design.skill': ['frontend-design:frontend-design', 'impeccable:impeccable'] }),
        'naming `frontend-design:frontend-design`, `impeccable:impeccable`, under `.fankeel/build/`, path on `spec:`.');
    assert.equal(profile.mockupClause({ 'design.mockup': 'auto' }),
        'after gate A, then `tune.js serve` opened; under `.fankeel/build/`, path on `spec:`.');
    assert.equal(profile.mockupClause({ 'design.mockup': 'auto', 'design.skill': ['impeccable:impeccable'] }),
        'after gate A, then `tune.js serve` opened; naming `impeccable:impeccable`, under `.fankeel/build/`, path on `spec:`.');
    for (const values of [{ 'design.mockup': 'auto' }, { 'design.mockup': 'auto', 'design.skill': ['impeccable:impeccable'] }]) {
        assert.equal(/unasked/.test(profile.mockupClause(values)), false, 'auto no longer skips the entry gate');
    }
    assert.equal(profile.mockupClause({}), 'under `.fankeel/build/`, path on `spec:` — the gate approves the page, not the paragraph.');
    assert.doesNotMatch(profile.KEYS['design.mockup'].desc, /不問就畫/);
    assert.match(profile.KEYS['design.mockup'].desc, /關卡 A/);
});

// Same spec, Success criteria 3. Measured at e2d4bfa37: bounded design with
// auto was 2662, over BLOCK_CAP; the shorter head brings it to 2631.
test('a design block with design.mockup auto has no unasked and stays under BLOCK_CAP, bounded and architectural', () => {
    const { render, sizeAtReference, BLOCK_CAP } = require('../lib/render.js');
    const NOW = Date.parse('2026-08-21T12:00:00.000Z');
    const ago = (ms) => new Date(NOW - ms).toISOString();
    const values = { 'land.integration': 'merge', 'land.push': false, 'land.archivePlan': true, guard: 'ask', 'dispatch.floor': 'sonnet', 'judge.model': 'fable', 'design.mockup': 'auto' };
    const routes = {
        bounded: ['survey', 'design', 'build', 'verify', 'land'],
        architectural: ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'],
    };
    for (const [cls, route] of Object.entries(routes)) {
        const mine = { sessionId: 'aaaaaaaa-0000-4000-8000-000000000001', data: { task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage: 'design', class: cls, route, active: true, started: ago(2 * 3600e3), updated: ago(60e3) } };
        const out = render({ mine, others: [], now: NOW, profile: { values, sources: {}, unreadable: [] } });
        assert.ok(out.includes(profile.mockupClause(values)), cls + ': the auto clause is in the block being measured');
        assert.equal(/unasked/.test(out), false, cls + ': the design block still says unasked');
        const size = sizeAtReference(out);
        assert.ok(size < BLOCK_CAP, cls + ' design block with design.mockup auto is ' + size + ' chars, cap ' + BLOCK_CAP);
    }
});

// docs/90-agent/plans/2026-09-30-init-design.md §2c and §3.
test('init.skip, sensitive.mode and sensitive.review are keys, builtin false, warn and false', () => {
    assert.deepEqual(profile.KEYS['init.skip'].values, ['true', 'false']);
    assert.deepEqual(profile.KEYS['sensitive.mode'].values, ['warn', 'block']);
    assert.deepEqual(profile.KEYS['sensitive.review'].values, ['true', 'false']);
    const { values, sources } = profile.read(dir(), tmp('fankeel-profile-cfg-'));
    assert.equal(values['init.skip'], false);
    assert.equal(values['sensitive.mode'], 'warn');
    assert.equal(values['sensitive.review'], false);
    assert.equal(sources['sensitive.mode'], 'builtin');
    assert.equal(profile.parseValue('sensitive.mode', 'block').value, 'block');
    assert.match(profile.parseValue('sensitive.mode', 'loud').error, /warn, block/);
    assert.equal(profile.parseValue('init.skip', 'true').value, true);
});

test('suggest offers class.default once three class records agree by a majority, and says what it counted @slow', () => {
    const d = dir();
    const g = (...a) => execFileSync('git', a, { cwd: d, stdio: 'ignore' });
    repos.init(d, { commit: 'init' });
    const sessions = path.join(d, '.fankeel', 'sessions');
    fs.mkdirSync(sessions, { recursive: true });
    const write = (n, cls) => fs.writeFileSync(path.join(sessions, '22222222-0000-4000-8000-00000000000' + n + '.json'), JSON.stringify({
        task: 't' + n, class: cls, active: false, started: new Date().toISOString(), updated: new Date().toISOString(),
    }));
    write(1, 'bounded');
    write(2, 'bounded');
    const two = profile.suggest(d, d);
    assert.equal(two.values['class.default'], undefined, 'two records are not enough');
    assert.ok(two.evidence.includes('class records: 2 bounded'), two.evidence.join(' | '));
    write(3, 'bounded');
    write(4, 'architectural');
    const four = profile.suggest(d, d);
    assert.equal(four.values['class.default'], 'bounded');
    assert.ok(four.evidence.includes('class records: 3 bounded, 1 architectural'), four.evidence.join(' | '));
    write(5, 'architectural');
    write(6, 'architectural');
    assert.equal(profile.suggest(d, d).values['class.default'], undefined, 'three against three is no majority');
    assert.equal(profile.suggest(d).values['class.default'], undefined, 'no registry, no class records');
});

test('quota.week and quota.calibrated are gone: parseValue calls them unknown keys', () => {
    for (const k of ['quota.week', 'quota.calibrated']) {
        assert.match(profile.parseValue(k, '2000').error, /^unknown key: /, k);
        assert.equal(profile.KEYS[k], undefined, k);
    }
});

// docs/90-agent/plans/2026-10-15-init-quick-setup-design.md §2.
test('applyPreset writes a preset the way wizApply does: a value as write, null as unset', () => {
    const file = path.join(dir(), 'profile.json');
    profile.write(file, 'land.push', 'true');
    profile.write(file, 'class.default', 'bounded');
    profile.write(file, 'model.lang', '繁體中文');
    const out = profile.applyPreset(file, 'manual');
    assert.equal(out.ok, true);
    assert.deepEqual(JSON.parse(fs.readFileSync(file, 'utf8')), {
        'model.lang': '繁體中文', guard: 'ask', 'stage.agents': profile.parseValue('stage.agents', 'false').value,
    });
    assert.deepEqual(out.rows.map((r) => r.key), Object.keys(profile.PRESETS.manual.set));
    assert.ok(out.rows.every((r) => r.from === 'preset'));
    assert.equal(out.rows.find((r) => r.key === 'land.push').value, null);
});

test('balanced takes land.integration and land.push from history, and nothing else from it', () => {
    const file = path.join(dir(), 'profile.json');
    const out = profile.applyPreset(file, 'balanced', {
        'land.integration': 'pr', 'land.push': true, 'land.archivePlan': false, guard: 'auto', 'class.default': 'spike', 'commit.format': '^(feat)(\([^)]+\))?: ',
    });
    assert.equal(out.ok, true);
    const written = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.equal(written['land.integration'], 'pr');
    assert.equal(written['land.push'], true);
    assert.equal(written['land.archivePlan'], true);
    assert.equal(written.guard, 'ask');
    assert.deepEqual(written['stage.agents'], ['survey', 'build', 'verify']);
    assert.equal('class.default' in written, false);
    assert.equal('commit.format' in written, false);
    assert.deepEqual(out.rows.filter((r) => r.from === 'history').map((r) => r.key), ['land.integration', 'land.push']);
});

test('lean and manual ignore history, balanced with none writes its own values, and an unknown preset writes nothing', () => {
    const lean = path.join(dir(), 'profile.json');
    profile.applyPreset(lean, 'lean', { 'land.integration': 'pr' });
    assert.equal(JSON.parse(fs.readFileSync(lean, 'utf8'))['land.integration'], 'merge');
    assert.deepEqual(JSON.parse(fs.readFileSync(lean, 'utf8'))['stage.agents'], profile.parseValue('stage.agents', 'all').value);
    const plain = path.join(dir(), 'profile.json');
    const out = profile.applyPreset(plain, 'balanced', null);
    assert.equal(JSON.parse(fs.readFileSync(plain, 'utf8'))['land.integration'], 'merge');
    assert.ok(out.rows.every((r) => r.from === 'preset'));
    const other = path.join(dir(), 'profile.json');
    const bad = profile.applyPreset(other, 'fast');
    assert.equal(bad.ok, false);
    assert.equal(bad.reason, 'preset is one of: manual, balanced, lean');
    assert.equal(fs.existsSync(other), false);
});

// docs/90-agent/plans/2026-10-15-init-quick-setup-design.md, Proves it done.
test('profile preset balanced --project writes land.integration pr from a history of pull requests, and says so @slow', () => {
    const d = dir();
    const cfg = path.join(d, 'cfg');
    const app = path.join(d, 'app');
    fs.mkdirSync(app);
    const who = ['-c', 'user.name=t', '-c', 'user.email=t@t'];
    const g = (...a) => execFileSync('git', a, { cwd: app, stdio: 'ignore' });
    repos.init(app, { commit: 'init' });
    for (let i = 0; i < 3; i++) {
        g('checkout', '-q', '-b', 'f' + i);
        g(...who, 'commit', '-q', '--allow-empty', '-m', 'work ' + i);
        g('checkout', '-q', 'main');
        g(...who, 'merge', '-q', '--no-ff', '-m', 'Merge pull request #' + (i + 1) + ' from me/f' + i, 'f' + i);
    }
    const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
    const out = execFileSync(process.execPath, [TASK, 'profile', 'preset', 'balanced', '--project', 'app', '--root', d, '--claude-dir', cfg],
        { encoding: 'utf8', env: Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg }) });
    const written = JSON.parse(fs.readFileSync(profile.projectFile(app), 'utf8'));
    assert.equal(written['land.integration'], 'pr');
    assert.deepEqual(written['stage.agents'], ['survey', 'build', 'verify']);
    assert.match(out, /^ {2}land\.integration = pr {2}\(from history\)$/m);
    assert.match(out, /^ {2}stage\.agents = survey,build,verify$/m);
    assert.match(out, /^ {2}history: merges: 0 local, 3 pull request$/m);
});

test('profile preset refuses a name that is not a preset, and --default reads no history @slow', () => {
    const d = dir();
    const cfg = path.join(d, 'cfg');
    const who = ['-c', 'user.name=t', '-c', 'user.email=t@t'];
    const g = (...a) => execFileSync('git', a, { cwd: d, stdio: 'ignore' });
    repos.init(d, { commit: 'init' });
    for (let i = 0; i < 3; i++) {
        g('checkout', '-q', '-b', 'f' + i);
        g(...who, 'commit', '-q', '--allow-empty', '-m', 'work ' + i);
        g('checkout', '-q', 'main');
        g(...who, 'merge', '-q', '--no-ff', '-m', 'Merge pull request #' + (i + 1) + ' from me/f' + i, 'f' + i);
    }
    const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
    const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg });
    const r = require('node:child_process').spawnSync(process.execPath, [TASK, 'profile', 'preset', 'fast', '--root', d, '--claude-dir', cfg], { encoding: 'utf8', env });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /preset is one of: manual, balanced, lean/);
    assert.equal(fs.existsSync(profile.projectFile(d)), false);
    const out = execFileSync(process.execPath, [TASK, 'profile', 'preset', 'balanced', '--default', '--root', d, '--claude-dir', cfg], { encoding: 'utf8', env });
    assert.doesNotMatch(out, /from history/);
    assert.equal(JSON.parse(fs.readFileSync(profile.machineFile(cfg), 'utf8'))['land.integration'], 'merge');
});

test('gate.away is off, hint or ask, hint by default', () => {
    for (const ok of ['off', 'hint', 'ask']) assert.deepEqual(profile.parseValue('gate.away', ok), { value: ok }, ok);
    for (const bad of ['on', 'true', '']) assert.ok(profile.parseValue('gate.away', bad).error, bad);
    const r = profile.read(dir(), null);
    assert.equal(r.values['gate.away'], 'hint');
    assert.equal(r.sources['gate.away'], 'builtin');
});

test('ui.lang is not written to a project file or unset from one', () => {
    const d = dir();
    const file = profile.projectFile(d);
    const r = profile.write(file, 'ui.lang', 'en');
    assert.equal(r.ok, false);
    assert.match(r.reason, /--default/);
    assert.equal(fs.existsSync(file), false);
});

// docs/90-agent/plans/2026-11-25-todo-patrol-design.md §3, foreign-model-2.
test('foreign.*: five keys, each takes its legal values and refuses the rest', () => {
    assert.deepEqual(profile.parseValue('foreign.mode', 'shadow'), { value: 'shadow' });
    assert.deepEqual(profile.parseValue('foreign.mode', ' ON '), { value: 'on' });
    assert.match(profile.parseValue('foreign.mode', 'maybe').error, /^foreign\.mode is one of: off, shadow, on$/);
    assert.deepEqual(profile.parseValue('foreign.via', 'http'), { value: 'http' });
    for (const bad of ['codex', 'agy', 'claude']) assert.ok(profile.parseValue('foreign.via', bad).error, bad);
    assert.deepEqual(profile.parseValue('foreign.url', 'http://127.0.0.1:11434/'), { value: 'http://127.0.0.1:11434' });
    assert.deepEqual(profile.parseValue('foreign.url', 'https://api.example.com'), { value: 'https://api.example.com' });
    assert.deepEqual(profile.parseValue('foreign.url', 'false'), { value: false });
    for (const bad of ['', 'ftp://h', 'http://u:p@h:1', 'http://h:1/api/generate', 'not a url', 'http://h:1?x=1']) {
        assert.ok(profile.parseValue('foreign.url', bad).error, bad);
    }
    assert.deepEqual(profile.parseValue('foreign.model', 'qwen3.8:27b'), { value: 'qwen3.8:27b' });
    assert.ok(profile.parseValue('foreign.model', 'two words').error);
    assert.deepEqual(profile.parseValue('foreign.tasks', 'false'), { value: [] });
    assert.match(profile.parseValue('foreign.tasks', 'security').error, /has not passed bench/);
    assert.match(profile.parseValue('foreign.tasks', 'judge').error, /candidates: security, todo-dedup, rule-pair/);
    assert.deepEqual(profile.parseForeignTasks('security, rule-pair,security', ['security', 'rule-pair']), { value: ['security', 'rule-pair'] });
    for (const k of ['foreign.mode', 'foreign.url', 'foreign.model', 'foreign.tasks', 'foreign.via']) {
        assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, k), false, k + ' is on the wizard');
    }
});

test('foreign.* are machine-only, builtin off and http, and at off no task goes foreign', () => {
    const d = dir();
    const cfg = path.join(d, 'cfg');
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    const fresh = profile.read(d, cfg);
    assert.equal(fresh.values['foreign.mode'], 'off');
    assert.equal(fresh.sources['foreign.mode'], 'builtin');
    assert.equal(fresh.values['foreign.via'], 'http');
    assert.equal(fresh.values['foreign.url'], undefined);
    assert.match(profile.write(profile.projectFile(d), 'foreign.mode', 'on').reason, /machine-wide/);
    fs.writeFileSync(profile.projectFile(d), JSON.stringify({ 'foreign.mode': 'on', 'foreign.url': 'http://127.0.0.1:1' }));
    assert.equal(profile.read(d, cfg).values['foreign.mode'], 'off', 'a committed project file cannot switch it on');
    assert.equal(profile.write(profile.machineFile(cfg), 'foreign.mode', 'shadow').ok, true);
    assert.equal(profile.read(d, cfg).values['foreign.mode'], 'shadow');
    for (const task of ['security', 'todo-dedup', 'rule-pair']) assert.deepEqual(profile.foreignFor(fresh.values, task), { mode: 'off' }, task);
    const on = { 'foreign.mode': 'shadow', 'foreign.url': 'http://127.0.0.1:11434', 'foreign.model': 'qwen3.8:27b', 'foreign.tasks': ['security'], 'foreign.via': 'http' };
    assert.deepEqual(profile.foreignFor(on, 'security'), { mode: 'shadow', url: 'http://127.0.0.1:11434', model: 'qwen3.8:27b', via: 'http' });
    assert.deepEqual(profile.foreignFor(on, 'rule-pair'), { mode: 'off' }, 'not listed');
    assert.deepEqual(profile.foreignFor(Object.assign({}, on, { 'foreign.mode': 'off' }), 'security'), { mode: 'off' }, 'off is the one switch');
    assert.deepEqual(profile.foreignFor(Object.assign({}, on, { 'foreign.model': undefined }), 'security'), { mode: 'off' }, 'no model');
});

test('foreign.url: this machine goes straight in; a lan or third-party host needs confirm', () => {
    const cfg = path.join(dir(), 'cfg');
    const file = profile.machineFile(cfg);
    assert.equal(profile.write(file, 'foreign.url', 'http://localhost:11434').ok, true);
    const lan = profile.write(file, 'foreign.url', 'http://192.168.1.20:11434');
    assert.equal(lan.ok, false);
    assert.match(lan.reason, /plain http.*--confirm/);
    assert.match(profile.write(file, 'foreign.url', 'https://api.example.com').reason, /third party.*--confirm/);
    assert.equal(profile.write(file, 'foreign.url', 'https://api.example.com', { confirm: true }).ok, true);
    assert.equal(JSON.parse(fs.readFileSync(file, 'utf8'))['foreign.url'], 'https://api.example.com');
});

test('task.js profile set takes foreign.mode shadow with --default and refuses maybe @slow', () => {
    const d = dir();
    const cfg = path.join(d, 'cfg');
    const TASK = path.join(__dirname, '..', 'scripts', 'task.js');
    const env = Object.assign({}, process.env, { CLAUDE_CONFIG_DIR: cfg });
    const out = execFileSync(process.execPath, [TASK, 'profile', 'set', 'foreign.mode', 'shadow', '--default', '--root', d, '--claude-dir', cfg], { encoding: 'utf8', env });
    assert.match(out, /foreign\.mode = shadow/);
    assert.equal(profile.read(d, cfg).values['foreign.mode'], 'shadow');
    assert.throws(() => execFileSync(process.execPath, [TASK, 'profile', 'set', 'foreign.mode', 'maybe', '--default', '--root', d, '--claude-dir', cfg], { encoding: 'utf8', env, stdio: 'pipe' }));
    assert.throws(() => execFileSync(process.execPath, [TASK, 'profile', 'set', 'foreign.mode', 'on', '--root', d, '--claude-dir', cfg], { encoding: 'utf8', env, stdio: 'pipe' }), 'the project file is refused');
});
