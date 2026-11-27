'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-agents.ts')).href);
const NOW = Date.parse('2026-10-16T03:00:00.000Z');
const M = 60000;
// Shapes measured on Claude Code 2.1.295: a brain's meta and prefix, and a reader it dispatched.
const brain = { id: 'b1', at: NOW - 10 * M, meta: { agentType: 'fankeel:fankeel-brain', description: 'sonnet 5.5 · medium: survey stage agent', spawnDepth: 1 }, prefix: { state: { model: 'claude-opus-5-5', effortValue: 'high' } } };
const reader = { id: 'r1', at: NOW - 8 * M, meta: { agentType: 'fankeel:fankeel-reader', description: 'sonnet 5.5 · low: Patrol check group C', parentAgentId: 'b1', spawnDepth: 2, model: 'sonnet' }, prefix: null };
const old = { id: 'o1', at: NOW - 90 * M, meta: { agentType: 'Explore', description: 'before the task' }, prefix: null };

test('modelAlias writes a model id the way the title hook does', async () => {
    const { modelAlias } = await load();
    assert.equal(modelAlias('claude-sonnet-5-5'), 'sonnet 5.5');
    assert.equal(modelAlias('claude-opus-5-5[1m]'), 'opus 5.5');
    assert.equal(modelAlias('claude-haiku-4-5-20251001'), 'haiku 4.5');
    assert.equal(modelAlias('sonnet'), 'sonnet');
});

test('agentTree hangs a reader under its brain, the model and effort from prefix first, then the title', async () => {
    const { agentTree } = await load();
    const tree = agentTree([reader, brain, old], { r1: NOW - 2 * M }, NOW - 60 * M);
    assert.equal(tree.length, 1);
    const [root] = tree;
    assert.deepEqual([root.id, root.title, root.type, root.model, root.effort, root.at, root.end], ['b1', 'survey stage agent', 'fankeel:fankeel-brain', 'opus 5.5', 'high', NOW - 10 * M, null]);
    assert.equal(root.kids.length, 1);
    const [kid] = root.kids;
    assert.deepEqual([kid.id, kid.title, kid.model, kid.effort, kid.end], ['r1', 'Patrol check group C', 'sonnet 5.5', 'low', NOW - 2 * M]);
});

test('a description with no title prefix is the title whole, and the model falls back to meta, else ?', async () => {
    const { agentTree } = await load();
    const bare = { id: 'x1', at: NOW, meta: { description: 'plain', model: 'haiku' }, prefix: null };
    const none = { id: 'x2', at: NOW, meta: { description: 'nothing' }, prefix: null };
    const [a, b] = agentTree([bare, none], {}, 0).sort((p, q) => p.id.localeCompare(q.id));
    assert.deepEqual([a.title, a.model, a.effort], ['plain', 'haiku', '?']);
    assert.deepEqual([b.title, b.model, b.effort], ['nothing', '?', '?']);
    assert.deepEqual(agentTree([{ id: 'x3', at: NOW, meta: null, prefix: null }], {}, 0), []);
});

test('running agents come before stopped ones, then the newest first', async () => {
    const { agentTree } = await load();
    const f = (id, at) => ({ id, at, meta: { description: id }, prefix: null });
    assert.deepEqual(agentTree([f('a', NOW - 3 * M), f('b', NOW - 2 * M), f('c', NOW - M)], { c: NOW }, 0).map((n) => n.id), ['b', 'a', 'c']);
});

test('an agent dispatched at the very ms the task started is listed, and one whose parent is not listed is a root', async () => {
    const { agentTree } = await load();
    const at = { id: 'e1', at: NOW - 60 * M, meta: { description: 'edge' }, prefix: null };
    assert.deepEqual(agentTree([at], {}, NOW - 60 * M).map((n) => n.id), ['e1']);
    const tree = agentTree([reader, old], {}, NOW - 60 * M);
    assert.deepEqual(tree.map((n) => [n.id, n.kids.length]), [['r1', 0]]);
});

