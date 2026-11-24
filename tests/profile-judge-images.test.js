'use strict';
// 判決 108（docs/90-agent/judgements/2026-11-23-ask-image-retention-rejudge.md:108-117）與
// docs/90-agent/plans/2026-11-24-todo-patrol-5-design.md §1：judge.images 是 ask／local／git，
// 內建 ask，放在 judge.model 旁邊；ask 是明寫的值，設過 local 之後改回 ask 不必 unset。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const profile = require('../lib/profile.js');
const tmp = require('./tmp.js');

test('judge.images is ask, local or git, and ask when nothing sets it', () => {
    assert.deepEqual(profile.KEYS['judge.images'].values, ['ask', 'local', 'git']);
    assert.equal(profile.KEYS['judge.images'].builtin, 'ask');
    assert.deepEqual(profile.parseValue('judge.images', 'LOCAL'), { value: 'local' });
    assert.equal(profile.parseValue('judge.images', 'yes').error, 'judge.images is one of: ask, local, git');
    const got = profile.read(tmp('fankeel-judge-images-'), null);
    assert.equal(got.values['judge.images'], 'ask');
    assert.equal(got.sources['judge.images'], 'builtin');
});

test('desc is the judgement\'s own words, warning that the sensitive-word check cannot read images', () => {
    const desc = profile.KEYS['judge.images'].desc;
    assert.equal(desc, '提問帶截圖時圖要不要進 git：ask 每張問、local 只存本機、git 一律進 git（敏感字檢查讀不了圖）');
    assert.match(desc, /^[^\n|]+$/);
});

test('judge.images sits right after judge.model', () => {
    const keys = Object.keys(profile.KEYS);
    assert.equal(keys.indexOf('judge.images'), keys.indexOf('judge.model') + 1);
});

test('a project that set local goes back to ask by setting ask, with no unset', () => {
    const d = tmp('fankeel-judge-images-');
    fs.mkdirSync(path.join(d, '.fankeel'), { recursive: true });
    assert.equal(profile.write(profile.projectFile(d), 'judge.images', 'local').ok, true);
    assert.equal(profile.read(d, null).values['judge.images'], 'local');
    assert.equal(profile.write(profile.projectFile(d), 'judge.images', 'ask').ok, true);
    const got = profile.read(d, null);
    assert.equal(got.values['judge.images'], 'ask');
    assert.equal(got.sources['judge.images'], 'project');
});
