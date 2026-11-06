'use strict';
// docs/90-agent/todo/mockup-tune-1.md: which tune requests belong to the
// mockup page being served now, and (Task 5) the line that tells a session
// about the ones nobody has taken.

const fs = require('node:fs');
const path = require('node:path');
const { queueState, TAKEN_TTL_MS } = require('./tune.js');

// A static serve (`serve.json` carrying a `dir`) answers for the files under
// that directory; a proxy has no files to compare, so every request is its
// own. No record, or one with no `dir`, changes nothing: what `wait` did
// before. A row with no `file` is kept.
function ownRows(rows, serve, cwd) {
    if (!serve || serve.proxy || typeof serve.dir !== 'string') return rows;
    const dir = path.resolve(serve.dir);
    return rows.filter((r) => {
        if (!r.file) return true;
        const file = path.resolve(cwd || '.', r.file);
        return file === dir || file.startsWith(dir + path.sep);
    });
}

const NOTE_CHARS = 60;
const LISTED = 3;

// The line a session is told when the mockup toolbar sent changes nobody has
// taken: queued rows for the page now served, from the last day (the same
// age `statusOf` gives a taken row before it expires). Read from
// <root>/.fankeel/build/tune, where `scripts/tune.js` keeps both files; no
// serve record means no mockup is up and nothing is said. Any read failure is
// the empty string — a hook must not fail on it.
function pendingNote(root, pluginRoot, now) {
    try {
        const dir = path.join(root, '.fankeel', 'build', 'tune');
        const serve = JSON.parse(fs.readFileSync(path.join(dir, 'serve.json'), 'utf8'));
        const rows = queueState(fs.readFileSync(path.join(dir, 'queue.jsonl'), 'utf8'))
            .filter((r) => r.status === 'queued')
            .filter((r) => { const at = Date.parse(r.at); return !Number.isFinite(at) || now - at <= TAKEN_TTL_MS; });
        const mine = ownRows(rows, serve, root);
        if (!mine.length) return '';
        const shown = mine.slice(0, LISTED).map((r) => r.id + ' ' + (r.page || r.file || '') + ' ' + String(r.note || '').replace(/\s+/g, ' ').trim().slice(0, NOTE_CHARS));
        return 'fankeel: ' + mine.length + ' tune request(s) from the mockup toolbar are waiting: ' + shown.join('; ')
            + (mine.length > LISTED ? '; … ' + (mine.length - LISTED) + ' more' : '')
            + '. Take them with `node ' + pluginRoot + '/scripts/tune.js wait` from the project root, or tell the user they are still queued.';
    } catch (e) {
        return '';
    }
}

module.exports = { ownRows, pendingNote };
