'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-lang.ts')).href);
const status = () => import(pathToFileURL(path.join(__dirname, '..', 'hooks', 'pane-status.ts')).href);
const CJK = /[\u3400-\u9fff\u3000-\u303f\uff00-\uffef]/;
const io = (files) => {
    const logs = [];
    return { logs, exists: async (p) => p in files, read: async (p) => files[p], log: (t) => logs.push(t) };
};
const FILE = 'C:/cfg/fankeel/profile.json';

test('every word has both languages, the English carries no CJK, and both carry the same {vars}', async () => {
    const { STRINGS } = await load();
    assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.zh).sort());
    const vars = (s) => (s.match(/\{\w+\}/g) || []).sort();
    for (const k of Object.keys(STRINGS.zh)) {
        if (k === 'foot.lang') assert.equal(STRINGS.en[k], 'Lang: EN→雙語');
        else assert.doesNotMatch(STRINGS.en[k], CJK, k);
        assert.deepEqual(vars(STRINGS.both[k]), vars(STRINGS.zh[k]), k);
        assert.deepEqual(vars(STRINGS.en[k]), vars(STRINGS.zh[k]), k);
    }
});

test('say is Chinese unless the language is en, with {vars} filled', async () => {
    const { say } = await load();
    assert.equal(say(undefined, 'band.here'), '本站');
    assert.equal(say(null, 'band.here'), '本站');
    assert.equal(say('zh', 'band.youFor', { n: 2 }), '等你 2 分');
    assert.equal(say('en', 'band.youFor', { n: 2 }), 'on you 2 min');
    assert.equal(say('en', 'band.here'), 'stage');
    assert.equal(say('en', 'status.agents', { r: 1, d: 3 }), '  1 running · 3 done');
    assert.equal(say('en', 'status.close', { id: 'abcdef12' }), 'abcdef12 · /fankeel-panel to close');
});

test('status.stuck: zh and both say 卡住, en says stuck', async () => {
    const { say } = await load();
    const v = { w: 'why', r: 'run' };
    assert.equal(say('zh', 'status.stuck', v), '卡住：why · run');
    assert.equal(say('both', 'status.stuck', v), '卡住：why · run');
    assert.equal(say('en', 'status.stuck', v), 'stuck: why · run');
});

test('say both joins the Chinese and the English label, and the footer forms are spelled out', async () => {
    const { say } = await load();
    assert.equal(say('both', 'tab.agents'), '代理(Agents)');
    assert.equal(say('both', 'todo.decide'), '待決定(Needs a decision)');
    assert.equal(say('both', 'fold.files'), '撞檔(shared files)');
    assert.equal(say('zh', 'tab.agents'), '代理');
    assert.equal(say('zh', 'foot.lang'), '換語言：中→EN');
    assert.equal(say('en', 'foot.lang'), 'Lang: EN→雙語');
    assert.equal(say('both', 'foot.lang'), '換語言(Lang)：雙語→中');
    assert.equal(say('both', 'tab.spend'), '花費(Spend)');
    assert.equal(say('zh', 'summary.agents', { n: 2 }), '代理 2');
    assert.equal(say('zh', 'summary.shells', { n: 1 }), '背景終端 1');
    assert.equal(say('zh', 'summary.notes', { n: 3 }), '筆記 3');
    assert.equal(say('both', 'foot.station'), '開啟(Open) station');
    assert.equal(say('both', 'band.here'), '本站');
    assert.equal(say('both', 'spend.head'), '花費(Spend)');
    assert.equal(say('both', 'spend.main'), '主對話');
});

test('the route side text, the card and the spend words are the table\'s: hooks/pane-svg.ts keeps no word list of its own', async () => {
    const { say } = await load();
    assert.equal(say('en', 'card.go', { w: 'Notes' }), 'Go to Notes');
    assert.equal(say('en', 'spend.none'), 'No data');
    const src = require('node:fs').readFileSync(path.join(__dirname, '..', 'hooks', 'pane-svg.ts'), 'utf8');
    assert.doesNotMatch(src, /\b(ZH|EN|BOTH)_W\b/);
});

test('langAt reads pane.lang first, then ui.lang, then zh', async () => {
    const { langAt } = await load();
    const at = (o) => langAt(io({ [FILE]: JSON.stringify(o) }), 'C:/cfg');
    assert.equal(await at({ 'pane.lang': 'both' }), 'both');
    assert.equal(await at({ 'pane.lang': 'both', 'ui.lang': 'en' }), 'both');
    assert.equal(await at({ 'pane.lang': 'zh', 'ui.lang': 'en' }), 'zh');
    assert.equal(await at({ 'ui.lang': 'en' }), 'en');
    assert.equal(await at({ 'pane.lang': 'fr', 'ui.lang': 'en' }), 'en');
    assert.equal(await at({}), 'zh');
});

