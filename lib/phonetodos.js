'use strict';

// mobile-station design §1: the open TODO entries of one project for /m — the bottom bar's
// TODO tab and the session page's TODO tab (GET /station/todos.json, scripts/station.js).
// Read with lib/todo.js, the reader every consumer shares; a done entry is never one.
//
// `task` is the session an entry belongs to: the one whose registry entry lists it under
// `todo` (`task.js start --todo`, registry.todosOf), else the one whose build directory
// name — `task-<started stamp>`, the rule lib/intercepts.js:127 uses — the entry's
// description or body names, which is how a stage's `found:` entry says where it came
// from. Only sessions working in this project count: ids are per folder. A session whose
// entry sets `project` works in <registry root>/<project> (lib/station.js:839-841).

const path = require('node:path');
const todo = require('./todo.js');
const registry = require('./registry.js');

const ORDER = ['ready', 'decision', 'blocked', 'watch'];
// TODO.md mode: the heading a bullet sits under is its state, in todo.SECTIONS' order.
const SECTION_STATE = new Map(todo.SECTIONS.map((s, i) => [s, ORDER[i]]));
const TITLE_MAX = 60;

function stampOf(started) {
    return typeof started === 'string' && started ? 'task-' + started.replace(/[-:]/g, '').slice(0, 15) : '';
}

// Every session of the registry at regRoot, with the dir it works in: the root, or the
// project dir its entry names.
function sessionsIn(regRoot) {
    return registry.readAll(regRoot).entries.map(({ sessionId, data }) => ({
        id: sessionId, dir: path.resolve(regRoot, registry.projectOf(data) || ''),
        todo: registry.todosOf(data), stamp: stampOf(data.started),
    }));
}

function taskOf(id, text, sessions) {
    const linked = sessions.find((s) => s.todo.includes(id));
    if (linked) return linked.id;
    const named = sessions.find((s) => s.stamp && text.includes(s.stamp));
    return named ? named.id : null;
}

function cut(text) {
    const chars = Array.from(String(text || '').replace(/\s+/g, ' ').trim());
    return chars.length > TITLE_MAX ? chars.slice(0, TITLE_MAX - 1).join('') + '…' : chars.join('');
}

// `regRoot` is the registry holding the sessions; null reads none, so no entry has a task.
// With `task` a session of that registry, the dir read is the one it works in, not `dir`:
// the session page asks with the registry root mobile.json carries (lib/mobile.js:57).
function todosOf(dir, regRoot, task) {
    const all = regRoot ? sessionsIn(regRoot) : [];
    const own = task ? all.find((s) => s.id === task) : null;
    const at = own ? own.dir : path.resolve(dir);
    const sessions = all.filter((s) => s.dir === at);
    const folder = todo.folderOf(at);
    let list;
    if (folder) {
        list = todo.readFolder(at, folder).filter((e) => e.state !== 'done').map((e) => ({
            id: e.id, title: e.title || cut(e.description) || e.id, state: e.state,
            task: taskOf(e.id, e.description + '\n' + e.body, sessions),
        }));
    } else {
        const loaded = todo.load(at);
        list = (loaded ? loaded.entries : []).filter((e) => SECTION_STATE.has(e.section)).map((e) => {
            const id = 'TODO.md:' + e.line;
            return { id, title: cut(e.text.replace(/^〔[^〕]*〕\s*/, '')) || id, state: SECTION_STATE.get(e.section), task: taskOf(id, e.text, sessions) };
        });
    }
    const rank = (s) => (ORDER.includes(s) ? ORDER.indexOf(s) : ORDER.length);
    list.sort((a, b) => rank(a.state) - rank(b.state) || a.id.localeCompare(b.id, 'en', { numeric: true }));
    return { todos: task ? list.filter((t) => t.task === task) : list };
}

module.exports = { todosOf, stampOf };
