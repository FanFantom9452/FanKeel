'use strict';

// dispatch.workflow: the pages that tell the judge, the /fankeel-ask
// controller and the main session what a `workflow:` line asks of them.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { designSkillText } = require('./design-skill-text.js');

const ROOT = path.join(__dirname, '..');
const flat = (file) => fs.readFileSync(path.join(ROOT, file), 'utf8').replace(/\s+/g, ' ');

test('the judge, with workflow: on, pipes its readers to fanout.js and returns the workflow line', () => {
    const t = flat('agents/fankeel-judge.md');
    assert.match(t, /With `workflow: on` in your brief/);
    assert.match(t, /scripts\/fanout\.js write/);
    assert.match(t, /`Workflow returned:`/);
    assert.match(t, /not a second question/);
    assert.match(t, /except the one script `scripts\/fanout\.js write` writes/);
});

test('/fankeel-ask runs the judge\'s script and hands the result back once', () => {
    const t = flat('skills/fankeel-ask/SKILL.md');
    assert.match(t, /Workflow\(\{ scriptPath: "<path>" \}\)/);
    assert.match(t, /SendMessage the same judge `Workflow returned:`/);
    assert.match(t, /not a second question/);
    assert.match(t, /The one message that is not a question is `Workflow returned:`/);
});

test('the fankeel skill names dispatch.workflow: true as the user\'s standing request', () => {
    const t = flat('skills/fankeel/SKILL.md');
    assert.match(t, /`dispatch\.workflow: true` is the user's own standing request/);
    assert.match(t, /Workflow\(\{ scriptPath \}\)/);
    assert.match(t, /Unset or `false`, none of this applies/);
});

test('design skill sends the mockups after the first through fanout.js, the server opened by the main session', () => {
    const d = designSkillText(ROOT).replace(/\s+/g, ' ');
    assert.match(d, /fanout\.js write/);
    assert.match(d, /--stage design/);
    assert.match(d, /served: <url> \(<dir>\)/);
    const m = flat('agents/fankeel-mockup.md');
    assert.match(m, /served: <url> \(<dir>\)/);
    assert.match(m, /opens no server/);
});
