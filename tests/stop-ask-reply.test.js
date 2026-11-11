'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const tmp = require('./tmp.js');
const { askReplyReason } = require('../lib/askreply.js');

const RECORD = [
    'fankeel — judgement filed: F:\\p\\docs\\judgements\\2026-11-11-ramp.md',
    'plain:',
    '選 b，停靠站比較少。',
    'html: F:\\p\\docs\\judgements\\2026-11-11-ramp.html',
    '',
    'reply:',
    'judged: Which ramp?',
    'model: fable',
    'filed: docs/judgements/2026-11-11-ramp.md',
    'html: docs/judgements/2026-11-11-ramp.html',
    '',
    '選 b，停靠站比較少。',
].join('\n');

const user = (text) => JSON.stringify({ type: 'user', message: { role: 'user', content: text } });
const meta = (text) => JSON.stringify({ type: 'user', isMeta: true, message: { role: 'user', content: [{ type: 'text', text }] } });
const result = (text) => JSON.stringify({ type: 'user', message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: 't', content: text }] } });

function transcript(lines) {
    const file = path.join(tmp('ask-reply-'), 't.jsonl');
    fs.writeFileSync(file, lines.join('\n') + '\n');
    return file;
}

const FULL = 'judged: Which ramp?\nmodel: fable\nfiled: docs/judgements/2026-11-11-ramp.md\nhtml: docs/judgements/2026-11-11-ramp.html\naccepted: design takes b\n\n選 b，停靠站比較少。';

test('a turn with no record is not checked', () => {
    assert.equal(askReplyReason(transcript([user('hi'), result('ok')]), 'done'), null);
});

test('the block copied and accepted: added passes', () => {
    assert.equal(askReplyReason(transcript([user('/fankeel-ask x'), result(RECORD), meta('skill text')]), FULL), null);
});

test('a reply without accepted: is refused, naming it', () => {
    const reason = askReplyReason(transcript([user('/fankeel-ask x'), result(RECORD)]), FULL.replace(/^accepted:.*\n/m, ''));
    assert.match(reason, /accepted:/);
});

test('a reply that retypes the fields is refused, naming the missing line', () => {
    const reason = askReplyReason(transcript([user('/fankeel-ask x'), result(RECORD)]), 'filed it\naccepted: b');
    assert.match(reason, /filed: docs\/judgements\/2026-11-11-ramp\.md/);
});

test('a record from an earlier turn is not this turn\'s', () => {
    assert.equal(askReplyReason(transcript([user('/fankeel-ask x'), result(RECORD), user('next thing')]), 'ok'), null);
});

test('a record with questions: waits for judge.js answered', () => {
    const asked = RECORD.replace('\nreply:', '\nquestions: [{"question":"q"}]\npage: x.html\n\nreply:');
    assert.equal(askReplyReason(transcript([user('/fankeel-ask x'), result(asked)]), 'asking'), null);
    assert.match(askReplyReason(transcript([user('/fankeel-ask x'), result(asked), result('decision: 照 pick:')]), 'ok'), /accepted:/);
});

const stopped = () => JSON.stringify({ type: 'system', subtype: 'stop_hook_summary', content: '' });

test('the turn after the one that filed is not asked for the block again', () => {
    const file = transcript([user('/fankeel-ask x'), result(RECORD), stopped(), result('ok')]);
    assert.equal(askReplyReason(file, 'carried on'), null);
});

test('the filing turn itself is still checked', () => {
    const file = transcript([user('/fankeel-ask x'), result(RECORD)]);
    assert.match(askReplyReason(file, 'done'), /judgement/);
});

test('a record that asks a person is checked in the turn its decision lands', () => {
    const asks = RECORD + '\nquestions: 1';
    const file = transcript([user('/fankeel-ask x'), result(asks), stopped(), result('ok'), stopped(), result('decision: b')]);
    assert.match(askReplyReason(file, 'done'), /judgement/);
    const after = transcript([user('/fankeel-ask x'), result(asks), stopped(), result('decision: b'), stopped(), result('ok')]);
    assert.equal(askReplyReason(after, 'done'), null);
});
