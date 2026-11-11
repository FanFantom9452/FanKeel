'use strict';

// The prefix every Agent/Task description opens with — `<alias>[ <version>] ·
// <effort>` — computed here so the model never writes it. The version is read
// off a real model id, never a table: session 7a23b26a's titles said
// "sonnet 5" on 2026-09-29, the day the `sonnet` alias moved to
// claude-sonnet-5-5 (design docs/90-agent/plans/2026-09-29-agent-title-design.md).
// An alias can move between Claude Code builds, so an alias's version comes
// only from a subagent transcript line (`agent-<id>.jsonl`) written by the
// same build as this session (the line's `version` against the session
// transcript's). agent-<id>.prefix.json is not read: Claude Code writes it
// only when an agent stops, and 2.1.322 not at all.

const fs = require('node:fs');
const path = require('node:path');
const { frontmatter } = require('./docs.js');
const { readTail } = require('./context.js');
const { generatedVersion } = require('./agentfile.js');

const MODEL_ID = /claude-([a-z]+)-(\d{1,2})(?:-(\d{1,2}))?(?!\d)/;
const PREFIX = /^[a-z]+(?: \d+(?:\.\d+)?)? · [a-z]+: /;
const TAIL = 256 * 1024;
// At most this many subagent transcripts are opened, newest first: the hook
// runs under a 5 s timeout and one project holds thousands of them.
const SCAN_CAP = 50;

function parseModel(id) {
    const m = MODEL_ID.exec(String(id || ''));
    return m ? { alias: m[1], version: m[2] + (m[3] ? '.' + m[3] : '') } : null;
}

// The newest assistant `message.model` in a transcript's tail that parses, of
// family `alias` when one is given.
function lastModel(file, alias) {
    const text = readTail(file, TAIL);
    if (!text) return null;
    const lines = text.split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
        if (!lines[i].trim()) continue;
        let e;
        try {
            e = JSON.parse(lines[i]);
        } catch (err) {
            continue;
        }
        const parsed = e && e.type === 'assistant' && e.message ? parseModel(e.message.model) : null;
        if (parsed && (!alias || parsed.alias === alias)) return parsed;
    }
    return null;
}

// The `version` the newest line of the session transcript carries, or null.
function sessionBuild(file) {
    const text = readTail(file, TAIL);
    if (!text) return null;
    const lines = text.split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
        if (!lines[i].trim()) continue;
        try {
            const e = JSON.parse(lines[i]);
            if (e && typeof e.version === 'string' && e.version) return e.version;
        } catch (err) { /* a line cut by the tail window */ }
    }
    return null;
}

// Every `<session>/subagents/agent-*.jsonl` under the project's transcript
// directory, newest first.
function subagentFiles(projectsDir) {
    const out = [];
    let sessions;
    try {
        sessions = fs.readdirSync(projectsDir);
    } catch (e) {
        return out;
    }
    for (const s of sessions) {
        const sub = path.join(projectsDir, s, 'subagents');
        let names;
        try {
            names = fs.readdirSync(sub);
        } catch (e) {
            continue;
        }
        for (const n of names) {
            if (!/^agent-[0-9a-z]+\.jsonl$/.test(n)) continue;
            const file = path.join(sub, n);
            try {
                out.push({ file, at: fs.statSync(file).mtimeMs });
            } catch (e) { /* gone between the listing and the stat */ }
        }
    }
    return out.sort((a, b) => b.at - a.at).map((f) => f.file);
}

// The newest line in a subagent transcript's tail that names both a model id
// (an api-request line's params.model, an assistant line's message.model) and
// the `version` of the build that wrote it: { build, alias, version }, or null.
function ranOn(file) {
    const text = readTail(file, TAIL);
    if (!text) return null;
    const lines = text.split('\n');
    for (let i = lines.length - 1; i >= 0; i--) {
        if (!lines[i].trim()) continue;
        let e;
        try {
            e = JSON.parse(lines[i]);
        } catch (err) {
            continue;
        }
        if (!e || typeof e.version !== 'string' || !e.version) continue;
        const id = e.type === 'api-request' && e.params ? e.params.model
            : e.type === 'assistant' && e.message ? e.message.model : null;
        const parsed = parseModel(id);
        if (parsed) return { build: e.version, alias: parsed.alias, version: parsed.version };
    }
    return null;
}

function versionFor(alias, transcriptPath) {
    if (typeof transcriptPath !== 'string' || !transcriptPath) return null;
    const build = sessionBuild(transcriptPath);
    if (!build) return null;
    for (const file of subagentFiles(path.dirname(transcriptPath)).slice(0, SCAN_CAP)) {
        const hit = ranOn(file);
        if (hit && hit.build === build && hit.alias === alias) return hit.version;
    }
    return null;
}