test('a stopped agent with one still running under it sorts with the running, before a newer one stopped whole', async () => {
    const { agentTree } = await load();
    const f = (id, at, parent) => ({ id, at, meta: { description: id, ...(parent ? { parentAgentId: parent } : {}) }, prefix: null });
    const tree = agentTree([f('old', NOW - 5 * M), f('kid', NOW - 4 * M, 'old'), f('new', NOW - M)], { old: NOW - 3 * M, new: NOW }, 0);
    assert.deepEqual(tree.map((n) => n.id), ['old', 'new']);
    assert.deepEqual(tree[0].kids.map((n) => [n.id, n.end]), [['kid', null]]);
});

test('a running grandchild lifts every stopped ancestor above a newer stopped one', async () => {
    const { agentTree } = await load();
    const f = (id, at, parent) => ({ id, at, meta: { description: id, ...(parent ? { parentAgentId: parent } : {}) }, prefix: null });
    const files = [f('root', NOW - 9 * M), f('mid', NOW - 8 * M, 'root'), f('leaf', NOW - 7 * M, 'mid'), f('midNew', NOW - M, 'root'), f('rootNew', NOW - M)];
    const tree = agentTree(files, { root: NOW, mid: NOW, midNew: NOW, rootNew: NOW }, 0);
    assert.deepEqual(tree.map((n) => n.id), ['root', 'rootNew']);
    assert.deepEqual(tree[0].kids.map((n) => n.id), ['mid', 'midNew']);
});

test('agentTokens counts input, cache writes and output once a request, the last line winning, and leaves cache reads out', async () => {
    const { agentTokens } = await load();
    const u = (i, w, r, o) => ({ input_tokens: i, cache_creation_input_tokens: w, cache_read_input_tokens: r, output_tokens: o });
    const line = (rid, usage) => JSON.stringify({ type: 'assistant', ...(rid ? { requestId: rid } : {}), message: { usage } });
    const text = [
        line('q1', u(1, 100, 5000, 2)),
        line('q1', u(2, 100, 5000, 10)),
        line(null, u(3, 0, 9000, 4)),
        line(null, u(5, 0, 9000, 6)),
        JSON.stringify({ type: 'user', message: { content: 'hi' } }),
        'not json',
        '',
    ].join('\n');
    assert.equal(agentTokens(text), (2 + 100 + 10) + (3 + 4) + (5 + 6));
    assert.equal(agentTokens(JSON.stringify({ type: 'user', message: { content: 'hi' } })), null);
    assert.equal(agentTokens(''), null);
});

test('tokenLabel writes a count as it is under a thousand, then in k, then in M', async () => {
    const { tokenLabel } = await load();
    assert.deepEqual([0, 892, 79418, 1732632].map(tokenLabel), ['0', '892', '79.4k', '1.7M']);
});

test('agentTree carries an agent\'s tokens, and null where its file had none', async () => {
    const { agentTree } = await load();
    const [root] = agentTree([{ ...brain, tokens: 79418 }, reader], {}, NOW - 60 * M);
    assert.deepEqual([root.tokens, root.kids[0].tokens], [79418, null]);
});

// Measured on session 4b267ce9: Claude Code rewrites an agent's meta.json when it
// stops, so the meta's mtime is the stop, not the dispatch. The start is the
// transcript's first timestamp; without it every row read 0 分.
test('agentStart reads the first timestamp in an agent\'s transcript, and null where there is none', async () => {
    const { agentStart } = await load();
    const text = [
        JSON.stringify({ type: 'user', timestamp: '2026-10-28T06:04:35.331Z', message: { content: 'build close' } }),
        JSON.stringify({ type: 'assistant', timestamp: '2026-10-28T06:05:00.000Z', message: {} }),
    ].join('\n');
    assert.equal(agentStart(text), Date.parse('2026-10-28T06:04:35.331Z'));
    assert.equal(agentStart('not json\n' + text), Date.parse('2026-10-28T06:04:35.331Z'));
    assert.equal(agentStart(JSON.stringify({ type: 'user' })), null);
    assert.equal(agentStart(''), null);
});