test('langAt reads ui.lang from <configDir>/fankeel/profile.json, and is zh for anything else', async () => {
    const { langAt } = await load();
    assert.equal(await langAt(io({ [FILE]: JSON.stringify({ 'ui.lang': 'en' }) }), 'C:/cfg'), 'en');
    assert.equal(await langAt(io({ [FILE]: '\uFEFF' + JSON.stringify({ 'ui.lang': 'EN' }) }), 'C:/cfg/'), 'en');
    assert.equal(await langAt(io({ [FILE]: JSON.stringify({ 'ui.lang': 'zh' }) }), 'C:/cfg'), 'zh');
    assert.equal(await langAt(io({ [FILE]: JSON.stringify({ 'ui.lang': 'fr' }) }), 'C:/cfg'), 'zh');
    assert.equal(await langAt(io({ [FILE]: JSON.stringify({ 'model.lang': 'English' }) }), 'C:/cfg'), 'zh');
    assert.equal(await langAt(io({}), 'C:/cfg'), 'zh');
    assert.equal(await langAt(io({}), ''), 'zh');
    const bad = io({ [FILE]: '{' });
    assert.equal(await langAt(bad, 'C:/cfg'), 'zh');
    assert.equal(bad.logs.length, 1);
    assert.match(bad.logs[0], /unreadable profile/);
});

test('the spend cards and the main row share one naming, and Open station reads 開啟中… while it opens', async () => {
    const { say } = await load();
    const keys = ['main', 'foreground', 'background', 'workflow'];
    assert.equal(say('zh', 'spend.main'), say('zh', 'status.main'));
    assert.deepEqual(keys.map((k) => say('zh', 'spend.' + k)), ['主對話', '前景 agent', '背景 agent', 'Workflow']);
    assert.deepEqual(keys.map((k) => say('en', 'spend.' + k)), ['Main session', 'Foreground agent', 'Background agent', 'Workflow']);
    for (const lang of ['zh', 'en', 'both']) for (const k of keys) assert.doesNotMatch(say(lang, 'spend.' + k), /subagent/i, lang + ' ' + k);
    assert.equal(say('zh', 'foot.opening'), '開啟中…');
    assert.equal(say('en', 'foot.opening'), 'Opening…');
    assert.equal(say('both', 'foot.opening'), '開啟中…');
    for (const tab of ['agents', 'shell', 'tasks', 'todo', 'spend']) for (const k of ['view.', 'ask.']) assert.ok(say('en', k + tab).length > 0, k + tab);
});

test('the agents tree words: stalled, its count beside running and done, and Σ of a folded subtree', async () => {
    const { say } = await load();
    assert.equal(say('zh', 'status.agentsStalled', { r: 1, s: 2, d: 3 }), '  1 在跑 · 2 停住 · 3 完成');
    assert.equal(say('en', 'status.agentsStalled', { r: 1, s: 2, d: 3 }), '  1 running · 2 stalled · 3 done');
    assert.equal(say('zh', 'status.stalled'), ' · 停住');
    assert.equal(say('en', 'status.stalled'), ' · stalled');
    assert.equal(say('en', 'status.sum', { v: '2.70' }), ' · Σ $2.70');
    assert.deepEqual([say('zh', 'card.stalled'), say('en', 'card.stalled')], ['停住', 'stalled']);
});

test('the six tab names, and 不明 for a Remote Control that could not be read', async () => {
    const { say } = await load();
    const { TABS } = await status();
    assert.deepEqual(TABS.map((t) => say('zh', 'tab.' + t)), ['總覽', '代理', 'Shell', '任務', 'TODO', '花費']);
    assert.equal(say('both', 'tab.shell'), 'Shell');
    assert.equal(say('zh', 'band.remoteUnknown'), '不明');
    assert.equal(say('en', 'band.remoteUnknown'), 'unknown');
});

test('fold.steps, steps.from and route.count carry the approved words in zh and en', async () => {
    const { say } = await load();
    assert.equal(say('zh', 'fold.steps', { d: 2, n: 5 }), '本站步驟 做完 2/5 步');
    assert.equal(say('en', 'fold.steps', { d: 2, n: 5 }), 'stage steps 2/5 done');
    assert.equal(say('zh', 'steps.from'), 'session 自己列的；有計畫時改列計畫步驟');
    assert.equal(say('en', 'steps.from'), "the session's own list; a plan replaces it");
    assert.equal(say('both', 'fold.steps', { d: 2, n: 5 }), '本站步驟 做完 2/5 步');
    assert.equal(say('zh', 'route.count', { k: 2, n: 5 }), '路線 第 2/5 站');
    assert.equal(say('en', 'route.count', { k: 2, n: 5 }), 'route stage 2/5');
});
