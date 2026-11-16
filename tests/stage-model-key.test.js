'use strict';

// model-7: one profile key per stage names the model the controller passes
// when it dispatches that stage's fankeel-brain.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const tmp = require('./tmp.js');
const profile = require('../lib/profile.js');
const { controlFor } = require('../lib/stages.js');
const { render, renderResume } = require('../lib/render.js');
const { sizeAtReference } = require('./reference-size.js');

const ALL = ['survey', 'design', 'plan', 'build', 'verify', 'audit', 'land'];
const dispatchOf = (stage, values) => controlFor(stage, values, {}).rules.find((r) => r.startsWith('Dispatch one Agent'));

test('one stage.model key per stage, beside stage.agents, off the wizard, with a free line', () => {
    const keys = Object.keys(profile.KEYS);
    const at = keys.indexOf('stage.agents');
    assert.deepEqual(keys.slice(at + 1, at + 8), ALL.map((s) => 'stage.model.' + s));
    for (const s of ALL) {
        const spec = profile.KEYS['stage.model.' + s];
        assert.deepEqual(spec.values, []);
        assert.equal(spec.builtin, null);
        assert.ok(spec.free && spec.desc && !spec.desc.includes('\n'), s);
        assert.equal(Object.prototype.hasOwnProperty.call(profile.WIZARD_KEYS, 'stage.model.' + s), false, s);
    }
});

test('the key takes dispatch.floor\'s model names, lowercased, and refuses anything else', () => {
    assert.deepEqual(profile.parseValue('stage.model.build', ' Sonnet '), { value: 'sonnet' });
    assert.deepEqual(profile.parseValue('stage.model.survey', 'haiku'), { value: 'haiku' });
    assert.deepEqual(profile.parseValue('stage.model.land', 'gpt-5'), { error: 'stage.model.land is one of: sonnet, opus, fable, haiku' });
});

test('a key written to the project file is read back', () => {
    const dir = tmp('fankeel-stage-model-');
    assert.equal(profile.write(profile.projectFile(dir), 'stage.model.build', 'sonnet').ok, true);
    const got = profile.read(dir, path.join(dir, 'cfg'));
    assert.equal(got.values['stage.model.build'], 'sonnet');
    assert.equal(got.sources['stage.model.build'], 'project');
    assert.equal('stage.model.plan' in got.values, false, 'unset stays absent');
});

test('a set key puts its model on the brain dispatch line; unset keeps opus for survey, design, plan and no model elsewhere', () => {
    const values = { 'stage.agents': ALL, 'stage.model.build': 'sonnet', 'stage.model.plan': 'haiku' };
    assert.ok(dispatchOf('build', values).includes('`model: sonnet`.'));
    assert.equal(dispatchOf('build', values).includes('no model'), false);
    assert.ok(dispatchOf('plan', values).includes('`model: haiku`.'));
    assert.equal(dispatchOf('plan', values).includes('opus'), false);
    assert.ok(dispatchOf('survey', values).includes('`model: opus`.'));
    assert.ok(dispatchOf('verify', values).includes('no model.'));
});

const NOW = Date.parse('2026-08-21T12:00:00.000Z');
const entry = (stage) => ({
    sessionId: 'aaaaaaaa-0000-4000-8000-000000000003',
    data: {
        task: 'rework the colour ramp', claims: ['statusline.ps1', 'statusline.sh'], stage, class: 'architectural',
        route: ALL.slice(), active: true, started: '2026-09-19T09:30:12.345Z', updated: new Date(NOW - 60e3).toISOString(),
    },
});

test('every controlled block stays under the 2400 cap with all seven keys set', () => {
    const values = Object.assign({ 'stage.agents': ALL.slice() }, Object.fromEntries(ALL.map((s) => ['stage.model.' + s, 'sonnet'])));
    const on = { values, sources: {}, unreadable: [] };
    for (const stage of ALL) {
        const mine = entry(stage);
        for (const out of [render({ mine, others: [], now: NOW, root: '/r', profile: on }), renderResume({ mine, profile: on, root: '/r' })]) {
            assert.ok(out.includes('`model: sonnet`.'), stage);
            assert.ok(sizeAtReference(out) < 2400, stage + ' is ' + sizeAtReference(out) + ' chars');
        }
    }
});