// `fankeel:<name>` is this plugin's own file; another plugin's is not ours to
// find; a bare name is the project's `.claude/agents/`, then the user's.
function agentFileOf(type, pluginRoot, projectDir, configDir) {
    const t = String(type || '');
    if (!t) return null;
    if (t.startsWith('fankeel:')) return path.join(pluginRoot, 'agents', t.slice('fankeel:'.length) + '.md');
    if (t.includes(':')) return null;
    for (const dir of [projectDir && path.join(projectDir, '.claude', 'agents'), configDir && path.join(configDir, 'agents')]) {
        if (!dir) continue;
        const file = path.join(dir, t + '.md');
        if (fs.existsSync(file)) return file;
    }
    return null;
}

// `fankeel:<name>` whose generated override exists — a `<name>.md` under the
// project's `.claude/agents/` or the config directory's `agents/` carrying
// `generated_by: fankeel …` — answers `<name>`: the bare name is the only one
// Claude Code resolves to that file (docs/90-agent/todo/station-6.md, both
// 2026-09-29 spikes). A same-name file with no mark is somebody's own, and the
// project's file shadows the user's, so an unmarked project file answers null.
function overrideFor(type, projectDir, configDir) {
    const t = String(type || '');
    if (!t.startsWith('fankeel:')) return null;
    const bare = t.slice('fankeel:'.length);
    // A second prefix left in the name would send agentFileOf to a null plugin root.
    if (bare.includes(':')) return null;
    const file = agentFileOf(bare, null, projectDir, configDir);
    if (!file) return null;
    let text;
    try {
        text = fs.readFileSync(file, 'utf8');
    } catch (e) {
        return null;
    }
    return generatedVersion(text) ? bare : null;
}

// The model a generated override pins of its own, or null. An override
// written for the effort alone copies the plugin file's `model:` line, so a
// model equal to the plugin file's was not set by the user, and the model a
// dispatch names keeps winning over it.
function overrideModel(bare, pluginRoot, projectDir, configDir) {
    const own = readAgent(agentFileOf(bare, null, projectDir, configDir));
    if (!own || typeof own.model !== 'string' || !own.model) return null;
    const base = readAgent(path.join(pluginRoot, 'agents', bare + '.md'));
    return base && base.model === own.model ? null : own.model;
}

// {} when there is no file to read (a built-in or an unfound bare name inherits);
// null when a resolved file cannot be read; a readable file with no frontmatter
// block is {}, not a failure.
function readAgent(file) {
    if (!file) return {};
    try {
        return frontmatter(fs.readFileSync(file, 'utf8')) || {};
    } catch (e) {
        return null;
    }
}

function prefixFor({ toolInput, pluginRoot, projectDir, configDir, transcriptPath, env }) {
    const input = toolInput || {};
    const type = String(input.subagent_type || '');
    // Another plugin's agent may pin its own model: not ours to title.
    if (type.includes(':') && !type.startsWith('fankeel:')) return null;
    const fm = readAgent(agentFileOf(type, pluginRoot, projectDir, configDir));
    if (!fm) return null;
    // The call's `effort` is what runs: probe 2026-10-15, a dispatch with
    // `effort: "high"` over a `medium` agent file carried `effortValue: "high"`.
    const envEffort = env && typeof env.CLAUDE_CODE_SUBAGENT_EFFORT === 'string' && env.CLAUDE_CODE_SUBAGENT_EFFORT;
    const effort = (typeof input.effort === 'string' && input.effort) || fm.effort || envEffort || 'inherit';
    const named = [input.model, fm.model, env && env.CLAUDE_CODE_SUBAGENT_MODEL]
        .find((m) => typeof m === 'string' && m && m !== 'inherit');
    if (!named) {
        const main = typeof transcriptPath === 'string' ? lastModel(transcriptPath, null) : null;
        return (main ? main.alias + ' ' + main.version : 'inherit') + ' · ' + effort;
    }
    const full = parseModel(named);
    if (full) return full.alias + ' ' + full.version + ' · ' + effort;
    const version = versionFor(named, transcriptPath);
    return named + (version ? ' ' + version : '') + ' · ' + effort;
}

function retitle(description, prefix) {
    return prefix + ': ' + String(description || '').replace(PREFIX, '');
}

module.exports = { parseModel, prefixFor, retitle, overrideFor, overrideModel };
