'use strict';

// await-27: a report that pastes a fanout.js run as evidence carries
// `workflow: <path>` inside a code fence; await.js read it as the report's
// own hand-over line and told the controller to open that script
// (docs/90-agent/records/task-20261116T194526/verify.md:12).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { workflowOf, handoffPath } = require('../lib/handoff.js');
const awaitCli = require('../scripts/await.js');

const SID = 'aaaaaaaa-0000-4000-8000-000000000271';
const FENCED = 'verify\n\n```\n$ node fanout.js write --stage design\nworkflow: /x/workflow-design-1.js\n```\n\nall green\n';

function report(body) {
    const file = path.join(tmp('fankeel-await-fence-'), 'verify.md');
    fs.writeFileSync(file, body);
    return file;
}

test('a workflow: line inside a backtick or tilde fence is evidence, not a hand-over', () => {
    assert.equal(workflowOf(report(FENCED)), null);
    assert.equal(workflowOf(report('x\n\n~~~text\nworkflow: /x/a.js\n~~~\n')), null);
    assert.equal(workflowOf(report('x\n\n````md\n```\nworkflow: /x/a.js\n```\n````\n')), null, 'a longer fence closes only on one as long');
    assert.equal(workflowOf(report('x\n\n```\nworkflow: /x/a.js\n')), null, 'an unclosed fence runs to the end of the file');
});

test('the report\'s own workflow: line still counts beside fenced evidence', () => {
    assert.equal(workflowOf(report(FENCED + '\nworkflow: /x/workflow-verify-2.js\n')), '/x/workflow-verify-2.js');
    assert.equal(workflowOf(report('workflow: /x/b.js\n\n```\nworkflow: /x/a.js\n```\n')), '/x/b.js', 'a fence after the line does not hide it');
    assert.equal(workflowOf(report('r\r\n\r\n```\r\nworkflow: /x/a.js\r\n```\r\nworkflow: /x/c.js  \r\n')), '/x/c.js', 'CRLF, trailing blanks trimmed');
});

test('await.js hands a report whose only workflow: line is fenced evidence over as a handoff', async () => {
    const root = tmp('fankeel-await-fence-root-');
    const data = { active: true, stage: 'verify', started: '2026-11-16T19:45:26.000Z', moves: [['verify', 1]] };
    fs.mkdirSync(path.join(root, '.fankeel', 'sessions'), { recursive: true });
    fs.writeFileSync(path.join(root, '.fankeel', 'sessions', SID + '.json'), JSON.stringify(data));
    const file = handoffPath(root, data, 'verify');
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, FENCED);
    const out = await awaitCli.main(['--session', SID, '--root', root, '--timeout', '2'], { CLAUDE_CONFIG_DIR: tmp('fankeel-await-fence-config-') });
    assert.match(out.text, /^handoff .*verify\.md — /, out.text);
    assert.doesNotMatch(out.text, /workflow-design-1\.js/);
});