test('agentTree dates an agent from its transcript\'s start, not the meta\'s mtime the stop rewrote', async () => {
    const { agentTree } = await load();
    const end = NOW - M;
    const stopped = { id: 's1', at: end, started: NOW - 48 * M, meta: { agentType: 'fankeel:fankeel-brain', description: 'build close stage agent' }, prefix: null };
    const [node] = agentTree([stopped], { s1: end }, NOW - 60 * M);
    assert.equal(node.at, NOW - 48 * M);
    assert.equal(node.end - node.at, 47 * M);
    // No transcript yet: the meta's mtime is all there is.
    const [fresh] = agentTree([{ ...stopped, started: null }], {}, NOW - 60 * M);
    assert.equal(fresh.at, end);
});

// Measured 2026-11-11 on Claude Code 2.1.317-2.1.322: an agent's transcript
// carries an api-request line (params.model, params.output_config.effort) and
// assistant lines (message.model, effort) within a second of the dispatch,
// while agent-<id>.prefix.json is written only when it stops, or never.
test('agentRan reads the model and effort off an agent\'s transcript, the last line winning, and null where none says', async () => {
    const { agentRan } = await load();
    const req = (model, effort) => JSON.stringify({ type: 'api-request', version: '2.1.321', params: { model, output_config: { effort } } });
    const said = (model, effort) => JSON.stringify({ type: 'assistant', version: '2.1.321', effort, message: { model } });
    const user = JSON.stringify({ type: 'user', message: { content: 'go' } });
    assert.deepEqual(agentRan([user, req('claude-sonnet-5-5', 'medium')].join('\n')), { model: 'claude-sonnet-5-5', effort: 'medium' });
    assert.deepEqual(agentRan([req('claude-sonnet-5-5', 'medium'), said('claude-opus-5-5', 'high')].join('\n')), { model: 'claude-opus-5-5', effort: 'high' });
    assert.deepEqual(agentRan([said('claude-sonnet-5-5', 'low'), said('<synthetic>', 'max'), 'not json', ''].join('\n')), { model: 'claude-sonnet-5-5', effort: 'low' });
    // A later line that leaves a field out does not blank the one an earlier line named.
    assert.deepEqual(agentRan([req('claude-sonnet-5-5', 'medium'), said('claude-opus-5-5')].join('\n')), { model: 'claude-opus-5-5', effort: 'medium' });
    assert.deepEqual(agentRan([req('claude-sonnet-5-5', 'medium'), req(undefined, 'high')].join('\n')), { model: 'claude-sonnet-5-5', effort: 'high' });
    assert.equal(agentRan(user), null);
    assert.equal(agentRan(''), null);
});

test('agentTree takes the model and effort from the transcript before the prefix file, the title and the meta', async () => {
    const { agentTree } = await load();
    // The regression: a brain titled by hand, no prefix file, no meta model, its transcript naming sonnet at medium. It read `? · ?`.
    const running = { id: 'b2', at: NOW - 5 * M, meta: { agentType: 'fankeel:fankeel-brain', description: 'survey stage agent' }, prefix: null, ran: { model: 'claude-sonnet-5-5', effort: 'medium' } };
    const [a] = agentTree([running], {}, NOW - 60 * M);
    assert.deepEqual([a.title, a.model, a.effort], ['survey stage agent', 'sonnet 5.5', 'medium']);
    const [b] = agentTree([{ ...brain, ran: { model: 'claude-sonnet-5-5', effort: 'low' } }], {}, NOW - 60 * M);
    assert.deepEqual([b.model, b.effort], ['sonnet 5.5', 'low']);
    const [c] = agentTree([{ ...brain, ran: { model: '', effort: 'xhigh' } }], {}, NOW - 60 * M);
    assert.deepEqual([c.model, c.effort], ['opus 5.5', 'xhigh']);
    const [d] = agentTree([{ ...running, ran: null }], {}, NOW - 60 * M);
    assert.deepEqual([d.model, d.effort], ['?', '?']);
});

