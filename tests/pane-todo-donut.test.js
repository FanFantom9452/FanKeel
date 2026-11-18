'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = (name) => import(pathToFileURL(path.join(__dirname, '..', 'hooks', name + '.ts')).href);

test('todoCount carries 條 in Chinese and none in English', async () => {
    const { todoCount } = await load('pane-status');
    assert.equal(todoCount(56), '56 條');
    assert.equal(todoCount(1422, 'zh'), '1,422 條');
    assert.equal(todoCount(8, 'en'), '8');
});

test('the new words exist in Chinese and English, and both keeps todos.* Chinese; the foot\'s model and effort words are gone', async () => {
    const { say, STRINGS } = await load('pane-lang');
    for (const k of ['todos.word', 'todos.aside', 'todos.none', 'todos.hint', 'todos.open', 'fold.agRun', 'fold.agDone', 'fold.agWf', 'agents.total', 'spend.aside', 'spend.pick', 'spend.close', 'spend.nobody', 'foot.short', 'foot.stationSay', 'foot.idleLong', 'foot.idleShort', 'foot.langShort', 'foot.langSay', 'pend.none', 'pend.on', 'pend.off', 'pend.remoteSay', 'pend.gateSay']) {
        assert.equal(typeof STRINGS.zh[k], 'string', k);
        assert.equal(typeof STRINGS.en[k], 'string', k);
    }
    // design §4: the foot no longer draws the model or the effort (Claude Desktop shows both).
    for (const k of ['foot.model', 'foot.think']) {
        assert.equal(STRINGS.zh[k], undefined, k);
        assert.equal(STRINGS.en[k], undefined, k);
    }
    assert.equal(say('both', 'todos.word'), '條');
    assert.equal(say('zh', 'foot.langShort'), 'EN');
    assert.equal(say('both', 'fold.agWf'), 'Workflow 步驟(Workflow steps)');
    assert.equal(say('zh', 'agents.total', { v: '1.16' }), '共 $1.16');
    assert.equal(say('en', 'agents.total', { v: '1.16' }), 'total $1.16');
});

test('spendWho files each priced agent as spendCats does, largest first, and leaves the unpriced out; spendCats carries it only with titles', async () => {
    const { spendWho, spendCats } = await load('pane-agents');
    const calls = { async: new Map([['b1', true], ['f1', false]]), reports: { agent: 0, workflow: 0 } };
    const s = (usd) => ({ peak: 0, usd, written: 0 });
    const who = spendWho(s(4), [{ id: 'b1', spend: s(1), workflow: false }, { id: 'f1', spend: s(2), workflow: false }, { id: 'w1', spend: s(3), workflow: true }, { id: 'w2', spend: s(5), workflow: true }, { id: 'x', spend: s(null), workflow: true }], calls, new Map([['b1', 'reader']]));
    assert.deepEqual(who, { main: [{ title: '', usd: 4 }], foreground: [{ title: 'f1', usd: 2 }], background: [{ title: 'reader', usd: 1 }], workflow: [{ title: 'w2', usd: 5 }, { title: 'w1', usd: 3 }] });
    assert.equal(spendCats(s(4), [], calls).who, undefined);
    assert.deepEqual(spendCats(s(4), [], calls, new Map()).who.main, [{ title: '', usd: 4 }]);
});
