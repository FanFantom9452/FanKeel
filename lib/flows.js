'use strict';

// docs-1: the pipeline's four diagrams, drawn from the data that defines them
// rather than by hand — the routes from lib/stages.js, the hooks from the
// plugin manifest (array order is firing order), each stage's agents from
// agentsFor and agents/*.md, the gate from lib/stagegate.js. scripts/flows.js
// writes them into a page's <!-- flow:<name> --> region; docs-audit says when a
// region no longer matches.
const fs = require('node:fs');
const path = require('node:path');
const { FULL_ROUTE, CLASSES, agentsFor } = require('./stages.js');
const { stageGate, gateErrors } = require('./stagegate.js');

const ROOT = path.join(__dirname, '..');
const FLOW_NAMES = ['route', 'hooks', 'agents', 'gate'];

const id = (s) => String(s).replace(/[^A-Za-z0-9]/g, '_');
const label = (s) => '"' + String(s).replace(/"/g, '#quot;') + '"';

function manifest() {
    return JSON.parse(fs.readFileSync(path.join(ROOT, '.claude-plugin', 'plugin.json'), 'utf8'));
}

// Every registered hook in firing order: events in the manifest's key order,
// matcher groups and the hooks inside them in array order.
function hookList() {
    const out = [];
    const events = manifest().hooks || {};
    for (const event of Object.keys(events)) {
        for (const group of events[event]) {
            for (const h of group.hooks || []) {
                const m = /hooks\/([\w-]+\.js)/.exec(h.command || '');
                if (m) out.push({ event, matcher: group.matcher || '', script: m[1] });
            }
        }
    }
    return out;
}

// A group with no matcher fires for every tool; a matcher is an anchored
// alternation, the way Claude Code reads it.
function firesFor(hook, event, tool) {
    if (hook.event !== event) return false;
    if (!hook.matcher || tool == null) return true;
    return new RegExp('^(?:' + hook.matcher + ')$').test(tool);
}

// A missing agents/<name>.md throws: an agent with no file must not be drawn.
function modelOf(name) {
    const text = fs.readFileSync(path.join(ROOT, 'agents', name + '.md'), 'utf8');
    const m = /^model:\s*(\S+)/m.exec(text);
    return m ? m[1] : '?';
}

// agentsFor's entries are either `fankeel:<name>` or a sentence naming one in
// backticks; the name is what the diagram needs.
function agentNames(stage) {
    const out = [];
    for (const entry of agentsFor(stage)) {
        const m = /fankeel:(fankeel-[\w-]+)/.exec(entry);
        if (m && !out.includes(m[1])) out.push(m[1]);
    }
    return out;
}

function routeFlow() {
    const out = ['%% flow:route', 'flowchart LR'];
    for (const cls of Object.keys(CLASSES)) {
        const route = CLASSES[cls].route;
        out.push('  subgraph ' + id(cls) + '[' + label(cls) + ']');
        route.forEach((stage, i) => {
            const node = id(cls + '_' + stage) + '[' + label(stage) + ']';
            out.push('    ' + (i ? id(cls + '_' + route[i - 1]) + ' --> ' : '') + node);
        });
        out.push('  end');
    }
    return out.join('\n');
}

function hooksFlow() {
    const out = ['%% flow:hooks', 'flowchart TB'];
    const list = hookList();
    const events = [...new Set(list.map((h) => h.event))];
    for (const event of events) {
        out.push('  subgraph ' + id(event) + '[' + label(event) + ']');
        const mine = list.filter((h) => h.event === event);
        mine.forEach((h, i) => {
            const text = h.script + (h.matcher ? '<br/>' + h.matcher.split('|').join(' · ') : '');
            const node = id(event + '_' + i) + '[' + label(text) + ']';
            out.push('    ' + (i ? id(event + '_' + (i - 1)) + ' --> ' : '') + node);
        });
        out.push('  end');
    }
    return out.join('\n');
}

function agentsFlow() {
    const out = ['%% flow:agents', 'flowchart LR'];
    for (const stage of FULL_ROUTE) {
        out.push('  subgraph ' + id('st_' + stage) + '[' + label(stage) + ']');
        for (const name of agentNames(stage)) {
            out.push('    ' + id(stage + '_' + name) + '[' + label(name + ' · ' + modelOf(name)) + ']');
        }
        out.push('  end');
    }
    FULL_ROUTE.slice(1).forEach((stage, i) => {
        out.push('  ' + id('st_' + FULL_ROUTE[i]) + ' --> ' + id('st_' + stage));
    });
    return out.join('\n');
}

// gateErrors' checks in the order it makes them. `probe` is text its source
// must still contain: a refactor that drops one makes flow('gate') throw
// rather than draw a check the code no longer makes.
const GATE_CHECKS = [
    { probe: 'gate && gate.invalid', ask: 'gate.invalid', yes: 'readGate 的 problems 全部列入', yesNext: 1, noNext: 1 },
    { probe: "mine && mine.stage === 'verify'", ask: 'stage 是 verify', yes: null, yesNext: 2, noNext: 4 },
    { probe: '!adversaryLine(file)', ask: '報告沒有 - adversary: 行', yes: 'at: adversary（缺行）', yesNext: 'end', noNext: 3 },
    { probe: 'unreturned(file)', ask: 'adversary 行說還沒回', yes: 'at: adversary（未回）', yesNext: 'end', noNext: 4 },
    { probe: "mine.stage === 'design'", ask: 'stage 是 design', yes: null, yesNext: 5, noNext: 'end' },
    { probe: '!designReviewLine(file)', ask: '報告沒有 - design-review: 行', yes: 'at: design-review（缺行）', yesNext: 'end', noNext: 'end' },
];

// Takes source text so a test can hand it a gateErrors or stageGate that has
// drifted; gateFlow hands it the real ones.
function gateKeys(errorsSrc, stageSrc) {
    for (const c of GATE_CHECKS) {
        if (!errorsSrc.includes(c.probe)) throw new Error('flows: gateErrors no longer contains `' + c.probe + '` — update GATE_CHECKS in lib/flows.js');
    }
    const opts = /\{\s*(pause:[^}]*)\}/.exec(stageSrc);
    const keys = opts ? [...opts[1].matchAll(/(\w+)\s*:/g)].map((m) => m[1]) : [];
    if (!keys.length) throw new Error('flows: stageGate options not found — update gateFlow in lib/flows.js');
    return keys;
}

