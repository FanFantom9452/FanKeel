'use strict';
// Claude Desktop's own list of its Code sessions, read so the station can say
// which Claude account a Desktop tab runs under
// (docs/90-agent/plans/2026-11-06-station-accounts.md). Desktop keeps one file
// per session at `claude-code-sessions/<accountUuid>/<orgUuid>/local_<id>.json`
// — fields `cliSessionId`, `cwd`, `title`, `model`, `lastActivityAt`,
// `isArchived`, `bridgeSessionIds` — and a running tab's liveness file
// (`<config>/sessions/<pid>.json`) names the same `local_<id>` as its
// `hostSessionId`. The folder the file sits in is the account; nothing in the
// file has to be read for that.
//
// Nothing here writes, and nothing is cached: the station reads it once per
// gather, by readdir.

const fs = require('node:fs');
const path = require('node:path');
const { readObject } = require('./json.js');

const isDir = (p) => {
    try {
        return fs.statSync(p).isDirectory();
    } catch (e) {
        return false;
    }
};
const subdirs = (at) => {
    try {
        return fs.readdirSync(at, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
    } catch (e) {
        return [];
    }
};

// Where Desktop keeps the list on Windows, both seen on 2026-11-06: the
// unpackaged install's `%LOCALAPPDATA%/Claude-Data/claude_<id>/` and the Store
// package's `%LOCALAPPDATA%/Packages/Claude_<id>/LocalCache/Roaming/Claude/`.
// Only directories that exist; none without LOCALAPPDATA (any other OS).
function defaultRoots(env) {
    const local = (env || process.env).LOCALAPPDATA;
    if (!local) return [];
    const out = [];
    const under = (dir, prefix, tail) => {
        for (const name of subdirs(dir)) if (name.startsWith(prefix)) out.push(path.join(dir, name, ...tail));
    };
    under(path.join(local, 'Claude-Data'), 'claude_', ['claude-code-sessions']);
    under(path.join(local, 'Packages'), 'Claude_', ['LocalCache', 'Roaming', 'Claude', 'claude-code-sessions']);
    return out.filter(isDir);
}

// `local_<id>` → `{ account, file }` across every root, by readdir alone: 116
// files sat under one root on 2026-11-06, and the station gathers every three
// seconds. The first root to list an id keeps it.
function index(roots) {
    const out = new Map();
    for (const root of Array.isArray(roots) ? roots : []) {
        for (const account of subdirs(root)) {
            for (const org of subdirs(path.join(root, account))) {
                let names;
                try {
                    names = fs.readdirSync(path.join(root, account, org));
                } catch (e) {
                    continue;
                }
                for (const name of names) {
                    if (!/^local_[^.\\/]+\.json$/.test(name)) continue;
                    const id = name.slice(0, -'.json'.length);
                    if (!out.has(id)) out.set(id, { account, file: path.join(root, account, org, name) });
                }
            }
        }
    }
    return out;
}

// `index` for one id: the account folder holding `<id>.json`, or null. The hook
// that asks runs on a session's first prompt and has no use for the other files.
function accountOfHost(id, roots) {
    if (typeof id !== 'string' || !/^local_[^.\/]+$/.test(id)) return null;
    for (const root of Array.isArray(roots) ? roots : defaultRoots()) {
        for (const account of subdirs(root)) {
            for (const org of subdirs(path.join(root, account))) {
                if (fs.existsSync(path.join(root, account, org, id + '.json'))) return account;
            }
        }
    }
    return null;
}

// One session's file, the fields the station reads; null when it does not parse.
function readSession(file) {
    const d = readObject(file);
    if (!d) return null;
    return {
        title: typeof d.title === 'string' ? d.title : '',
        cwd: typeof d.cwd === 'string' ? d.cwd : '',
        model: typeof d.model === 'string' ? d.model : '',
        cliSessionId: typeof d.cliSessionId === 'string' ? d.cliSessionId : '',
        lastActivityAt: Number.isFinite(d.lastActivityAt) ? d.lastActivityAt : null,
        isArchived: d.isArchived === true,
    };
}

module.exports = { defaultRoots, index, accountOfHost, readSession };
