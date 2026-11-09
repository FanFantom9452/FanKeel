'use strict';
// record-3: the ZIP a project travels in between machines
// (docs/90-agent/judgements/2026-11-08-whole-project-migrate.md §三 and
// 2026-11-08-synology-blacklist-migrate.md). Layout:
//   manifest.json                 { format, project, slug, created, files: [{ name, bytes, sha256 }] }
//   sessions/<id>.json            the registry entry, without what binds it to a machine
//   build/<task-dir>/<rel>        that entry's .fankeel/build directory
//   transcripts/<rel>             <id>.jsonl and <id>/subagents/*.jsonl, whatever slug they sat under
//   memory/<rel>                  the project's memory directory
//   fankeel/<dir>/<rel>           .fankeel/{bundles,imports,cards,exports}
// Nothing else is ever listed, so remote.json, peers.json, .credentials.json,
// serve.json, station/, tmp/ and worktrees/ cannot travel.
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const zip = require('./zip.js');
const registry = require('./registry.js');
const { dirFor } = require('./handoff.js');
const { filesOf } = require('./bundle.js');
const { projectSlug } = require('./slug.js');

const NAMES = { manifest: 'manifest.json', sessions: 'sessions/', build: 'build/', transcripts: 'transcripts/', memory: 'memory/', fankeel: 'fankeel/' };
const ARCHIVES = ['bundles', 'imports', 'cards', 'exports'];
const DROP = ['configDir', 'host', 'version', 'worktree', 'checkout'];

const sha256 = (buf) => crypto.createHash('sha256').update(buf).digest('hex');

// Every file under `dir` as a posix path relative to it; a missing directory is none.
function walk(dir) {
    const out = [];
    (function go(at, rel) {
        let names;
        try {
            names = fs.readdirSync(at, { withFileTypes: true });
        } catch (e) {
            if (e.code === 'ENOENT') return;
            throw e;
        }
        for (const n of names) {
            if (n.isDirectory()) go(path.join(at, n.name), rel + n.name + '/');
            else if (n.isFile()) out.push(rel + n.name);
        }
    })(dir, '');
    return out;
}

function collect(root, configDir) {
    const found = new Map();
    let payload = 0;
    const add = (name, data, counted) => {
        if (found.has(name)) return;
        found.set(name, { name, data });
        if (counted) payload += data.length;
    };
    for (const { sessionId, data } of registry.readAll(root).entries) {
        const kept = Object.assign({}, data);
        for (const k of DROP) delete kept[k];
        add(NAMES.sessions + sessionId + '.json', Buffer.from(JSON.stringify(kept, null, 2) + '\n'), false);
        const dir = dirFor(root, data);
        if (dir) for (const rel of walk(dir)) add(NAMES.build + path.basename(dir) + '/' + rel, fs.readFileSync(path.join(dir, rel)), true);
        const ids = Array.isArray(data.sessions) && data.sessions.length ? data.sessions : [sessionId];
        for (const id of ids) for (const f of filesOf(configDir, id)) add(NAMES.transcripts + f.rel, fs.readFileSync(f.file), true);
    }
    const memory = path.join(configDir, 'projects', projectSlug(root), 'memory');
    for (const rel of walk(memory)) add(NAMES.memory + rel, fs.readFileSync(path.join(memory, rel)), true);
    for (const dir of ARCHIVES) {
        const at = path.join(root, '.fankeel', dir);
        for (const rel of walk(at)) add(NAMES.fankeel + dir + '/' + rel, fs.readFileSync(path.join(at, rel)), false);
    }
    return { entries: [...found.values()], payload };
}

function pack(root, configDir, now) {
    const when = now || new Date();
    const { entries } = collect(root, configDir);
    const manifest = {
        format: 1,
        project: path.basename(path.resolve(root)),
        slug: projectSlug(root),
        created: when.toISOString(),
        files: entries.map((e) => ({ name: e.name, bytes: e.data.length, sha256: sha256(e.data) })),
    };
    return zip.write([{ name: NAMES.manifest, data: Buffer.from(JSON.stringify(manifest, null, 2) + '\n') }, ...entries], when);
}

// Where one ZIP entry lands on this machine, or null for a name that is not ours.
function target(name, root, configDir) {
    const slugDir = path.join(configDir, 'projects', projectSlug(root));
    if (name.startsWith(NAMES.build)) return path.join(root, '.fankeel', 'build', name.slice(NAMES.build.length));
    if (name.startsWith(NAMES.transcripts)) return path.join(slugDir, name.slice(NAMES.transcripts.length));
    if (name.startsWith(NAMES.memory)) return path.join(slugDir, 'memory', name.slice(NAMES.memory.length));
    if (name.startsWith(NAMES.fankeel)) return path.join(root, '.fankeel', name.slice(NAMES.fankeel.length));
    return null;
}

function unpack(buf, root, configDir, now) {
    const entries = zip.read(buf);
    const head = entries.find((e) => e.name === NAMES.manifest);
    if (!head) throw new Error('no manifest.json: this is not a migrate ZIP');
    const manifest = JSON.parse(head.data.toString('utf8'));
    const byName = new Map(entries.map((e) => [e.name, e]));
    for (const row of manifest.files) {
        const e = byName.get(row.name);
        if (!e) throw new Error(row.name + ' is in the manifest and not in the ZIP');
        if (sha256(e.data) !== row.sha256) throw new Error(row.name + ' does not match its sha256 in the manifest');
    }
    let sessions = 0;
    let files = 0;
    let skipped = 0;
    for (const row of manifest.files) {
        const data = byName.get(row.name).data;
        if (row.name.startsWith(NAMES.sessions)) {
            const id = path.basename(row.name, '.json');
            if (registry.readSession(root, id)) { skipped += 1; continue; }
            const entry = JSON.parse(data.toString('utf8'));
            entry.configDir = configDir;
            entry.active = false;
            entry.ended = { reason: 'migrated', at: (now || new Date()).toISOString() };
            registry.writeSession(root, id, entry);
            sessions += 1;
            files += 1;
            continue;
        }
        const to = target(row.name, root, configDir);
        if (!to) continue;
        if (fs.existsSync(to)) { skipped += 1; continue; }
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.writeFileSync(to, data);
        files += 1;
    }
    return { sessions, files, skipped };
}

// The nearest directory at or above `root` that Synology Drive Client syncs.
function synologyRoot(root) {
    let at = path.resolve(root);
    for (;;) {
        if (fs.existsSync(path.join(at, '.SynologyWorkingDirectory'))) return at;
        const up = path.dirname(at);
        if (up === at) return null;
        at = up;
    }
}

module.exports = { NAMES, ARCHIVES, collect, pack, unpack, synologyRoot };