function gateFlow() {
    const keys = gateKeys(gateErrors.toString(), stageGate.toString());
    const entry = hookList().filter((h) => firesFor(h, 'PreToolUse', 'AskUserQuestion')).map((h) => h.script);
    const to = (n) => (n === 'end' ? 'done' : 'c' + n);
    const out = ['%% flow:gate', 'flowchart TD'];
    out.push('  ask([' + label('AskUserQuestion → ' + entry.join('、')) + '])');
    out.push('  ask --> read[' + label('stageGate: readGate(next stage, route, { ' + keys.join(', ') + ' })') + ']');
    out.push('  read --> c0');
    GATE_CHECKS.forEach((c, i) => {
        out.push('  c' + i + '{' + label(c.ask) + '}');
        if (c.yes) {
            out.push('  c' + i + ' -- yes --> e' + i + '[' + label(c.yes) + ']');
            out.push('  e' + i + ' --> ' + to(c.yesNext));
        } else {
            out.push('  c' + i + ' -- yes --> ' + to(c.yesNext));
        }
        out.push('  c' + i + ' -- no --> ' + to(c.noNext));
    });
    out.push('  done([' + label('gateErrors 回傳清單：空的才放行') + '])');
    return out.join('\n');
}

const DRAW = { route: routeFlow, hooks: hooksFlow, agents: agentsFlow, gate: gateFlow };

function flow(name) {
    if (!DRAW[name]) throw new Error('unknown flow "' + name + '"');
    return DRAW[name]();
}

// One stage opened up: the hooks that fire when it dispatches an agent and
// when its gate is asked, and the agents it may dispatch.
const DISPATCH = [['PreToolUse', 'Agent'], ['SubagentStart', null], ['SubagentStop', null]];
const ASKING = [['PreToolUse', 'AskUserQuestion'], ['PostToolUse', 'AskUserQuestion']];

function chain(out, prefix, title, pairs) {
    const list = hookList();
    const hooks = [];
    for (const [event, tool] of pairs) {
        for (const h of list) if (firesFor(h, event, tool)) hooks.push(h);
    }
    out.push('  subgraph ' + prefix + '[' + label(title) + ']');
    hooks.forEach((h, i) => {
        const node = prefix + i + '[' + label(h.event + ' · ' + h.script) + ']';
        out.push('    ' + (i ? prefix + (i - 1) + ' --> ' : '') + node);
    });
    out.push('  end');
}

function drill(stage) {
    const name = String(stage || '').trim().toLowerCase();
    if (!FULL_ROUTE.includes(name)) throw new Error('unknown stage "' + stage + '"');
    const out = ['%% flow:drill:' + name, 'flowchart LR', '  st([' + label(name) + '])'];
    chain(out, 'd', '派 agent 時', DISPATCH);
    out.push('  subgraph ag[' + label('可派的 agent') + ']');
    for (const a of agentNames(name)) out.push('    ' + id('a_' + a) + '[' + label(a + ' · ' + modelOf(a)) + ']');
    out.push('  end');
    chain(out, 'g', '問 gate 時', ASKING);
    out.push('  st --> d', '  d --> ag', '  st --> g');
    return out.join('\n');
}

// A region runs from a `<!-- flow:<name> -->` line to the next
// `<!-- /flow -->` line. Lines inside a ``` fence outside any region are an
// example, not a region; an unclosed opener is ignored.
const OPEN = /^<!-- flow:([\w:-]+) -->\s*$/;
const CLOSE = /^<!-- \/flow -->\s*$/;
const FENCE = /^\s*```/;

function regionsIn(text) {
    const lines = String(text).split(/\r?\n/);
    const out = [];
    let fenced = false;
    for (let i = 0; i < lines.length; i++) {
        if (FENCE.test(lines[i])) { fenced = !fenced; continue; }
        const m = fenced ? null : OPEN.exec(lines[i]);
        if (!m) continue;
        let j = i + 1;
        while (j < lines.length && !CLOSE.test(lines[j]) && !OPEN.test(lines[j])) j++;
        if (j >= lines.length || !CLOSE.test(lines[j])) continue;
        out.push({ name: m[1], line: i + 1, body: lines.slice(i + 1, j).join('\n') });
        i = j;
    }
    return out;
}

// Last region first, so the line numbers of the ones above stay true.
function renderRegions(text) {
    const src = String(text);
    const eol = src.includes('\r\n') ? '\r\n' : '\n';
    const lines = src.split(/\r?\n/);
    for (const r of regionsIn(src).reverse()) {
        if (r.name === 'hand') continue;
        if (!FLOW_NAMES.includes(r.name)) throw new Error('unknown flow "' + r.name + '" at line ' + r.line);
        let j = r.line;
        while (!CLOSE.test(lines[j])) j++;
        lines.splice(r.line, j - r.line, '```mermaid', ...flow(r.name).split('\n'), '```');
    }
    return lines.join(eol);
}

module.exports = { FLOW_NAMES, flow, drill, gateKeys, regionsIn, renderRegions, modelOf };
