'use strict';
// skills/fankeel-design/rules/screen-jobs.md: the six jobs and the kind table.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const text = fs.readFileSync(path.join(__dirname, '..', 'skills', 'fankeel-design', 'rules', 'screen-jobs.md'), 'utf8');
const section = (name) => text.split('## ' + name + '\n')[1].split(/\n## /)[0];
const JOBS = ['first', 'spot', 'compare', 'decide', 'act', 'find'];
const KINDS = ['dashboard', 'pricing', 'sign-in', 'sign-up', 'onboarding', 'integrations', 'phone-home'];

test('every job is in Draw and in Review', () => {
    for (const j of JOBS) {
        assert.match(section('Draw'), new RegExp('`' + j + '`'), 'Draw lacks ' + j);
        assert.match(section('Review'), new RegExp('`' + j + '`'), 'Review lacks ' + j);
    }
});

test('the kind table names every kind, and phone-home says where its rule comes from', () => {
    const table = text.split('\n').filter((l) => l.startsWith('|'));
    for (const k of KINDS) assert.ok(table.some((l) => l.startsWith('| `' + k + '`')), k);
    assert.match(table.find((l) => l.startsWith('| `phone-home`')), /rules\/mobile-web\.md/);
});

test('the module states its split from saas.md and the nested-job limit', () => {
    assert.match(text, /saas\.md/);
    assert.match(text, /A `data-job` inside another `data-job` is not supported/);
});