const sp = (usd) => ({ peak: 1, usd, written: 0 });
const note = (id) => JSON.stringify({ type: 'queue-operation', operation: 'enqueue', content: `<task-notification><task-id>t</task-id><tool-use-id>${id}</tool-use-id></task-notification>` });
const removed = (id) => JSON.stringify({ type: 'queue-operation', operation: 'remove', reason: 'absorbed_mid_turn', content: `<task-notification><task-id>t</task-id><tool-use-id>${id}</tool-use-id></task-notification>` });
const dequeued = JSON.stringify({ type: 'queue-operation', operation: 'dequeue' });
const call = (id, name) => JSON.stringify({ type: 'assistant', message: { content: [{ type: 'tool_use', id, name }] } });
const result = (agentId, isAsync) => JSON.stringify({ type: 'user', toolUseResult: { agentId, isAsync } });

test('mainCalls maps 3 task-notification enqueue lines to 2 Agent calls and 1 Workflow call', async () => {
    const { mainCalls } = await load();
    const text = [call('t1', 'Agent'), call('t2', 'Agent'), call('t3', 'Workflow'), result('a1', true), result('a2', false), note('t1'), note('t2'), note('t3'), removed('t1'), dequeued].join('\n');
    const c = mainCalls(text);
    assert.deepEqual(c.reports, { agent: 2, workflow: 1 });
    assert.deepEqual([...c.async], [['a1', true], ['a2', false]]);
});

test('spendCats: the four dollars sum to the total and the shares to 100', async () => {
    const { spendCats, mainCalls } = await load();
    const calls = mainCalls([call('t1', 'Agent'), call('t3', 'Workflow'), result('bg', true), result('fg', false), note('t1'), note('t3')].join('\n'));
    const c = spendCats(sp(1), [{ id: 'bg', spend: sp(1), workflow: false }, { id: 'fg', spend: sp(1), workflow: false }, { id: 'w', spend: sp(0.5), workflow: true }], calls);
    const cats = [c.main, c.foreground, c.background, c.workflow];
    assert.equal(cats.reduce((n, x) => n + x.usd, 0), c.total);
    assert.equal(c.total, 3.5);
    assert.equal(cats.reduce((n, x) => n + x.share, 0), 100);
    assert.deepEqual([c.foreground.reports, c.background.reports, c.workflow.reports], [0, 1, 1]);
});

test('spendCats: a category with no readable source is null, not 0', async () => {
    const { spendCats, mainCalls } = await load();
    const c = spendCats(sp(2), [{ id: 'x', spend: sp(null), workflow: false }], mainCalls(''));
    assert.equal(c.foreground, null);
    assert.equal(c.background, null);
    assert.equal(c.workflow, null);
    assert.deepEqual(c.main, { usd: 2, share: 100, reports: 0 });
});

test('spendCats: a $0 total gives every priced category a null share, not shares that miss 100', async () => {
    const { spendCats, mainCalls } = await load();
    const c = spendCats(sp(0), [{ id: 'x', spend: sp(0), workflow: false }], mainCalls(''));
    assert.equal(c.total, 0);
    assert.deepEqual([c.main.share, c.foreground.share], [null, null]);
});

test('spendCats: a category holding an unpriced agent next to priced ones is partial', async () => {
    const { spendCats, mainCalls } = await load();
    const c = spendCats(sp(1), [{ id: 'a', spend: sp(1), workflow: false }, { id: 'b', spend: sp(null), workflow: false }], mainCalls(''));
    assert.equal(c.foreground.partial, true);
    assert.equal(c.foreground.usd, 1);
    assert.equal('partial' in c.main, false);
});

// design §3, docs/90-agent/todo/pane-26.md: an agent that started and stopped reporting is stalled, not running.
const quietFile = (id, wrote, parent) => ({ id, at: NOW - 30 * M, wrote, meta: { description: id, ...(parent ? { parentAgentId: parent } : {}) }, prefix: null });

test('an agent with no stop whose transcript went quiet STALL_MS ago is stalled; one still writing under it keeps it running', async () => {
    const { agentTree, STALL_MS } = await load();
    const quiet = NOW - STALL_MS - 1;
    const tree = agentTree([quietFile('q', quiet), quietFile('live', NOW - M), quietFile('unread', null), quietFile('boss', quiet), quietFile('busy', NOW - M, 'boss')], {}, 0, NOW);
    const by = Object.fromEntries(tree.map((n) => [n.id, n]));
    assert.equal(by.q.stalled, true);
    assert.equal(by.live.stalled, false);
    // No transcript reading: never stalled.
    assert.equal(by.unread.stalled, false);
    // A parent waiting on a child that still writes is not stalled.
    assert.equal(by.boss.stalled, false);
    assert.equal(by.boss.kids[0].stalled, false);
    // The running sort first, the stalled one last.
    assert.equal(tree[tree.length - 1].id, 'q');
});

test('a stopped agent is never stalled, and a quiet parent whose every child stopped is, however recently they stopped', async () => {
    const { agentTree, STALL_MS } = await load();
    const quiet = NOW - STALL_MS - 1;
    const [boss] = agentTree([quietFile('boss', quiet), quietFile('kid', quiet, 'boss')], { kid: quiet }, 0, NOW);
    assert.equal(boss.stalled, true);
    assert.equal(boss.kids[0].stalled, false);
    // A child that stopped 3 minutes ago, inside STALL_MS, no longer keeps its quiet parent unstalled.
    const [lately] = agentTree([quietFile('boss', quiet), quietFile('kid', NOW - 3 * M, 'boss')], { kid: NOW - 3 * M }, 0, NOW);
    assert.equal(lately.stalled, true);
    assert.equal(lately.kids[0].stalled, false);
    const [ended] = agentTree([quietFile('e', quiet)], { e: quiet }, 0, NOW);
    assert.equal(ended.stalled, false);
});

test('workflowNode is stalled while it runs and every open agent under it is stalled', async () => {
    const { workflowNode } = await load();
    const n = (id, end, stalled) => ({ id, title: id, type: '', model: 'm', effort: 'e', at: NOW - M, end, tokens: null, stalled, kids: [] });
    assert.equal(workflowNode('w', [n('a', null, true), n('b', NOW, false)]).stalled, true);
    assert.equal(workflowNode('w', [n('a', null, true), n('b', null, false)]).stalled, false);
    assert.equal(workflowNode('w', [n('a', NOW, false)]).stalled, false);
});

// await-30: a brain whose SubagentHandback was refused and that ended on a
// final text has not ended: its report never arrived.
const row = (o) => JSON.stringify(o);
const handback = (ok) => [
    row({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'h1', name: 'SubagentHandback', input: { message: 'done' } }] } }),
    row({ type: 'user', message: { content: [{ type: 'tool_result', tool_use_id: 'h1', ...(ok ? { content: '{"success": true}' } : { is_error: true, content: 'one report per result' }) }] } }),
    row({ type: 'assistant', message: { content: [{ type: 'text', text: 'build done' }] } }),
].join('\n');

test('agentUnsent: a final text after a refused SubagentHandback, none through, is unsent', async () => {
    const { agentUnsent } = await load();
    assert.equal(agentUnsent(handback(false)), true);
    assert.equal(agentUnsent(handback(true)), false);
    // A tool call after the text: still working.
    assert.equal(agentUnsent(handback(false) + '\n' + row({ type: 'assistant', message: { content: [{ type: 'tool_use', id: 'b1', name: 'Bash', input: {} }] } })), false);
    // No hand-back at all is not this case.
    assert.equal(agentUnsent(row({ type: 'assistant', message: { content: [{ type: 'text', text: 'hi' }] } })), false);
    assert.equal(agentUnsent('not json\n' + handback(false)), true);
    assert.equal(agentUnsent(''), false);
});

test('agentTree: an unsent agent is open and, quiet STALL_MS, stalled, even with a stop recorded', async () => {
    const { agentTree, STALL_MS } = await load();
    const quiet = NOW - STALL_MS - 1;
    const [a] = agentTree([{ ...quietFile('u', quiet), unsent: true }], { u: quiet }, 0, NOW);
    assert.deepEqual([a.end, a.stalled], [null, true]);
    const [b] = agentTree([{ ...quietFile('s', quiet), unsent: false }], { s: quiet }, 0, NOW);
    assert.deepEqual([b.end, b.stalled], [quiet, false]);
    // Unsent but still inside STALL_MS: open and running, not stalled.
    const [c] = agentTree([{ ...quietFile('r', NOW - M), unsent: true }], { r: NOW - M }, 0, NOW);
    assert.deepEqual([c.end, c.stalled], [null, false]);
});
